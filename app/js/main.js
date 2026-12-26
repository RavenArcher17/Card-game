// Every screen apart from the match itself.
import { CARDS, CARD, FAMILIES, RARITY, STARTERS, DECK_SIZE, MAX_COPIES, deckIssues, openPack } from './cards.js';
import { LEVELS } from './ai.js';
import { S, save, owned, chooseStarter, buyPack, buyCard, progress, exportCode, importCode, loadGame, saveGame, PACK_PRICE, LOSS_COINS } from './store.js';
import { $, $$, card, back, esc, hrs, icon, sheet, toast, showCard, label } from './ui.js';
import { art } from './art.js';
import * as Game from './game.js';

const app = $('#app'), FAMS = ['lamp', 'sleep', 'clock', 'moth'];
const view = (html, cls = '') => { app.innerHTML = `<main class="page ${cls}">${html}</main>`; scrollTo(0, 0); };
const top = (t, to = 'home', coins = true) => `<header class="bar"><button class="sq" data-go="${to}" aria-label="Back">${icon.back}</button><h1>${t}</h1>${coins ? `<span class="coins">${icon.coin}<b>${S.coins}</b></span>` : ''}</header>`;
const face = (fam, z) => art(CARD[{ lamp: 'choir-of-bulbs', sleep: 'yawning-cat', clock: 'snooze-button', moth: 'lamp-dancer', any: 'night-bus' }[fam]], z);
const isMoon = id => !!S.moon[id];
const real = ids => ids.map(id => ({ ...CARD[id], moon: isMoon(id) }));
let picks = {}; // chosen decks
let last = null; // how to start the same kind of game again

const go = {
  home() {
    if (!S.started) return go.welcome();
    const g = loadGame(), [a, b] = progress();
    view(`<section class="hero"><span class="coins">${icon.coin}<b>${S.coins}</b></span>${hero()}<h1>Lull</h1><p>Everyone is someone else when they’re asleep.</p></section>
      <section class="menu">${Game.valid(g) ? '<button class="go" data-go="resume">Continue your game</button>' : ''}${S.learned ? '' : `<button class="${Game.valid(g) ? '' : 'go'}" data-go="learn">Learn to play<small>A guided round, about 3 minutes. Earn 50 coins</small></button>`}<button class="${Game.valid(g) || !S.learned ? '' : 'go'}" data-go="play">Play</button>
      <div class="two"><button data-go="pass">Pass and play<small>Two players, one phone</small></button><button data-go="duel">Pack duel<small>Open two packs and play</small></button></div>
      <div class="two"><button data-go="packs">Packs<small>${S.packs ? S.packs + ' to open' : PACK_PRICE + ' coins each'}</small></button><button data-go="cards">Cards and decks<small>${a} of ${b} found</small></button></div>
      <div class="two links">${S.learned ? '<button class="ghost" data-go="learn">Replay the lesson</button>' : ''}<button class="ghost" data-go="rules">All the rules</button><button class="ghost" data-go="backup">Back up my cards</button></div></section>`, 'home');
  },
  welcome() {
    view(`<section class="hero short">${hero()}<h1>Lull</h1><p>Everyone is someone else when they’re asleep.</p></section><section class="menu"><h2>Pick a family to start with</h2><p>You keep this deck and get two packs. Next, we’ll show you how to play.</p>${FAMS.map(f => `<button class="fam ${f}" data-starter="${f}"><span class="pic">${face(f)}</span><span><b>${FAMILIES[f].name}</b>${FAMILIES[f].blurb}</span></button>`).join('')}<button class="ghost" data-go="restore">I have a backup code</button></section>`, 'home');
  },
  learn() { last = null; Game.lesson(exit); },
  play() { setup('ai'); }, pass() { setup('pass'); },
  duel() {
    view(`${top('Pack duel')}<section class="pad"><p>You and your rival each open two packs and play with whatever is inside. It’s free, any families go together, and the packs are just for this game.</p><h2>Rival</h2>${levels()}<button class="go wide" data-duel="1">Open the packs</button></section>`);
  },
  packs() {
    const can = S.packs > 0 || S.coins >= PACK_PRICE;
    view(`${top('Packs')}<section class="pad center"><div class="pack"><div class="lid"></div>${face('sleep', true)}<b>First Sleep</b><small>12 cards</small></div>
      ${S.packs ? `<p><b>${S.packs}</b> ${S.packs === 1 ? 'pack' : 'packs'} waiting for you.</p>` : ''}<button class="go wide" id="open" ${can ? '' : 'disabled'}>${S.packs ? 'Open a pack' : `Open a pack for ${PACK_PRICE} coins`}</button>
      ${can ? '' : `<p>You need ${PACK_PRICE - S.coins} more coins. Win games to earn them.</p>`}
      <dl class="odds"><dt>In every pack</dt><dd>7 common, 3 uncommon, 1 rare</dd><dt>Plus one Moonlit card</dt><dd>Special art, same rules. 60% common, 30% uncommon, 10% rare</dd><dt>Extra copies</dt><dd>You keep two of each card. More turn into coins</dd><dt>Coins</dt><dd>${Object.values(LEVELS).map(l => l.coins).join(', ')} for a win by level, ${LOSS_COINS} for a loss. They can’t be bought</dd></dl></section>`);
    $('#open').onclick = () => { const p = buyPack(); if (p) reveal(p, 'packs'); };
  },
  cards() { collection(); }, rules() { view(top('How to play', 'home', false) + `<section class="pad rules">${rulesHTML()}</section>`); },
  async backup() {
    const code = exportCode();
    const v = await sheet(`<h2>Back up my cards</h2><p>Your cards live on this phone only. Copy this code somewhere safe to bring them back or move to another device.</p><textarea id="code" readonly rows="4" aria-label="Backup code">${code}</textarea><button class="go" data-v="copy">Copy the code</button><button data-v="restore">Restore from a code</button><button class="ghost" data-v="x">Close</button>`);
    if (v === 'copy') try { await navigator.clipboard.writeText(code); toast('Copied.'); } catch { toast('Couldn’t copy. Press and hold the code to select it.'); go.backup(); }
    if (v === 'restore') go.restore();
  },
  async restore() {
    let t = ''; const p = sheet(`<h2>Restore from a code</h2><p>This replaces the cards and coins on this phone.</p><textarea id="code-in" rows="4" aria-label="Paste your backup code"></textarea><button class="go" data-v="ok">Restore</button><button class="ghost" data-v="x">Cancel</button>`); $('#code-in').oninput = e => t = e.target.value;
    if (await p === 'ok') { if (importCode(t)) { toast('Welcome back.'); go.home(); } else toast('That code didn’t work. Check you copied all of it.'); }
  },
  resume() { const g = loadGame(); if (!Game.valid(g)) return go.home(); last = null; Game.resume(g, exit); },
};
const hero = () => `<div class="sky">${art({ fam: 'sleep', folk: true, art: 'moon #f6eec2 #c9b26b' }, true)}</div><div class="fan">${['yawning-cat', 'moth-mother', 'bonfire-aunt'].map(id => card(CARD[id])).join('')}</div>`;

function exit(v) {
  if (v === 'rules-sheet') return sheet(`<h2>How to play</h2><div class="rules">${rulesHTML()}</div><button class="go" data-v="x">Back to the game</button>`);
  if (v === 'again') return last ? last() : go.play(); go.home();
}

// ---------- choosing decks ----------
const levels = () => `<div class="pick lv" role="radiogroup" aria-label="Rival">${Object.entries(LEVELS).map(([k, l]) => `<button role="radio" aria-checked="${S.level === k}" data-level="${k}"><b>${l.name}</b><small>${l.blurb}</small><small>${icon.coin}${l.coins} for a win</small></button>`).join('')}</div>`;
const allDecks = () => [...S.decks.map(d => ({ ...d, mine: true, ok: !deckIssues(d.cards).length })), ...FAMS.map(f => ({ id: 'lend-' + f, name: FAMILIES[f].name, cards: STARTERS[f], ok: true })).filter(l => l.id === picks.b || !S.decks.some(d => d.cards.slice().sort().join() === l.cards.slice().sort().join()))];
const mainFam = ids => { const n = {}; ids.forEach(i => { const f = CARD[i].fam; if (f !== 'any') n[f] = (n[f] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'any'; };
const deckPick = (key, sel) => `<div class="pick dk" role="radiogroup" aria-label="Deck">${allDecks().map(d => `<button role="radio" aria-checked="${d.id === sel}" data-deck="${key}" data-id="${esc(d.id)}" ${d.ok ? '' : 'disabled'} class="${mainFam(d.cards)}"><span class="pic">${face(mainFam(d.cards))}</span><b>${esc(d.name)}</b><small>${!d.ok ? 'Not finished' : d.mine ? 'Yours' : 'Borrowed'}</small></button>`).join('')}</div>`;
function setup(mode) {
  const D = allDecks(), ok = id => D.some(d => d.id === id && d.ok);
  if (!ok(picks.a)) picks.a = ok(S.active) ? S.active : D.find(d => d.ok).id; if (!ok(picks.b)) picks.b = 'lend-moth';
  view(`${top(mode === 'ai' ? 'Play' : 'Pass and play')}<section class="pad"><h2>${mode === 'ai' ? 'Your deck' : 'Player 1’s deck'}</h2>${deckPick('a', picks.a)}${mode === 'ai' ? `<h2>Rival</h2>${levels()}` : `<h2>Player 2’s deck</h2>${deckPick('b', picks.b)}<p>Games with a friend don’t earn coins.</p>`}<button class="go wide" data-begin="${mode}">Start</button></section>`);
}
function begin(mode) {
  const get = id => allDecks().find(d => d.id === id).cards, a = picks.a, b = picks.b;
  last = () => { const f = FAMS[(Math.random() * 4) | 0], foe = mode === 'ai' ? STARTERS[f] : get(b); Game.start({ decks: [real(get(a)), mode === 'ai' ? foe.map(i => CARD[i]) : real(foe)], mode, level: S.level, names: mode === 'ai' ? ['You', LEVELS[S.level].name] : ['Player 1', 'Player 2'] }, exit); };
  if (mode === 'ai') { S.active = S.decks.some(d => d.id === a) ? a : S.active; save(); } last();
}
function duel() {
  last = () => { const two = () => [...openPack(Math.random), ...openPack(Math.random)], m = two(), t = two();
    reveal(m.map(x => ({ ...x, back: 0 })), null, () => Game.start({ decks: [m, t].map(p => p.map(x => ({ ...CARD[x.id], moon: x.moonlit }))), mode: 'ai', level: S.level, names: ['You', LEVELS[S.level].name], kind: 'duel' }, exit)); };
  last();
}

// ---------- opening packs ----------
function reveal(p, to, then) {
  const o = p.slice().sort((a, b) => a.moonlit - b.moonlit || 'cur'.indexOf(CARD[a.id].r) - 'cur'.indexOf(CARD[b.id].r)); let left = o.length;
  view(`<header class="bar"><h1>${then ? 'Your deck for this duel' : 'Tap to turn them over'}</h1></header><section class="pad"><div class="grid pull">${o.map((x, i) => `<button data-i="${i}" aria-label="Face-down card">${back()}</button>`).join('')}</div><button class="go wide" id="rv">Turn them all over</button></section>`);
  const flip = b => { const x = o[b.dataset.i], c = CARD[x.id]; if (b.dataset.up) return showCard(c, { moon: x.moonlit, note: x.moonlit ? 'Moonlit art' : '' }); b.dataset.up = 1; left--; b.classList.add('up'); b.setAttribute('aria-label', label(c));
    b.innerHTML = card(c, { moon: x.moonlit }) + `<small>${then ? '' : x.back ? `${icon.coin}+${x.back}` : x.fresh ? 'New' : x.art ? 'New art' : 'Second copy'}</small>`; if (!left) $('#rv').textContent = then ? 'Play' : 'Done'; };
  $('.pull').onclick = e => { const b = e.target.closest('button'); if (b) flip(b); };
  $('#rv').onclick = () => { if (left) $$('.pull button:not([data-up])').forEach((b, i) => setTimeout(() => b.dataset.up || flip(b), i * 60)); else then ? then() : go[to](); };
}

// ---------- collection and decks ----------
let fam = 'all';
const tabs = () => `<div class="tabs" role="group" aria-label="Family">${['all', ...FAMS, 'any'].map(f => `<button data-fam="${f}" aria-pressed="${fam === f}">${f === 'all' ? 'All' : FAMILIES[f].name}</button>`).join('')}</div>`;
const shown = () => CARDS.filter(c => fam === 'all' || c.fam === fam).sort((a, b) => fam === 'all' ? 0 : a.h - b.h);
function collection(keep) {
  const y = scrollY, [a, b] = progress(), sx = $('.tabs')?.scrollLeft || 0;
  view(`${top('Cards and decks')}<section class="pad"><h2>My decks</h2><div class="decks">${S.decks.map(d => `<button class="fam ${mainFam(d.cards)}" data-edit="${esc(d.id)}"><span class="pic">${face(mainFam(d.cards))}</span><span><b>${esc(d.name)}</b>${deckIssues(d.cards)[0] || 'Ready to play'}</span></button>`).join('')}<button data-edit="new">Make a new deck</button></div><h2>${a} of ${b} cards</h2>${tabs()}<div class="grid">${shown().map(c => { const n = owned(c.id); return `<button data-card="${c.id}" class="${n ? '' : 'none'}" aria-label="${esc(label(c))} You have ${n}.">${card(c, { moon: isMoon(c.id) })}<small>${n ? `Have ${n}` : `${icon.coin}${RARITY[c.r].cost}`}</small></button>`; }).join('')}</div></section>`);
  if (keep) { scrollTo(0, y); $('.tabs').scrollLeft = sx; }
}
async function look(id) {
  const c = CARD[id], n = owned(id), cost = RARITY[c.r].cost;
  const v = await showCard(c, { moon: isMoon(id), note: `You have ${n} of ${MAX_COPIES}`, more: n < MAX_COPIES ? `<button class="go" data-v="buy" ${S.coins < cost ? 'disabled' : ''}>Get ${n ? 'another' : 'this card'} for ${cost} coins</button>` : '' });
  if (v === 'buy' && buyCard(id)) { toast(`${c.name} is yours.`); collection(true); }
}
let D = null;
function edit(id) {
  if (id === 'new') { D = { id: 'd' + Date.now(), name: 'Deck ' + (S.decks.length + 1), cards: [] }; S.decks.push(D); save(); } else D = S.decks.find(d => d.id === id);
  if (D) builder();
}
function builder(keep) {
  const y = scrollY, sx = $('.tabs')?.scrollLeft || 0, cnt = id => D.cards.filter(x => x === id).length, iss = deckIssues(D.cards), curve = [1, 2, 3, 4, 5, 6].map(h => D.cards.filter(i => CARD[i].h === h).length), mx = Math.max(4, ...curve);
  const list = shown().filter(c => owned(c.id));
  view(`${top('Edit deck', 'cards', false)}<section class="pad build"><label for="dname">Name</label><input id="dname" maxlength="24" value="${esc(D.name)}">
    <div class="sum"><div><b class="big">${D.cards.length}<i>/${DECK_SIZE}</i></b><p>${iss.join(' ') || 'Ready to play.'}</p></div><div class="curve" role="img" aria-label="Cards by hours: ${curve.map((n, i) => `${i + 1}h ${n}`).join(', ')}">${curve.map((n, i) => `<span><u style="height:${n / mx * 100}%"></u>${i + 1}h</span>`).join('')}</div></div>
    <div class="two"><button data-b="fill" ${D.cards.length >= DECK_SIZE ? 'disabled' : ''}>Fill it for me</button><button data-b="del">Delete deck</button></div>${tabs()}
    <div class="grid">${list.map(c => { const n = cnt(c.id); return `<div class="cell ${n ? 'in' : ''}"><button data-peek="${c.id}" aria-label="${esc(label(c))}">${card(c, { moon: isMoon(c.id) })}</button><div class="step"><button data-b="less" data-id="${c.id}" ${n ? '' : 'disabled'} aria-label="Remove ${c.name}">−</button><b>${n}/${owned(c.id)}</b><button data-b="more" data-id="${c.id}" ${n >= owned(c.id) || D.cards.length >= DECK_SIZE ? 'disabled' : ''} aria-label="Add ${c.name}">+</button></div></div>`; }).join('') || '<p>You don’t have any of these yet.</p>'}</div></section>`);
  if (keep) { scrollTo(0, y); $('.tabs').scrollLeft = sx; }
  $('#dname').oninput = e => { D.name = e.target.value.trim() || 'Deck'; save(); };
}
async function build(b, id) {
  if (b === 'more') D.cards.push(id); if (b === 'less') D.cards.splice(D.cards.indexOf(id), 1);
  if (b === 'del') { if (await sheet(`<h2>Delete ${esc(D.name)}?</h2><p>You keep all the cards.</p><button class="go" data-v="y">Delete deck</button><button class="ghost" data-v="n">Keep it</button>`, { cls: 'mid' }) !== 'y') return; S.decks = S.decks.filter(d => d !== D); save(); return collection(); }
  if (b === 'fill') { // the two families you're using (or own most of), spread across the hours
    const own = {}; for (const c of CARDS) if (c.fam !== 'any') own[c.fam] = (own[c.fam] || 0) + owned(c.id);
    const used = [...new Set(D.cards.map(i => CARD[i].fam).filter(f => f !== 'any'))]; for (const f of Object.keys(own).sort((a, b) => own[b] - own[a])) if (used.length < 2 && !used.includes(f)) used.push(f);
    const want = { 1: 4, 2: 6, 3: 6, 4: 4, 5: 3, 6: 2 };
    while (D.cards.length < DECK_SIZE) { const n = h => D.cards.filter(i => CARD[i].h === h).length, pool = CARDS.filter(c => (c.fam === 'any' || used.includes(c.fam)) && D.cards.filter(i => i === c.id).length < owned(c.id)); if (!pool.length) break;
      pool.sort((a, b) => (want[b.h] - n(b.h)) / want[b.h] - (want[a.h] - n(a.h)) / want[a.h] || (a.fam !== used[0]) - (b.fam !== used[0])); D.cards.push(pool[0].id); }
    if (D.cards.length < DECK_SIZE) toast('You need a few more cards to fill it. Open some packs.');
  }
  save(); builder(true);
}

// ---------- rules ----------
const rulesHTML = () => `<div class="demo">${card(CARD['yawning-cat'], { size: 'big' })}<p>Every character has a <b>Waking</b> self at one end and a <b>Dreaming</b> self at the other. The number at each end is its <b>Glow</b>. The clock number is its cost in <b>hours</b>.</p></div>
  <h3>The goal</h3><p>There are two places, the Porch and the Attic. When the Bell rings, the side with more Glow at a place wins its lanterns: 1 in round one, 2 in round two, 3 in round three. Most lanterns wins. If it’s tied, more Glow in the last round wins.</p>
  <h3>Whose turn is it?</h3><p>Everything costs hours and moves your marker round the dial. Whoever is <b>further behind</b> goes next. If you’re level, it’s whoever didn’t just go.</p>
  <h3>On your turn, do one thing</h3><dl><dt>Play a card</dt><dd>Costs the hours on it. Each side can have four Folk at a place. Moments happen once, then they’re gone.</dd><dt>Lull, 2 hours</dt><dd>One of your waking Folk turns over a rival at the same place with equal or less Glow.</dd><dt>Rest, 1 hour</dt><dd>Draw a card. You can hold nine.</dd><dt>Done</dt><dd>Stop for this round.</dd></dl>
  <h3>Turning over</h3><p>Awake, then dreaming, then gone. Dreaming Folk still count their Glow, but they can’t lull.</p>
  <h3>The Bell</h3><p>It rings when both players reach 12. Lanterns are won, everyone turns over, and you both draw 3. Hours past 12 come off your next round, and you start 1 hour later for each place you won.</p>
  <h3>With paper cards</h3><p>It’s the same game. Turn the real card upside down when a Folk falls asleep, and use any clock face and two coins for the dial. Decks are 24 cards, two of each at most, from up to two families plus Neutral.</p>`;

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || $('.game')) return; const d = b.dataset;
  if (d.go) return go[d.go]();
  if (d.starter) { chooseStarter(d.starter); picks = {}; return go.learn(); }
  if (d.level) { S.level = d.level; save(); $$('[data-level]').forEach(x => x.setAttribute('aria-checked', x === b)); return; }
  if (d.deck) { picks[d.deck] = d.id; $$(`[data-deck="${d.deck}"]`).forEach(x => x.setAttribute('aria-checked', x === b)); return; }
  if (d.begin) return begin(d.begin); if (d.duel) return duel(); if (d.card) return look(d.card); if (d.edit) return edit(d.edit); if (d.peek) return showCard(CARD[d.peek], { moon: isMoon(d.peek) });
  if (d.b) return build(d.b, d.id); if (d.fam) { fam = d.fam; return $('.build') ? builder(true) : collection(true); }
});
go.home();
