const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { splitCore } = require('./extract.cjs');

// Paths - cached extraction of the shipped core.js (gitignored).
const extractDir = path.join(__dirname, '..', 'client', 'extract');

// Source loader - reuses cached extraction or splits core.js on first run.
function loadSources() {
  const g = path.join(extractDir, 'game.json');
  const b = path.join(extractDir, 'bundle.js');
  if (fs.existsSync(g) && fs.existsSync(b)) {
    return { json: fs.readFileSync(g, 'utf8'), bundle: fs.readFileSync(b, 'utf8') };
  }
  const { json, bundle } = splitCore();
  fs.mkdirSync(extractDir, { recursive: true });
  fs.writeFileSync(g, json);
  fs.writeFileSync(b, bundle);
  return { json, bundle };
}

// DOM stub - permissive object that absorbs any cosmetic browser call.
function makeStub() {
  const target = function () {};
  const stub = new Proxy(target, {
    get(t, k) {
      if (k === Symbol.toPrimitive) return () => '';
      if (k === 'toString' || k === 'valueOf') return () => '';
      if (k === Symbol.iterator) return function* () {};
      if (k === 'then') return undefined;
      if (k === 'length') return 0;
      if (k === 'forEach' || k === 'map' || k === 'filter') return () => [];
      return stub;
    },
    set() { return true; },
    apply() { return stub; },
    construct() { return stub; },
    has() { return true; },
  });
  return stub;
}

// Engine loader - evaluates the original dendry module against stubbed browser globals.
let cached = null;
function loadEngine() {
  if (cached) return cached;
  const { json, bundle } = loadSources();
  const errors = {};
  const stub = makeStub();
  const storage = { getItem: (k) => (k in storage ? storage[k] : null), setItem: (k, v) => { storage[k] = v; } };
  const ctx = {
    console: {
      log: (a, b, c, d) => {
        if (typeof a === 'string' && a.startsWith('Error')) {
          const err = d || b;
          const key = (ctx.__scene || '?') + ': ' + String(err && err.message || err).slice(0, 120);
          errors[key] = (errors[key] || 0) + 1;
        }
      },
      warn() {}, error() {},
    },
    document: stub, d3: stub, Image: stub, Audio: stub, $: stub, jQuery: stub,
    localStorage: storage, innerWidth: 1280, getComputedStyle: () => stub,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame: () => 0,
    alert() {}, fetch: () => ({ then() { return this; }, catch() { return this; } }),
    changeTab() {}, generateBar: () => stub, loadMod() {},
  };
  // Same-realm execution is several times faster than a vm context; timers stay real for the harness.
  for (const k of Object.keys(ctx)) {
    if (/Timeout|Interval|^console$|^fetch$/.test(k)) continue;
    Object.defineProperty(globalThis, k, { value: ctx[k], writable: true, configurable: true });
  }
  globalThis.window = globalThis;
  ctx.dendryUI = globalThis.dendryUI = { audioQueue: [], audioPlaylist: [], dendryEngine: null };
  const start = bundle.indexOf('{1:[function(require,module,exports){') + '{1:[function(require,module,exports){'.length;
  const end = bundle.indexOf('},{}],2:[function');
  const mod = { exports: {} };
  // Game actions compile with `new Function`; shadow console and timers inside them only.
  Object.defineProperty(globalThis, '__dsdSandbox', { value: ctx, configurable: true });
  const SandboxFunction = function (...args) {
    args[args.length - 1] = 'var console=__dsdSandbox.console,setTimeout=__dsdSandbox.setTimeout,setInterval=__dsdSandbox.setInterval;' + args[args.length - 1];
    return Function(...args);
  };
  vm.runInThisContext('(function(require,module,exports,console,Function){' + bundle.slice(start, end) + '\n})')(() => {}, mod, mod.exports, ctx.console, SandboxFunction);
  const dendry = mod.exports;
  const game = dendry.convertJSONToGame(json, (err, g) => { if (err) throw err; return g; });
  const bounded = Object.values(game.qualities || {}).some((q) => q.min !== undefined || q.max !== undefined || q.signal || q.isValid) || game.qualitySignal !== undefined;
  cached = { dendry, game, ctx, errors, storage, bounded };
  return cached;
}

// Text flattener - turns dendry content trees into plain strings.
function flat(c) {
  if (c == null) return '';
  if (typeof c === 'string') return c;
  if (Array.isArray(c)) return c.map(flat).join('');
  if (c.type === 'line-break') return ' ';
  return flat(c.content);
}
function clean(c) {
  return flat(c).replace(/<\/?[a-zA-Z][^<>]*>/g, '').replace(/\s+/g, ' ').trim();
}

// State copier - deep-copies plain data so lookahead branches stay isolated.
function copy(v) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) {
    const a = new Array(v.length);
    for (let i = 0; i < v.length; i++) a[i] = copy(v[i]);
    return a;
  }
  if (typeof v.getTime === 'function') return v;
  if (typeof v.id === 'string' && cached && cached.game.scenes[v.id] === v) return v;
  const o = {};
  for (const k in v) o[k] = copy(v[k]);
  return o;
}
const SHARED_Q = new Set(['timers', 'rubicon_timers', 'party_support_records', 'economic_records']);
function objectKeys(q) {
  const keys = [];
  for (const k in q) { const v = q[k]; if (v !== null && typeof v === 'object' && !SHARED_Q.has(k)) keys.push(k); }
  return keys;
}

// Branch copy - scalar qualities live in a prototype overlay; nested data is deep-copied.
function copyState(st, objKeys) {
  const o = {};
  for (const k in st) {
    const v = st[k];
    if (v === null || typeof v !== 'object' || k === 'lastPlayedCard' || k === 'currentContent' || k === 'tempCurrentContent') o[k] = v;
    else if (k === 'qualities') {
      const c = Object.create(v);
      for (const key of objKeys) c[key] = copy(v[key]);
      o.qualities = c;
    } else o[k] = copy(v);
  }
  return o;
}

function protoChain(o) { const out = []; while (o && o !== Object.prototype) { out.unshift(o); o = Object.getPrototypeOf(o); } return out; }

// Session - one headless playthrough wrapping the real DendryEngine.
class Session {
  constructor(seed, opts = {}) {
    const env = loadEngine();
    this.env = env;
    this.game = env.game;
    this.keepText = !!opts.keepText;
    for (const k of Object.keys(env.storage)) if (k.endsWith('_achievements')) delete env.storage[k];
    const ui = new env.dendry.UserInterface();
    this.ui = ui;
    this.decks = []; this.pinned = []; this.text = [];
    ui.removeChoices = () => { this.decks = []; this.pinned = []; };
    ui.displayDecks = (d) => { this.decks = d; };
    ui.displayPinnedCards = (p) => { this.pinned = p; };
    ui.displayContent = (p) => { if (this.keepText) this.text.push(clean(p)); };
    const engine = new env.dendry.DendryEngine(ui, this.game);
    this.engine = engine;
    this.trace = [];
    this.onScene = opts.onScene || null;
    const orig = env.dendry.DendryEngine.prototype.__changeScene;
    const self = this;
    this.sandbox = false;
    this.halted = false;
    engine.__changeScene = function (id) {
      const real = id === 'jumpScene' ? this.state.jumpSceneId : id;
      if (self.sandbox) {
        // Lookahead stops at the turn boundary, after the departure effects ran.
        if (real === 'root' || real === 'post_event' || real === 'game_over' || real === 'main.main_easy' || real === 'main') {
          this._runActions(this.getCurrentScene().onDeparture);
          self.halted = real;
          this.choiceCache = [];
          return this;
        }
        if (++self.sandboxSteps > 400) throw new Error('sandbox loop');
        return orig.call(this, id);
      }
      self.trace.push(real);
      env.ctx.__scene = real;
      if (self.trace.length > 200000) throw new Error('scene loop');
      if (self.onScene) self.onScene(real, this);
      return orig.call(this, id);
    };
    if (!this.keepText) {
      // Skip rendering prose; onDisplay is cosmetic except one flag-setting scene.
      engine.displaySceneContent = function () {
        const scene = this.getCurrentScene();
        this.ui.removeChoices();
        if (scene.onDisplay && this.state.sceneId === 'local_election_1932.wurttemberg') this._runActions(scene.onDisplay);
        return this;
      };
      engine._makeDisplayContent = (c) => (typeof c === 'string' ? [c] : typeof c.content === 'string' ? [c.content] : '');
      engine._resolveImage = () => null;
    }
    env.ctx.dendryUI.dendryEngine = engine;
    engine.beginGame([String(seed), 'dsd']);
  }
  get Q() { return this.engine.state.qualities; }
  get sceneId() { return this.engine.state.sceneId; }
  get over() { return this.engine.isGameOver(); }
  get isHand() { return !!this.game.scenes[this.sceneId].isHand; }
  get hand() { return this.engine.state.currentHands[this.sceneId] || []; }
  get maxCards() { return this.game.scenes[this.sceneId].maxCards || 0; }
  choices() {
    const list = this.engine.getCurrentChoices() || [], out = [];
    for (let i = 0; i < list.length; i++) if (list[i].canChoose) out.push(this.keepText ? { ...list[i], i } : { id: list[i].id, i, canChoose: true });
    return out;
  }
  chooseAt(i) { this.text = []; this.engine.choose(i); }
  choose(id) {
    const list = this.engine.getCurrentChoices();
    const i = list.findIndex((c) => c.id === id && c.canChoose);
    if (i < 0) throw new Error(`choice ${id} not available at ${this.sceneId}`);
    this.text = [];
    this.engine.choose(i);
  }
  draw(deck) { return this.engine.drawCard(deck); }
  play(id) { this.text = []; this.engine.playCard(id); }
  pin(id) { this.text = []; this.engine.playPinnedCard(id); }

  // Snapshot helpers - save and restore engine state for lookahead.
  snapshot() {
    const e = this.engine;
    const objKeys = this.sandbox && this.objKeys ? this.objKeys : objectKeys(e.state.qualities);
    return { state: e.state, objKeys, rnd: e.random.getState(), choices: e.choiceCache, decks: this.decks, pinned: this.pinned };
  }
  branch(snap) {
    const e = this.engine;
    this.objKeys = snap.objKeys;
    e.state = copyState(snap.state, snap.objKeys);
    if (this.env.bounded) { e.state.qualities = Object.assign({}, ...protoChain(e.state.qualities)); e._setUpQualities(); }
    e.random = new e.random.constructor(...snap.rnd);
    e.choiceCache = snap.choices;
    this.decks = snap.decks; this.pinned = snap.pinned;
    this.sandbox = true; this.halted = false; this.sandboxSteps = 0;
  }
  restore(snap) {
    const e = this.engine;
    e.state = snap.state;
    if (this.env.bounded) e._setUpQualities();
    e.random = new e.random.constructor(...snap.rnd);
    e.choiceCache = snap.choices;
    this.decks = snap.decks; this.pinned = snap.pinned;
    this.sandbox = false; this.halted = false;
  }

  // Start - jumps past the first-run intro straight to the chosen difficulty.
  start(mode = 'root.1928_mod_mode') {
    this.engine.goToScene('root.start');
    this.choose(mode);
  }
}

module.exports = { loadEngine, Session, flat, clean };
