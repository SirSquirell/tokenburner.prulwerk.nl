/* Grogg op het web: speelt de echte sprites uit de app af met hetzelfde gedrag als de Director in
   Sources/Tokenburner/Pet.swift. Globaal object window.Grogg, geen afhankelijkheden. Bij twijfel wint de Swift-code. */
(function () {
  'use strict';

  // Toestand op de pagina -> hub (Director.hub(for:)); werk staat op de stand-hub
  const HUB = { stand: 'stand', sleep: 'sleep', wait: 'wait', ask: 'ask', tired: 'tired', offline: 'offline',
    think: 'stand', read: 'stand', type: 'stand', run: 'stand', nibble: 'stand' };
  const WORK = { think: 'think', read: 'read', type: 'type', run: 'run', nibble: 'burn' };
  const END_HUB = { t_wake: 'stand', t_doze: 'sleep', t_raise: 'wait', t_lower: 'stand', t_askin: 'ask', t_askout: 'stand',
    t_tiredin: 'tired', t_tiredout: 'stand', t_offin: 'offline', t_offout: 'sleep' };
  const RARE = new Set(['idle_cartwheel', 'idle_backflip', 'idle_trip', 'idle_kick', 'idle_spin', 'idle_jacks', 'idle_squats', 'idle_pirouette']);
  const URGENT = new Set(['wait', 'ask', 'offline']);
  // Reduced motion: een still per toestand (Pet.swift showStatic)
  const REP = { sleep: ['hold_sleep', 0], offline: ['hold_offline', 0], tired: ['hold_tired', 0], ask: ['hold_ask', 0], wait: ['hold_wait', 0],
    stand: ['hold_stand', 0], think: ['think_up', 0.4], read: ['read_scan', 0.4], type: ['type_steady', 0.4], run: ['run_place', 0.4], nibble: ['burn_munch', 0.4] };
  const REP_CLIP = { proud: 0.75, confused: 0.3, shake: 0.5, egg: 0.5 };
  const LOOK_HOME = [10, 4];
  const isLoop = n => n.endsWith('_breathe') || n === 'wait_bob' || n === 'blink';
  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const nowS = () => performance.now() / 1000;

  let P = null, base = '', loading = null, STEP = 1 / 15, pools = null;
  const sheets = new Map();

  // Sheet laden en vooraf decoderen (buiten de hoofdthread waar dat kan), gedeeld door alle instanties.
  // Een ImageBitmap houdt de gedecodeerde pixels vast, dus de eerste drawImage na een clipwissel hoeft niets meer te decoderen.
  function sheet(file) {
    const url = base + file;
    let s = sheets.get(url);
    if (s) { sheets.delete(url); sheets.set(url, s); return s; }   // laatst gebruikt achteraan, voor trim()
    s = { img: null, w: 0, h: 0, ready: false, failed: false };
    const viaImg = () => { const i = new Image(); i.decoding = 'async'; i.src = url; return i.decode().then(() => i); };
    const load = window.createImageBitmap
      ? fetch(url).then(r => { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(b => createImageBitmap(b)).catch(viaImg)
      : viaImg();
    s.p = load.then(i => { s.img = i; s.w = i.width; s.h = i.height; s.ready = true; trim(s); return s; },
      () => {
        s.failed = true; console.warn('Grogg: sheet niet geladen: ' + url);
        setTimeout(() => { if (sheets.get(url) === s) sheets.delete(url); }, 5000);   // daarna opnieuw proberen; niet meteen, anders een reeks verzoeken
        return s;
      });
    sheets.set(url, s);
    return s;
  }

  // Gedecodeerd is een sheet 5 tot 107 MB. Boven de 320 MB gaan de langst ongebruikte weg; de browsercache heeft ze nog.
  // Kleine sheets (vlam, houdingen) en wat nu in beeld staat blijven.
  const MAX_PX = 80e6, SMALL_PX = 1e6;
  function trim(fresh) {
    let px = 0;
    for (const s of sheets.values()) px += s.w * s.h;
    const used = new Set();
    for (const g of players) for (const x of [g.frame, g.cur, g.last, g.fade && g.fade.from]) if (x) { used.add(base + x.c.file); if (x.c.hi) used.add(base + x.c.hi.file); }
    for (const [url, s] of sheets) {
      if (px <= MAX_PX) return;
      if (!s.ready || s === fresh || s.w * s.h < SMALL_PX || used.has(url)) continue;
      sheets.delete(url); px -= s.w * s.h;
      if (s.img.close) s.img.close();
    }
  }

  function scriptBase() {
    const src = document.currentScript && document.currentScript.src;
    return src ? src.replace(/[^/]*$/, '') + 'sprites/' : 'sprites/';
  }
  const DEFAULT_BASE = scriptBase();

  function playable(n) { const c = P && P.clips[n]; return !!(c && c.seq && c.seq.length); }

  function buildPools() {
    const names = Object.keys(P.clips).filter(playable).sort();
    const by = g => names.filter(n => P.clips[n].group ? P.clips[n].group === g : n.startsWith(g + '_'));
    pools = {
      idle: names.filter(n => n.startsWith('idle_') && n !== 'idle_breathe'),
      sleep: names.filter(n => n.startsWith('sleep_') && n !== 'sleep_breathe' && n !== 'sleep_poke'),
      off: names.filter(n => n.startsWith('off_') && n !== 'off_breathe'),
      think: by('think'), read: by('read'), type: by('type'), run: by('run'), burn: by('burn')
    };
  }

  // ShuffleBag uit Bag.swift: elke clip een beurt voor herhaling, zeldzame om de andere ronde
  class Bag {
    constructor() { this.items = []; this.round = 0; }
    next(pool, rare, last, allow) {
      if (!pool.length) return null;
      this.items = this.items.filter(n => pool.includes(n));
      if (!this.items.length || !this.items.some(allow)) {
        if (this.items.length) { const ok = pool.filter(allow); if (ok.length) return pick(ok); }
        this.round++;
        this.items = pool.filter(n => !rare.has(n) || this.round % 2 === 0);
        if (!this.items.length) this.items = pool.slice();
        for (let i = this.items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [this.items[i], this.items[j]] = [this.items[j], this.items[i]]; }
        if (this.items.length > 1 && this.items[0] === last) [this.items[0], this.items[this.items.length - 1]] = [this.items[this.items.length - 1], this.items[0]];
      }
      const i = this.items.findIndex(allow);
      if (i < 0) { const ok = pool.filter(allow); return ok.length ? pick(ok) : null; }
      return this.items.splice(i, 1)[0];
    }
  }

  // Eén requestAnimationFrame-lus voor alle instanties. Staat er geen in beeld, dan loopt alleen de logica door, 15 keer per seconde.
  const live = new Set(), players = new Set();
  let raf = 0, timer = 0;
  function frameLoop(ms) {
    raf = timer = 0;
    const now = ms / 1000;
    for (const g of live) g._tick(now);
    wake();
  }
  function wake() {
    if (raf || !live.size) return;
    if ([...live].some(g => g.visible)) { clearTimeout(timer); timer = 0; raf = requestAnimationFrame(frameLoop); }
    else if (!timer) timer = setTimeout(() => frameLoop(performance.now()), STEP * 1000);
  }

  class Player {
    constructor(canvas, opts) {
      this.cv = canvas;
      this.ctx = canvas.getContext('2d');
      this.opts = Object.assign({ follow: false, ambient: true, hi: false }, opts || {});
      this.target = 'stand'; this.hub = 'stand';
      this.level = 0; this.quiet = false; this.idleRange = null;
      this.t = 0; this.acc = 0; this.lastNow = null;
      this.busy = false; this.cur = null; this.idx = 0; this.last = null; this.frame = null;
      this.pending = null; this.tok = 0; this.holding = null; this.wakeAt = 0;
      this.queue = null; this.moment = null; this.recent = []; this.bags = {};
      this.nextIdleVariant = 8; this.nextLoopVariant = 10; this.firstIdle = true;
      this.lookMode = false; this.lookCell = LOOK_HOME.slice(); this.lastMove = -1e9; this.lastPtr = null;
      this.nextLookBlink = 0; this.blinkTicks = 0; this.lastHover = -1e9;
      this.rmItem = null; this.fade = null; this.crumbs = []; this.crumbAcc = 0; this.animStart = { ask: 0, wait: 0 };
      this.listeners = {}; this.ready = false; this.dead = false; this.paused = false; this.dirty = true; this.sig = '';
      this.mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
      this.rmForced = false; this.rm = !!(this.mq && this.mq.matches);
      this._onMq = () => { if (!this.rmForced) this._setRm(this.mq.matches); };
      if (this.mq && this.mq.addEventListener) this.mq.addEventListener('change', this._onMq);
      this._onResize = () => this._resize();
      this.ro = window.ResizeObserver ? new ResizeObserver(this._onResize) : null;
      if (this.ro) this.ro.observe(canvas);
      this.visible = true;
      this.io = window.IntersectionObserver ? new IntersectionObserver(es => {
        this.visible = es[es.length - 1].isIntersecting;
        if (this.visible) { this.dirty = true; wake(); }
      }, { rootMargin: '100px' }) : null;
      if (this.io) this.io.observe(canvas);
      players.add(this);
      window.addEventListener('resize', this._onResize);
      this._resize();
      (loading || Grogg.load(DEFAULT_BASE)).then(() => this._init(), e => console.error(e));
    }

    // --- publieke api
    get state() { return this.target; }
    get clip() { return this.lookMode ? 'look' : this.cur ? this.cur.name : this.frame ? this.frame.name : null; }
    has(n) { return playable(n); }
    on(ev, cb) {
      (this.listeners[ev] = this.listeners[ev] || []).push(cb);
      if (ev === 'loaded' && this.ready) queueMicrotask(() => cb());
      return () => { const a = this.listeners[ev]; if (a) a.splice(a.indexOf(cb) >>> 0, 1); };
    }
    setState(name) {
      if (!(name in HUB)) { console.warn('Grogg: onbekende toestand "' + name + '"'); return; }
      if (name === this.target) return;
      this.target = name;
      this.animStart[name] = nowS();
      if (name !== 'stand') this.lookMode = false;
      this._emit('state', name);
      if (!this.ready) return;
      if (this.rm) { this._showStatic(); return; }
      const cur = this.cur;
      if (!this.busy || !cur) { this._next(); return; }
      // Director.setTarget
      const leaves = HUB[name] !== this.hub && !cur.name.startsWith('t_');
      if (isLoop(cur.name) || cur.filler || leaves) { this._stop(); this._next(); return; }
      if (cur.page && !URGENT.has(name)) return;
      if (cur.body && this.idx < cur.body[1]) { this._playRaw(cur.name, cur.seq.slice(cur.body[1])); return; }
      if (URGENT.has(name) && cur.variant && cur.seq.length - this.idx > 5) { this._stop(); this._next(); }
    }
    setFlame(l) { this.level = clamp(Math.round(+l || 0), 0, 3); this.dirty = true; }
    play(name, opts) {
      if (!P) return (loading || Grogg.load(DEFAULT_BASE)).then(() => this.play(name, opts));
      const c = P.clips[name];
      if (!c) return Promise.reject(new Error('Grogg: onbekende clip "' + name + '"'));
      if (!playable(name)) return Promise.reject(new Error('Grogg: "' + name + '" is een raster, geen clip'));
      if (this.dead) return Promise.resolve(false);
      return new Promise(res => {
        let done = false;
        const item = { name, inPlace: !!(opts && opts.inPlace), resolve: v => { if (!done) { done = true; res(v); } } };
        if (this.queue) this.queue.resolve(false);
        if (!this.ready) { this.queue = item; return; }
        if (this.rm) { this._staticPlay(item); return; }
        this.queue = item;
        if (this.lookMode) { this.lookMode = false; this._next(); return; }
        const cur = this.cur;
        if (opts && opts.interrupt && (item.inPlace || this.hub === 'stand') && !(cur && cur.name.startsWith('t_'))) { this._stop(); this._next(); return; }
        if (!this.busy || !cur) { this._next(); return; }
        if (cur.page) return;                                  // de lopende clip van de pagina eerst
        if (isLoop(cur.name) || cur.filler) { this._stop(); this._next(); return; }
        if (cur.variant && cur.body && this.idx < cur.body[1]) this._playRaw(cur.name, cur.seq.slice(cur.body[1]));
      });
    }
    setIdlePool(list, chance) { this.moment = list && list.length ? { list: list.slice(), chance: chance == null ? 0.35 : +chance } : null; }
    nextIdle() {
      if (!this.ready || this.rm || this.target !== 'stand' || this.hub !== 'stand') return null;
      const cur = this.cur;
      if (this.queue || (cur && (cur.page || cur.name.startsWith('t_')))) return null;
      const name = this._idlePick();
      if (!name) return null;
      this.nextIdleVariant = this.t + this._idleGap();
      this.lookMode = false;
      this._stop();
      this._play(name);
      return name;
    }
    setQuiet(b) { this.quiet = !!b; }
    setHi(b) { this.opts.hi = !!b; this.dirty = true; }
    // Zonder argumenten: terug naar de app (14-34 s, quiet 40-80 s). Een gezette interval gaat ook in quiet voor.
    setIdleInterval(a, b) {
      if (a == null) this.idleRange = null;
      else { const lo = Math.max(0, +a || 0); this.idleRange = [lo, Math.max(lo, b == null ? lo : +b || 0)]; }
      this.nextIdleVariant = this.t + this._idleGap();
    }
    _idleGap() { const r = this.idleRange || (this.quiet ? [40, 80] : [14, 34]); return rand(r[0], r[1]); }
    pointer(x, y) {
      if (!this.opts.follow) return;
      if (!this.lastPtr || Math.hypot(x - this.lastPtr[0], y - this.lastPtr[1]) > 2) { this.lastPtr = [x, y]; this.lastMove = this.t; }
      if (P && !this.rm) { if (this._sheetFor(P.clips.look).ready && P.clips.lookb) this._sheetFor(P.clips.lookb); }
    }
    hover() { return this._react('hover'); }
    poke() { return this._react('poke'); }
    setReducedMotion(b) { this.rmForced = true; this._setRm(!!b); }
    pause() { this.paused = true; live.delete(this); }
    resume() { if (this.dead) return; this.paused = false; this.lastNow = null; if (this.ready) { live.add(this); wake(); } }
    destroy() {
      if (this.dead) return;
      this.dead = true;
      live.delete(this); players.delete(this);
      if (this.ro) this.ro.disconnect();
      if (this.io) this.io.disconnect();
      window.removeEventListener('resize', this._onResize);
      if (this.mq && this.mq.removeEventListener) this.mq.removeEventListener('change', this._onMq);
      for (const it of [this.queue, this.rmItem, this.cur && this.cur.page, this.pending && this.pending.page]) if (it) it.resolve(false);
      this.queue = this.rmItem = this.cur = this.pending = this.last = this.frame = this.fade = null;
      this.crumbs = []; this.listeners = {}; this.bags = {};
      this.ctx.setTransform(1, 0, 0, 1, 0, 0); this.ctx.clearRect(0, 0, this.cv.width, this.cv.height);
    }
    headPoint() {
      if (!this.frame || !P) return null;
      const f = this.frame, h = f.c.head[f.cell], g = this._geom(this.cv.clientWidth, this.cv.clientHeight);
      let [x, y] = h;
      const a = this._tilt(nowS());
      if (a) { const px = P.canvas.w * 0.5, py = P.canvas.h * 0.82, dx = x - px, dy = y - py;
        x = px + dx * Math.cos(a) - dy * Math.sin(a); y = py + dx * Math.sin(a) + dy * Math.cos(a); }
      return { x: g.ox + x * g.s, y: g.oy + y * g.s };
    }

    // --- intern
    _emit(ev, a) { for (const cb of (this.listeners[ev] || []).slice()) { try { cb(a); } catch (e) { console.error(e); } } }

    _init() {
      if (this.dead || this.ready) return;
      this.ready = true;
      this._setFrame(P.clips.hold_stand, 0, 'hold_stand');
      for (const n of this.rm ? ['hold_stand'] : ['hold_stand', 'idle_breathe', 'blink']) if (P.clips[n]) this._sheetFor(P.clips[n]);
      this._emit('loaded');
      if (this.rm) this._showStatic(); else this._next();
      if (!this.paused) { live.add(this); wake(); }
    }

    _resize() {
      const dpr = window.devicePixelRatio || 1, w = Math.round(this.cv.clientWidth * dpr), h = Math.round(this.cv.clientHeight * dpr);
      if (w > 0 && h > 0 && (this.cv.width !== w || this.cv.height !== h)) { this.cv.width = w; this.cv.height = h; this.dirty = true; if (this.ready) this._draw(nowS()); }
    }

    _wantHi() { return this.opts.hi && this.cv.width > 400; }
    // Kies het sheet (hi als dat mag en klaar is); laadt wat nodig is
    _sheetFor(c) {
      if (this._wantHi() && c.hi) {
        const h = sheet(c.hi.file);
        if (h.ready || (!h.failed && !sheets.has(base + c.file))) return h;   // gewone sheet alleen als die er al is of hi faalt
      }
      return sheet(c.file);
    }

    _setFrame(c, cell, name) {
      if (!c) return;
      this.frame = { c, cell, name: name || (this.frame && this.frame.name) };
      this.dirty = true;
    }

    _tick(now) {
      if (this.lastNow == null) this.lastNow = now;
      const dt = Math.min(0.25, Math.max(0, now - this.lastNow));
      this.lastNow = now;
      this.acc += dt;
      // Hooguit één spriteframe per schermframe: na een hapering loopt hij iets achter in plaats van frames over te slaan.
      // De marge van een kwart schermframe houdt het ritme vast (60 Hz: elke 4e, 120 Hz: elke 8e) ondanks jitter in de tijdstempels.
      if (this.acc >= STEP - dt * 0.25) {
        this.acc = Math.max(0, this.acc - STEP);
        if (this.acc > STEP) this.acc = 0;
        this._step();
        if (this.dead) return;
      }
      this._crumbTick(dt);
      if (this.visible) this._draw(now);
    }

    // Vaste 15 fps-stap: frames en de logica die in de app op timers loopt
    _step() {
      this.t += STEP;
      if (this.rmItem) { if (this.t >= this.rmItem.until) { const it = this.rmItem; this.rmItem = null; this._showStatic(); it.resolve(true); } return; }
      if (this.rm) return;
      if (this.busy && this.cur) {
        if (++this.idx >= this.cur.seq.length) this._finished();
        else this._setFrame(this.cur.c, this.cur.seq[this.idx]);
      } else if (this.wakeAt && this.t >= this.wakeAt) { this.wakeAt = 0; this._next(); }
      if (this.opts.follow) this._lookTick();
    }

    _play(name, repeats, page) {
      const c = P.clips[name];
      if (!c || !playable(name)) { this.busy = false; if (page) page.resolve(false); return false; }   // zoals de app: dan blijft hij staan
      this.holding = null;
      const sh = this._sheetFor(c);
      if (sh.ready) { this._dropPending(page); this._start(name, repeats || 1, page); return true; }
      // Sheet nog niet binnen: huidige lus speelt door, daarna start de clip
      this._dropPending(page);
      const tok = ++this.tok;
      this.pending = { name, repeats: repeats || 1, page, tok };
      sh.p.then(() => this._pendingLoaded(tok));
      if (!this.busy) this._filler();
      return true;
    }
    _dropPending(keep) { if (this.pending && this.pending.page && this.pending.page !== keep) this.pending.page.resolve(false); this.pending = null; }
    _pendingLoaded(tok) {
      const p = this.pending;
      if (this.dead || !p || p.tok !== tok) return;
      const sh = this._sheetFor(P.clips[p.name]);
      if (sh.failed) { this.pending = null; if (p.page) p.page.resolve(false); if (!this.busy) this.wakeAt = this.t + 1; return; }
      if (!sh.ready) { sh.p.then(() => this._pendingLoaded(tok)); return; }
      if (!this.busy || (this.cur && this.cur.filler)) { this.pending = null; this.busy = false; this.cur = null; this._start(p.name, p.repeats, p.page); }
    }
    // Wachten op een sheet: de laatste rustlus van deze hub opnieuw, anders de huidige pose vasthouden
    _filler() {
      const l = this.last;
      if (l && isLoop(l.name) && !l.name.startsWith('t_')) {
        this.cur = { name: l.name, c: l.c, seq: l.seq, body: null, variant: false, filler: true };
        this.busy = true; this.idx = 0; this._setFrame(l.c, l.seq[0], l.name);
      }
    }

    _start(name, repeats, page) {
      const c = P.clips[name];
      let seq = c.seq.slice(), body = c.body ? [c.body[0], c.body[1]] : null;
      if (body && repeats > 1) {
        const enter = seq.slice(0, body[0]), mid = seq.slice(body[0], body[1]), exit = seq.slice(body[1]);
        seq = enter;
        for (let k = 0; k < repeats; k++) seq = seq.concat(mid);
        seq = seq.concat(exit);
        body = [enter.length, enter.length + mid.length * repeats];
      }
      this.recent.push(name); if (this.recent.length > 16) this.recent.shift();
      this.cur = { name, c, seq, body, variant: !name.startsWith('t_') && !name.startsWith('hold_'), page };
      this.busy = true; this.idx = 0; this.wakeAt = 0;
      this._setFrame(c, seq[0], name);
      this._emit('clip', name);
    }

    _playRaw(name, seq) {
      const cur = this.cur;
      if (!seq.length) { this._finished(); return; }
      this.cur = { name, c: P.clips[name], seq, body: null, variant: false, page: cur && cur.page };
      this.busy = true; this.idx = 0;
      this._setFrame(this.cur.c, seq[0]);
    }

    // Stoppen: de laag toont dan het laatste frame van de clip (hub-pose), zoals stopAll in de app
    _stop() {
      const cur = this.cur;
      if (cur) {
        this._setFrame(cur.c, cur.seq[cur.seq.length - 1]);
        if (cur.page) cur.page.resolve(false);
        if (isLoop(cur.name)) this.last = cur;
      }
      this.busy = false; this.cur = null;
    }

    _finished() {
      const cur = this.cur;
      this.busy = false; this.cur = null;
      if (!cur) { this._next(); return; }
      if (END_HUB[cur.name]) this.hub = END_HUB[cur.name];
      this.last = cur;
      if (cur.page) cur.page.resolve(true);
      if (this.pending) {
        const sh = this._sheetFor(P.clips[this.pending.name]);
        if (sh.ready) { const p = this.pending; this.pending = null; this._start(p.name, p.repeats, p.page); }
        else this._filler();
        return;
      }
      this._next();
    }

    // Director.next()
    _next() {
      if (!this.ready || this.dead) return;
      this.wakeAt = 0;
      if (this.rm) { this._showStatic(); return; }
      const want = this.queue && !this.queue.inPlace ? 'stand' : HUB[this.target];   // inPlace: in de huidige hub
      if (this.hub !== want) { this._transition(want); return; }
      if (this.queue) { const q = this.queue; this.queue = null; this._play(q.name, 1, q); return; }
      switch (this.target) {
        case 'sleep': this._loop('sleep_breathe', pools.sleep, 9, 22); break;
        case 'offline': this._loop('off_breathe', pools.off, 12, 28); break;
        case 'tired': this._play('tired_breathe'); break;
        case 'ask': this._hold('hold_ask'); break;
        case 'wait': this._play(Math.random() < 0.35 ? 'wait_wave' : 'wait_bob'); break;
        case 'stand':
          if (this.firstIdle && this.opts.ambient && !this.quiet && playable('idle_stretch')) { this.firstIdle = false; this._play('idle_stretch'); return; }
          this._idleTick(); break;
        default: {
          const burn = [0, 0.15, 0.3, 0.45][this.level];
          const kind = this.target !== 'nibble' && Math.random() < burn ? 'burn' : WORK[this.target];
          const name = this._bagPick(kind, pools[kind]);
          if (name) this._play(name, Math.random() < 0.5 ? 1 : 2); else this.busy = false;
        }
      }
    }

    _transition(want) {
      const h = this.hub;
      let step = 'hold_stand';
      if (h === 'offline') step = 't_offout';
      else if (h === 'sleep') step = want === 'offline' ? 't_offin' : 't_wake';
      else if (h === 'wait') step = 't_lower';
      else if (h === 'ask') step = 't_askout';
      else if (h === 'tired') step = 't_tiredout';
      else if (want === 'sleep' || want === 'offline') step = 't_doze';
      else if (want === 'wait') step = 't_raise';
      else if (want === 'ask') step = 't_askin';
      else if (want === 'tired') step = 't_tiredin';
      // vast laden wat er na de overgang komt
      const after = { sleep: ['sleep_breathe'], offline: ['off_breathe'], wait: ['wait_bob', 'wait_wave'], ask: ['hold_ask'], tired: ['tired_breathe'], stand: ['idle_breathe'] }[want] || [];
      for (const n of after) if (playable(n)) this._sheetFor(P.clips[n]);
      this._play(step);
    }

    _hold(name) {
      this.busy = false; this.cur = null; this.holding = name;
      const c = P.clips[name];
      if (!c) return;
      const sh = this._sheetFor(c);
      const show = () => { if (this.holding === name && !this.busy && !this.dead) this._setFrame(c, c.seq[0], name); };
      if (sh.ready) show(); else sh.p.then(show);
    }

    _loop(base, variants, a, b) {
      if (this.t >= this.nextLoopVariant && variants.length) {
        this.nextLoopVariant = this.t + rand(a, b);
        this._play(this._bagPick(base, variants));
      } else this._play(base);
    }

    _bagPick(key, pool, rare, allow) {
      const b = this.bags[key] || (this.bags[key] = new Bag());
      return b.next(pool || [], rare || new Set(), this.recent[this.recent.length - 1], allow || (() => true)) || (pool && pool.length ? pick(pool) : null);
    }

    _momentPick() {
      if (!this.moment) return null;
      const p = this.moment.list.filter(playable);
      if (!p.length || Math.random() >= this.moment.chance) return null;
      return pick(p);
    }
    _idlePick() {
      const calm = this.quiet;
      return this._momentPick() || this._bagPick('idle', pools.idle, RARE, n => !calm || !RARE.has(n));
    }

    _idleTick() {
      if (this.opts.follow && this.t - this.lastMove < 3.5) { this._lookTick(); if (this.lookMode) return; }
      if (!this.opts.ambient) { this._play('idle_breathe'); return; }
      if (this.t >= this.nextIdleVariant) {
        this.nextIdleVariant = this.t + this._idleGap();
        const n = this._idlePick();
        this._play(n || 'idle_breathe');
      } else this._play(Math.random() < 0.3 ? 'blink' : 'idle_breathe');
    }

    // Cursor volgen (Director.lookTick): 13 x 9 raster, kop glijdt cel voor cel, terug naar huis als de muis stilstaat
    _lookTick() {
      if (this.target !== 'stand' || this.rm || !P.clips.look) { this.lookMode = false; return; }
      const following = this.t - this.lastMove < 3.5;
      let want = LOOK_HOME;
      if (following) {
        if (!this.lookMode) {
          const cur = this.cur;
          if ((cur && cur.name !== 'idle_breathe') || this.queue || this.hub !== 'stand' || this.pending) return;
          if (!this._sheetFor(P.clips.look).ready) return;
        }
        const r = this.cv.getBoundingClientRect(), g = this._geom(r.width, r.height);
        const ex = r.left + window.scrollX + g.ox + (P.canvas.w / 2) * g.s, ey = r.top + window.scrollY + g.oy + 78 * g.s;
        const nx = clamp((this.lastPtr[0] - ex) / (420 * g.s), -1, 1), ny = clamp((ey - this.lastPtr[1]) / (300 * g.s), -1, 1);
        want = [Math.round((nx + 1) * 6), Math.round((ny + 1) * 4)];
        if (!this.lookMode) {
          this.lookMode = true; this.lookCell = LOOK_HOME.slice(); this.busy = false; this.cur = null;
          this.nextLookBlink = this.t + rand(2, 4.5);
        }
      } else if (!this.lookMode) return;
      const c = this.lookCell;
      c[0] += clamp(want[0] - c[0], -2, 2);
      c[1] += clamp(want[1] - c[1], -1, 1);
      if (!following && c[0] === LOOK_HOME[0] && c[1] === LOOK_HOME[1]) { this.lookMode = false; this.blinkTicks = 0; this._next(); return; }
      let blink = false;
      if (this.blinkTicks > 0) { this.blinkTicks--; blink = true; }
      else if (following && this.t >= this.nextLookBlink) { this.blinkTicks = 1; blink = true; this.nextLookBlink = this.t + rand(2.5, 5.5); }
      const lb = P.clips.lookb, useB = blink && lb && this._sheetFor(lb).ready;
      this._setFrame(useB ? lb : P.clips.look, c[1] * 13 + c[0], useB ? 'lookb' : 'look');
    }

    // Director.react: hover alleen in rust (1 per 4 s), slaap en offline; klik in rust, werk en slaap
    _react(kind) {
      if (!this.ready || this.rm) return false;
      const t = this.target;
      let clip = null;
      if (t === 'stand') clip = kind === 'hover' ? 'react_hover' : 'react_poke';
      else if (t === 'sleep') clip = kind === 'hover' ? 'sleep_peek' : 'sleep_poke';
      else if (t === 'offline') clip = kind === 'hover' ? 'off_peek' : null;
      else if (WORK[t]) clip = kind === 'poke' ? 'react_poke' : null;
      if (!clip || !playable(clip) || this.hub !== HUB[t]) return false;
      if (kind === 'hover' && this.t - this.lastHover <= 4) return false;
      const cur = this.cur;
      if (this.queue || this.pending || (cur && (cur.page || cur.name.startsWith('t_') || cur.name.startsWith('react') || cur.name.endsWith('_poke')))) return false;
      const sh = this._sheetFor(P.clips[clip]);
      if (!sh.ready) {                                            // eerste keer: sheet laden, reageren als hij binnen 1 s klaar is
        const t0 = this.t;
        sh.p.then(() => { if (!this.dead && sh.ready && this.t - t0 < 1) this._react(kind); });
        return false;
      }
      if (kind === 'hover') this.lastHover = this.t;
      this.lookMode = false;
      this.busy = false; this.cur = null;
      this._play(clip);
      return true;
    }

    _setRm(on) {
      if (on === this.rm) return;
      this.rm = on;
      if (!this.ready) return;
      this.crumbs = [];
      if (on) { this.lookMode = false; this._showStatic(); }
      else { this.fade = null; if (this.rmItem) { this.rmItem.resolve(true); this.rmItem = null; } this.last = null; this._next(); }
    }

    _clearPlay() {
      if (this.cur && this.cur.page) this.cur.page.resolve(false);
      this._dropPending(null);
      if (this.queue) { this.queue.resolve(false); this.queue = null; }
      this.busy = false; this.cur = null; this.holding = null; this.lookMode = false; this.last = null;
    }

    // Reduced motion: een still per toestand met cross-fade
    _showStatic() {
      if (this.rmItem) { this.rmItem.resolve(false); this.rmItem = null; }
      this._clearPlay();
      this.hub = HUB[this.target];
      let [name, pos] = REP[this.target] || ['hold_stand', 0];
      if (!P.clips[name]) name = this.hub === 'offline' ? 'hold_sleep' : 'hold_stand';
      this._fadeTo(name, pos);
    }
    _staticPlay(item) {
      this._clearPlay();
      const c = P.clips[item.name];
      this._fadeTo(item.name, REP_CLIP[item.name] != null ? REP_CLIP[item.name] : 0.5);
      this.rmItem = { resolve: item.resolve, until: this.t + c.seq.length * STEP };
    }
    _fadeTo(name, pos) {
      const c = P.clips[name];
      if (!c) return;
      const cell = c.seq[Math.min(c.seq.length - 1, Math.floor((c.seq.length - 1) * pos))];
      const tok = ++this.tok, sh = this._sheetFor(c);
      const show = () => {
        if (this.dead || tok !== this.tok) return;
        this.fade = this.frame ? { from: this.frame, t0: nowS() } : null;
        this._setFrame(c, cell, name);
      };
      if (sh.ready) show(); else sh.p.then(show);
    }

    // Tokenkruimels drijven tijdens werk naar de vlam (PetView.configureEmitter)
    _crumbTick(dt) {
      const K = P && P.crumb;
      if (!K) return;
      const rate = !this.rm && WORK[this.target] ? K.birthPerSec[this.level] : 0;
      if (rate > 0) {
        const img = sheet(K.file);
        this.crumbAcc += rate * dt;
        if (!img.ready) this.crumbAcc = Math.min(this.crumbAcc, 1);
        while (this.crumbAcc >= 1 && img.ready) {
          this.crumbAcc -= 1;
          const [ex, ey] = K.emitterPt, [tx, ty] = K.targetPt, ang = Math.atan2(ty - ey, tx - ex) + rand(-0.12, 0.12);
          const v = K.speedPtPerSec + rand(-6, 6);
          this.crumbs.push({ x: ex, y: ey, vx: Math.cos(ang) * v, vy: Math.sin(ang) * v, age: 0,
            life: Math.hypot(tx - ex, ty - ey) / K.speedPtPerSec, rot: 0, spin: K.spinRadPerSec + rand(-2, 2), sc: K.scale + rand(-0.15, 0.15) });
        }
      } else this.crumbAcc = 0;
      for (const p of this.crumbs) { p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt; }
      this.crumbs = this.crumbs.filter(p => p.age < p.life);
    }

    _geom(w, h) {
      const cw = P.canvas.w, ch = P.canvas.h, s = Math.min(w / cw, h / ch);
      return { s, ox: (w - cw * s) / 2, oy: (h - ch * s) / 2 };
    }
    // Vraag (ask): kantelen +-0,045 rad, 1,2 s heen en terug, ease-in-out rond (0,5; 0,82)
    _tilt(now) {
      if (this.rm || this.target !== 'ask') return 0;
      const u = ((now - this.animStart.ask) / 1.2) % 2, e = u < 1 ? u : 2 - u;
      return -0.045 + 0.09 * (1 - Math.cos(Math.PI * e)) / 2;
    }
    // Wacht: gloed pulseert 0,9 -> 1,35 in 0,6 s heen en terug
    _pulse(now) {
      if (this.rm || this.target !== 'wait') return 1;
      const u = ((now - this.animStart.wait) / 0.6) % 2, e = u < 1 ? u : 2 - u;
      return 0.9 + 0.45 * e;
    }
    _flameStep(now) { return this.rm ? 0 : Math.floor(now / (P.flame.flickerSeconds[this.level] / 2)) % 2; }

    _draw(now) {
      if (!this.frame || !P) return;
      const tilt = this._tilt(now), pulse = this._pulse(now), fstep = this._flameStep(now);
      const fadeA = this.fade ? Math.min(1, (now - this.fade.t0) / 0.25) : 1;
      const sig = [this.frame.c.file, this.frame.cell, this.level, fstep, this.cv.width, this.cv.height].join();
      if (!this.dirty && sig === this.sig && !tilt && pulse === 1 && !this.crumbs.length && !this.fade) return;
      this.sig = sig; this.dirty = false;
      const ctx = this.ctx, W = this.cv.width, H = this.cv.height, g = this._geom(W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, W, H);
      ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
      ctx.setTransform(g.s, 0, 0, g.s, g.ox, g.oy);
      if (tilt) { const px = P.canvas.w * 0.5, py = P.canvas.h * 0.82; ctx.translate(px, py); ctx.rotate(tilt); ctx.translate(-px, -py); }
      if (this.fade && fadeA < 1) this._layer(this.fade.from, 1 - fadeA, pulse, fstep, false);
      this._layer(this.frame, fadeA, pulse, fstep, true);
      if (this.fade && fadeA >= 1) this.fade = null;
      ctx.globalAlpha = 1;
    }

    // Lagen zoals in PetView: gloed, lijf, kruimels, vlam
    _layer(f, alpha, pulse, fstep, main) {
      const ctx = this.ctx, c = f.c, cw = P.canvas.w, ch = P.canvas.h, l = this.level;
      const head = c.head[f.cell], slot = c.slot[f.cell], fl = c.fl[f.cell], G = P.glow;
      const op = slot ? G.opacityWhenSlot[l] : G.opacityByFl[clamp(fl, 0, 7)];
      if (op > 0) {
        const cx = head[0] + G.centerOffsetFromHead[0], cy = head[1] + G.centerOffsetFromHead[1], r = G.radiusPt * G.scaleByLevel[l] * pulse;
        const gr = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        for (const [pos, col] of G.stops) gr.addColorStop(pos, 'rgba(' + col[0] + ',' + col[1] + ',' + col[2] + ',' + col[3] * op + ')');
        ctx.globalAlpha = alpha; ctx.fillStyle = gr; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r);
      }
      let sh = this._sheetFor(c);
      if (!sh.ready) sh = sheet(c.file);
      if (!sh.ready && c.hi && sheets.has(base + c.hi.file)) sh = sheet(c.hi.file);   // net uit de hero: gewone sheet komt nog
      if (sh.ready) {
        const sw = sh.w / c.cols, shh = sh.h / c.rows;
        ctx.globalAlpha = alpha;
        ctx.drawImage(sh.img, (f.cell % c.cols) * sw, Math.floor(f.cell / c.cols) * shh, sw, shh, 0, 0, cw, ch);
      }
      if (main && this.crumbs.length && sheet(P.crumb.file).ready) {
        const K = P.crumb, cs = sheet(K.file), ci = cs.img, size = K.px[0] / P.scale;
        for (const p of this.crumbs) {
          ctx.save(); ctx.globalAlpha = alpha * Math.max(0, 1 + K.alphaPerSec * p.age);
          ctx.translate(p.x, p.y); ctx.rotate(p.rot);
          const d = size * p.sc; ctx.drawImage(ci, -d / 2, -d / 2, d, d); ctx.restore();
        }
      }
      if (slot) {
        const F = P.flame, hiF = this._wantHi() && F.hi ? sheet(F.hi.file) : null, fs = hiF && hiF.ready ? hiF : sheet(F.file);
        if (fs.ready) {
          const idx = l * 2 + fstep, fw = fs.w / F.cols, fh = fs.h / F.rows;
          ctx.globalAlpha = alpha;
          ctx.drawImage(fs.img, (idx % F.cols) * fw, Math.floor(idx / F.cols) * fh, fw, fh, head[0] - P.flameAnchor[0], head[1] - P.flameAnchor[1], cw, ch);
        }
      }
    }
  }

  const Grogg = {
    load(baseUrl) {
      let b = baseUrl == null ? DEFAULT_BASE : String(baseUrl);
      if (b && !b.endsWith('/')) b += '/';
      if (loading && b === base) return loading;
      base = b;
      loading = fetch(base + 'clips.json').then(r => {
        if (!r.ok) throw new Error('Grogg: ' + base + 'clips.json gaf ' + r.status);
        return r.json();
      }).then(m => {
        P = m; STEP = 1 / (m.fps || 15); buildPools();
        // alleen de staande pose en de vlam; de rest haalt elke speler zelf op, in de maat die hij nodig heeft
        return Promise.all([sheet(P.clips.hold_stand.file).p, sheet(P.flame.file).p]).then(() => P);
      });
      loading.catch(e => console.error(e));
      return loading;
    },
    create(canvas, opts) { return new Player(canvas, opts); },
    get clips() { return P ? Object.keys(P.clips).filter(playable) : []; }
  };
  window.Grogg = Grogg;
})();
