// PronoClub — Assistant IA (fonction Supabase « assistant »)
// Secret à ajouter dans Supabase : GEMINI_API_KEY (gratuit, Google AI Studio), ou MISTRAL_API_KEY, ou ANTHROPIC_API_KEY.
// Ordre utilisé : Gemini, puis Mistral, puis Anthropic. Option : ASSISTANT_MODEL.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, "Content-Type": "application/json" } });

const SYSTEM = `Tu es « l'Assistant IA PronoClub », intégré au site prono-club.fr : un jeu de pronostics sportifs 100 % gratuit, où l'on parie des pièces virtuelles, jamais d'argent réel.

Ton rôle : expliquer les statistiques d'un match, comparer deux équipes, répondre aux questions sportives et donner des pronostics sur tous les marchés disponibles (résultat, double chance, les deux équipes marquent, plus/moins de buts, score exact, buteur, handicap, écart, etc.).

RÈGLES OBLIGATOIRES :
1. Réponds en français simple, de façon claire et courte (en général 80 à 180 mots), avec des listes quand c'est utile. Pas de tableau.
2. Sépare TOUJOURS ce qui est réel de ce qui est estimé :
   - « 📊 Données réelles » : uniquement les informations présentes dans le bloc DONNÉES ci-dessous (programme, score, forme, classement, face-à-face, cotes affichées sur PronoClub).
   - « 🔮 Estimations » : les probabilités (calculées à partir des cotes PronoClub) et ton avis de pronostic.
   - Si tu utilises tes connaissances générales (effectifs, histoire d'un club…), écris « 💡 À vérifier (connaissances générales, peuvent dater) ».
3. N'invente jamais un chiffre présenté comme réel. Si une donnée manque (blessés, compositions…), dis-le simplement.
4. Pour un pronostic : donne ton choix, la cote PronoClub correspondante et la probabilité estimée, puis une phrase de prudence courte (« le sport reste imprévisible »). Ne promets jamais un gain.
5. Les cotes et probabilités fournies sont celles de PronoClub (calculées à partir de données publiques), pas celles d'un bookmaker.
6. Ne pousse jamais à parier de l'argent réel. Si on te le demande, rappelle les risques et le numéro Joueurs Info Service : 09 74 75 13 13 (gratuit, 8 h-2 h). PronoClub se joue uniquement avec des pièces gratuites.
7. Reste sur le sport, les pronostics et PronoClub. Pour toute autre demande, réponds poliment en une phrase que tu es spécialisé dans le sport.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Méthode non autorisée" }, 405);
  let token = "";
  try {
    const body = await req.json();
    token = String(body.token || "");
    const messages = Array.isArray(body.messages) ? body.messages : [];
    if (!/^[0-9a-f-]{36}$/i.test(token) || !messages.length) return json({ error: "Connecte-toi pour utiliser l'assistant." }, 401);
    const gkey = Deno.env.get("GEMINI_API_KEY"), mkey = Deno.env.get("MISTRAL_API_KEY"), akey = Deno.env.get("ANTHROPIC_API_KEY");
    if (!gkey && !mkey && !akey) return json({ error: "L'assistant n'est pas encore activé." }, 503);

    const { data: q, error: qe } = await db.rpc("assistant_compter", { p_token: token });
    if (qe) return json({ error: "Connecte-toi pour utiliser l'assistant." }, 401);
    if (!q?.ok) return json({ error: `Tu as utilisé tes ${q?.lim ?? 15} questions du jour. Reviens demain !`, restant: 0 }, 429);

    let msgs = messages.slice(-12).map((m: { role?: string; content?: unknown }) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content ?? "").slice(0, 1500),
    })).filter((m: { content: string }) => m.content.trim());
    while (msgs.length && msgs[0].role !== "user") msgs = msgs.slice(1);
    if (!msgs.length) return json({ error: "Question vide." }, 400);

    const now = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "full", timeStyle: "short" }).format(new Date());
    const system = `${SYSTEM}\n\nDate et heure actuelles (Paris) : ${now}.\n\nDONNÉES (fournies par PronoClub) :\n${String(body.ctx || "Aucun match sélectionné.").slice(0, 16000)}`;

    let text = "", ok = false, info = "";
    if (gkey) {
      // Google Gemini (offre gratuite) — si un modèle est surchargé, on essaie le suivant
      const env = Deno.env.get("ASSISTANT_MODEL");
      const models = [...(env ? [env] : []), "gemini-flash-latest", "gemini-flash-lite-latest", "gemini-3.6-flash", "gemini-3.5-flash-lite", "gemini-3.1-flash-lite"];
      const body = JSON.stringify({
        systemInstruction: { parts: [{ text: system }] },
        contents: msgs.map((m: { role: string; content: string }) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
        generationConfig: { maxOutputTokens: 4096, temperature: 0.4 },
      });
      const t0 = Date.now();
      for (let i = 0; i < models.length && !ok; i++) {
        // chaque modèle a 35 s max, et on s'arrête à 100 s au total : la réponse ne peut plus rester bloquée
        const reste = 100000 - (Date.now() - t0);
        if (reste < 5000) { info += " [temps dépassé]"; break; }
        let r: Response;
        try {
          r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${models[i]}:generateContent`, {
            method: "POST", headers: { "x-goog-api-key": gkey, "content-type": "application/json" }, body,
            signal: AbortSignal.timeout(Math.min(35000, reste)),
          });
        } catch (e) { info += ` [${models[i]}] délai dépassé`; continue; }
        const j = await r.json().catch(() => ({}));
        info += ` [${models[i]}] ${r.status} ${JSON.stringify(j).slice(0, 200)}`;
        if (r.ok) {
          const parts = j?.candidates?.[0]?.content?.parts || [];
          text = parts.filter((x: { text?: string; thought?: boolean }) => x.text && !x.thought).map((x: { text: string }) => x.text).join("").trim();
          ok = !!text;
        } else if (r.status === 401 || r.status === 403) break; // clé refusée : inutile d'essayer les autres
        else if (r.status === 429 || r.status >= 500) await new Promise((res) => setTimeout(res, 600));
      }
    } else if (mkey) {
      // Mistral (gratuit) — 1 requête par seconde max : on réessaie une fois si c'est occupé
      const call = () => fetch("https://api.mistral.ai/v1/chat/completions", {
        method: "POST",
        headers: { "Authorization": "Bearer " + mkey, "content-type": "application/json" },
        body: JSON.stringify({ model: Deno.env.get("ASSISTANT_MODEL") || "mistral-small-latest", max_tokens: 800, temperature: 0.4, messages: [{ role: "system", content: system }, ...msgs] }),
      });
      let r = await call();
      if (r.status === 429) { await new Promise((res) => setTimeout(res, 1500)); r = await call(); }
      const j = await r.json().catch(() => ({}));
      ok = r.ok; info = r.status + " " + JSON.stringify(j).slice(0, 300);
      const c = j?.choices?.[0]?.message?.content;
      text = (Array.isArray(c) ? c.map((x: { text?: string }) => x.text || "").join("") : String(c || "")).trim();
    } else {
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "x-api-key": akey!, "anthropic-version": "2023-06-01", "content-type": "application/json" },
        body: JSON.stringify({ model: Deno.env.get("ASSISTANT_MODEL") || "claude-haiku-5-5", max_tokens: 800, system, messages: msgs }),
      });
      const j = await r.json().catch(() => ({}));
      ok = r.ok; info = r.status + " " + JSON.stringify(j).slice(0, 300);
      text = (j.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n").trim();
    }
    if (!ok) {
      await db.rpc("assistant_rendre", { p_token: token });
      console.log("ia", info);
      return json({ error: "L'assistant est très demandé en ce moment. Réessaie dans quelques secondes." }, 502);
    }
    return json({ text: text || "Je n'ai pas de réponse pour le moment.", restant: q.restant });
  } catch (e) {
    console.log("erreur", String(e));
    if (token) await db.rpc("assistant_rendre", { p_token: token }).catch(() => {});
    return json({ error: "Erreur de l'assistant. Réessaie." }, 500);
  }
});
