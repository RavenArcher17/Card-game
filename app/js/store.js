// Everything the player keeps: coins, cards, decks. Coins are only ever earned by playing; there is no way to buy them.
import { CARD, CARDS, RARITY, STARTERS, FAMILIES, MAX_COPIES, openPack } from './cards.js';
const KEY = 'lull.save.v1', GAME = 'lull.game.v1';
export const PACK_PRICE = 100, LOSS_COINS = 20;
const blank = () => ({ v: 1, coins: 0, packs: 0, own: {}, moon: {}, decks: [], active: null, wins: 0, games: 0, tips: {}, learned: 0, auto: false, level: 'easy', started: false });
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const write = (k, v) => { try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); return true; } catch { return false; } };
export let S = clean(read(KEY));
function clean(x) { // tolerate old or damaged saves: unknown cards are dropped, never fatal
  const s = { ...blank(), ...(x && typeof x === 'object' ? x : {}) }, num = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  for (const k of ['coins', 'packs', 'wins', 'games']) s[k] = num(s[k]);
  s.own = Object.fromEntries(Object.entries(s.own || {}).filter(([k]) => CARD[k]).map(([k, v]) => [k, Math.min(MAX_COPIES, num(v))]));
  s.moon = Object.fromEntries(Object.entries(s.moon || {}).filter(([k, v]) => CARD[k] && v));
  s.decks = (Array.isArray(s.decks) ? s.decks : []).filter(d => d && Array.isArray(d.cards)).map((d, i) => ({ id: String(d.id || 'd' + i), name: String(d.name || 'Deck').slice(0, 24), cards: d.cards.filter(c => CARD[c]) }));
  s.tips = s.tips && typeof s.tips === 'object' ? s.tips : {};
  return s;
}
export const save = () => write(KEY, S);
export const saveGame = g => write(GAME, g);
export const loadGame = () => read(GAME);
export const owned = id => S.own[id] || 0;

export function chooseStarter(fam) {
  for (const id of STARTERS[fam]) S.own[id] = Math.min(MAX_COPIES, owned(id) + 1);
  S.decks.push({ id: 'd' + Date.now(), name: 'My ' + FAMILIES[fam].name, cards: STARTERS[fam].slice() });
  S.active = S.decks[0].id; S.packs += 2; S.started = true; save();
}
/** Opens one pack. Returns the cards with what happened to each: new, copy, or swapped for coins. */
export function buyPack() {
  if (S.packs > 0) S.packs--; else if (S.coins >= PACK_PRICE) S.coins -= PACK_PRICE; else return null;
  const out = openPack(Math.random).map(x => {
    const fresh = !owned(x.id), art = x.moonlit && !S.moon[x.id]; if (x.moonlit) S.moon[x.id] = 1;
    if (owned(x.id) < MAX_COPIES) { S.own[x.id] = owned(x.id) + 1; return { ...x, fresh, art, back: 0 }; }
    const back = RARITY[CARD[x.id].r].back; S.coins += back; return { ...x, fresh, art, back };
  });
  save(); return out;
}
export function buyCard(id) { const p = RARITY[CARD[id].r].cost; if (S.coins < p || owned(id) >= MAX_COPIES) return false; S.coins -= p; S.own[id] = owned(id) + 1; save(); return true; }
export function reward(coins, won) { S.coins += coins; S.games++; if (won) S.wins++; save(); }
export const progress = () => [CARDS.filter(c => owned(c.id)).length, CARDS.length];
export const exportCode = () => btoa(unescape(encodeURIComponent(JSON.stringify(S))));
export function importCode(t) { try { const x = JSON.parse(decodeURIComponent(escape(atob(t.trim())))); if (!x || x.v !== 1) return false; S = clean(x); save(); return true; } catch { return false; } }
