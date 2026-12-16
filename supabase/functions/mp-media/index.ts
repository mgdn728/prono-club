// PronoClub — photos des messages privés (envoi, affichage, signalement, ménage)
// Sécurité :
//  - uniquement entre amis acceptés, jamais si l'un a bloqué l'autre
//  - stockage PRIVÉ « mp-photos » : on ne voit une photo qu'avec un lien temporaire (1 h)
//  - 20 photos par jour et par joueur, 2 Mo maximum, JPEG ou WebP seulement
//  - une photo signalée est supprimée tout de suite et l'admin (mgdn367) est prévenu
//  - les photos sont effacées au bout de 30 jours (action « menage », lancée chaque heure par GitHub)
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const BUCKET = "mp-photos";
const ADMIN = "mgdn367";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info, x-cle", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const ok = (d: unknown) => Response.json(d, { headers: CORS });
const non = (code: string, status = 400) => Response.json({ error: code }, { status, headers: CORS });

async function bucketPret() {
  const { data } = await db.storage.getBucket(BUCKET);
  if (!data) await db.storage.createBucket(BUCKET, { public: false, fileSizeLimit: 2 * 1024 * 1024, allowedMimeTypes: ["image/jpeg", "image/webp"] });
}
async function moi(token: unknown) {
  if (typeof token !== "string" || !/^[0-9a-f-]{36}$/i.test(token)) throw new Error("session");
  const { data } = await db.from("joueurs").select("id,pseudo").eq("token", token).maybeSingle();
  if (!data) throw new Error("session");
  return data as { id: number; pseudo: string };
}
async function autre(pseudo: unknown) {
  if (typeof pseudo !== "string" || pseudo.length > 40) throw new Error("joueur_inconnu");
  const { data } = await db.from("joueurs").select("id,pseudo").ilike("pseudo", pseudo.trim().replace(/[\\%_]/g, (c) => "\\" + c)).maybeSingle();
  if (!data) throw new Error("joueur_inconnu");
  return data as { id: number; pseudo: string };
}
async function sontAmis(a: number, b: number) {
  const { data: bl } = await db.from("blocages").select("bloqueur_id").or(`and(bloqueur_id.eq.${a},bloque_id.eq.${b}),and(bloqueur_id.eq.${b},bloque_id.eq.${a})`).limit(1);
  if (bl && bl.length) return false;
  const { data } = await db.from("amis").select("id").eq("statut", "ok").or(`and(demandeur_id.eq.${a},receveur_id.eq.${b}),and(demandeur_id.eq.${b},receveur_id.eq.${a})`).limit(1);
  return !!(data && data.length);
}
function estImage(b: Uint8Array) {
  const jpeg = b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff;
  const webp = b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50;
  return jpeg ? "image/jpeg" : webp ? "image/webp" : null;
}
async function notif(joueur: number, titre: string, texte: string, url: string) {
  try { await db.rpc("notif_ajouter", { p_joueur: joueur, p_type: "social", p_titre: titre, p_texte: texte, p_url: url }); } catch (_) { /* notifications pas installées */ }
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return non("methode", 405);
  try {
    const ct = req.headers.get("content-type") || "";

    // ---------- envoi d'une photo (formulaire avec fichier)
    if (ct.includes("multipart/form-data")) {
      const f = await req.formData();
      const m = await moi(f.get("token")), o = await autre(f.get("pseudo"));
      if (!(await sontAmis(m.id, o.id))) return non("pas_amis", 403);
      const fic = f.get("photo");
      if (!(fic instanceof File)) return non("vide");
      if (fic.size > 2 * 1024 * 1024) return non("trop_lourd");
      const octets = new Uint8Array(await fic.arrayBuffer());
      const type = estImage(octets);
      if (!type) return non("format");
      const depuis = new Date(Date.now() - 86400000).toISOString();
      const { count } = await db.from("messages_prives").select("id", { count: "exact", head: true }).eq("de_id", m.id).not("photo", "is", null).gte("cree_le", depuis);
      if ((count || 0) >= 20) return non("trop_photos", 429);
      await bucketPret();
      const chemin = `${Math.min(m.id, o.id)}-${Math.max(m.id, o.id)}/${crypto.randomUUID()}.${type === "image/webp" ? "webp" : "jpg"}`;
      const up = await db.storage.from(BUCKET).upload(chemin, octets, { contentType: type, upsert: false });
      if (up.error) throw up.error;
      const { data: r, error } = await db.from("messages_prives").insert({ de_id: m.id, a_id: o.id, texte: "📷 Photo", photo: chemin }).select("id,cree_le").single();
      if (error) { await db.storage.from(BUCKET).remove([chemin]); throw error; }
      await notif(o.id, "📷 " + m.pseudo, "t'a envoyé une photo", "?amis=" + m.pseudo);
      const { data: s } = await db.storage.from(BUCKET).createSignedUrl(chemin, 3600);
      return ok({ id: r.id, moi: true, texte: "📷 Photo", cree_le: r.cree_le, photo: true, url: s?.signedUrl || null });
    }

    const b = await req.json().catch(() => ({}));

    // ---------- liens temporaires pour afficher les photos d'une conversation
    if (b.action === "urls") {
      const m = await moi(b.token), o = await autre(b.pseudo);
      if (!(await sontAmis(m.id, o.id))) return non("pas_amis", 403);
      const ids = (Array.isArray(b.ids) ? b.ids : []).map(Number).filter((x: number) => Number.isFinite(x)).slice(0, 60);
      if (!ids.length) return ok({ urls: {} });
      const { data } = await db.from("messages_prives").select("id,de_id,a_id,photo").in("id", ids).not("photo", "is", null);
      const lignes = (data || []).filter((x: any) => (x.de_id === m.id && x.a_id === o.id) || (x.de_id === o.id && x.a_id === m.id));
      const urls: Record<string, string> = {};
      if (lignes.length) {
        const { data: s } = await db.storage.from(BUCKET).createSignedUrls(lignes.map((x: any) => x.photo), 3600);
        (s || []).forEach((u: any, i: number) => { if (u.signedUrl) urls[lignes[i].id] = u.signedUrl; });
      }
      return ok({ urls });
    }

    // ---------- signaler une photo : supprimée tout de suite + l'admin est prévenu
    if (b.action === "signaler") {
      const m = await moi(b.token);
      const id = Number(b.id);
      const { data: x } = await db.from("messages_prives").select("id,de_id,a_id,photo").eq("id", id).maybeSingle();
      if (!x || x.a_id !== m.id) return non("introuvable", 404);
      if (x.photo) await db.storage.from(BUCKET).remove([x.photo]);
      await db.from("messages_prives").update({ photo: null, signale: true, texte: "🚫 Photo signalée et supprimée" }).eq("id", id);
      await db.from("signalements").insert({ de_id: m.id, contre_id: x.de_id, message_id: id, raison: String(b.raison || "photo").slice(0, 200) });
      const { data: auteur } = await db.from("joueurs").select("pseudo").eq("id", x.de_id).maybeSingle();
      const { data: adm } = await db.from("joueurs").select("id").ilike("pseudo", ADMIN).maybeSingle();
      if (adm) await notif(adm.id, "🚩 Photo signalée", `${m.pseudo} a signalé une photo de ${auteur?.pseudo || "?"} (supprimée automatiquement).`, "?amis");
      return ok({ ok: true });
    }

    // ---------- ménage : photos de plus de 30 jours (appelé par GitHub avec la clé)
    if (b.action === "menage") {
      if (!Deno.env.get("MAILS_CLE") || req.headers.get("x-cle") !== Deno.env.get("MAILS_CLE")) return non("non", 401);
      const avant = new Date(Date.now() - 30 * 86400000).toISOString();
      const { data } = await db.from("messages_prives").select("id,photo").not("photo", "is", null).lt("cree_le", avant).limit(500);
      const lignes = data || [];
      if (lignes.length) {
        await db.storage.from(BUCKET).remove(lignes.map((x: any) => x.photo));
        await db.from("messages_prives").update({ photo: null, texte: "📷 Photo expirée" }).in("id", lignes.map((x: any) => x.id));
      }
      return ok({ ok: true, supprimees: lignes.length });
    }
    return non("action");
  } catch (e) {
    const t = String((e as any)?.message || e);
    if (t === "session" || t === "joueur_inconnu") return non(t, 401);
    console.error("mp-media", t);
    return non("erreur", 500);
  }
});
