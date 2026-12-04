import { createClient } from '@supabase/supabase-js';

export const SB_URL = 'https://btfnjnkqvuncwptqyhfo.supabase.co';
export const SB_KEY = 'sb_publishable_M7KA8xAtPpLlwox1gDXj8g_9UHe4xGf';

export const sb = createClient(SB_URL, SB_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'wishi-auth', detectSessionInUrl: false },
});

// ---------- auth (clé de connexion) ----------
export async function callAuth(action, body = {}, token) {
  const res = await fetch(SB_URL + '/functions/v1/wishi-auth', {
    method: 'POST',
    headers: { 'content-type': 'application/json', apikey: SB_KEY, authorization: 'Bearer ' + (token || SB_KEY) },
    body: JSON.stringify({ action, ...body }),
  });
  let data = {};
  try { data = await res.json(); } catch (e) { /* ignore */ }
  if (!res.ok) throw new Error(data.error || 'Erreur réseau');
  return data;
}

export async function signInWithToken(token_hash) {
  const { data, error } = await sb.auth.verifyOtp({ token_hash, type: 'magiclink' });
  if (error) throw error;
  return data.session;
}

// ---------- données ----------
export async function loadAll() {
  const q = await Promise.all([
    sb.from('wishi_profiles').select('*'),
    sb.from('wishi_managers').select('*'),
    sb.from('wishi_friends').select('*'),
    sb.from('wishi_items').select('*').order('created_at', { ascending: false }),
    sb.from('wishi_reservations').select('*'),
    sb.from('wishi_suggestions').select('*').order('created_at', { ascending: false }),
    sb.from('wishi_hearts').select('*').order('created_at', { ascending: false }).limit(300),
    sb.from('wishi_notifs').select('*').order('created_at', { ascending: false }).limit(150),
    sb.from('wishi_events').select('*').order('date'),
  ]);
  const err = q.find((r) => r.error);
  if (err) throw err.error;
  const [profiles, managers, friends, items, reservations, suggestions, hearts, notifs, events] = q.map((r) => r.data || []);
  return { profiles, managers, friends, items, reservations, suggestions, hearts, notifs, events };
}

export async function rpc(fn, args) {
  const { data, error } = await sb.rpc(fn, args || {});
  if (error) throw error;
  return data;
}

export async function must(promise) {
  const { data, error } = await promise;
  if (error) throw error;
  return data;
}

// ---------- images ----------
export async function resizeImage(file, max = 1000) {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').drawImage(bmp, 0, 0, w, h);
  return await new Promise((res) => c.toBlob(res, 'image/jpeg', 0.82));
}

export async function uploadImage(blob, uid) {
  const path = `${uid}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
  const { error } = await sb.storage.from('wishi-images').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
  if (error) throw error;
  return sb.storage.from('wishi-images').getPublicUrl(path).data.publicUrl;
}

export async function readQr(file) {
  if (!('BarcodeDetector' in window)) return { unsupported: true };
  try {
    const det = new window.BarcodeDetector({ formats: ['qr_code'] });
    const bmp = await createImageBitmap(file);
    const codes = await det.detect(bmp);
    return { value: codes[0] ? codes[0].rawValue : null };
  } catch (e) {
    return { unsupported: true };
  }
}

// ---------- formats ----------
export const money = (n) => (n == null || n === '' ? '' : Number(n).toLocaleString('fr-FR', { maximumFractionDigits: 2 }) + ' €');

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const MONTHS_S = ['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'];
export const parseDate = (s) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDay = (s) => { const d = parseDate(s); return d.getDate() + ' ' + MONTHS[d.getMonth()]; };
export const shortMonth = (s) => MONTHS_S[parseDate(s).getMonth()];

export function today() { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
export function nextBirthday(s) {
  if (!s) return null;
  const b = parseDate(s), t = today();
  let n = new Date(t.getFullYear(), b.getMonth(), b.getDate());
  if (n < t) n = new Date(t.getFullYear() + 1, b.getMonth(), b.getDate());
  return { date: n, days: Math.round((n - t) / 86400000), age: n.getFullYear() - b.getFullYear() };
}
export function daysUntilDate(s) { return Math.round((parseDate(s) - today()) / 86400000); }
export function ageOf(s) {
  if (!s) return null;
  const b = parseDate(s), t = today();
  let a = t.getFullYear() - b.getFullYear();
  if (t.getMonth() < b.getMonth() || (t.getMonth() === b.getMonth() && t.getDate() < b.getDate())) a--;
  return a;
}
export function timeAgo(ts) {
  const s = (Date.now() - new Date(ts).getTime()) / 1000;
  if (s < 60) return "à l'instant";
  if (s < 3600) return 'il y a ' + Math.floor(s / 60) + ' min';
  if (s < 86400) return 'il y a ' + Math.floor(s / 3600) + ' h';
  const d = Math.floor(s / 86400);
  return d === 1 ? 'hier' : 'il y a ' + d + ' jours';
}
export const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return ''; } };

// ---------- préférences locales ----------
export function loadPrefs() {
  try { return JSON.parse(localStorage.getItem('wishi-prefs') || '{}'); } catch (e) { return {}; }
}
export function savePrefs(p) { localStorage.setItem('wishi-prefs', JSON.stringify(p)); }

export async function shareOrCopy({ title, text, url, files }) {
  const payload = { title, text, url };
  if (files && navigator.canShare && navigator.canShare({ files })) payload.files = files;
  if (navigator.share) {
    try { await navigator.share(payload); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; }
  }
  try { await navigator.clipboard.writeText([text, url].filter(Boolean).join(' ')); return 'copied'; } catch (e) { return 'fail'; }
}
