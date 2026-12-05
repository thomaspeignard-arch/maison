import { useState, useEffect, useRef } from 'preact/hooks';
import { html, SheetHead, Busy } from './ui.js';
import { rpc, timeAgo } from './lib.js';
import { openShare } from './share.js';

export const inviteLink = (code, param = 'i') => location.origin + location.pathname + '?' + param + '=' + code;

// Étape 1 : « À qui ? » ; étape 2 : feuille de partage (WhatsApp…)
export function askInvite(ctx, { title, sub, create, text, param, onShared }) {
  ctx.open('custom', {
    render: (c) => html`<${AskTo} ctx=${c} title=${title} sub=${sub} create=${create} text=${text} param=${param} onShared=${onShared} />`,
  });
}

function AskTo({ ctx, title, sub, create, text, param, onShared }) {
  const [to, setTo] = useState('');
  const ref = useRef();
  useEffect(() => { const t = setTimeout(() => ref.current && ref.current.focus({ preventScroll: true }), 320); return () => clearTimeout(t); }, []);
  const go = async () => {
    const code = await create(to.trim());
    openShare(ctx, { text: to.trim() ? text.replace(/^/, `Coucou ${to.trim().split(' ')[0]} ! `) : text, url: inviteLink(code, param), onShared });
  };
  return html`
    <${SheetHead} title=${title} sub=${sub} onClose=${ctx.close} />
    <label class="field"><span class="b small">À qui l'envoies-tu ?</span>
      <input class="inp" maxLength="60" placeholder="ex. Mamie, Julie, Tonton Marc" value=${to} onInput=${(e) => setTo(e.target.value)}
        ref=${ref} onKeyDown=${(e) => { if (e.key === 'Enter' && to.trim()) go(); }} /></label>
    <span class="muted xs">Pour suivre tes invitations dans l'onglet Proches : envoyée, en attente, acceptée.</span>
    <${Busy} cls="btn pink block" disabled=${!to.trim()} onClick=${go}>Continuer</${Busy}>
    <${Busy} cls="btn sm block" onClick=${async () => { setTo(''); await go(); }}>Lien sans nom (pour un groupe)</${Busy}>`;
}

const fmt = (ts) => new Date(ts).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export function SentInvites({ ctx, compact }) {
  const [list, setList] = useState(null);
  const load = () => rpc('wishi_my_invites').then((r) => setList(r || [])).catch(() => setList([]));
  useEffect(() => { load(); }, [ctx.data]);
  if (!list || list.length === 0) return null;
  const pending = list.filter((x) => !x.accepted_at && !x.expired).length;
  const rows = compact ? list.slice(0, 5) : list;
  return html`
    <h2 class="h2">Invitations envoyées ${pending > 0 && html`<span class="pill" style="background:linear-gradient(180deg,#FFE27A,#FFC93C);color:#6B3A00">${pending} en attente</span>`}</h2>
    ${rows.map((x) => {
      const who = x.to_label || (x.kind === 'coparent' ? 'Co-parent' : 'Lien sans nom');
      const st = x.accepted_at ? ['Acceptée', '#D5FBEC', '#0B7A55'] : x.expired ? ['Expirée', '#F1EEFA', '#6E6790'] : ['En attente', '#FFF1C2', '#8A5300'];
      return html`<div class="card row" key=${x.code} style="padding:10px 12px;align-items:flex-start;animation:none">
        <span style="font-size:24px;line-height:1.2">${x.accepted_at ? '✅' : x.kind === 'coparent' ? '👪' : '✉️'}</span>
        <div class="col grow" style="gap:2px">
          <div class="row between" style="gap:6px"><span class="b">${who}</span>
            <span class="tag" style=${{ background: st[1], color: st[2] }}>${st[0]}</span></div>
          <span class="muted xs">${x.kind === 'coparent' ? 'Co-parent de ' + x.kid + ' · ' : ''}envoyée le ${fmt(x.created_at)} (${timeAgo(x.created_at)})</span>
          ${x.accepted_at && html`<span class="xs b" style="color:#0B7A55">Acceptée${x.accepted_name ? ' par ' + x.accepted_name : ''} le ${fmt(x.accepted_at)}</span>`}
          ${!x.accepted_at && html`<div class="row" style="gap:14px">
            <button class="link" style="min-height:32px" onClick=${() => openShare(ctx, {
              text: x.kind === 'coparent' ? `Petit rappel : rejoins-moi sur Wishi pour gérer la liste de cadeaux de ${x.kid} 🎁 :` : 'Petit rappel : ma liste de vœux t’attend sur Wishi 🎁 Rejoins-moi :',
              url: inviteLink(x.code, x.kind === 'coparent' ? 'cp' : 'i'),
            })}>Relancer</button>
            <button class="link" style="min-height:32px;color:#D92F7C" onClick=${async () => {
              if (!confirm('Annuler cette invitation ? Le lien ne marchera plus.')) return;
              await rpc('wishi_cancel_invite', { p_code: x.code }); load();
            }}>Annuler</button></div>`}
        </div></div>`;
    })}
    ${compact && list.length > 5 && html`<span class="muted xs center">+ ${list.length - 5} autres invitations</span>`}`;
}
