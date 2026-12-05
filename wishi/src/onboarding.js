import { useState, useEffect } from 'preact/hooks';
import { html, Icon, Av, Field } from './ui.js';
import { callAuth, signInWithToken, rpc, sb } from './lib.js';
import { AVATARS } from './avatars.js';

const STARTERS = AVATARS.filter((a) => !a.lock);

function Logo() {
  return html`<div class="row" style="gap:12px">
    <span class="logo-box" style="width:60px;height:60px;border-radius:20px"><${Icon} n="gift" s=${32} w=${2.6} /></span>
    <span class="logo-txt" style="font-size:44px">wishi</span>
  </div>`;
}

function AvatarPicker({ value, onPick }) {
  return html`<div class="g4">
    ${STARTERS.map((a) => html`<button type="button" class="col center" style="gap:4px;background:none;border:0;padding:0;align-items:center"
      aria-pressed=${value === a.id ? 'true' : 'false'} aria-label=${a.name} onClick=${() => onPick(a.id)}>
      <${Av} id=${a.id} u=${4} box=${62} bg=${value === a.id ? 'linear-gradient(160deg,#FFF1B8,#FFD66B)' : '#F1EDFF'} />
      <span class="xs b">${a.name}</span></button>`)}
  </div>`;
}

function ProfileForm({ busyLabel, onSubmit, error }) {
  const [name, setName] = useState('');
  const [bday, setBday] = useState('');
  const [avatar, setAvatar] = useState('knight');
  const [busy, setBusy] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    setBusy(true);
    try { await onSubmit({ name: name.trim(), birthday: bday || null, avatar }); } finally { setBusy(false); }
  };
  return html`<form class="card col" style="gap:12px" onSubmit=${submit}>
    <h1 class="h1" style="font-size:24px">Crée ton perso</h1>
    <${Field} label="Ton prénom (ou pseudo)"><input class="inp" maxLength="40" value=${name} onInput=${(e) => setName(e.target.value)} required autoFocus /></${Field}>
    <${Field} label="Ta date d'anniversaire"><input class="inp" type="date" value=${bday} onInput=${(e) => setBday(e.target.value)} /></${Field}>
    <span class="muted xs">Tes proches la verront pour ne jamais l'oublier. L'année ne sert qu'à afficher ton âge.</span>
    <span class="b small">Ton avatar</span>
    <${AvatarPicker} value=${avatar} onPick=${setAvatar} />
    <span class="muted xs">D'autres persos se débloquent en gagnant des niveaux.</span>
    ${error && html`<div class="err">${error}</div>`}
    <button class="btn pink block" type="submit" disabled=${busy || !name.trim()}>${busy ? '…' : busyLabel}</button>
  </form>`;
}

export function Onboarding({ onKey }) {
  const [step, setStep] = useState('welcome');
  const [inv, setInv] = useState(null);
  const [error, setError] = useState(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const cp = localStorage.getItem('wishi-coparent');
    const c = localStorage.getItem('wishi-invite');
    if (cp) rpc('wishi_coparent_info', { p_code: cp }).then((r) => r && setInv({ ...r, coparent: true })).catch(() => {});
    else if (c) rpc('wishi_invite_info', { p_code: c }).then(setInv).catch(() => {});
  }, []);

  const register = async ({ name, birthday, avatar }) => {
    setError(null);
    try {
      const r = await callAuth('register', { name });
      onKey(r.code); // l'écran de la clé s'affiche dès la connexion
      await signInWithToken(r.token_hash);
      await rpc('wishi_bootstrap', { p_name: name, p_avatar: avatar, p_birthday: birthday });
    } catch (e) {
      onKey(null);
      setError(e.message || "Oups, l'inscription n'a pas marché");
    }
  };

  const login = async (e) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const r = await callAuth('login', { code });
      await signInWithToken(r.token_hash);
    } catch (err) {
      setError(err.message || 'Clé inconnue');
    } finally { setBusy(false); }
  };

  return html`<div class="onb">
    <${Logo} />
    ${step === 'welcome' && html`
      ${inv && html`<div class="card yellow row">
        <${Av} id=${inv.avatar} u=${4} box=${60} bg=${inv.color} />
        <div class="col" style="gap:2px"><span class="fred b" style="font-size:20px">${inv.name} t'invite !</span>
          <span class="small b">${inv.coparent ? `Crée ton compte pour gérer avec ${inv.name} la liste de cadeaux de ${inv.kid}.` : 'Crée ton compte pour voir sa liste et partager la tienne.'}</span></div>
      </div>`}
      <div class="card col" style="gap:10px">
        <h1 class="h1" style="font-size:28px;line-height:1.1">Une photo = un vœu.<br/>Offrir devient un jeu.</h1>
        <div class="col small b" style="gap:6px">
          <span>📸 Ajoute tes envies en photo, capture ou lien</span>
          <span>🤫 Tes proches réservent en secret : pas de doublon</span>
          <span>💖 Envoie des cœurs, offre des moments</span>
        </div>
      </div>
      <button class="btn yellow block" onClick=${() => setStep('register')}>C'est parti !</button>
      <button class="btn block" onClick=${() => setStep('login')}><${Icon} n="key" s=${20} /> J'ai déjà une clé</button>
      <p class="xs b center" style="color:#fff;margin:0">Version de test · pas d'email, pas de mot de passe : une clé suffit.</p>
    `}
    ${step === 'register' && html`
      <${ProfileForm} busyLabel="Créer mon compte" onSubmit=${register} error=${error} />
      <button class="link" style="color:#fff" onClick=${() => { setError(null); setStep('welcome'); }}>← Retour</button>
    `}
    ${step === 'login' && html`
      <form class="card col" style="gap:12px" onSubmit=${login}>
        <h1 class="h1" style="font-size:24px">Ta clé Wishi</h1>
        <span class="muted small">La clé à 8 caractères reçue à l'inscription (ou dans « Moi » sur ton autre appareil).</span>
        <input class="inp fred" style="font-size:24px;letter-spacing:3px;text-transform:uppercase;text-align:center" placeholder="XXXX-XXXX"
          value=${code} onInput=${(e) => setCode(e.target.value)} autoCapitalize="characters" autoComplete="off" spellcheck="false" required />
        ${error && html`<div class="err">${error}</div>`}
        <button class="btn pink block" type="submit" disabled=${busy || code.replace(/[^a-z0-9]/gi, '').length < 8}>${busy ? '…' : 'Entrer'}</button>
      </form>
      <button class="link" style="color:#fff" onClick=${() => { setError(null); setStep('welcome'); }}>← Retour</button>
    `}
  </div>`;
}

export function KeyScreen({ code, onDone }) {
  const [copied, setCopied] = useState(false);
  return html`<div class="onb">
    <${Logo} />
    <div class="card col" style="gap:12px">
      <h1 class="h1" style="font-size:26px">Voici ta clé secrète</h1>
      <span class="small b">Elle remplace email et mot de passe. Garde-la précieusement : elle permet de te reconnecter, sur ce téléphone ou un autre.</span>
      <div class="big-key">${code}</div>
      <button class="btn block" onClick=${async () => {
        try { await navigator.clipboard.writeText(code); setCopied(true); } catch (e) { /* ignore */ }
      }}>${copied ? 'Copiée ✓' : 'Copier la clé'}</button>
      <span class="muted xs">Astuce : fais une capture d'écran ou range-la dans ton gestionnaire de mots de passe. En cas de perte, tu pourras en générer une nouvelle depuis « Moi », sur un appareil encore connecté.</span>
    </div>
    <button class="btn yellow block" onClick=${onDone}>C'est noté, on y va !</button>
  </div>`;
}

export function SetupProfile({ onDone }) {
  const [error, setError] = useState(null);
  return html`<div class="onb">
    <${Logo} />
    <${ProfileForm} busyLabel="Valider" error=${error} onSubmit=${async ({ name, birthday, avatar }) => {
      try { await rpc('wishi_bootstrap', { p_name: name, p_avatar: avatar, p_birthday: birthday }); await onDone(); }
      catch (e) { setError(e.message); }
    }} />
    <button class="link" style="color:#fff" onClick=${() => sb.auth.signOut()}>Se déconnecter</button>
  </div>`;
}
