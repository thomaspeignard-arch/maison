import { useState } from 'preact/hooks';
import { html, Icon, Av, SheetHead, Busy } from './ui.js';
import { sb, must, timeAgo } from './lib.js';

const QUICK = ['Je pense à toi 💖', 'Merci d\'être là', 'Tu me manques !', 'Bravo 🎉', 'Bon courage 💪', 'Câlin ! 🤗'];

export function HeartSheet({ ctx, to }) {
  const { d, data } = ctx;
  const friends = d.friendIds.map((f) => d.selfOf[f]).filter(Boolean);
  const [target, setTarget] = useState(to || (friends[0] && friends[0].owner_user));
  const [msg, setMsg] = useState('');
  const got = data.hearts.filter((h) => h.to_user === ctx.me).slice(0, 8);
  return html`
    <${SheetHead} title="Envoyer des cœurs" sub="Gratuit, illimité, et ça fait du bien" onClose=${ctx.close} />
    ${friends.length === 0 ? html`<div class="card dashed center muted small">Invitez d'abord des proches depuis l'onglet Proches.</div>` : html`
      <div class="hscroll">${friends.map((f) => html`<button key=${f.id} class="col" style="gap:4px;align-items:center;background:none;border:0;padding:0;flex:none;width:64px"
        aria-pressed=${target === f.owner_user ? 'true' : 'false'} onClick=${() => setTarget(f.owner_user)}>
        <span style=${{ display: 'block', borderRadius: '20px', padding: '3px', background: target === f.owner_user ? 'linear-gradient(135deg,#FF4FA0,#FF8A3D)' : 'transparent' }}><${Av} id=${f.avatar} u=${4} box=${58} bg=${f.color} /></span>
        <span class="xs b">${f.name}</span></button>`)}</div>
      <div class="row wrap" style="gap:6px">${QUICK.map((q) => html`<button class=${'chip' + (msg === q ? ' on' : '')} onClick=${() => setMsg(q)}>${q}</button>`)}</div>
      <input class="inp" maxLength="120" placeholder="Un petit mot (facultatif)" value=${msg} onInput=${(e) => setMsg(e.target.value)} />
      <${Busy} cls="btn pink block" disabled=${!target} onClick=${async () => {
        await must(sb.from('wishi_hearts').insert({ to_user: target, message: msg.trim() || null }));
        ctx.toast('💖 Cœur envoyé à ' + d.nameOf(target));
        setMsg('');
        ctx.xp(5);
        ctx.reload();
      }}><${Icon} n="heart" fill="#fff" /> Envoyer un cœur</${Busy}>`}
    ${got.length > 0 && html`<h2 class="h2">Cœurs reçus</h2>
      ${got.map((h) => { const p = d.selfOf[h.from_user]; return html`<div class="card flat row" key=${h.id} style="padding:8px 10px">
        <${Av} id=${p ? p.avatar : 'knight'} u=${3} box=${40} bg=${p ? p.color : '#fff'} />
        <div class="col grow" style="gap:0"><span class="small b">${d.nameOf(h.from_user)} ${h.message ? ': ' + h.message : 'vous envoie un cœur'}</span>
        <span class="muted xs">${timeAgo(h.created_at)}</span></div><span style="font-size:20px">💖</span></div>`; })}`}`;
}
