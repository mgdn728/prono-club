// PronoClub — NEXUS (fonction Supabase « nexus »). Le moteur est dans moteur.js, les actions dans service.js.
// Secrets utilisés : GEMINI_API_KEY (principal), MISTRAL_API_KEY ou ANTHROPIC_API_KEY (secours), ASSISTANT_MODEL (facultatif).
import { createClient } from "npm:@supabase/supabase-js@2";
import { traiter } from "./service.js";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const env = Object.fromEntries(["GEMINI_API_KEY", "MISTRAL_API_KEY", "ANTHROPIC_API_KEY", "ASSISTANT_MODEL"].map((k) => [k, Deno.env.get(k) ?? ""]));

Deno.serve((req) => traiter(req, {
  env,
  fetcher: fetch,
  rpc: async (nom: string, args: Record<string, unknown>) => {
    const { data, error } = await db.rpc(nom, args);
    if (error) throw new Error(error.message);
    return data;
  },
  // La réponse se termine même si le téléphone coupe la connexion.
  // deno-lint-ignore no-explicit-any
  garder: (p: Promise<unknown>) => (globalThis as any).EdgeRuntime?.waitUntil(p),
}));
