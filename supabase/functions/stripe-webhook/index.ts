// PronoClub — reçoit les paiements Stripe et active le Premium.
// Secret à ajouter dans Supabase : STRIPE_WEBHOOK_SECRET (commence par « whsec_ »).
// À déployer SANS vérification JWT (Stripe n'envoie pas de clé Supabase).
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
// montant payé (centimes) -> nombre de mois
const OFFRES: Record<number, number> = { 399: 1, 1099: 3, 1999: 6, 3599: 12 };

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
async function signatureOk(body: string, header: string, secret: string) {
  const parts = Object.fromEntries(header.split(",").map((p) => p.split("=") as [string, string]));
  const t = parts["t"];
  const sigs = header.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !sigs.length || Math.abs(Date.now() / 1000 - Number(t)) > 600) return false;
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const mac = hex(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(t + "." + body)));
  return sigs.includes(mac);
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET");
  const body = await req.text();
  if (!secret || !(await signatureOk(body, req.headers.get("stripe-signature") || "", secret))) return new Response("signature", { status: 400 });
  const ev = JSON.parse(body);
  if (ev.type !== "checkout.session.completed" && ev.type !== "checkout.session.async_payment_succeeded") return new Response("ignoré");
  const s = ev.data?.object || {};
  if (s.payment_status !== "paid") return new Response("pas encore payé");
  const joueur = Number(s.client_reference_id), mois = OFFRES[Number(s.amount_total)];
  if (!joueur || !mois) { console.error("paiement non reconnu", s.id, s.client_reference_id, s.amount_total); return new Response("inconnu"); }
  const { error } = await db.rpc("premium_crediter", { p_session: s.id, p_joueur: joueur, p_mois: mois, p_montant: Number(s.amount_total) });
  if (error) { console.error(error); return new Response("erreur", { status: 500 }); }
  return new Response("ok");
});
