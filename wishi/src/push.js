import { rpc } from './lib.js';

const VAPID = 'BAxo4hwY9CGYZ94-8tzd7JRu-uFby2ObBIUcUCa-sI033Qx7DZUoBLe7ZjeiQaKdI0ztHaCcmyxv3b0metQsdv4';

function b64u(s) {
  const p = '='.repeat((4 - (s.length % 4)) % 4);
  const b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/'));
  const a = new Uint8Array(b.length);
  for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
  return a;
}

export const isIos = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export const isStandalone = () => window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);

// 'on' | 'off' | 'install' (iPhone hors écran d'accueil) | 'unsupported' | 'denied'
export async function pushState() {
  if (isIos() && !isStandalone()) return 'install';
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'denied') return 'denied';
  try {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    return sub && Notification.permission === 'granted' && localStorage.getItem('wishi-push') === '1' ? 'on' : 'off';
  } catch (e) { return 'off'; }
}

const offList = (prefs) => Object.keys((prefs && prefs.notifOff) || {}).filter((k) => prefs.notifOff[k]);

export async function pushEnable(prefs) {
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Notifications refusées. Autorisez-les pour Wishi dans les réglages du téléphone.');
  const reg = await navigator.serviceWorker.ready;
  let sub = await reg.pushManager.getSubscription();
  if (!sub) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(VAPID) });
  await rpc('wishi_push_register', { p_sub: JSON.parse(JSON.stringify(sub)), p_off: offList(prefs) });
  localStorage.setItem('wishi-push', '1');
}

export async function pushDisable() {
  localStorage.removeItem('wishi-push');
  const reg = await navigator.serviceWorker.getRegistration();
  const sub = reg && (await reg.pushManager.getSubscription());
  if (sub) {
    await rpc('wishi_push_unregister', { p_endpoint: sub.endpoint }).catch(() => {});
    await sub.unsubscribe().catch(() => {});
  }
}

// à appeler quand les préférences de notification changent, ou au démarrage (rafraîchit l'abonnement)
export async function pushSync(prefs) {
  if (localStorage.getItem('wishi-push') !== '1' || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker.ready;
    const sub = await reg.pushManager.getSubscription();
    if (sub) await rpc('wishi_push_register', { p_sub: JSON.parse(JSON.stringify(sub)), p_off: offList(prefs) });
  } catch (e) { /* silencieux */ }
}
