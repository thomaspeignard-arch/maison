import { useState } from 'preact/hooks';
import { html, Icon, Av, Thumb, SheetHead, Busy, CARD_STYLES } from './ui.js';
import { sb, rpc, must, nextBirthday, daysUntilDate, fmtDay, parseDate, shortMonth, timeAgo, shareOrCopy } from './lib.js';

function ThankSheet({ ctx, item, prof }) {
  const giver = ctx.d.nameOf(item.given_by);
  const [msg, setMsg] = useState('');
  const send = async () => {
    await rpc('wishi_thank', { p_item: item.id, p_message: msg.trim() || null });
    await ctx.reload();
    ctx.close();
    ctx.toast(`Merci envoyé à ${giver} 💌`);
    ctx.xp(15);
  };
  return html`
    <${SheetHead} title="Dire merci" sub=${'à ' + giver + ' pour « ' + item.title + ' »'} onClose=${ctx.close} />
    ${item.gift_message && html`<div class="card-msg" style=${{ background: (CARD_STYLES[item.gift_card || 0] || CARD_STYLES[0]).bg }}>« ${item.gift_message} »<div class="xs b" style="margin-top:6px">— ${giver}</div></div>`}
    <textarea class="card-msg" rows="3" maxLength="300" style="background:#fff" placeholder="Merci, j'adore !"
      value=${msg} onInput=${(e) => setMsg(e.target.value)}></textarea>
    <div class="row wrap" style="gap:6px">${['Merci, j\'adore ! 😍', 'Tu me connais par cœur 💖', 'Quelle belle surprise !', 'Vivement qu\'on en profite ensemble']
      .map((t) => html`<button class="chip" onClick=${() => setMsg(t)}>${t}</button>`)}</div>
    <${Busy} cls="btn pink block" onClick=${send}>Envoyer mon merci</${Busy}>
    <button class="btn block" onClick=${() => shareOrCopy({
      title: 'Merci !',
      text: `${prof.kind === 'self' ? 'J\'ai reçu' : prof.name + ' a reçu'} « ${item.title} » grâce à ${giver}. Merci ! 💖 #Wishi`,
    }).then((r) => { if (r === 'copied') ctx.toast('Texte copié : collez-le dans votre story'); })}>
      <${Icon} n="share" s=${18} /> Partager un unboxing</button>
    <span class="muted xs center">Le partage n'affiche jamais le prix.</span>`;
}

function EventSheet({ ctx }) {
  const [title, setTitle] = useState('');
  const [date, setDate] = useState('');
  const [pid, setPid] = useState(ctx.d.myProfile.id);
  return html`
    <${SheetHead} title="Nouvel évènement" sub="Mariage, Noël, crémaillère…" onClose=${ctx.close} />
    <div class="row wrap" style="gap:6px">${['Noël', 'Mariage', 'Crémaillère', 'Naissance', 'Diplôme'].map((t) => html`<button class=${'chip' + (title === t ? ' on' : '')} onClick=${() => setTitle(t)}>${t}</button>`)}</div>
    <label class="field"><span class="b small">Nom</span><input class="inp" maxLength="80" value=${title} onInput=${(e) => setTitle(e.target.value)} /></label>
    <label class="field"><span class="b small">Date</span><input class="inp" type="date" value=${date} onInput=${(e) => setDate(e.target.value)} /></label>
    ${ctx.d.myProfiles.length > 1 && html`<div class="row wrap" style="gap:6px">${ctx.d.myProfiles.map((p) => html`<button class=${'chip' + (p.id === pid ? ' on' : '')} onClick=${() => setPid(p.id)}>${p.kind === 'self' ? 'Moi' : p.name}</button>`)}</div>`}
    <span class="muted xs">Vos proches le verront dans leur agenda Wishi.</span>
    <${Busy} cls="btn pink block" disabled=${!title.trim() || !date} onClick=${async () => {
      await must(sb.from('wishi_events').insert({ profile_id: pid, title: title.trim(), date }));
      await ctx.reload(); ctx.close(); ctx.toast('Évènement ajouté');
    }}>Ajouter</${Busy}>`;
}

function DateTile({ date, days }) {
  return html`<div class="col center" style=${{ flex: 'none', width: '56px', gap: 0, borderRadius: '16px', padding: '5px 0', color: days <= 7 ? '#fff' : '#6B3A00', background: days <= 7 ? 'linear-gradient(180deg,#FF7AB8,#FF4FA0)' : 'linear-gradient(180deg,#FFE27A,#FFC93C)', boxShadow: days <= 7 ? '0 3px 0 #D92F7C' : '0 3px 0 #E3A10E' }}>
    <span class="fred b" style="font-size:22px;line-height:1.1">${date.getDate()}</span>
    <span class="xs b">${['janv', 'févr', 'mars', 'avr', 'mai', 'juin', 'juil', 'août', 'sept', 'oct', 'nov', 'déc'][date.getMonth()]}</span></div>`;
}

function Agenda({ ctx }) {
  const { d, data } = ctx;
  const rows = [];
  data.profiles.forEach((p) => {
    const b = nextBirthday(p.birthday);
    if (b) rows.push({ key: 'b' + p.id, date: b.date, days: b.days, p, title: d.managed.has(p.id) && p.kind === 'self' ? 'Mon anniversaire' : 'Anniversaire de ' + p.name, sub: b.age > 0 && b.age < 120 ? b.age + ' ans' : '' });
  });
  data.events.forEach((e) => {
    const days = daysUntilDate(e.date);
    if (days >= 0) rows.push({ key: 'e' + e.id, date: parseDate(e.date), days, p: d.profById[e.profile_id], title: e.title, sub: d.profById[e.profile_id] ? d.profById[e.profile_id].name : '', ev: e });
  });
  rows.sort((a, b) => a.days - b.days);
  return html`
    ${rows.length === 0 && html`<div class="card dashed center muted small">Aucune date pour l'instant. Ajoutez vos anniversaires dans « Moi ».</div>`}
    ${rows.map((r) => html`<div class="card row" key=${r.key} style="padding:10px">
      <${DateTile} date=${r.date} days=${r.days} />
      <div class="col grow" style="gap:2px"><span class="b">${r.title}</span>
        <span class="muted xs">${[r.sub, r.days === 0 ? "aujourd'hui !" : 'dans ' + r.days + ' j'].filter(Boolean).join(' · ')}</span></div>
      ${r.p && !d.managed.has(r.p.id) ? html`<button class="btn sm pink" onClick=${() => ctx.go('friends', { profile: r.p.id })}>Sa liste</button>`
        : r.ev ? html`<button class="x" aria-label="Supprimer l'évènement" onClick=${async () => {
          if (!confirm('Supprimer cet évènement ?')) return;
          await must(sb.from('wishi_events').delete().eq('id', r.ev.id)); ctx.reload();
        }}><${Icon} n="trash" s=${18} /></button>` : null}
    </div>`)}
    <button class="btn dashed block" onClick=${() => ctx.open('custom', { render: (c) => html`<${EventSheet} ctx=${c} />` })}><${Icon} n="plus" s=${18} /> Ajouter un évènement</button>`;
}

function Received({ ctx }) {
  const { d, data } = ctx;
  const items = data.items.filter((i) => i.received_at && d.managed.has(i.profile_id)).sort((a, b) => new Date(b.received_at) - new Date(a.received_at));
  if (!items.length) return html`<div class="card dashed center muted small">Les cadeaux reçus apparaîtront ici, pour dire merci.</div>`;
  return items.map((it) => {
    const prof = d.profById[it.profile_id];
    return html`<div class="card col" key=${it.id} style="gap:8px">
      <div class="item"><${Thumb} item=${it} sm />
        <div class="col grow" style="gap:2px"><span class="it-title">${it.title}</span>
          <span class="muted xs">${prof.kind === 'kid' ? 'Pour ' + prof.name + ' · ' : ''}${it.given_by ? 'offert par ' + d.nameOf(it.given_by) : 'reçu'} · ${timeAgo(it.received_at)}</span>
          ${it.gift_message && html`<span class="xs b" style=${{ background: (CARD_STYLES[it.gift_card || 0] || CARD_STYLES[0]).bg, borderRadius: '12px', padding: '4px 8px', marginTop: '4px' }}>« ${it.gift_message} »</span>`}
        </div></div>
      ${it.given_by && it.given_by !== ctx.me && (it.thanked_at ? html`<div class="status ok">💌 Merci envoyé</div>`
        : html`<button class="btn pink block" onClick=${() => ctx.open('custom', { render: (c) => html`<${ThankSheet} ctx=${c} item=${it} prof=${prof} />` })}>Dire merci</button>`)}
    </div>`;
  });
}

function Given({ ctx }) {
  const { d, data } = ctx;
  const todo = data.reservations.filter((r) => r.reserver === ctx.me).map((r) => data.items.find((i) => i.id === r.item_id)).filter((i) => i && !i.received_at);
  const done = data.items.filter((i) => i.given_by === ctx.me && i.received_at).sort((a, b) => new Date(b.received_at) - new Date(a.received_at));
  return html`
    <h2 class="h2">À offrir <span class="pill">${todo.length}</span></h2>
    ${todo.length === 0 && html`<div class="card dashed center muted small">Rien de réservé pour l'instant.</div>`}
    ${todo.map((it) => html`<button class="card row" key=${it.id} style="text-align:left;width:100%" onClick=${() => ctx.go('friends', { profile: it.profile_id })}>
      <${Thumb} item=${it} sm /><div class="col grow" style="gap:2px"><span class="b">${it.title}</span>
      <span class="muted xs">pour ${(d.profById[it.profile_id] || {}).name}</span></div><${Icon} n="chev" /></button>`)}
    <h2 class="h2">Déjà offerts</h2>
    ${done.length === 0 && html`<div class="card dashed center muted small">L'historique de vos cadeaux s'affichera ici.</div>`}
    ${done.map((it) => html`<div class="card row" key=${it.id}>
      <${Thumb} item=${it} sm /><div class="col grow" style="gap:2px"><span class="b">${it.title}</span>
      <span class="muted xs">à ${(d.profById[it.profile_id] || {}).name} · ${timeAgo(it.received_at)}</span></div>
      ${it.thanked_at && html`<span class="tag" style="background:#C9FBE8">merci 💌</span>`}</div>`)}`;
}

function Balance({ ctx }) {
  const { d, data } = ctx;
  const sent = data.hearts.filter((h) => h.from_user === ctx.me).length;
  const got = data.hearts.filter((h) => h.to_user === ctx.me).length;
  const moments = data.items.filter((i) => i.kind === 'moment' && i.received_at && (i.given_by === ctx.me || d.managed.has(i.profile_id))).length;
  const rows = d.friendIds.map((fid) => {
    const fp = d.selfOf[fid];
    const theirProfiles = new Set(data.managers.filter((m) => m.user_id === fid).map((m) => m.profile_id));
    const gave = data.items.filter((i) => i.kind === 'thing' && i.received_at && i.given_by === ctx.me && theirProfiles.has(i.profile_id)).length;
    const recv = data.items.filter((i) => i.kind === 'thing' && i.received_at && i.given_by === fid && d.managed.has(i.profile_id)).length;
    return { fid, fp, gave, recv };
  }).filter((r) => r.fp);
  const nudge = rows.filter((r) => r.recv > r.gave).sort((a, b) => (b.recv - b.gave) - (a.recv - a.gave))[0];
  const badges = [
    ['Premier vœu', data.items.some((i) => i.created_by === ctx.me)],
    ['Cœur d\'or (10 cœurs)', sent >= 10],
    ['Père Noël secret', data.reservations.some((r) => r.reserver === ctx.me) || data.items.some((i) => i.given_by === ctx.me)],
    ['Merci mille fois', data.items.some((i) => i.thanked_at && d.managed.has(i.profile_id))],
    ['Faiseur de moments', moments > 0],
    ['Tribu (3 proches)', d.friendIds.length >= 3],
  ];
  return html`
    <div class="card yellow col" style="gap:6px">
      <span class="fred b" style="font-size:20px">L'amitié sans compter</span>
      <div class="g3 center">
        <div class="col" style="gap:0"><span class="fred b" style="font-size:26px">${sent}</span><span class="xs b">cœurs envoyés</span></div>
        <div class="col" style="gap:0"><span class="fred b" style="font-size:26px">${got}</span><span class="xs b">cœurs reçus</span></div>
        <div class="col" style="gap:0"><span class="fred b" style="font-size:26px">${moments}</span><span class="xs b">moments</span></div>
      </div>
      <span class="xs b">Les cœurs et les moments ne comptent pas dans le bilan : ils sont gratuits et illimités.</span>
    </div>
    <h2 class="h2">Bilan offert / reçu</h2>
    <span class="muted xs">Privé : vous seul le voyez.</span>
    ${rows.length === 0 && html`<div class="card dashed center muted small">Invitez des proches pour voir votre bilan.</div>`}
    ${rows.map((r) => html`<div class="card row" key=${r.fid} style="padding:10px">
      <${Av} id=${r.fp.avatar} u=${3} box=${44} bg=${r.fp.color} />
      <span class="grow b">${r.fp.name}</span>
      <span class="tag" style="background:#C9FBE8">offert ${r.gave}</span><span class="tag" style="background:#FFD1E3">reçu ${r.recv}</span>
    </div>`)}
    ${nudge && html`<div class="card sky col" style="gap:6px"><span class="b">💡 ${nudge.fp.name} vous a gâté·e ${nudge.recv} fois.</span>
      <span class="small b">${(() => { const b = nextBirthday(nudge.fp.birthday); return b ? 'Son anniversaire est dans ' + b.days + ' jours : jetez un œil à sa liste !' : 'Un petit cœur ou un moment ensemble lui ferait plaisir.'; })()}</span>
      <button class="btn sm pink" onClick=${() => ctx.go('friends', { profile: nudge.fp.id })}>Voir sa liste</button></div>`}
    <h2 class="h2">Badges</h2>
    <div class="g2">${badges.map(([b, ok]) => html`<div class="card flat row" style=${{ padding: '8px 10px', opacity: ok ? 1 : 0.45, background: ok ? '#FFF7D1' : '#fff' }}>
      <${Icon} n=${ok ? 'star' : 'lock'} s=${20} fill=${ok ? '#FFC93C' : 'none'} /><span class="xs b">${b}</span></div>`)}</div>`;
}

export function Moments({ ctx }) {
  const [seg, setSeg] = useState('agenda');
  const toThank = ctx.data.items.filter((i) => i.received_at && i.given_by && i.given_by !== ctx.me && !i.thanked_at && ctx.d.managed.has(i.profile_id)).length;
  const SEGS = [['agenda', 'Agenda'], ['recv', 'Reçus'], ['given', 'Offerts'], ['bal', 'Bilan']];
  return html`
    <h1 class="h1">Moments</h1>
    <div class="g4" style="gap:6px">${SEGS.map(([id, l]) => html`<button class=${'chip' + (seg === id ? ' on' : '')} onClick=${() => setSeg(id)}>
      ${l}${id === 'recv' && toThank > 0 ? html` <span class="pill">${toThank}</span>` : ''}</button>`)}</div>
    ${seg === 'agenda' && html`<${Agenda} ctx=${ctx} />`}
    ${seg === 'recv' && html`<${Received} ctx=${ctx} />`}
    ${seg === 'given' && html`<${Given} ctx=${ctx} />`}
    ${seg === 'bal' && html`<${Balance} ctx=${ctx} />`}`;
}
