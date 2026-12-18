// PronoClub — e-mails automatiques : bienvenue, récap de la semaine (vendredi), relance des inactifs.
// Secrets Supabase : BREVO_API_KEY (clé API Brevo) et MAILS_CLE (même valeur que le secret GitHub MAILS_CLE).
// Déployer SANS vérification JWT. Appelée chaque heure par GitHub Actions (.github/workflows/mails.yml).
import { createClient } from "npm:@supabase/supabase-js@2";
import nodemailer from "npm:nodemailer@6.9.16";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const SITE = "https://prono-club.fr";
const FROM = { name: "PronoClub", email: "contact@prono-club.fr" };
const TOP = /ligue 1|premier league|liga|serie a|bundesliga|ligue des champions|champions league|europa|conference|nba|coupe de france|top 14|nhl/i;
const esc = (s: string) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

// ---------- dates (heure de Paris)
const paris = (d = new Date()) => new Date(d.toLocaleString("en-US", { timeZone: "Europe/Paris" }));
const iso = (d: Date) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const jourH = (t: string) => new Date(t).toLocaleString("fr-FR", { timeZone: "Europe/Paris", weekday: "long", hour: "2-digit", minute: "2-digit" }).replace(":", "h");

// ---------- matchs et pronos
async function matchs(jours: string[]) {
  let all: any[] = [];
  for (const day of jours) {
    try { const { data } = await db.from("fix_auto").select("data").eq("day", day).maybeSingle(); if (data && Array.isArray(data.data)) all = all.concat(data.data); } catch (_) { /* rien */ }
  }
  const now = Date.now();
  return all.filter((m) => m && m.o && new Date(m.t).getTime() > now && (TOP.test(m.c || "") || m.big))
    .sort((a, b) => (TOP.test(b.c) ? 1 : 0) - (TOP.test(a.c) ? 1 : 0) || new Date(a.t).getTime() - new Date(b.t).getTime())
    .slice(0, 6).sort((a, b) => new Date(a.t).getTime() - new Date(b.t).getTime());
}
function prono(m: any) {
  const o = m.o.filter((x: number) => x > 1), inv = o.map((x: number) => 1 / x), s = inv.reduce((a: number, b: number) => a + b, 0), p = inv.map((x: number) => x / s);
  const noms = o.length === 3 ? [m.h, "Match nul", m.a] : [m.h, m.a];
  let k = 0; p.forEach((v: number, i: number) => { if (v > p[k]) k = i; });
  if (o.length === 3 && p[k] < 0.5 && k !== 1) return (k === 0 ? m.h : m.a) + " ou nul (" + Math.round((p[k] + p[1]) * 100) + " %)";
  return (k === 1 ? "Match nul" : "Victoire " + noms[k]) + " (" + Math.round(p[k] * 100) + " %)";
}
const listeMatchs = (ms: any[]) => ms.length ? ms.map((m) =>
  `<tr><td style="padding:10px 0;border-bottom:1px solid #1f2a44"><div style="font-size:12px;color:#8fa0c0">${esc(m.f || "")} ${esc(m.c)} · ${esc(jourH(m.t))}</div>
   <div style="font-size:16px;font-weight:700;color:#fff;margin:2px 0">${esc(m.h)} – ${esc(m.a)}</div>
   <div style="font-size:14px;color:#3DFF8F">Notre prono : ${esc(prono(m))}</div></td></tr>`).join("") : "";

// ---------- gabarit
function gabarit(titre: string, corps: string, cle: string | null, marketing: boolean) {
  const desabo = cle ? `${SITE}/desabonnement.html?c=${cle}` : "";
  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${esc(titre)}</title></head>
<body style="margin:0;background:#0A0F1F;font-family:Arial,Helvetica,sans-serif;color:#dfe6f5">
<table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0F1F"><tr><td align="center" style="padding:24px 12px">
<table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#0D1328;border:1px solid #1f2a44;border-radius:16px">
<tr><td style="padding:22px 24px 6px"><img src="${SITE}/icons/icon-192.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:10px">
<span style="font-size:22px;font-weight:800;color:#fff;vertical-align:middle;margin-left:8px">Prono<span style="color:#3DFF8F">Club</span></span></td></tr>
<tr><td style="padding:10px 24px 24px;font-size:15px;line-height:1.55">${corps}</td></tr></table>
<p style="max-width:560px;font-size:11px;color:#6f7d99;line-height:1.5;margin:14px auto 0">PronoClub est un jeu gratuit, sans argent réel. Les pièces n'ont aucune valeur.<br>
${marketing && desabo ? `Tu reçois cet e-mail car tu as accepté les e-mails de PronoClub. <a href="${desabo}" style="color:#8fa0c0">Se désabonner</a>` : `E-mail envoyé suite à la création de ton compte PronoClub.`}
· <a href="${SITE}/confidentialite.html" style="color:#8fa0c0">Confidentialité</a> · <a href="mailto:contact@prono-club.fr" style="color:#8fa0c0">contact@prono-club.fr</a></p>
</td></tr></table></body></html>`;
}
const bouton = (txt: string, url: string) => `<p style="text-align:center;margin:22px 0 8px"><a href="${url}" style="display:inline-block;background:#3DFF8F;color:#0A0F1F;font-weight:800;text-decoration:none;padding:14px 26px;border-radius:12px">${esc(txt)}</a></p>`;
const utm = (c: string) => `${SITE}/?utm_source=email&utm_campaign=${c}`;

// ---------- contenus
function mailBienvenue(u: any) {
  return { sujet: `Bienvenue sur PronoClub, ${u.pseudo} ! ⚽`, html: gabarit("Bienvenue", `
<h1 style="font-size:22px;color:#fff;margin:6px 0 10px">Bienvenue ${esc(u.pseudo)} ! 🎉</h1>
<p>Ton compte est prêt. Voici les 3 choses à faire pour bien commencer :</p>
<p>1️⃣ <b style="color:#fff">Place ton premier pari</b> sur un vrai match, avec tes pièces gratuites.<br>
2️⃣ <b style="color:#fff">Reviens chaque jour</b> : coffre, roue et missions te donnent des pièces et des diamants.<br>
3️⃣ <b style="color:#fff">Défie tes amis</b> : ajoute-les, crée une ligue et grimpe au classement.</p>
${bouton("Placer mon premier pari", utm("bienvenue"))}
<p style="font-size:13px;color:#8fa0c0">Une question ? Réponds simplement à cet e-mail.</p>`, null, false) };
}
function mailRecap(u: any, ms: any[]) {
  return { sujet: `⚽ Les pronos du week-end sont là, ${u.pseudo}`, html: gabarit("Le récap du week-end", `
<h1 style="font-size:22px;color:#fff;margin:6px 0 10px">Les grands matchs du week-end</h1>
<p>Salut ${esc(u.pseudo)} ! Voici nos pronos pour les affiches de ce week-end :</p>
<table width="100%" cellpadding="0" cellspacing="0">${listeMatchs(ms)}</table>
${bouton("Voir tous les matchs et parier", utm("recap"))}
<p>🏆 Le classement de la semaine se joue maintenant : chaque bon prono te fait monter.</p>
${u.premium ? "" : `<p style="background:#2a2208;border:1px solid #6b5a1c;border-radius:12px;padding:12px;font-size:14px">👑 <b style="color:#FFD54F">PronoClub Premium</b> : 50 000 pièces + 20 000 diamants chaque jour, zéro pub et l'analyse IA de chaque match. <a href="${utm("recap_premium")}" style="color:#FFD54F">Découvrir</a></p>`}`, u.cle, true) };
}
function mailRelance(u: any, ms: any[]) {
  return { sujet: `${u.pseudo}, tes pièces t'attendent 🎁`, html: gabarit("Tu nous manques", `
<h1 style="font-size:22px;color:#fff;margin:6px 0 10px">Ça fait un moment, ${esc(u.pseudo)} ! 👋</h1>
<p>Pendant ton absence, ton <b style="color:#fff">coffre quotidien</b>, la <b style="color:#fff">roue</b> et de nouvelles <b style="color:#fff">missions</b> t'attendent. Reviens les récupérer et remets-toi dans la course au classement.</p>
${ms.length ? `<p style="margin-bottom:0">Les prochains gros matchs :</p><table width="100%" cellpadding="0" cellspacing="0">${listeMatchs(ms.slice(0, 3))}</table>` : ""}
${bouton("Récupérer mes bonus", utm("relance"))}`, u.cle, true) };
}

// ---------- envoi
// Envoi direct par la boîte mail OVH contact@prono-club.fr (port 465 sécurisé).
// Le mot de passe est dans le secret Supabase SMTP_PASS (jamais dans le code).
// S'il n'y a pas de SMTP_PASS, on garde l'ancien envoi par Brevo.
let smtp: any = null;
function transport() {
  if (!smtp) smtp = nodemailer.createTransport({
    host: Deno.env.get("SMTP_HOST") || "ssl0.ovh.net", port: 465, secure: true,
    auth: { user: Deno.env.get("SMTP_USER") || FROM.email, pass: Deno.env.get("SMTP_PASS")! },
    connectionTimeout: 15000, greetingTimeout: 15000, socketTimeout: 20000,
  });
  return smtp;
}
async function envoyer(to: string, nom: string, m: { sujet: string; html: string }, cle: string | null) {
  const headers: Record<string, string> = {};
  if (cle) headers["List-Unsubscribe"] = `<${SITE}/desabonnement.html?c=${cle}>`;
  if (Deno.env.get("SMTP_PASS")) {
    try {
      await transport().sendMail({ from: `"${FROM.name}" <${FROM.email}>`, replyTo: FROM.email, to: nom ? `"${nom.replace(/"/g, "")}" <${to}>` : to, subject: m.sujet, html: m.html, headers });
    } catch (e) {
      const t = String((e as any)?.message || e);
      // erreur de connexion ou de mot de passe : inutile de continuer le lot
      throw new Error((/auth|login|535|ECONN|ETIMEDOUT|timeout|greeting/i.test(t) ? "SMTP bloquant " : "SMTP ") + t.slice(0, 200));
    }
    return;
  }
  const r = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST", headers: { "api-key": Deno.env.get("BREVO_API_KEY")!, "Content-Type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sender: FROM, replyTo: FROM, to: [{ email: to, name: nom }], subject: m.sujet, htmlContent: m.html, headers }),
  });
  if (!r.ok) throw new Error("Brevo " + r.status + " " + (await r.text()).slice(0, 200));
}
async function lot(type: string, max: number, fabrique: (u: any) => { sujet: string; html: string }, marketing: boolean) {
  const { data, error } = await db.rpc("mails_a_envoyer", { p_type: type, p_max: max });
  if (error) throw error;
  const ok: number[] = [];
  for (const u of data || []) {
    try { await envoyer(u.email, u.pseudo, fabrique(u), marketing ? u.cle : null); ok.push(u.id); }
    catch (e) { console.error(type, u.id, String(e)); if (String(e).includes("Brevo 4") || String(e).includes("SMTP bloquant")) break; }
  }
  if (ok.length) await db.rpc("mails_marquer", { p_type: type, p_ids: ok });
  return ok.length;
}

function mailReset(u: any) {
  const lien = `${SITE}/?reset=${u.jeton}`;
  return { sujet: "Ton nouveau mot de passe PronoClub", html: gabarit("Mot de passe oublié", `
<h1 style="font-size:22px;color:#fff;margin:6px 0 10px">Mot de passe oublié ? 🔑</h1>
<p>Bonjour ${esc(u.pseudo)}, tu as demandé à changer le mot de passe de ton compte PronoClub.</p>
${bouton("Choisir un nouveau mot de passe", lien)}
<p style="font-size:13px;color:#8fa0c0">Ce lien marche pendant 1 heure et une seule fois. Si tu n'as rien demandé, ignore simplement cet e-mail : ton mot de passe ne change pas.</p>`, null, false) };
}
function mailCode(u: any) {
  return { sujet: u.code + " est ton code PronoClub", html: gabarit("Code de vérification", `
<h1 style="font-size:22px;color:#fff;margin:6px 0 10px">Vérifie ton adresse e-mail ✉️</h1>
<p>Bonjour ${esc(u.pseudo)}, voici ton code pour activer ton compte PronoClub :</p>
<p style="text-align:center;margin:22px 0"><span style="display:inline-block;font-size:34px;font-weight:800;letter-spacing:10px;color:#0A0F1F;background:#3DFF8F;padding:14px 22px;border-radius:14px">${esc(u.code)}</span></p>
<p style="font-size:13px;color:#8fa0c0">Ce code marche pendant 15 minutes. Si tu n'as pas créé de compte PronoClub, ignore simplement cet e-mail.</p>`, null, false) };
}
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  // mot de passe oublié : appelé depuis le site, sans clé
  const ct = req.headers.get("content-type") || "";
  if (!req.headers.get("x-cle") && ct.includes("json")) {
    const b = await req.json().catch(() => ({}));
    if (b && typeof b.code === "string" && /^[0-9a-f-]{36}$/i.test(b.code)) {
      const { data, error } = await db.rpc("email_code_creer", { p_token: b.code, p_email: typeof b.email === "string" ? b.email.slice(0, 120) : null });
      if (error) return Response.json({ ok: false, err: (String(error.message || "").match(/[a-z_]{4,20}/) || ["erreur"])[0] }, { headers: CORS });
      try { await envoyer(data.email, data.pseudo, mailCode(data), null); }
      catch (e) { console.error("code", String(e)); return Response.json({ ok: false, err: "envoi" }, { headers: CORS }); }
      return Response.json({ ok: true, email: data.email }, { headers: CORS });
    }
    if (b && typeof b.reset === "string" && b.reset.length < 130) {
      try {
        const { data } = await db.rpc("mdp_demande", { p_email: b.reset });
        if (data && data.jeton) await envoyer(data.email, data.pseudo, mailReset(data), null);
      } catch (e) { console.error("reset", String(e)); }
      return Response.json({ ok: true }, { headers: CORS });
    }
    return new Response("non", { status: 401, headers: CORS });
  }
  if (!Deno.env.get("MAILS_CLE") || req.headers.get("x-cle") !== Deno.env.get("MAILS_CLE")) return new Response("non", { status: 401 });
  const p = paris(), jour = p.getDay(), h = p.getHours();
  const samedi = new Date(p); samedi.setDate(p.getDate() + ((6 - jour + 7) % 7));
  const dimanche = new Date(samedi); dimanche.setDate(samedi.getDate() + 1);
  const demain = new Date(p); demain.setDate(p.getDate() + 1);
  const body = await req.json().catch(() => ({}));
  // test : {"test":"ton@mail.fr"} envoie les 3 modèles à cette adresse
  if (body.test) {
    const u = { pseudo: "Testeur", cle: "00000000-0000-0000-0000-000000000000", premium: false };
    const ms = await matchs([iso(samedi), iso(dimanche)]), ms2 = await matchs([iso(p), iso(demain)]);
    try {
      await envoyer(body.test, "Test", mailBienvenue(u), null);
      await envoyer(body.test, "Test", mailRecap(u, ms), u.cle);
      await envoyer(body.test, "Test", mailRelance(u, ms2), u.cle);
    } catch (e) {
      // on renvoie l'erreur d'envoi pour comprendre ce qui bloque (aucun mot de passe dedans)
      return Response.json({ ok: false, test: body.test, erreur: String(e).slice(0, 400) }, { status: 200 });
    }
    return Response.json({ ok: true, test: body.test, matchsWeekend: ms.length });
  }
  const res: Record<string, number> = {};
  res.bienvenue = await lot("bienvenue", 40, mailBienvenue, false);
  if (jour === 5 && h >= 17 && h <= 21) {
    const ms = await matchs([iso(samedi), iso(dimanche)]);
    if (ms.length) res.recap = await lot("recap", 200, (u) => mailRecap(u, ms), true);
  }
  if (h === 18 && jour !== 5) {
    const ms = await matchs([iso(p), iso(demain)]);
    res.relance = await lot("relance", 60, (u) => mailRelance(u, ms), true);
  }
  return Response.json({ ok: true, heure: h, ...res });
});
