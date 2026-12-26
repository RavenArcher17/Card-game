// The match screen, for 2 to 4 players. It never decides rules: it asks engine.js what is allowed and shows what happened.
import * as E from './engine.js';
import { LEVELS } from './ai.js';
import { CARD } from './cards.js';
import { $, $$, card, sheet, toast, wait, hrs, icon, ruleHTML, showCard, badge, esc, label } from './ui.js';
import { art } from './art.js';
import { S, save, saveGame, reward, LOSS_COINS } from './store.js';
import * as L from './lesson.js';

let G = null, alive = 0;
const root = () => $('#app'), COLORS = ['#ffd042', '#ff8fa8', '#66d6c6', '#bda4ff'];
const me = () => G.s.p[G.me], mine = () => G.s.cur === G.me && !G.busy && !G.s.over, myTurn = () => mine() && !G.s.raid, blocking = () => mine() && !!G.s.raid;
const store = () => G.lesson || saveGame({ v: 3, s: { ...G.s, ev: null }, mode: G.mode, level: G.level, names: G.names, me: G.me, log: G.log.slice(-60), since: G.since, kind: G.kind });
const N = i => i === G.me ? 'you' : esc(G.names[i]), Cap = s => s[0].toUpperCase() + s.slice(1), V = (i, v) => `${N(i)} ${i === G.me ? v : v + 's'}`, own = i => i === G.me ? 'your' : `${esc(G.names[i])}’s`;
const oclock = t => t % 12 || 12, find = id => { for (let i = 0; i < G.s.p.length; i++) { const f = G.s.p[i].team.find(f => f.id === id); if (f) return { i, f }; } return null; };

/** decks: [{ dreamer, cards }] of cards; names: one each. mode: 'ai' (you are seat 0) or 'pass'. */
export function start({ decks, mode, level, names, kind }, exit) {
  const s = E.newGame(decks, Math.random, { first: (Math.random() * decks.length) | 0 });
  open({ s, mode, level, names, kind, me: mode === 'pass' ? s.cur : 0, log: [], since: names.map(() => []), exit });
}
export function lesson(exit) {
  const s = E.newGame(L.DECKS.map(d => ({ dreamer: CARD[d.dreamer], cards: d.cards })), Math.random);
  s.p.forEach((q, i) => { q.hand = L.HANDS[i].slice(); q.deck = L.DECKS[i].cards.slice(); q.dn = q.deck.length; q.t = L.START; });
  open({ s, mode: 'ai', level: 'easy', names: ['You', 'Dozy'], me: 0, log: [], since: [[], []], exit, lesson: { i: 0, script: L.RIVAL.slice() } });
}
export function resume(d, exit) { open({ ...d, exit }); }
export const valid = d => { try { return d?.v === 3 && d.s.p.length === d.names.length && !d.s.over && d.s.p.every(q => q.dr && Array.isArray(q.team)) && Array.isArray(d.log) && Array.isArray(d.since); } catch { return false; } };
function open(g) { G = { sel: null, tgt: null, def: null, busy: false, news: null, hit: [], ...g }; const run = ++alive; if (G.mode === 'ai') G.think = LEVELS[G.level].make(Math.random); layout(); loop(run, true); }
export const leave = () => { alive++; G = null; root().innerHTML = ''; };

// ---------- drawing ----------
function layout() {
  root().innerHTML = `<div class="game n${G.s.p.length}"><header><button class="sq" id="g-menu" aria-label="Game menu">${icon.menu}</button><p id="g-day"></p></header><div id="table"></div><div class="tray"><div class="info" aria-live="polite"></div><div class="hand"></div><footer><button id="g-power"></button><button id="g-rest"></button></footer></div></div>`;
  $('#g-menu').onclick = menu; $('.game').addEventListener('click', tap);
}
const brink = j => G.s.p[j].L >= G.s.c.goal;
const status = j => { if (brink(j)) return ['brk', 'About to win']; if (G.s.p[j].shut) return ['shut', 'Shut']; const n = E.blockers(G.s, j).length; return n ? ['grd', `${n} can block`] : ['open', 'No blockers']; };
const inRaid = id => G.sel?.k === 'raid' && G.sel.ids.includes(id);
function tile(i, f, aims) {
  const g = E.glow(G.s, i, f), base = f.z ? f.c.d : f.c.w, ids = G.seen || {}, was = ids[f.id];
  const cls = [f.c.fam, f.z && 'z', !f.r && 'tired', was === undefined && 'new', was !== undefined && was !== f.z && 'flipd', G.hit.includes(f.id) && 'hit', (G.sel?.id === f.id || inRaid(f.id)) && 'sel', aims.ids.has(f.id) && 'aim', G.tgt?.id === f.id && 'tgt'].filter(Boolean).join(' ');
  return `<button class="folk ${cls}" data-id="${f.id}" aria-label="${esc(f.c.name)}, ${f.z ? 'dreaming' : 'awake'}, Glow ${g}${E.isGuard(f) ? ', Guard' : ''}${f.r ? '' : ', tired'}">${art(f.c, f.z, f.c.moon ? 'moonlit' : 'town')}${badge(f.z, g, g > base ? 'up' : '')}${E.isGuard(f) ? icon.guard : ''}${f.z ? '<i class="zz">z</i>' : ''}${f.r ? '' : '<em>Tired</em>'}<u>${f.c.name}</u></button>`;
}
function home(i, aims) {
  const q = G.s.p[i], mine = i === G.me, [k, txt] = status(i);
  return `<section class="house ${mine ? 'mine' : ''} ${G.s.cur === i && !G.s.over ? 'turn' : ''} ${brink(i) ? 'brink' : ''}" style="--c:${COLORS[i]}"><button class="who ${aims.homes.has(i) ? 'aim' : ''} ${G.tgt && !G.tgt.id && G.tgt.i === i ? 'tgt' : ''} ${G.hit.includes('h' + i) ? 'hit' : ''}" data-home="${i}" aria-label="${mine ? 'You' : esc(G.names[i])}: ${q.L} lanterns, ${txt}, ${q.hand.length} cards"><b class="nm">${mine && G.mode === 'ai' ? 'You' : esc(G.names[i])}</b><span class="lt">${icon.lantern}<b>${q.L}</b></span><span class="st ${k}">${txt}</span></button>
    <div class="team ${q.team.length < 4 ? 'few' : ''}">${q.team.map(f => tile(i, f, aims)).join('') || `<p>${mine ? 'Your Folk will live here.' : 'Nobody home yet.'}</p>`}</div>${q.keep.length ? `<div class="keeps">${q.keep.map((c, k) => `<button data-keep="${i}-${k}" aria-label="${esc(label(c))}">${art(c, false)}</button>`).join('')}</div>` : ''}</section>`;
}
function track() { // the clock, laid out flat: whoever is furthest left goes next
  const s = G.s, lo = E.now(s), W = 14, col = t => Math.min(t - lo, W - 1), x = t => (col(t) + .8) / (W + .3) * 100, at = {}, many = {}; let o = ''; s.p.forEach(q => many[col(q.t)] = (many[col(q.t)] || 0) + 1);
  for (let t = lo; t < lo + W; t++) o += `<i class="${t && t % 12 === 0 ? 'mid12' : ''}" style="left:${x(t)}%">${oclock(t)}</i>`;
  s.p.map((q, i) => ({ i, t: q.t, w: q.wait })).sort((a, b) => a.t - b.t || a.w - b.w).forEach(({ i, t }) => { const k = at[col(t)] = (at[col(t)] ?? -1) + 1, m = many[col(t)] > 1; o += `<b class="pin ${m ? 'few' : ''} ${i === s.cur && !s.over ? 'nx' : ''}" style="left:${x(t)}%;--c:${COLORS[i]};--x:${k % 2};--y:${k >> 1}">${i === G.me && G.mode === 'ai' ? m ? 'Y' : 'You' : esc(G.names[i].replace(/^Player /, '')[0])}</b>`; });
  const c = cost(); if (c && myTurn()) o += `<b class="pin gh" style="left:${x(me().t + c)}%;--c:${COLORS[G.me]}"></b>`;
  for (const a of s.al) o += `<span class="alm" style="left:${x(Math.max(a.at, lo))}%">${icon.bell}</span>`;
  return `<button class="track" data-track="1" aria-label="The clock. ${s.p.map((q, i) => `${i === G.me ? 'You are' : esc(G.names[i]) + ' is'} at ${oclock(q.t)}`).join(', ')}."><span class="rail"></span>${o}</button>`;
}
const cost = () => { const x = G.sel; if (!x) return 0; if (x.k === 'card') return me().hand[x.i]?.h; if (x.k === 'power') return me().dr.h; return x.k === 'raid' && G.tgt ? E.raidCost(G.s, G.tgt.i, raiders()) : 0; };
const raiders = () => G.sel.ids.map(id => me().team.find(f => f.id === id)), opens = () => G.s.p.map((_, j) => j).filter(j => E.open(G.s, j));
/** What can be tapped as a target right now. */
function aims() {
  const o = { ids: new Set(), homes: new Set() }, x = G.sel; if (!x || !myTurn()) return o;
  if (x.k === 'folk') return o; if (x.k === 'raid') opens().forEach(j => o.homes.add(j));
  else { const t = E.targets(G.s, x.k === 'card' ? me().hand[x.i] : me().dr); t?.list.forEach(y => y.id ? o.ids.add(y.id) : o.homes.add(y.i)); }
  return o;
}
const ASK = { lull: 'Tap who falls asleep.', wake: 'Tap who wakes up.', doze: 'Tap one of your Folk to put to sleep.', ready: 'Tap a tired Folk.', push: 'Tap the rival who loses time.', steal: 'Tap the rival to steal from.' };
/** The text and buttons under the board: { say, go: [text, action], alt }. */
function choice() {
  const s = G.s, x = G.sel, q = me(), T = G.tgt; if (!x) return null;
  if (x.k === 'folk') {
    const f = q.team.find(f => f.id === x.id), nm = f.c.name;
    return { say: f.z ? `<b>${nm} is asleep.</b> ${f.r ? 'It can block, but it can’t raid until it wakes.' : 'It’s tired, too. Rest to get it ready to block.'}` : `<b>${nm} is tired.</b> It can’t raid${E.isGuard(f) ? ', but Guards can always block' : ' or block'}. Rest to get everyone ready.`, go: f.z ? [`Wake up · ${E.wakeCost(s)}h`, { k: 'wake', id: f.id }] : null, look: f.c };
  }
  if (x.k === 'raid') {
    const F = raiders(), one = F.length === 1 && F[0], o = opens(), all = o.length > 0 && q.team.filter(E.canRaid).length > F.length, who = one ? one.c.name : `${F.length} Folk`, more = { all, wake: one?.z ? one.id : 0, look: one ? one.c : null };
    if (T) { const n = E.blockers(s, T.i).length, k = E.haul(s, T.i, F);
      return { say: `<b>${who} ${one ? 'raids' : 'raid'} ${esc(G.names[T.i])}.</b> ${n ? `${n} of theirs can block. Each raider that isn’t blocked steals a lantern, up to ${s.c.most}.` : `Nobody can block! You’ll steal ${k === 1 ? 'a lantern' : k + ' lanterns'}.`}`, go: [`Raid · ${E.raidCost(s, T.i, F)}h`, { k: 'raid', ids: x.ids.slice(), j: T.i }], ...more }; }
    return { say: q.day < s.c.truce ? `<b>${who} ${one ? 'is' : 'are'} ready.</b> Raids start after your first Midnight.` : o.length ? `<b>${who} ready to raid.</b> Tap more Folk to send them too, then tap a rival’s name.` : '<b>Everyone’s shutters are closed.</b> A home opens again when its owner takes a turn.', ...more };
  }
  const pw = x.k === 'power', c = pw ? q.dr : q.hand[x.i], t = E.targets(s, c), verb = pw ? 'Use' : 'Play', text = ruleHTML(c) || `<i class="say">${c.say}</i>`;
  if (pw && !E.powerOk(s)) return { say: `${text} ${!q.pw ? '<b>Used. It’s back after Midnight.</b>' : '<b>You can’t use this yet.</b>'}`, look: c };
  if (!pw && !E.canPlay(s, c)) return { say: c.folk ? 'Your home is full. You can have six Folk.' : 'You already have three Keepsakes.', look: c };
  const need = t?.list.length && !T;
  return { say: `${text}${need ? ` <b>${ASK[t.k]}</b>` : t && !t.list.length ? ` <b>Nobody to choose right now.</b>` : ''}`, go: need ? null : [`${verb} · ${c.h}h`, pw ? { k: 'power', tg: t ? T || null : undefined } : { k: 'play', i: x.i, tg: t ? T && (T.id ? { i: T.i, id: T.id } : { i: T.i }) : undefined }], look: c };
}
function hint() {
  const s = G.s, q = me(); if (s.over) return ''; if (G.note && G.busy) return G.note; if (s.cur !== G.me || G.busy) return s.cur === G.me || G.mode === 'pass' ? '' : `${Cap(N(s.cur))} ${s.cur === G.me ? 'are' : 'is'} thinking…`;
  const nt = G.note ? `<span class="note">${G.note}</span>` : '', ready = q.team.filter(E.canRaid), big = s.p.findIndex((_, j) => j !== G.me && brink(j));
  if (big >= 0) return `${nt}<b>Stop ${esc(G.names[big])}!</b> They win when their next turn starts, unless they drop below ${s.c.goal} lanterns.`;
  if (q.day < s.c.truce) return `${nt}<b>Your turn.</b> Build your team. Raids start after your first Midnight.`;
  if (ready.length && opens().length) return nt + '<b>Your turn.</b> Tap a card to play it, or tap your ready Folk to raid.';
  if (q.team.length && !ready.length) return nt + '<b>Your turn.</b> Your Folk are tired. Rest to get them all ready, or play a card.';
  return `${nt}<b>Your turn.</b> ${q.hand.length ? 'Tap a card to see what it does.' : 'Rest to draw a card.'}`;
}
function render() {
  if (!G) return; const s = G.s, a = aims(), q = me(), n = s.p.length, day = Math.min(s.c.days, Math.floor(E.now(s) / 12) + 1), hide = G.hide;
  $('.game').classList.toggle('my', myTurn());
  $('#g-day').innerHTML = `<b>Night ${day} of ${s.c.days}</b><span>First to ${s.c.goal} ${icon.lantern}</span>`;
  $('#table').innerHTML = [...Array(n - 1)].map((_, k) => home((G.me + 1 + k) % n, a)).join('') + track() + home(G.me, a);
  G.seen = {}; s.p.forEach(p => p.team.forEach(f => G.seen[f.id] = f.z));
  const ch = myTurn() ? choice() : null;
  $('.info').innerHTML = ch ? `<p>${ch.say}</p><div class="acts">${ch.go ? `<button class="go" id="g-go">${ch.go[0]}</button>` : ''}${ch.all ? '<button id="g-all">Send everyone</button>' : ''}${ch.wake ? `<button id="g-wake">Wake · ${E.wakeCost(s)}h</button>` : ch.look && !(ch.go && ch.all) ? '<button id="g-look">See card</button>' : ''}</div>` : `<p class="tip">${hint()}</p>`;
  if (ch?.all) $('#g-all').onclick = e => { e.stopPropagation(); if (G.lesson) return; G.sel = { k: 'raid', ids: q.team.filter(E.canRaid).map(f => f.id) }; aimAuto(); render(); }; if (ch?.wake) $('#g-wake').onclick = e => { e.stopPropagation(); if (!G.lesson) act({ k: 'wake', id: ch.wake }); };
  if (ch?.go) $('#g-go').onclick = e => { e.stopPropagation(); if (lessonTap(e)) act(ch.go[1]); }; if ($('#g-look')) $('#g-look').onclick = e => { e.stopPropagation(); if (!G.lesson) showCard(ch.look, { moon: ch.look.moon }); };
  $('.hand').style.setProperty('--n', Math.max(q.hand.length, 1));
  $('.hand').innerHTML = q.hand.map((c, i) => hide ? '<div class="hc"></div>' : `<button class="hc ${G.sel?.k === 'card' && G.sel.i === i ? 'sel' : ''}" data-i="${i}" data-cid="${c.id}" aria-label="${esc(label(c))}">${card(c, { moon: c.moon })}</button>`).join('') || '<p>No cards. Rest to draw one.</p>';
  const pw = $('#g-power'); pw.innerHTML = `<span class="pic">${art(q.dr, false)}</span><span>${esc(q.dr.name)}<small>${q.pw ? `Dreamer, once a day` : 'Back after Midnight'}</small></span>`; pw.classList.toggle('used', !q.pw); pw.classList.toggle('sel', G.sel?.k === 'power');
  $('#g-rest').innerHTML = `Rest · ${s.c.rest}h<small>All ready, draw 1</small>`;
  for (const b of [pw, $('#g-rest')]) b.disabled = !myTurn();
  defence(); news(); if (G.lesson && !G.busy) coach();
}

// ---------- raids: who meets whom ----------
const mini = (x, out) => `${art(x.c, x.z, 'town')}${badge(x.z, x.g)}${(x.z ? x.c.z : x.c.a).guard ? icon.guard : ''}${out ? `<em>${out}</em>` : ''}`;
const fate = x => x.z ? x.c.z.walk ? 'Wakes up' : 'Gone' : 'Asleep';
/** One column for each raider: the raider, what happens, and whoever blocks it. */
const lanes = (L, on) => `<div class="lanes" style="--k:${Math.max(L.length, 3)}">${L.map(({ a, b }) => { const T = on === undefined ? 'span' : 'button', n = (a.z ? a.c.z : a.c.a).burglar ? 2 : 1;
  return `<div class="lane ${on === a.id ? 'on' : ''}"><${T} class="folk ${a.c.fam} ${a.z ? 'z' : ''}" data-lane="${a.id}" aria-label="${esc(a.c.name)}, Glow ${a.g}">${mini(a, b && b.g >= a.g ? fate(a) : '')}</${T}><b class="vs">${b ? a.g > b.g ? `${a.g} beats ${b.g}` : a.g < b.g ? `${b.g} beats ${a.g}` : 'Tie' : `Steals ${n}${icon.lantern}`}</b>${b ? `<${T} class="folk ${b.c.fam} ${b.z ? 'z' : ''}" data-un="${a.id}" aria-label="${esc(b.c.name)}, Glow ${b.g}">${mini(b, a.g >= b.g ? fate(b) : '')}</${T}>` : `<${T} class="gapp" data-lane="${a.id}">${on === a.id ? 'Tap a blocker' : 'No blocker'}</${T}>`}</div>`; }).join('')}</div>`;
const side = (i, f) => ({ c: f.c, z: f.z, g: E.glow(G.s, i, f), id: f.id }), of = (i, id) => G.s.p[i].team.find(f => f.id === id);
function defence() { // you're being raided: choose who blocks
  const was = $('.defend'); was?.remove(); if (!blocking()) { if (!G.s.raid) G.def = null; return; }
  const s = G.s, { i, j, ids } = s.raid, can = E.blockers(s), D = G.def ||= { b: E.autoBlock(s, -20) }; if (D.on === undefined) D.on = ids.find(x => !D.b[x]) ?? ids[0];
  const L = ids.map(id => ({ a: side(i, of(i, id)), b: D.b[id] ? side(j, of(j, D.b[id])) : null })), bad = E.blockIssue(s, D.b), lose = E.haul(s, j, ids.filter(x => !D.b[x]).map(x => of(i, x))), d = document.createElement('div'); d.className = 'defend' + (was ? '' : ' fresh'); d.style.setProperty('--c', COLORS[i]);
  d.innerHTML = `<div class="dt"><h3>${esc(G.names[i])} raids you!</h3><p>${ids.length > 1 ? 'Tap a raider, then tap who blocks it.' : 'Tap one of your Folk to block, or let it through.'}</p></div>${lanes(L, D.on)}<p class="tally ${bad ? 'bad' : ''}">${bad || (lose ? `You’ll lose ${lose === 1 ? 'a lantern' : lose + ' lanterns'}${lose === s.c.most && ids.length > lose ? ', the most a raid can take' : ''}.` : 'Every raider is blocked.')}</p>
    <h4>Your Folk who can block</h4><div class="team" style="--m:${Math.max(4, can.length)}">${can.map(f => { const n = Object.values(D.b).filter(x => x === f.id).length; return `<button class="folk ${f.c.fam} ${f.z ? 'z' : ''} ${n ? 'used' : ''}" data-bl="${f.id}" aria-label="${esc(f.c.name)}, Glow ${E.glow(s, j, f)}${n ? ', blocking' : ''}">${mini(side(j, f), n ? 'Blocking' : '')}</button>`; }).join('')}</div>
    <div class="two"><button id="b-auto">Choose for me</button><button class="go" id="b-done" ${bad ? 'disabled' : ''}>${Object.keys(D.b).length ? 'Block' : 'Let them through'}</button></div>`;
  $('.game').append(d);
}
function blockTap(e) {
  if (!lessonTap(e)) return; const D = G.def, s = G.s, q = k => e.target.closest(`[data-${k}]`)?.dataset[k], un = q('un'), lane = q('lane'), bl = +q('bl');
  if (e.target.closest('#b-done')) return E.blockIssue(s, D.b) || act({ k: 'block', b: D.b });
  if (e.target.closest('#b-auto')) D.b = E.autoBlock(s);
  else if (un) { delete D.b[un]; D.on = +un; } else if (lane) D.on = +lane;
  else if (bl) { if (D.b[D.on] === bl) delete D.b[D.on]; else { const had = Object.keys(D.b).filter(k => D.b[k] === bl); if (had.length >= E.holds(of(G.me, bl))) delete D.b[had[0]]; D.b[D.on] = bl; const nx = s.raid.ids.find(x => !D.b[x]); if (nx) D.on = nx; } }
  else return; render();
}
const aimAuto = () => { const o = opens(); if (G.tgt && !o.includes(G.tgt.i)) G.tgt = null; if (!G.tgt && o.length === 1) G.tgt = { i: o[0] }; };

// ---------- input ----------
function tap(e) {
  if (!G || e.target.closest('#g-menu,.news,.coach,.veil')) return; if (blocking()) return blockTap(e); if (!myTurn()) { const k = e.target.closest('.folk'); if (k && !G.lesson && !G.busy) look(+k.dataset.id); return; }
  if (!lessonTap(e)) return;
  const h = e.target.closest('.hc'), f = e.target.closest('.folk'), w = e.target.closest('.who'), kp = e.target.closest('[data-keep]'), a = aims();
  if (e.target.closest('.track')) return clock();
  if (e.target.closest('#g-rest')) return act({ k: 'rest' });
  if (e.target.closest('#g-power')) { G.sel = G.sel?.k === 'power' ? null : { k: 'power' }; G.tgt = null; return render(); }
  if (kp) { const [i, k] = kp.dataset.keep.split('-'); return showCard(G.s.p[i].keep[k]); }
  if (h) { const i = +h.dataset.i; G.sel = G.sel?.k === 'card' && G.sel.i === i ? null : { k: 'card', i }; G.tgt = null; return render(); }
  if (f) { const id = +f.dataset.id, o = find(id);
    if (a.ids.has(id)) { G.tgt = G.tgt?.id === id ? null : { i: o.i, id }; return render(); }
    if (o.i === G.me && E.canRaid(o.f)) { const was = G.sel?.k === 'raid' ? G.sel.ids : [], ids = was.includes(id) ? was.filter(x => x !== id) : [...was, id]; if (G.sel?.k !== 'raid') G.tgt = null; G.sel = ids.length ? { k: 'raid', ids } : null; if (G.sel) aimAuto(); else G.tgt = null; return render(); }
    if (o.i === G.me) { G.sel = G.sel?.id === id ? null : { k: 'folk', id }; G.tgt = null; return render(); }
    if (G.sel?.k === 'card' && a.ids.size) return toast('That one is too strong for this card.'); return look(id); }
  if (w) { const i = +w.dataset.home; if (a.homes.has(i)) { G.tgt = G.tgt && !G.tgt.id && G.tgt.i === i ? null : { i }; return render(); }
    if (G.sel?.k === 'raid' && i !== G.me) return toast(me().day < G.s.c.truce ? 'Nobody can raid before their first Midnight.' : G.s.p[i].shut ? 'They were just raided. Their shutters stay closed until their next turn.' : 'They have no lanterns left.'); return who(i); }
  if (G.sel && !e.target.closest('.info')) { G.sel = G.tgt = null; render(); }
}
const look = id => { const { i, f } = find(id), g = E.glow(G.s, i, f); return showCard(f.c, { moon: f.c.moon, note: `${Cap(own(i))} ${f.z ? 'dreaming' : 'waking'} Folk, Glow ${g}` }); };
const who = i => { const q = G.s.p[i]; return showCard(q.dr, { note: `${Cap(own(i))} Dreamer. ${q.L} lanterns, ${q.hand.length} cards in hand` }); };
const clock = () => sheet(`<h2>The clock</h2><p>Everything you do costs hours. Whoever is <b>furthest left</b> goes next. If you’re level, it’s whoever has waited longest.</p><ul class="log">${G.s.p.map((q, i) => ({ i, q })).sort((a, b) => a.q.t - b.q.t || a.q.wait - b.q.wait).map(({ i, q }) => `<li><b style="color:${COLORS[i]}">${Cap(N(i))}</b>: ${oclock(q.t)} o’clock, night ${Math.min(G.s.c.days, Math.floor(q.t / 12) + 1)}</li>`).join('')}</ul><p>When your marker passes <b>12</b> it’s your Midnight: draw 3 cards, and all your Folk are ready again. Nobody can raid before their first Midnight.</p>${G.s.al.length ? `<h3>Alarms</h3><ul class="log">${G.s.al.map(a => `<li><b>${a.c.name}</b> goes off at ${oclock(a.at)}. ${ruleHTML(a.c).replace(/^.*?<\/b> /, '')} (${own(a.i)})</li>`).join('')}</ul><p>An alarm goes off once everyone has reached its hour.</p>` : ''}<button class="go" data-v="x">OK</button>`, { cls: 'mid' });

// ---------- playing ----------
async function act(a) {
  const run = alive, q = now(); G.sel = G.tgt = null; clearCoach(); if (q?.tap) G.lesson.i++;
  G.s.ev = []; G.def = null; E.apply(G.s, a); if (!G.s.raid) await show(G.s.ev, a.k !== 'block' && a.k !== 'raid', run); if (run === alive) loop(run); // a raid isn't over until the defender has chosen
}
async function loop(run, fresh) {
  while (run === alive && G && !G.s.over) {
    const i = G.s.cur;
    if (G.mode === 'pass') { if (i !== G.me || fresh) await cover(); if (run !== alive) return; G.busy = false; render(); store(); return; }
    if (i === G.me) { G.busy = false; if (G.lesson && !await talk(run)) return; if (run !== alive) return; render(); store(); return; }
    G.busy = true; if (G.lesson && !await talk(run)) return; G.busy = true; render(); store(); await wait(350); if (run !== alive) return;
    const a = scripted() || G.think(G.s); G.s.ev = []; E.apply(G.s, a); if (!G.s.raid) await show(G.s.ev, false, run); if (run !== alive) return;
  }
  if (run === alive && G) { G.busy = true; render(); saveGame(null); await wait(700); if (run === alive) finish(); }
}
/** Turns engine events into sentences. The hours spent on the action itself are left out: the header says those. */
function tell(ev, skipCost) {
  const out = []; let sk = skipCost;
  for (const x of ev) { const i = x.i;
    if (x.k === 'time' && sk && i === sk.i && x.n === sk.n) { sk = null; continue; }
    if (x.k === 'sleep') out.push(`${Cap(own(i))} ${x.c.name} falls asleep.`); if (x.k === 'gone') out.push(`${Cap(own(i))} ${x.c.name} is gone.`); if (x.k === 'wake') out.push(`${Cap(own(i))} ${x.c.name} wakes up.`);
    if (x.k === 'ready') out.push(`${Cap(own(i))} ${x.c.name} is ready again.`); if (x.k === 'readyAll') out.push(`All ${own(i)} Folk are ready again.`);
    if (x.k === 'draw') out.push(`${Cap(V(i, 'draw'))} ${x.n === 1 ? 'a card' : x.n + ' cards'}.`); if (x.k === 'light') out.push(`${Cap(V(i, 'light'))} a new lantern.`);
    if (x.k === 'steal') out.push(`<b>${Cap(V(i, 'steal'))} ${x.n === 1 ? 'a lantern' : x.n + ' lanterns'} from ${N(x.j)}.</b>`); if (x.k === 'time') out.push(x.n > 0 ? `${Cap(V(i, 'lose'))} ${hrs(x.n)}.` : `${Cap(V(i, 'get'))} ${hrs(-x.n)} back.`);
    if (x.k === 'brink') out.push(`<b>${Cap(V(i, 'have').replace('haves', 'has'))} ${G.s.c.goal} lanterns or more, and ${i === G.me ? 'win' : 'wins'} if that’s still true when ${i2(i)} next turn starts!</b>`);
    if (x.k === 'midnight') out.push(`It’s ${own(i)} <b>Midnight</b>: ${i2(i)} Folk are ready again.`); }
  return out;
}
const as = (v, fn) => { const m = G.me; G.me = v; try { return fn(); } finally { G.me = m; } }; // the same story told to a different player
const headline = e => e.k === 'play' ? `${Cap(V(e.i, 'play'))} ${e.c.name}` : e.k === 'battle' ? `${Cap(V(e.i, 'raid'))} ${N(e.j)}` : e.k === 'power' ? `${Cap(V(e.i, 'use'))} ${i2(e.i)} Dreamer, ${e.c.name}` : e.k === 'rouse' ? `${Cap(V(e.i, 'wake'))} ${e.c.name}` : `${Cap(V(e.i, 'rest'))}`;
const i2 = i => i === G.me ? 'your' : 'their';
async function show(ev, mine, run) {
  ev = ev.filter(x => x.k !== 'raid'); const e = ev[0], fight = e.k === 'battle', k = ev.findIndex(x => x.k === 'ring'), acts = k < 0 ? ev : ev.slice(0, k), rings = []; for (const x of k < 0 ? [] : ev.slice(k)) x.k === 'ring' ? rings.push([x]) : rings.at(-1).push(x);
  const spent = fight ? e.h ? { n: e.h } : null : acts.find(x => x.k === 'time' && x.i === e.i && x.n > 0), lined = () => tell(acts.slice(1), spent ? { i: e.i, n: spent.n } : null), lines = lined(), H = headline(e), text = () => [headline(e) + (fight ? ' with ' + e.lanes.map(x => x.a.c.name + (x.b ? ` (blocked by ${x.b.c.name})` : '')).join(', ') : '') + '.', ...lined()].join(' ').replace(/<\/?b>/g, '');
  const extra = e.k === 'rest' ? [`All ${own(e.i)} Folk are ready.`] : e.k === 'play' && e.c.type === 'keepsake' ? [`It stays in ${own(e.i)} home.`] : e.k === 'play' && e.c.type === 'alarm' ? [`It goes off at <b>${oclock(G.s.al.find(a => a.c === e.c)?.at ?? 0)} o’clock</b>.`] : [];
  if (fight) { const seen = new Set(e.lanes.flatMap(x => [x.a.id, x.b?.id])), rest = tell(acts.slice(1).filter(x => !(['sleep', 'gone', 'wake'].includes(x.k) && seen.has(x.id))), spent && { i: e.i, n: spent.n }); lines.length = 0; lines.push(...(e.n ? [] : ['<b>Nobody gets through.</b>']), ...rest); } // the picture already shows who fell asleep
  G.log.push(as(G.mode === 'ai' ? 0 : -1, text)); if (G.mode === 'pass') G.since.forEach((l, i) => i !== G.me && l.push(as(i, text)));
  G.hit = fight ? [...e.lanes.flatMap(x => x.b ? [x.a.id, x.b.id] : [x.a.id]), ...(e.n ? ['h' + e.j] : [])] : e.k === 'play' || e.k === 'power' ? acts.filter(x => x.id && x.i !== e.i).map(x => x.id) : []; G.busy = true;
  if (mine) { G.note = [...extra, ...lines].join(' '); render(); await wait(350); }
  else if ((G.note = ''), e.k === 'rest' && !G.lesson && lines.length < 2) { G.news = { short: H + ' to get everyone ready.' }; render(); await wait(1100); G.news = null; }
  else await report({ c: e.c, lanes: fight && e.lanes, h: H, lines: [...extra, ...lines], cost: spent?.n, rule: e.k !== 'rest' && e.k !== 'rouse' && !fight }, run);
  if (run !== alive) return;
  for (const r of rings) { const told = () => { const t = tell(r.slice(1)); return t.length ? t : ['Nothing happens.']; }, t = told(), o = () => [`${r[0].c.name} goes off!`, ...told()].join(' ').replace(/<\/?b>/g, ''); G.log.push(as(G.mode === 'ai' ? 0 : -1, o)); if (G.mode === 'pass') G.since.forEach((l, i) => l.push(as(i, o))); await report({ c: r[0].c, h: `${r[0].c.name} goes off!`, lines: t, rule: true, ring: true }, run); if (run !== alive) return; }
  G.hit = [];
}
/** A rival's move. It stays until dismissed, and leaves the board in view so you can see what changed. */
function report(n, run) {
  return new Promise(done => { G.news = { ...n, ok: () => { if (!G || run !== alive) return done(); G.news = null; done(); } }; render(); if (S.auto && !G.lesson) { const cur = G.news; setTimeout(() => G?.news === cur && cur.ok(), 3500); } });
}
function news() {
  $('.news')?.remove(); const n = G.news; if (!n) return; const d = document.createElement('div'); d.className = 'news' + (n.short ? ' short' : n.lanes ? ' fight' : ''); d.setAttribute('role', 'status');
  const nx = G.s.over ? '' : G.s.raid ? '' : G.s.cur === G.me ? 'Then it’s your turn.' : `Then ${esc(G.names[G.s.cur])} goes.`;
  d.innerHTML = n.short ? `<p>${n.short}</p>` : n.lanes ? `<h3>${n.h}</h3>${lanes(n.lanes)}<div class="ntext"><p>${n.lines.join(' ')}</p><p class="meta">${nx}</p></div><button class="go">OK</button>` : `${n.c ? `<div class="ncard">${card(n.c)}</div>` : ''}<div class="ntext"><h3>${n.ring ? icon.bell : ''}${n.h}</h3>${n.rule && ruleHTML(n.c) ? `<p class="nrule">${ruleHTML(n.c)}</p>` : ''}<p>${n.lines.join(' ')}</p><p class="meta">${n.cost ? `Cost ${hrs(n.cost)}. ` : ''}${nx}</p></div><button class="go">OK</button>`;
  $('.tray').append(d); if (n.ok) { const b = $('button', d); b.onclick = e => { e.stopPropagation(); n.ok(); }; b.focus({ preventScroll: true }); }
}

// ---------- the lesson ----------
const now = () => G.lesson && L.STEPS[G.lesson.i];
const scripted = () => G.lesson?.script.length ? L.act(G.lesson.script.shift(), G.s) : null;
const stage = q => { const last = q.tap.length - 1; if (G.s.raid) return Object.keys(G.def?.b || {}).length ? last : 0; return !G.sel ? 0 : G.sel.k === 'raid' ? Math.min(G.sel.ids.length, last) : last; };
const el4 = at => { const [k, ...z] = at.split(':'), v = z.join(':'); return k === '#card' ? $(`.hc[data-cid="${v}"]`) : k === '#folk' ? $(`.folk[data-id="${G.s.p[+v[0]].team.find(f => f.c.id === v.slice(2))?.id}"]`) : k === '#block' ? $(`[data-bl="${G.s.p[0].team.find(f => f.c.id === v)?.id}"]`) : k === '#home' ? $(`[data-home="${v}"]`) : $(at); };
// Works through the "talk" steps that are due. Returns false if the player left.
async function talk(run) {
  while (now() && !now().tap && (!now().mine || G.s.cur === 0)) { G.busy = true; render(); await new Promise(r => bubble(now(), now().say, el4(now().at), r)); if (run !== alive) return false; G.lesson.i++; G.busy = false; }
  if (!now()) {
    clearCoach(); G.lesson = null; const first = !S.learned; S.learned = 1; if (first) S.coins += 50; save(); G.busy = true; render(); store();
    const v = await sheet(`<h2>You’ve got it</h2><p>Build a team, raid for lanterns, and keep someone ready to block. Get to ${G.s.c.goal} lanterns and hold them until your next turn, or have the most after ${G.s.c.days} nights. Nobody is ever knocked out.</p>${first ? `<p class="earn">${icon.coin} +50 coins</p>` : ''}<button class="go" data-v="on">Finish this game</button><button class="ghost" data-v="home">Home</button>`, { cls: 'mid', dismiss: false });
    if (run !== alive) return false; G.busy = false; if (v === 'home') { const ex = G.exit; leave(); ex('home'); return false; }
  }
  return true;
}
function coach() { clearCoach(); const q = now(); if (!q?.tap || !mine()) return; const k = stage(q); bubble(q, q.say[k], el4(q.tap[k])); }
const clearCoach = () => $$('.spot,.coach').forEach(x => x.remove());
function bubble(q, text, el, next) {
  clearCoach(); const g = $('.game'); if (!g || !el) { next?.(); return; }
  const r = el.getBoundingClientRect(), over = el.matches('.hc') && el.nextElementSibling?.getBoundingClientRect(); if (over && over.left < r.right) r.width = over.left - r.left; // only the part you can see
  const s = document.createElement('div'), b = document.createElement('div'), up = r.top + r.height / 2 > innerHeight / 2, pad = 5;
  s.className = 'spot' + (next ? ' block' : ''); s.style.cssText = `left:${r.left - pad}px;top:${r.top - pad}px;width:${r.width + pad * 2}px;height:${r.height + pad * 2}px`;
  b.className = 'coach'; b.setAttribute('role', 'status'); b.innerHTML = `<h3>${q.t}</h3><p>${text}</p>${next ? '<button class="go">Next</button>' : ''}`; b.style[up ? 'bottom' : 'top'] = `${up ? innerHeight - r.top + 16 : r.bottom + 16}px`;
  g.append(s, b); if (next) { $('button', b).onclick = e => { e.stopPropagation(); clearCoach(); next(); }; $('button', b).focus({ preventScroll: true }); }
}
function lessonTap(e) { const q = now(); if (!q) return true; const t = q.tap && el4(q.tap[stage(q)]); return !!t && t.contains(e.target); } // only the highlighted thing responds
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (G?.lesson && !G.busy) coach(); }, 150); });

// ---------- between turns and at the end ----------
async function cover() {
  G.hide = true; G.busy = true; G.me = G.s.cur; G.note = ''; G.sel = G.tgt = null; const l = G.since[G.me]; G.since[G.me] = []; render(); store();
  await sheet(`<h2>${G.s.raid ? `${esc(G.names[G.me])}, you’re being raided!` : `${esc(G.names[G.me])}’s turn`}</h2>${l.length ? `<ul class="log">${l.slice(-6).map(x => `<li>${x}</li>`).join('')}</ul>` : ''}<p>Pass the phone, then tap when you’re ready${G.s.raid ? ' to choose who blocks' : ''}.</p><button class="go" data-v="ok">I’m ready</button>`, { cls: 'mid solid', dismiss: false }); if (G) G.hide = false;
}
async function finish() {
  const s = G.s, w = s.winner, ai = G.mode === 'ai', order = s.p.map((q, i) => ({ i, L: q.L, g: E.total(s, i) })).sort((a, b) => (b.i === w) - (a.i === w) || b.L - a.L || b.g - a.g), place = order.findIndex(o => o.i === 0); let coins = 0;
  if (ai) { const full = Math.round(LEVELS[G.level].coins * (1 + .25 * (s.p.length - 2)) / 5) * 5; coins = w === 0 ? full : place === 1 && s.p.length > 2 ? Math.max(LOSS_COINS, Math.round(full / 10) * 5) : LOSS_COINS; reward(coins, w === 0); }
  const happy = !ai || w === 0, by = s.p.some(q => q.L >= s.c.goal) ? '' : w >= 0 && order[0].L === order[1].L ? 'Level on lanterns, so waking Glow decided it.' : `The sun came up after ${s.c.days} nights.`;
  const v = await sheet(`<div class="face">${art({ fam: happy ? 'lamp' : 'sleep', folk: true, art: happy ? 'moth #f2d06b #d98a3d crown' : 'moon #f6eec2 #c9b26b' }, !happy)}</div><h2>${w < 0 ? 'A perfect tie' : ai && w === 0 ? 'You win!' : `${esc(G.names[w])} wins!`}</h2>${by ? `<p>${by}</p>` : ''}<ol class="rank">${order.map(o => `<li><b style="color:${COLORS[o.i]}">${ai && o.i === 0 ? 'You' : esc(G.names[o.i])}</b><span>${o.L} ${icon.lantern}</span></li>`).join('')}</ol>${coins ? `<p class="earn">${icon.coin} +${coins} coins</p>` : ''}<button class="go" data-v="again">Play again</button><button class="ghost" data-v="home">Home</button>`, { cls: 'mid', dismiss: false });
  const ex = G.exit; leave(); ex(v);
}
async function menu() {
  if (G.lesson) { if (await sheet(`<h2>Leave the lesson?</h2><p>You can start it again from the home screen.</p><button class="go" data-v="n">Keep learning</button><button class="ghost" data-v="y">Leave</button>`, { cls: 'mid' }) === 'y') { const ex = G.exit; leave(); ex('home'); } return; }
  const v = await sheet(`<h2>Game menu</h2><button data-v="rules">How to play</button><button data-v="log">What happened so far</button>${G.mode === 'ai' ? `<button data-v="auto">Rivals’ moves: ${S.auto ? 'move on by themselves' : 'wait for my tap'}</button>` : ''}<button data-v="save">Save and go home</button><button data-v="quit">Give up this game</button><button class="ghost" data-v="x">Back to the game</button>`, { cls: 'mid' });
  if (!G) return; const ex = G.exit;
  if (v === 'auto') { S.auto = !S.auto; save(); toast(S.auto ? 'Rivals’ moves will show for a few seconds.' : 'Rivals’ moves will wait for your tap.'); }
  if (v === 'log') sheet(`<h2>So far</h2><ol class="log">${G.log.slice().reverse().map(x => `<li>${x}</li>`).join('') || '<li>Nothing yet.</li>'}</ol><button class="ghost" data-v="x">Close</button>`);
  if (v === 'rules') ex('rules-sheet'); if (v === 'save') { leave(); ex('home'); }
  if (v === 'quit' && await sheet(`<h2>Give up?</h2><p>This game won’t count and you won’t earn coins.</p><button class="go" data-v="y">Give up</button><button class="ghost" data-v="n">Keep playing</button>`, { cls: 'mid' }) === 'y') { saveGame(null); leave(); ex('home'); }
}
