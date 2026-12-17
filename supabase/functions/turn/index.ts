// PronoClub — serveurs relais (TURN : Metered Open Relay, ou Cloudflare) pour les appels entre téléphones en 4G/5G.
// Donne des accès temporaires (24 h) aux joueurs connectés. Les clés restent secrètes :
// secrets Supabase CF_TURN_KEY_ID et CF_TURN_TOKEN.
import { createClient } from "npm:@supabase/supabase-js@2";
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, apikey, authorization, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS" };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const b = await req.json().catch(() => ({}));
    if (typeof b.token !== "string" || !/^[0-9a-f-]{36}$/i.test(b.token)) return Response.json({ error: "session" }, { status: 401, headers: CORS });
    const { data } = await db.from("joueurs").select("id").eq("token", b.token).maybeSingle();
    if (!data) return Response.json({ error: "session" }, { status: 401, headers: CORS });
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
