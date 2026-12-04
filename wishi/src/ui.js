import { h } from 'preact';
import { useState } from 'preact/hooks';
import htm from 'htm';
import { avatarUrl, avatarById } from './avatars.js';

export const html = htm.bind(h);

const P = {
  gift: '<rect x="3" y="8" width="18" height="13" rx="2"/><path d="M12 8v13M3 12h18M12 8c-2-4-6-4-6-1.5S10 8 12 8zM12 8c2-4 6-4 6-1.5S14 8 12 8z"/>',
  heart: '<path d="M12 21s-8-5.2-8-11a4.5 4.5 0 0 1 8-2.8A4.5 4.5 0 0 1 20 10c0 5.8-8 11-8 11z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  camera: '<path d="M4 8h3l2-3h6l2 3h3v12H4z"/><circle cx="12" cy="13" r="4"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  qr: '<rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><path d="M14 14h3v3h-3zM18 18h3v3h-3zM14 20h2M20 14v2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 14h10l1-14"/>',
  chev: '<path d="M9 6l6 6-6 6"/>',
  back: '<path d="M15 6l-6 6 6 6"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  mountain: '<path d="M3 20l6-10 4 6 3-4 5 8z"/><circle cx="17" cy="6" r="2"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
  baby: '<circle cx="12" cy="9" r="5"/><path d="M10 9h.01M14 9h.01M10.5 11.5a2 2 0 0 0 3 0M7 21c0-3 2.2-5 5-5s5 2 5 5"/>',
};

export function Icon({ n, s = 22, w = 2.4, c = 'currentColor', fill = 'none' }) {
  return html`<svg width=${s} height=${s} viewBox="0 0 24 24" fill=${fill} stroke=${c} stroke-width=${w}
    stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: P[n] || '' }}></svg>`;
}

export function Av({ id, u = 4, box, bg, r }) {
  const size = box ? Math.round(box * 0.88) : Math.round(12 * u * 1.15);
  const img = html`<img class="av avimg" src=${avatarUrl(id)} width=${size} height=${size} alt="" draggable="false" />`;
  if (!box) return img;
  return html`<span class="avbox" style=${{ width: box + 'px', height: box + 'px', background: bg || '#fff', borderRadius: (r || Math.round(box * 0.3)) + 'px' }}
    title=${avatarById(id).name}>${img}</span>`;
}

export function Hearts({ n, onClick, s = 18, label }) {
  const hs = [1, 2, 3].map((i) => html`<${Icon} n="heart" s=${s} w=${2} c=${i <= n ? '#F0378F' : '#DCD4F5'} fill=${i <= n ? '#FF4FA0' : '#EEEAFB'} />`);
  if (!onClick) return html`<span class="row" style="gap:1px" aria-label=${n + ' cœurs sur 3'}>${hs}</span>`;
  return html`<button class="hearts" onClick=${onClick} aria-label=${label || 'Priorité : ' + n + ' sur 3, toucher pour changer'}>${hs}</button>`;
}

export function Switch({ on, onChange, label, sub }) {
  return html`<button class="swrow" role="switch" aria-checked=${on ? 'true' : 'false'} onClick=${() => onChange(!on)}>
    <span class="col" style="gap:2px"><span class="b">${label}</span>${sub && html`<span class="muted xs">${sub}</span>`}</span>
    <span class=${'sw' + (on ? ' on' : '')}><span></span></span>
  </button>`;
}

export function SheetHead({ title, sub, onClose }) {
  return html`<div class="row between" style="align-items:flex-start">
    <div class="col" style="gap:2px"><h2 class="h1" style="font-size:24px">${title}</h2>${sub && html`<span class="muted small">${sub}</span>`}</div>
    <button class="x" onClick=${onClose} aria-label="Fermer"><${Icon} n="x" /></button>
  </div>`;
}

export function Thumb({ item, sm }) {
  const moment = item.kind === 'moment';
  return html`<div class=${'thumb' + (sm ? ' sm' : '')} style=${{ background: moment ? '#C9FBE8' : '#FFE38A' }}>
    ${item.image_url ? html`<img src=${item.image_url} alt="" loading="lazy" />` : html`<${Icon} n=${moment ? 'mountain' : 'gift'} s=${sm ? 26 : 32} />`}
  </div>`;
}

export function Field({ label, children }) {
  return html`<label class="field"><span class="b small">${label}</span>${children}</label>`;
}

export function Busy({ onClick, cls = 'btn', children, disabled, style }) {
  const [busy, setBusy] = useState(false);
  return html`<button class=${cls} style=${style} disabled=${disabled || busy} onClick=${async (e) => {
    setBusy(true);
    try { await onClick(e); } finally { setBusy(false); }
  }}>${busy ? '…' : children}</button>`;
}

export const CARD_STYLES = [
  { bg: 'linear-gradient(160deg,#FFF1B8,#FFD66B)', label: 'Soleil' }, { bg: 'linear-gradient(160deg,#FFE0EE,#FFB3D6)', label: 'Bonbon' },
  { bg: 'linear-gradient(160deg,#D5FBEC,#94EFCB)', label: 'Menthe' }, { bg: 'linear-gradient(160deg,#E3F4FF,#A9DCFF)', label: 'Ciel' },
];
export const COLORS = ['#C9F7E4', '#FFE8A3', '#FFD6E7', '#CDEBFF', '#E4DBFF', '#FFE1C7'];
