// Small pieces shared by every screen.
import { FAMILIES, RARITY, rules } from './cards.js';
import { art } from './art.js';
export const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
export const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 500) : ms));
export const hrs = n => n + (n === 1 ? ' hour' : ' hours');
export const icon = {
  back: '<svg viewBox="0 0 24 24" class="i"><path d="M15 4l-8 8 8 8"/></svg>', menu: '<svg viewBox="0 0 24 24" class="i"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  coin: '<svg viewBox="0 0 24 24" class="coin"><circle cx="12" cy="12" r="11" fill="#c98a1f"/><circle cx="12" cy="11.500" r="9.500" fill="#ffd95a"/><path d="M14.500 5.500a6.500 6.500 0 1 0 4 9 5.500 5.500 0 0 1-4-9z" fill="#c98a1f"/></svg>',
  lantern: '<svg viewBox="0 0 20 26" class="lan"><path d="M7 4a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.800"/><rect x="5" y="4" width="10" height="3.500" rx="1" fill="currentColor"/><path d="M4 8.500h12l1.500 11h-15z" fill="#ffd95a"/><path d="M10 10.500q3.500 4 0 7-3.500-3 0-7z" fill="#f0762f"/><rect x="2" y="20" width="16" height="3.500" rx="1.500" fill="currentColor"/></svg>',
};
export const ruleHTML = c => rules(c).map(([a, b]) => (a ? `<b>${a}:</b> ` : '') + b).join('<br>');
export const kind = c => `${FAMILIES[c.fam].name} ${c.folk ? 'Folk' : 'Moment'}`;
export const label = c => `${c.name}, ${hrs(c.h)}, ${c.folk ? `Waking Glow ${c.w}, Dreaming Glow ${c.d}. ` : 'Moment. '}${rules(c).map(x => x.filter(Boolean).join(': ')).join(' ')}`;
/** A card face. size: 'big' shows rules text, 'sm' shows the name only. */
export function card(c, { size = 'sm', moon = false } = {}) {
  const th = moon ? 'moonlit' : 'town', end = (z, n) => `<div class="end ${z ? 'dream' : 'wake'}">${art(c, z, th)}<b class="glow">${n}</b></div>`;
  const text = size === 'big' ? `<small>${kind(c)}</small><p>${ruleHTML(c) || `<i>${c.say}</i>`}</p>` : '';
  return `<div class="card ${size} ${c.fam} ${c.folk ? '' : 'moment'} ${moon ? 'moon' : ''} r-${c.r}">${c.folk ? end(false, c.w) : `<div class="end wake">${art(c, false, th)}</div>`}<div class="band"><strong>${c.name}</strong>${text}</div>${c.folk ? end(true, c.d) : ''}<b class="hours">${c.h}<i>h</i></b></div>`;
}
export const back = () => '<div class="card back"><svg viewBox="0 0 50 70" aria-hidden="true"><path d="M31 18a14 14 0 1 0 8 20 12 12 0 0 1-8-20z" fill="#ffd95a"/><circle cx="37" cy="18" r="1.500" fill="#fff"/><circle cx="12" cy="54" r="1.500" fill="#fff"/><circle cx="40" cy="52" r="1" fill="#fff"/></svg></div>';
/** Bottom sheet or centred dialog. Resolves with the data-v of the button pressed (or null when dismissed). */
export function sheet(html, { cls = '', dismiss = true } = {}) {
  $('#toast')?.classList.remove('on');
  return new Promise(done => {
    const from = document.activeElement, d = document.createElement('div'); d.className = 'veil ' + cls; d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
    const close = v => { removeEventListener('keydown', key); d.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); done(v); };
    const key = e => { if (e.key === 'Escape' && dismiss) close(null); if (e.key === 'Tab') { const f = $$('button,input,textarea', d); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); else if (e.target === d && dismiss) close(null); });
    addEventListener('keydown', key); document.body.append(d); $('.sheet', d).focus({ preventScroll: true });
  });
}
let tm; export function toast(t) { let o = $('#toast'); o.textContent = t; o.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => o.classList.remove('on'), 2400); }
/** Full view of one card, with an optional extra line of buttons. */
export const showCard = (c, o = {}) => sheet(`${card(c, { size: 'big', moon: o.moon })}<p class="say">${ruleHTML(c) ? c.say : ''}</p><p class="meta">${RARITY[c.r].name}${o.note ? '. ' + o.note : ''}</p>${o.more || ''}<button class="ghost" data-v="close">Close</button>`, { cls: 'mid cardview' });
