// NEXUS — son propre accès au Web : il cherche, ouvre les pages et les lit lui-même, sans service payant.
// Sources sans clé : Wikipédia, flux de RMC Sport et de L'Équipe. Avec une clé TAVILY_API_KEY : tout le Web.
const AGENT = "NEXUS-PronoClub/1.0 (+https://prono-club.fr/contact.html)";
// Nexus lit une page à la demande d'un joueur : il suit les règles que chaque site fixe pour ce type d'assistant.
const FAMILLE = ["nexus-pronoclub", "mistralai-user", "claude-user", "chatgpt-user"];
const MAX_OCTETS = 1_500_000, MAX_TEXTE = 8000;
const FLUX = {
  foot: ["https://rmcsport.bfmtv.com/rss/football/", "https://dwh.lequipe.fr/api/edito/rss?path=/Football/"], basket: ["https://rmcsport.bfmtv.com/rss/basket/", "https://dwh.lequipe.fr/api/edito/rss?path=/Basket/"],
  tennis: ["https://rmcsport.bfmtv.com/rss/tennis/", "https://dwh.lequipe.fr/api/edito/rss?path=/Tennis/"], rugby: ["https://rmcsport.bfmtv.com/rss/rugby/", "https://dwh.lequipe.fr/api/edito/rss?path=/Rugby/"],
  mma: ["https://rmcsport.bfmtv.com/rss/sports-de-combat/", "https://dwh.lequipe.fr/api/edito/rss?path=/Sports-de-combat/"], hand: ["https://dwh.lequipe.fr/api/edito/rss?path=/Handball/"], hockey: ["https://dwh.lequipe.fr/api/edito/rss?path=/Hockey-sur-glace/"],
};
const VIDES = new Set("les des une aux avec pour dans sur par est sont qui que quoi quel quelle quels quelles ses son sa leur leurs plus moins match matchs dernier derniers derniere dernieres nouvelle nouvelles actualite actualites info infos aujourd hui hier demain".split(" "));

export const norme = (s) => String(s ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const mots = (s) => [...new Set(norme(s).split(/[^a-z0-9]+/).filter((m) => m.length >= 3 && !VIDES.has(m)))];
const minuterie = (signal, ms) => signal ? AbortSignal.any([signal, AbortSignal.timeout(ms)]) : AbortSignal.timeout(ms);
const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", eacute: "é", egrave: "è", ecirc: "ê", agrave: "à", acirc: "â", ccedil: "ç", ocirc: "ô", ucirc: "û", ugrave: "ù", icirc: "î", rsquo: "’", lsquo: "‘", laquo: "«", raquo: "»", hellip: "…", ndash: "–", mdash: "—", euro: "€" };
const decoder = (s) => s.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (t, e) => { if (e[0] !== "#") return ENT[e.toLowerCase()] ?? t; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""; });
const nu = (s) => decoder(decoder(String(s ?? "").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).replace(/<[^>]+>/g, " ")).replace(/\s+/g, " ").trim();
/** Adresse sans ancre ni mouchard, pour reconnaître une même page. */
export function adresse(u) { try { const x = new URL(String(u).trim()); x.hash = ""; for (const k of [...x.searchParams.keys()]) if (/^(utm_|at_|fbclid|gclid|xtor)/.test(k)) x.searchParams.delete(k); if (x.protocol === "http:") x.protocol = "https:"; return x.href; } catch { return ""; } }

/* ---------- Chercher ---------- */
const memoire = new Map();
async function flux(url, fetcher, signal) {
  const m = memoire.get(url); if (m && Date.now() - m.le < 300000) return m.articles;
  const r = await fetcher(url, { headers: { "User-Agent": AGENT }, signal: minuterie(signal, 7000) }); if (!r.ok) throw new Error(String(r.status));
  const x = await r.text(), champ = (b, n) => nu(b.match(new RegExp(`<${n}\\b[^>]*>([\\s\\S]*?)</${n}>`, "i"))?.[1]);
  const articles = [...x.matchAll(/<item\b[\s\S]*?<\/item>/gi)].slice(0, 60).map(([b]) => ({ titre: champ(b, "title"), url: adresse(champ(b, "link")), extrait: champ(b, "description").slice(0, 300), theme: champ(b, "category"), date: new Date(champ(b, "pubDate")) })).filter((a) => a.titre && a.url && !/_V[NL]-|\/Video\//.test(a.url)); // une vidéo n'a rien à lire
  memoire.set(url, { le: Date.now(), articles }); return articles;
}
const jour = (d) => { const x = new Date(d); return isNaN(x) ? undefined : new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short", timeStyle: "short" }).format(x); };

async function actualites({ cherche, sport, fetcher, signal }) {
  const urls = FLUX[sport] || [...FLUX.foot, FLUX.basket[0], FLUX.tennis[0], FLUX.rugby[0]], lus = await Promise.allSettled(urls.map((u) => flux(u, fetcher, signal)));
  if (lus.every((l) => l.status === "rejected")) throw new Error("flux indisponibles");
  const w = mots(cherche), vus = new Set();
  return lus.flatMap((l) => l.value || []).filter((a) => !vus.has(a.url) && vus.add(a.url)).map((a) => {
    const t = ` ${norme(a.titre)} `, reste = ` ${norme(a.extrait + " " + a.theme)} `, a_ = (z, m) => new RegExp(`[^a-z0-9]${m}`).test(z);
    return { ...a, score: w.reduce((s, m) => s + (a_(t, m) ? 3 : a_(reste, m) ? 1 : 0), 0) };
  }).filter((a) => !w.length || a.score > 0).sort((a, b) => b.score - a.score || b.date - a.date).slice(0, 7).map((a) => ({ titre: a.titre, url: a.url, date: jour(a.date), extrait: a.extrait || undefined }));
}
async function wikipedia({ cherche, fetcher, signal }) {
  const p = new URLSearchParams({ action: "query", generator: "search", gsrsearch: cherche, gsrlimit: "4", prop: "extracts|info", inprop: "url", exintro: "1", explaintext: "1", exchars: "600", exlimit: "4", format: "json", formatversion: "2" });
  const r = await fetcher(`https://fr.wikipedia.org/w/api.php?${p}`, { headers: { "User-Agent": AGENT }, signal: minuterie(signal, 7000) }); if (!r.ok) throw new Error(String(r.status));
  return ((await r.json()).query?.pages || []).sort((a, b) => a.index - b.index).map((x) => ({ titre: `${x.title} (Wikipédia)`, url: adresse(x.fullurl), date: x.touched ? `page modifiée le ${jour(x.touched)}` : undefined, extrait: String(x.extract || "").replace(/\s+/g, " ").trim() })).filter((x) => x.url);
}
async function moteur({ cherche, cle, fetcher, signal }) {
  const r = await fetcher("https://api.tavily.com/search", { method: "POST", headers: { authorization: `Bearer ${cle}`, "content-type": "application/json" }, body: JSON.stringify({ query: cherche.slice(0, 380), max_results: 6, search_depth: "basic" }), signal: minuterie(signal, 12000) });
  if (!r.ok) throw new Error(String(r.status));
  return ((await r.json()).results || []).map((x) => ({ titre: String(x.title || "").slice(0, 160), url: adresse(x.url), date: x.published_date ? jour(x.published_date) : undefined, extrait: String(x.content || "").replace(/\s+/g, " ").slice(0, 700) })).filter((x) => x.url);
}

/** Cherche partout en même temps. Une source en panne n'empêche pas les autres. */
export async function chercherWeb({ recherche, sport, cle, fetcher = fetch, signal }) {
  const cherche = String(recherche || "").trim().slice(0, 300); if (!cherche) return { erreur: "Il faut des mots à chercher." };
  const noms = ["moteur", "actualites", "encyclopedie"], [m, a, w] = await Promise.allSettled([cle ? moteur({ cherche, cle, fetcher, signal }) : Promise.reject(new Error("sans clé")), actualites({ cherche, sport, fetcher, signal }), wikipedia({ cherche, fetcher, signal })]);
  const pannes = [m, a, w].map((x, i) => x.status === "rejected" && !(i === 0 && !cle) ? `${noms[i]} (${String(x.reason?.message || x.reason).slice(0, 60)})` : "").filter(Boolean);
  const out = { web: m.value, actualites_sportives: a.value, encyclopedie: w.value }, tout = [m, a, w].flatMap((x) => x.value || []);
  if (!tout.length) return pannes.length ? { erreur: `Recherche sans résultat ; en panne : ${pannes.join(", ")}.` } : { info: "Aucun résultat. Essaie d'autres mots, plus courts ou plus précis." };
  return { ...out, en_panne: pannes.length ? pannes : undefined, conseil: "Ouvre les pages utiles avec lire_page avant d'affirmer un fait important.", sources: tout.map((x) => ({ url: x.url, titre: x.titre.slice(0, 100) })) };
}

/* ---------- Lire une page ---------- */
const PRIVE = /^(0|10|127|169\.254|192\.168|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])|22[4-9]|2[3-5]\d)\./, PRIVE6 = /^(::1?$|f[cd]|fe[89ab]|::ffff:)/i;
/** N'accepte que des sites publics en https : jamais une adresse interne du serveur. */
export async function verifier(u, resoudre) {
  let x; try { x = new URL(adresse(u)); } catch { throw new Error("adresse illisible"); }
  const h = x.hostname; if (x.protocol !== "https:" || x.username || x.password || x.port) throw new Error("adresse refusée");
  if (!/^([a-z0-9-]+\.)+[a-z][a-z0-9-]+$/i.test(h) || /\.(local|internal|localhost|test|lan|home|arpa|onion)$/i.test(h)) throw new Error("adresse refusée");
  if (resoudre) { const ips = await resoudre(h).catch(() => []); if (ips.some((i) => PRIVE.test(i) || PRIVE6.test(i))) throw new Error("adresse refusée"); }
  return x;
}
/** Règles robots.txt : la plus longue règle qui correspond l'emporte. */
export function autorise(robots, chemin) {
  const groupes = []; let g = null, regles = false;
  for (const l of String(robots).slice(0, 200000).split(/\r?\n/)) {
    const m = l.replace(/#.*/, "").match(/^\s*(user-agent|allow|disallow)\s*:\s*(.*?)\s*$/i); if (!m) continue; const k = m[1].toLowerCase();
    if (k === "user-agent") { if (!g || regles) { g = { noms: [], regles: [] }; groupes.push(g); regles = false; } g.noms.push(m[2].toLowerCase()); }
    else if (g) { regles = true; if (m[2]) g.regles.push([k === "allow", m[2]]); }
  }
  const a_nous = groupes.filter((x) => x.noms.some((n) => FAMILLE.includes(n))), choix = a_nous.length ? a_nous : groupes.filter((x) => x.noms.includes("*"));
  return choix.every((x) => { let mieux = [-1, true]; for (const [ok, brute] of x.regles) { const r = brute.length > 200 || brute.split("*").length > 6 ? brute.split("*")[0] : brute; const re = new RegExp("^" + r.replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*+/g, ".*").replace(/\$(?!$)/g, "\\$")); if (re.test(chemin) && (r.length > mieux[0] || (r.length === mieux[0] && ok))) mieux = [r.length, ok]; } return mieux[1]; });
}
async function corps(r) {
  const lect = r.body?.getReader(); if (!lect) return ""; const morceaux = []; let n = 0;
  while (n < MAX_OCTETS) { const { done, value } = await lect.read(); if (done) break; morceaux.push(value); n += value.length; }
  lect.cancel().catch(() => {}); const tout = new Uint8Array(n); let i = 0; for (const m of morceaux) { tout.set(m, i); i += m.length; }
  const cs = (r.headers.get("content-type") || "").match(/charset=["']?([\w-]+)/i)?.[1] || new TextDecoder("latin1").decode(tout.slice(0, 2000)).match(/charset=["']?([\w-]+)/i)?.[1] || "utf-8";
  try { return new TextDecoder(cs).decode(tout); } catch { return new TextDecoder().decode(tout); }
}
/** Garde le texte utile d'une page : titre, date, paragraphes, tableaux, liens. */
export function extraire(html, base) {
  const meta = (n) => nu(html.match(new RegExp(`<meta\\b[^>]*(?:property|name)=["']${n}["'][^>]*content="([^"]*)"`, "i"))?.[1] || html.match(new RegExp(`<meta\\b[^>]*content="([^"]*)"[^>]*(?:property|name)=["']${n}["']`, "i"))?.[1]);
  const titre = meta("og:title") || nu(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1]), date = meta("article:published_time") || html.match(/"datePublished"\s*:\s*"([^"]{8,35})"/)?.[1] || "";
  let h = html.replace(/<!--[\s\S]*?-->/g, " ").replace(/<(script|style|noscript|svg|template|iframe|nav|footer|aside|form|button|select)\b[\s\S]*?<\/\1\s*>/gi, " ");
  const art = [...h.matchAll(/<article\b[\s\S]*?<\/article>/gi)].map((x) => x[0]).sort((a, b) => b.length - a.length)[0], main = h.match(/<main\b[\s\S]*<\/main>/i)?.[0]; h = art && nu(art).length > 600 ? art : main && nu(main).length > 400 ? main : h.replace(/^[\s\S]*?<body\b[^>]*>/i, "");
  const liens = [], vus = new Set(); for (const [, u, t] of h.matchAll(/<a\b[^>]*href=["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) { if (liens.length >= 12) break; const n = nu(t); if (n.length < 18 || n.length > 160) continue; let a = ""; try { a = adresse(new URL(decoder(u), base)); } catch { /* lien illisible */ } if (/^https:/.test(a) && a !== base && !vus.has(a)) { vus.add(a); liens.push({ texte: n, url: a }); } }
  const texte = decoder(h.replace(/<\/(td|th)\s*>/gi, " | ").replace(/<(br|\/p|\/div|\/li|\/h[1-6]|\/tr|\/section|\/dd|\/dt|\/figcaption|\/blockquote)\b[^>]*>/gi, "\n").replace(/<[^>]+>/g, " ")).split("\n").map((l) => l.replace(/\s+/g, " ").replace(/^(\| ?)+|( ?\|)+$/g, "").trim()).filter((l) => l.length > 1).join("\n");
  return { titre: titre.slice(0, 200), date: jour(date), texte, liens };
}
/** Page trop longue : le début, puis les passages qui parlent de ce qu'on cherche, dans l'ordre. */
export function passages(texte, cherche, max = MAX_TEXTE) {
  if (texte.length <= max) return texte; const L = texte.split("\n"), w = mots(cherche); let n = 0; const garde = new Set();
  for (let i = 0; i < L.length && n < (w.length ? max * 0.35 : max); i++) { garde.add(i); n += L[i].length; }
  L.map((l, i) => { const t = norme(l); return [w.filter((m) => t.includes(m)).length, i]; }).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (n < max && !garde.has(i)) { garde.add(i); n += L[i].length; } });
  let avant = -1; return [...garde].sort((a, b) => a - b).map((i) => { const t = (avant >= 0 && i > avant + 1 ? "[…]\n" : "") + L[i]; avant = i; return t; }).join("\n").slice(0, max * 1.1);
}
export async function lirePage({ url, cherche, fetcher = fetch, signal, resoudre }) {
  let x; const h = { headers: { "User-Agent": AGENT, "Accept-Language": "fr,en;q=0.7", Accept: "text/html,application/xhtml+xml,text/plain;q=0.8" }, redirect: "manual" };
  try {
    x = await verifier(url, resoudre); let r, hote = "", regles = "";
    for (let i = 0; i < 5; i++) {
      if (x.hostname !== hote) { hote = x.hostname; const rb = await fetcher(`https://${hote}/robots.txt`, { headers: { "User-Agent": AGENT }, signal: minuterie(signal, 4000) }).then((q) => q.ok ? q.text() : "").catch(() => ""); regles = rb; }
      if (!autorise(regles, x.pathname + x.search)) return { erreur: `${hote} n'autorise pas les assistants à lire cette page. Cherche une autre source.` };
      r = await fetcher(x.href, { ...h, signal: minuterie(signal, 12000) }); if (![301, 302, 303, 307, 308].includes(r.status)) break;
      const l = r.headers.get("location"); if (!l) break; await r.body?.cancel().catch(() => {}); x = await verifier(new URL(l, x).href, resoudre);
    }
    if (!r.ok) return { erreur: `${hote} a refusé la lecture (${r.status}). Cherche une autre source.` };
    const type = r.headers.get("content-type") || ""; if (!/html|text\/plain|xml/i.test(type)) return { erreur: "Ce n'est pas une page de texte." };
    const brut = await corps(r), p = /html/i.test(type) || /<html/i.test(brut.slice(0, 500)) ? extraire(brut, adresse(x.href)) : { titre: hote, texte: brut, liens: [] };
    if (p.texte.length < 80) return { erreur: "La page ne contient presque pas de texte lisible (elle demande peut-être un compte)." };
    return { titre: p.titre, url: adresse(x.href), publie_le: p.date, texte: passages(p.texte, cherche), liens: p.liens, sources: [{ url: adresse(x.href), titre: (p.titre || hote).slice(0, 100), lu: true }] };
  } catch (e) { if (signal?.aborted) throw e; return { erreur: `Page illisible : ${/refusée|illisible/.test(e?.message) ? e.message : "le site ne répond pas"}.` }; }
}
