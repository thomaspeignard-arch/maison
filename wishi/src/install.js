// Installation de l'appli (Android/Chrome : vraie appli, donc présente dans le menu Partager)
let deferred = null;
const subs = new Set();
window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; subs.forEach((f) => f()); });
window.addEventListener('appinstalled', () => { deferred = null; localStorage.setItem('wishi-installed', '1'); subs.forEach((f) => f()); });
export const canInstall = () => !!deferred;
export const onInstallChange = (f) => { subs.add(f); return () => subs.delete(f); };
export const isStandalone = () => window.navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
export const isAndroid = () => /android/i.test(navigator.userAgent);
export const isIosDevice = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
export async function promptInstall() {
  if (!deferred) return false;
  deferred.prompt();
  const r = await deferred.userChoice;
  deferred = null; subs.forEach((f) => f());
  return r && r.outcome === 'accepted';
}
