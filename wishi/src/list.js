import { useState } from 'preact/hooks';
import { html, Icon, Av, Hearts, Switch, Thumb, SheetHead, Busy } from './ui.js';
import { askInvite } from './invites.js';
import { ProfileSheet } from './me.js';
import { sb, rpc, must, money, hostOf } from './lib.js';

export function inviteUrl(code) {
  return location.origin + location.pathname + '?i=' + code;
}

export async function shareMyList(ctx, text) {
  askInvite(ctx, {
    title: 'Inviter un proche', sub: 'Il verra ta liste, et toi la sienne',
    create: (to) => rpc('wishi_create_invite_for', { p_to: to }),
    text: text || 'Ma liste de vœux est ouverte sur Wishi 🎁 Rejoins-moi pour la voir (et partager la tienne) :',
    param: 'i', onShared: () => ctx.xp(5),
  });
}

function Suggestion({ ctx, s, prof }) {
  const [why, setWhy] = useState(false);
  const from = ctx.d.selfOf[s.from_user];
  const he = prof.she ? 'Elle' : prof.she === false ? 'Il' : 'Il/Elle';
  const answer = async (status, reason) => {
    try {
      await rpc('wishi_answer_suggestion', { p_id: s.id, p_status: status, p_reason: reason || null });
      ctx.toast(status === 'accepted' ? (s.is_proposal ? 'Validé ! Le cadeau est réservé' : 'Ajouté à la liste') : 'Réponse envoyée');
      await ctx.reload();
    } catch (e) { ctx.toast('Erreur : ' + e.message); }
  };
  const days = Math.floor((Date.now() - new Date(s.created_at)) / 86400000);
  return html`<div class=${'card col ' + (s.is_proposal ? 'sky' : 'cream')} style="gap:10px">
    <div class="row">
      <${Av} id=${from ? from.avatar : 'knight'} u=${3} box=${42} bg=${from ? from.color : '#fff'} />
      <span class="grow small b">${s.is_proposal
        ? html`<b>${ctx.d.nameOf(s.from_user)}</b> aimerait offrir ceci à ${prof.name}`
        : html`<b>${ctx.d.nameOf(s.from_user)}</b> ${prof.kind === 'self' ? 'te suggère' : 'suggère pour ' + prof.name} : « ça va te plaire »`}
        ${days >= 7 && html`<span class="tag" style="margin-left:6px;background:#FFD1E3">en attente depuis ${days} j</span>`}</span>
    </div>
    <div class="item"><${Thumb} item=${s} sm />
      <div class="col grow" style="gap:3px"><span class="it-title">${s.title}</span>
        <span class="muted xs">${[s.store || hostOf(s.url), money(s.price)].filter(Boolean).join(' · ')}</span>
        ${s.note && html`<span class="small">« ${s.note} »</span>`}
        ${s.url && html`<a class="xs b" href=${s.url} target="_blank" rel="noopener">Voir l'article</a>`}</div>
    </div>
    ${s.is_proposal ? html`
      ${!why ? html`<div class="g3">
        <button class="btn sm mint" onClick=${() => answer('accepted')}>Validé</button>
        <button class="btn sm" onClick=${() => answer('has')}>${he} l'a déjà</button>
        <button class="btn sm pink" onClick=${() => setWhy(true)}>Pas validé</button></div>`
      : html`<div class="col"><span class="b small">Une raison (facultatif) :</span>
        <div class="row wrap" style="gap:6px">
          ${['Pas de son âge', 'Trop d\'écrans', 'Déjà prévu par nous', 'Pas trop son truc'].map((r) => html`<button class="chip" onClick=${() => answer('declined', r)}>${r}</button>`)}
          <button class="chip" onClick=${() => answer('declined', null)}>Sans raison</button>
        </div><button class="link" onClick=${() => setWhy(false)}>Annuler</button></div>`}`
    : html`<div class="g2">
        <button class="btn sm mint" onClick=${() => answer('accepted')}>Ajouter à ma liste</button>
        <button class="btn sm" onClick=${() => answer('declined', null)}>Non merci</button></div>`}
  </div>`;
}

function ItemSheet({ ctx, item, prof }) {
  const res = ctx.d.resByItem[item.id];
  const [note, setNote] = useState(item.note || '');
  const save = async (patch) => {
    await must(sb.from('wishi_items').update(patch).eq('id', item.id));
    await ctx.reload();
  };
  return html`
    <${SheetHead} title=${item.title} sub=${[item.store || hostOf(item.url), money(item.price), item.when_label].filter(Boolean).join(' · ')} onClose=${ctx.close} />
    ${item.image_url && html`<img src=${item.image_url} alt="" style="width:100%;max-height:260px;object-fit:contain;border-radius:20px;background:#fff;box-shadow:0 6px 16px -6px rgba(43,35,80,.3)" />`}
    ${item.url && html`<a class="btn sm" href=${item.url} target="_blank" rel="noopener"><${Icon} n="link" s=${18} /> Ouvrir le lien</a>`}
    <label class="field"><span class="b small">Note pour tes proches (taille, couleur…)</span>
      <textarea class="inp" rows="2" maxLength="300" value=${note} onInput=${(e) => setNote(e.target.value)}></textarea></label>
    ${note !== (item.note || '') && html`<${Busy} cls="btn sm" onClick=${async () => { await save({ note: note || null }); ctx.toast('Note enregistrée'); }}>Enregistrer la note</${Busy}>`}
    <div class="card flat col" style="gap:6px">
      <span class="b">Je l'ai reçu !</span>
      <span class="muted xs">${prof.kind === 'kid' && res ? 'Réservé par ' + ctx.d.nameOf(res.reserver) + '. ' : ''}Le vœu passe dans l'historique et la personne qui l'a offert est prévenue.</span>
      <${Busy} cls="btn mint" onClick=${async () => {
        const r = await rpc('wishi_mark_received', { p_item: item.id });
        await ctx.reload();
        ctx.close();
        ctx.toast(r && r.given_by_name ? `Offert par ${r.given_by_name} ! Pensez à dire merci (onglet Moments)` : 'Bien reçu ! Le vœu est dans l\'historique');
        ctx.xp(10);
      }}><${Icon} n="gift" s=${20} /> Marquer comme reçu</${Busy}>
    </div>
    <${Busy} cls="btn sm" style="color:#B0175E" onClick=${async () => {
      if (!confirm('Supprimer ce vœu ?')) return;
      await must(sb.from('wishi_items').delete().eq('id', item.id));
      await ctx.reload(); ctx.close(); ctx.toast('Vœu supprimé');
    }}><${Icon} n="trash" s=${18} /> Supprimer le vœu</${Busy}>`;
}

export function MyList({ ctx }) {
  const { d, data, prefs } = ctx;
  const pid = ctx.listPid && d.managed.has(ctx.listPid) ? ctx.listPid : d.myProfile.id;
  const prof = d.profById[pid];
  const items = d.openItems(pid);
  const pending = data.suggestions.filter((s) => s.profile_id === pid && s.status === 'pending' && s.from_user !== ctx.me);
  const isKid = prof.kind === 'kid';
  const showRes = isKid && prefs.showKidRes !== false;

  const cycle = async (it) => {
    const likes = it.likes >= 3 ? 1 : it.likes + 1;
    ctx.setData((o) => ({ ...o, items: o.items.map((x) => (x.id === it.id ? { ...x, likes } : x)) }));
    try { await must(sb.from('wishi_items').update({ likes }).eq('id', it.id)); } catch (e) { ctx.toast('Erreur : ' + e.message); ctx.reload(); }
  };

  return html`
    <div class="hscroll" style="gap:8px">
      ${d.myProfiles.map((p) => html`<button class=${'chip row' + (p.id === pid ? ' on' : '')} style="gap:6px;flex:none" onClick=${() => ctx.setListPid(p.id)}>
        <${Av} id=${p.avatar} u=${2} /> ${p.kind === 'self' ? 'Moi' : p.name}</button>`)}
      <button class="chip row" style="gap:6px;flex:none;background:transparent;box-shadow:none;border:2px dashed #B7A6FF;color:#5A3BE0"
        onClick=${() => ctx.open('custom', { render: (c) => html`<${ProfileSheet} ctx=${c} prof=${null} />` })}>+ Liste d'un enfant</button>
    </div>
    <div class="row between">
      <div class="col" style="gap:0">
        <h1 class="h1">${isKid ? 'Liste de ' + prof.name : 'Ma liste'}</h1>
        <span class="muted small">${items.length} vœu${items.length > 1 ? 'x' : ''}${isKid ? '' : ' · tes proches réservent en secret'}</span>
      </div>
      <button id="tour-share" class="btn sm yellow" onClick=${() => shareMyList(ctx, isKid ? `La liste de vœux de ${prof.name} est sur Wishi ! Rejoins-nous pour la voir :` : null)}>
        <${Icon} n="share" s=${18} /> Partager</button>
    </div>

    ${isKid && html`<div class="card col" style="gap:0;padding:4px 14px">
      <${Switch} on=${prof.approval} label="Je valide les cadeaux proposés"
        sub=${prof.approval ? 'Les proches proposent, vous validez (ou « il/elle l\'a déjà »)' : 'Les propositions sont acceptées automatiquement'}
        onChange=${async (v) => { await must(sb.from('wishi_profiles').update({ approval: v }).eq('id', pid)); ctx.reload(); }} />
      <${Switch} on=${prefs.showKidRes !== false} label="Voir qui offre quoi" sub="Les enfants ne voient jamais les réservations"
        onChange=${(v) => ctx.setPrefs({ showKidRes: v })} />
    </div>`}

    ${pending.length > 0 && html`<h2 class="h2">${pending.some((s) => s.is_proposal) ? 'À valider' : 'Ça va te plaire'} <span class="pill">${pending.length}</span></h2>
      ${pending.map((s) => html`<${Suggestion} key=${s.id} ctx=${ctx} s=${s} prof=${prof} />`)}`}

    ${items.length === 0 ? html`<div class="card dashed col center" style="gap:10px;padding:22px">
        <span class="fred b" style="font-size:20px">${isKid ? 'Sa liste est vide' : 'Ta liste est vide'}</span>
        <span class="muted small">Prends en photo un article en boutique, une capture d'écran, colle un lien… ou souhaite un moment à partager.</span>
        <button class="btn pink" onClick=${() => ctx.open('add', { pid })}><${Icon} n="plus" s=${20} /> Ajouter un premier vœu</button>
      </div>`
    : items.map((it) => {
      const res = d.resByItem[it.id];
      return html`<div class="card col" key=${it.id} style="gap:8px">
        <div class="item">
          <button style="background:none;border:0;padding:0" onClick=${() => ctx.open('custom', { render: (c) => html`<${ItemSheet} ctx=${c} item=${it} prof=${prof} />` })} aria-label=${'Détails de ' + it.title}>
            <${Thumb} item=${it} /></button>
          <div class="col grow" style="gap:4px">
            <div class="row between" style="align-items:flex-start">
              <button class="it-title" style="background:none;border:0;padding:0;text-align:left" onClick=${() => ctx.open('custom', { render: (c) => html`<${ItemSheet} ctx=${c} item=${it} prof=${prof} />` })}>${it.title}</button>
              <${Hearts} n=${it.likes} onClick=${() => cycle(it)} />
            </div>
            <span class="muted xs">${[it.kind === 'moment' ? 'Moment' : null, it.store || hostOf(it.url), money(it.price), it.when_label].filter(Boolean).join(' · ')}</span>
            ${it.note && html`<span class="xs">${it.note}</span>`}
            ${it.created_by && it.created_by !== ctx.me && !d.managed.has(it.created_by) && html`<span class="xs muted">idée de ${d.nameOf(it.created_by)}</span>`}
          </div>
        </div>
        ${showRes && (res ? html`<div class="status ok">🤫 ${d.nameOf(res.reserver)} l'offre${res.when_label ? ' · ' + res.when_label : ''}</div>`
          : html`<div class="status taken">Pas encore réservé</div>`)}
      </div>`;
    })}

    ${items.length > 0 && html`<button class="btn dashed block" onClick=${() => ctx.open('add', { pid })}><${Icon} n="plus" s=${20} /> Ajouter un vœu</button>`}
    ${!isKid && html`<p class="muted xs center" style="margin:0">Touche les cœurs pour indiquer tes priorités. Tu ne sauras jamais ce qui est réservé : c'est la surprise !</p>`}
  `;
}
