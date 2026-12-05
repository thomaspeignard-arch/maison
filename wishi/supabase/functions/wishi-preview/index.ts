// Aperçu d'un article à partir de son lien : titre, image, prix, boutique (balises Open Graph / JSON-LD).
// Réservé aux utilisateurs connectés (verify_jwt).
const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

function decode(s: string) {
  return s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n)).replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16))).replace(/\s+/g, " ").trim();
}
function meta(html: string, keys: string[]) {
  for (const k of keys) {
    const re1 = new RegExp(`<meta[^>]+(?:property|name|itemprop)=["']${k}["'][^>]*content=["']([^"']*)["']`, "i");
    const re2 = new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name|itemprop)=["']${k}["']`, "i");
    const m = html.match(re1) || html.match(re2);
    if (m && m[1].trim()) return decode(m[1]);
  }
  return null;
}
function fromJsonLd(html: string) {
  const out: any = {};
  const blocks = [...html.matchAll(/<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const visit = (o: any) => {
    if (!o || typeof o !== "object") return;
    if (Array.isArray(o)) return o.forEach(visit);
    const t = [].concat(o["@type"] || []).join(",");
    if (/Product/i.test(t)) {
      if (!out.title && o.name) out.title = String(o.name);
      if (!out.image && o.image) out.image = typeof o.image === "string" ? o.image : Array.isArray(o.image) ? (typeof o.image[0] === "string" ? o.image[0] : o.image[0]?.url) : o.image.url;
      const offers = [].concat(o.offers || []) as any[];
      for (const ofr of offers) {
        const p = ofr?.price ?? ofr?.lowPrice ?? ofr?.priceSpecification?.price;
        if (out.price == null && p != null) out.price = p;
      }
      if (!out.brand && o.brand) out.brand = typeof o.brand === "string" ? o.brand : o.brand.name;
    }
    Object.values(o).forEach((v) => typeof v === "object" && visit(v));
  };
  for (const b of blocks) { try { visit(JSON.parse(b.trim())); } catch { /* ignore */ } }
  return out;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  try {
    const { url } = await req.json();
    let u: URL;
    try { u = new URL(url); } catch { return json({ error: "lien invalide" }, 400); }
    if (!/^https?:$/.test(u.protocol) || /^(localhost|127\.|10\.|192\.168\.|169\.254\.|\[|0\.)/.test(u.hostname) || /^\d+\.\d+\.\d+\.\d+$/.test(u.hostname)) return json({ error: "lien refusé" }, 400);
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 7000);
    const r = await fetch(u.href, {
      signal: ctrl.signal, redirect: "follow",
      headers: {
        "User-Agent": "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1",
        "Accept": "text/html,application/xhtml+xml", "Accept-Language": "fr-FR,fr;q=0.9",
      },
    });
    // lit au plus ~1,5 Mo
    const reader = r.body!.getReader();
    let html = "", size = 0;
    const dec = new TextDecoder();
    while (size < 1_500_000) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length; html += dec.decode(value, { stream: true });
    }
    try { reader.cancel(); } catch { /* ignore */ }
    clearTimeout(t);
    const ld = fromJsonLd(html);
    const titleTag = html.match(/<title[^>]*>([^<]*)<\/title>/i);
    let title = ld.title || meta(html, ["og:title", "twitter:title"]) || (titleTag ? decode(titleTag[1]) : null);
    let image = ld.image || meta(html, ["og:image:secure_url", "og:image", "twitter:image", "twitter:image:src"]);
    const priceRaw = ld.price ?? meta(html, ["product:price:amount", "og:price:amount", "price", "twitter:data1"]);
    const store = meta(html, ["og:site_name", "application-name"]) || ld.brand || null;
    let price: number | null = null;
    if (priceRaw != null) {
      const m = String(priceRaw).replace(/\s/g, "").replace(",", ".").match(/\d+(\.\d+)?/);
      if (m) price = Math.round(parseFloat(m[0]) * 100) / 100;
    }
    if (image) { try { image = new URL(image, r.url || u.href).href; } catch { image = null; } }
    if (title && store && title.length > store.length + 3) title = title.replace(new RegExp(`\\s*[|\\-–—:]\\s*${store.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s*$`, "i"), "");
    return json({ ok: r.ok, title: title ? title.slice(0, 140) : null, image, price, store: store ? decode(String(store)).slice(0, 60) : null, final: r.url || u.href });
  } catch (e) {
    return json({ error: String(e).slice(0, 120) }, 200);
  }
});
