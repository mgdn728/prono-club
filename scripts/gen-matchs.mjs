// PronoClub — génère une page Google par gros match (prono/*.html), la page « Pronos du jour » et le sitemap.
// Lancé automatiquement par GitHub Actions (.github/workflows/site.yml). Aucune clé secrète : seulement la clé publique.
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SITE = 'https://prono-club.fr';
const SB = 'https://akxsucplmrdrbsmhdmvj.supabase.co/rest/v1/rpc/';
const KEY = 'sb_publishable_y0r-6RnFOCPZffZJSCxvQg_whwl47yx';
const MAXJ = 16; // pages par jour au maximum

/* ---------- noms français (repris de l'appli) ---------- */
const appSrc = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
let frn = x => x, frc = x => x;
try {
  const a = appSrc.indexOf('const FRN='), b = appSrc.indexOf('function frc(x){return x&&FRC[x]||x}');
  if (a > 0 && b > a) ({ frn, frc } = new Function(appSrc.slice(a, b) + 'function frc(x){return x&&FRC[x]||x};return{frn,frc}')());
} catch (e) { console.error('noms FR indisponibles', e.message) }

/* ---------- dates (heure de Paris) ---------- */
const dayOf = d => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
const today = dayOf(new Date());
const shift = n => dayOf(new Date(Date.now() + n * 864e5));
const DAYS = [-7, -6, -5, -4, -3, -2, -1, 0, 1, 2].map(shift);
const fJour = t => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(t));
const fJourAn = t => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(t));
const fHeure = t => new Intl.DateTimeFormat('fr-FR', { timeZone: 'Europe/Paris', hour: '2-digit', minute: '2-digit' }).format(new Date(t)).replace(':', 'h');
const fDayLabel = d => d === today ? "aujourd'hui" : d === shift(1) ? 'demain' : d === shift(-1) ? 'hier' : fJour(d + 'T12:00:00+01:00');

/* ---------- outils ---------- */
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const slug = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/&/g, 'et').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const nf = x => String(x.toFixed(2)).replace('.', ',');
const hsh = s => { let h = 7; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h) };
const pickV = (arr, seed) => arr[seed % arr.length];
const SPORT = { foot: 'Football', basket: 'Basketball', hockey: 'Hockey sur glace', rugby: 'Rugby', tennis: 'Tennis' };
const COMP = [[/ligue des champions|champions league/i, 'pronostics-ligue-des-champions.html', 'Ligue des champions'], [/^ligue 1/i, 'pronostics-ligue-1.html', 'Ligue 1'],
  [/premier league/i, 'pronostics-premier-league.html', 'Premier League'], [/liga|laliga/i, 'pronostics-liga.html', 'Liga'], [/serie a/i, 'pronostics-serie-a.html', 'Serie A'],
  [/bundesliga/i, 'pronostics-bundesliga.html', 'Bundesliga'], [/nba/i, 'pronostics-nba.html', 'NBA'], [/nhl/i, 'pronostics-nhl.html', 'NHL'], [/nhl|khl|shl|liiga|magnus|ahl|hockey/i, 'pronostic-hockey.html', 'hockey'], [/atp|wta|tennis/i, 'pronostics-tennis.html', 'tennis']];
const EXACT = { 'pronostics-ligue-1.html': ['Ligue 1'], 'pronostics-ligue-des-champions.html': ['Ligue des champions'], 'pronostics-premier-league.html': ['Premier League'],
  'pronostics-liga.html': ['Liga'], 'pronostics-serie-a.html': ['Serie A'], 'pronostics-bundesliga.html': ['Bundesliga'], 'pronostics-nba.html': ['NBA'] };
const inComp = (x, c) => { c = String(c || '').trim(); const e = EXACT[x[1]]; if (e) return e.includes(c); if (x[1] === 'pronostics-nhl.html') return /^NHL/.test(c); return x[0].test(c) };
const compPage = c => COMP.find(x => inComp(x, c));
const TOP = /ligue 1|premier league|liga|serie a|bundesliga|ligue des champions|champions league|europa|conference|nba|coupe de france|top 14|six nations|coupe du monde|euro|ligue des nations/i;

const head = (title, desc, url, extra = '') => `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="article"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${url}"><meta property="og:image" content="${SITE}/icons/og-image.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:locale" content="fr_FR">
<link rel="icon" href="/favicon.ico?v=3" sizes="48x48"><link rel="icon" type="image/png" sizes="96x96" href="/icons/favicon-96.png?v=3"><link rel="icon" type="image/png" sizes="144x144" href="/icons/favicon-144.png?v=3"><link rel="icon" type="image/png" sizes="192x192" href="/icons/favicon-192.png?v=3">
<link rel="stylesheet" href="/pages.css">
<script>try{if(+localStorage.getItem("pc_noads")>Date.now())(window.adsbygoogle=window.adsbygoogle||[]).pauseAdRequests=1}catch(e){}</script>
<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5089292083768259" crossorigin="anonymous"></script>
${extra}</head>
<body>
<header><div class="in"><img src="/icons/icon-192.png" alt=""><a href="/">Prono<span>Club</span></a><nav><a href="/pronostics-du-jour.html">Pronos du jour</a></nav></div></header>
<main>
`;
const foot = `</main>
<footer>
<a href="/">Accueil</a><a href="/pronostics-du-jour.html">Pronos du jour</a><a href="/guides.html">Guides</a><a href="/bilan-pronostics.html">Bilan des pronos</a><a href="/pronos-des-experts.html">Pronos des experts</a><a href="/a-propos.html">À propos</a><a href="/confidentialite.html">Confidentialité</a><a href="/mentions-legales.html">Mentions légales</a><a href="/conditions-utilisation.html">Conditions d'utilisation</a><a href="/contact.html">Contact</a>
<p>PronoClub · jeu gratuit, sans argent réel. Les pronostics de cette page sont donnés à titre indicatif.</p>
</footer>
</body>
</html>
`;

/* ---------- analyse d'un match ---------- */
function analyse(m) {
  const H = m.H, A = m.A, o = m.o, three = o.length === 3, seed = hsh(m.id);
  const inv = o.map(x => 1 / x), S = inv.reduce((a, b) => a + b, 0), p = inv.map(x => Math.round(x / S * 100));
  const names = three ? [H, 'Match nul', A] : [H, A];
  const fi = p.indexOf(Math.max(...(three ? [p[0], p[2]] : p)));
  const fav = names[fi], gap = three ? Math.abs(p[0] - p[2]) : Math.abs(p[0] - p[1]);
  const txt = [];
  if (gap < 8) txt.push(pickV([`Les cotes annoncent un match très serré : ${esc(H)} (${p[0]} %) et ${esc(A)} (${p[three ? 2 : 1]} %) ont presque les mêmes chances de l'emporter.`,
    `Affiche équilibrée : selon les cotes, aucune des deux équipes ne se détache vraiment (${p[0]} % pour ${esc(H)}, ${p[three ? 2 : 1]} % pour ${esc(A)}).`], seed));
  else txt.push(pickV([`${esc(fav)} part favori avec une cote de ${nf(o[fi])}, soit environ ${p[fi]} % de chances de victoire selon les cotes.`,
    `Les cotes placent ${esc(fav)} en favori : ${nf(o[fi])}, ce qui correspond à environ ${p[fi]} % de chances de gagner.`,
    `Avantage ${esc(fav)} sur le papier, avec une cote de ${nf(o[fi])} (environ ${p[fi]} % de probabilité).`], seed));
  if (three) txt.push(`Le match nul est coté ${nf(o[1])}, soit environ ${p[1]} % de probabilité.`);
  const x = m.stx || {};
  const form = (f, team) => { if (!f) return ''; const s = String(f).slice(0, 5), v = (s.match(/V/g) || []).length, d = (s.match(/D/g) || []).length;
    if (v >= 4) return `${esc(team)} est en grande forme, avec ${v} victoires lors de ses ${s.length} derniers matchs.`;
    if (d >= 3) return `${esc(team)} traverse une période difficile : ${d} défaites sur ses ${s.length} derniers matchs.`;
    return `Sur ses ${s.length} derniers matchs, ${esc(team)} compte ${v} victoire${v > 1 ? 's' : ''} et ${d} défaite${d > 1 ? 's' : ''}.` };
  if (x.f) { const a = form(x.f[0], H), b = form(x.f[1], A); if (a) txt.push(a); if (b) txt.push(b) }
  if (x.r && x.r[0] && x.r[1]) txt.push(`Au classement, ${esc(H)} est ${x.r[0]}${x.r[0] === 1 ? 'er' : 'e'} et ${esc(A)} ${x.r[1]}${x.r[1] === 1 ? 'er' : 'e'}.`);
  if (x.h && x.h[0] + x.h[1] + x.h[2] > 0) txt.push(`Lors des ${x.h[0] + x.h[1] + x.h[2]} derniers face-à-face, ${esc(H)} compte ${x.h[0]} victoire${x.h[0] > 1 ? 's' : ''}, ${x.h[1]} nul${x.h[1] > 1 ? 's' : ''} et ${x.h[2]} défaite${x.h[2] > 1 ? 's' : ''}.`);
  if (m.tl) txt.push(`La ligne des buts est fixée à ${String(m.tl).replace('.', ',')} : un bon repère pour les paris « plus ou moins ».`);
  // prono indicatif
  let prono, ok = null;
  if (!three) prono = { t: `Victoire de ${fav}`, k: [fi] };
  else if (p[fi] >= 55) prono = { t: `Victoire de ${fav}`, k: [fi] };
  else prono = { t: `${fav} ou match nul (double chance)`, k: [fi, 1] };
  if (Array.isArray(m.s)) { const r = m.s[0] > m.s[1] ? 0 : m.s[0] < m.s[1] ? (three ? 2 : 1) : 1; ok = prono.k.includes(r) }
  return { p, names, txt, prono, ok };
}

/* ---------- page d'un match ---------- */
function matchPage(m) {
  const a = analyse(m), url = `${SITE}/prono/${m.file}`, comp = compPage(m.c), done = Array.isArray(m.s), annul = m.s && !Array.isArray(m.s);
  const title = `Pronostic ${m.H} – ${m.A} (${m.C}) : cotes et analyse du ${fJourAn(m.t)}`;
  const desc = done ? `${m.H} – ${m.A} (${m.C}, ${fJourAn(m.t)}) : score final ${m.s[0]}-${m.s[1]}, cotes d'avant-match et notre pronostic. Pariez gratuitement sur PronoClub.`
    : `Pronostic ${m.H} – ${m.A} (${m.C}) le ${fJour(m.t)} à ${fHeure(m.t)} : cotes, forme des équipes, face-à-face et notre prono. Pariez gratuitement, sans argent réel.`;
  const ld = { '@context': 'https://schema.org', '@type': 'SportsEvent', name: `${m.H} – ${m.A}`, startDate: m.t, sport: SPORT[m.sp] || 'Football',
    eventStatus: annul ? 'https://schema.org/EventCancelled' : 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    homeTeam: { '@type': 'SportsTeam', name: m.H }, awayTeam: { '@type': 'SportsTeam', name: m.A }, location: { '@type': 'Place', name: `Stade de ${m.H}` },
    organizer: { '@type': 'Organization', name: m.C }, description: desc };
  const bc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'Pronos du jour', item: SITE + '/pronostics-du-jour.html' }, { '@type': 'ListItem', position: 3, name: `${m.H} – ${m.A}`, item: url }] };
  let h = head(title, desc, url, `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n<script type="application/ld+json">${JSON.stringify(bc)}</script>\n`);
  h += `<p class="maj"><a href="/pronostics-du-jour.html">Pronos du jour</a> › ${esc(m.f || '')} ${esc(m.C)}</p>\n`;
  h += `<h1>Pronostic ${esc(m.H)} – ${esc(m.A)}</h1>\n<p class="maj">${esc(SPORT[m.sp] || 'Football')} · ${esc(m.C)} · ${esc(fJour(m.t))} à ${fHeure(m.t)}</p>\n`;
  if (done) h += `<div class="box"><b>Score final : ${esc(m.H)} ${m.s[0]} – ${m.s[1]} ${esc(m.A)}</b><br>Notre pronostic (${esc(a.prono.t)}) ${a.ok ? 'était ✅ <b>correct</b>' : 'était ❌ <b>raté</b>'}.</div>\n`;
  else if (annul) h += `<div class="box"><b>Match annulé ou reporté.</b></div>\n`;
  h += `<p><a class="btn" href="/">⚽ Parier gratuitement sur ce match</a></p>\n`;
  h += `<h2>Les cotes ${done ? "d'avant-match" : 'du match'}</h2>\n<table><tr><th>Pari</th><th>Cote</th><th>Probabilité</th></tr>${a.names.map((n, i) => `<tr><td>${esc(i === 1 && m.o.length === 3 ? 'Match nul' : 'Victoire ' + n)}</td><td><b>${nf(m.o[i])}</b></td><td>${a.p[i]} %</td></tr>`).join('')}</table>\n`;
  h += `<p class="maj">La probabilité est calculée à partir des cotes : plus la cote est basse, plus l'issue est jugée probable. <a href="/guide-cotes.html">Comment lire une cote ?</a></p>\n`;
  h += `<h2>Notre analyse</h2>\n${a.txt.map(t => `<p>${t}</p>`).join('\n')}\n`;
  const x = m.stx || {};
  if (x.f && (x.f[0] || x.f[1])) h += `<h2>Forme des équipes</h2>\n<table><tr><th>Équipe</th><th>5 derniers matchs</th></tr><tr><td>${esc(m.H)}</td><td>${esc(String(x.f[0] || '–').slice(0, 5).split('').join(' '))}</td></tr><tr><td>${esc(m.A)}</td><td>${esc(String(x.f[1] || '–').slice(0, 5).split('').join(' '))}</td></tr></table>\n<p class="maj">V = victoire · N = nul · D = défaite</p>\n`;
  h += `<h2>Notre pronostic</h2>\n<div class="box"><b>🎯 ${esc(a.prono.t)}</b><br>Un pronostic simple, basé sur les cotes et la forme des équipes. Sur PronoClub, vous pouvez le jouer (ou faire le vôtre) avec des pièces gratuites : aucun argent réel n'est misé.</div>\n`;
  h += `<h2>Comment parier gratuitement sur ${esc(m.H)} – ${esc(m.A)}</h2>\n<ol><li>Ouvrez <a href="/">PronoClub</a> : 20 000 pièces gratuites vous attendent chaque jour.</li><li>Trouvez ${esc(m.H)} – ${esc(m.A)} dans le programme ${m.day === today ? "du jour" : "du " + esc(fJour(m.t))}.</li><li>Touchez une cote, choisissez votre mise en pièces et validez.</li><li>Si vous avez raison, vous gagnez des diamants et vous grimpez dans le classement entre amis.</li></ol>\n`;
  const others = m.others.filter(o => o.id !== m.id).slice(0, 6);
  if (others.length) h += `<h2>Les autres pronos ${m.day === today ? "du jour" : "du " + esc(fJour(m.t))}</h2>\n<ul>${others.map(o => `<li><a href="/prono/${o.file}">${esc(o.H)} – ${esc(o.A)}</a> <span class="maj">(${esc(o.C)}, ${fHeure(o.t)})</span></li>`).join('')}</ul>\n`;
  h += `<div class="box">${comp ? `Toute la compétition : <a href="/${comp[1]}">nos conseils pour pronostiquer ${esc(comp[2])}</a> · ` : ''}<a href="/guide-types-de-paris.html">Les types de paris</a> · <a href="/guide-bien-debuter.html">Bien débuter</a></div>\n`;
  h += `<p><a class="btn" href="/">⚽ Parier gratuitement sur ce match</a></p>\n`;
  return h + foot;
}

/* ---------- page « Pronos du jour » ---------- */
function hubPage(byDay) {
  const url = `${SITE}/pronostics-du-jour.html`;
  // titre sans date : Google ne repasse pas tous les jours, une date dans son résultat paraîtrait périmée (la date reste dans la page)
  const title = `Pronostics du jour gratuits : matchs d'aujourd'hui et de demain — PronoClub`;
  const desc = `Les pronostics gratuits des grands matchs d'aujourd'hui et de demain : Ligue 1, Ligue des champions, Premier League, NBA… Cotes, analyse et prono, sans argent réel.`;
  let h = head(title, desc, url);
  h += `<h1>Pronostics du jour</h1>\n<p class="maj">Mis à jour automatiquement plusieurs fois par jour · ${esc(fJourAn(today + 'T12:00:00+01:00'))}</p>\n`;
  h += `<p>Retrouvez ici les grands matchs du moment avec leurs cotes, une analyse rapide et notre pronostic. Sur PronoClub, tous les paris sont <b>gratuits</b> : vous jouez avec des pièces offertes chaque jour, jamais avec de l'argent réel.</p>\n<p><a class="btn" href="/">⚽ Parier gratuitement</a></p>\n`;
  // tableaux « à venir » : seulement les matchs pas encore terminés, avec leurs cotes (les scores vont dans « Déjà terminés »)
  const fini = m => Array.isArray(m.s);
  const sec = (d, label) => { const L = (byDay[d] || []).filter(m => !fini(m)); if (!L.length) return '';
    return `<h2>${esc(label)}</h2>\n<table><tr><th>Heure</th><th>Match</th><th>Cotes</th></tr>${L.map(m => `<tr><td>${fHeure(m.t)}</td><td><a href="/prono/${m.file}">${esc(m.H)} – ${esc(m.A)}</a><br><span class="maj">${esc(m.f || '')} ${esc(m.C)}</span></td><td>${(m.o || []).map(nf).join(' · ')}</td></tr>`).join('')}</table>\n`;
  };
  const termines = d => (byDay[d] || []).filter(fini).map(m => { let r = ''; try { const a = analyse(m); r = ` · notre prono (${esc(a.prono.t)}) ${a.ok ? '✅' : '❌'}` } catch (e) { /* prono indisponible */ }
    return `<li><a href="/prono/${m.file}">${esc(m.H)} – ${esc(m.A)}</a> : <b>${m.s[0]}-${m.s[1]}</b>${r}</li>` }).join('');
  const a = sec(today, `Les matchs d'aujourd'hui (${fJour(today + 'T12:00:00+01:00')})`), b = sec(shift(1), `Les matchs de demain (${fJour(shift(1) + 'T12:00:00+01:00')})`), c = sec(shift(2), `Plus tard (${fJour(shift(2) + 'T12:00:00+01:00')})`);
  h += (a || b || c) ? a + b + c : `<p>Le programme des prochains matchs arrive bientôt. En attendant, tous les matchs sont dans <a href="/">l'appli PronoClub</a>.</p>\n`;
  const tAuj = termines(today);
  if (tAuj) h += `<h2>Déjà terminés aujourd'hui</h2>\n<ul>${tAuj}</ul>\n`;
  const y = byDay[shift(-1)] || [];
  if (y.length) h += `<h2>Les résultats d'hier</h2>\n<ul>${y.map(m => `<li><a href="/prono/${m.file}">${esc(m.H)} – ${esc(m.A)}</a> : ${Array.isArray(m.s) ? `<b>${m.s[0]}-${m.s[1]}</b>` : 'en attente'}</li>`).join('')}</ul>\n`;
  h += `<div class="box"><b>Par compétition :</b> ${COMP.map(c => `<a href="/${c[1]}">${esc(c[2])}</a>`).join(' · ')}</div>\n`;
  return h + foot;
}

/* ---------- pages par compétition : section mise à jour automatiquement ---------- */
function compSection(cp, all) {
  const name = cp[2], L = all.filter(m => inComp(cp, m.C));
  const up = L.filter(m => !Array.isArray(m.s) && !(m.s && !Array.isArray(m.s)) && m.day >= today).sort((a, b) => a.t.localeCompare(b.t)).slice(0, 14);
  const past = L.filter(m => Array.isArray(m.s)).sort((a, b) => b.t.localeCompare(a.t)).slice(0, 8);
  const link = m => m.file ? `<a href="/prono/${m.file}">${esc(m.H)} – ${esc(m.A)}</a>` : `${esc(m.H)} – ${esc(m.A)}`;
  let h = `<!--AUTO-->\n<p class="maj">🔄 Mis à jour automatiquement le ${esc(fJourAn(today + 'T12:00:00+01:00'))}</p>\n`;
  h += `<h2>Pronostic ${esc(name)} : les prochains matchs</h2>\n`;
  if (up.length) {
    h += `<table><tr><th>Date</th><th>Match</th><th>Cotes</th><th>Notre prono</th></tr>${up.map(m => { const a = analyse(m); return `<tr><td>${esc(fDayLabel(m.day))}<br><span class="maj">${fHeure(m.t)}</span></td><td>${link(m)}</td><td>${m.o.map(nf).join(' · ')}</td><td><b>${esc(a.prono.t)}</b></td></tr>` }).join('')}</table>\n`;
    h += `<p class="maj">Pronostics indicatifs calculés à partir des cotes et de la forme des équipes. Cliquez sur un match pour l'analyse complète.</p>\n<p><a class="btn" href="/">⚽ Parier gratuitement sur ces matchs</a></p>\n`;
    const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: `Prochains matchs de ${name}`, itemListElement: up.map((m, i) => ({ '@type': 'ListItem', position: i + 1,
      item: { '@type': 'SportsEvent', name: `${m.H} – ${m.A}`, startDate: m.t, eventStatus: 'https://schema.org/EventScheduled', eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
        location: { '@type': 'Place', name: `Stade de ${m.H}` }, homeTeam: { '@type': 'SportsTeam', name: m.H }, awayTeam: { '@type': 'SportsTeam', name: m.A }, ...(m.file ? { url: `${SITE}/prono/${m.file}` } : {}) } })) };
    h += `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n`;
  } else h += `<p>Pas de match de ${esc(name)} programmé dans les tout prochains jours. Cette page se met à jour toute seule : revenez bientôt, ou retrouvez <a href="/pronostics-du-jour.html">tous les pronos du jour</a>.</p>\n`;
  if (past.length) h += `<h2>Derniers résultats de ${esc(name)} et nos pronos</h2>\n<ul>${past.map(m => { const a = analyse(m); return `<li>${link(m)} : <b>${m.s[0]}-${m.s[1]}</b> · notre prono (${esc(a.prono.t)}) ${a.ok ? '✅' : '❌'}</li>` }).join('')}</ul>\n`;
  return h + `<!--/AUTO-->`;
}
function updateComp(cp, all) {
  const f = path.join(ROOT, cp[1]); if (!fs.existsSync(f)) return false;
  let s = fs.readFileSync(f, 'utf8'); const sec = compSection(cp, all), name = cp[2];
  if (s.includes('<!--AUTO-->')) s = s.replace(/<!--AUTO-->[\s\S]*?<!--\/AUTO-->/, sec);
  else { const i = s.indexOf('</p>', s.indexOf('class="btn"')); if (i < 0) return false; s = s.slice(0, i + 4) + '\n' + sec + s.slice(i + 4) }
  const SEO = {
    'pronostic-hockey.html': ['Pronostic hockey sur glace gratuit du jour — PronoClub', 'Pronostic hockey gratuit : les prochains matchs avec leurs cotes et notre prono, les grands championnats et notre méthode (gardien, fatigue, power-play, cage vide). Sans argent réel.', 'Pronostic hockey sur glace gratuit'],
    'pronostics-nhl.html': ['Pronostic NHL et hockey gratuit du jour — PronoClub', 'Pronostic NHL et hockey sur glace gratuit : les prochains matchs avec leurs cotes, notre prono et nos conseils, mis à jour chaque jour. Sans argent réel.', 'Pronostic NHL et hockey sur glace'],
    'pronostics-ligue-1.html': ['Pronostic Ligue 1 gratuit : nos pronos du jour — PronoClub', 'Pronostic Ligue 1 gratuit : chaque prochain match avec ses cotes, notre prono et la probabilité de chaque issue, mis à jour chaque jour. Sans argent réel.', 'Pronostic Ligue 1 gratuit'],
    'pronostics-ligue-des-champions.html': ['Pronostic Ligue des champions (Champions League) gratuit — PronoClub', 'Pronostic Ligue des champions et Champions League gratuit : les prochains matchs avec leurs cotes et notre prono, mis à jour chaque jour. Sans argent réel.', 'Pronostic Ligue des champions (Champions League)'] }[cp[1]];
  const T = SEO ? SEO[0] : `Pronostic ${esc(name)} gratuit du jour — PronoClub`,
    D = SEO ? SEO[1] : `Pronostic ${esc(name)} gratuit : les prochains matchs avec leurs cotes et notre prono, mis à jour chaque jour. Pariez entre amis sur PronoClub, sans argent réel.`,
    H = SEO ? SEO[2] : `Pronostic ${esc(name)}`;
  s = s.replace(/<title>[^<]*<\/title>/, `<title>${T}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${D}">`)
    .replace(/<h1>[^<]*<\/h1>/, `<h1>${H}</h1>`);
  return writeIf(f, s);
}

/* ---------- pages de match : non indexées (contenu automatique) ---------- */
const ADS = '<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-5089292083768259" crossorigin="anonymous"></script>';
const NOIDX = '<meta name="robots" content="noindex, follow">';
const noidx = h => h.includes(NOIDX) ? h : h.replace(ADS, NOIDX);

// emplacement de pub en bas des bilans (pub.js : jamais pour les abonnés Premium)
const PUB = `<div id="pubBas" class="pub-bas"></div>\n<script src="/pub.js?v=1" defer></script>\n`;
/* ---------- bilans de la semaine : une page par semaine terminée (lundi → dimanche), depuis data/bilan.json ---------- */
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const lundiDe = d => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7)); return t.toISOString().slice(0, 10) };
const plusJ = (d, n) => { const t = new Date(d + 'T12:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10) };
const jNum = t => t.getUTCDate() + (t.getUTCDate() === 1 ? 'er' : '');
const periode = l => { const a = new Date(l + 'T12:00:00Z'), b = new Date(plusJ(l, 6) + 'T12:00:00Z');
  return a.getUTCMonth() === b.getUTCMonth() ? `du ${jNum(a)} au ${jNum(b)} ${MOIS[b.getUTCMonth()]} ${b.getUTCFullYear()}`
    : `du ${jNum(a)} ${MOIS[a.getUTCMonth()]}${a.getUTCFullYear() !== b.getUTCFullYear() ? ' ' + a.getUTCFullYear() : ''} au ${jNum(b)} ${MOIS[b.getUTCMonth()]} ${b.getUTCFullYear()}` };
const semFichier = l => `semaine-${l}.html`;
function bilansSemaine(L) {
  const courant = lundiDe(today), S = {};
  for (const x of L) { const l = lundiDe(x.d); if (l < courant) (S[l] = S[l] || []).push(x) }
  const sem = Object.keys(S).filter(l => S[l].length >= 10).sort().slice(-12);
  const tot = L.length ? Math.round(L.filter(x => x.ok).length / L.length * 100) : 0;
  const taux = a => Math.round(a.filter(x => x.ok).length / a.length * 100), r = a => a.length ? taux(a) + ' %' : '–';
  const li = x => `<li>${esc(fJour(x.d + 'T12:00:00+01:00'))} · ${esc(x.H)} – ${esc(x.A)} <b>${x.s[0]}-${x.s[1]}</b> · prono : ${esc(x.p)}${x.c ? ` (cote ${nf(x.c)})` : ''} <span class="maj">${esc(x.C)}</span></li>`;
  const dir = path.join(ROOT, 'bilan'); fs.mkdirSync(dir, { recursive: true });
  sem.forEach((l, i) => {
    const W = S[l].sort((a, b) => a.d.localeCompare(b.d)), N = W.length, ok = W.filter(x => x.ok).length, p = taux(W);
    const pp = i ? taux(S[sem[i - 1]]) : null;
    const grp = {}; for (const x of W) { const k = x.C || 'Autres'; (grp[k] = grp[k] || [0, 0])[0]++; if (x.ok) grp[k][1]++ }
    const comps = Object.entries(grp).filter(e => e[1][0] >= 3).sort((a, b) => b[1][0] - a[1][0]).slice(0, 12);
    const best = W.filter(x => x.ok && x.c).sort((a, b) => b.c - a.c).slice(0, 5);
    const rates = W.filter(x => !x.ok && x.c).sort((a, b) => a.c - b.c).slice(0, 5);
    const sec = W.filter(x => !x.dc), dcs = W.filter(x => x.dc);
    const titre = `Bilan de la semaine ${periode(l)} : ${p} % de pronostics réussis`;
    const evo = pp === null ? '' : p > pp ? ` C'est mieux que la semaine précédente (${pp} %).` : p < pp ? ` C'est moins bien que la semaine précédente (${pp} %).` : ` C'est autant que la semaine précédente.`;
    let h = head(`${titre} — PronoClub`, `Tous nos pronostics de la semaine ${periode(l)} : ${N} matchs, ${ok} réussis (${p} %). Nos plus beaux coups, nos ratés et le détail par compétition.`, `${SITE}/bilan/${semFichier(l)}`);
    h += `<h1>${esc(titre)}</h1>\n<p>Cette semaine, PronoClub a donné un pronostic sur <b>${N} matchs</b> : <b>${ok}</b> se sont révélés justes, soit <b>${p} %</b>.${evo} Sur les 6 derniers mois, la moyenne est de ${tot} %. Comme chaque semaine, tous les résultats sont publiés, les bons comme les mauvais.</p>\n`;
    h += `<h2>Victoire sèche ou double chance</h2>\n<table><tr><th>Type de pronostic</th><th>Matchs</th><th>Réussite</th></tr><tr><td>Victoire sèche (favori net)</td><td>${sec.length}</td><td>${r(sec)}</td></tr><tr><td>Double chance (match plus serré)</td><td>${dcs.length}</td><td>${r(dcs)}</td></tr></table>\n`;
    if (best.length) h += `<h2>Nos plus beaux coups</h2>\n<p>Les pronostics « victoire » réussis avec la cote la plus haute, c'est-à-dire les moins évidents au départ :</p>\n<ul>${best.map(li).join('')}</ul>\n`;
    if (rates.length) h += `<h2>Nos plus gros ratés</h2>\n<p>Les favoris annoncés qui n'ont pas gagné, alors que leur cote était la plus basse :</p>\n<ul>${rates.map(li).join('')}</ul>\n<p>Même une cote de 1,30 laisse environ une chance sur quatre à la surprise : un favori n'est jamais une certitude.</p>\n`;
    if (comps.length) h += `<h2>Par compétition</h2>\n<table><tr><th>Compétition</th><th>Matchs</th><th>Réussite</th></tr>${comps.map(e => `<tr><td>${esc(e[0])}</td><td>${e[1][0]}</td><td>${Math.round(e[1][1] / e[1][0] * 100)} %</td></tr>`).join('')}</table>\n`;
    h += `<h2>Tous les matchs de la semaine</h2>\n<ul>${W.map(x => li(x).replace('</li>', ` ${x.ok ? '✅' : '❌'}</li>`)).join('')}</ul>\n`;
    const av = i ? `<a href="/bilan/${semFichier(sem[i - 1])}">← Semaine ${esc(periode(sem[i - 1]))}</a>` : '', ap = i < sem.length - 1 ? `<a href="/bilan/${semFichier(sem[i + 1])}">Semaine ${esc(periode(sem[i + 1]))} →</a>` : '';
    h += `<p>${[av, ap].filter(Boolean).join(' · ')}</p>\n<p>Un bon taux de réussite ne veut pas dire qu'on gagnerait de l'argent : les favoris rapportent peu. C'est pour cela que PronoClub se joue <b>uniquement avec des pièces gratuites</b>, sans argent réel. Le détail de la méthode est expliqué dans <a href="/bilan-pronostics.html">le bilan général de nos pronostics</a>.</p>\n<p><a class="btn" href="/pronostics-du-jour.html">⚽ Voir les pronostics du jour</a></p>\n`;
    writeIf(path.join(dir, semFichier(l)), h + PUB + foot);
  });
  return sem.slice().reverse().map(l => ({ l, N: S[l].length, p: taux(S[l]) }));
}

/* ---------- bilan des pronostics (historique conservé dans data/bilan.json) ---------- */
function bilan(all) {
  const f = path.join(ROOT, 'data', 'bilan.json');let B = {};try { B = JSON.parse(fs.readFileSync(f, 'utf8')) } catch (e) { }
  for (const m of all) if (Array.isArray(m.s) && m.o && m.o.length >= 2) { const a = analyse(m); B[m.id] = { d: m.day, C: m.C, H: m.H, A: m.A, s: m.s, p: a.prono.t, dc: a.prono.k.length > 1, ok: a.ok, c: a.prono.k.length > 1 ? null : m.o[a.prono.k[0]] } }
  const lim = shift(-180);for (const k of Object.keys(B)) if (B[k].d < lim) delete B[k];
  fs.mkdirSync(path.dirname(f), { recursive: true });writeIf(f, JSON.stringify(B));
  const L = Object.values(B).sort((a, b) => b.d.localeCompare(a.d)), N = L.length, ok = L.filter(x => x.ok).length, pc = x => N ? Math.round(x * 100) : 0;
  const grp = {};for (const x of L) { const k = x.C || 'Autres';(grp[k] = grp[k] || [0, 0])[0]++;if (x.ok) grp[k][1]++ }
  const comps = Object.entries(grp).filter(e => e[1][0] >= 3).sort((a, b) => b[1][0] - a[1][0]).slice(0, 15);
  const sec = L.filter(x => !x.dc), dcs = L.filter(x => x.dc), r = a => a.length ? Math.round(a.filter(x => x.ok).length / a.length * 100) + ' %' : '–';
  const winC = sec.filter(x => x.ok && x.c), avgC = winC.length ? (winC.reduce((a, b) => a + b.c, 0) / winC.length) : 0;
  const d30 = shift(-30), L30 = L.filter(x => x.d >= d30), r30 = r(L30);
  let SEM = [];try { SEM = bilansSemaine(L) } catch (e) { console.log('bilans de la semaine :', e.message) }
  const t = 'Bilan de nos pronostics : taux de réussite — PronoClub';
  let h = head(t, `Le bilan honnête des pronostics PronoClub : ${N} matchs analysés, ${N ? pc(ok / N) : 0} % de réussite, détail par compétition. Mis à jour automatiquement.`, `${SITE}/bilan-pronostics.html`);
  h += `<h1>Bilan de nos pronostics</h1>\n<p class="maj">🔄 Mis à jour automatiquement le ${esc(fJourAn(today + 'T12:00:00+01:00'))} · ${N} matchs terminés sur les 6 derniers mois</p>\n`;
  h += `<p>Sur chaque page de match, PronoClub donne un pronostic indicatif. Plutôt que de ne montrer que les réussites, cette page publie <b>tous</b> les résultats, bons comme mauvais, pour que chacun puisse juger de la fiabilité de la méthode.</p>\n`;
  if (!N) h += `<div class="box">Le bilan démarre : les premiers matchs terminés apparaîtront ici dans les prochaines heures.</div>\n`;
  else {
    h += `<div class="box"><b>${N}</b> pronostics · <b>${ok}</b> réussis · taux de réussite <b>${pc(ok / N)} %</b><br>Sur les 30 derniers jours : <b>${r30}</b> (${L30.length} matchs)</div>\n`;
    h += `<h2>Par type de pronostic</h2>\n<table><tr><th>Type</th><th>Matchs</th><th>Réussite</th></tr><tr><td>Victoire sèche (favori net)</td><td>${sec.length}</td><td>${r(sec)}</td></tr><tr><td>Double chance (match plus serré)</td><td>${dcs.length}</td><td>${r(dcs)}</td></tr></table>\n`;
    if (avgC) h += `<p>Quand un pronostic « victoire sèche » est réussi, la cote moyenne était de <b>${nf(avgC)}</b>. Pour qu'une série de paris sur des favoris soit rentable sur le long terme, il faudrait réussir plus de ${Math.round(100 / avgC)} % de ces paris : c'est la limite que fixe la cote (voir le guide <a href="/guide-cotes.html">comment lire une cote</a>).</p>\n`;
    if (comps.length) h += `<h2>Par compétition</h2>\n<table><tr><th>Compétition</th><th>Matchs</th><th>Réussite</th></tr>${comps.map(e => `<tr><td>${esc(e[0])}</td><td>${e[1][0]}</td><td>${Math.round(e[1][1] / e[1][0] * 100)} %</td></tr>`).join('')}</table>\n`;
    h += `<h2>Les 30 derniers matchs</h2>\n<ul>${L.slice(0, 30).map(x => `<li>${esc(fDayLabel(x.d))} · ${esc(x.H)} – ${esc(x.A)} <b>${x.s[0]}-${x.s[1]}</b> · prono : ${esc(x.p)} ${x.ok ? '✅' : '❌'} <span class="maj">${esc(x.C)}</span></li>`).join('')}</ul>\n`;
  }
  if (SEM.length) h += `<h2>Le bilan de chaque semaine</h2>\n<ul>${SEM.map(x => `<li><a href="/bilan/${semFichier(x.l)}">Semaine ${esc(periode(x.l))}</a> : ${x.p} % de réussite sur ${x.N} matchs</li>`).join('')}</ul>\n`;
  h += `<h2>Comment ces pronostics sont-ils calculés ?</h2>\n<p>La méthode est volontairement simple et transparente. Les cotes du marché sont transformées en probabilités (1 ÷ cote), puis corrigées pour retirer la marge du bookmaker. Si une équipe a au moins 55 % de chances, le pronostic est sa victoire. Sinon, le match est jugé serré et le pronostic devient « favori ou match nul » (double chance). La forme récente, le classement et les face-à-face sont affichés sur chaque page de match pour aider à se faire sa propre opinion.</p>\n`;
  h += `<p>Un taux de réussite élevé ne veut pas dire qu'on gagnerait de l'argent : les favoris rapportent peu. C'est justement pour cela que PronoClub se joue <b>uniquement avec des pièces gratuites</b>, sans argent réel. Pour comprendre pourquoi, lisez notre guide <a href="/guide-jeu-responsable.html">paris sportifs : les vrais risques</a>.</p>\n<p><a class="btn" href="/">⚽ Faire mes propres pronos gratuitement</a></p>\n`;
  return writeIf(path.join(ROOT, 'bilan-pronostics.html'), h + PUB + foot);
}


/* ---------- Pronos des experts (page publique) ---------- */
async function experts() {
  const r = await fetch(SB + 'pronos_experts', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}' });
  if (!r.ok) throw new Error('Supabase ' + r.status);
  const L = (await r.json()) || [];
  const t = 'Pronos des experts : les pronostics des meilleurs joueurs du jour — PronoClub';
  let h = head(t, `Les pronostics en cours des meilleurs joueurs PronoClub, classés par réputation (réussite, difficulté, régularité). Mis à jour plusieurs fois par jour.`, `${SITE}/pronos-des-experts.html`);
  h += `<h1>Les pronos des experts</h1>\n<p class="maj">🔄 Mis à jour automatiquement le ${esc(fJourAn(today + 'T12:00:00+01:00'))}</p>\n`;
  h += `<p>Sur PronoClub, chaque joueur a une <b>note de réputation sur 100</b>, calculée automatiquement à partir de ses vrais résultats : son taux de réussite, la difficulté des pronostics qu'il réussit (la cote moyenne), sa régularité semaine après semaine, sa forme sur les 30 derniers jours et le nombre de pronostics joués. Un joueur qui a gagné 2 paris sur 2 ne peut donc pas passer devant un joueur régulier sur des centaines de pronos.</p>\n`;
  h += `<p>Voici les joueurs les mieux notés en ce moment et les pronostics qu'ils ont joués pour les prochains matchs. C'est une source d'idées, pas une garantie : même les meilleurs se trompent souvent, et le sport reste imprévisible.</p>\n`;
  const top = L.filter(x => (x.rep && x.rep.nb >= 10)).slice(0, 12);
  if (!top.length) h += `<div class="box">Les experts apparaîtront ici dès que des joueurs auront assez de pronostics terminés.</div>\n`;
  for (const x of top) {
    const rp = x.rep || {};
    h += `<h2>${esc(x.pseudo)} · ${esc(rp.titre || '')}</h2>\n<p>Réputation <b>${rp.score ?? 0}/100</b> · division ${esc(rp.division || '')} · ${String(rp.taux ?? 0).replace('.', ',')} % de réussite sur ${rp.nb ?? 0} pronostics · cote moyenne des pronos réussis : ${rp.cote_moy ? nf(+rp.cote_moy) : '–'}</p>\n`;
    const P = (x.paris || []).slice(0, 4);
    if (!P.length) { h += `<p><i>Pas de prono en attente pour le moment.</i></p>\n`; continue }
    h += `<ul>${P.map(b => `<li><b>${esc(b.type || 'Pari')}</b> (cote ${b.odds ? nf(+b.odds) : '–'}) : ${(b.sels || []).map(s => `${esc(s.match || '')} → ${esc(s.pick || '')}${s.market ? ' <small>(' + esc(s.market) + ')</small>' : ''}`).join(' ; ')}</li>`).join('')}</ul>\n`;
  }
  h += `<h2>Comment suivre et copier un expert ?</h2>\n<p>Dans l'appli PronoClub, ouvrez l'onglet <b>Social → ⭐ Experts</b>. Touchez « Suivre » pour retrouver ses pronostics en premier, puis « Copier ce prono » pour l'ajouter à votre coupon en un clic. Tout se joue avec des pièces gratuites : <b>aucun argent réel</b> n'est misé.</p>\n`;
  h += `<h2>Conseils pour progresser</h2>\n<p>Les meilleurs joueurs ne parient pas sur tout : ils choisissent peu de matchs, qu'ils connaissent bien, et regardent la forme récente, les absences et l'enjeu avant de se décider. Ils évitent aussi les combinés trop longs, qui semblent rapporter beaucoup mais échouent presque toujours. Pour aller plus loin, lisez nos guides : <a href="/guide-analyser-un-match.html">analyser un match</a>, <a href="/guide-cotes.html">comprendre les cotes</a>, <a href="/guide-combines.html">bien utiliser les combinés</a> et <a href="/guide-erreurs-debutants.html">les erreurs de débutant</a>.</p>\n`;
  h += `<p><a href="/?experts">⭐ Voir les experts dans l'appli</a> · <a href="/bilan-pronostics.html">Le bilan de nos pronostics</a> · <a href="/guide-jeu-responsable.html">Jeu responsable</a></p>\n`;
  return writeIf(path.join(ROOT, 'pronos-des-experts.html'), h + foot);
}
/* ---------- Meilleurs pronostiqueurs du mois (page publique) ---------- */
async function meilleurs() {
  const call = async (f) => { const r = await fetch(SB + f, { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: '{}' }); if (!r.ok) throw new Error(f + ' ' + r.status); return (await r.json()) || [] };
  const pasAdmin = x => x && x.pseudo && x.pseudo.toLowerCase() !== 'mgdn367';
  const S = (await call('classement_saison')).filter(pasAdmin), R = (await call('classement_reputation')).filter(pasAdmin);
  const rep = new Map(R.map(x => [x.pseudo.toLowerCase(), x.rep || {}]));
  const mois = new Date(today + 'T12:00:00+01:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'Europe/Paris' });
  const ancre = p => 'j-' + String(p).toLowerCase().replace(/[^a-z0-9_-]/g, '-');
  const t = `Meilleurs pronostiqueurs du mois (${mois}) : le classement — PronoClub`;
  let h = head(t, `Le classement des meilleurs pronostiqueurs PronoClub en ${mois} : diamants gagnés, taux de réussite et réputation. Mis à jour plusieurs fois par jour.`, `${SITE}/meilleurs-pronostiqueurs.html`);
  h += `<h1>Les meilleurs pronostiqueurs du mois</h1>\n<p class="maj">🏆 Classement de ${esc(mois)} · 🔄 mis à jour automatiquement le ${esc(fJourAn(today + 'T12:00:00+01:00'))}</p>\n`;
  h += `<p>Chaque mois, les joueurs de PronoClub s'affrontent sur les vrais matchs de football, basket, tennis et hockey, avec des pièces gratuites. Chaque pronostic gagné rapporte des <b>diamants 💎</b> : ce classement montre qui en a gagné le plus depuis le début du mois. Le compteur repart à zéro le 1er de chaque mois, tout le monde a sa chance.</p>\n`;
  const top = S.filter(x => (x.mensuel || 0) > 0).slice(0, 20);
  if (!top.length) h += `<div class="box">Le classement du mois démarre : les premiers pronostiqueurs apparaîtront ici dès leurs premiers paris gagnés.</div>\n`;
  else {
    h += `<table>\n<tr><th>#</th><th>Joueur</th><th>💎 du mois</th><th>Réussite</th><th>Réputation</th></tr>\n`;
    top.forEach((x, i) => { const r = rep.get(x.pseudo.toLowerCase()) || {};
      h += `<tr id="${ancre(x.pseudo)}"><td>${i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</td><td><b>${esc(x.pseudo)}</b>${r.titre ? '<br><small>' + esc(r.titre) + '</small>' : ''}</td><td>${Number(x.mensuel).toLocaleString('fr-FR')}</td><td>${r.nb ? String(r.taux ?? 0).replace('.', ',') + ' %' : '–'}</td><td>${r.score != null ? r.score + '/100' : '–'}</td></tr>\n` });
    h += `</table>\n`;
  }
  const best = R.filter(x => x.rep && x.rep.nb >= 10).slice(0, 10);
  if (best.length) {
    h += `<h2>Les joueurs les plus fiables (réputation)</h2>\n<p>La réputation est une note sur 100 calculée sur tous les pronostics d'un joueur : réussite, difficulté des pronos réussis (cote moyenne), régularité et forme récente. Seuls les joueurs avec au moins 10 pronostics terminés sont classés.</p>\n<ol>`;
    h += best.map(x => `<li><b>${esc(x.pseudo)}</b> · ${x.rep.score}/100 · ${String(x.rep.taux ?? 0).replace('.', ',')} % de réussite sur ${x.rep.nb} pronostics</li>`).join('') + `</ol>\n`;
  }
  h += `<h2>Comment entrer dans le classement ?</h2>\n<p>Crée un compte gratuit, choisis tes matchs et place tes pronostics avec les pièces offertes chaque jour. Chaque pari gagné te rapporte des diamants et te fait monter. <b>Aucun argent réel</b> n'est misé : c'est un jeu entre passionnés.</p>\n`;
  h += `<h2>Conseils pour progresser</h2>\n<p>Les meilleurs joueurs ne parient pas sur tout : ils choisissent peu de matchs, qu'ils connaissent bien, et regardent la forme récente, les absences et l'enjeu avant de se décider. Ils évitent aussi les combinés trop longs, qui semblent rapporter beaucoup mais échouent presque toujours. Pour aller plus loin, lisez nos guides : <a href="/guide-analyser-un-match.html">analyser un match</a>, <a href="/guide-cotes.html">comprendre les cotes</a>, <a href="/guide-combines.html">bien utiliser les combinés</a> et <a href="/guide-erreurs-debutants.html">les erreurs de débutant</a>.</p>\n`;
  h += `<p><a href="/?classement">🏆 Voir le classement complet dans l'appli</a> · <a href="/pronos-des-experts.html">Les pronos des experts</a> · <a href="/bilan-pronostics.html">Le bilan de nos pronostics</a></p>\n`;
  return writeIf(path.join(ROOT, 'meilleurs-pronostiqueurs.html'), h + foot);
}
/* ---------- sitemap ---------- */
function sitemap() {
  const statics = fs.readdirSync(ROOT).filter(f => f.endsWith('.html') && !['index.html', '404.html', 'desabonnement.html'].includes(f) && !fs.readFileSync(path.join(ROOT, f), 'utf8').includes('noindex'));
  const dir = path.join(ROOT, 'prono'), pr = fs.existsSync(dir) ? fs.readdirSync(dir).filter(f => f.endsWith('.html')) : [];
  const lm = f => dayOf(fs.statSync(f).mtime);
  const urls = [[`${SITE}/`, today, '1.0'], ...statics.map(f => [`${SITE}/${f}`, f === 'pronostics-du-jour.html' ? today : lm(path.join(ROOT, f)), f === 'pronostics-du-jour.html' ? '0.9' : '0.6']),
    ...(fs.existsSync(path.join(ROOT, 'bilan')) ? fs.readdirSync(path.join(ROOT, 'bilan')).filter(f => f.endsWith('.html')).sort().reverse().map(f => [`${SITE}/bilan/${f}`, lm(path.join(ROOT, 'bilan', f)), '0.5']) : []),
];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${u[0]}</loc><lastmod>${u[1]}</lastmod><priority>${u[2]}</priority></url>`).join('\n')}\n</urlset>\n`;
}

/* ---------- main ---------- */
async function load() {
  const r = await fetch(SB + 'fix_auto_liste', { method: 'POST', headers: { apikey: KEY, Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_days: DAYS }) });
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + (await r.text()).slice(0, 200));
  return await r.json();
}
const writeIf = (f, s) => { if (fs.existsSync(f) && fs.readFileSync(f, 'utf8') === s) return false; fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, s); return true };

const data = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : await load();
const byDay = {}, ALL = [];
let n = 0;
for (const d of DAYS) {
  const L0 = (data[d] || []).filter(m => m && m.h && m.a && Array.isArray(m.o) && m.o.length >= 2 && m.o.every(x => x > 1))
    .map(m => ({ ...m, day: d, H: frn(m.h), A: frn(m.a), C: frc(m.c) || m.c || '' }));
  ALL.push(...L0);
  const L = L0.filter(m => m.big || TOP.test(m.C))
    .sort((a, b) => (b.big ? 1 : 0) - (a.big ? 1 : 0) || (TOP.test(b.C) ? 1 : 0) - (TOP.test(a.C) ? 1 : 0) || a.t.localeCompare(b.t))
    .slice(0, MAXJ).sort((a, b) => a.t.localeCompare(b.t));
  L.forEach(m => { m.file = `${d}-${slug(m.H)}-${slug(m.A)}.html`; m.others = L });
  byDay[d] = L;
  for (const m of L) if (writeIf(path.join(ROOT, 'prono', m.file), noidx(matchPage(m)))) n++;
}
{const dir = path.join(ROOT, 'prono');if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (f.endsWith('.html')) { const fp = path.join(dir, f);writeIf(fp, noidx(fs.readFileSync(fp, 'utf8'))) }}
try { bilan(ALL) } catch (e) { console.log('bilan:', e.message) }
const hub = writeIf(path.join(ROOT, 'pronostics-du-jour.html'), hubPage(byDay));
let nc = 0;for (const cp of COMP) if (updateComp(cp, ALL)) nc++;
try { await experts() } catch (e) { console.log('experts:', e.message) }
try { await meilleurs() } catch (e) { console.log('meilleurs:', e.message) }
writeIf(path.join(ROOT, 'sitemap.xml'), sitemap());
console.log(`${n} page(s) de match écrite(s), page du jour ${hub ? 'mise à jour' : 'inchangée'}, ${nc} page(s) de compétition mise(s) à jour, ${Object.values(byDay).reduce((a, b) => a + b.length, 0)} match(s) au total.`);
