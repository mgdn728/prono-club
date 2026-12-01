// PronoClub — Assistant IA (fonction Supabase « assistant »)
// Secret à ajouter dans Supabase : ANTHROPIC_API_KEY. Option : ASSISTANT_MODEL (par défaut claude-haiku-5-5).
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
    const key = Deno.env.get("ANTHROPIC_API_KEY");
    if (!key) return json({ error: "L'assistant n'est pas encore activé." }, 503);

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

    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model: Deno.env.get("ASSISTANT_MODEL") || "claude-haiku-5-5", max_tokens: 800, system, messages: msgs }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) {
      await db.rpc("assistant_rendre", { p_token: token });
      console.log("anthropic", r.status, JSON.stringify(j).slice(0, 300));
      return json({ error: "L'assistant est indisponible pour le moment. Réessaie dans un instant." }, 502);
    }
    const text = (j.content || []).filter((c: { type: string }) => c.type === "text").map((c: { text: string }) => c.text).join("\n").trim();
    return json({ text: text || "Je n'ai pas de réponse pour le moment.", restant: q.restant });
  } catch (e) {
    console.log("erreur", String(e));
    if (token) await db.rpc("assistant_rendre", { p_token: token }).catch(() => {});
    return json({ error: "Erreur de l'assistant. Réessaie." }, 500);
  }
});
