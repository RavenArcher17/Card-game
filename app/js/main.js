// Every screen apart from the match itself.
import { CARDS, CARD, DREAMERS, FAMILIES, RARITY, STARTERS, SECONDS, WORDS, DECK_SIZE, HOURS, DUEL_HOURS, FEW, MANY, TALE_ODDS, deckIssues, openPack } from './cards.js';
import { LEVELS } from './ai.js';
import { S, save, owned, maxOf, mainFam, chooseStarter, buyPack, buyCard, shine, shineCost, takeGift, progress, exportCode, importCode, loadGame, saveGame, PACK_PRICE, LOSS_COINS } from './store.js';
import { $, $$, card, back, esc, hrs, icon, ruleHTML, sheet, toast, showCard, label } from './ui.js';
import { art } from './art.js';
import * as Game from './game.js';
import * as Cloud from './cloud.js';

const app = $('#app'), FAMS = ['lamp', 'sleep', 'clock', 'moth'];
/** Painted pictures only load when they're about to scroll into view: there are hundreds in the collection. */
const paint = el => $$('image[data-src]', el).forEach(x => { x.setAttribute('href', x.dataset.src); x.removeAttribute('data-src'); });
const near = window.IntersectionObserver && new IntersectionObserver(l => l.forEach(e => { if (e.isIntersecting) { paint(e.target); near.unobserve(e.target); } }), { rootMargin: '500px' });
const view = (html, cls = '') => {
  app.innerHTML = `<main class="page ${cls}">${near ? html.replaceAll('<image href=', '<image data-src=') : html}</main>`; scrollTo(0, 0);
  if (near) { near.disconnect(); $$('image[data-src]').forEach(x => near.observe(x.closest('.card,button,div'))); }
};
const top = (t, to = 'home', coins = true) => `<header class="bar"><button class="sq" data-go="${to}" aria-label="Back">${icon.back}</button><h1>${t}</h1>${coins ? `<span class="coins">${icon.coin}<b>${S.coins}</b></span>` : ''}</header>`;
const face = (fam, z) => art(CARD[{ lamp: 'choir-of-bulbs', sleep: 'yawning-cat', clock: 'snooze-button', moth: 'lamp-dancer', any: 'night-bus' }[fam]], z);
const isMoon = id => !!S.moon[id];
const real = d => ({ dreamer: { ...CARD[d.dreamer], moon: isMoon(d.dreamer) }, cards: d.cards.map(id => ({ ...CARD[id], moon: isMoon(id) })), hours: d.hours });
let picks = {}; // chosen decks
let last = null; // how to start the same kind of game again

// what to say about saving: a short line for the home screen, and more in the backup sheet
const SAVED = {
  off: ['Saved on this phone', 'Your cards are saved on this phone only.'],
  wait: ['Checking your Claude account…', 'Your cards are saved on this phone. We’re checking your Claude account for a newer copy.'],
  ok: ['Saved to your Claude account', 'Your cards, coins and decks save to your Claude account by themselves. Open Lull on any device you’re signed in on and they’ll be there. A match you’re in the middle of stays on the phone you started it on.'],
  busy: ['Saving…', 'We’re saving your latest changes to your Claude account. They’re already saved on this phone.'],
  late: ['Saved on this phone. Can’t reach your account yet', 'Your cards are saved on this phone. We can’t reach your Claude account just now, so we’ll keep trying.'],
  full: ['Saved on this phone. Online saving is full', 'Your cards are saved on this phone, but there’s no room left for online saves.'],
  new: ['Saved on this phone. Reload to update Lull', 'Another device has a newer version of Lull. Close this page and open it again to bring your cards up to date.'],
};

const go = {
  home() {
    const got = Cloud.settle(); if (got) toast(got === 'back' ? 'Welcome back. Your cards are here.' : 'We put the cards from both your devices together.');
    if (!S.started) return go.welcome();
    const g = loadGame(), [a, b] = progress(); if (S.news) setTimeout([, whatsNew, newRules, newSpaces, bigger, answers, dreamers][S.news] || bigger, 50);
    view(`<section class="hero"><span class="coins">${icon.coin}<b>${S.coins}</b></span>${hero()}<h1>Lull</h1><p>Everyone is someone else when they’re asleep.</p></section>
      <section class="menu">${Game.valid(g) ? '<button class="go" data-go="resume">Continue your game</button>' : ''}${S.learned ? '' : `<button class="${Game.valid(g) ? '' : 'go'}" data-go="learn">Learn to play<small>A guided first game. Earn 50 coins</small></button>`}<button class="${Game.valid(g) || !S.learned ? '' : 'go'}" data-go="play">Play</button>
      <div class="two"><button data-go="pass">Pass and play<small>2 to 4 players, one phone</small></button><button data-go="duel">Pack duel<small>Open two packs and play</small></button></div>
      <div class="two"><button data-go="packs">Packs<small>${S.packs ? S.packs + ' to open' : PACK_PRICE + ' coins each'}</small></button><button data-go="cards">Cards and decks<small>${a} of ${b} found</small></button></div>
      ${S.learned && !S.gift ? '<button class="gift" data-go="gift">Choose a free Tall Tale<small>The strangest cards in town. One is yours to keep</small></button>' : ''}
      <div class="two links">${S.learned ? '<button class="ghost" data-go="learn">Replay the lesson</button>' : ''}<button class="ghost" data-go="rules">All the rules</button><button class="ghost" data-go="backup">Saving and backup</button></div><p class="cloud" id="cloud" role="status">${SAVED[Cloud.state][0]}</p></section>`, 'home');
  },
  welcome() {
    view(`<section class="hero short">${hero()}<h1>Lull</h1><p>Everyone is someone else when they’re asleep.</p></section><section class="menu"><h2>Pick a family to start with</h2><p>You keep this deck and get four packs. Next, we’ll show you how to play.</p><p class="cloud" id="cloud" role="status">${Cloud.state === 'wait' ? 'Checking your Claude account for saved cards…' : ''}</p>${FAMS.map(f => `<button class="fam ${f}" data-starter="${f}"><span class="pic">${face(f)}</span><span><b>${FAMILIES[f].name}</b>${FAMILIES[f].blurb}</span></button>`).join('')}<button class="ghost" data-go="restore">I have a backup code</button></section>`, 'home');
  },
  learn() { last = null; Game.lesson(exit); },
  play() { setup('ai'); }, pass() { setup('pass'); },
  duel() {
    view(`${top('Pack duel')}<section class="pad"><p>Everyone opens two packs and plays with whatever is inside, plus ${DUEL_HOURS} Quiet Hours. It’s free, any families go together, and the packs are just for this game.</p>${rivals()}${levels()}<button class="go wide" data-duel="1">Open the packs</button></section>`);
  },
  packs() {
    const can = S.packs > 0 || S.coins >= PACK_PRICE;
    view(`${top('Packs')}<section class="pad center"><div class="pack"><div class="lid"></div>${face('sleep', true)}<b>First Sleep</b><small>12 cards</small></div>
      ${S.packs ? `<p><b>${S.packs}</b> ${S.packs === 1 ? 'pack' : 'packs'} waiting for you.</p>` : ''}<button class="go wide" id="open" ${can ? '' : 'disabled'}>${S.packs ? 'Open a pack' : `Open a pack for ${PACK_PRICE} coins`}</button>
      ${can ? '' : `<p>You need ${PACK_PRICE - S.coins} more coins. Win games to earn them.</p>`}
      <dl class="odds"><dt>In every pack</dt><dd>7 common, 3 uncommon, 1 rare</dd><dt>Tall Tales</dt><dd>The strangest cards. About 1 pack in ${TALE_ODDS} has one instead of its rare</dd><dt>Plus one shiny card</dt><dd>Covered in rainbow foil, same rules. 60% common, 30% uncommon, 9% rare, 1% Tall Tale</dd><dt>Extra copies</dt><dd>You keep two of each card, or one of each Tall Tale. More turn into coins</dd><dt>Coins</dt><dd>${Object.values(LEVELS).map(l => l.coins).join(', ')} for a win by level, ${LOSS_COINS} for a loss. They can’t be bought</dd></dl></section>`);
    $('#open').onclick = () => { const p = buyPack(); if (p) reveal(p, 'packs'); };
  },
  gift() {
    view(`${top('Tall Tales')}<section class="pad"><p>These are the stories everyone in town tells. Each one bends a rule. Tap one to read it, then choose <b>one to keep, for free</b>. You can find the others in packs.</p><div class="grid tales">${CARDS.filter(c => c.r === 't').map(c => `<button data-tale="${c.id}" aria-label="${esc(label(c))}">${card(c)}<small>${owned(c.id) ? 'You have this' : FAMILIES[c.fam].name}</small></button>`).join('')}</div></section>`);
    $('.tales').onclick = async e => { const id = e.target.closest('button')?.dataset.tale; if (!id) return; if (await showCard(CARD[id], { more: owned(id) ? '' : '<button class="go" data-v="take">Keep this one</button>' }) === 'take' && takeGift(id)) { toast(`${CARD[id].name} is yours. Add it to a deck.`); go.cards(); } };
  },
  cards() { collection(); }, rules() { view(top('How to play', 'home', false) + `<section class="pad rules">${rulesHTML()}</section>`); },
  async backup() {
    const code = exportCode();
    const v = await sheet(`<h2>Saving and backup</h2><p>${SAVED[Cloud.state][1]}</p><p>${Cloud.state === 'off' ? 'Copy this code somewhere safe to bring your cards back or move them to another device.' : 'You don’t need this code, but it’s a spare copy of your cards and coins as they are now.'}</p><textarea id="code" readonly rows="4" aria-label="Backup code">${code}</textarea><button class="go" data-v="copy">Copy the code</button><button data-v="restore">Restore from a code</button><button class="ghost" data-v="x">Close</button>`);
    if (v === 'copy') try { await navigator.clipboard.writeText(code); toast('Copied.'); } catch { toast('Couldn’t copy. Press and hold the code to select it.'); go.backup(); }
    if (v === 'restore') go.restore();
  },
  async restore() {
    let t = ''; const p = sheet(`<h2>Restore from a code</h2><p>This replaces the cards and coins ${Cloud.state === 'off' ? 'on this phone' : 'you have now, on all your devices'}.</p><textarea id="code-in" rows="4" aria-label="Paste your backup code"></textarea><button class="go" data-v="ok">Restore</button><button class="ghost" data-v="x">Cancel</button>`); $('#code-in').oninput = e => t = e.target.value;
    if (await p === 'ok') { if (importCode(t)) { toast('Welcome back.'); go.home(); } else toast('That code didn’t work. Check you copied all of it.'); }
  },
  resume() { const g = loadGame(); if (!Game.valid(g)) return go.home(); last = null; Game.resume(g, exit); },
};
async function newRules() { if (!S.news) return; S.news = 0; save();
  if (await sheet(`<h2>Some rules have changed</h2><ul class="log"><li><b>Bigger decks.</b> A deck is now ${DECK_SIZE} cards, and you choose how many of them are Time cards. We finished your ready decks for you with six cards, yours to keep.</li><li><b>Swap your first hand.</b> Don’t like it? Draw a new one with one card fewer.</li><li><b>Going first.</b> Nobody draws on their first turn. Everyone except the first player can start with one of their Time cards already in play.</li><li><b>Seven cards.</b> You can draw as many as you like in your turn, then choose what to discard when it ends.</li><li><b>More room.</b> Six Folk, four Keepsakes in their own row, and as many Little Moths as you like.</li>${MORE}<li><b>Any card can still be an hour,</b> but face down it starts counting on your next turn.</li></ul><button class="go" data-v="x">OK</button><button class="ghost" data-v="cards">See my decks</button>`, { cls: 'mid' }) === 'cards') go.cards(); }
const MORE = '<li><b>Twice as many cards.</b> More than 250 to collect, with new ways to play every family. Here are ten free packs.</li><li><b>New Dreamers</b> for the families you play. They’re already yours.</li><li><b>Four new decks to borrow,</b> if you’d like to try them first.</li>';
const ANYTIME = '<li><b>Dreamers work at any time.</b> You can still use yours only once between your turns, but now it can be on anybody’s turn: before you choose who blocks, in a fight, or to answer a card that affects you. On a rival’s turn, tap your Dreamer to step in.</li>';
async function dreamers() { if (!S.news) return; S.news = 0; save(); await sheet(`<h2>One rule has changed</h2><ul class="log">${ANYTIME}</ul><p>Hours you save on your own turn pay for it.</p><button class="go" data-v="x">OK</button>`, { cls: 'mid' }); }
async function answers() { if (!S.news) return; S.news = 0; save();
  await sheet(`<h2>Some rules have changed</h2><ul class="log"><li><b>Surprises are answers now.</b> When a rival plays a card that affects you, you can answer with a Surprise before it happens. Yours happens first. They can do the same to you!</li><li><b>Raid more than one rival.</b> It’s still one raid a turn, but you can send different Folk to different rivals. Tap some Folk, tap a rival, then do it again.</li>${ANYTIME}</ul><p>Your cards and decks are just as they were.</p><button class="go" data-v="x">OK</button>`, { cls: 'mid' }); }
async function bigger() { if (!S.news) return; S.news = 0; save();
  if (await sheet(`<h2>The town has grown</h2><ul class="log">${MORE}<li><b>Some Folk grow for good.</b> A small bead shows how much.</li></ul><button class="go" data-v="packs">Open my packs</button><button class="ghost" data-v="x">Later</button>`, { cls: 'mid' }) === 'packs') go.packs(); }
async function newSpaces() { if (!S.news) return; S.news = 0; save();
  if (await sheet(`<h2>More room at the table</h2><ul class="log"><li><b>Keepsakes have their own row,</b> with four spaces.</li><li><b>Six Folk.</b> They don’t share their spaces with anything else.</li><li><b>As many Little Moths as you like.</b> They don’t take up a space any more.</li>${MORE}</ul><button class="go" data-v="x">OK</button>`, { cls: 'mid' })) go.home(); }
async function whatsNew() { if (!S.news) return; S.news = 0; save();
  if (await sheet(`<h2>Lull plays differently now</h2><p>The clock is gone. You build up <b>Time cards</b> instead, and spend their hours on as many cards as you like each turn.</p><p>Day turns to night and everybody’s Folk turn over. Raids put lanterns out for good, and <b>Surprise</b> cards can turn a fight around.</p><p>Your cards, coins and decks are all still here, and there are ten free packs for you. Some cards do new things.</p><button class="go" data-v="learn">Show me how it works</button><button class="ghost" data-v="x">Later</button>`, { cls: 'mid' }) === 'learn') go.learn(); }
const hero = () => `<div class="sky">${art({ fam: 'sleep', folk: true, art: 'moon #f6eec2 #c9b26b' }, true)}</div><div class="fan">${['yawning-cat', 'moth-mother', 'bonfire-aunt'].map(id => card(CARD[id])).join('')}</div>`;

function exit(v) {
  if (v === 'rules-sheet') return sheet(`<h2>How to play</h2><div class="rules">${rulesHTML()}</div><button class="go" data-v="x">Back to the game</button>`);
  if (v === 'again') return last ? last() : go.play(); go.home();
}

// ---------- choosing decks ----------
const rivals = () => `<h2>How many rivals?</h2><div class="pick count" role="radiogroup" aria-label="How many rivals">${[1, 2, 3].map(k => `<button role="radio" aria-checked="${S.rivals === k}" data-rivals="${k}">${k}</button>`).join('')}</div><h2>How sharp are they?</h2>`;
const levels = () => `<div class="pick lv" role="radiogroup" aria-label="Rival">${Object.entries(LEVELS).map(([k, l]) => `<button role="radio" aria-checked="${S.level === k}" data-level="${k}"><b>${l.name}</b><small>${l.blurb}</small><small>${icon.coin}${l.coins} for a win</small></button>`).join('')}</div>`;
const ok = d => !deckIssues(d).length, key = d => d.dreamer + d.cards.slice().sort().join();
const allDecks = () => [...S.decks.map(d => ({ ...d, mine: true, ok: ok(d) })), ...FAMS.map(f => ({ id: 'lend-' + f, name: FAMILIES[f].name, ...STARTERS[f], ok: true })), ...FAMS.map(f => ({ id: 'lend2-' + f, ...SECONDS[f], ok: true })).filter(l => !S.decks.some(d => key(d) === key(l)))];
const deckPick = sel => `<div class="pick dk" role="radiogroup" aria-label="Deck">${allDecks().map(d => `<button role="radio" aria-checked="${d.id === sel}" data-deck="a" data-id="${esc(d.id)}" ${d.ok ? '' : 'disabled'} class="${mainFam(d.cards)}"><span class="pic">${d.id.startsWith('lend2-') ? art(CARD[d.dreamer]) : face(mainFam(d.cards))}</span><b>${esc(d.name)}</b><small>${!d.ok ? 'Not finished' : d.mine ? 'Yours' : 'Borrowed'}</small></button>`).join('')}</div>`;
let seats = 2, seat = [];
function setup(mode) {
  const D = allDecks().filter(d => d.ok), has = id => D.some(d => d.id === id);
  if (!has(picks.a)) picks.a = has(S.active) ? S.active : D[0].id; for (let i = 0; i < 4; i++) if (!has(seat[i])) seat[i] = D[i % D.length].id;
  view(`${top(mode === 'ai' ? 'Play' : 'Pass and play')}<section class="pad">${mode === 'ai' ? `<h2>Your deck</h2>${deckPick(picks.a)}${rivals()}${levels()}`
    : `<h2>How many players?</h2><div class="pick count" role="radiogroup" aria-label="Players">${[2, 3, 4].map(k => `<button role="radio" aria-checked="${seats === k}" data-seats="${k}">${k}</button>`).join('')}</div><h2>Choose decks</h2>${[...Array(seats)].map((_, i) => `<label class="seat">Player ${i + 1}<select data-seat="${i}">${D.map(d => `<option value="${esc(d.id)}" ${seat[i] === d.id ? 'selected' : ''}>${esc(d.name)}${d.mine ? '' : ' (borrowed)'}</option>`).join('')}</select></label>`).join('')}<p>Games with friends don’t earn coins.</p>`}<button class="go wide" data-begin="${mode}">Start</button></section>`);
  $$('[data-seat]').forEach(x => x.onchange = () => seat[x.dataset.seat] = x.value);
}
/** Computer rivals: a different family each, named after their Dreamer. */
const foes = (n, mine) => { const f = FAMS.slice().sort(() => Math.random() - .5).sort((a, b) => (a === mine) - (b === mine)).slice(0, n); return f.map(k => { const D = (Math.random() < .5 ? STARTERS : SECONDS)[k], own = DREAMERS.filter(d => d.fam === k); return { dreamer: Math.random() < .6 ? CARD[D.dreamer] : own[(Math.random() * own.length) | 0], cards: D.cards.map(i => Math.random() < .12 ? { ...CARD[i], moon: true } : CARD[i]), hours: D.hours }; }); }; // rivals own a few shiny cards too
function begin(mode) {
  const get = id => allDecks().find(d => d.id === id);
  if (mode === 'ai') { const d = get(picks.a), n = S.rivals; if (d.mine) S.active = d.id; save(); last = () => { const F = foes(n, mainFam(d.cards)); Game.start({ decks: [real(d), ...F], mode, level: S.level, names: ['You', ...F.map(x => x.dreamer.name)] }, exit); }; }
  else { const D = seat.slice(0, seats).map(get); last = () => Game.start({ decks: D.map(real), mode, names: D.map((_, i) => 'Player ' + (i + 1)) }, exit); }
  last();
}
function duel() {
  const n = S.rivals; last = () => { const two = () => [...openPack(Math.random), ...openPack(Math.random)], D = DREAMERS.slice().sort(() => Math.random() - .5), m = two(), full = (p, i) => ({ dreamer: D[i], cards: p.map(x => ({ ...CARD[x.id], moon: x.moonlit })), hours: DUEL_HOURS });
    reveal(m.map(x => ({ ...x, back: 0 })), null, () => Game.start({ decks: [full(m, 0), ...[...Array(n)].map((_, i) => full(two(), i + 1))], mode: 'ai', level: S.level, names: ['You', ...D.slice(1, n + 1).map(d => d.name)], kind: 'duel' }, exit)); };
  last();
}

// ---------- opening packs ----------
function reveal(p, to, then) {
  const o = p.slice().sort((a, b) => a.moonlit - b.moonlit || 'curt'.indexOf(CARD[a.id].r) - 'curt'.indexOf(CARD[b.id].r)); let left = o.length;
  view(`<header class="bar"><h1>${then ? 'Your deck for this duel' : 'Tap to turn them over'}</h1></header><section class="pad"><div class="grid pull">${o.map((x, i) => `<button data-i="${i}" aria-label="Face-down card">${back()}</button>`).join('')}</div><button class="go wide" id="rv">Turn them all over</button></section>`);
  const flip = b => { const x = o[b.dataset.i], c = CARD[x.id]; if (b.dataset.up) return showCard(c, { moon: x.moonlit, note: '' }); b.dataset.up = 1; left--; b.classList.add('up'); b.setAttribute('aria-label', label(c));
    b.innerHTML = card(c, { moon: x.moonlit }) + `<small>${then ? '' : x.back ? `${icon.coin}+${x.back}` : x.fresh ? x.moonlit ? 'New and shiny' : 'New' : x.art ? 'Now shiny' : 'Second copy'}</small>`; if (!left) $('#rv').textContent = then ? 'Play' : 'Done'; };
  $('.pull').onclick = e => { const b = e.target.closest('button'); if (b) flip(b); };
  $('#rv').onclick = () => { if (left) $$('.pull button:not([data-up])').forEach((b, i) => setTimeout(() => b.dataset.up || flip(b), i * 60)); else then ? then() : go[to](); };
}

// ---------- collection and decks ----------
let fam = 'all';
const tabs = () => `<div class="tabs" role="group" aria-label="Family">${['all', ...FAMS, 'any'].map(f => `<button data-fam="${f}" aria-pressed="${fam === f}">${f === 'all' ? 'All' : FAMILIES[f].name}</button>`).join('')}</div>`;
const shown = (d = true) => [...(d ? DREAMERS : []), ...CARDS].filter(c => fam === 'all' || c.fam === fam).sort((a, b) => (b.type === 'dreamer') - (a.type === 'dreamer') || (fam === 'all' ? 0 : a.h - b.h));
function collection(keep) {
  const y = scrollY, [a, b] = progress(), sx = $('.tabs')?.scrollLeft || 0;
  view(`${top('Cards and decks')}<section class="pad"><h2>My decks</h2><div class="decks">${S.decks.map(d => `<button class="fam ${mainFam(d.cards)}" data-edit="${esc(d.id)}"><span class="pic">${face(mainFam(d.cards))}</span><span><b>${esc(d.name)}</b>${deckIssues(d)[0] || 'Ready to play'}</span></button>`).join('')}<button data-edit="new">Make a new deck</button></div><h2>${a} of ${b} cards</h2>${tabs()}<div class="grid">${shown().map(c => { const n = owned(c.id); return `<button data-card="${c.id}" class="${n ? '' : 'none'}" aria-label="${esc(label(c))} You have ${n}.">${card(c, { moon: isMoon(c.id) })}<small>${n ? `Have ${n}` : `${icon.coin}${RARITY[c.r].cost}`}</small></button>`; }).join('')}</div></section>`);
  if (keep) { scrollTo(0, y); $('.tabs').scrollLeft = sx; }
}
async function look(id) {
  const c = CARD[id], n = owned(id), cost = RARITY[c.r].cost, sc = shineCost(id);
  const v = await showCard(c, { moon: isMoon(id), note: c.type === 'dreamer' ? n ? 'Yours' : 'Not yours yet' : `You have ${n} of ${maxOf(id)}`, more: n < maxOf(id) ? `<button class="go" data-v="buy" ${S.coins < cost ? 'disabled' : ''}>Get ${n ? 'another' : 'this card'} for ${cost} coins</button>` : sc ? `<button class="go" data-v="shine" ${S.coins < sc ? 'disabled' : ''}>Make it shiny for ${sc} coins</button>` : '' });
  if (v === 'shine' && shine(id)) { collection(true); return look(id); }
  if (v === 'buy' && buyCard(id)) { toast(`${c.name} is yours.`); collection(true); }
}
let D = null;
function edit(id) {
  if (id === 'new') { D = { id: 'd' + Date.now(), name: 'Deck ' + (S.decks.length + 1), dreamer: DREAMERS.find(d => owned(d.id))?.id || null, cards: [], hours: HOURS }; S.decks.push(D); save(); } else D = S.decks.find(d => d.id === id);
  if (D) builder();
}
function builder(keep) {
  const y = scrollY, sx = $('.tabs')?.scrollLeft || 0, cnt = id => D.cards.filter(x => x === id).length, iss = deckIssues(D), curve = [1, 2, 3, 4, 5, 6, 7].map(h => D.cards.filter(i => CARD[i].h === h).length), mx = Math.max(4, ...curve), all = D.cards.length + D.hours, full = all >= DECK_SIZE, sp = D.cards.filter(i => CARD[i].type === 'time').length, T = D.hours + sp;
  const list = shown(false).filter(c => owned(c.id));
  view(`${top('Edit deck', 'cards', false)}<section class="pad build"><label for="dname">Name</label><input id="dname" maxlength="24" value="${esc(D.name)}">
    <div class="sum"><div><b class="big">${all}<i>/${DECK_SIZE}</i></b><p>${iss.join(' ') || 'Ready to play.'}</p></div><div class="curve" role="img" aria-label="Cards by hours: ${curve.map((n, i) => `${i + 1}h ${n}`).join(', ')}">${curve.map((n, i) => `<span><u style="height:${n / mx * 100}%"></u>${i + 1}h</span>`).join('')}</div></div>
    <div class="two"><button data-b="fill" ${full ? 'disabled' : ''}>Fill it for me</button><button data-b="del">Delete deck</button></div><h2>Time cards</h2><div class="hrs"><span class="mini">${card(CARD['quiet-hour'])}</span><div><p><b>Quiet Hours</b> are free. Choose how many go in your ${DECK_SIZE}.</p><div class="step"><button data-b="hless" ${D.hours ? '' : 'disabled'} aria-label="One Quiet Hour fewer">−</button><b>${D.hours}</b><button data-b="hmore" ${full ? 'disabled' : ''} aria-label="One more Quiet Hour">+</button></div></div></div><p class="free ${T < FEW || T > MANY ? 'odd' : ''}">${sp ? `${T} Time cards with your other ${sp}. ` : ''}${T < FEW ? `Risky. With so few, you’ll often be stuck for hours. Most decks want ${FEW} to ${MANY}.` : T > MANY ? `That’s a lot. You may run out of things to do with them. Most decks want ${FEW} to ${MANY}.` : `Most decks want ${FEW} to ${MANY}. Fewer if your cards are cheap, more if they’re big.`}</p><h2>Dreamer</h2><div class="dreamers">${DREAMERS.filter(d => owned(d.id)).map(d => `<button data-dreamer="${d.id}" aria-pressed="${D.dreamer === d.id}" aria-label="${esc(label(d))}">${card(d)}</button>`).join('')}</div><p>${D.dreamer ? `<b>${CARD[D.dreamer].name}.</b> ${ruleHTML(CARD[D.dreamer])}` : 'Every deck needs a leader.'}</p><h2>Cards</h2>${tabs()}
    <div class="grid">${list.map(c => { const n = cnt(c.id); return `<div class="cell ${n ? 'in' : ''}"><button data-peek="${c.id}" aria-label="${esc(label(c))}">${card(c, { moon: isMoon(c.id) })}</button><div class="step"><button data-b="less" data-id="${c.id}" ${n ? '' : 'disabled'} aria-label="Remove ${c.name}">−</button><b>${n}/${owned(c.id)}</b><button data-b="more" data-id="${c.id}" ${n >= owned(c.id) || full ? 'disabled' : ''} aria-label="Add ${c.name}">+</button></div></div>`; }).join('') || '<p>You don’t have any of these yet.</p>'}</div></section>`);
  if (keep) { scrollTo(0, y); $('.tabs').scrollLeft = sx; }
  $('#dname').oninput = e => { D.name = e.target.value.trim() || 'Deck'; save(); };
}
async function build(b, id) {
  if (b === 'more') D.cards.push(id); if (b === 'less') D.cards.splice(D.cards.indexOf(id), 1); if (b === 'hmore') D.hours++; if (b === 'hless') D.hours--;
  if (b === 'del') { if (await sheet(`<h2>Delete ${esc(D.name)}?</h2><p>You keep all the cards.</p><button class="go" data-v="y">Delete deck</button><button class="ghost" data-v="n">Keep it</button>`, { cls: 'mid' }) !== 'y') return; S.decks = S.decks.filter(d => d !== D); save(); return collection(); }
  if (b === 'fill') { // the two families you're using (or own most of), spread across the hours
    const own = {}; for (const c of CARDS) if (c.fam !== 'any') own[c.fam] = (own[c.fam] || 0) + owned(c.id);
    const used = [...new Set([...(D.dreamer ? [D.dreamer] : []), ...D.cards].map(i => CARD[i].fam).filter(f => f !== 'any'))]; for (const f of Object.keys(own).sort((a, b) => own[b] - own[a])) if (used.length < 2 && !used.includes(f)) used.push(f);
    const want = { 1: 5, 2: 8, 3: 6, 4: 5, 5: 3, 6: 2, 7: 1 };
    while (D.cards.length + D.hours < DECK_SIZE) { const n = h => D.cards.filter(i => CARD[i].h === h).length, pool = CARDS.filter(c => c.type !== 'time' && (c.fam === 'any' || used.includes(c.fam)) && D.cards.filter(i => i === c.id).length < owned(c.id)); if (!pool.length) break;
      pool.sort((a, b) => (want[b.h] - n(b.h)) / want[b.h] - (want[a.h] - n(a.h)) / want[a.h] || (a.fam !== used[0]) - (b.fam !== used[0])); D.cards.push(pool[0].id); }
    if (D.cards.length + D.hours < DECK_SIZE) toast('You need a few more cards to fill it. Open some packs.');
  }
  save(); builder(true);
}

// ---------- rules ----------
const rulesHTML = () => `<h3>The goal</h3><p>Everyone starts with 20 lanterns, or 25 each with three players and 30 with four. Raid your rivals to put theirs out. If all your lanterns are out, you’re out of the game. <b>The last one still glowing wins.</b></p>
  <div class="demo">${card(CARD['stairwell-ghost'], { size: 'big' })}<p><b>Folk</b> have a day side and a night side. The number is their <b>Glow</b>, how strong they are. The <b>sun</b> row counts by day and the <b>moon</b> row counts at night. The clock shows the cost in <b>hours</b>.</p></div>
  <h3>Your turn</h3><dl><dt>1. Ready your board</dt><dd>All your Folk are ready again, your hours and your Dreamer come back, and you draw two cards.</dd><dt>2. Add an hour</dt><dd>Once a turn, play a Time card. If you don’t have one, you can put any other card face down as an hour instead, but it doesn’t give you its hour until your next turn.</dd><dt>3. Play cards</dt><dd>Play as many as you have hours for. You get one hour a turn from each Time card. You can have six Folk and four Keepsakes, each with their own spaces. Little Moths don’t take up a space, so there’s no limit on those.</dd><dt>4. Raid</dt><dd>Once a turn, send any number of ready Folk. They can all go to one rival, or to different ones, but everyone sets off at once. New Folk have to wait until your next turn. You can play more cards afterwards.</dd><dt>5. Use your Dreamer</dt><dd>It costs the hours on it. You can use it once a round, at any time, so it doesn’t have to be on your own turn.</dd><dt>6. End your turn</dt><dd>If you have more than seven cards in hand, choose which to discard until you have seven. You can hold as many as you like during your turn. Some cards let you keep more.</dd></dl><p>Hours you don’t spend stay with you until your next turn, so you can play Surprises or use your Dreamer while it’s someone else’s turn.</p>
  <h3>Your Dreamer</h3><p>It works <b>once a round, at any time</b>, and comes back when your next turn starts. On somebody else’s turn you can use it:</p><dl><dt>In between</dt><dd>Whenever nothing else is happening. On this phone, tap your Dreamer on a rival’s turn. If you’re passing the phone round, tap the Dreamer of whoever wants to use theirs.</dd><dt>When you’re raided</dt><dd>Before you choose who blocks, or just before the fight.</dd><dt>As an answer</dt><dd>When a card affects you, just like a Surprise.</dd></dl>
  <h3>Raids</h3><dl><dt>1. Send</dt><dd>Say who goes, and who each of them is raiding. They’re tired until your next turn.</dd><dt>2. Block</dt><dd>Each player being raided chooses who blocks whom, in turn order. You can only block raiders coming for you. Two or more can block one raider together. Tired Folk can’t block, but new ones can. Once a raider is blocked it stays blocked, even if its blocker leaves before the fight.</dd><dt>3. Surprise</dt><dd>Everyone in the raid can play Surprises or use their Dreamer. The raider goes first, then it goes round until nobody wants to play another.</dd><dt>4. Fight</dt><dd>Everyone fights at once. If the blockers’ Glow adds up to the raider’s Glow or more, the raider is beaten. The raider beats its blockers too, weakest first, for as far as its Glow goes. Anyone beaten goes to the discards. Equal Glow beats both.</dd><dt>5. Lanterns</dt><dd>Each raider nobody blocked puts out lanterns equal to its Glow.</dd></dl>
  <h3>Day and night</h3><p>The game starts by day. Once everybody has had a turn, night falls, and after the next round day breaks. Every Folk turns over to match. Some cards change the sky sooner. Some turn one Folk over by itself, until the sky next changes.</p>
  <p>Only the side that’s up counts. If a Folk arrives at night, it only does what its moon row says.</p>
  <h3>Answering with Surprises</h3><p>When somebody plays a card or uses their Dreamer, it doesn’t happen straight away. First, anyone it affects can answer with a Surprise or their Dreamer.</p><dl><dt>Newest first</dt><dd>An answer happens before the card it answers. Answers can be answered too. When nobody wants to add another, they all happen, newest first.</dd><dt>It does all it says</dt><dd>Only players a card affects can answer it, but the answer works on everyone it says. If one player turns it to day, everybody’s Folk turn over, in every fight.</dd><dt>Then look again</dt><dd>When a card’s turn comes, it goes by how things are now. If the Folk it chose has gone, or has too much Glow, it does nothing to them. It’s still used up.</dd><dt>For example</dt><dd>A rival beats everyone with 2 Glow or less. You answer with Lights Out. Night falls first, so your Folk who glow brighter at night are safe.</dd></dl><p>You can’t answer a Time card or a card put down as an hour. On this phone, you’re only asked when you have a Surprise you can use, or your Dreamer could change what happens, and the card does something to your Folk, your hand, the sky or your raid.</p>
  <h3>What happens first</h3><dl><dt>On one card</dt><dd>Do what it says from left to right.</dd><dt>Beating lots at once</dt><dd>Check everyone’s Glow first, then beat them all together.</dd><dt>When the sky changes</dt><dd>All the Folk turn over. Then everything that happens when they fall asleep or wake up, starting with the player whose turn it is. Then Keepsakes and Alarms, in the same order.</dd><dt>After a fight</dt><dd>Folk are beaten first, and do anything they do when they’re beaten. Then lanterns go out.</dd><dt>When somebody is out</dt><dd>All their cards leave the table.</dd></dl>
  <h3>Running out of cards</h3><p>When your deck is empty you can’t light lanterns any more, and you lose three for each card you can’t draw.</p>
  <h3>Three ways to play each family</h3><dl><dt>Lamplighters</dt><dd>Light lanterns to make your team stronger, or burn everybody else’s out without raiding. Or stay ahead with the most lanterns and let the Fair reward you for it.</dd><dt>Sleepwalkers</dt><dd>Wait for night with giants, or get something every time your Folk turn over. Or let your Folk be beaten and bring them back.</dd><dt>Clockmenders</dt><dd>Save up for big machines and extra raids, or build a deck of Alarms. Or pile up hours and catch rivals while they’re tired.</dd><dt>Mothkin</dt><dd>Fill your home with moths, or fly past everyone and steal lanterns. Or feed your moths to something hungry.</dd></dl>
  <h3>On this phone</h3><p>Everyone’s cards lie on the table with their words showing. <b>Hold a finger on any card</b> to read it up close, whoever it belongs to. Tap a pile of Time cards or discards to look through it. If the table is full, slide it up and down.</p><h3>Kinds of card</h3><dl><dt>Folk</dt><dd>Your team. They stay until they’re beaten.</dd><dt>Time</dt><dd>One hour, every turn. Quiet Hours are free, and you choose how many go in your deck.</dd><dt>Moment</dt><dd>Happens once. Surprises count as Moments.</dd><dt>Surprise</dt><dd>${WORDS.Surprise}</dd><dt>Keepsake</dt><dd>Stays and keeps helping. They have their own row, with four spaces.</dd><dt>Alarm</dt><dd>Goes off when night next falls or day next breaks, whichever it says.</dd><dt>Dreamer</dt><dd>Your leader. One for each deck.</dd></dl>
  <h3>How rare is it?</h3><p>Look at the border. <b>Common</b> is dark, <b>uncommon</b> is silver, <b>rare</b> is gold and a <b>Tall Tale</b> is ruby with a star. Tall Tales each bend one rule. They’re stranger, not stronger, and you can only have one copy of each in a deck.</p><p><b>Shiny</b> cards have a rainbow border and foil over the picture. Every pack has one, and you can make a card you own shiny with coins. They play exactly the same.</p>
  <h3>Words on cards</h3><dl class="kws">${Object.entries(WORDS).filter(([k]) => k !== 'Surprise').map(([k, t]) => `<dt>${icon[k.toLowerCase()]}${k}</dt><dd>${t}</dd>`).join('')}<dt>Little Moth</dt><dd>A tiny Folk with 1 Glow and Flutter. It doesn’t take up a space. It isn’t a card, so it’s gone for good when it’s beaten.</dd></dl>
  <h3>When cards do things</h3><dl><dt>Arrives</dt><dd>When you play it.</dd><dt>Rested</dt><dd>The opposite of tired. Folk that have just arrived are rested, but can’t raid yet.</dd><dt>Once a round</dt><dd>At any time, when you pay its hours. Then not again until your next turn starts.</dd><dt>Each turn</dt><dd>At the start of your own turn, after you draw.</dd><dt>Nightfall, Daybreak</dt><dd>Every time the sky changes that way. “Next” means just once.</dd><dt>Falls asleep, wakes up</dt><dd>When it turns over to its moon side, or back to its sun side.</dd><dt>Raids, blocks</dt><dd>As soon as you send it, or choose it to block. This happens before anyone fights.</dd><dt>Gets through</dt><dd>When nobody blocked it and it puts out lanterns.</dd><dt>Beaten</dt><dd>When it goes to the discards from the table.</dd><dt>This turn</dt><dd>Until the turn that’s happening now ends, whoever’s it is.</dd><dt>Until after their next turn</dt><dd>It stays tired when their turn starts, so it misses that whole turn.</dd><dt>The last Folk you lost</dt><dd>The newest Folk in your discards, however it got there.</dd><dt>For good</dt><dd>Glow that lasts until that Folk leaves the table. A green bead shows how much.</dd></dl>
  <h3>Your deck</h3><p>A Dreamer and ${DECK_SIZE} cards. You choose how many are Quiet Hours: ${FEW} to ${MANY} Time cards suits most decks. Of everything else, you can have two of each card at most (one of each Tall Tale), from up to two families plus Neutral. Your Dreamer’s family counts.</p>
  <h3>Starting a game</h3><p>Everyone shuffles and draws six cards. If you don’t like your hand, shuffle it back in and draw a new one with <b>one card less</b>. You can keep doing that until you have one card. The player who goes first decides first.</p><p>Going first is an advantage, so two things even it out, however many of you are playing:</p><dl><dt>No first draw</dt><dd>Nobody draws cards on their first turn.</dd><dt>An hour ahead</dt><dd>Once all the hands are settled and before the first turn, everyone except the first player can put one Time card from their hand into play. They can still add an hour on their first turn as usual.</dd></dl><p>Everyone always has the same number of lanterns and cards.</p>
  <h3>With paper cards</h3><p>It’s the same game. Put Time cards in a row and turn them sideways as you spend them. Turn Folk sideways when they’re tired. If a card tires one until after their next turn, leave it sideways when the others turn back. Keep a card in the middle to show day or night, and everyone’s Folk follow it. If something turns one Folk over by itself, put a coin on it until the sky next changes. Use beads for lanterns and Little Moths, and put one on a Folk for each Glow it has gained for good.</p>`;

app.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || b.disabled || $('.game')) return; const d = b.dataset;
  if (d.go) return go[d.go]();
  if (d.starter) { chooseStarter(d.starter); picks = {}; return go.learn(); }
  if (d.level) { S.level = d.level; save(); $$('[data-level]').forEach(x => x.setAttribute('aria-checked', x === b)); return; }
  if (d.rivals) { S.rivals = +d.rivals; save(); $$('[data-rivals]').forEach(x => x.setAttribute('aria-checked', x === b)); return; }
  if (d.seats) { seats = +d.seats; return setup('pass'); } if (d.dreamer) { D.dreamer = d.dreamer; save(); return builder(true); }
  if (d.deck) { picks[d.deck] = d.id; $$(`[data-deck="${d.deck}"]`).forEach(x => x.setAttribute('aria-checked', x === b)); return; }
  if (d.begin) return begin(d.begin); if (d.duel) return duel(); if (d.card) return look(d.card); if (d.edit) return edit(d.edit); if (d.peek) return showCard(CARD[d.peek], { moon: isMoon(d.peek) });
  if (d.b) return build(d.b, d.id); if (d.fam) { fam = d.fam; return $('.build') ? builder(true) : collection(true); }
});
go.home();
Cloud.start({ redraw: go.home, idle: () => !!$('.page.home') && !$('.veil') && !$('.game'), status: () => { const o = $('#cloud'); if (o) o.textContent = S.started ? SAVED[Cloud.state][0] : Cloud.state === 'wait' ? 'Checking your Claude account for saved cards…' : ''; } });
