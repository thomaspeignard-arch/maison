import { useState, useEffect } from 'preact/hooks';
import { html, Icon, Av, Hearts, Thumb, SheetHead, Busy, CARD_STYLES } from './ui.js';
import { sb, rpc, must, money, hostOf, nextBirthday, ageOf, fmtDay } from './lib.js';
import { shareMyList } from './list.js';
import { SentInvites } from './invites.js';

const visited = new Set();

const TEMPLATES = {
  thing: ['Joyeux anniversaire ! 🎉', 'Pour toi, avec tout mon cœur', 'Parce que tu le vaux bien ✨'],
  moment: ['Une journée rien que pour nous', 'Ce moment, je te l\'offre', 'On y va ensemble ?'],
};

function ReserveSheet({ ctx, item, prof }) {
  const existing = ctx.d.resByItem[item.id];
  const moment = item.kind === 'moment';
  const [msg, setMsg] = useState(existing ? existing.message || '' : '');
  const [style, setStyle] = useState(existing ? existing.card_style : 0);
  const [when, setWhen] = useState(existing ? existing.when_label || '' : item.when_label || '');
  const save = async () => {
    const row = { mode: moment ? 'moment' : 'offline', message: msg.trim() || null, card_style: style, when_label: when.trim() || null };
    try {
      if (existing) await must(sb.from('wishi_reservations').update(row).eq('item_id', item.id));
      else await must(sb.from('wishi_reservations').insert({ item_id: item.id, ...row }));
    } catch (e) {
      ctx.close();
      await ctx.reload();
      ctx.toast(e.code === '23505' ? 'Trop tard : quelqu\'un vient de le réserver !' : 'Erreur : ' + e.message);
      return;
    }
    await ctx.reload();
    ctx.close();
    ctx.toast(existing ? 'Réservation mise à jour' : moment ? 'Promis ! Ce moment est réservé pour vous' : `Réservé ! ${prof.kind === 'self' ? prof.name : 'Les autres'} ne le saura pas 🤫`);
    if (!existing) ctx.xp(20);
  };
  return html`
    <${SheetHead} title=${moment ? 'Je promets ce moment' : "Je l'offre"} sub=${item.title + ' pour ' + prof.name} onClose=${ctx.close} />
    <div class="card flat col small b" style="gap:6px">
      ${moment ? html`<span>Le moment est réservé à votre nom. Calez la date ensemble !</span>`
      : html`<span>1. Vous réservez : personne d'autre ne pourra l'offrir.</span>
        <span>2. Vous l'achetez où vous voulez${item.url ? html` (<a href=${item.url} target="_blank" rel="noopener">voir l'article</a>)` : ''}.</span>
        <span>3. ${prof.kind === 'self' ? prof.name + ' ne voit rien' : 'Seuls les parents voient la réservation'} jusqu'au jour J.</span>`}
    </div>
    ${moment && html`<label class="field"><span class="b small">Quand ? (facultatif)</span>
      <input class="inp" maxLength="60" placeholder="ex. samedi 14 juin" value=${when} onInput=${(e) => setWhen(e.target.value)} /></label>`}
    <span class="b small">Un petit mot avec le cadeau</span>
    <textarea class="card-msg" rows="3" maxLength="500" style=${{ background: CARD_STYLES[style].bg }} placeholder="Votre message…"
      value=${msg} onInput=${(e) => setMsg(e.target.value)}></textarea>
    <div class="row" style="gap:8px">${CARD_STYLES.map((c, i) => html`<button aria-label=${'Carte ' + c.label} aria-pressed=${style === i ? 'true' : 'false'}
      style=${{ width: '40px', height: '40px', borderRadius: '12px', border: '3px solid #fff', background: c.bg, boxShadow: style === i ? '0 0 0 3px #7B5CFF' : '0 2px 6px rgba(43,35,80,.2)' }}
      onClick=${() => setStyle(i)}></button>`)}</div>
    <div class="row wrap" style="gap:6px">${TEMPLATES[moment ? 'moment' : 'thing'].map((t) => html`<button class="chip" onClick=${() => setMsg(t)}>${t}</button>`)}</div>
    <span class="muted xs">Le message sera visible par ${prof.name} au moment où le cadeau est marqué comme reçu.</span>
    <${Busy} cls="btn pink block" onClick=${save}>${existing ? 'Enregistrer' : moment ? 'Je promets ce moment' : 'Je réserve en secret'}</${Busy}>
    ${existing && html`<${Busy} cls="btn sm" onClick=${async () => {
      if (!confirm('Annuler votre réservation ? Le vœu redevient disponible pour les autres.')) return;
      await must(sb.from('wishi_reservations').delete().eq('item_id', item.id));
      await ctx.reload(); ctx.close(); ctx.toast('Réservation annulée');
    }}>Annuler ma réservation</${Busy}>`}`;
}

function FriendItem({ ctx, it, prof }) {
  const res = ctx.d.resByItem[it.id];
  const mine = res && res.reserver === ctx.me;
  const openRes = () => ctx.open('custom', { render: (c) => html`<${ReserveSheet} ctx=${c} item=${it} prof=${prof} />` });
  return html`<div class="card col" style="gap:8px">
    <div class="item">
      ${it.url ? html`<a href=${it.url} target="_blank" rel="noopener" aria-label=${'Voir ' + it.title}><${Thumb} item=${it} /></a>` : html`<${Thumb} item=${it} />`}
      <div class="col grow" style="gap:4px">
        <div class="row between" style="align-items:flex-start"><span class="it-title">${it.title}</span><${Hearts} n=${it.likes} /></div>
        <span class="muted xs">${[it.kind === 'moment' ? 'Moment' : null, it.store || hostOf(it.url), money(it.price), it.when_label].filter(Boolean).join(' · ')}</span>
        ${it.note && html`<span class="xs">${it.note}</span>`}
        ${it.url && html`<a class="xs b" href=${it.url} target="_blank" rel="noopener">Voir l'article</a>`}
      </div>
    </div>
    ${mine ? html`<div class="status ok"><span>✓ ${it.kind === 'moment' ? 'Vous offrez ce moment' : "Vous l'offrez"}</span>
        <button class="btn sm" onClick=${openRes}>Modifier</button></div>`
    : res ? html`<div class="status taken">🔒 Déjà réservé par ${ctx.d.nameOf(res.reserver)}</div>`
    : html`<button class=${'btn block ' + (it.kind === 'moment' ? 'mint' : 'pink')} onClick=${openRes}>
        ${it.kind === 'moment' ? 'Je promets ce moment' : "Je l'offre"}</button>`}
  </div>`;
}

const STATUS = { pending: ['en attente', '#fff'], accepted: ['validé ✓', '#C9FBE8'], auto: ['validé ✓', '#C9FBE8'], declined: ['pas validé', '#FFD1E3'], has: ['a déjà', '#D9C8FF'] };

export function Friends({ ctx }) {
  const { d, data, prefs } = ctx;
  const profiles = d.otherProfiles;
  const pid = ctx.friendPid && d.profById[ctx.friendPid] && !d.managed.has(ctx.friendPid) ? ctx.friendPid : profiles[0] && profiles[0].id;
  const prof = pid && d.profById[pid];

  useEffect(() => {
    if (pid && !visited.has(pid)) { visited.add(pid); rpc('wishi_log_visit', { p_profile: pid }).catch(() => {}); }
  }, [pid]);

  if (!profiles.length) {
    return html`<h1 class="h1">Mes proches</h1>
      <div class="card yellow col" style="gap:10px">
        <span class="fred b" style="font-size:20px">Invite ta tribu !</span>
        <span class="small b">Envoie ton lien à ta famille et tes amis : dès qu'ils s'inscrivent, vous voyez vos listes respectives.</span>
        <button class="btn pink" onClick=${() => shareMyList(ctx)}><${Icon} n="share" s=${20} /> Envoyer mon lien</button>
      </div>
      <${SentInvites} ctx=${ctx} />`;
  }

  const budget = d.myProfile.budget;
  const all = d.openItems(pid);
  const items = prefs.budgetOn ? all.filter((i) => i.kind === 'moment' || i.price == null || Number(i.price) <= budget) : all;
  const hidden = all.length - items.length;
  const bd = nextBirthday(prof.birthday);
  const age = ageOf(prof.birthday);
  const isKid = prof.kind === 'kid';
  const parents = isKid ? d.managersOf(pid).map(d.nameOf).join(' et ') : null;
  const mySugs = data.suggestions.filter((s) => s.profile_id === pid && s.from_user === ctx.me);

  return html`
    <div class="row between"><h1 class="h1">Mes proches</h1>
      <button class="btn sm yellow" onClick=${() => shareMyList(ctx)}><${Icon} n="plus" s=${18} /> Inviter</button></div>
    <div class="hscroll">
      ${profiles.map((p) => {
        const b = nextBirthday(p.birthday);
        return html`<button key=${p.id} class="col" style="gap:4px;align-items:center;background:none;border:0;padding:0;flex:none;width:72px"
          aria-pressed=${p.id === pid ? 'true' : 'false'} onClick=${() => ctx.setFriendPid(p.id)}>
          <span style=${{ display: 'block', borderRadius: '20px', padding: '3px', background: p.id === pid ? 'linear-gradient(135deg,#FF4FA0,#7B5CFF)' : 'transparent', transform: p.id === pid ? 'scale(1.06)' : 'none', transition: 'transform .2s' }}>
            <${Av} id=${p.avatar} u=${4} box=${64} bg=${p.color} r=${16} /></span>
          <span class="xs b" style="max-width:72px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${p.name}</span>
          ${b && b.days <= 30 && html`<span class="pill" style="font-size:10px">${b.days === 0 ? "aujourd'hui" : 'J-' + b.days}</span>`}
        </button>`;
      })}
    </div>

    <div class="card col" style="gap:10px">
      <div class="row">
        <${Av} id=${prof.avatar} u=${5} box=${76} bg=${prof.color} r=${18} />
        <div class="col grow" style="gap:2px">
          <span class="fred b" style="font-size:22px">${prof.name}${age != null && age >= 0 && age < 120 ? html` <span class="muted small">· ${age} ans</span>` : ''}</span>
          ${bd && html`<span class="small b">🎂 ${fmtDay(prof.birthday)} · ${bd.days === 0 ? "c'est aujourd'hui !" : 'dans ' + bd.days + ' jour' + (bd.days > 1 ? 's' : '')}</span>`}
          ${isKid && html`<span class="muted xs">Liste gérée par ${parents}</span>`}
        </div>
        ${!isKid && d.friendSet.has(prof.owner_user) && html`<button class="ibtn pink" aria-label=${'Envoyer un cœur à ' + prof.name}
          onClick=${() => ctx.open('heart', { to: prof.owner_user })}><${Icon} n="heart" fill="#fff" /></button>`}
      </div>
      ${(prof.clothing_size || prof.shoe_size) && html`<div class="g2">
        ${prof.clothing_size && html`<div class="card flat cream col center" style="gap:0;padding:8px;animation:none"><span class="xs muted">👕 Taille</span><span class="fred b" style="font-size:20px">${prof.clothing_size}</span></div>`}
        ${prof.shoe_size && html`<div class="card flat cream col center" style="gap:0;padding:8px;animation:none"><span class="xs muted">👟 Pointure</span><span class="fred b" style="font-size:20px">${prof.shoe_size}</span></div>`}
      </div>`}
      ${prof.facts && html`<div class="card flat cream small b" style="padding:8px 10px;animation:none">💡 ${prof.facts}</div>`}
    </div>

    <div class="row wrap" style="gap:8px">
      <button class=${'chip' + (prefs.budgetOn ? ' yon' : '')} aria-pressed=${prefs.budgetOn ? 'true' : 'false'} onClick=${() => ctx.setPrefs({ budgetOn: !prefs.budgetOn })}>
        💰 Mon budget : ${budget} € ${prefs.budgetOn ? '✓' : ''}</button>
      ${hidden > 0 && html`<span class="muted xs">${hidden} vœu${hidden > 1 ? 'x' : ''} au-dessus masqué${hidden > 1 ? 's' : ''}</span>`}
    </div>

    ${items.length === 0 ? html`<div class="card dashed col center" style="gap:6px;padding:20px">
        <span class="fred b" style="font-size:18px">${all.length ? 'Rien dans votre budget' : 'Pas encore de vœu'}</span>
        <span class="muted small">${all.length ? 'Désactivez le filtre budget pour tout voir.' : 'Soufflez-lui une idée !'}</span></div>`
      : items.map((it) => html`<${FriendItem} key=${it.id} ctx=${ctx} it=${it} prof=${prof} />`)}

    <button class="btn sky block" onClick=${() => ctx.open('add', { pid, suggest: true, proposal: isKid })}>
      <${Icon} n=${isKid ? 'gift' : 'star'} s=${20} /> ${isKid ? 'Proposer un cadeau pour ' + prof.name : 'Ça va te plaire : suggérer une idée'}</button>
    ${isKid && html`<span class="muted xs center">Les parents valident, ou répondent « il/elle l'a déjà ». Si c'est déjà sur la liste, c'est validé tout seul.</span>`}

    ${mySugs.length > 0 && html`<h2 class="h2">Mes idées pour ${prof.name}</h2>
      ${mySugs.map((s) => html`<div class="card flat row" key=${s.id} style="padding:8px 10px">
        <${Thumb} item=${s} sm />
        <div class="col grow" style="gap:2px"><span class="b small">${s.title}</span>
          ${s.reason && html`<span class="muted xs">« ${s.reason} »</span>`}</div>
        <span class="tag" style=${{ background: STATUS[s.status][1] }}>${STATUS[s.status][0]}</span>
      </div>`)}`}
    <${SentInvites} ctx=${ctx} compact />
  `;
}
