// PronoClub — appels : serveurs relais (TURN) + notification d'appel qui sonne. Serveurs relais (TURN : Metered Open Relay, ou Cloudflare) pour les appels entre téléphones en 4G/5G.
// Donne des accès temporaires (24 h) aux joueurs connectés. Les clés restent secrètes :
// secrets Supabase CF_TURN_KEY_ID et CF_TURN_TOKEN.
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };


// ---------- Notification d'appel (sonne même si l'appli est fermée) ----------
const SITE = "https://prono-club.fr/";
let vapidOk = false;
async function vapid() {
  if (vapidOk) return true;
  const get = async (k: string) => (await db.from("config").select("v").eq("k", k).maybeSingle()).data?.v;
  const pub = await get("vapid_public"), priv = await get("vapid_private");
  if (!pub || !priv) return false;
  webpush.setVapidDetails(SITE, pub, priv); vapidOk = true; return true;
}
const enc = new TextEncoder();
async function signe(txt: string) {
  const k = await crypto.subtle.importKey("raw", enc.encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const b = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode(txt)));
  return Array.from(b.slice(0, 16)).map((x) => x.toString(16).padStart(2, "0")).join("");
}
async function pousser(jid: number, data: Record<string, unknown>, ttl: number) {
  if (!(await vapid())) return 0;
  const { data: ss } = await db.from("abonnements").select("id,endpoint,p256dh,auth,prefs").eq("joueur_id", jid);
  let n = 0;
  for (const s of ss || []) {
    if ((s.prefs || {}).appel === false) continue;
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, JSON.stringify(data), { TTL: ttl, urgency: "high" }); n++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("abonnements").delete().eq("id", s.id); }
  }
  return n;
}
async function joueur(col: string, val: unknown) {
  const q = db.from("joueurs").select("id,pseudo");
  const { data } = col === "pseudo" ? await q.ilike("pseudo", String(val).trim().replace(/[\\%_]/g, (c) => "\\" + c)).maybeSingle() : await q.eq(col, val).maybeSingle();
  return data as { id: number; pseudo: string } | null;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    // refus depuis la notification (sans session : clé signée reçue dans la notification)
    if (b.action === "refuser") {
      const cid = String(b.cid || "").slice(0, 40), de = await joueur("pseudo", b.de), a = await joueur("pseudo", b.a);
      if (!de || !a || b.rk !== (await signe(cid + "|" + a.id + "|" + de.id))) return Response.json({ error: "non" }, { status: 403, headers: CORS });
      await db.from("appels_signaux").insert({ de_id: a.id, a_id: de.id, data: { k: "refus", cid, call: 1, from: a.pseudo } });
      return Response.json({ ok: true }, { headers: CORS });
    }
    if (typeof b.token !== "string" || !/^[0-9a-f-]{36}$/i.test(b.token)) return Response.json({ error: "session" }, { status: 401, headers: CORS });
    const { data } = await db.from("joueurs").select("id").eq("token", b.token).maybeSingle();
    if (!data) return Response.json({ error: "session" }, { status: 401, headers: CORS });
    // faire sonner le téléphone de l'ami (seulement pour un vrai appel en cours, signalé dans la base)
    if (b.action === "sonner" || b.action === "stop") {
      const moi = await joueur("id", data.id), ami = await joueur("pseudo", b.pseudo);
      const cid = String(b.cid || "").slice(0, 40);
      if (!moi || !ami || !cid) return Response.json({ error: "non" }, { status: 400, headers: CORS });
      const { data: off } = await db.from("appels_signaux").select("id").eq("de_id", moi.id).eq("a_id", ami.id).eq("data->>cid", cid).in("data->>k", ["offre", "pre"]).gte("cree_le", new Date(Date.now() - 60000).toISOString()).limit(1);
      if (!off || !off.length) return Response.json({ error: "pas_d_appel" }, { status: 400, headers: CORS });
      if (b.action === "stop") return Response.json({ n: await pousser(ami.id, { type: "appel_fin", cid }, 60) }, { headers: CORS });
      const rk = await signe(cid + "|" + ami.id + "|" + moi.id);
      const n = await pousser(ami.id, { type: "appel", cid, de: moi.pseudo, a: ami.pseudo, rk, video: !!b.video, title: (b.video ? "🎥 Appel vidéo de " : "📞 Appel de ") + moi.pseudo, body: "Touche pour répondre", url: "?appel=" + encodeURIComponent(cid) + "&de=" + encodeURIComponent(moi.pseudo) }, 40);
      return Response.json({ n }, { headers: CORS });
    }
    // 0) ExpressTURN (gratuit 1 To/mois, sans carte) : secrets EXPRESSTURN_USER et EXPRESSTURN_PASS
    const eu = Deno.env.get("EXPRESSTURN_USER"), ep = Deno.env.get("EXPRESSTURN_PASS");
    if (eu && ep) {
      const h = (Deno.env.get("EXPRESSTURN_HOST") || "relay1.expressturn.com").trim().replace(/^(turns?|stuns?):(\/\/)?/, "").replace(/[:?].*$/, "") || "relay1.expressturn.com";
      return Response.json({ iceServers: [{ urls: [`turn:${h}:3478?transport=udp`, `turn:${h}:3478?transport=tcp`, `turns:${h}:443?transport=tcp`], username: eu, credential: ep }] }, { headers: CORS });
    }
    // 1) Metered « Open Relay » (gratuit, sans carte) : secrets METERED_APP et METERED_KEY
    const app = Deno.env.get("METERED_APP"), key = Deno.env.get("METERED_KEY");
    if (app && key) {
      const nom = app.replace(/^https?:\/\//, "").replace(/\.metered\.live.*$/, "").trim();
      const r = await fetch(`https://${nom}.metered.live/api/v1/turn/credentials?apiKey=${encodeURIComponent(key)}`);
      if (!r.ok) { console.error("turn metered", r.status, (await r.text()).slice(0, 200)); return Response.json({ error: "metered" }, { status: 502, headers: CORS }); }
      const j = await r.json();
      const ice = Array.isArray(j) ? j : j.iceServers;
      return Response.json({ iceServers: ice }, { headers: CORS });
    }
    // 2) Cloudflare (si un jour configuré) : secrets CF_TURN_KEY_ID et CF_TURN_TOKEN
    const id = Deno.env.get("CF_TURN_KEY_ID"), tok = Deno.env.get("CF_TURN_TOKEN");
    if (!id || !tok) return Response.json({ error: "pas_configure" }, { status: 503, headers: CORS });
    const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, {
      method: "POST", headers: { Authorization: `Bearer ${tok}`, "Content-Type": "application/json" },
      body: JSON.stringify({ ttl: 86400, customIdentifier: "pc" + data.id }),
    });
    if (!r.ok) { console.error("turn", r.status, (await r.text()).slice(0, 200)); return Response.json({ error: "cloudflare" }, { status: 502, headers: CORS }); }
    const j = await r.json();
    return Response.json({ iceServers: j.iceServers }, { headers: CORS });
  } catch (e) {
    console.error("turn", String(e));
    return Response.json({ error: "erreur" }, { status: 500, headers: CORS });
  }
});
