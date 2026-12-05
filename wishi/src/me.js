import { useState } from 'preact/hooks';
import { html, Icon, Av, SheetHead, Busy, Switch, COLORS } from './ui.js';
import { sb, must, rpc, callAuth, fmtDay } from './lib.js';
import { AVATARS, CATS, levelOf } from './avatars.js';
import { shareMyList } from './list.js';
import { askInvite } from './invites.js';
import { canInstall, onInstallChange, promptInstall, isStandalone, isAndroid, isIosDevice } from './install.js';
import { pushState, pushEnable, pushDisable, pushSync, isIos } from './push.js';
import { useEffect } from 'preact/hooks';
import { FeedbackList } from './feedback.js';

function Gallery({ value, onPick, level }) {
  const [cat, setCat] = useState('all');
  return html`
    <div class="row wrap" style="gap:6px">${CATS.map(([id, l]) => html`<button class=${'chip' + (cat === id ? ' on' : '')} onClick=${() => setCat(id)}>${l}</button>`)}</div>
    <div class="g4">${AVATARS.filter((a) => cat === 'all' || a.cat === cat).map((a) => {
      const locked = (a.lock || 0) > level;
      return html`<button class="col" disabled=${locked} style="gap:3px;align-items:center;background:none;border:0;padding:0;position:relative"
        aria-pressed=${value === a.id ? 'true' : 'false'} aria-label=${a.name + (locked ? ', débloqué au niveau ' + a.lock : '')} onClick=${() => onPick(a.id)}>
        <span style=${{ opacity: locked ? 0.35 : 1 }}><${Av} id=${a.id} u=${4} box=${62} bg=${value === a.id ? 'linear-gradient(160deg,#FFF1B8,#FFD66B)' : '#fff'} /></span>
        ${locked && html`<span class="tag" style="position:absolute;top:18px;background:#2B2350;color:#fff">NIV ${a.lock}</span>`}
        <span class="xs b">${a.name}</span></button>`;
    })}</div>`;
}

export function ProfileSheet({ ctx, prof }) {
  const isNew = !prof;
  const p = prof || { kind: 'kid', name: '', birthday: null, avatar: 'bunny', color: '#FFE8A3', she: null, facts: '', clothing_size: '', shoe_size: '' };
  const [name, setName] = useState(p.name);
  const [bday, setBday] = useState(p.birthday || '');
  const [avatar, setAvatar] = useState(p.avatar);
  const [color, setColor] = useState(p.color);
  const [she, setShe] = useState(p.she);
  const [facts, setFacts] = useState(p.facts || '');
  const [cloth, setCloth] = useState(p.clothing_size || '');
  const [shoe, setShoe] = useState(p.shoe_size || '');
  const level = levelOf(ctx.d.myProfile.xp);
  const save = async () => {
    const row = { name: name.trim(), birthday: bday || null, avatar, color, she, facts: facts.trim() || null, clothing_size: cloth.trim() || null, shoe_size: shoe.trim() || null };
    if (isNew) await must(sb.from('wishi_profiles').insert({ ...row, owner_user: ctx.me, kind: 'kid' }));
    else await must(sb.from('wishi_profiles').update(row).eq('id', p.id));
    await ctx.reload();
    ctx.close();
    ctx.toast(isNew ? `La liste de ${row.name} est créée !` : 'Profil enregistré');
  };
  return html`
    <${SheetHead} title=${isNew ? 'Ajouter un enfant' : p.kind === 'kid' ? p.name : 'Mon profil'} onClose=${ctx.close} />
    <div class="row" style="justify-content:center"><${Av} id=${avatar} u=${7} box=${110} bg=${color} r=${26} /></div>
    <div class="row" style="gap:8px;justify-content:center">${COLORS.map((c) => html`<button aria-label=${'Couleur ' + c} onClick=${() => setColor(c)}
      style=${{ width: '34px', height: '34px', borderRadius: '10px', border: '3px solid #fff', background: c, boxShadow: color === c ? '0 0 0 3px #7B5CFF' : '0 2px 6px rgba(43,35,80,.2)' }}></button>`)}</div>
    <label class="field"><span class="b small">Prénom</span><input class="inp" maxLength="40" value=${name} onInput=${(e) => setName(e.target.value)} /></label>
    <label class="field"><span class="b small">Anniversaire</span><input class="inp" type="date" value=${bday} onInput=${(e) => setBday(e.target.value)} /></label>
    ${p.kind === 'kid' && html`<div class="row" style="gap:6px">${[[true, 'Elle'], [false, 'Il'], [null, 'Peu importe']].map(([v, l]) => html`
      <button class=${'chip' + (she === v ? ' on' : '')} onClick=${() => setShe(v)}>${l}</button>`)}</div>`}
    <div class="g2">
      <label class="field"><span class="b small">👕 Taille</span>
        <input class="inp" maxLength="30" placeholder=${p.kind === 'kid' ? 'ex. 8 ans' : 'ex. M, 38'} value=${cloth} onInput=${(e) => setCloth(e.target.value)} /></label>
      <label class="field"><span class="b small">👟 Pointure</span>
        <input class="inp" maxLength="12" inputMode="decimal" placeholder=${p.kind === 'kid' ? 'ex. 31' : 'ex. 42'} value=${shoe} onInput=${(e) => setShoe(e.target.value)} /></label>
    </div>
    <div class="row wrap" style="gap:6px">${(p.kind === 'kid' ? ['2 ans', '4 ans', '6 ans', '8 ans', '10 ans', '12 ans', '14 ans'] : ['XS', 'S', 'M', 'L', 'XL'])
      .map((t) => html`<button class=${'chip' + (cloth === t ? ' on' : '')} style="min-height:34px" onClick=${() => setCloth(t)}>${t}</button>`)}</div>
    <label class="field"><span class="b small">Goûts, couleurs préférées…</span>
      <input class="inp" maxLength="200" placeholder="ex. adore les dinos et le violet" value=${facts} onInput=${(e) => setFacts(e.target.value)} /></label>
    <span class="b small">Avatar <span class="muted xs">(niveau ${level})</span></span>
    <${Gallery} value=${avatar} onPick=${setAvatar} level=${level} />
    <${Busy} cls="btn pink block" disabled=${!name.trim()} onClick=${save}>${isNew ? 'Créer sa liste' : 'Enregistrer'}</${Busy}>
    ${!isNew && p.kind === 'kid' && p.owner_user === ctx.me && html`<${Busy} cls="btn sm" style="color:#B0175E" onClick=${async () => {
      if (!confirm(`Supprimer la liste de ${p.name} et tous ses vœux ?`)) return;
      await must(sb.from('wishi_profiles').delete().eq('id', p.id));
      ctx.setListPid(null); await ctx.reload(); ctx.close(); ctx.toast('Liste supprimée');
    }}>Supprimer cette liste</${Busy}>`}`;
}

function CoParentSheet({ ctx, kid }) {
  const { d } = ctx;
  const current = d.managersOf(kid.id);
  const friends = d.friendIds.map((f) => d.selfOf[f]).filter(Boolean);
  return html`
    <${SheetHead} title="Co-parents" sub=${'Qui gère la liste de ' + kid.name + ' ?'} onClose=${ctx.close} />
    <span class="muted xs">Un co-parent peut ajouter des vœux, valider les propositions et voir les réservations. Le premier qui répond décide.</span>
    <${Busy} cls="btn block" style="background:linear-gradient(180deg,#4BE47A,#25D366);color:#fff;box-shadow:0 4px 0 #1AA34E" onClick=${async () => {
      askInvite(ctx, { title: "Inviter l'autre parent", sub: 'Pour gérer ensemble la liste de ' + kid.name,
        create: (to) => rpc('wishi_create_coparent_invite_for', { p_kid: kid.id, p_to: to }),
        text: `Rejoins-moi sur Wishi pour gérer ensemble la liste de cadeaux de ${kid.name} 🎁 :`, param: 'cp' });
    }}><span>👪</span> Inviter l'autre parent</${Busy}>
    <span class="muted xs center">Il ou elle reçoit un lien : en s'inscrivant (ou en se connectant), la liste de ${kid.name} apparaît aussitôt dans ses listes.</span>
    ${friends.length > 0 && html`<span class="b small" style="margin-top:6px">Ou choisir parmi vos proches :</span>`}
    ${friends.map((f) => {
      const on = current.includes(f.owner_user);
      const owner = kid.owner_user === f.owner_user;
      return html`<div class="card flat row" key=${f.id} style="padding:8px 10px">
        <${Av} id=${f.avatar} u=${3} box=${42} bg=${f.color} /><span class="grow b">${f.name}</span>
        ${owner ? html`<span class="tag">créateur</span>` : html`<${Busy} cls=${'btn sm' + (on ? '' : ' mint')} onClick=${async () => {
          if (on) await must(sb.from('wishi_managers').delete().eq('profile_id', kid.id).eq('user_id', f.owner_user));
          else await must(sb.from('wishi_managers').insert({ profile_id: kid.id, user_id: f.owner_user }));
          await ctx.reload();
          ctx.toast(on ? f.name + ' ne gère plus la liste' : f.name + ' est co-parent');
        }}>${on ? 'Retirer' : 'Ajouter'}</${Busy}>`}
      </div>`;
    })}`;
}

function KeySheet({ ctx }) {
  const [code, setCode] = useState(null);
  return html`
    <${SheetHead} title="Ma clé de connexion" onClose=${ctx.close} />
    <span class="small b">Pour des raisons de sécurité, la clé n'est pas stockée en clair. Générez-en une nouvelle pour vous connecter sur un autre appareil : l'ancienne ne marchera plus.</span>
    ${code ? html`<div class="big-key">${code}</div>
      <button class="btn block" onClick=${() => navigator.clipboard && navigator.clipboard.writeText(code).then(() => ctx.toast('Clé copiée'))}>Copier</button>
      <span class="muted xs">Notez-la bien : elle ne sera plus affichée.</span>`
    : html`<${Busy} cls="btn yellow block" onClick=${async () => {
      const { data } = await sb.auth.getSession();
      const r = await callAuth('newcode', {}, data.session.access_token);
      setCode(r.code);
    }}><${Icon} n="key" s=${20} /> Générer une nouvelle clé</${Busy}>`}`;
}

function PushRow({ ctx }) {
  const [st, setSt] = useState(null);
  useEffect(() => { pushState().then(setSt); }, []);
  if (!st) return null;
  const msg = { install: isIos() ? "Sur iPhone : installez d'abord Wishi sur l'écran d'accueil (voir plus bas), puis ouvrez-la depuis l'icône." : '',
    unsupported: 'Ce navigateur ne gère pas les notifications.', denied: 'Bloquées : autorisez les notifications de Wishi dans les réglages du téléphone.' }[st];
  if (msg) return html`<div class="swrow" style="cursor:default"><span class="col" style="gap:2px"><span class="b">🔔 Notifications sur ce téléphone</span><span class="muted xs">${msg}</span></span></div>`;
  return html`<${Switch} on=${st === 'on'} label="🔔 Notifications sur ce téléphone" sub="Même quand Wishi est fermée" onChange=${async (v) => {
    try {
      if (v) { await pushEnable(ctx.prefs); ctx.toast('🔔 Notifications activées !'); } else { await pushDisable(); ctx.toast('🔕 Notifications coupées sur ce téléphone'); }
    } catch (e) { ctx.toast(e.message || String(e)); }
    setSt(await pushState());
  }} />`;
}

export function InstallCard({ ctx, compact }) {
  const [, force] = useState(0);
  useEffect(() => onInstallChange(() => force((n) => n + 1)), []);
  if (isStandalone()) return null;
  const ios = isIosDevice(), android = isAndroid();
  return html`<div class="card sky col" style="gap:8px;animation:none">
    <span class="b">📲 Installer Wishi sur ton téléphone</span>
    <span class="small b">${ios ? "Dans Safari : bouton Partager, puis « Sur l'écran d'accueil ». Ouvre ensuite Wishi depuis l'icône et reconnecte-toi avec ta clé."
      : android ? 'Une fois installée, Wishi apparaît dans le menu « Partager » de tes applis boutique, et reçoit les notifications.'
      : "Menu du navigateur, puis « Installer l'application »."}</span>
    ${canInstall() ? html`<button class="btn purple block" onClick=${async () => { if (await promptInstall()) ctx.toast('Wishi est installée ! 🎉'); }}>Installer Wishi</button>`
      : android && html`<span class="xs b" style="background:#fff;border-radius:12px;padding:8px 10px">Dans Chrome : menu ⋮ → <b>« Installer l'application »</b> (et non « Ajouter à l'écran d'accueil »). Si Wishi était déjà installée, désinstalle-la puis réinstalle-la pour qu'elle apparaisse dans Partager.</span>`}
  </div>`;
}

const NOTIF_KINDS = [['proposal', 'Réponses et propositions de cadeaux'], ['suggest', 'Idées « ça va te plaire »'], ['thanks', 'Mercis reçus'], ['visit', 'Quelqu\'un consulte ma liste'], ['list', 'Un proche ajoute un vœu'], ['gift', 'Cadeaux offerts entre proches'], ['heart', 'Cœurs reçus']];

export function Me({ ctx }) {
  const { d, prefs } = ctx;
  const me = d.myProfile;
  const level = levelOf(me.xp);
  const kids = d.myProfiles.filter((p) => p.kind === 'kid');
  const friends = d.friendIds.map((f) => d.selfOf[f]).filter(Boolean);
  const off = prefs.notifOff || {};
  const openC = (render) => ctx.open('custom', { render });
  const standalone = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);

  return html`
    <div class="card col center" style="gap:8px;align-items:center">
      <${Av} id=${me.avatar} u=${7} box=${110} bg=${me.color} r=${26} />
      <span class="fred b" style="font-size:26px">${me.name}</span>
      <span class="muted small">Niveau ${level} · ${me.xp} XP${me.birthday ? ' · 🎂 ' + fmtDay(me.birthday) : ''}</span>
      <button class="btn sm" onClick=${() => openC((c) => html`<${ProfileSheet} ctx=${c} prof=${me} />`)}><${Icon} n="edit" s=${18} /> Modifier profil et avatar</button>
    </div>

    <div class="card col" style="gap:8px">
      <span class="b">💰 Mon budget cadeau : ${me.budget} €</span>
      <input type="range" min="10" max="300" step="5" value=${me.budget} aria-label="Budget"
        onChange=${async (e) => { await must(sb.from('wishi_profiles').update({ budget: Number(e.target.value) }).eq('id', me.id)); ctx.reload(); }} />
      <${Switch} on=${!!prefs.budgetOn} label="Filtrer les listes de mes proches" sub="Masque les vœux au-dessus du budget" onChange=${(v) => ctx.setPrefs({ budgetOn: v })} />
    </div>

    <h2 class="h2">Mes enfants</h2>
    ${kids.map((k) => html`<div class="card row" key=${k.id} style="padding:10px">
      <${Av} id=${k.avatar} u=${3} box=${48} bg=${k.color} />
      <div class="col grow" style="gap:0"><span class="b">${k.name}</span><span class="muted xs">${d.managersOf(k.id).length > 1 ? 'Avec ' + d.managersOf(k.id).filter((u) => u !== ctx.me).map(d.nameOf).join(', ') : 'Vous seul·e gérez'}</span></div>
      <button class="btn sm" onClick=${() => openC((c) => html`<${CoParentSheet} ctx=${c} kid=${k} />`)}>Co-parents</button>
      <button class="x" aria-label=${'Modifier ' + k.name} onClick=${() => openC((c) => html`<${ProfileSheet} ctx=${c} prof=${k} />`)}><${Icon} n="edit" s=${18} /></button>
    </div>`)}
    <button class="btn dashed block" onClick=${() => openC((c) => html`<${ProfileSheet} ctx=${c} prof=${null} />`)}><${Icon} n="baby" s=${20} /> Créer la liste d'un enfant</button>

    <h2 class="h2">Mes proches <span class="pill">${friends.length}</span></h2>
    ${friends.map((f) => html`<div class="card flat row" key=${f.id} style="padding:8px 10px">
      <${Av} id=${f.avatar} u=${3} box=${42} bg=${f.color} /><span class="grow b">${f.name}</span>
      <button class="link" style="color:#B0175E" onClick=${async () => {
        if (!confirm(`Retirer ${f.name} de vos proches ? Vous ne verrez plus vos listes respectives.`)) return;
        await rpc('wishi_remove_friend', { p_friend: f.owner_user }); ctx.reload();
      }}>Retirer</button></div>`)}
    <button class="btn yellow block" onClick=${() => shareMyList(ctx, 'Je suis sur Wishi ! 🎁 Ma liste de vœux est ouverte, rejoins-moi :')}>
      <${Icon} n="share" s=${20} /> Annoncer mon arrivée sur Wishi</button>

    <h2 class="h2">Notifications</h2>
    <div class="card col" style="gap:0;padding:4px 14px">
      <${PushRow} ctx=${ctx} />
      ${NOTIF_KINDS.map(([k, l]) => html`<${Switch} key=${k} on=${!off[k]} label=${l} onChange=${(v) => {
        const n = { ...ctx.prefs, notifOff: { ...off, [k]: !v } };
        ctx.setPrefs({ notifOff: n.notifOff }); pushSync(n);
      }} />`)}
    </div>

    ${!standalone && html`<${InstallCard} ctx=${ctx} />`}

    <button class="btn block" onClick=${() => ctx.restartTour()}>🧭 Revoir le guide</button>
    <button class="btn sky block" onClick=${() => openC((c) => html`<${FeedbackList} ctx=${c} />`)}><span>💬</span> Commentaires des testeurs</button>
    <span class="muted xs center" style="margin-top:-6px">Pour commenter un écran : touchez 💬 en haut, puis l'élément concerné.</span>
    <div class="card col" style="gap:8px">
      <button class="btn block" onClick=${() => openC((c) => html`<${KeySheet} ctx=${c} />`)}><${Icon} n="key" s=${20} /> Ma clé de connexion</button>
      <button class="btn sm block" onClick=${() => { if (confirm('Se déconnecter ? Il faudra votre clé pour revenir.')) sb.auth.signOut(); }}>Se déconnecter</button>
    </div>
    <p class="muted xs center" style="margin:0">Wishi · version de test. Un souci ou une idée ? Dites-le à la personne qui vous a invité·e !</p>`;
}
