// Card Forge: Build the Tektite Engine — deterministic logic.
// Five rooms, each one law of the real engine. Runs in the browser AND in openmotion_game_simulate.
// Contract: setup / validateAction / applyAction / isGameOver / viewFor / pilot / referenceRoute / summarize.
export const meta = { minPlayers: 1, maxPlayers: 1, tickRate: 30, serverTick: true };

export const config = {
  W: 16, H: 9,
  roomFuse: { 1: 600, 2: 600, 3: 600, 4: 600, 5: 450 }, // ticks per room (30/s) — idle must lose in room 1
  r2Penalty: 60,      // wrong order costs fuse
  r5Run: 90,          // ticks the finished engine hums before the record freezes
  roomScore: 100,
};

export const FRAMES = ["Inputs", "Assumptions", "Run", "Findings", "Output", "Sign off"];
export const TILES1 = ["claims", "exposure", "expected"];
export const SEALS = ["Inputs", "Assumptions", "Calculation", "Output"];

function newPlayer(id) { return { id, x: 2.2, z: 6.9, connected: true }; }

// exact 32-bit LCG shuffle (Math.imul keeps every step in true 32-bit ints — no float drift)
function deckShuffle() {
  const order = FRAMES.slice(); let seed = 90210;
  for (let i = order.length - 1; i > 0; i--) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; const j = seed % (i + 1); [order[i], order[j]] = [order[j], order[i]]; }
  return order;
}

export function setup(ctx, players) {
  const id = players[0] ?? 'player-1';
  return {
    selfId: id, players: { [id]: newPlayer(id) }, events: [], serial: 0, seed: 90210,
    phase: 'playing', result: null, score: 0, best: 0, tick: ctx.tick, room: 1,
    roomStart: ctx.tick, deadline: ctx.tick + config.roomFuse[1],
    r1: { fed: [], sel: null },
    r2: { deck: deckShuffle(), done: [] },
    r3: { sel: null, a: null, b: null, proved: false, stamped: false },
    r4: { sealed: [], published: false },
    r5: { running: 0, hash: null },
  };
}

function event(state, kind, extra = {}) { state.events.push({ id: ++state.serial, kind, tick: state.tick, room: state.room, ...extra }); if (state.events.length > 40) state.events.shift(); }

const CLICK_IDS = new Set(['prover', 'browser', 'stamp', 'shortcut', 'record', 'publish', 'runbutton', 'c80', 'e40',
  ...TILES1, ...SEALS, ...FRAMES, ...SEALS.map((sl) => 'seal-' + sl)]);

export function validateAction(state, playerId, action, ctx) {
  if (!action || typeof action !== 'object' || !state.players[playerId]) return false;
  if (action.type === 'restart') return !!state.result;
  if (state.result) return false;
  if (action.type === 'noop') return true;
  if (action.type === 'click') return typeof action.id === 'string' && CLICK_IDS.has(action.id);
  return false;
}

function nextFrameNeeded(s) { return FRAMES.find((f) => !s.r2.done.includes(f)) ?? null; }

function advance(s, ctx) {
  s.score += config.roomScore + Math.max(0, Math.round((s.deadline - ctx.tick) / 10));
  event(s, 'room', { room: s.room });
  s.room += 1; s.roomStart = ctx.tick; s.deadline = ctx.tick + config.roomFuse[s.room];
}

function lose(s, kind) { s.result = 'loss'; s.phase = 'loss'; event(s, kind); }

export function applyAction(state, playerId, action, ctx) {
  if (playerId === null && action.type === 'membership') { const p = state.players[action.player]; if (p) p.connected = action.connected; return state; }
  if (playerId !== null) {
    if (!validateAction(state, playerId, action, ctx)) return state;
    const p = state.players[playerId];
    if (action.type === 'restart') { const s = setup(ctx, [playerId]); s.best = Math.max(state.best, state.score); return s; }
    if (action.type !== 'click' || state.result) return state;
    const id = String(action.id).replace(/^seal-/, ''); // accept the client's card id or the bare seal name
    p.x = Math.min(config.W - 1, p.x + 0.34); // the forge-hand steps toward each card touched
    if (state.room === 1) {
      if (id === 'browser') { lose(state, 'gremlin'); return state; }
      if (TILES1.includes(id)) { state.r1.sel = id; return state; }
      if (id === 'prover') {
        if (state.r1.sel && !state.r1.fed.includes(state.r1.sel)) {
          state.r1.fed.push(state.r1.sel); event(state, 'feed', { tile: state.r1.sel }); state.r1.sel = null;
          if (state.r1.fed.length === TILES1.length) advance(state, ctx);
        }
        return state;
      }
    } else if (state.room === 2) {
      if (FRAMES.includes(id)) {
        if (id === nextFrameNeeded(state)) {
          state.r2.done.push(id); event(state, 'order', { frame: id });
          if (state.r2.done.length === FRAMES.length) advance(state, ctx);
        } else { state.deadline -= config.r2Penalty; event(state, 'wrong', { frame: id }); }
      }
      return state;
    } else if (state.room === 3) {
      if (id === 'shortcut' && !state.r3.proved) { lose(state, 'unproven'); return state; }
      if (id === 'c80') { state.r3.sel = 'c80'; return state; }
      if (id === 'e40') { state.r3.sel = 'e40'; return state; }
      if (id === 'prover' && state.r3.sel) {
        if (state.r3.a === null) { state.r3.a = 80; event(state, 'slot', { which: 'a' }); }
        else if (state.r3.b === null) { state.r3.b = 40; event(state, 'slot', { which: 'b' }); }
        if (state.r3.a !== null && state.r3.b !== null && !state.r3.proved) { state.r3.proved = true; event(state, 'proved', { ae: (state.r3.a / state.r3.b).toFixed(2) }); }
        state.r3.sel = null; return state;
      }
      if (id === 'stamp' && state.r3.proved && !state.r3.stamped) { state.r3.stamped = true; event(state, 'stamp'); advance(state, ctx); }
      return state;
    } else if (state.room === 4) {
      if (SEALS.includes(id) && !state.r4.sealed.includes(id)) { state.r4.sealed.push(id); event(state, 'seal', { seal: id }); }
      if (id === 'publish') {
        if (state.r4.sealed.length === SEALS.length) { state.r4.published = true; event(state, 'published'); advance(state, ctx); }
        else event(state, 'deny', { missing: SEALS.length - state.r4.sealed.length });
      }
      return state;
    } else if (state.room === 5) {
      if (id === 'runbutton' && !state.r5.running) { state.r5.running = ctx.tick; event(state, 'enginerun'); }
      return state;
    }
    return state;
  }
  if (action.type !== 'tick' || state.result) return state;
  state.tick = ctx.tick;
  if (state.room === 5 && state.r5.running && ctx.tick - state.r5.running >= config.r5Run) {
    let h = (state.seed ^ ctx.tick) >>> 0; const hash = [];
    for (let i = 0; i < 8; i++) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; hash.push(h.toString(16).padStart(8, '0')); }
    state.r5.hash = hash.join('').slice(0, 24);
    state.result = 'win'; state.phase = 'win'; state.score += config.roomScore; event(state, 'win');
    return state;
  }
  if (ctx.tick >= state.deadline) lose(state, 'fuse');
  return state;
}

export function isGameOver(state) { return { over: !!state.result, winners: state.result === 'win' ? [state.selfId] : [] }; }
export function viewFor(state) { return { ...state, rules: config, tickRate: meta.tickRate }; }

// A competent forge-hand: never touches the browser shortcut, never stamps an unproved number.
export function pilot(state) {
  if (state.result) return { type: 'noop' };
  if (state.room === 1) return state.r1.sel ? { type: 'click', id: 'prover' } : { type: 'click', id: TILES1.find((t) => !state.r1.fed.includes(t)) ?? 'claims' };
  if (state.room === 2) return { type: 'click', id: nextFrameNeeded(state) ?? 'Run' };
  if (state.room === 3) {
    if (state.r3.sel) return { type: 'click', id: 'prover' };
    if (state.r3.a === null) return { type: 'click', id: 'c80' };
    if (state.r3.b === null) return { type: 'click', id: 'e40' };
    return { type: 'click', id: 'stamp' };
  }
  if (state.room === 4) { const miss = SEALS.find((x) => !state.r4.sealed.includes(x)); return miss ? { type: 'click', id: miss } : { type: 'click', id: 'publish' }; }
  return { type: 'click', id: 'runbutton' };
}

export function referenceRoute(playerIndex) {
  const ctx = { tick: 0, now: 0 }; let s = setup(ctx, ['player-1']); const route = [];
  for (let tick = 1; tick <= 4000 && !s.result; tick++) {
    ctx.tick = tick; const a = pilot(s), last = route.at(-1);
    if (last && last.action.id === a.id && last.toTick === tick - 1) last.toTick = tick; else route.push({ fromTick: tick, toTick: tick, action: a });
    s = applyAction(s, s.selfId, a, ctx); s = applyAction(s, null, { type: 'tick' }, ctx);
  }
  return route.slice(0, 1000);
}

export function summarize(state) {
  return { phase: state.result ?? state.phase, room: state.room, score: state.score, fed: state.r1.fed.length, frames: state.r2.done.length, proved: state.r3.proved, seals: state.r4.sealed.length, hash: state.r5.hash, tick: state.tick };
}
