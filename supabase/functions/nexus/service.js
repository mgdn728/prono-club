// NEXUS — ce que fait la fonction Supabase, sans rien de propre à Deno (donc testable).
import { calculerCombine, consignes, LIBELLES, MODELES, Refus, repondre, repondreMistral, secours } from "./moteur.js";
import { chercherWeb, lirePage } from "./web.js";

export const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ERREURS = {
  session: [401, "Connecte-toi pour parler à NEXUS."], premium: [403, "NEXUS est réservé aux abonnés Premium."], introuvable: [404, "Cette conversation n'existe plus."],
  occupe: [409, "NEXUS est déjà en train de répondre dans cette conversation."], vide: [400, "Écris une question."],
};
const maintenant = () => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" }).format(new Date());
const propre = (v, n) => String(v ?? "").slice(0, n);

/** @param d { rpc(nom, args) → données ou erreur levée, env: {GEMINI_API_KEY…}, fetcher, garder(promesse), resoudre(nom d'hôte) → adresses IP } */
export async function traiter(req, d) {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  let b; try { b = await req.json(); } catch { return json({ error: "Demande illisible." }, 400); }
  try {
    if (b.action === "sante") return json(await sante(d));
    const token = propre(b.token, 40); if (!UUID.test(token)) throw new Error("session");
    const conv = b.conv == null ? null : UUID.test(b.conv) ? b.conv : (() => { throw new Error("introuvable"); })();
    if (b.action === "parler" || b.action === "refaire") return await parler(d, b, token, conv);
    if (["liste", "ouvrir", "supprimer", "arreter", "souvenirs", "oublier", "memoire"].includes(b.action)) {
      if ((b.action === "ouvrir" || b.action === "arreter") && !conv) throw new Error("introuvable");
      return json(await d.rpc("nexus_gerer", { p_token: token, p_action: b.action, p_conv: conv, p_id: Number.isInteger(b.id) ? b.id : null, p_val: typeof b.val === "boolean" ? b.val : null }));
    }
    return await analyser(d, b, token);
  } catch (e) {
    const m = String(e?.message || e), k = Object.keys(ERREURS).find((x) => m === x || m.endsWith(": " + x));
    if (k) return json({ error: ERREURS[k][1], code: k }, ERREURS[k][0]);
    console.log("nexus erreur", m.slice(0, 300)); return json({ error: "Erreur de NEXUS. Réessaie." }, 500);
  }
}

/** Outils branchés sur les vraies données de PronoClub. Aucun ne modifie la partie : NEXUS lit, il ne joue pas. */
function outilsPour(d, { joueur, memoire, signal }) {
  let exterieur = false;
  const o = {
    chercher_matchs: async (a) => {
      const jour = /^\d{4}-\d{2}-\d{2}$/.test(a.jour || "") ? a.jour : null, equipe = propre(a.equipe, 80).trim() || null;
      const m = await d.rpc("nexus_matchs", { p_equipe: equipe, p_jour: jour, p_sport: a.sport || null, p_lim: Math.min(40, Number(a.nombre) || 12) });
      return m.length ? m : { info: "Aucun match trouvé dans PronoClub avec ces critères. Le programme couvre les prochains jours." };
    },
    calculer_combine: async (a) => calculerCombine(a),
  };
  if (joueur) o.ma_partie = () => d.rpc("nexus_ma_partie", { p_joueur: joueur });
  o.chercher_web = (a) => { exterieur = true; return chercherWeb({ recherche: propre(a.recherche, 300), sport: a.sport, cle: d.env.TAVILY_API_KEY, fetcher: d.fetcher, signal }); };
  o.lire_page = (a) => { exterieur = true; return lirePage({ url: propre(a.url, 2000), cherche: propre(a.cherche, 200), fetcher: d.fetcher, signal, resoudre: d.resoudre }); };
  // Un texte trouvé sur le Web ne doit pas pouvoir écrire dans la mémoire du joueur.
  if (joueur && memoire) o.retenir = async (a) => exterieur ? { erreur: "Mémorisation refusée après une recherche Web." } : { resultat: await d.rpc("nexus_retenir", { p_joueur: joueur, p_texte: propre(a.souvenir, 240), p_motif: propre(a.motif, 200) }) };
  return o;
}

/** Gemini d'abord ; s'il ne peut pas répondre, Mistral reprend avec les mêmes outils. */
async function repondreOuSecours(d, o) {
  const e = d.env, fin = Date.now() + 115000; let info = ""; // le relais partage le même temps : Supabase coupe à 150 s
  if (e.GEMINI_API_KEY) try { return await repondre({ cle: e.GEMINI_API_KEY, modeles: e.ASSISTANT_MODEL ? [e.ASSISTANT_MODEL, ...MODELES] : MODELES, budget: 100000, fetcher: d.fetcher, ...o }); } catch (x) { info += String(x?.info || x); }
  if (e.MISTRAL_API_KEY) try { return await repondreMistral({ cle: e.MISTRAL_API_KEY, budget: fin - Date.now(), fetcher: d.fetcher, ...o }); } catch (x) { info += String(x?.info || x); }
  console.log("nexus modele", info.slice(0, 900));
  const s = await secours({ anthropic: e.ANTHROPIC_API_KEY, systeme: o.systeme, messages: o.messages, fetcher: d.fetcher }).catch(() => null); if (!s) throw new Refus("indisponible", info);
  o.dire?.({ t: "texte", d: s.texte }); return { ...s, etapes: [], sources: [], arrete: false };
}

async function parler(d, b, token, conv) {
  const match = b.match && typeof b.match === "object" ? { id: propre(b.match.id, 60), titre: propre(b.match.titre, 120) } : null;
  const s = await d.rpc("nexus_debut", { p_token: token, p_conv: conv, p_texte: propre(b.texte, 2000), p_match: match, p_mode: b.action === "refaire" ? "refaire" : "envoi" });
  if (!s.ok) return json({ error: `Tu as utilisé tes ${s.lim} questions du jour. Reviens demain !`, restant: 0, code: "quota" }, 429);
  const enc = new TextEncoder(), arret = new AbortController(); let sortie, ouvert = true, texte = ""; const etapes = [];
  const dire = (e) => { if (e.t === "texte") texte += e.d; if (e.t === "etape") etapes.push(e); if (ouvert) try { sortie.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { ouvert = false; } };
  const flux = new ReadableStream({ start(c) { sortie = c; }, cancel() { ouvert = false; } });
  const travail = (async () => {
    dire({ t: "debut", conv: s.conv, titre: s.titre, restant: s.restant, rep: s.rep });
    // Enregistrement régulier : si le téléphone se coupe, la réponse se termine quand même et reste dans l'historique.
    const battement = setInterval(async () => { try { if (await d.rpc("nexus_ecrire", { p_rep: s.rep, p_texte: texte, p_meta: null, p_statut: "encours" })) arret.abort(); } catch { /* rattrapé à la fin */ } dire({ t: "ping" }); }, 2000);
    let message, restant = s.restant;
    try {
      const systeme = consignes({ admin: s.admin, pseudo: s.pseudo, memoire: s.memoire, souvenirs: s.souvenirs, contexte: propre(b.ctx, 16000), date: maintenant() });
      const r = await repondreOuSecours(d, { systeme, messages: s.historique, outils: outilsPour(d, { joueur: s.joueur, memoire: s.memoire, signal: arret.signal }), dire, signal: arret.signal });
      message = { id: s.rep, role: "assistant", texte: r.texte, statut: r.arrete ? "arrete" : "fini", meta: { etapes: r.etapes, sources: r.sources, modele: r.modele, souvenirs: s.souvenirs.length } };
      clearInterval(battement); await d.rpc("nexus_ecrire", { p_rep: s.rep, p_texte: message.texte, p_meta: message.meta, p_statut: message.statut });
    } catch (e) {
      clearInterval(battement); if (!(e instanceof Refus)) console.log("nexus erreur", String(e?.stack || e).slice(0, 500));
      message = { id: s.rep, role: "assistant", texte: "", statut: "erreur", meta: {}, erreur: "NEXUS est très demandé en ce moment. Réessaie dans quelques secondes : ta question n'a pas été décomptée." };
      await d.rpc("nexus_ecrire", { p_rep: s.rep, p_texte: "", p_meta: {}, p_statut: "erreur" }).catch(() => {}); await d.rpc("assistant_rendre", { p_token: token }).catch(() => {}); restant = s.restant + 1;
    }
    dire({ t: "fin", message, restant }); if (ouvert) try { sortie.close(); } catch { /* déjà fermé */ }
  })();
  d.garder?.(travail);
  return new Response(flux, { headers: { ...cors, "Content-Type": "application/x-ndjson; charset=utf-8", "Cache-Control": "no-store", "X-Accel-Buffering": "no" } });
}

/** Page « Analyse Premium » : une seule réponse, non conservée. Même format que l'ancien assistant. */
async function analyser(d, b, token) {
  const messages = (Array.isArray(b.messages) ? b.messages : []).slice(-12).map((m) => ({ role: m.role === "assistant" ? "assistant" : "user", texte: propre(m.content, 2000) })).filter((m) => m.texte.trim());
  while (messages.length && messages[0].role !== "user") messages.shift();
  if (!messages.length) throw new Error("vide");
  await d.rpc("nexus_gerer", { p_token: token, p_action: "souvenirs", p_conv: null, p_id: null, p_val: null }); // vérifie la session et l'abonnement
  const q = await d.rpc("assistant_compter", { p_token: token });
  if (!q.ok) return json({ error: `Tu as utilisé tes ${q.lim} questions du jour. Reviens demain !`, restant: 0 }, 429);
  try {
    const r = await repondreOuSecours(d, { systeme: consignes({ admin: false, pseudo: q.pseudo, memoire: false, contexte: propre(b.ctx, 16000), date: maintenant() }), messages, outils: outilsPour(d, {}) });
    return json({ text: r.texte, restant: q.restant, sources: r.sources });
  } catch { await d.rpc("assistant_rendre", { p_token: token }).catch(() => {}); return json({ error: "NEXUS est très demandé en ce moment. Réessaie dans quelques secondes." }, 502); }
}

/** Contrôle de bon fonctionnement, sans donnée de joueur, au plus deux fois par jour (il consomme du quota). */
async function sante(d) {
  const avant = await d.rpc("nexus_sante_lire", {}).catch(() => null); if (avant?.verifie_le && Date.now() - Date.parse(avant.verifie_le) < 12 * 3600e3) return avant;
  const e = d.env, res = { cles: { gemini: !!e.GEMINI_API_KEY, mistral: !!e.MISTRAL_API_KEY, anthropic: !!e.ANTHROPIC_API_KEY, tavily: !!e.TAVILY_API_KEY } };
  const essai = async (fonction, cle, question) => { const t0 = Date.now(); try { if (!cle) throw new Error("pas de clé"); const r = await fonction({ cle, fetcher: d.fetcher, budget: 60000, systeme: consignes({ admin: false, pseudo: "contrôle", memoire: false, contexte: "", date: maintenant() }), messages: [{ role: "user", texte: question }], outils: outilsPour(d, {}) }); return { ok: true, modele: r.modele, etapes: r.etapes.map((x) => `${LIBELLES[x.nom]} : ${x.detail}${x.ok ? "" : " (échec)"}`), reponse: r.texte.slice(0, 900), sources: r.sources.map((x) => x.url), info: r.journal?.slice(0, 300), ms: Date.now() - t0 }; } catch (x) { return { ok: false, info: String(x?.info || x).slice(0, 500), ms: Date.now() - t0 }; } };
  const Q = "Quel est le prochain match au programme de PronoClub dans deux jours ? Une phrase, avec l'heure.", W = "Qui a gagné la Coupe du monde de football 2026, contre qui et avec quel score en finale ? Ouvre au moins une page et cite ta source.";
  [res.matchs, res.mistral] = await Promise.all([essai(repondre, e.GEMINI_API_KEY, Q), essai(repondreMistral, e.MISTRAL_API_KEY, W)]); res.web = await essai(repondre, e.GEMINI_API_KEY, W); res.ok = res.matchs.ok || res.mistral.ok;
  await d.rpc("nexus_sante_ecrire", { p_res: res }).catch(() => {}); return res;
}
