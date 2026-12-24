// Notifications « Mes paris en direct » : logique de la fonction serveur (supabase/functions/notifier/directs.ts),
// avec le vrai moteur de l'appli (extrait des fichiers js/ comme le fait le serveur) et une base simulée.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { directs } from "../supabase/functions/notifier/directs.ts";

const R = new URL("..", import.meta.url).pathname;
function moteurAppli() {
  // comme le serveur : les scripts js/… chargés par index.html, dans l'ordre
  const page = fs.readFileSync(R + "index.html", "utf8");
  const srcs = [...page.matchAll(/<script src="((?:js\/)?[\w.-]+\.js)(?:\?v=\d+)?"/g)].map((m) => m[1]).filter((f) => f === "app.js" || f.startsWith("js/"));
  const html = srcs.map((f) => fs.readFileSync(R + f, "utf8")).join("\n") + "\n" + page;
  const cut = (a, b) => { const i = html.indexOf(a), j = html.indexOf(b, i); if (i < 0 || j < 0) throw new Error("extraction " + a); return html.slice(i, j); };
  const src = cut("function pois(", "\n") + "\n" + cut("function weekId(", "\n") + "\n" + cut("const MARKETS=", "\nconst DEFI_GAIN") + "\n" +
    cut("/* ---------- Sports et marchés", "function findMatch") + "\nreturn {FIX,build,SPORTS,weekId,liveBuild};";
  return new Function(src)();
}
const PROG = JSON.parse(fs.readFileSync(R + "tests/fixtures/programme.json", "utf8"));
const day = Object.keys(PROG).find((d) => PROG[d].some((m) => m.sp === "foot" && m.e));
const brut = PROG[day].find((m) => m.sp === "foot" && m.e);

function scenario() {
  const E = moteurAppli(), faits = new Set(), notifs = [], live = { row: null };
  const db = {
    from(t) {
      const q = { _t: t, _f: {}, select() { return q; }, eq(k, v) { q._f[k] = v; return q; }, in() { return q; },
        then(res) {
          if (t === "live_ev") return res({ data: live.row ? [live.row] : [] });
          if (t === "notif_faits") return res({ count: faits.has(q._f.joueur_id + "|" + q._f.cle) ? 1 : 0 });
          return res({ data: [] });
        } };
      return q;
    },
  };
  const k = { db, moteur: async () => E, fixtures: async (d) => (d === day ? PROG[day] : []),
    marquer: async (j, c) => { const key = j + "|" + c; if (faits.has(key)) return false; faits.add(key); return true; },
    ajouter: async (j, type, titre) => { notifs.push({ j, type, titre }); } };
  return { k, live, notifs };
}
const joueur = (mk, opt) => ({ id: 7, etat: { bets: [{ id: "b1", status: "pending", stake: 100, odds: 2,
  sels: [{ matchId: day + "_" + brut.id, mk, opt, odds: 2, pick: "x", match: brut.h + " – " + brut.a, ko: Date.now() - 30 * 60e3 }] }] } });
const prefs = new Map([[7, { direct: true }]]);
const ligne = (s) => ({ id: brut.e, sp: "foot", lp: "soccer/all", lg: "L", h: brut.h, a: brut.a, t: new Date().toISOString(), st: "in", s, clk: "55'", det: "55'", ls: null, fin: 0 });

test("victoire de l'équipe à domicile : alerte « gagnant » au 1-0, « en danger » au 1-1, rien de plus au 2-1", async () => {
  const { k, live, notifs } = scenario(), js = [joueur("1x2", "1")];
  live.row = ligne([0, 0]); await directs(js, prefs, k); assert.equal(notifs.length, 0, "rien à 0-0");
  live.row = ligne([1, 0]); await directs(js, prefs, k); assert.equal(notifs.length, 1); assert.match(notifs[0].titre, /1-0 : ton pari passe gagnant/);
  await directs(js, prefs, k); assert.equal(notifs.length, 1, "pas deux fois la même alerte");
  live.row = ligne([1, 1]); await directs(js, prefs, k); assert.equal(notifs.length, 2); assert.match(notifs[1].titre, /1-1 : ton pari est en danger/);
  live.row = ligne([2, 1]); await directs(js, prefs, k); assert.equal(notifs.length, 2, "au plus 2 alertes par pari");
});

test("moins de 2,5 buts : rien au 1-0 (toujours gagnant comme au départ), « en danger » au 2-1", async () => {
  const { k, live, notifs } = scenario(), js = [joueur("ou25", "moins")];
  live.row = ligne([1, 0]); await directs(js, prefs, k); assert.equal(notifs.length, 0);
  live.row = ligne([2, 1]); await directs(js, prefs, k); assert.equal(notifs.length, 1); assert.match(notifs[0].titre, /en danger/);
});

test("réglage coupé : aucune alerte", async () => {
  const { k, live, notifs } = scenario();
  live.row = ligne([1, 0]); await directs([joueur("1x2", "1")], new Map([[7, { direct: false }]]), k);
  assert.equal(notifs.length, 0);
});
