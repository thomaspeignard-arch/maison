// Envoie une notification push Wishi pour une ligne de wishi_notifs.
// Appelée par le trigger wishi_notif_push (pg_net), protégée par un jeton partagé (table wishi_push_cfg).
import webpush from "npm:web-push@3.6.7";
import { createClient } from "npm:@supabase/supabase-js@2";

const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
let cfg: any = null;

const ICON: Record<string, string> = { heart: "💖", visit: "👀", list: "✨", suggest: "💡", proposal: "🎁", gift: "🎁", thanks: "💌", friend: "🤝" };

Deno.serve(async (req) => {
  try {
    if (!cfg) {
      const { data } = await sb.from("wishi_push_cfg").select("*").eq("id", 1).single();
      cfg = data;
      webpush.setVapidDetails("mailto:noreply@example.com", cfg.vapid_pub, cfg.vapid_priv);
    }
    if (req.headers.get("x-wishi-token") !== cfg.token) return new Response("no", { status: 401 });
    const { id } = await req.json();
    const { data: n } = await sb.from("wishi_notifs").select("*").eq("id", id).single();
    if (!n) return new Response("skip");
    const text = /^[A-ZÀ-Ý]/.test(n.text) ? n.text : (n.actor_name || "Quelqu'un") + " " + n.text;
    const profile = n.link && n.link.profile;
    const url = "./" + (profile ? "?p=" + encodeURIComponent(profile) : n.kind === "thanks" || n.kind === "gift" ? "?t=moments" : "");
    const { data: subs } = await sb.from("wishi_push_subs").select("*").eq("user_id", n.user_id);
    let sent = 0;
    await Promise.all((subs || []).map(async (s: any) => {
      if ((s.off || []).includes(n.kind)) return;
      try {
        await webpush.sendNotification(s.sub, JSON.stringify({ title: (ICON[n.kind] || "🎁") + " Wishi", body: text.slice(0, 160), tag: "wishi-" + n.kind, url }), { TTL: 86400 });
        sent++;
      } catch (e: any) {
        if (e && (e.statusCode === 404 || e.statusCode === 410)) await sb.from("wishi_push_subs").delete().eq("endpoint", s.endpoint);
        console.log("push err", e?.statusCode, e?.body || String(e));
      }
    }));
    return new Response(JSON.stringify({ sent }), { headers: { "Content-Type": "application/json" } });
  } catch (e) {
    console.log("fatal", String(e));
    return new Response("err", { status: 500 });
  }
});
