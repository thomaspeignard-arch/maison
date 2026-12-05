import { render } from 'preact';
import './install.js';
import { useState, useEffect, useMemo, useRef } from 'preact/hooks';
import { html, Icon, Av } from './ui.js';
import { sb, loadAll, rpc, loadPrefs, savePrefs } from './lib.js';
import { levelOf } from './avatars.js';
import { Onboarding, KeyScreen, SetupProfile } from './onboarding.js';
import { MyList } from './list.js';
import { Friends } from './friends.js';
import { AddSheet } from './add.js';
import { Moments } from './moments.js';
import { Me } from './me.js';
import { NotifSheet, notifText } from './notifs.js';
import { HeartSheet as HeartSheetLazy } from './hearts.js';
import { FeedbackLayer } from './feedback.js';
import { pushSync } from './push.js';
import { Tour, tourStep, setTourStep } from './tour.js';

// invitation dans l'URL : on la garde jusqu'à ce qu'elle soit acceptée
(() => {
  const p = new URLSearchParams(location.search);
  const i = p.get('i');
  if (i) {
    localStorage.setItem('wishi-invite', i.trim().toLowerCase());
  }
  if (p.get('cp')) localStorage.setItem('wishi-coparent', p.get('cp').trim().toLowerCase());
  if (p.get('su') || p.get('sx') || p.get('st')) sessionStorage.setItem('wishi-share', JSON.stringify({ url: p.get('su'), text: p.get('sx'), title: p.get('st') }));
  if (p.get('su') || p.get('sx') || p.get('st')) history.replaceState(null, '', location.pathname);
  if (p.get('p') || p.get('t')) sessionStorage.setItem('wishi-nav', JSON.stringify({ p: p.get('p'), t: p.get('t') }));
  if (i || p.get('cp') || p.get('p') || p.get('t')) history.replaceState(null, '', location.pathname);
})();

function derive(data, me) {
  const managed = new Set(data.managers.filter((m) => m.user_id === me).map((m) => m.profile_id));
  const myProfile = data.profiles.find((p) => p.owner_user === me && p.kind === 'self');
  data.profiles.forEach((p) => { if (p.owner_user === me) managed.add(p.id); });
  const myProfiles = data.profiles.filter((p) => managed.has(p.id)).sort((a, b) => (a.kind === 'self' ? -1 : b.kind === 'self' ? 1 : a.name.localeCompare(b.name)));
  const friendIds = data.friends.filter((f) => f.user_id === me).map((f) => f.friend_id);
  const friendSet = new Set(friendIds);
  const selfOf = {};
  data.profiles.forEach((p) => { if (p.kind === 'self') selfOf[p.owner_user] = p; });
  const otherProfiles = data.profiles.filter((p) => !managed.has(p.id))
    .sort((a, b) => (a.kind === b.kind ? a.name.localeCompare(b.name) : a.kind === 'self' ? -1 : 1));
  const resByItem = {};
  data.reservations.forEach((r) => { resByItem[r.item_id] = r; });
  const profById = {};
  data.profiles.forEach((p) => { profById[p.id] = p; });
  const managersOf = (pid) => data.managers.filter((m) => m.profile_id === pid).map((m) => m.user_id);
  const nameOf = (uid) => (uid === me ? 'Vous' : selfOf[uid] ? selfOf[uid].name : 'Un proche');
  const openItems = (pid) => data.items.filter((i) => i.profile_id === pid && !i.received_at)
    .sort((a, b) => b.likes - a.likes || new Date(b.created_at) - new Date(a.created_at));
  return { managed, myProfile, myProfiles, friendIds, friendSet, selfOf, otherProfiles, resByItem, profById, managersOf, nameOf, openItems };
}

function App() {
  const [session, setSession] = useState(undefined);
  const [data, setData] = useState(null);
  const [err, setErr] = useState(null);
  const [tab, setTab] = useState('list');
  const [listPid, setListPid] = useState(null);
  const [friendPid, setFriendPid] = useState(null);
  const [sheet, setSheet] = useState(null);
  const [toastMsg, setToastMsg] = useState(null);
  const [banner, setBanner] = useState(null);
  const [fb, setFb] = useState(null);
  const [tour, setTour] = useState(tourStep()); // nom de l'écran commenté
  const [newKey, setNewKey] = useState(null);
  const [prefs, setPrefsState] = useState(loadPrefs());
  const seenNotifs = useRef(null);
  const toastTimer = useRef(null);

  const me = session && session.user.id;

  useEffect(() => {
    sb.auth.getSession().then(({ data: s }) => setSession(s.session || null));
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s || null));
    return () => sub.subscription.unsubscribe();
  }, []);

  const reload = async () => {
    try {
      const d = await loadAll();
      setData(d);
      setErr(null);
      // bannière pour les nouvelles notifications
      const unread = d.notifs.filter((n) => !n.read);
      if (seenNotifs.current) {
        const off = loadPrefs().notifOff || {};
        const fresh = unread.find((n) => !seenNotifs.current.has(n.id) && !off[n.kind]);
        if (fresh && !(sheet && sheet.kind === 'notifs')) {
          setBanner(fresh);
          setTimeout(() => setBanner((b) => (b && b.id === fresh.id ? null : b)), 5000);
        }
      }
      seenNotifs.current = new Set(d.notifs.map((n) => n.id));
      return d;
    } catch (e) {
      setErr(e.message || String(e));
    }
  };

  useEffect(() => {
    if (!session) { setData(null); seenNotifs.current = null; return; }
    reload();
    const t = setInterval(() => { if (document.visibilityState === 'visible') reload(); }, 30000);
    const v = () => { if (document.visibilityState === 'visible') reload(); };
    document.addEventListener('visibilitychange', v);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', v); };
  }, [me]);

  const d = useMemo(() => (data && me ? derive(data, me) : null), [data, me]);

  // ouverture depuis une notification push (paramètres d'URL ou message du service worker)
  const navTo = (nav) => {
    if (!nav || !d) return;
    if (nav.p && d.profById[nav.p]) {
      if (d.managed.has(nav.p)) { setListPid(nav.p); setTab('list'); } else { setFriendPid(nav.p); setTab('friends'); }
    } else if (nav.t) setTab(nav.t);
    setSheet(null);
  };
  useEffect(() => {
    if (!d || !d.myProfile) return;
    const raw = sessionStorage.getItem('wishi-nav');
    if (raw) { sessionStorage.removeItem('wishi-nav'); try { navTo(JSON.parse(raw)); } catch (e) { /* ignore */ } }
    pushSync(loadPrefs());
    const shr = sessionStorage.getItem('wishi-share');
    if (shr) { sessionStorage.removeItem('wishi-share'); try { setTimeout(() => open('add', { shared: JSON.parse(shr) }), 50); } catch (e) { /* ignore */ } }
  }, [d && d.myProfile && d.myProfile.id]);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const h = (ev) => {
      if (!ev.data || !ev.data.open) return;
      const u = new URL(ev.data.open);
      reload().then(() => navTo({ p: u.searchParams.get('p'), t: u.searchParams.get('t') }));
    };
    navigator.serviceWorker.addEventListener('message', h);
    return () => navigator.serviceWorker.removeEventListener('message', h);
  });

  // invitation en attente
  useEffect(() => {
    if (!d || !d.myProfile) return;
    const cp = localStorage.getItem('wishi-coparent');
    if (cp) {
      rpc('wishi_accept_coparent', { p_code: cp }).then(async (r) => {
        localStorage.removeItem('wishi-coparent');
        if (r && r.ok) {
          await reload();
          setListPid(r.kid_id); setTab('list');
          toast(`Vous gérez maintenant la liste de ${r.kid} avec ${r.name} !`);
        } else if (r && r.error !== 'self') toast("Ce lien co-parent n'est plus valable");
      }).catch(() => {});
    }
    const code = localStorage.getItem('wishi-invite');
    if (!code) return;
    rpc('wishi_accept_invite', { p_code: code }).then((r) => {
      localStorage.removeItem('wishi-invite');
      if (r && r.ok) {
        toast(r.already ? `${r.name} fait déjà partie de vos proches` : `Vous êtes maintenant proches avec ${r.name} !`);
        reload();
        setTab('friends');
      } else if (r && r.error !== 'self') toast("Ce lien d'invitation n'est plus valable");
    }).catch(() => {});
  }, [d && d.myProfile && d.myProfile.id]);

  function toast(m) {
    setToastMsg(m);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMsg(null), 3200);
  }
  const setPrefs = (p) => { const n = { ...prefs, ...p }; setPrefsState(n); savePrefs(n); };
  const open = (kind, props = {}) => setSheet({ kind, props });
  const close = () => setSheet(null);
  const xp = async (n) => {
    try {
      const v = await rpc('wishi_add_xp', { p_xp: n });
      if (typeof v === 'number') {
        const before = levelOf(d.myProfile.xp);
        setData((old) => ({ ...old, profiles: old.profiles.map((p) => (p.id === d.myProfile.id ? { ...p, xp: v } : p)) }));
        if (levelOf(v) > before) setTimeout(() => toast(`Niveau ${levelOf(v)} ! De nouveaux avatars sont débloqués`), 1200);
      }
    } catch (e) { /* xp non bloquant */ }
  };
  const go = (t, opts = {}) => {
    if (opts.profile) {
      if (d.managed.has(opts.profile)) setListPid(opts.profile); else setFriendPid(opts.profile);
      t = d.managed.has(opts.profile) ? 'list' : 'friends';
    }
    setTab(t);
    close();
  };

  if (session === undefined) return html`<div class="app"><div class="onb"><div class="spin"></div></div></div>`;
  if (!session) return html`<div class="app"><${Onboarding} onKey=${setNewKey} /></div>`;
  if (newKey) return html`<div class="app"><${KeyScreen} code=${newKey} onDone=${() => { setNewKey(null); reload(); }} /></div>`;
  if (!data) {
    return html`<div class="app"><div class="onb">
      ${err ? html`<div class="card col"><span class="b">Connexion impossible</span><span class="muted small">${err}</span>
        <button class="btn yellow" onClick=${reload}>Réessayer</button>
        <button class="link" onClick=${() => sb.auth.signOut()}>Se déconnecter</button></div>` : html`<div class="spin"></div>`}
    </div></div>`;
  }
  if (!d.myProfile) return html`<div class="app"><${SetupProfile} onDone=${reload} /></div>`;

  const ctx = { restartTour: () => { setTourStep(0); setTour(0); setTab('list'); }, me, data, d, reload, toast, open, close, xp, prefs, setPrefs, go, setData, listPid, setListPid, friendPid, setFriendPid };
  const unread = data.notifs.filter((n) => !n.read && !(prefs.notifOff || {})[n.kind]).length;
  const lvl = levelOf(d.myProfile.xp);
  const xpIn = (d.myProfile.xp || 0) % 100;

  const TABS = [['list', 'Mes listes', 'list'], ['friends', 'Proches', 'users'], ['add'], ['moments', 'Moments', 'cal'], ['me', 'Moi', 'user']];

  return html`<div class="app" onScroll=${(e) => { if (e.currentTarget.scrollTop) e.currentTarget.scrollTop = 0; }}>
    <header class="hdr">
      <div class="hdr-row">
        <div class="logo"><span class="logo-box"><${Icon} n="gift" s=${21} w=${2.6} /></span><span class="logo-txt">wishi</span></div>
        <div class="hdr-btns">
          <button class="ibtn" aria-label="Commenter l'appli (testeurs)" onClick=${() => {
            const names = { list: 'Ma liste', friends: 'Proches', moments: 'Moments', me: 'Moi' };
            const h = document.querySelector('.sheet .h1');
            setFb(names[tab] + (sheet ? ' › ' + (h ? h.innerText.slice(0, 40) : sheet.kind) : ''));
          }}><span style="font-size:20px">💬</span></button>
          <button class="ibtn pink" aria-label="Envoyer des cœurs" onClick=${() => open('heart')}>
            <${Icon} n="heart" fill="#fff" /></button>
          <button class="ibtn" aria-label=${'Notifications' + (unread ? ', ' + unread + ' non lues' : '')} onClick=${() => open('notifs')}>
            <${Icon} n="bell" />${unread > 0 && html`<span class="dot">${unread > 99 ? '99+' : unread}</span>`}</button>
        </div>
      </div>
      <div class="xp"><span class="lvl" title=${"Niveau " + lvl}><span>${lvl}</span></span><div class="xpbar"><div style=${{ width: xpIn + '%' }}></div></div><span class="xptxt">${xpIn}/100 XP</span></div>
    </header>
    ${err && html`<div class="err" style="margin:8px 16px 0">Hors ligne ? ${err}</div>`}
    <main class="main" key=${tab}>
      ${tab === 'list' && html`<${MyList} ctx=${ctx} />`}
      ${tab === 'friends' && html`<${Friends} ctx=${ctx} />`}
      ${tab === 'moments' && html`<${Moments} ctx=${ctx} />`}
      ${tab === 'me' && html`<${Me} ctx=${ctx} />`}
    </main>
    <nav class="tabs">
      ${TABS.map(([id, label, ic]) => id === 'add'
        ? html`<button class="plus" aria-label="Ajouter un vœu" onClick=${() => open('add', { pid: tab === 'list' && listPid ? listPid : d.myProfile.id })}><${Icon} n="plus" s=${30} w=${3.2} /></button>`
        : html`<button id=${'tab-' + id} class=${'tab' + (tab === id ? ' on' : '')} aria-current=${tab === id ? 'page' : null} onClick=${() => setTab(id)}>
            <span class="ic"><${Icon} n=${ic} /></span>${label}</button>`)}
    </nav>
    ${sheet && html`<div class="ov" onClick=${close}><div class="sheet" role="dialog" aria-modal="true" onClick=${(e) => e.stopPropagation()}>
      ${sheet.kind === 'add' && html`<${AddSheet} ctx=${ctx} ...${sheet.props} />`}
      ${sheet.kind === 'notifs' && html`<${NotifSheet} ctx=${ctx} />`}
      ${sheet.kind === 'heart' && html`<${HeartSheetLazy} ctx=${ctx} ...${sheet.props} />`}
      ${sheet.kind === 'custom' && sheet.props.render(ctx)}
    </div></div>`}
    ${banner && html`<button class="banner" onClick=${() => { setBanner(null); open('notifs'); }}>
      <${Av} id=${(d.selfOf[banner.actor] || {}).avatar || 'knight'} u=${3} box=${44} bg=${(d.selfOf[banner.actor] || {}).color} />
      <span class="grow small b" style="text-align:left">${notifText(banner)}</span></button>`}
    ${tour >= 0 && !sheet && !fb && !newKey && tab === 'list' && html`<${Tour} step=${tour}
      onNext=${() => { const n = tour + 1; setTourStep(n); setTour(n >= 3 ? -1 : n); if (n >= 3) setTimeout(() => toast('Bravo, tu es prêt·e ! 🎉 +20 XP'), 600), xp(20); }}
      onSkip=${() => { setTourStep(-1); setTour(-1); }} />`}
    ${fb && html`<${FeedbackLayer} ctx=${ctx} screen=${fb} onExit=${() => setFb(null)} />`}
    ${toastMsg && html`<div class="toast" role="status">${toastMsg}</div>`}
  </div>`;
}


render(html`<${App} />`, document.getElementById('app'));

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('./sw.js').catch(() => {});
}
