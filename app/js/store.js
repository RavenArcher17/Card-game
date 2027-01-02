// Everything the player keeps: coins, cards, decks. Coins are only ever earned by playing; there is no way to buy them.
import { ALL, CARD, CARDS, DREAMERS, RARITY, STARTERS, FAMILIES, DECK_SIZE, HOURS, MAX_COPIES, maxCopies, openPack } from './cards.js';
const KEY = 'lull.save.v1', GAME = 'lull.game.v1';
export const PACK_PRICE = 100, LOSS_COINS = 20, RULES = 9;
/** Cards added in rules 6. Everyone who was already playing gets two of each. */
const NEW = ['chimney-sweep', 'hot-bulb', 'dream-catcher', 'big-sneeze', 'fire-drill', 'clockwork-butler'];
const blank = () => ({ v: 2, coins: 0, packs: 0, own: {}, moon: {}, decks: [], active: null, wins: 0, games: 0, tips: {}, learned: 0, auto: false, level: 'easy', rivals: 1, started: false, news: 0, rules: 0, gift: 0 });
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); return true; } catch { return false; } };
export let S = clean(read(KEY));
function clean(x) { // tolerate old or damaged saves: unknown cards are dropped, never fatal
  const s = { ...blank(), ...(x && typeof x === 'object' ? x : {}) }, num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  for (const k of ['coins', 'packs', 'wins', 'games']) s[k] = num(s[k]);
  s.own = Object.fromEntries(Object.entries(s.own || {}).filter(([k]) => CARD[k]).map(([k, v]) => [k, Math.min(CARD[k].r === 't' ? 1 : MAX_COPIES, num(v))]));
  s.moon = Object.fromEntries(Object.entries(s.moon || {}).filter(([k, v]) => CARD[k] && v));
  s.decks = (Array.isArray(s.decks) ? s.decks : []).filter(d => d && Array.isArray(d.cards)).map((d, i) => ({ id: String(d.id || 'd' + i), name: String(d.name || 'Deck').slice(0, 24), dreamer: CARD[d.dreamer]?.type === 'dreamer' ? d.dreamer : null, cards: d.cards.filter(c => CARD[c] && CARD[c].type !== 'dreamer'), hours: Number.isInteger(d.hours) && d.hours >= 0 && d.hours <= DECK_SIZE ? d.hours : HOURS }));
  if (s.v !== 2) convert(s); if (s.rules === 7 || s.rules === 8) { if (s.started) s.news ||= s.rules - 2; s.rules = RULES; } /* 7: Surprises became answers, and raids can split. 8: Dreamers work at any time */ if (s.rules !== RULES) { if (s.started) { if (s.rules < 5) grow(s); if (s.rules < 6) for (const id of NEW) s.own[id] = MAX_COPIES;
    for (const f of new Set(DREAMERS.filter(c => s.own[c.id]).map(c => c.fam))) for (const c of DREAMERS) if (c.fam === f) s.own[c.id] = 1; s.packs += 10; // the set has doubled
    if (s.rules === 6) s.news ||= 4; else if (s.rules === 5) s.news = s.news && s.news < 3 ? s.news : 3; else if (s.rules === 4) s.news = 2; else { s.news = 1; s.learned = 0; } } s.rules = RULES; } // say once what has changed
  s.rivals = [1, 2, 3].includes(s.rivals) ? s.rivals : 1;
  s.tips = s.tips && typeof s.tips === 'object' ? s.tips : {};
  return s;
}
/** Decks used to be 24 cards and 16 hours. Finished ones get six more cards, free to keep, so they're still ready to play. */
function grow(s) {
  for (const d of s.decks) { if (d.cards.length !== 24) continue; const f = mainFam(d.cards), n = id => d.cards.filter(x => x === id).length;
    for (const id of STARTERS[f === 'any' ? CARD[d.dreamer]?.fam || 'lamp' : f].cards.slice().reverse()) if (d.cards.length + d.hours < DECK_SIZE && n(id) < MAX_COPIES && (f !== 'any' || CARD[id].fam === 'any' || d.dreamer)) { d.cards.push(id); s.own[id] = Math.max(s.own[id] || 0, n(id)); } }
}
export function mainFam(ids) { const n = {}; ids.forEach(i => { const f = CARD[i].fam; if (f !== 'any') n[f] = (n[f] || 0) + 1; }); return Object.keys(n).sort((a, b) => n[b] - n[a])[0] || 'any'; }
// A save from the first version of the game: keep everything, give each old deck a Dreamer, and add the new starter deck for the family they play.
function convert(s) {
  s.v = 2; if (!s.started) return; const fams = new Set();
  for (const d of s.decks) { const f = mainFam(d.cards); if (f !== 'any') { fams.add(f); d.dreamer = STARTERS[f].dreamer; for (const id of STARTERS[f].cards) if (d.cards.length < 30 && d.cards.filter(x => x === id).length < MAX_COPIES) { d.cards.push(id); s.own[id] = Math.max(s.own[id] || 0, d.cards.filter(x => x === id).length); } } }
  for (const c of DREAMERS) if (s.own[c.id] > 1) { s.own[c.id] = 1; s.coins += RARITY.r.back; } // some old cards are Dreamers now, and you only need one of each
  const fam = [...fams][0] || 'lamp'; fams.add(fam); for (const f of fams) for (const c of DREAMERS) if (c.fam === f) s.own[c.id] = 1;
  for (const id of STARTERS[fam].cards) s.own[id] = MAX_COPIES;
  const d = { id: 'n' + Date.now(), name: 'New ' + FAMILIES[fam].name, dreamer: STARTERS[fam].dreamer, cards: STARTERS[fam].cards.slice(), hours: STARTERS[fam].hours }; s.decks.unshift(d); s.active = d.id; s.learned = 0; s.news = 1;
}
let told = null; export const onSave = f => { told = f; };
export const save = () => { const ok = write(KEY, S); told?.(); return ok; };
export const tidy = x => clean(x);
export const putSave = x => { S = clean(x); write(KEY, S); };
/** Puts two saves together so nothing is lost. `was` is what they both started from, if we know: then what each has gained or spent since is counted once. */
export function combine(a, was, b) {
  const s = { ...b, ...a }, same = (x, y) => !!x && !!y && JSON.stringify([x.name, x.dreamer, x.cards, x.hours]) === JSON.stringify([y.name, y.dreamer, y.cards, y.hours]), at = (l, id) => l?.decks.find(d => d.id === id);
  for (const k of ['coins', 'packs', 'wins', 'games']) s[k] = was ? Math.max(0, a[k] + b[k] - was[k]) : Math.max(a[k], b[k]);
  s.own = {}; for (const id of new Set([...Object.keys(a.own), ...Object.keys(b.own)])) { const x = a.own[id] || 0, y = b.own[id] || 0; s.own[id] = Math.min(maxCopies(CARD[id]), Math.max(x, y, was ? x + y - (was.own[id] || 0) : 0)); }
  s.moon = { ...b.moon, ...a.moon }; s.tips = { ...b.tips, ...a.tips }; s.learned = Math.max(a.learned, b.learned); s.gift = Math.max(a.gift, b.gift); s.started = a.started || b.started;
  s.decks = []; for (const d of a.decks) { const o = at(b, d.id), w = at(was, d.id);
    if (!o) { if (!same(d, w)) s.decks.push(d); } // the other device deleted it, unless we've changed it since
    else if (same(d, w)) s.decks.push(o); else { s.decks.push(d); if (!same(o, d) && !same(o, w)) s.decks.push({ ...o, id: o.id + 'b', name: (o.name.slice(0, 22) + ' 2') }); } }
  for (const o of b.decks) if (!at(a, o.id) && !same(o, at(was, o.id)) && !s.decks.some(d => same(d, o))) s.decks.push(o);
  if (!s.decks.length) s.decks = a.decks.slice(); if (!at(s, s.active)) s.active = s.decks[0]?.id ?? null; return s;
}
export const saveGame = g => write(GAME, g);
export const loadGame = () => read(GAME);
export const maxOf = id => maxCopies(CARD[id]);
export const owned = id => S.own[id] || 0;

export function chooseStarter(fam) {
  for (const id of STARTERS[fam].cards) S.own[id] = Math.min(MAX_COPIES, owned(id) + 1);
  for (const c of DREAMERS) if (c.fam === fam) S.own[c.id] = 1;
  S.decks.push({ id: 'd' + Date.now(), name: 'My ' + FAMILIES[fam].name, dreamer: STARTERS[fam].dreamer, cards: STARTERS[fam].cards.slice(), hours: STARTERS[fam].hours });
  S.active = S.decks[0].id; S.packs += 4; S.started = true; save();
}
/** Opens one pack. Returns the cards with what happened to each: new, copy, or swapped for coins. */
export function buyPack() {
  if (S.packs > 0) S.packs--; else if (S.coins >= PACK_PRICE) S.coins -= PACK_PRICE; else return null;
  const out = openPack(Math.random).map(x => {
    const fresh = !owned(x.id), art = x.moonlit && !S.moon[x.id]; if (x.moonlit) S.moon[x.id] = 1;
    if (owned(x.id) < maxOf(x.id)) { S.own[x.id] = owned(x.id) + 1; return { ...x, fresh, art, back: 0 }; }
    const back = RARITY[CARD[x.id].r].back; S.coins += back; return { ...x, fresh, art, back };
  });
  save(); return out;
}
export function buyCard(id) { const p = RARITY[CARD[id].r].cost; if (S.coins < p || owned(id) >= maxOf(id)) return false; S.coins -= p; S.own[id] = owned(id) + 1; save(); return true; }
/** Coins to turn a card you own into its shiny version, or 0 if you can't. It only changes how it looks. */
export const shineCost = id => owned(id) && !S.moon[id] ? RARITY[CARD[id].r].cost * 3 : 0;
export function shine(id) { const p = shineCost(id); if (!p || S.coins < p) return false; S.coins -= p; S.moon[id] = 1; save(); return true; }
/** Everyone gets to keep one Tall Tale of their choice, once. */
export function takeGift(id) { if (S.gift || CARD[id]?.r !== 't') return false; S.gift = 1; if (owned(id)) S.coins += RARITY.t.back; else S.own[id] = 1; save(); return true; }
export function reward(coins, won) { S.coins += coins; S.games++; if (won) S.wins++; save(); }
export const progress = () => [ALL.filter(c => owned(c.id)).length, ALL.length];
export const exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function importCode(t) { try { const x = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); if (!x || ![1, 2].includes(x.v)) return false; S = clean(x); save(); return true; } catch { return false; } }
