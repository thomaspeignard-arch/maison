import { useState, useRef, useEffect } from 'preact/hooks';
import { html, Icon, Av, Hearts, SheetHead } from './ui.js';
import { isStandalone, isAndroid, canInstall, promptInstall } from './install.js';
import { sb, must, resizeImage, uploadImage, readQr, hostOf } from './lib.js';

const MOMENT_IDEAS = ['Une rando ensemble', 'Un spectacle', 'Une journée rien que nous deux', 'Un resto', 'Un atelier créatif', 'Un ciné'];

function guessTitle(url) {
  try {
    const u = new URL(url);
    const segs = u.pathname.split('/').filter(Boolean).map((s) => decodeURIComponent(s));
    const best = segs.filter((s) => /[a-z]/i.test(s) && s.includes('-')).sort((a, b) => b.length - a.length)[0];
    if (!best) return '';
    const t = best.replace(/\.(html?|php|aspx?)$/i, '').replace(/[-_]+/g, ' ').replace(/\b[a-z0-9]{8,}\b/gi, '').replace(/\s+/g, ' ').trim();
    return t ? t.charAt(0).toUpperCase() + t.slice(1, 90) : '';
  } catch (e) { return ''; }
}
function niceStore(host) {
  if (!host) return '';
  const base = host.split('.').slice(-2, -1)[0] || host;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

export function extractUrl(s) {
  const m = String(s || '').match(/https?:\/\/[^\s<>"']+/i);
  return m ? m[0].replace(/[).,;!?»]+$/, '') : '';
}

function ListPicker({ ctx, target, setTarget }) {
  const { d } = ctx;
  const chip = (p, label) => html`<button key=${p.id} class=${'chip row' + (p.id === target ? ' on' : '')} style="gap:6px;flex:none" onClick=${() => setTarget(p.id)}>
    <${Av} id=${p.avatar} u=${2} /> ${label}</button>`;
  return html`<div class="col" style="gap:6px">
    <span class="b small">Dans quelle liste ?</span>
    <div class="hscroll" style="gap:8px;padding-bottom:4px">
      ${d.myProfiles.map((p) => chip(p, p.kind === 'self' ? 'Ma liste' : p.name))}
      ${d.otherProfiles.length > 0 && html`<span class="muted xs" style="align-self:center;flex:none;padding:0 2px">Suggérer à :</span>`}
      ${d.otherProfiles.map((p) => chip(p, p.name))}
    </div></div>`;
}

export function AddSheet({ ctx, pid, shared }) {
  const { d } = ctx;
  const [target, setTarget] = useState(pid || d.myProfile.id);
  const prof = d.profById[target];
  const suggest = !d.managed.has(target);
  const proposal = suggest && prof.kind === 'kid';
  const [remoteImg, setRemoteImg] = useState(null);
  const [looking, setLooking] = useState(false);
  const lastLook = useRef('');
  const [kind, setKind] = useState('thing');
  const [title, setTitle] = useState('');
  const [price, setPrice] = useState('');
  const [store, setStore] = useState('');
  const [url, setUrl] = useState('');
  const [note, setNote] = useState('');
  const [when, setWhen] = useState('');
  const [likes, setLikes] = useState(2);
  const [img, setImg] = useState(null); // { blob, preview }
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const [showLink, setShowLink] = useState(false);
  const camRef = useRef(), galRef = useRef(), qrRef = useRef();

  const onImage = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const blob = await resizeImage(f);
      setImg({ blob, preview: URL.createObjectURL(blob) });
      setKind('thing');
    } catch (x) { setErr("Impossible de lire l'image"); }
  };
  const lookTimer = useRef();
  const lookup = async (u) => {
    if (!/^https?:\/\/[^\s]+\.[^\s]+/i.test(u) || lastLook.current === u) return;
    lastLook.current = u;
    setLooking(true);
    try {
      const { data } = await sb.functions.invoke('wishi-preview', { body: { url: u } });
      const blocked = !data || data.error || !data.ok || /just a moment|excuses|access denied|robot|captcha|attention required|^[\w.-]+\.(fr|com)$/i.test(data.title || '');
      if (data && data.image && /\.svg(\?|$)|logo/i.test(data.image)) data.image = null;
      if (!blocked) {
        if (data.title) setTitle((t) => (!t || t === guessTitle(u) ? data.title : t));
        if (data.store) setStore((s) => (!s || s === niceStore(hostOf(u)) ? data.store : s));
        if (data.price != null) setPrice((p) => p || String(data.price).replace('.', ','));
        if (data.image) setRemoteImg(data.image);
      }
    } catch (e) { /* aperçu facultatif */ } finally { setLooking(false); }
  };
  const applyUrl = (v, sharedTitle) => {
    setUrl(v);
    const host = hostOf(v);
    if (host) {
      setStore((s) => s || niceStore(host));
      setTitle((t) => t || sharedTitle || guessTitle(v));
      clearTimeout(lookTimer.current);
      lookTimer.current = setTimeout(() => lookup(v.trim()), 500);
    }
  };
  useEffect(() => {
    if (!shared) return;
    const u = extractUrl(shared.url) || extractUrl(shared.text) || extractUrl(shared.title);
    const t = [shared.title, shared.text].map((x) => String(x || '').replace(u, '').replace(/\s+/g, ' ').trim()).find((x) => x && x.length > 2) || '';
    if (u) { setShowLink(true); applyUrl(u, t.slice(0, 140)); } else if (t) setTitle(t.slice(0, 140));
  }, []);
  const onQr = async (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!f) return;
    const r = await readQr(f);
    if (r.unsupported) { setErr("Ce navigateur ne sait pas lire les QR codes : ouvrez le QR avec l'appareil photo puis collez le lien."); setShowLink(true); return; }
    if (!r.value) { setErr('Aucun QR code trouvé sur cette photo'); return; }
    setErr(null);
    if (/^https?:\/\//i.test(r.value)) { applyUrl(r.value); setShowLink(true); } else setNote((n) => (n ? n + ' ' : '') + r.value);
  };
  const paste = async () => {
    try { const t = await navigator.clipboard.readText(); if (t) applyUrl(t.trim()); } catch (e) { /* refus */ }
  };

  const submit = async () => {
    if (!title.trim()) { setErr('Donnez un nom à ce vœu'); return; }
    setBusy(true);
    setErr(null);
    try {
      const image_url = img ? await uploadImage(img.blob, ctx.me) : remoteImg;
      const p = price === '' ? null : Number(String(price).replace(',', '.'));
      const base = {
        profile_id: target, title: title.trim().slice(0, 140), store: store.trim() || null, price: Number.isFinite(p) ? p : null,
        url: url.trim() || null, image_url, note: [note.trim(), kind === 'moment' && suggest && when.trim() ? '(' + when.trim() + ')' : ''].filter(Boolean).join(' ') || null,
      };
      if (suggest) {
        const row = await must(sb.from('wishi_suggestions').insert({ ...base, is_proposal: !!proposal }).select('id').single());
        const fresh = await ctx.reload();
        const s = fresh && fresh.suggestions.find((x) => x.id === row.id);
        ctx.close();
        if (s && (s.status === 'auto' || s.status === 'accepted')) ctx.toast(`Validé ! C'est réservé pour vous`);
        else ctx.toast(proposal ? `Proposition envoyée aux parents de ${prof.name}` : `Idée envoyée à ${prof.name} !`);
        ctx.xp(10);
      } else {
        await must(sb.from('wishi_items').insert({ ...base, kind, likes, when_label: kind === 'moment' ? when.trim() || null : null }));
        await ctx.reload();
        ctx.setListPid(target);
        ctx.go('list');
        ctx.toast(kind === 'moment' ? 'Moment ajouté à la liste ✨' : 'Vœu ajouté ! +10 XP');
        ctx.xp(10);
      }
    } catch (e) {
      setErr(e.message || String(e));
    } finally { setBusy(false); }
  };

  const tile = (ic, label, on, act, bg) => html`<button class="col" onClick=${act} aria-pressed=${on ? 'true' : 'false'}
    style=${{ alignItems: 'center', gap: '4px', padding: '12px 4px 10px', border: 0, borderRadius: '18px', background: on ? 'linear-gradient(180deg,#9B80FF,#7B5CFF)' : bg[0], color: on ? '#fff' : bg[1], boxShadow: on ? '0 4px 0 #5A3BE0' : '0 4px 0 ' + bg[2] }}>
    <${Icon} n=${ic} s=${24} /><span class="xs b">${label}</span></button>`;

  return html`
    <${SheetHead} title=${suggest ? (proposal ? 'Proposer un cadeau' : 'Ça va te plaire !') : 'Nouveau vœu'}
      sub=${suggest ? 'pour ' + prof.name : null} onClose=${ctx.close} />
    <${ListPicker} ctx=${ctx} target=${target} setTarget=${setTarget} />
    ${!shared && isAndroid() && !isStandalone() && html`<div class="card flat xs b" style="padding:8px 12px;animation:none">💡 Astuce : installe Wishi pour l'ajouter directement depuis le bouton « Partager » des applis boutique.
      ${canInstall() && html` <button class="link" style="min-height:24px" onClick=${() => promptInstall()}>Installer</button>`}</div>`}
    ${suggest && html`<div class="card sky small b" style="padding:10px 12px;animation:none">${proposal
      ? `Proposition pour ${prof.name} : ses parents valident (ou répondent « il/elle l'a déjà »).`
      : `Suggestion « ça va te plaire » : ${prof.name} choisit de l'ajouter ou non à sa liste.`}</div>`}
    ${(remoteImg || looking) && !img && html`<div class="row">
      ${remoteImg ? html`<img src=${remoteImg} alt="Aperçu de l'article" referrerpolicy="no-referrer" onError=${() => setRemoteImg(null)}
        style="width:92px;height:92px;object-fit:contain;background:#fff;border-radius:18px;box-shadow:0 6px 14px -6px rgba(43,35,80,.35)" />`
      : html`<div class="spin" style="margin:8px;border-color:#E4DBFF;border-top-color:#7B5CFF"></div>`}
      <div class="col grow small b" style="gap:4px">${looking ? "Je regarde l'article…" : 'Infos récupérées depuis la boutique ✓'}
        ${remoteImg && html`<button class="link" style="min-height:30px;text-align:left" onClick=${() => setRemoteImg(null)}>Retirer l'image</button>`}</div></div>`}

    <div class="g4" style="gap:8px">
      ${tile('camera', 'Photo', !!img, () => camRef.current.click(), ['linear-gradient(180deg,#FFE0EE,#FFC2DD)', '#C2246E', '#F3A3C8'])}
      ${tile('image', 'Capture', false, () => galRef.current.click(), ['linear-gradient(180deg,#FFF1B8,#FFDD7A)', '#9A5A00', '#EDC25A'])}
      ${tile('qr', 'QR code', false, () => qrRef.current.click(), ['linear-gradient(180deg,#E3F4FF,#B8E2FF)', '#0E6FB3', '#8CC8F0'])}
      ${tile('sun', 'Moment', kind === 'moment', () => { setKind(kind === 'moment' ? 'thing' : 'moment'); setImg(null); }, ['linear-gradient(180deg,#D5FBEC,#A5F3D3)', '#0B7A55', '#7CDDB6'])}
    </div>
    <input ref=${camRef} type="file" accept="image/*" capture="environment" class="sr" onChange=${onImage} />
    <input ref=${galRef} type="file" accept="image/*" class="sr" onChange=${onImage} />
    <input ref=${qrRef} type="file" accept="image/*" capture="environment" class="sr" onChange=${onQr} />

    ${img && html`<div class="row"><img src=${img.preview} alt="Aperçu" style="width:92px;height:92px;object-fit:cover;border-radius:18px;box-shadow:0 6px 14px -6px rgba(43,35,80,.35)" />
      <div class="col grow small b" style="gap:4px">Photo prête ✓<span class="muted xs">Donnez-lui un nom (et un lien si vous l'avez) pour aider vos proches.</span>
        <button class="link" style="min-height:30px;text-align:left" onClick=${() => setImg(null)}>Retirer la photo</button></div></div>`}

    ${kind === 'moment' && html`<div class="card mint col" style="gap:8px">
      <span class="b small">L'amitié sans compter : souhaitez un moment, pas un objet.</span>
      <div class="row wrap" style="gap:6px">${MOMENT_IDEAS.map((m) => html`<button class=${'chip' + (title === m ? ' on' : '')} onClick=${() => setTitle(m)}>${m}</button>`)}</div>
    </div>`}

    <label class="field"><span class="b small">${kind === 'moment' ? 'Le moment' : 'Quoi ?'}</span>
      <input class="inp" maxLength="140" placeholder=${kind === 'moment' ? 'ex. Une rando au lac ce week-end' : 'ex. Casque audio rose'} value=${title} onInput=${(e) => setTitle(e.target.value)} /></label>

    ${kind === 'moment' ? html`<label class="field"><span class="b small">Quand ? (facultatif)</span>
        <input class="inp" maxLength="60" placeholder="ex. ce week-end, en juin…" value=${when} onInput=${(e) => setWhen(e.target.value)} /></label>`
    : html`
      <div class="g2">
        <label class="field"><span class="b small">Prix (€)</span><input class="inp" inputMode="decimal" placeholder="29,90" value=${price} onInput=${(e) => setPrice(e.target.value)} /></label>
        <label class="field"><span class="b small">Boutique</span><input class="inp" maxLength="60" placeholder="ex. Fnac" value=${store} onInput=${(e) => setStore(e.target.value)} /></label>
      </div>
      ${showLink || url ? html`<label class="field"><span class="b small">Lien de l'article</span>
          <div class="row" style="gap:6px"><input class="inp" type="url" inputMode="url" placeholder="https://…" value=${url} onInput=${(e) => applyUrl(e.target.value)} />
          ${navigator.clipboard && navigator.clipboard.readText && html`<button class="btn sm" onClick=${paste}>Coller</button>`}</div></label>`
      : html`<button class="btn dashed block" onClick=${() => { setShowLink(true); paste(); }}><${Icon} n="link" s=${18} /> Ajouter un lien</button>`}`}

    <label class="field"><span class="b small">${suggest ? 'Un mot (pourquoi ça va lui plaire)' : 'Précisions (taille, couleur…)'}</span>
      <input class="inp" maxLength="300" value=${note} onInput=${(e) => setNote(e.target.value)} /></label>

    ${!suggest && html`<div class="row between"><span class="b small">Envie</span>
      <${Hearts} n=${likes} s=${26} onClick=${() => setLikes(likes >= 3 ? 1 : likes + 1)} /></div>`}

    ${err && html`<div class="err">${err}</div>`}
    <button class="btn pink block" disabled=${busy || !title.trim()} onClick=${submit}>
      ${busy ? 'Envoi…' : suggest ? (proposal ? 'Envoyer la proposition' : "Envoyer l'idée") : 'Ajouter à la liste'}</button>`;
}
