import { html, Icon, SheetHead } from './ui.js';

const WA = '<path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.3-.4.8-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.2 2.2 2.2 0 0 0 .2-1.3c-.1-.1-.3-.2-.5-.3z"/>';

// Feuille de partage : WhatsApp d'abord, puis les autres applis du téléphone, puis copier.
export function openShare(ctx, { title = 'Wishi', text, url, onShared }) {
  const full = [text, url].filter(Boolean).join(' ');
  const done = (how) => { ctx.close(); if (onShared) onShared(how); };
  ctx.open('custom', {
    render: (c) => html`
      <${SheetHead} title="Partager" sub="Choisissez comment l'envoyer" onClose=${c.close} />
      <div class="card flat small b" style="white-space:pre-wrap">${full}</div>
      <a class="btn block" style="background:linear-gradient(180deg,#4BE47A,#25D366);color:#fff;box-shadow:0 4px 0 #1AA34E;text-shadow:0 1px 0 rgba(0,80,30,.3)"
        href=${'https://wa.me/?text=' + encodeURIComponent(full)} target="_blank" rel="noopener" onClick=${() => setTimeout(() => done('whatsapp'), 300)}>
        <svg width="24" height="24" viewBox="0 0 24 24" fill="#fff" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: WA }}></svg> Envoyer sur WhatsApp</a>
      ${navigator.share && html`<button class="btn block" onClick=${async () => {
        try { await navigator.share({ title, text, url }); done('share'); } catch (e) { /* annulé */ }
      }}><${Icon} n="share" s=${20} /> Autre appli (SMS, Messenger…)</button>`}
      <button class="btn sm block" onClick=${async () => {
        try { await navigator.clipboard.writeText(full); c.toast('Copié !'); done('copy'); } catch (e) { c.toast('Copie impossible'); }
      }}>Copier le texte</button>`,
  });
}
