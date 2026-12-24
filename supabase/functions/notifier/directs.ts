// PronoClub — notifications « Mes paris en direct » (fonction serveur notifier)
// Un but rend un pari simple gagnant, ou le met en danger (foot et hockey, vérifié chaque minute).
// Au plus 2 alertes par pari (une « gagnant », une « en danger ») ; rien à 0-0 ni quand le pari revient à son état
// de départ sans avoir changé avant ; marchés qui dépendent d'autre chose que le score (buteurs, mi-temps…) ignorés.
// k : outils de index.ts (base, moteur de l'appli, programme, anti-doublon, ajout d'une notification).
async function fait(db: any, jid: number, cle: string) {
  const { count } = await db.from("notif_faits").select("joueur_id", { count: "exact", head: true }).eq("joueur_id", jid).eq("cle", cle);
  return (count || 0) > 0;
}
export async function directs(js: any[], prefs: Map<number, Record<string, boolean>>, k: any) {
  const { db, moteur, fixtures, marquer, ajouter } = k;
  const C: any[] = [];
  for (const j of js) {
    if (!prefs.get(j.id)!.direct) continue;
    for (const b of (Array.isArray(j.etat?.bets) ? j.etat.bets : [])) {
      if (b.status !== "pending" || !Array.isArray(b.sels) || b.sels.length !== 1) continue;
      const x = b.sels[0], ko = Number(x.ko) || 0;
      if (Date.now() > ko && Date.now() - ko < 4 * 3600e3) C.push({ j, b, x });
    }
  }
  if (!C.length) return;
  const E = await moteur();
  const built = new Set<string>(), rows = new Map<string, any>(), ms = new Map<string, any>();
  for (const c of C) {
    const mid = String(c.x.matchId);
    if (mid.startsWith("L:")) { c.lid = mid.slice(2); continue; }
    const day = mid.slice(0, mid.indexOf("_"));
    if (!built.has(day)) { built.add(day); const arr = await fixtures(day); if (Array.isArray(arr) && arr.length) E.build(day, arr); }
    const m = (E.FIX[day] || []).find((z: any) => z.id === mid);
    if (m && m.e) { c.lid = m.e; ms.set(mid, m); }
  }
  const ids = [...new Set(C.map((c) => c.lid).filter(Boolean))];
  if (!ids.length) return;
  const { data } = await db.from("live_ev").select("*").in("id", ids.slice(0, 200));
  for (const r of data || []) rows.set(r.id, r);
  for (const c of C) {
    const r = rows.get(c.lid);
    if (!r || r.st !== "in" || !Array.isArray(r.s)) continue;
    const m = String(c.x.matchId).startsWith("L:") ? E.liveBuild(r) : ms.get(String(c.x.matchId));
    if (!m || !["foot", "hockey"].includes(m.sp)) continue;
    const h = Number(r.s[0]) || 0, a = Number(r.s[1]) || 0;
    if (h + a === 0) continue;
    const L = m._mk || (m._mk = E.SPORTS[m.sp].markets(m)), K = L.find((k: any) => k.key === c.x.mk);
    const op = K ? (K.parse ? K.parse(m, c.x.opt) : K.opts(m).find((o: any) => o.id === c.x.opt)) : null;
    if (!op || typeof op.fn !== "function" || op.fn.length > 2) continue;
    const ok = !!op.fn(h, a), ok0 = !!op.fn(0, 0), st = ok ? "gagnant" : "danger";
    if (ok === ok0 && !(await fait(db, c.j.id, `dir:${c.b.id}:${ok0 ? "danger" : "gagnant"}`))) continue;
    if (!(await marquer(c.j.id, `dir:${c.b.id}:${st}`))) continue;
    const sc = `${h}-${a}`, clk = String(r.clk || r.det || "").trim(), qui = c.x.match || "Ton match";
    if (ok) await ajouter(c.j.id, "direct", `⚽ ${sc} : ton pari passe gagnant !`, `${qui}${clk ? " (" + clk + ")" : ""} · ton prono : ${c.x.pick || ""}. Plus qu'à tenir jusqu'au bout 🤞`, "?paris");
    else await ajouter(c.j.id, "direct", `😬 ${sc} : ton pari est en danger`, `${qui}${clk ? " (" + clk + ")" : ""} · ton prono : ${c.x.pick || ""}. Il reste du temps pour un retournement !`, "?paris");
  }
}

