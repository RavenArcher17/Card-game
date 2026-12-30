// Small pieces shared by every screen.
import { FAMILIES, RARITY, TYPES, WORDS, rules } from './cards.js';
import { art } from './art.js';
export const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = s => String(s).replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
export const wait = ms => new Promise(r => setTimeout(r, matchMedia('(prefers-reduced-motion: reduce)').matches ? Math.min(ms, 500) : ms));
export const hrs = n => n + (n === 1 ? ' hour' : ' hours');
export const icon = {
  back: '<svg viewBox="0 0 24 24" class="i"><path d="M15 4l-8 8 8 8"/></svg>', menu: '<svg viewBox="0 0 24 24" class="i"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
  coin: '<svg viewBox="0 0 24 24" class="coin"><circle cx="12" cy="12" r="11" fill="#c98a1f"/><circle cx="12" cy="11.500" r="9.500" fill="#ffd95a"/><path d="M14.500 5.500a6.500 6.500 0 1 0 4 9 5.500 5.500 0 0 1-4-9z" fill="#c98a1f"/></svg>',
  guard: '<svg viewBox="0 0 24 26" class="grd" role="img" aria-label="Guard"><path d="M12 1.500l10 3.500v8q0 8-10 12Q2 21 2 13V5z" fill="#fff" stroke="#2a1d2b" stroke-width="2.500"/><path d="M12 5v15q6-3 6-8V7z" fill="#4f86a8"/></svg>',
  sun: '<svg viewBox="0 0 24 24" class="hf" role="img" aria-label="Day"><circle cx="12" cy="12" r="5.500" fill="#f2a516"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4M4 4l3 3M17 17l3 3M20 4l-3 3M7 17l-3 3" stroke="#f2a516" stroke-width="2.500" stroke-linecap="round"/></svg>',
  moon: '<svg viewBox="0 0 24 24" class="hf" role="img" aria-label="Night"><path d="M15 2a10.500 10.500 0 1 0 7 14A9 9 0 0 1 15 2z" fill="#5570c4"/></svg>',
  bell: '<svg viewBox="0 0 24 24" class="bl" aria-hidden="true"><path d="M12 2q7 0 7 9 0 4 3 7H2q3-3 3-7 0-9 7-9z" fill="#ff8a5c" stroke="#2a1d2b" stroke-width="1.500"/><circle cx="12" cy="20.500" r="2.500" fill="#2a1d2b"/></svg>',
  hour: '<svg viewBox="0 0 24 24" class="hr" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#2a1d2b"/><circle cx="12" cy="12" r="8.500" fill="#fff"/><path d="M12 6.500V12l3.500 2.500" fill="none" stroke="#2a1d2b" stroke-width="2.500" stroke-linecap="round" stroke-linejoin="round"/></svg>',
  cards: '<svg viewBox="0 0 24 24" class="hr" aria-hidden="true"><rect x="2.500" y="5" width="12" height="16" rx="2" fill="#aebfee" stroke="#2a1d2b" stroke-width="2" transform="rotate(-10 8 13)"/><rect x="9" y="4" width="12" height="16" rx="2" fill="#fff" stroke="#2a1d2b" stroke-width="2" transform="rotate(6 15 12)"/></svg>',
  ...Object.fromEntries(Object.entries({
    flutter: ['Flutter', '<path d="M11.500 11Q4 1 2 6.500 1.500 12 8 13 3 17 7.500 19.500 11 19 11.500 14zM12.500 11Q20 1 22 6.500 22.500 12 16 13 21 17 16.500 19.500 13 19 12.500 14z" fill="#fff"/>'], heavy: ['Heavy', '<path d="M8 8h8l4 12H4z" fill="#fff"/><circle cx="12" cy="6" r="2.800" fill="none" stroke="#fff" stroke-width="2"/>'],
    quick: ['Quick', '<path d="M14 2L5 13.500h6L9.500 22 19 10h-6.500z" fill="#fff"/>'], thief: ['Thief', '<path d="M2 9q10-4 20 0 0 7-5.500 7-3 0-4.500-3-1.500 3-4.500 3Q2 16 2 9z" fill="#fff"/><circle cx="7.500" cy="11.500" r="1.700" fill="#2a1d2b"/><circle cx="16.500" cy="11.500" r="1.700" fill="#2a1d2b"/>'],
    slippery: ['Slippery', '<path d="M12 2q8 10 8 14a8 8 0 0 1-16 0q0-4 8-14z" fill="#fff"/><path d="M8.500 16a3.500 3.500 0 0 0 3.500 3.500" fill="none" stroke="#2a1d2b" stroke-width="1.800" stroke-linecap="round"/>'],
    restless: ['Restless', '<path d="M19 12a7 7 0 1 1-2.500-5.300" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M13.500 8h6V2z" fill="#fff"/>'],
  }).map(([k, [t, p]]) => [k, `<svg viewBox="0 0 24 24" class="kw" role="img" aria-label="${t}">${p}</svg>`])),
  lantern: '<svg viewBox="0 0 20 26" class="lan"><path d="M7 4a3 3 0 0 1 6 0" fill="none" stroke="currentColor" stroke-width="1.800"/><rect x="5" y="4" width="10" height="3.500" rx="1" fill="currentColor"/><path d="M4 8.500h12l1.500 11h-15z" fill="#ffd95a"/><path d="M10 10.500q3.500 4 0 7-3.500-3 0-7z" fill="#f0762f"/><rect x="2" y="20" width="16" height="3.500" rx="1.500" fill="currentColor"/></svg>',
};
const say = ([a, b]) => (a ? `<b>${a}${b ? ':' : '.'}</b> ` : '') + b;
/** Rules text. Folk show a sun for the day side and a moon for the night side. */
export const ruleHTML = c => { const r = rules(c), t = r.top.map(say).join(' '), d = r.dream.map(say).join(' '); return c.type !== 'folk' ? t : (t ? `<span class="half">${icon.sun}<span>${t}</span></span>` : '') + (d ? `<span class="half">${icon.moon}<span>${d}</span></span>` : ''); };
export const plainRules = c => { const r = rules(c), j = a => a.map(([k, t]) => t ? (k ? k + ': ' : '') + t : k + '.').join(' '); return j(r.top) + (r.dream.length ? ' At night: ' + j(r.dream) : ''); };
export const typeName = c => c.now ? 'Surprise' : TYPES[c.type];
export const kind = c => `${FAMILIES[c.fam].name} ${typeName(c)}`;
export const label = c => `${c.name}, ${typeName(c)}, ${c.type === 'time' ? 'free' : hrs(c.h)}, ${c.folk ? `day Glow ${c.w}, night Glow ${c.d}. ` : ''}${plainRules(c)}`;
// ---------- card faces ----------
const sun = [...Array(12)].map((_, i) => { const p = (a, r) => `${(20 + r * Math.sin(a)).toFixed(1)} ${(20 - r * Math.cos(a)).toFixed(1)}`, a = i * Math.PI / 6; return `${i ? 'L' : 'M'}${p(a, 20)}L${p(a + Math.PI / 12, 15.800)}`; }).join('') + 'z';
const GLOW = { sun: `<path d="${sun}" fill="#2a1d2b"/><path d="${sun}" fill="#ffcf3a" transform="translate(2.200 2.200) scale(.89)"/><circle cx="20" cy="20" r="13" fill="#ffe27a"/>`, moon: '<circle cx="20" cy="20" r="18.500" fill="#2a1d2b"/><circle cx="20" cy="20" r="16.300" fill="#dfe7ff"/><path d="M27 5a16.300 16.300 0 0 1 0 30q5-7 5-15t-5-15z" fill="#aebfee"/><circle cx="10" cy="13" r="2.500" fill="#c3d0f5"/>' };
export const num = n => `<span${n === 6 || n === 9 ? ' class="ul"' : ''}>${n}</span>`; // 6 and 9 are underlined, because cards on a table get read from every side
 export const badge = (z, n, x = '') => `<b class="glow ${x}"><svg viewBox="0 0 40 40" aria-hidden="true">${GLOW[z ? 'moon' : 'sun']}</svg>${num(n)}</b>`;
/** The cost: a little clock with that many hours filled in. */
const dial = h => { const a = h / 6 * Math.PI, x = 20 + 14.500 * Math.sin(a), y = 20 - 14.500 * Math.cos(a); return `<b class="hours"><svg viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="19.500" fill="#2a1d2b"/><circle cx="20" cy="20" r="16.500" fill="#fff"/><path d="M20 20V5.500A14.500 14.500 0 ${h > 6 ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)}z" fill="var(--wedge)"/>${[...Array(12)].map((_, i) => `<path d="M20 4.200v2.600" stroke="#2a1d2b" stroke-width="1.300" transform="rotate(${i * 30} 20 20)"/>`).join('')}</svg>${num(h)}</b>`; };
export const EMBLEM = {
  lamp: '<path d="M12 1q8 9 6 15-2 6-6 6t-6-6Q4 10 12 1z"/><path d="M12 11q3.500 5 2 7.500-2 2.500-4 0Q8.500 16 12 11z" fill="#fff8"/>', sleep: '<path d="M16 2a10.500 10.500 0 1 0 6 14A9.500 9.500 0 0 1 16 2z"/>',
  clock: '<path d="M10 1h4l.7 3 2.600 1.100 2.700-1.600 2.500 2.500-1.600 2.700L22 10.300v3.400l-3 .8-1.100 2.600 1.600 2.700-2.500 2.500-2.700-1.600L14 23h-4l-.7-3-2.600-1.100L4 20.500 1.500 18l1.600-2.700L2 13.700v-3.400l3-.8 1.100-2.600L4.500 4.200 7 1.700l2.300 2.400z"/><circle cx="12" cy="12" r="3.800" fill="#fff"/>',
  moth: '<path d="M11 9Q5-1 1 4q-1 6 4 9-4 3-1 8 5 2 7-5zM13 9q6-10 10-5 1 6-4 9 4 3 1 8-5 2-7-5z"/><rect x="10.700" y="6" width="2.600" height="15" rx="1.300"/>', any: '<path d="M12 1l3 8 8 .5-6.200 5.200 2 8.300L12 18.500 5.200 23l2-8.300L1 9.500 9 9z"/>',
};
const emblem = f => `<svg viewBox="0 0 24 24" class="emb" aria-hidden="true">${EMBLEM[f]}</svg>`;
const fits = c => c.folk ? c.say.length < 42 && plainRules(c).length < 45 : plainRules(c).length < 120; // room for a line of flavour in the box
/** A card face: name and cost, art over the whole card, then the type line and the ability box. Folk have a row for each side.
    size: 'big' shows all the rules text, 'tb' is a card lying on the table: only the side that's up, in letters as large as fit, 'sm' only the numbers and marks.
    night: show the night picture. g, up: its Glow right now. moon: a shiny copy, with foil over it (the name is from older saves). The border shows rarity. */
export function card(c, { size = 'sm', moon = false, night = false, g, up = '' } = {}) {
  const big = size === 'big', tb = size === 'tb', r = rules(c), line = a => a.map(say).join(' '), long = /\w{11}/.test(c.name) || c.name.length > 17 ? 'long xl' : c.name.length > 15 || /\w{9}/.test(c.name) ? 'long' : '', marks = o => ['guard', 'flutter', 'heavy', 'quick', 'thief', 'restless', 'slippery'].filter(k => o[k]).map(k => icon[k]).join('');
  const row = z => `<div class="row ${z ? 'nt' : 'dy'} ${c.folk && z === night ? 'up' : ''}">${badge(z, z ? c.d : c.w)}<p>${marks(z ? c.z : c.a)}${line(z ? r.dream : r.top) || '<i>No ability</i>'}</p></div>`;
  const say2 = big && fits(c) ? `<p class="flavour">${c.say}</p>` : '';
  const box = !c.folk ? big ? `<p>${line(r.top)}</p>${say2}` : '' : big ? row(false) + row(true) + say2 : `${badge(false, c.w)}<span class="marks">${[...new Set([...marks(c.a).matchAll(/<svg.*?<\/svg>/g), ...marks(c.z).matchAll(/<svg.*?<\/svg>/g)].map(x => x[0]))].slice(0, 2).join('')}</span>${badge(true, c.d)}`;
  const z = night && c.folk, here = line(z ? r.dream : r.top), n = here.replace(/<.*?>/g, '').length, fit = n > 78 ? 'x4 x5' : n > 72 ? 'x4' : n > 50 ? 'x3' : n > 30 ? 'x2' : '';
  const shown = tb ? `<div class="box ${z ? 'nt' : ''}"><p class="${here ? fit : 'fl'}">${here || c.say}</p></div>` : box ? `<div class="box">${box}</div>` : '', marksTb = tb && c.folk ? `<div class="now-g">${badge(z, g ?? (z ? c.d : c.w), up)}${(z ? c.z : c.a).guard ? icon.guard : ''}<span class="else">${badge(!z, z ? c.w : c.d)}</span></div>` : '';
  return `<div class="card ${size} ${c.fam} t-${c.type} ${c.now ? 'now' : ''} r-${c.r} ${moon ? 'moon' : ''}"><div class="fr"><div class="pict">${art(c, night, 'town', big || tb ? c.folk || tb ? 'folk' : 'big' : true)}${moon ? '<i class="foil"></i>' : ''}</div><div class="name"><strong class="${long}">${c.name}</strong></div>${marksTb}<div class="type">${emblem(c.fam)}<span>${big ? kind(c) : typeName(c)}</span>${big ? `<i class="gem" title="${c.token ? '' : RARITY[c.r].name}"></i>` : ''}</div>${shown}${moon ? '<i class="sheen"></i>' : ''}</div>${c.type === 'time' || c.token ? '' : dial(c.h)}</div>`;
}
export const back = () => `<div class="card back"><div class="fr"><svg viewBox="0 0 50 70" aria-hidden="true"><path d="M25 5l14 30-14 30L11 35z" fill="#31439a"/><path d="M29 22a13 13 0 1 0 8 19 11.500 11.500 0 0 1-8-19z" fill="#ffd95a"/><g fill="#fff6cf"><circle cx="35" cy="24" r="1.300"/><circle cx="9" cy="10" r="1.500"/><circle cx="41" cy="60" r="1.500"/><circle cx="41" cy="10" r="1"/><circle cx="9" cy="60" r="1"/></g></svg></div></div>`;
/** Bottom sheet or centred dialog. Resolves with the data-v of the button pressed (or null when dismissed). */
export function sheet(html, { cls = '', dismiss = true } = {}) {
  $('#toast')?.classList.remove('on');
  return new Promise(done => {
    const from = document.activeElement, d = document.createElement('div'); d.className = 'veil ' + cls; d.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" tabindex="-1">${html}</div>`;
    const close = v => { removeEventListener('keydown', key); d.remove(); if (from?.isConnected) from.focus({ preventScroll: true }); done(v); };
    const key = e => { if (e.key === 'Escape' && dismiss) close(null); if (e.key === 'Tab') { const f = $$('button:not([disabled]),input,textarea', d); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } };
    d.addEventListener('click', e => { const b = e.target.closest('[data-v]'); if (b) close(b.dataset.v); else if (e.target === d && dismiss) close(null); });
    addEventListener('keydown', key); document.body.append(d); $('.sheet', d).focus({ preventScroll: true });
  });
}
let tm; export function toast(t) { let o = $('#toast'); o.textContent = t; o.classList.add('on'); clearTimeout(tm); tm = setTimeout(() => o.classList.remove('on'), 2400); }
/** What the special words on a card mean, in full. */
const words = c => { const r = rules(c), w = new Set([...r.top, ...r.dream].map(x => x[0]).filter(k => WORDS[k])), t = JSON.stringify([c.a, c.z]); if (c.a?.swift) w.add('Quick'); const o = [...w].map(k => [k, WORDS[k]]); if (/moth/i.test(t) && !c.token) o.push(['Little Moth', 'A tiny Folk with 1 Glow and Flutter. It doesn’t take up a space.']);
  if (c.token) o.push(['No limit', 'It doesn’t take up a space, so you can have as many as you like.']); if (/sweep|hushSmall/.test(t)) o.push(['Glow or less', 'Counts everyone’s Glow as it is right then, with anything boosting it.']); if (/"(swell|grow|growAll)"/.test(t)) o.push(['For good', 'It lasts until that Folk leaves the table. With paper cards, put a bead on it for each Glow.']); if (/"ramp"/.test(t)) o.push(['Face down as an hour', 'It’s an hour from your next turn on, whatever it is. You can look at it.']); if (/strongest|tireTop/.test(t)) o.push(['Strongest', 'Most Glow. If it’s a tie, the one that arrived last.']); if (/"fed"/.test(t)) o.push(['Losing a Little Moth', 'A tired one, if you have one. It doesn’t count as beaten.']); if (/beatTired/.test(t)) o.push(['Tired', 'It has raided or been made tired, and isn’t ready again yet.']); if (/"(lead|proud)"/.test(t)) o.push(['Most lanterns', 'It still works if somebody has the same number as you.']); if (/weakest/.test(t)) o.push(['Weakest', 'Least Glow. If it’s a tie, the one that arrived last.']); if (/rewind/.test(t)) o.push(['Back to hand', 'Anyone with more than seven cards discards down to seven when their own turn ends.']); if (/roomy/.test(t)) o.push(['Cards in hand', 'You can usually keep seven when your turn ends. This raises that for as long as it’s in play.']); if (/tidy/.test(t)) o.push(['Newest Keepsake', 'The last one they played that’s still in their home.']); if (/onRing|echo/.test(t)) o.push(['Alarm', 'Goes off once, at the next Nightfall or Daybreak.']); if (/slip/.test(t)) o.push(['−3 Glow', 'Glow never goes below 0.']); if (/"more"/.test(t)) o.push(['Raiding again', 'Play it after your first raid. Folk that arrived this turn still have to wait.']); if (/"twice"/.test(t)) o.push(['Raiding twice', 'Raiders still get tired, so split your team in two.']); if (c.r === 't') o.push(['Tall Tale', 'Only one copy in a deck.']);
  return o.map(([k, t]) => `<p class="word">${icon[k.toLowerCase()] || ''}<span><b>${k}.</b> ${t}</span></p>`).join(''); };
/** Full view of one card, with an optional extra line of buttons. */
export function showCard(c, o = {}) {
  let night = !!o.night; const face = () => card(c, { size: 'big', moon: o.moon, night });
  const p = sheet(`${c.folk ? `<button class="turner" aria-label="See its ${night ? 'day' : 'night'} side">${face()}</button><p class="meta">Tap the card to see it by ${night ? 'day' : 'night'}</p>` : face()}${fits(c) ? '' : `<p class="say">${c.say}</p>`}${words(c)}<p class="meta">${c.token ? 'Not a card' : RARITY[c.r].name}${o.moon ? ', shiny' : ''}${o.note ? '. ' + o.note : ''}</p>${o.more || ''}<button class="ghost" data-v="close">Close</button>`, { cls: 'mid cardview' }), t = $('.turner');
  const hold = $('.cardview .sheet'), face1 = () => $('.card.big', hold); let from = null, far = false; // drag a finger over the card to tip it and catch the light
  const tip = e => { const k = face1(), r = k.getBoundingClientRect(), x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)); if (from && Math.hypot(e.clientX - from[0], e.clientY - from[1]) > 8) far = true; k.classList.add('tip'); k.style.cssText = `--fx:${(x * 100).toFixed(1)}%;--fy:${(y * 100).toFixed(1)}%;--rx:${((.5 - y) * 22).toFixed(1)}deg;--ry:${((x - .5) * 26).toFixed(1)}deg`; }, rest = () => { from = null; const k = face1(); if (k) { k.classList.remove('tip'); k.style.cssText = ''; } };
  hold.onpointerdown = e => { far = false; if (e.target.closest('.card.big')) from = [e.clientX, e.clientY]; }; hold.onpointermove = e => { if (from || e.pointerType === 'mouse' && e.target.closest('.card.big')) tip(e); else if (e.pointerType === 'mouse') rest(); }; hold.onpointerup = hold.onpointercancel = hold.onpointerleave = rest;
  if (t) t.onclick = () => { if (far) return far = false; night = !night; t.innerHTML = face(); t.setAttribute('aria-label', `See its ${night ? 'day' : 'night'} side`); t.nextElementSibling.textContent = `Tap the card to see it by ${night ? 'day' : 'night'}`; };
  return p;
}
