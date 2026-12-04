// Wishi : connexion par « clé » personnelle, sans email ni mot de passe.
// register : crée le compte et renvoie la clé ; login : échange une clé contre une session ;
// newcode : (connecté) génère une nouvelle clé.
import { createClient } from "npm:@supabase/supabase-js@2";

const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
function newCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  const s = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
  return s.slice(0, 4) + "-" + s.slice(4);
}
function normalize(code: string): string {
  return String(code || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
async function hash(code: string): Promise<string> {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("wishi:" + normalize(code)));
  return Array.from(new Uint8Array(d), (b) => b.toString(16).padStart(2, "0")).join("");
}
async function tokenFor(email: string): Promise<string> {
  const { data, error } = await admin.auth.admin.generateLink({ type: "magiclink", email });
  if (error) throw error;
  return data.properties.hashed_token;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "method" }, 405);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json({ error: "bad json" }, 400); }

  try {
    if (body.action === "register") {
      const name = String(body.name || "").trim().slice(0, 40);
      if (!name) return json({ error: "Prénom manquant" }, 400);
      const email = `w-${crypto.randomUUID()}@users.wishi.example.com`;
      const { data: created, error } = await admin.auth.admin.createUser({
        email, email_confirm: true, user_metadata: { wishi: true, name },
      });
      if (error || !created.user) throw error || new Error("createUser");
      const code = newCode();
      const { error: e2 } = await admin.from("wishi_logins").insert({ user_id: created.user.id, code_hash: await hash(code), email });
      if (e2) throw e2;
      return json({ code, token_hash: await tokenFor(email) });
    }

    if (body.action === "login") {
      const h = await hash(String(body.code || ""));
      const { data: row } = await admin.from("wishi_logins").select("email").eq("code_hash", h).maybeSingle();
      if (!row) {
        await new Promise((r) => setTimeout(r, 600));
        return json({ error: "Clé inconnue" }, 404);
      }
      return json({ token_hash: await tokenFor(row.email) });
    }

    if (body.action === "newcode") {
      const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
      const { data: u, error } = await admin.auth.getUser(jwt);
      if (error || !u.user) return json({ error: "Non connecté" }, 401);
      const { data: row } = await admin.from("wishi_logins").select("email").eq("user_id", u.user.id).maybeSingle();
      const email = row?.email || u.user.email;
      if (!email) return json({ error: "Compte sans email" }, 400);
      const code = newCode();
      const { error: e2 } = await admin.from("wishi_logins")
        .upsert({ user_id: u.user.id, code_hash: await hash(code), email, updated_at: new Date().toISOString() });
      if (e2) throw e2;
      return json({ code });
    }

    return json({ error: "action inconnue" }, 400);
  } catch (e) {
    console.error(e);
    return json({ error: "Erreur serveur" }, 500);
  }
});
