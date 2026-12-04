import { useEffect } from 'preact/hooks';
import { html, Av, SheetHead } from './ui.js';
import { sb, timeAgo } from './lib.js';

export function notifText(n) {
  if (/^[A-ZÀ-Ý]/.test(n.text)) return n.text;
  return (n.actor_name || 'Quelqu\'un') + ' ' + n.text;
}
const ICON = { heart: '💖', visit: '👀', list: '✨', suggest: '💡', proposal: '🎁', gift: '🎁', thanks: '💌', friend: '🤝' };

export function NotifSheet({ ctx }) {
  const { d, data } = ctx;
  useEffect(() => {
    const ids = data.notifs.filter((n) => !n.read).map((n) => n.id);
    if (!ids.length) return;
    const t = setTimeout(async () => {
      await sb.from('wishi_notifs').update({ read: true }).in('id', ids);
      ctx.setData((o) => ({ ...o, notifs: o.notifs.map((n) => (ids.includes(n.id) ? { ...n, read: true } : n)) }));
    }, 1500);
    return () => clearTimeout(t);
  }, []);
  const prefs = ctx.prefs.notifOff || {};
  const list = data.notifs.filter((n) => !prefs[n.kind]);
  return html`
    <${SheetHead} title="Notifications" onClose=${ctx.close} />
    ${list.length === 0 && html`<div class="card dashed center muted small">Rien de neuf pour l'instant.</div>`}
    ${list.map((n) => { const p = d.selfOf[n.actor]; return html`<button key=${n.id} class=${'notif' + (n.read ? '' : ' unread')}
      onClick=${() => (n.link && n.link.profile && d.profById[n.link.profile] ? ctx.go(null, { profile: n.link.profile }) : n.kind === 'thanks' || n.kind === 'gift' ? ctx.go('moments') : null)}>
      ${p ? html`<${Av} id=${p.avatar} u=${3} box=${42} bg=${p.color} />` : html`<span style="font-size:28px">${ICON[n.kind] || '🔔'}</span>`}
      <span class="col grow" style="gap:2px"><span class="small b">${ICON[n.kind] || ''} ${notifText(n)}</span><span class="muted xs">${timeAgo(n.created_at)}</span></span>
    </button>`; })}`;
}
