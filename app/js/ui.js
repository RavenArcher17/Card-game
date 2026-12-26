// Small pieces shared by every screen.
import { FAMILIES, RARITY, TYPES, rules } from './cards.js';
import { art } from './art.js';
export const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
export const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 500) : ms));
export const hrs = n => n + (n === 1 ? ' hour' : ' hours');
export const icon = {
  back: '<svg viewBox="0 0 24 24" class="i"><path d="M15 4l-8 8 8 8"/></svg>', menu: '<svg viewBox="0 0 24 24" class="i"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  coin: '<svg viewBox="0 0 24 24" class="coin"><circle cx="12" cy="12" r="11" fill="#c98a1f"/><circle cx="12" cy="11.500" r="9.500" fill="#ffd95a"/><path d="M14.500 5.500a6.500 6.500 0 1 0 4 9 5.500 5.500 0 0 1-4-9z" fill="#c98a1f"/></svg>',
  guard: '<svg viewBox="0 0 24 26" class="grd" role="img" aria-label="Guard"><path d="M12 1.500l10 3.500v8q0 8-10 12Q2 21 2 13V5z" fill="#fff" stroke="#2a1d2b" stroke-width="2.500"/><path d="M12 5v15q6-3 6-8V7z" fill="#4f86a8"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="hf" role="img" aria-label="Awake"><circle cx="12" cy="12" r="5.500" fill="#f2a516"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#f2a516" stroke-width="2.500" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="hf" role="img" aria-label="Dreaming"><path d="M15 2a10.500 10.500 0 1 0 7 14A9 9 0 0 1 15 2z" fill="#5570c4"/></svg>',
  bell: '<svg viewBox="0 0 24 24" class="bl" aria-hidden="true"><path d="M12 2q7 0 7 9 0 4 3 7H2q3-3 3-7 0-9 7-9z" fill="#ff8a5c" stroke="#2a1d2b" stroke-width="1.500"/><circle cx="12" cy="20.500" r="2.500" fill="#2a1d2b"/></svg>',
  lantern: '<svg viewBox="0 0 20 26" class="lan"><path d="M7 4a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.800"/><rect x="5" y="4" width="10" height="3.500" rx="1" fill="currentColor"/><path d="M4 8.500h12l1.500 11h-15z" fill="#ffd95a"/><path d="M10 10.500q3.500 4 0 7-3.500-3 0-7z" fill="#f0762f"/><rect x="2" y="20" width="16" height="3.500" rx="1.500" fill="currentColor"/></svg>',
};
const say = ([a, b]) => (a ? `<b>${a}:</b> ` : '') + b;
/** Rules text. Folk show a sun for the waking half and a moon for the dreaming half. */
export const ruleHTML = c => { const r = rules(c), t = r.top.map(say).join(' '), d = r.dream.map(say).join(' '); return c.type !== 'folk' ? t : (t ? `<span class="half">${icon.sun}<span>${t}</span></span>` : '') + (d ? `<span class="half">${icon.moon}<span>${d}</span></span>` : ''); };
export const plainRules = c => { const r = rules(c), j = a => a.map(x => x.filter(Boolean).join(': ')).join(' '); return j(r.top) + (r.dream.length ? ' Dreaming: ' + j(r.dream) : ''); };
export const kind = c => `${FAMILIES[c.fam].name} ${TYPES[c.type]}`;
export const label = c => `${c.name}, ${TYPES[c.type]}, ${hrs(c.h)}, ${c.folk ? `Waking Glow ${c.w}, Dreaming Glow ${c.d}. ` : ''}${plainRules(c)}`;
// ---------- card faces ----------
const sun = [...Array(12)].map((_, i) => { const p = (a, r) => `${(20 + r * Math.sin(a)).toFixed(1)} ${(20 - r * Math.cos(a)).toFixed(1)}`, a = i * Math.PI / 6; return `${i ? 'L' : 'M'}${p(a, 20)}L${p(a + Math.PI / 12, 15.800)}`; }).join('') + 'z';
const GLOW = { sun: `<path d="${sun}" fill="#2a1d2b"/><path d="${sun}" fill="#ffcf3a" transform="translate(2.200 2.200) scale(.89)"/><circle cx="20" cy="20" r="13" fill="#ffe27a"/>`, moon: '<circle cx="20" cy="20" r="18.500" fill="#2a1d2b"/><circle cx="20" cy="20" r="16.300" fill="#dfe7ff"/><path d="M27 5a16.300 16.300 0 0 1 0 30q5-7 5-15t-5-15z" fill="#aebfee"/><circle cx="10" cy="13" r="2.500" fill="#c3d0f5"/>' };
export const num = n => `<span${n === 6 || n === 9 ? ' class="ul"' : ''}>${n}</span>`; // 6 and 9 are underlined, because cards get turned upside down
 export const badge = (z, n, x = '') => `<b class="glow ${x}"><svg viewBox="0 0 40 40" aria-hidden="true">${GLOW[z ? 'moon' : 'sun']}</svg>${num(n)}</b>`;
/** The cost: a little clock with that many hours filled in. */
const dial = h => { const a = h / 6 * Math.PI, x = 20 + 14.500 * Math.sin(a), y = 20 - 14.500 * Math.cos(a); return `<b class="hours"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19.500" fill="#2a1d2b"/><circle cx="20" cy="20" r="16.500" fill="#fff"/><path d="M20 20V5.500A14.500 14.500 0 ${h > 6 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}z" fill="var(--wedge)"/>${[...Array(12)].map((_, i) => `<path d="M20 4.200v2.600" stroke="#2a1d2b" stroke-width="1.300" transform="rotate(${i * 30} 20 20)"/>`).join('')}</svg>${num(h)}</b>`; };
export const EMBLEM = {
  lamp: '<path d="M12 1q8 9 6 15-2 6-6 6t-6-6Q4 10 12 1z"/><path d="M12 11q3.500 5 2 7.500-2 2.500-4 0Q8.500 16 12 11z" fill="#fff8"/>', sleep: '<path d="M16 2a10.500 10.500 0 1 0 6 14A9.500 9.500 0 0 1 16 2z"/>',
  clock: '<path d="M10 1h4l.7 3 2.600 1.100 2.700-1.600 2.500 2.500-1.600 2.700L22 10.300v3.400l-3 .8-1.100 2.600 1.600 2.700-2.500 2.500-2.700-1.600L14 23h-4l-.7-3-2.600-1.100L4 20.500 1.500 18l1.600-2.700L2 13.700v-3.400l3-.8 1.100-2.600L4.500 4.200 7 1.700l2.300 2.400z"/><circle cx="12" cy="12" r="3.800" fill="#fff"/>',
  moth: '<path d="M11 9Q5-1 1 4q-1 6 4 9-4 3-1 8 5 2 7-5zM13 9q6-10 10-5 1 6-4 9 4 3 1 8-5 2-7-5z"/><rect x="10.700" y="6" width="2.600" height="15" rx="1.300"/>', any: '<path d="M12 1l3 8 8 .5-6.200 5.200 2 8.300L12 18.500 5.200 23l2-8.300L1 9.500 9 9z"/>',
};
const emblem = f => `<svg viewBox="0 0 24 24" class="emb" aria-hidden="true">${EMBLEM[f]}</svg>`;
/** A card face. size: 'big' shows rules text, 'sm' shows the name only. Each type has its own frame; the border shows rarity. */
export function card(c, { size = 'sm', moon = false } = {}) {
  const th = moon ? 'moonlit' : 'town', big = size === 'big', r = rules(c), line = a => a.map(say).join(' '), long = c.name.length > 15 ? 'long' : '';
  const end = z => `<div class="end ${z ? 'dream' : 'wake'}"><div class="win">${art(c, z, th)}</div>${badge(z, z ? c.d : c.w)}${(z ? c.z : c.a).guard ? icon.guard : ''}</div>`;
  const name = `<strong class="${long}">${c.name}</strong>`, type = `<small class="type">${emblem(c.fam)}${big ? kind(c) : TYPES[c.type]}</small>`;
  const text = !big ? '' : c.folk ? (r.top.length ? `<p class="day">${line(r.top)}</p>` : '') + (r.dream.length ? `<p class="night">${line(r.dream)}</p>` : '') + (r.top.length + r.dream.length ? '' : `<p class="flavour">${c.say}</p>`) : `<p>${line(r.top)}</p>`;
  return `<div class="card ${size} ${c.fam} t-${c.type} r-${c.r} ${moon ? 'moon' : ''}"><div class="fr">${c.folk ? end(false) : `<div class="end wake"><div class="win">${art(c, false, th)}</div></div>`}<div class="plate">${name}${big || !c.folk ? type : ''}${text}</div>${c.folk ? end(true) : ''}</div>${dial(c.h)}</div>`;
}
export const back = () => `<div class="card back"><div class="fr"><svg viewBox="0 0 50 70" aria-hidden="true"><path d="M25 5l14 30-14 30L11 35z" fill="#31439a"/><path d="M29 22a13 13 0 1 0 8 19 11.500 11.500 0 0 1-8-19z" fill="#ffd95a"/><g fill="#fff6cf"><circle cx="35" cy="24" r="1.300"/><circle cx="9" cy="10" r="1.500"/><circle cx="41" cy="60" r="1.500"/><circle cx="41" cy="10" r="1"/><circle cx="9" cy="60" r="1"/></g></svg></div></div>`;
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
