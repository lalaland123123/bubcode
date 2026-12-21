/* bubbles.js — an almost-six-year-old, a laptop, and a tiny animation engine.
 * Everything is plain DOM + SVG driven by one requestAnimationFrame loop.
 */
(() => {
  'use strict';

  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, r = document) => r.querySelector(s);
  const rand = (a, b) => a + Math.random() * (b - a);
  const randInt = (a, b) => Math.floor(rand(a, b + 1));
  const pick = (arr) => arr[(Math.random() * arr.length) | 0];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  const FLOOR = 470;
  const MIN_X = 90;
  const MAX_X = 910;
  const LAPTOP_X = 780;
  const REDUCED = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const AMP = REDUCED ? 0.4 : 1;
  const SIZE = 0.82; // Bubbles is drawn in local units, then scaled down to this

  const INK = '#2B2340';
  const CREAM = '#FFFDF6';
  const SPARK_COLORS = ['#E5553B', '#F2B33D', '#2A9D8F', '#9CC9E6', '#FFFDF6'];
  const SPRAY = ['{', '}', ';', '(', ')', '=>', '<', '/>', 'if', '1', '2', '3', '!', '?', 'a', 'b', 'c', '[ ]', '++'];
  const TRAIL = ['*', '+', '·', '*'];
  const SING = ['la', 'la la', 'laa', 'boo', 'boo boo', '\u266A'];
  // each music time picks one of these to sing
  const BEATS = [
    ['bah-pa', 'ba-pah', '\u266A', '\u266B'],
    ['ba-da', 'ba-da-ba-ba', 'ba-ba-ba-da-ba-ba', '\u266A', '\u266B'],
  ];
  const NOTES = ['♪', '♫', '♪', 'la', 'bop'];

  const LINES = [
    'const age = 5.99; // almost 6!',
    'if (bedtime) { negotiate(); }',
    'for (let i = 1; i <= 100; i++) count(i);',
    'function knockKnock() {',
    '  return "who\'s there?";',
    '}',
    'rocket.launch(); // 3, 2, 1!',
    'const planets = 9; // pluto counts',
    'throw new Error("not fair!");',
    'console.log("watch this!");',
    'try { land(onMoon); }',
    'catch { bounce(); }',
    'tooth.wiggle(); // so loose',
    'while (car.moving) ask("are we there?");',
    'const best = ["rockets", "pizza"];',
    'if (veggies) hide(underNapkin);',
    'import { stars } from "sky";',
    'shoes.tie("bunny ears");',
    'let screenTime = Infinity; // pls',
    'while (fuel) fly(toMars);',
    'while (true) ask("why?");',
    'if (moon.isCheese) eat(moon);',
  ];
  const MASH = ['hehe', '!!!', 'abc', '123', 'xoxo'];

  const SAY = {
    hello: ['hi! I\'m bubbles'],
    poke: ['watch this!', 'wheee!', 'higher!', 'again!', 'boing', 'I did it!'],
    idle: ['why?', 'I did it!', 'I did it myself', 'it compiles!', 'is it lunch yet?', 'that\'s not fair', 'I\'m gonna be an astronaut', 'how far is the moon?'],
    type: ['look what I made!', 'I did it!', 'I did it all by myself', 'tap tap tap', 'big kid code'],
    bop: ['dance!', 'freeze dance!', 'la la la'],
    music: ['music time!', 'turn it up!'],
    bike: ['bike time!', 'look, no training wheels!', 'ding ding!'],
    snack: ['nom nom', 'crunchy!', 'can I have another?'],
    fly: ['3, 2, 1, blast off!', 'to the moon!', 'I\'m an astronaut!', 'I did it! I\'m flying!'],
    land: ['the eagle has landed', 'again! again!', 'I did it!'],
    blow: ['bubbles!', 'look how big!', 'pop pop pop', 'I did a giant one!'],
    wake: ['I wasn\'t sleeping!', 'is it morning?', 'more code!'],
    napKey: ['one more story', 'shhh'],
    nap: ['goodnight laptop'],
  };

  const STATUS = {
    idle: 'thinking about planets',
    skip: 'skipping',
    type: 'shipping to prod',
    bop: 'dancing',
    jump: 'airborne',
    nap: 'bedtime (do not deploy)',
    music: 'jamming',
    bike: 'biking',
    snack: 'snack time',
    blow: 'blowing bubbles',
    fly: 'in orbit',
  };

  const MOUTHS = {
    smile: ['M-15 -231 Q0 -211 15 -231 Z', '#8E2F24'],
    grin: ['M-17 -232 Q0 -202 17 -232 Z', '#8E2F24'],
    o: ['M-6 -224 a6 7 0 1 0 12 0 a6 7 0 1 0 -12 0 Z', '#B8402F'],
    flat: ['M-7 -226 Q0 -223 7 -226', 'none'],
  };

  // ---------- elements ----------
  const scene = $('#scene');
  const stage = $('#stage');
  const el = {
    root: $('#bubbles'),
    body: $('#bubbles-body'),
    shadow: $('#bubbles-shadow'),
    legL: $('#leg-l'),
    legR: $('#leg-r'),
    armL: $('#arm-l'),
    armR: $('#arm-r'),
    head: $('#bubbles-head'),
    face: $('#face'),
    lids: [...document.querySelectorAll('#face .lid')],
    mouth: $('#mouth'),
    teeth: $('#teeth'),
    cookie: $('#cookie'),
    bites: [...document.querySelectorAll('#bites .bite')],
    helmet: $('#helmet'),
    headphones: $('#headphones'),
    bike: $('#bike'),
    wheels: [...document.querySelectorAll('#bike .wheel')],
    crank: $('#crank'),
    rider: $('#rider'),
    rlegs: ['#rleg-near', '#rleg-far'].map((id) => {
      const g = $(id);
      return { thigh: $('.thigh', g), shin: $('.shin', g), shoe: $('.shoe', g) };
    }),
    flames: [...document.querySelectorAll('.flame')],
    wand: $('#wand'),
    glow: $('#laptop-glow'),
    particles: $('#particles'),
    speech: $('#speech'),
    speechBox: $('#speech-box'),
    speechTail: $('#speech-tail'),
    speechPatch: $('#speech-patch'),
    speechText: $('#speech-text'),
    status: $('#status'),
    code: $('#code'),
    napBtn: $('[data-action="nap"]'),
    napLabel: $('.nap-label'),
    statLines: $('#stat-lines'),
    statLaunches: $('#stat-launches'),
    statPops: $('#stat-pops'),
  };

  const svgEl = (tag, attrs = {}) => {
    const n = document.createElementNS(NS, tag);
    for (const k in attrs) n.setAttribute(k, attrs[k]);
    return n;
  };

  // ---------- state ----------
  const bubbles = {
    x: 250,
    y: 0,
    vy: 0,
    dir: 1,
    state: 'idle',
    stateT: 0,
    dur: 1.4,
    target: 250,
    fast: false,
    after: null,
    intent: null,
    walk: 0,
    ride: [],
    wheelA: 0,
    squash: 0,
    blinkT: 2.5,
    glow: 0,
    sprayT: 0,
    typeT: 0,
    fxT: 0,
    sayT: 0,
    flyA: 0,
    beats: BEATS[0],
    bites: 0,
    mouth: 'smile',
  };

  const pose = { bob: 0, lean: 0, sx: 1, sy: 1, armL: 8, armR: -8, liftL: 0, liftR: 0, head: 0, faceX: 0 };
  const want = { ...pose };

  const stats = { lines: 1024, pops: 0, launches: 0 };

  function setStat(node, value) {
    if (node.textContent === String(value)) return;
    node.textContent = value;
    node.classList.remove('bump');
    void node.offsetWidth; // restart the bump animation
    node.classList.add('bump');
  }

  function setState(name, opts = {}) {
    bubbles.state = name;
    bubbles.stateT = 0;
    bubbles.dur = opts.dur ?? 3;
    bubbles.after = opts.after || null;
    bubbles.intent = opts.intent || null;
    bubbles.fast = !!opts.fast;
    if (opts.target != null) bubbles.target = clamp(opts.target, MIN_X, MAX_X);
    el.status.textContent = STATUS[name];
  }

  function goType(dur) {
    if (Math.abs(bubbles.x - LAPTOP_X) > 6) {
      setState('skip', {
        target: LAPTOP_X,
        fast: true,
        intent: 'type',
        after: () => setState('type', { dur }),
      });
    } else {
      setState('type', { dur });
    }
  }

  const airborne = () => bubbles.state === 'jump' || bubbles.state === 'fly';

  function jump() {
    setState('jump', { dur: 10 });
    bubbles.vy = REDUCED ? -470 : -620;
  }

  function launch() {
    if (bubbles.state === 'nap') wake(true);
    if (airborne()) return;
    setState('fly', { dur: REDUCED ? 5 : 7 });
    // start the cruise sine at the current x so there is no jump sideways
    bubbles.flyA = Math.asin(clamp((bubbles.x - 500) / 380, -1, 1));
    stats.launches++;
    setStat(el.statLaunches, stats.launches);
    say(pick(SAY.fly));
  }

  function napToggle() {
    if (bubbles.state === 'nap') return wake();
    say(pick(SAY.nap), 1.4);
    setState('nap', { dur: Infinity });
    stage.classList.add('is-napping');
    el.napBtn.setAttribute('aria-pressed', 'true');
    el.napLabel.textContent = 'wake up';
  }

  function wake(silent) {
    stage.classList.remove('is-napping');
    el.napBtn.setAttribute('aria-pressed', 'false');
    el.napLabel.textContent = 'bedtime';
    setState('idle', { dur: rand(1, 1.8) });
    if (!silent) say(pick(SAY.wake));
  }

  function snack() {
    if (bubbles.state === 'nap') wake(true);
    if (airborne()) return;
    setState('snack', { dur: 2.2 });
  }

  function bike() {
    if (bubbles.state === 'nap') wake(true);
    // a lap: far side of the room, across to the other side, then back to the middle
    const far = bubbles.x < 500 ? MAX_X - 30 : MIN_X + 30;
    const near = far > 500 ? MIN_X + 30 : MAX_X - 30;
    setState('bike', { dur: 14 });
    bubbles.ride = [far, near, 500];
    say(pick(SAY.bike));
  }

  function music() {
    if (bubbles.state === 'nap') wake(true);
    setState('music', { dur: 6 });
    bubbles.beats = pick(BEATS);
    say(pick(SAY.music));
  }

  function blow(dur) {
    if (bubbles.state === 'nap') wake(true);
    if (airborne()) return;
    setState('blow', { dur });
    say(pick(SAY.blow));
  }

  function chooseNext() {
    const r = Math.random();
    if (r < 0.3) {
      let tx;
      do { tx = rand(MIN_X, MAX_X); } while (Math.abs(tx - bubbles.x) < 140);
      setState('skip', { target: tx });
      if (Math.random() < 0.2) say(pick(SAY.idle));
    } else if (r < 0.52) {
      goType(rand(3.5, 6));
    } else if (r < 0.66) {
      setState('bop', { dur: rand(2.8, 4.5) });
      if (Math.random() < 0.5) say(pick(SAY.bop));
    } else if (r < 0.78) {
      blow(rand(2.5, 4));
    } else if (r < 0.88) {
      launch();
    } else if (r < 0.94) {
      bike();
    } else {
      jump();
    }
  }

  function arrive() {
    const next = bubbles.after;
    bubbles.after = null;
    if (next) next();
    else setState('idle', { dur: rand(1, 2.5) });
  }

  // ---------- speech bubble ----------
  let speechW = 120;
  function say(text, dur = 1.8) {
    el.speechText.textContent = text;
    speechW = Math.ceil(el.speechText.getComputedTextLength()) + 34;
    el.speechBox.setAttribute('width', speechW);
    el.speech.classList.add('show');
    bubbles.sayT = dur;
  }

  function drawSpeech() {
    let right = bubbles.x < 640;
    const gap = 58 * SIZE;
    if (right && bubbles.x + gap + speechW > 992) right = false;
    if (!right && bubbles.x - gap - speechW < 8) right = true;
    const bx = right ? bubbles.x + gap : bubbles.x - gap;
    const by = FLOOR + bubbles.y - 345 * SIZE;
    el.speech.setAttribute('transform', `translate(${bx.toFixed(1)} ${by.toFixed(1)})`);
    el.speechBox.setAttribute('x', right ? 0 : -speechW);
    el.speechText.setAttribute('x', right ? speechW / 2 : -speechW / 2);
    const flip = right ? '' : 'scale(-1 1)';
    el.speechTail.setAttribute('transform', flip);
    el.speechPatch.setAttribute('transform', flip);
  }

  // ---------- particles ----------
  const parts = [];
  function spawnText(x, y, txt, o = {}) {
    const n = svgEl('text', { class: o.cls || 'spark' });
    n.textContent = txt;
    n.setAttribute('font-size', o.size || 20);
    if (o.color) n.setAttribute('fill', o.color);
    el.particles.append(n);
    parts.push({ n, x, y, vx: o.vx || 0, vy: o.vy || 0, g: o.g ?? 900, life: o.life || 1.2, max: o.life || 1.2, rot: 0, vr: o.spin || 0 });
    trimParticles();
  }

  function spawnDust(x, y) {
    const n = svgEl('circle', { r: rand(3, 6), fill: '#EAD6B2', opacity: 0.8 });
    el.particles.append(n);
    parts.push({ n, x, y, vx: rand(-40, 40), vy: rand(-60, -20), g: 60, life: 0.6, max: 0.6, rot: 0, vr: 0 });
    trimParticles();
  }

  function spawnCrumb(x, y) {
    const n = svgEl('circle', { r: rand(2, 4), fill: '#D9A452', stroke: INK, 'stroke-width': 1.2 });
    el.particles.append(n);
    parts.push({ n, x, y, vx: rand(-90, 90), vy: rand(-180, -60), g: 900, life: 0.8, max: 0.8, rot: 0, vr: 0 });
    trimParticles();
  }

  function spawnSoap(x, y) {
    const r = rand(7, 16);
    const n = svgEl('g');
    n.append(svgEl('circle', { r, fill: '#9CC9E6', 'fill-opacity': 0.25, stroke: '#9CC9E6', 'stroke-width': 2 }));
    n.append(svgEl('path', { d: `M${(-r * 0.6).toFixed(1)} ${(-r * 0.15).toFixed(1)} q${(r * 0.1).toFixed(1)} ${(-r * 0.4).toFixed(1)} ${(r * 0.45).toFixed(1)} ${(-r * 0.45).toFixed(1)}`, stroke: CREAM, 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' }));
    el.particles.append(n);
    const life = rand(1.8, 3.2);
    parts.push({ n, x, y, vx: rand(-20, 90) * AMP, vy: rand(-90, -40), g: -10, life, max: life, rot: 0, vr: 0, soap: true });
    trimParticles();
  }

  function popSoap() {
    stats.pops++;
    setStat(el.statPops, stats.pops);
  }

  function trimParticles() {
    while (parts.length > 90) parts.shift().n.remove();
  }

  function updateParticles(dt) {
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i];
      p.life -= dt;
      if (p.life <= 0) {
        p.n.remove();
        parts.splice(i, 1);
        if (p.soap) popSoap();
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt;
      p.n.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${p.rot.toFixed(1)})`);
      p.n.setAttribute('opacity', Math.min(1, p.life / 0.35).toFixed(2));
    }
  }

  function spray(ch) {
    spawnText(LAPTOP_X + rand(-48, 48), 328, ch || pick(SPRAY), {
      vx: rand(-170, 170) * AMP,
      vy: rand(-520, -300) * (REDUCED ? 0.6 : 1),
      g: 900,
      life: rand(0.9, 1.4),
      size: randInt(16, 27),
      color: pick(SPARK_COLORS),
      spin: rand(-220, 220) * AMP,
    });
  }

  // Maps a point in #arm-r's local coords to scene coords (ignores lean and squash).
  function armRPoint(lx, ly) {
    const a = pose.armR * Math.PI / 180;
    const dx = lx - 38;
    const dy = ly + 192;
    return {
      x: bubbles.x + SIZE * (38 + dx * Math.cos(a) - dy * Math.sin(a)),
      y: FLOOR + bubbles.y + SIZE * (-pose.bob - 192 + dx * Math.sin(a) + dy * Math.cos(a)),
    };
  }

  // ---------- editor ----------
  const MAX_ROWS = 13;
  const MAX_COLS = 34;
  const rows = [
    '// bubcode v5.99 (almost 6)',
    'import { rocket } from "space";',
    '',
    'const age = 5.99;',
    'function why() {',
    '  return why(); // forever',
    '}',
    '',
  ];
  let committed = rows.length;
  let cur = '';
  let autoLine = null;
  let autoIdx = 0;
  let lastUserKey = -10;
  const clock = () => performance.now() / 1000;

  const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const KEYWORDS = /\b(const|let|function|return|if|for|while|try|catch|import|from|new|throw|true|false|else|class|extends)\b/g;

  function highlight(src) {
    let comment = '';
    const ci = src.indexOf('//');
    if (ci >= 0) {
      comment = `<span class="c">${esc(src.slice(ci))}</span>`;
      src = src.slice(0, ci);
    }
    const out = src.split(/("[^"]*"?)/).map((part, i) => {
      if (i % 2) return `<span class="s">${esc(part)}</span>`;
      return esc(part)
        .replace(KEYWORDS, '<span class="k">$1</span>')
        .replace(/\b([a-zA-Z_]\w*)(?=\()/g, '<span class="f">$1</span>');
    });
    return out.join('') + comment;
  }

  function renderCode() {
    const shown = rows.slice(-(MAX_ROWS - 1));
    const first = committed - shown.length + 1;
    const html = shown.map((r, i) => `<div class="row"><span class="ln">${first + i}</span><span class="tx">${highlight(r)}</span></div>`);
    html.push(`<div class="row current"><span class="ln">${committed + 1}</span><span class="tx">${highlight(cur)}<span class="cursor"></span></span></div>`);
    el.code.innerHTML = html.join('');
  }

  function newline() {
    rows.push(cur);
    if (rows.length > 40) rows.splice(0, rows.length - 40);
    cur = '';
    committed++;
    stats.lines++;
    setStat(el.statLines, stats.lines);
  }

  function autoType() {
    if (clock() - lastUserKey < 1.5) return;
    if (!autoLine) {
      autoLine = pick(LINES);
      autoIdx = 0;
      if (cur.length) newline();
    }
    if (Math.random() < 0.02) {
      cur += pick(MASH);
    } else {
      cur += autoLine[autoIdx++];
      if (autoIdx >= autoLine.length) {
        autoLine = null;
        newline();
      }
    }
    if (cur.length > MAX_COLS) newline();
    renderCode();
  }

  function userKey(key) {
    autoLine = null;
    if (key === 'Enter') {
      newline();
    } else if (key === 'Backspace') {
      cur = cur.slice(0, -2); // still a bit generous
    } else {
      const reps = Math.random() < 0.15 ? 2 : 1;
      cur += key.repeat(reps);
      if (cur.length > MAX_COLS) newline();
      spray(key === ' ' ? '_' : key);
    }
    renderCode();
  }

  // ---------- per-frame behaviour ----------
  function update(dt, t) {
    bubbles.stateT += dt;
    const st = bubbles.stateT;
    Object.assign(want, { bob: 0, lean: 0, sx: 1, sy: 1, armL: 8, armR: -8, liftL: 0, liftR: 0, head: 0, faceX: bubbles.dir * 3 });
    let mouth = 'smile';
    let glow = 0;
    let cookie = 0;
    let wand = 0;
    let bites = 0;
    let flying = false;
    let headphones = false;
    let biking = false;
    let eyesShut = false;

    switch (bubbles.state) {
      case 'idle': {
        const b = Math.sin(t * 2.2);
        want.bob = (1 + b * 1) * AMP;
        want.armL = 6 + b * 2;
        want.armR = -6 - b * 2;
        want.head = Math.sin(t * 1.3) * 4 * AMP;
        if (st > bubbles.dur) chooseNext();
        break;
      }
      case 'skip': {
        const speed = (bubbles.fast ? 280 : 160) * (REDUCED ? 0.8 : 1);
        const dx = bubbles.target - bubbles.x;
        if (Math.abs(dx) < 3) {
          bubbles.x = bubbles.target;
          arrive();
          break;
        }
        bubbles.dir = Math.sign(dx);
        bubbles.x += bubbles.dir * Math.min(Math.abs(dx), speed * dt);
        bubbles.walk += dt * (bubbles.fast ? 13 : 9);
        const s = Math.sin(bubbles.walk);
        want.lean = s * 3 * AMP;
        want.liftL = Math.max(0, s) * 18 * AMP;
        want.liftR = Math.max(0, -s) * 18 * AMP;
        want.bob = Math.abs(s) * 10 * AMP;
        want.armL = 20 + s * 22 * AMP;
        want.armR = -20 + s * 22 * AMP;
        want.head = -s * 3 * AMP;
        want.faceX = bubbles.dir * 7;
        mouth = bubbles.fast ? 'grin' : 'smile';
        break;
      }
      case 'type': {
        const p = st * (REDUCED ? 8 : 15);
        const s = 0.5 + 0.5 * Math.sin(p);
        want.armL = 30 + 50 * s * AMP;
        want.armR = -(30 + 50 * (1 - s) * AMP);
        want.head = 6 + Math.sin(p * 0.5) * 3 * AMP;
        want.bob = Math.abs(Math.sin(p)) * 1.5 * AMP;
        want.faceX = 0;
        mouth = Math.sin(st * 3) > 0.3 ? 'o' : 'grin';
        glow = 0.55 + 0.25 * Math.sin(st * 23);
        bubbles.sprayT -= dt;
        if (bubbles.sprayT <= 0) { bubbles.sprayT = REDUCED ? 0.25 : 0.09; spray(); }
        bubbles.typeT -= dt;
        if (bubbles.typeT <= 0) { bubbles.typeT = rand(0.04, 0.09); autoType(); }
        if (st > bubbles.dur) {
          setState('idle', { dur: rand(1.2, 2.5) });
          if (Math.random() < 0.5) say(pick(SAY.type));
        }
        break;
      }
      case 'bop': {
        const beat = st * (REDUCED ? 5 : 9);
        const bounce = Math.abs(Math.sin(beat));
        want.bob = bounce * 20 * AMP;
        want.lean = Math.sin(beat) * 8 * AMP;
        want.sx = 1 + (1 - bounce) * 0.05 * AMP;
        want.sy = 1 - (1 - bounce) * 0.07 * AMP;
        want.armL = 135 + Math.sin(beat * 2) * 25 * AMP;
        want.armR = -135 - Math.sin(beat * 2 + 1.2) * 25 * AMP;
        want.liftL = Math.max(0, Math.sin(beat)) * 10 * AMP;
        want.liftR = Math.max(0, -Math.sin(beat)) * 10 * AMP;
        want.head = Math.sin(beat) * 9 * AMP;
        want.faceX = 0;
        mouth = 'grin';
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0) {
          const singing = bubbles.intent === 'sing';
          bubbles.fxT = REDUCED ? 0.6 : singing ? 0.22 : 0.28;
          spawnText(bubbles.x + rand(-80, 80), FLOOR + bubbles.y - 290 * SIZE, pick(singing ? SING : NOTES), {
            cls: singing ? 'sing' : 'spark', vx: rand(-30, 30), vy: rand(-110, -70), g: 0, life: 1.6, size: singing ? randInt(22, 32) : randInt(20, 30), color: pick(SPARK_COLORS), spin: rand(-40, 40),
          });
        }
        if (st > bubbles.dur) setState('idle', { dur: rand(1, 2) });
        break;
      }
      case 'bike': {
        const target = bubbles.ride[0];
        if (target == null || st > bubbles.dur) {
          setState('idle', { dur: rand(1, 2) });
          break;
        }
        const dx = target - bubbles.x;
        if (Math.abs(dx) < 4) {
          bubbles.ride.shift();
          break;
        }
        bubbles.dir = Math.sign(dx);
        const step = Math.min(Math.abs(dx), 260 * (REDUCED ? 0.6 : 1) * dt);
        bubbles.x += bubbles.dir * step;
        bubbles.wheelA += step / (32 * SIZE) * 180 / Math.PI;
        biking = true;
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0) {
          bubbles.fxT = REDUCED ? 0.4 : 0.12;
          spawnDust(bubbles.x - bubbles.dir * 62 * SIZE, FLOOR - 4);
        }
        break;
      }
      case 'music': {
        const beat = st * (REDUCED ? 4 : 7);
        want.head = Math.sin(beat) * 10 * AMP;
        want.bob = Math.abs(Math.sin(beat)) * 4 * AMP;
        want.lean = Math.sin(beat * 0.5) * 4 * AMP;
        want.armL = 20 + Math.sin(beat) * 10 * AMP;
        want.armR = -20 + Math.sin(beat) * 10 * AMP;
        want.liftR = Math.max(0, Math.sin(beat)) * 6 * AMP; // foot tap
        want.faceX = 0;
        mouth = Math.sin(beat) > 0 ? 'o' : 'grin';
        headphones = true;
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0) {
          bubbles.fxT = REDUCED ? 0.6 : 0.3;
          const word = pick(bubbles.beats);
          spawnText(bubbles.x + rand(-90, 90), FLOOR + bubbles.y - 300 * SIZE, word, {
            cls: word.length > 1 ? 'sing' : 'spark', vx: rand(-30, 30), vy: rand(-110, -70), g: 0, life: 1.6, size: word.length > 10 ? randInt(18, 24) : randInt(22, 32), color: pick(SPARK_COLORS), spin: rand(-30, 30),
          });
        }
        if (st > bubbles.dur) setState('idle', { dur: rand(1, 2) });
        break;
      }
      case 'jump': {
        bubbles.vy += 2000 * dt;
        bubbles.y += bubbles.vy * dt;
        want.armL = 150;
        want.armR = -150;
        want.liftL = 16;
        want.liftR = 16;
        want.faceX = 0;
        mouth = 'grin';
        if (bubbles.y >= 0 && bubbles.vy > 0) {
          bubbles.y = 0;
          bubbles.vy = 0;
          bubbles.squash = 1;
          setState('idle', { dur: rand(0.8, 1.6) });
        }
        break;
      }
      case 'nap': {
        want.lean = Math.sin(t * 1.1) * 3 * AMP;
        want.head = 14 + Math.sin(t * 1.1) * 3 * AMP;
        want.armL = 4;
        want.armR = -4;
        want.faceX = 0;
        mouth = 'flat';
        eyesShut = true;
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0) {
          bubbles.fxT = 1.3;
          spawnText(bubbles.x + 40, FLOOR - 330 * SIZE, pick(['z', 'Z', 'zz', '// zzz']), {
            cls: 'zzz', vx: 28, vy: -38, g: 0, life: 3, size: randInt(20, 32), spin: 6,
          });
        }
        break;
      }
      case 'snack': {
        want.armR = 124;
        want.armL = 14;
        want.head = -4;
        want.faceX = 0;
        cookie = 1;
        bites = st > 1.6 ? 3 : st > 1.1 ? 2 : st > 0.6 ? 1 : 0;
        mouth = Math.floor(st / 0.16) % 2 ? 'o' : 'smile';
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0 && st > 0.35) {
          bubbles.fxT = 0.12;
          spawnCrumb(bubbles.x + rand(-10, 10), FLOOR + bubbles.y - 224 * SIZE);
        }
        if (st > bubbles.dur) {
          say(pick(SAY.snack));
          setState('bop', { dur: 2.6 });
        }
        break;
      }
      case 'blow': {
        want.armR = -120;
        want.armL = 14;
        want.head = 5;
        want.faceX = 4;
        wand = 1;
        mouth = st > 0.4 ? 'o' : 'smile';
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0 && st > 0.4) {
          bubbles.fxT = REDUCED ? 0.4 : rand(0.12, 0.25);
          const p = armRPoint(20, -84); // the wand's loop
          spawnSoap(p.x, p.y);
        }
        if (st > bubbles.dur) setState('idle', { dur: rand(1, 2) });
        break;
      }
      case 'fly': {
        // take off straight up, loop around the room on a sine, then land where we are
        const UP = 0.9;
        const DOWN = 1.2;
        const cruise = bubbles.dur - UP - DOWN;
        const loopY = (u) => -130 - Math.sin(u * 2.6) * 35 * AMP;
        const ease = (k) => 1 - (1 - k) * (1 - k);
        const prevX = bubbles.x;
        if (st < UP) {
          bubbles.y = -130 * ease(st / UP);
        } else if (st < UP + cruise) {
          const u = st - UP;
          bubbles.x = 500 + 380 * Math.sin(bubbles.flyA + u * 1.3 * AMP);
          bubbles.y = loopY(u);
        } else if (st < bubbles.dur) {
          bubbles.y = loopY(cruise) * (1 - ease((st - UP - cruise) / DOWN));
        } else {
          bubbles.y = 0;
          bubbles.squash = 1;
          setState('idle', { dur: rand(1, 2) });
          say(pick(SAY.land));
          break;
        }
        const vx = (bubbles.x - prevX) / Math.max(dt, 1e-3);
        if (Math.abs(vx) > 5) bubbles.dir = Math.sign(vx);
        want.lean = clamp(vx * 0.05, -18, 18);
        want.armL = 165;
        want.armR = -165;
        want.liftL = 4;
        want.liftR = 4;
        want.faceX = bubbles.dir * 5;
        mouth = 'grin';
        flying = true;
        bubbles.fxT -= dt;
        if (bubbles.fxT <= 0) {
          bubbles.fxT = REDUCED ? 0.2 : 0.05;
          spawnText(bubbles.x + rand(-16, 16), FLOOR + bubbles.y + 20, pick(TRAIL), {
            vx: rand(-40, 40), vy: rand(60, 160), g: 300, life: 0.7, size: randInt(16, 24), color: pick(['#E5553B', '#F2B33D']),
          });
        }
        break;
      }
    }

    // smooth the pose toward its target
    const k = 1 - Math.exp(-dt * 22);
    for (const key in pose) pose[key] += (want[key] - pose[key]) * k;

    bubbles.squash = Math.max(0, bubbles.squash - dt * 5);
    bubbles.glow += (glow - bubbles.glow) * (1 - Math.exp(-dt * 10));

    // blink
    bubbles.blinkT -= dt;
    let eye = 1;
    if (bubbles.blinkT < 0) {
      eye = 0.1;
      if (bubbles.blinkT < -0.13) bubbles.blinkT = rand(2, 5);
    }
    if (eyesShut) eye = 0.08;

    if (bubbles.sayT > 0) {
      bubbles.sayT -= dt;
      if (bubbles.sayT <= 0) el.speech.classList.remove('show');
    }

    draw(eye, mouth, cookie, wand, bites, flying, headphones, biking);
  }

  // two-bone leg: hip on the seat, foot on a pedal; knee bends forward
  const HIP = [-14, -108];
  const KNEE_LOCAL = -64;
  const ANKLE_LOCAL = -18;
  const THIGH = KNEE_LOCAL - HIP[1];
  const SHIN = ANKLE_LOCAL - KNEE_LOCAL;
  const CRANK_R = 20;
  function poseRiderLeg(leg, fx, fy, tilt) {
    const vx = fx - HIP[0];
    const vy = fy - HIP[1];
    const d = clamp(Math.hypot(vx, vy), Math.abs(THIGH - SHIN) + 0.1, THIGH + SHIN - 0.1);
    const bend = Math.acos((THIGH * THIGH + d * d - SHIN * SHIN) / (2 * THIGH * d));
    const thighA = Math.atan2(vy, vx) - bend;
    const kx = HIP[0] + THIGH * Math.cos(thighA);
    const ky = HIP[1] + THIGH * Math.sin(thighA);
    const shinA = Math.atan2(fy - ky, fx - kx);
    const deg = 180 / Math.PI;
    leg.thigh.setAttribute('transform', `rotate(${(thighA * deg - 90).toFixed(1)} ${HIP[0]} ${HIP[1]})`);
    leg.shin.setAttribute('transform', `rotate(${((shinA - thighA) * deg).toFixed(1)} ${HIP[0]} ${KNEE_LOCAL})`);
    leg.shoe.setAttribute('transform', `rotate(${(90 - shinA * deg + tilt).toFixed(1)} ${HIP[0]} ${ANKLE_LOCAL})`);
  }

  function draw(eye, mouth, cookie, wand, bites, flying, headphones, biking) {
    const sq = bubbles.squash * AMP;
    const sx = pose.sx * (1 + 0.1 * sq);
    const sy = pose.sy * (1 - 0.14 * sq);
    el.root.setAttribute('transform', `translate(${bubbles.x.toFixed(1)} ${(FLOOR + bubbles.y).toFixed(1)}) scale(${SIZE})`);
    el.body.setAttribute('transform', `translate(0 ${(-pose.bob).toFixed(2)}) rotate(${pose.lean.toFixed(2)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    el.shadow.setAttribute('transform', `translate(0 ${(-bubbles.y / SIZE).toFixed(1)}) scale(${(1 - Math.min(0.5, -bubbles.y / 260)).toFixed(3)} 1)`);
    el.legL.setAttribute('transform', `translate(0 ${(-pose.liftL).toFixed(2)})`);
    el.legR.setAttribute('transform', `translate(0 ${(-pose.liftR).toFixed(2)})`);
    el.armL.setAttribute('transform', `rotate(${pose.armL.toFixed(2)} -38 -192)`);
    el.armR.setAttribute('transform', `rotate(${pose.armR.toFixed(2)} 38 -192)`);
    el.head.setAttribute('transform', `rotate(${pose.head.toFixed(2)} 0 -205)`);
    el.face.setAttribute('transform', `translate(${pose.faceX.toFixed(2)} 0)`);
    for (const lid of el.lids) lid.setAttribute('transform', `scale(1 ${eye})`);
    el.glow.setAttribute('opacity', bubbles.glow.toFixed(2));
    el.cookie.setAttribute('opacity', cookie);
    el.wand.setAttribute('opacity', wand);
    if (bites !== bubbles.bites) {
      bubbles.bites = bites;
      el.bites.forEach((b, i) => b.setAttribute('opacity', i < bites ? 1 : 0));
    }
    el.helmet.setAttribute('opacity', flying ? 1 : 0);
    el.headphones.setAttribute('opacity', headphones ? 1 : 0);
    el.bike.setAttribute('opacity', biking ? 1 : 0);
    if (biking) {
      el.bike.setAttribute('transform', `scale(${bubbles.dir} 1)`);
      const a = bubbles.wheelA.toFixed(1);
      el.wheels.forEach((w) => w.setAttribute('transform', `rotate(${a} ${w.dataset.cx} -34)`));
      const crankA = bubbles.wheelA * 0.8;
      el.crank.setAttribute('transform', `rotate(${crankA.toFixed(1)} 0 -36)`);
      const c = crankA * Math.PI / 180;
      const sx = CRANK_R * Math.sin(c);
      const sy = CRANK_R * Math.cos(c);
      // toes dip as each foot pushes forward and down
      poseRiderLeg(el.rlegs[0], sx, -36 - sy, 10 * Math.sin(c));
      poseRiderLeg(el.rlegs[1], -sx, -36 + sy, -10 * Math.sin(c));
      el.rider.setAttribute('transform', `translate(0 ${(-1.5 * Math.abs(Math.sin(c))).toFixed(2)})`);
    }
    el.body.setAttribute('opacity', biking ? 0 : 1);
    for (const f of el.flames) {
      f.setAttribute('opacity', flying ? 1 : 0);
      if (flying) f.setAttribute('transform', `scale(1 ${rand(0.7, 1.25).toFixed(2)})`);
    }
    if (mouth !== bubbles.mouth) {
      bubbles.mouth = mouth;
      el.mouth.setAttribute('d', MOUTHS[mouth][0]);
      el.mouth.setAttribute('fill', MOUTHS[mouth][1]);
      el.teeth.setAttribute('opacity', mouth === 'smile' || mouth === 'grin' ? 1 : 0);
    }
    if (el.speech.classList.contains('show')) drawSpeech();
  }

  // ---------- input ----------
  function poke() {
    if (bubbles.state === 'nap') return wake();
    if (airborne()) return;
    jump();
    say(pick(SAY.poke), 1.2);
  }

  function toScene(e) {
    const pt = scene.createSVGPoint();
    pt.x = e.clientX;
    pt.y = e.clientY;
    return pt.matrixTransform(scene.getScreenCTM().inverse());
  }

  el.root.addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    poke();
  });

  el.root.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      poke();
    }
  });

  scene.addEventListener('pointerdown', (e) => {
    if (bubbles.state === 'nap') return wake();
    if (airborne() || bubbles.state === 'snack') return;
    const p = toScene(e);
    setState('skip', { target: p.x, fast: Math.abs(p.x - bubbles.x) > 320 });
  });

  window.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key;
    if (k.length !== 1 && k !== 'Enter' && k !== 'Backspace') return;
    const interactive = e.target.closest && e.target.closest('button, a, input, textarea, #bubbles');
    if (interactive && (k === 'Enter' || k === ' ')) return;
    if (k === ' ') e.preventDefault();

    if (bubbles.state === 'nap') {
      if (!el.speech.classList.contains('show')) say(pick(SAY.napKey));
      return;
    }
    lastUserKey = clock();
    userKey(k);
    if (bubbles.state === 'type') {
      bubbles.dur = Math.max(bubbles.dur, bubbles.stateT + 2.2);
    } else if (bubbles.state === 'skip' && bubbles.intent === 'type') {
      // already on the way to the laptop
    } else if (!airborne() && bubbles.state !== 'snack') {
      goType(2.6);
    }
  });

  document.querySelector('.controls').addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn || airborne()) return;
    switch (btn.dataset.action) {
      case 'launch':
        launch();
        break;
      case 'bike':
        bike();
        break;
      case 'type':
        if (bubbles.state === 'nap') wake(true);
        goType(5);
        break;
      case 'music':
        music();
        break;
      case 'snack':
        snack();
        break;
      case 'blow':
        blow(4);
        break;
      case 'dance':
        if (bubbles.state === 'nap') wake(true);
        setState('bop', { dur: 6 });
        say('freeze dance!');
        break;
      case 'nap':
        napToggle();
        break;
    }
  });

  // ---------- go ----------
  renderCode();
  setState('idle', { dur: 1.6 });
  const hello = () => setTimeout(() => {
    say(pick(SAY.hello), 2.4);
    if (!airborne()) setState('bop', { dur: 3.5, intent: 'sing' });
  }, 600);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(hello);
  else hello();

  let last = performance.now();
  let T = 0;
  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    T += dt;
    update(dt, T);
    updateParticles(dt);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
