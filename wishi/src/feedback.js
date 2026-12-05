import { useState, useEffect } from 'preact/hooks';
import { html, Icon, SheetHead, Busy } from './ui.js';
import { sb, must, timeAgo } from './lib.js';

// Commentaires des testeurs, épinglés sur un élément de l'écran.
function anchorOf(el, app) {
  const clean = (t) => (t || '').replace(/\s+/g, ' ').trim();
  let target = el.closest('button, a, .chip, .tab, input, textarea, img, .it-title, .h1, .h2, label, .status, .tag, .pill');
  if (!target) {
    target = el;
    while (target.parentElement && !clean(target.innerText) && target !== app) target = target.parentElement;
    if (clean(target.innerText).length > 90) target = el;
  }
  let label = clean(target.getAttribute('aria-label') || target.innerText || target.getAttribute('placeholder') || target.alt);
  if (!label && target.tagName === 'IMG') label = 'Image';
  if (label.length > 90) label = label.slice(0, 87) + '…';
  const r = target.getBoundingClientRect(), a = app.getBoundingClientRect();
  return { anchor: label || target.tagName.toLowerCase(), rect: { x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height } };
}

export function FeedbackLayer({ ctx, screen, onExit }) {
  const [pick, setPick] = useState(null); // { anchor, rect, x, y }
  const [list, setList] = useState([]);
  const load = async () => { const { data } = await sb.from('wishi_feedback').select('*').order('created_at'); setList(data || []); };
  useEffect(() => { load(); }, []);

  const onClick = (e) => {
    e.preventDefault(); e.stopPropagation();
    const app = document.querySelector('.app');
    const layer = e.currentTarget;
    layer.style.pointerEvents = 'none';
    const el = document.elementFromPoint(e.clientX, e.clientY);
    layer.style.pointerEvents = '';
    if (!el) return;
    const a = app.getBoundingClientRect();
    setPick({ ...anchorOf(el, app), x: (e.clientX - a.left) / a.width, y: (e.clientY - a.top) / a.height });
  };
  const here = list.filter((f) => !f.parent && f.screen === screen);
  return html`
    <div style="position:absolute;inset:0;z-index:40;cursor:crosshair;background:rgba(123,92,255,.08);box-shadow:inset 0 0 0 4px #7B5CFF" onClick=${onClick}>
      ${here.map((f, i) => html`<span key=${f.id} style=${{ position: 'absolute', left: `calc(${f.x * 100}% - 14px)`, top: `calc(${f.y * 100}% - 14px)`, width: '28px', height: '28px', borderRadius: '14px 14px 14px 3px',
        background: 'linear-gradient(180deg,#FF7AB8,#FF4FA0)', color: '#fff', font: '700 13px Fredoka', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 3px 8px rgba(0,0,0,.3)' }}>${i + 1}</span>`)}
      ${pick && pick.rect && html`<span style=${{ position: 'absolute', left: pick.rect.x - 4 + 'px', top: pick.rect.y - 4 + 'px', width: pick.rect.w + 8 + 'px', height: pick.rect.h + 8 + 'px', borderRadius: '14px', boxShadow: '0 0 0 3px #FF4FA0', pointerEvents: 'none' }}></span>`}
    </div>
    <div style="position:absolute;left:12px;right:12px;top:calc(10px + var(--safe-t));z-index:41" class="row">
      <div class="card grow small b" style="padding:10px 12px;animation:none">💬 Mode commentaire : touchez l'élément à commenter</div>
      <button class="btn sm pink" onClick=${onExit}>Terminer</button>
    </div>
    <button class="btn sm" style="position:absolute;left:12px;bottom:calc(96px + var(--safe-b));z-index:41" onClick=${(e) => { e.stopPropagation(); onExit(); ctx.open('custom', { render: (c) => html`<${FeedbackList} ctx=${c} />` }); }}>
      Tous les commentaires (${list.filter((f) => !f.parent).length})</button>
    ${pick && html`<div class="ov" style="z-index:45" onClick=${() => setPick(null)}><div class="sheet" onClick=${(e) => e.stopPropagation()}>
      <${Compose} ctx=${ctx} screen=${screen} pick=${pick} onDone=${() => { setPick(null); load(); }} onClose=${() => setPick(null)} />
    </div></div>`}`;
}

function Compose({ ctx, screen, pick, parent, onDone, onClose }) {
  const [text, setText] = useState('');
  return html`
    ${onClose && html`<${SheetHead} title="Votre commentaire" sub=${'Écran : ' + screen} onClose=${onClose} />`}
    ${pick && html`<div class="card flat small" style="border-left:4px solid #FF4FA0;border-radius:10px">« ${pick.anchor} »</div>`}
    <textarea class="inp" rows="3" maxLength="1000" placeholder=${parent ? 'Répondre…' : "Qu'est-ce qui coince, ou quelle idée ?"} value=${text} onInput=${(e) => setText(e.target.value)} ref=${(el) => el && !el.dataset.f && (el.dataset.f = 1, setTimeout(() => el.focus({ preventScroll: true }), 320))}></textarea>
    <${Busy} cls="btn pink block" disabled=${!text.trim()} onClick=${async () => {
      await must(sb.from('wishi_feedback').insert({ screen, anchor: pick ? pick.anchor : null, x: pick ? pick.x : null, y: pick ? pick.y : null, text: text.trim(), parent: parent || null }));
      setText('');
      ctx.toast('Merci, commentaire envoyé !');
      onDone && onDone();
    }}>${parent ? 'Répondre' : 'Envoyer'}</${Busy}>`;
}

export function FeedbackList({ ctx }) {
  const [list, setList] = useState(null);
  const [open, setOpen] = useState(null);
  const load = async () => { const { data } = await sb.from('wishi_feedback').select('*').order('created_at', { ascending: false }); setList(data || []); };
  useEffect(() => { load(); }, []);
  const roots = (list || []).filter((f) => !f.parent);
  const replies = (id) => (list || []).filter((f) => f.parent === id).reverse();
  return html`
    <${SheetHead} title="Commentaires des testeurs" sub="Visibles par tous les testeurs" onClose=${ctx.close} />
    ${!list && html`<div class="spin" style="border-color:#E4DBFF;border-top-color:#7B5CFF"></div>`}
    ${list && roots.length === 0 && html`<div class="card dashed center muted small">Aucun commentaire pour l'instant. Touchez 💬 puis un élément de l'écran.</div>`}
    ${roots.map((f) => html`<div class="card col" key=${f.id} style="gap:6px;animation:none">
      <div class="row between"><span class="b small">${f.author_name}</span><span class="muted xs">${f.screen} · ${timeAgo(f.created_at)}</span></div>
      ${f.anchor && html`<span class="xs muted" style="border-left:3px solid #FF4FA0;padding-left:8px">« ${f.anchor} »</span>`}
      <span class="small">${f.text}</span>
      ${replies(f.id).map((r) => html`<div key=${r.id} class="xs" style="background:#F1EDFF;border-radius:12px;padding:6px 10px"><b>${r.author_name}</b> · ${r.text}</div>`)}
      <div class="row" style="gap:8px">
        <button class="link" style="min-height:32px" onClick=${() => setOpen(open === f.id ? null : f.id)}>${open === f.id ? 'Fermer' : 'Répondre'}</button>
        ${f.user_id === ctx.me && html`<button class="link" style="min-height:32px;color:#D92F7C" onClick=${async () => {
          if (!confirm('Supprimer ce commentaire ?')) return; await must(sb.from('wishi_feedback').delete().eq('id', f.id)); load();
        }}>Supprimer</button>`}
      </div>
      ${open === f.id && html`<${Compose} ctx=${ctx} screen=${f.screen} parent=${f.id} onDone=${() => { setOpen(null); load(); }} />`}
    </div>`)}`;
}
