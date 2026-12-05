import { useState, useEffect } from 'preact/hooks';
import { html } from './ui.js';

// Guide de première utilisation : 3 étapes, projecteur sur l'élément, main animée « clique ici ».
export const STEPS = [
  { sel: '.plus', tab: 'list', title: 'Ajoute ton premier vœu', text: 'Photo en boutique, capture d’écran, lien… ou un moment à partager.', hand: 'Clique ici' },
  { sel: '#tour-share', tab: 'list', title: 'Invite tes proches', text: 'Envoie ton lien par WhatsApp : ils verront ta liste et toi la leur.', hand: 'Clique ici' },
  { sel: '#tab-friends', tab: 'list', title: 'Les listes de tes proches', text: 'Réserve un cadeau en secret, envoie des cœurs, souffle des idées.', hand: 'Clique ici' },
];

export function tourStep() {
  const v = localStorage.getItem('wishi-tour');
  return v === 'done' ? -1 : Number(v || 0);
}
export function setTourStep(n) { localStorage.setItem('wishi-tour', n >= STEPS.length || n < 0 ? 'done' : String(n)); }

export function Tour({ step, onNext, onSkip }) {
  const s = STEPS[step];
  const [rect, setRect] = useState(null);
  useEffect(() => {
    let raf, n = 0;
    const measure = () => {
      const el = document.querySelector(s.sel), app = document.querySelector('.app');
      if (el && app) {
        const r = el.getBoundingClientRect(), a = app.getBoundingClientRect();
        setRect({ x: r.left - a.left, y: r.top - a.top, w: r.width, h: r.height, el, appH: a.height });
      } else if (n++ < 60) raf = requestAnimationFrame(measure);
    };
    measure();
    const onR = () => measure();
    window.addEventListener('resize', onR);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', onR); };
  }, [step]);
  if (!rect) return null;
  const pad = 8, cx = rect.x + rect.w / 2;
  const below = rect.y + rect.h / 2 < rect.appH / 2;
  const hole = { left: rect.x - pad + 'px', top: rect.y - pad + 'px', width: rect.w + pad * 2 + 'px', height: rect.h + pad * 2 + 'px' };
  const bubbleStyle = below ? { top: rect.y + rect.h + pad + 84 + 'px' } : { bottom: rect.appH - rect.y + pad + 84 + 'px' };
  const handStyle = below ? { left: cx - 20 + 'px', top: rect.y + rect.h + pad + 4 + 'px' } : { left: cx - 20 + 'px', top: rect.y - pad - 58 + 'px' };
  const tap = (e) => {
    e.stopPropagation();
    onNext();
    setTimeout(() => rect.el.click(), 30);
  };
  return html`<div class="tour" role="dialog" aria-label=${'Guide, étape ' + (step + 1) + ' sur 3'}>
    <div class="tour-catch" onClick=${(e) => e.stopPropagation()}></div>
    <button class="tour-hole" style=${{ ...hole, borderRadius: rect.el.classList.contains('plus') ? '26px' : '18px' }} onClick=${tap} aria-label=${s.hand}></button>
    <div class="tour-hand" style=${handStyle}>
      <span class=${'tour-finger' + (below ? '' : ' down')}>👆</span>
      <span class="tour-tag">${s.hand}</span>
    </div>
    <div class="tour-bubble" style=${bubbleStyle} key=${step}>
      <div class="row between"><span class="tour-dots">${STEPS.map((_, i) => html`<i class=${i === step ? 'on' : i < step ? 'done' : ''}></i>`)}</span>
        <span class="xs b muted">Étape ${step + 1} / ${STEPS.length}</span></div>
      <span class="fred b" style="font-size:21px">${s.title}</span>
      <span class="small b muted">${s.text}</span>
      <div class="row between" style="margin-top:4px">
        <button class="link" style="min-height:36px" onClick=${onSkip}>Passer le guide</button>
        <button class="btn sm purple" onClick=${() => onNext()}>${step === STEPS.length - 1 ? "C'est parti !" : 'Suivant'}</button>
      </div>
    </div>
  </div>`;
}
