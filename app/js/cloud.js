// Keeps a copy of the player's save in their Claude account, so it follows them to any device they're signed in on.
// The save on this device always comes first: the game works the same signed out, offline or on another website.
// Two devices never overwrite each other. Every copy has a stamp, and we only replace the one we last saw. If both have changed, they're combined.
import { S, putSave, combine, tidy, onSave, RULES } from './store.js';
const KEY = 'lull.cloud.v1', SLOW = 10000;
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* full or blocked */ } };
const text = () => JSON.stringify(S);
// m: whose copy we last saw (uid), its stamp (rev), what it held (base), and what we were in the middle of sending (sent)
let m = read(KEY) || {}, doc = null, seen = false, next = null, busy = false, timer = 0, tries = 0, show = () => {};
/** off: only on this device. wait: looking. ok: saved. busy: about to save. late: can't reach it just now. full: no room. new: another device has a newer game. */
export let state = 'off';
const set = v => { if (state !== v) { state = v; show(); } };
const keep = () => write(KEY, m), changed = () => S.started && text() !== m.base;

/** Looks for the account's copy. `redraw` runs when there's something new to show, `idle` says whether it's safe to swap the cards now. */
export async function start({ redraw, idle, status }) {
  show = status; const use = globalThis.claude?.use; if (!use) return; set('wait'); const late = setTimeout(() => { if (state === 'wait') set('late'); }, SLOW);
  try {
    const [db, user] = await Promise.all([use('db'), use('user')]), uid = await user?.id(); if (!db || !uid) { clearTimeout(late); return set('off'); }
    if (m.uid && m.uid !== uid) swapPlayer(uid); m.uid = uid; keep(); doc = db.doc(`data/users/${uid}/save`);
    onSave(() => { if (seen) { if (changed()) set('busy'); push(1500); } });
    document.addEventListener('visibilitychange', () => { if (document.hidden) push(0); });
    listen(late, () => { if (next && idle()) redraw(); }); setInterval(() => { if (next && idle()) redraw(); }, 3000);
  } catch { clearTimeout(late); set('off'); }
}
function listen(late, ready) {
  doc.onSnapshot(s => { if (s.metadata.fromCache || s.metadata.hasPendingWrites) return; clearTimeout(late); look(s); ready(); },
    e => { clearTimeout(late); if (e.code === 'unavailable') { set('late'); setTimeout(() => listen(0, ready), 30000); } else { seen = false; set('off'); } });
}
/** Someone else is signed in on this device now: put the last player's cards aside until they're back. */
function swapPlayer(uid) {
  write(`${KEY}.${m.uid}`, { m, s: S }); const x = read(`${KEY}.${uid}`); if (x?.s) { putSave(x.s); m = x.m; } else m = { guest: true };
}
/** Compares the account's copy with the one we last saw. */
function look(s) {
  const r = s.exists ? s.data() : null; seen = true;
  if (r && m.sent?.rev === r.rev) { m = { uid: m.uid, rev: r.rev, base: m.sent.base }; keep(); } // it was ours, even if we never heard back
  else if (r && m.sent && m.sent.rev === r.from) { m = { uid: m.uid, rev: r.from, base: m.sent.base }; keep(); } // ours arrived, and another device has built on it
  next = r && r.rev !== m.rev ? r : null; if (!r) { m = { uid: m.uid, sent: m.sent }; keep(); }
  if (next) return; if (changed()) { set('busy'); push(0); } else set('ok');
}
/** Brings in what another device saved. Only call it when no match or deck is open. Returns what happened, to tell the player. */
export function settle() {
  if (!next) return ''; const r = next; let x; try { x = JSON.parse(r.save); } catch { x = null; }
  if (!x || x.v !== 2 || x.rules > RULES) { next = null; seen = false; set('new'); return ''; } // never replace what we can't read
  const was = S.started, theirs = tidy(x), alone = !was || m.guest || m.base && !changed(); next = null;
  putSave(alone ? theirs : combine(S, m.base ? JSON.parse(m.base) : null, theirs)); m = { uid: m.uid, rev: r.rev, base: JSON.stringify(theirs) }; keep();
  if (changed()) { set('busy'); push(0); } else set('ok');
  return !was ? 'back' : alone ? '' : 'both';
}
function push(ms) { clearTimeout(timer); timer = setTimeout(send, ms); }
async function send() {
  if (busy || !seen || next || !changed()) return; busy = true; let again = 0;
  try {
    const now = await doc.get(); if (now.metadata.fromCache) throw { code: 'unavailable' };
    if ((now.exists ? now.data().rev : undefined) !== m.rev) look(now);
    else {
      const base = text(), rev = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); m.sent = { rev, base }; keep();
      await doc.set({ v: 1, rev, from: m.rev ?? null, at: Date.now(), save: base }); if (m.sent?.rev === rev || m.rev === rev) { m = { uid: m.uid, rev, base }; keep(); } tries = 0; if (changed()) again = 1500; else if (!next) set('ok');
    }
  } catch (e) {
    if (e?.code === 'unavailable' || e?.code === 'resource_exhausted') { set('late'); again = Math.min(60000, 3000 * 2 ** tries++) + Math.random() * 1000; }
    else if (e?.code === 'quota_exceeded') set('full'); else { seen = false; set('off'); } // this person can't save here
  }
  busy = false; if (again) push(again);
}
