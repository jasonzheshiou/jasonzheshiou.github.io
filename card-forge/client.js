// Card Forge client: full-screen pixel canvas, fixed-step loop over logic.js, mouse/touch/keys.
import * as L from './logic.js';

const cv = document.getElementById('cv'), ctx2d = cv.getContext('2d');
const startBtn = document.getElementById('start');
const W = 480, H = 270, U = 30, TICK = 1000 / L.meta.tickRate;
const C = { bg: '#181425', ember: '#ff7a1a', steel: '#6ab7d8', gold: '#ffd35c', parch: '#e8d5a3', red: '#e5484d', dark: '#0d0b16', green: '#57c785' };
const debug = new URLSearchParams(location.search).has('debug');
let state = null, selfId = 'player-1', tick = 0, running = false, last = 0, acc = 0, fps = 60, frames = 0, fT = performance.now();
const fx = { float: [], shake: 0, flash: 0, seen: 0, squash: {}, denier: 0 };
// sandboxed frames may refuse localStorage — the game must never depend on it
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* fine */ } } };
let best = Number(store.get('cf.best') || 0);

// ---------- audio (synthesized blips) ----------
let AC = null;
function beep(f, d, type = 'square', v = 0.06) {
  try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); const o = AC.createOscillator(), g = AC.createGain();
    o.type = type; o.frequency.value = f; g.gain.value = v; o.connect(g); g.connect(AC.destination);
    o.start(); g.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d); o.stop(AC.currentTime + d); } catch { /* silent */ }
}
const snd = { feed: () => beep(660, 0.07), order: () => beep(520, 0.06), wrong: () => beep(120, 0.18, 'sawtooth', 0.08), stamp: () => { beep(200, 0.12, 'triangle', 0.1); }, deny: () => { beep(160, 0.09, 'sawtooth'); setTimeout(() => beep(120, 0.12, 'sawtooth'), 110); }, win: () => [440, 550, 660, 880].forEach((f, i) => setTimeout(() => beep(f, 0.16, 'square', 0.07), i * 130)), loss: () => [240, 170, 110].forEach((f, i) => setTimeout(() => beep(f, 0.2, 'sawtooth', 0.08), i * 160)) };

// ---------- layout: one source for draw + hit (world units) ----------
function layout(s) {
  const R = s.room, out = [];
  const card = (id, x, y, w, h, label, sub) => out.push({ id, x, y, w, h, label, sub });
  card('prover', 6.2, 3.0, 3.6, 2.6, 'PYTHON PROVER', R === 1 ? 'the only card that does maths' : 'prover');
  if (R === 1) {
    L.TILES1.forEach((t, i) => card(t, 1.0 + i * 1.62, 5.9, 1.5, 1.5, t, 'bytes'));
    card('browser', 11.2, 3.6, 3.0, 1.9, 'BROWSER "easy way"', 'no maths allowed');
  }
  if (R === 2) (s.r2 && s.r2.deck ? s.r2.deck : []).forEach((f, i) => card(f, 1.1 + (i % 3) * 4.9, 3.0 + Math.floor(i / 3) * 2.6, 4.4, 2.1, f, s.r2.done.includes(f) ? '✓' : 'frame card'));
  if (R === 3) {
    card('c80', 1.4, 5.6, 2.4, 1.6, 'claims 80', 'click then prover'); card('e40', 4.0, 5.6, 2.4, 1.6, 'expected 40', 'click then prover');
    card('stamp', 11.6, 3.2, 3.0, 2.0, 'STAMP', s.r3.proved ? 'A/E 2.00 proved' : 'blank');
    card('shortcut', 11.9, 5.6, 2.4, 1.4, 'just stamp it', 'fast?');
  }
  if (R === 4) { L.SEALS.forEach((sl, i) => card('seal-' + sl, 1.0 + i * 1.9, 5.7, 1.75, 1.7, sl, s.r4.sealed.includes(sl) ? '✓ on' : 'seal')); card('publish', 11.6, 3.4, 3.0, 2.0, 'PUBLISH', 'the gate'); }
  if (R === 5) card('runbutton', 11.4, 3.4, 3.2, 2.2, s.r5.running ? 'running...' : 'RUN', 'freeze the record');
  return out;
}

// ---------- input ----------
function sendAction(a) { if (state && running) state = L.applyAction(state, selfId, a, { tick, now: () => performance.now() }); }
function startGame() {
  if (running) return; running = true; startBtn.classList.add('hide');
  state = L.setup({ tick, now: 0 }, [selfId]); state.best = best;
}
function keyClick(s, n) { const ls = layout(s); return ls[Math.min(n, ls.length) - 1] ? { type: 'click', id: ls[Math.min(n, ls.length) - 1].id } : { type: 'noop' }; }
addEventListener('pointerdown', (e) => {
  if (!running) { startGame(); return; }
  if (state.result) { state = L.applyAction(state, selfId, { type: 'restart' }, { tick, now: 0 }); return; }
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * W / U, y = (e.clientY - r.top) / r.height * H / U;
  for (const c of layout(state)) { if (x >= c.x && x <= c.x + c.w && y >= c.y && y <= c.y + c.h) { const id = c.id.startsWith('seal-') ? c.id.slice(5) : c.id; sendAction({ type: 'click', id }); return; } }
});
addEventListener('keydown', (e) => {
  if (!running) { if (e.key === 'Enter' || e.key === ' ') startGame(); return; }
  if (state.result) { if (e.key === 'r' || e.key === 'R' || e.key === 'Enter') { state = L.applyAction(state, selfId, { type: 'restart' }, { tick, now: 0 }); } return; }
  if (e.key >= '1' && e.key <= '9') sendAction(keyClick(state, Number(e.key)));
});
startBtn.addEventListener('click', startGame);

// ---------- draw helpers ----------
function px(x, y, w, h, fill, line = C.dark) { ctx2d.fillStyle = line; ctx2d.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); ctx2d.fillStyle = fill; ctx2d.fillRect(Math.round(x) + 2, Math.round(y) + 2, Math.round(w) - 4, Math.round(h) - 4); }
function txt(t, x, y, size = 8, color = C.parch, align = 'left') { ctx2d.font = `700 ${size}px ui-monospace,monospace`; ctx2d.fillStyle = color; ctx2d.textAlign = align; ctx2d.fillText(t, Math.round(x), Math.round(y)); }
function drawCard(c, s) {
  const X = c.x * U, Y = c.y * U, WW = c.w * U, HH = c.h * U;
  let face = C.parch, edge = C.dark, labelC = C.dark;
  const id = c.id.startsWith('seal-') ? c.id.slice(5) : c.id;
  if (id === 'prover') { face = C.steel; labelC = C.dark; }
  if (id === 'browser' || id === 'shortcut') { face = C.red; labelC = C.parch; }
  if (id === 'publish' || id === 'stamp' || id === 'runbutton') { face = C.gold; }
  if (s.room === 2 && id && L.FRAMES.includes(id)) { if (s.r2.done.includes(id)) { face = C.green; } else { face = '#3a3350'; labelC = C.parch; } }
  if (s.room === 1 && L.TILES1.includes(id)) { if (s.r1.fed.includes(id)) { face = '#4a4263'; labelC = '#8f86ad'; } if (s.r1.sel === id) { edge = C.ember; } }
  if (s.room === 4 && L.SEALS.includes(id)) { if (s.r4.sealed.includes(id)) { face = C.green; labelC = C.dark; } }
  const sq = fx.squash[id] || 0;
  px(X, Y + sq, WW, HH - sq, face, edge);
  txt(c.label, X + WW / 2, Y + HH / 2 - 2, 8, labelC, 'center');
  if (c.sub) txt(c.sub, X + WW / 2, Y + HH / 2 + 9, 6, labelC === C.dark ? '#5a5470' : C.parch, 'center');
}
function smith(p) {
  const X = Math.round(p.x * U), Y = Math.round(p.z * U);
  px(X, Y - 22, 12, 22, '#7a6cf0'); px(X + 2, Y - 30, 8, 8, '#e8c9a0'); px(X + 2, Y - 32, 8, 3, C.ember);
  ctx2d.fillStyle = C.dark; ctx2d.fillRect(X + 4, Y - 28, 2, 2); ctx2d.fillRect(X + 7, Y - 28, 2, 2);
}
function roomTitle(s) {
  const titles = { 1: ['ROOM 1 - FEED THE PROVER', 'put every byte through PYTHON - never the browser'], 2: ['ROOM 2 - MIND THE ORDER', 'click the six frames in the order the study runs'], 3: ['ROOM 3 - PROVE THE NUMBER', 'route claims / expected through the prover, then stamp'], 4: ['ROOM 4 - SIGN THE RECORD', 'four seals, then the gate opens'], 5: ['ROOM 5 - FREEZE IT', 'run the engine you built'] };
  return titles[s.room] || ['', ''];
}
function fusePct(s) { const total = L.config.roomFuse[s.room] || 1; const left = Math.max(0, s.deadline - s.tick); return Math.min(1, left / total); }

// ---------- title screen (no room state touched) ----------
function drawTitle(tAnim) {
  ctx2d.fillStyle = C.bg; ctx2d.fillRect(0, 0, W, H);
  for (let i = 0; i < 26; i++) { const yy = 6 * U + i * 3 + Math.sin((tAnim + i * 7) / 9) * 2; ctx2d.fillStyle = `rgba(255,122,26,${Math.max(0, 0.10 - i * 0.003)})`; ctx2d.fillRect(0, yy, W, 2); }
  txt('CARD FORGE', W / 2, 86, 16, C.gold, 'center');
  txt('build the Tektite Engine - one engine law per room', W / 2, 106, 7, C.parch, 'center');
  txt('the browser may NEVER do the maths', W / 2, 118, 7, C.steel, 'center');
}

// ---------- main render ----------
function draw(s) {
  if (!running) { drawTitle(Math.floor(performance.now() / TICK)); return; }
  ctx2d.save();
  if (fx.shake > 0) ctx2d.translate((Math.random() - 0.5) * fx.shake * 4, (Math.random() - 0.5) * fx.shake * 4);
  ctx2d.fillStyle = C.bg; ctx2d.fillRect(-8, -8, W + 16, H + 16);
  for (let i = 0; i < 26; i++) { const yy = 6 * U + i * 3 + Math.sin((s.tick + i * 7) / 9) * 2; ctx2d.fillStyle = `rgba(255,122,26,${Math.max(0, 0.10 - i * 0.003)})`; ctx2d.fillRect(0, yy, W, 2); }
  px(0, 6 * U, W, H - 6 * U + 8, '#241f38');
  const [rt, goal] = roomTitle(s);
  txt(rt, W / 2, 14, 10, C.gold, 'center'); txt(goal, W / 2, 26, 7, C.parch, 'center');
  if (!s.result) { const f = fusePct(s); px(W / 2 - 80, 30, 160, 6, f < 0.3 ? C.red : C.ember); txt('fuse', W / 2 + 86, 36, 6, C.parch); }
  const ls = layout(s); ls.forEach((c) => drawCard(c, s));
  ls.forEach((c, i) => { if (i < 9) txt(String(i + 1), c.x * U + 4, c.y * U + 10, 6, '#8f86ad'); });
  if (s.room === 1 && s.r1 && s.r1.sel) txt('carrying: ' + s.r1.sel, 3 * U, 5.6 * U, 7, C.ember);
  if (s.room === 3) { txt('prover slots', 6.4 * U, 2.8 * U, 6, '#8f86ad'); px(6.4 * U, 2.8 * U + 3, 1.6 * U, 0.5 * U, s.r3.a === null ? '#3a3350' : C.steel); px(8.2 * U, 2.8 * U + 3, 1.6 * U, 0.5 * U, s.r3.b === null ? '#3a3350' : C.steel); txt(String(s.r3.a ?? '...'), 6.4 * U + 8, 2.8 * U + 14, 7, C.dark); txt(String(s.r3.b ?? '...'), 8.2 * U + 8, 2.8 * U + 14, 7, C.dark); if (s.r3.proved) txt('proved A/E 2.00', 6.2 * U, 6.0 * U, 8, C.green); }
  if (s.room === 4) { px(6.2 * U, 2.9 * U, 4.4 * U, 3.1 * U, '#efe6c8'); txt('THE RECORD', 8.4 * U, 3.3 * U, 8, C.dark, 'center'); L.SEALS.forEach((sl, i) => txt((s.r4.sealed.includes(sl) ? 'sealed: ' : 'open:   ') + sl, 6.6 * U, (3.7 + i * 0.5) * U, 7, s.r4.sealed.includes(sl) ? '#1d7a4c' : '#8f86ad')); if (fx.denier > 0) txt('gate refuses - ' + (4 - s.r4.sealed.length) + ' seal(s) missing', 6.2 * U, 6.4 * U, 7, C.red); }
  if (s.room === 5) { const secs = s.r5.running ? Math.min(3, Math.floor((s.tick - s.r5.running) / 30)) : 0; px(2 * U, 2.9 * U, 3.4 * U, 3 * U, '#241f38'); txt('engine', 2.2 * U, 3.3 * U, 7, C.parch); for (let i = 0; i < 3; i++) px(2.3 * U, (3.6 + i * 0.6) * U, (s.r5.running ? 3 * U : 0.8 * U), 8, s.r5.running ? C.ember : '#3a3350'); if (s.r5.running && !s.result) txt('hashing ' + secs + '/3...', 2.2 * U, 6.2 * U, 7, C.ember); }
  smith(s.players[selfId]);
  for (const f of fx.float) { txt(f.t, f.x, f.y - (s.tick - f.born) / 4, 8, f.c || C.gold); }
  if (fx.flash > 0) { ctx2d.fillStyle = `rgba(255,255,255,${fx.flash * 0.25})`; ctx2d.fillRect(0, 0, W, H); }
  txt('score ' + s.score + '  best ' + best, 6, 14, 7, C.parch);
  ctx2d.restore();
  if (debug) txt('fps ' + Math.round(fps) + ' tick ' + s.tick + ' room ' + s.room, 6, H - 6, 7, C.steel);
  if (s && s.result) overlay(s);
}
function overlay(s) {
  ctx2d.fillStyle = 'rgba(13,11,22,0.86)'; ctx2d.fillRect(0, 0, W, H);
  if (s.result === 'win') {
    px(W / 2 - 150, 50, 300, 160, '#efe6c8');
    txt('CERTIFICATE', W / 2, 74, 12, C.dark, 'center');
    txt('you built an engine that', W / 2, 96, 9, C.dark, 'center'); txt('proves its own numbers', W / 2, 110, 9, C.dark, 'center');
    txt('record frozen - hash ' + s.r5.hash, W / 2, 134, 7, '#5a5470', 'center');
    txt('score ' + s.score + ' - best ' + best, W / 2, 150, 8, C.dark, 'center');
    txt('click or press R to forge again', W / 2, 178, 8, C.ember, 'center');
    return;
  }
  const bad = s.events.find((e) => ['gremlin', 'fuse', 'unproven'].includes(e.kind));
  const why = { gremlin: ['NaN GREMLIN!', 'the browser tried to do the maths - only PYTHON may'], fuse: ['FUSE OUT', 'the study waits for no one - keep the order moving'], unproven: ['UNPROVED STAMP', 'a number nobody proved never earns the seal'] }[bad ? bad.kind : ''] || ['THE FORGE COOLED', 'try again'];
  txt(why[0], W / 2, 108, 14, C.red, 'center'); txt(why[1], W / 2, 128, 8, C.parch, 'center'); txt('click or press R to restart', W / 2, 158, 8, C.gold, 'center');
}

// ---------- loop + fx ----------
function drainEvents(s) {
  for (const ev of s.events) {
    if (ev.id <= fx.seen) continue; fx.seen = ev.id;
    if (ev.kind === 'feed' || ev.kind === 'order' || ev.kind === 'slot') { fx.flash = 1; fx.float.push({ t: '+', x: 8 * U, y: 4 * U, born: s.tick, c: C.green }); snd[ev.kind === 'order' ? 'order' : 'feed'](); }
    if (ev.kind === 'wrong' || ev.kind === 'deny') { fx.shake = 1; fx.denier = 12; snd[ev.kind](); }
    if (ev.kind === 'stamp') { fx.squash.stamp = 4; snd.stamp(); }
    if (ev.kind === 'seal' || ev.kind === 'published' || ev.kind === 'proved' || ev.kind === 'room') { fx.flash = 1; snd.order(); }
    if (ev.kind === 'enginerun') snd.feed();
    if (ev.kind === 'win') { snd.win(); best = Math.max(best, s.score); store.set('cf.best', String(best)); }
    if (['gremlin', 'fuse', 'unproven'].includes(ev.kind)) snd.loss();
  }
  fx.shake = Math.max(0, fx.shake - 0.08); fx.flash = Math.max(0, fx.flash - 0.15);
  if (fx.denier > 0) fx.denier -= 1;
  for (const k of Object.keys(fx.squash)) fx.squash[k] = Math.max(0, fx.squash[k] - 0.5);
  fx.float = fx.float.filter((f) => s.tick - f.born < 24);
}

function step() {
  tick += 1;
  if (state) state = L.applyAction(state, null, { type: 'tick' }, { tick, now: () => performance.now() });
  if (state) { state.tick = tick; drainEvents(state); }
}
function frame(t) {
  try {
    frames += 1; if (t - fT > 500) { fps = frames / ((t - fT) / 1000); frames = 0; fT = t; }
    if (running) { acc += Math.min(t - last, 120); while (acc >= TICK) { step(); acc -= TICK; } }
    last = t;
    if (state) draw(state); else drawTitle(Math.floor(t / TICK));
  } catch (e) { /* one bad frame never kills the loop */ console.error(e); }
  requestAnimationFrame(frame);
}
requestAnimationFrame((t) => { last = t; frame(t); });

// ---------- test hook ----------
window.__omGame = {
  getState: () => ({ selfId, players: state ? state.players : {}, phase: state ? (state.result ?? state.phase) : 'playing', result: state ? state.result : null, x: state ? state.players[selfId].x : 2.2, z: state ? state.players[selfId].z : 6.9, room: state ? state.room : 1, score: state ? state.score : 0 }),
  getStats: () => ({ fps: Math.round(fps), tick, tickRate: L.meta.tickRate, score: state ? state.score : 0, room: state ? state.room : 1 }),
  sendAction: (a) => { startGame(); sendAction(a); },
};
