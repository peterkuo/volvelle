'use strict';

(() => {
  const M = VolvelleMath;
  const el = id => document.getElementById(id);
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STORAGE_KEY = 'volvelle.state';
  const LANG_KEY = 'volvelle.language';
  const SCHEMA_VERSION = 1;

  // Safe persistence wrappers (Safari private mode / quota / corrupt JSON)
  function safeGet(key) {
    try { return localStorage.getItem(key); } catch { return null; }
  }
  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch { /* ignore */ }
  }
  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch { /* ignore */ }
  }

  // Global friendly error escape hatch
  const errorBanner = el('errorBanner');
  function showFatalNotice() {
    if (errorBanner) errorBanner.hidden = false;
  }
  window.addEventListener('error', showFatalNotice);
  window.addEventListener('unhandledrejection', showFatalNotice);

  // Language initialization
  const languageSelect = el('language');
  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  if (!choice) choice = matchLanguage(safeGet(LANG_KEY));

  languageSelect.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) {
    languageSelect.add(new Option(text.name, code));
  }

  function currentLang() {
    return choice || detectLanguage(navigator.languages, navigator.language);
  }
  function t(key) {
    const lang = currentLang();
    return messages[lang]?.[key] ?? messages.en[key] ?? key;
  }

  // Header version display (R042 + Beta mark, pure non-clickable text)
  const versionText = `${RELEASE} · Beta`;
  el('version').textContent = versionText;
  const activeVer = el('activeVersion');
  if (activeVer) activeVer.textContent = RELEASE;

  function getBakeDefaultDensity(ing, cupMl = state.cupMl) {
    return ing.gramsPerCup * (cupMl / 240);
  }

  // Default state
  function makeDefaultState() {
    const defaultCupMl = 236.588;
    const fxInit = M.alignInnerToRatio(0, 0.215);
    const bakeInit = M.alignInnerToRatio(0, M.BAKE_INGREDIENTS[0].gramsPerCup * (defaultCupMl / 240));
    return {
      schemaVersion: SCHEMA_VERSION,
      dial: 'fx',
      sound: true,
      haptics: true,
      hintDismissed: false,
      cupMl: defaultCupMl,
      fx: {
        from: 'JPY',
        to: 'TWD',
        rate: 0.215,
        scale: 100,
        locked: true,
        outerRot: 0,
        innerRot: fxInit.innerRot,
        baseExp: fxInit.baseExp
      },
      shoe: {
        mode: 'usM',
        locked: true,
        outerRot: -10 * (360 / M.SHOE_TABLE.length), // 27.0 cm / EU 42
        innerRot: -10 * (360 / M.SHOE_TABLE.length)
      },
      cloth: {
        mode: 'tops',
        locked: true,
        outerRot: -3 * (360 / M.CLOTH_TOPS.length), // M
        innerRot: -3 * (360 / M.CLOTH_TOPS.length)
      },
      temp: {
        locked: true,
        outerRot: M.tempRotForC(180),
        innerRot: M.tempRotForC(180)
      },
      bake: {
        ing: 'apFlour',
        scale: 1,
        locked: true,
        customDensity: null,
        outerRot: 0,
        innerRot: bakeInit.innerRot,
        baseExp: bakeInit.baseExp
      }
    };
  }

  function loadState() {
    const base = makeDefaultState();
    const raw = safeGet(STORAGE_KEY);
    if (!raw) return base;
    let parsed;
    try { parsed = JSON.parse(raw); } catch { return base; }
    if (!parsed || typeof parsed !== 'object') return base;
    if (M.DIAL_IDS.includes(parsed.dial)) base.dial = parsed.dial;
    if (typeof parsed.sound === 'boolean') base.sound = parsed.sound;
    if (typeof parsed.haptics === 'boolean') base.haptics = parsed.haptics;
    if (typeof parsed.hintDismissed === 'boolean') base.hintDismissed = parsed.hintDismissed;
    if (parsed.cupMl === 240 || parsed.cupMl === 236.588) base.cupMl = parsed.cupMl;

    if (parsed.fx && typeof parsed.fx === 'object') {
      const f = parsed.fx;
      base.fx.from = M.sanitizeCode(f.from, base.fx.from);
      base.fx.to = M.sanitizeCode(f.to, base.fx.to);
      if (Number.isFinite(f.rate) && f.rate >= 0.0001 && f.rate <= 100000) base.fx.rate = f.rate;
      if (M.FX_SCALES.includes(f.scale)) base.fx.scale = f.scale;
      if (typeof f.locked === 'boolean') base.fx.locked = f.locked;
      if (Number.isFinite(f.outerRot)) base.fx.outerRot = f.outerRot;
      if (Number.isFinite(f.innerRot)) base.fx.innerRot = f.innerRot;
      if (Number.isInteger(f.baseExp)) base.fx.baseExp = f.baseExp;
      if (base.fx.locked || !Number.isInteger(f.baseExp)) {
        const aligned = M.alignInnerToRatio(base.fx.outerRot, base.fx.rate);
        base.fx.innerRot = aligned.innerRot;
        base.fx.baseExp = aligned.baseExp;
      }
    }
    if (parsed.shoe && typeof parsed.shoe === 'object') {
      const s = parsed.shoe;
      if (['usM', 'usW', 'uk'].includes(s.mode)) base.shoe.mode = s.mode;
      if (typeof s.locked === 'boolean') base.shoe.locked = s.locked;
      if (Number.isFinite(s.outerRot)) base.shoe.outerRot = s.outerRot;
      if (Number.isFinite(s.innerRot)) base.shoe.innerRot = s.innerRot;
    }
    if (parsed.cloth && typeof parsed.cloth === 'object') {
      const c = parsed.cloth;
      if (['tops', 'waist'].includes(c.mode)) base.cloth.mode = c.mode;
      if (typeof c.locked === 'boolean') base.cloth.locked = c.locked;
      if (Number.isFinite(c.outerRot)) base.cloth.outerRot = c.outerRot;
      if (Number.isFinite(c.innerRot)) base.cloth.innerRot = c.innerRot;
    }
    if (parsed.temp && typeof parsed.temp === 'object') {
      const tm = parsed.temp;
      if (typeof tm.locked === 'boolean') base.temp.locked = tm.locked;
      if (Number.isFinite(tm.outerRot)) base.temp.outerRot = tm.outerRot;
      if (Number.isFinite(tm.innerRot)) base.temp.innerRot = tm.innerRot;
    }
    if (parsed.bake && typeof parsed.bake === 'object') {
      const b = parsed.bake;
      if (M.BAKE_INGREDIENTS.some(i => i.id === b.ing)) base.bake.ing = b.ing;
      if (M.BAKE_SCALES.includes(b.scale)) base.bake.scale = b.scale;
      if (typeof b.locked === 'boolean') base.bake.locked = b.locked;
      if (Number.isFinite(b.customDensity) && b.customDensity > 0 && b.customDensity <= 5000) {
        base.bake.customDensity = b.customDensity;
      }
      if (Number.isFinite(b.outerRot)) base.bake.outerRot = b.outerRot;
      if (Number.isFinite(b.innerRot)) base.bake.innerRot = b.innerRot;
      if (Number.isInteger(b.baseExp)) base.bake.baseExp = b.baseExp;
      if (base.bake.locked) {
        const ing = M.BAKE_INGREDIENTS.find(i => i.id === base.bake.ing) || M.BAKE_INGREDIENTS[0];
        const targetDensity = base.bake.customDensity ?? getBakeDefaultDensity(ing, base.cupMl);
        const aligned = M.alignInnerToRatio(base.bake.outerRot, targetDensity);
        base.bake.innerRot = aligned.innerRot;
        base.bake.baseExp = aligned.baseExp;
      }
    }
    return base;
  }

  let saveTimer = null;
  function saveState() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      safeSet(STORAGE_KEY, JSON.stringify(state));
    }, 120);
  }
  function saveStateNow() {
    clearTimeout(saveTimer);
    safeSet(STORAGE_KEY, JSON.stringify(state));
  }

  const state = loadState();
  el('errorReset').onclick = () => {
    safeRemove(STORAGE_KEY);
    safeRemove(LANG_KEY);
    choice = null;
    errorBanner.hidden = true;
    Object.assign(state, makeDefaultState());
    translate();
  };

  // Apply one-shot share hash if present (keeps normal preferences safe on invalid input)
  const sharePatch = M.parseShareHash(location.hash);
  if (sharePatch) {
    state.dial = sharePatch.dial;
    if (sharePatch.fxFrom && sharePatch.fxTo) {
      state.fx.from = sharePatch.fxFrom;
      state.fx.to = sharePatch.fxTo;
    }
    if (typeof sharePatch.fxScale === 'number') state.fx.scale = sharePatch.fxScale;
    if (typeof sharePatch.fxRate === 'number' || typeof sharePatch.fxVal === 'number') {
      if (typeof sharePatch.fxRate === 'number') state.fx.rate = sharePatch.fxRate;
      const outRot = typeof sharePatch.fxVal === 'number' ? M.rotForLogValue(sharePatch.fxVal) : 0;
      const aligned = M.alignInnerToRatio(outRot, state.fx.rate);
      state.fx.outerRot = outRot;
      state.fx.innerRot = aligned.innerRot;
      state.fx.baseExp = aligned.baseExp;
      state.fx.locked = true;
    }
    if (typeof sharePatch.tempC === 'number') {
      state.temp.outerRot = M.tempRotForC(sharePatch.tempC);
      state.temp.innerRot = state.temp.outerRot;
      state.temp.locked = true;
    }
    if (typeof sharePatch.bakeScale === 'number') state.bake.scale = sharePatch.bakeScale;
    if (sharePatch.bakeIng || typeof sharePatch.bakeCups === 'number' || typeof sharePatch.bakeDensity === 'number') {
      if (sharePatch.bakeIng) state.bake.ing = sharePatch.bakeIng;
      const ing = M.BAKE_INGREDIENTS.find(i => i.id === state.bake.ing) || M.BAKE_INGREDIENTS[0];
      state.bake.customDensity = typeof sharePatch.bakeDensity === 'number' ? sharePatch.bakeDensity : null;
      const density = state.bake.customDensity ?? getBakeDefaultDensity(ing, state.cupMl);
      const outRot = typeof sharePatch.bakeCups === 'number' ? M.rotForLogValue(sharePatch.bakeCups) : 0;
      const aligned = M.alignInnerToRatio(outRot, density);
      state.bake.outerRot = outRot;
      state.bake.innerRot = aligned.innerRot;
      state.bake.baseExp = aligned.baseExp;
      state.bake.locked = true;
    }
    if (sharePatch.shoeMode) state.shoe.mode = sharePatch.shoeMode;
    if (typeof sharePatch.shoeIdx === 'number') {
      const ang = -sharePatch.shoeIdx * (360 / M.SHOE_TABLE.length);
      state.shoe.outerRot = ang;
      state.shoe.innerRot = ang;
    }
    if (sharePatch.clothMode || typeof sharePatch.clothIdx === 'number') {
      if (sharePatch.clothMode) state.cloth.mode = sharePatch.clothMode;
      const list = state.cloth.mode === 'waist' ? M.CLOTH_WAIST : M.CLOTH_TOPS;
      const idx = typeof sharePatch.clothIdx === 'number' ? sharePatch.clothIdx : 0;
      const ang = -idx * (360 / list.length);
      state.cloth.outerRot = ang;
      state.cloth.innerRot = ang;
    }
  }

  // DOM references
  const svg = el('volvelle');
  const outerRing = el('outerRing');
  const innerWheel = el('innerWheel');
  const outerKnurl = el('outerKnurl');
  const outerMarks = el('outerMarks');
  const innerMarks = el('innerMarks');
  const latchClasp = el('latchClasp');
  const latchBody = el('latchBody');
  const latchDot = el('latchDot');
  const centerRivet = el('centerRivet');
  const outerLabel = el('outerLabel');
  const innerLabel = el('innerLabel');
  const outerValue = el('outerValue');
  const innerValue = el('innerValue');
  const outerSub = el('outerSub');
  const innerSub = el('innerSub');
  const detailLine = el('detailLine');
  const lockBtn = el('lockBtn');
  const lockLabel = el('lockLabel');
  const scaleBtn = el('scaleBtn');
  const scaleLabel = el('scaleLabel');
  const modeBtn = el('modeBtn');
  const modeLabel = el('modeLabel');
  const editRateBtn = el('editRateBtn');
  const resetBtn = el('resetBtn');
  const gestureHint = el('gestureHint');
  const ingredientRow = el('ingredientRow');
  const ingredientSelect = el('ingredientSelect');
  const bakeQuickRow = el('bakeQuickRow');
  const tempQuickRow = el('tempQuickRow');
  const helpDialog = el('helpDialog');
  const fxDialog = el('fxDialog');
  const toastEl = el('toast');
  const prefCupSize = el('prefCupSize');
  const prefSound = el('prefSound');
  const prefHaptics = el('prefHaptics');

  if (state.hintDismissed && gestureHint) gestureHint.classList.add('is-dismissed');

  // Toast helper (Top Layer popover so it stays visible above open dialogs, ~1.8s)
  let toastTimer = null;
  function showToast(text) {
    clearTimeout(toastTimer);
    toastEl.textContent = text;
    toastEl.hidden = false;
    try { if (typeof toastEl.showPopover === 'function') toastEl.showPopover(); } catch { /* ignore */ }
    toastTimer = setTimeout(() => {
      try { if (typeof toastEl.hidePopover === 'function') toastEl.hidePopover(); } catch { /* ignore */ }
      toastEl.hidden = true;
    }, 1800);
  }

  // Web Audio cardstock/brass detent click (strictly one-shot, zero silent loops)
  let audioCtx = null;
  let noiseBuf = null;
  function ensureAudio() {
    if (!state.sound) return null;
    try {
      if (!audioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (!Ctx) return null;
        audioCtx = new Ctx();
        const len = Math.floor(audioCtx.sampleRate * 0.025);
        noiseBuf = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
        const data = noiseBuf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (audioCtx.sampleRate * 0.0045));
        }
      }
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
      return audioCtx;
    } catch {
      return null;
    }
  }

  function playClick(kind = 'minor') {
    if (state.haptics && typeof navigator.vibrate === 'function') {
      try { navigator.vibrate(kind === 'latch' ? 10 : kind === 'major' ? 5 : 2); } catch { /* ignore */ }
    }
    const ctx = ensureAudio();
    if (!ctx || !noiseBuf) return;
    try {
      const now = ctx.currentTime;
      const noiseSource = ctx.createBufferSource();
      noiseSource.buffer = noiseBuf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(kind === 'latch' ? 1150 : kind === 'major' ? 1680 : 2100, now);
      filter.Q.setValueAtTime(kind === 'latch' ? 3.2 : 2.1, now);
      const gain = ctx.createGain();
      const amp = kind === 'latch' ? 0.16 : kind === 'major' ? 0.11 : 0.05;
      gain.gain.setValueAtTime(amp, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.026);
      noiseSource.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      noiseSource.start(now);
    } catch { /* ignore audio errors */ }
  }

  // Suspend audio context cleanly when backgrounded or toggled off
  function suspendAudio() {
    try {
      if (audioCtx && audioCtx.state === 'running') audioCtx.suspend().catch(() => {});
    } catch { /* ignore */ }
  }

  // SVG helper
  function svgEl(tag, attrs, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Build tactile knurled rim notches once (60 fine grips around edge)
  function buildKnurl() {
    const frag = document.createDocumentFragment();
    for (let i = 0; i < 60; i++) {
      const deg = i * 6;
      const rad = (deg - 90) * Math.PI / 180;
      const r1 = 174;
      const r2 = i % 5 === 0 ? 180 : 178;
      frag.appendChild(svgEl('line', {
        x1: (Math.cos(rad) * r1).toFixed(2),
        y1: (Math.sin(rad) * r1).toFixed(2),
        x2: (Math.cos(rad) * r2).toFixed(2),
        y2: (Math.sin(rad) * r2).toFixed(2),
        stroke: i % 5 === 0 ? '#7a7364' : '#4a4f4a',
        'stroke-width': i % 5 === 0 ? '1.3' : '0.9'
      }));
    }
    outerKnurl.appendChild(frag);
  }

  function addRadialTick(parent, deg, rIn, rOut, stroke, width) {
    const rad = (deg - 90) * Math.PI / 180;
    parent.appendChild(svgEl('line', {
      x1: (Math.cos(rad) * rIn).toFixed(2),
      y1: (Math.sin(rad) * rIn).toFixed(2),
      x2: (Math.cos(rad) * rOut).toFixed(2),
      y2: (Math.sin(rad) * rOut).toFixed(2),
      stroke,
      'stroke-width': String(width),
      'stroke-linecap': 'round'
    }));
  }

  function addRadialLabel(parent, deg, radius, text, fill, size, weight = '600') {
    const node = svgEl('text', {
      x: '0',
      y: String(-radius),
      'text-anchor': 'middle',
      'dominant-baseline': 'central',
      fill,
      'font-size': String(size),
      'font-weight': weight,
      transform: `rotate(${deg.toFixed(2)})`
    }, text);
    parent.appendChild(node);
  }

  function drawLogScale(parent, radiusTickBase, radiusLabel, dir, inkMain, inkSub, inkMajor, isBake) {
    const frag = document.createDocumentFragment();
    // Minor ticks for [1..10]
    for (let k = 10; k < 100; k++) {
      const v = k / 10;
      const deg = 360 * Math.log10(v);
      const isInt = k % 10 === 0;
      const isHalf = k % 5 === 0 && !isInt;
      // Avoid overcrowding above 5
      if (v > 6 && k % 2 !== 0) continue;
      if (isInt) {
        addRadialTick(frag, deg, radiusTickBase, radiusTickBase + dir * 18, inkMajor, 2);
        addRadialLabel(frag, deg, radiusLabel, String(k / 10), inkMain, 16, '700');
      } else if (isHalf) {
        addRadialTick(frag, deg, radiusTickBase, radiusTickBase + dir * 12, inkMain, 1.3);
        if (v < 3.6) {
          addRadialLabel(frag, deg, radiusLabel, v.toFixed(1), inkSub, 9.5, '500');
        }
      } else {
        addRadialTick(frag, deg, radiusTickBase, radiusTickBase + dir * 7, inkSub, 0.85);
      }
    }
    // Helpful sub-labels on 1..2
    for (const v of [1.2, 1.4, 1.6, 1.8]) {
      const deg = 360 * Math.log10(v);
      if (dir > 0) addRadialLabel(frag, deg, radiusLabel - 1, v.toFixed(1), inkSub, 8.2, '500');
    }
    // Crisp baking fraction cue labels on outer ring (1.25, 2.5, 3.33, 5.0, 6.67, 7.5)
    if (isBake) {
      const fracs = [
        [1.25, '⅛'], [2.5, '¼'], [3.333, '⅓'], [5.0, '½'], [6.667, '⅔'], [7.5, '¾']
      ];
      for (const [val, lbl] of fracs) {
        const deg = 360 * Math.log10(val);
        addRadialLabel(frag, deg, radiusLabel + dir * 13, lbl, '#e4c481', 10, '600');
      }
    }
    parent.appendChild(frag);
  }

  function renderScaleGeometry() {
    outerMarks.replaceChildren();
    innerMarks.replaceChildren();
    const d = state.dial;

    if (d === 'fx' || d === 'bake') {
      drawLogScale(outerMarks, 122, 156, 1, '#f3eee2', '#aba596', '#e2c27f', d === 'bake');
      drawLogScale(innerMarks, 114, 86, -1, '#2a2620', '#6d6455', '#8f6324', false);
      return;
    }

    if (d === 'shoe') {
      const list = M.SHOE_TABLE;
      const step = 360 / list.length;
      const oFrag = document.createDocumentFragment();
      const iFrag = document.createDocumentFragment();
      list.forEach((row, idx) => {
        const deg = idx * step;
        addRadialTick(oFrag, deg, 122, 138, '#e2c27f', 1.6);
        addRadialLabel(oFrag, deg, 156, String(row.eu), '#f3eee2', 12.5, '700');
        addRadialTick(oFrag, deg + step / 2, 122, 128, '#7a7568', 0.8);

        addRadialTick(iFrag, deg, 114, 100, '#8f6324', 1.5);
        const val = row[state.shoe.mode];
        addRadialLabel(iFrag, deg, 88, String(val), '#26231e', 11.5, '700');
        addRadialLabel(iFrag, deg, 72, String(row.cm), '#786b57', 7.8, '500');
      });
      outerMarks.appendChild(oFrag);
      innerMarks.appendChild(iFrag);
      return;
    }

    if (d === 'cloth') {
      const isWaist = state.cloth.mode === 'waist';
      const list = isWaist ? M.CLOTH_WAIST : M.CLOTH_TOPS;
      const step = 360 / list.length;
      const oFrag = document.createDocumentFragment();
      const iFrag = document.createDocumentFragment();
      list.forEach((row, idx) => {
        const deg = idx * step;
        addRadialTick(oFrag, deg, 122, 140, '#e2c27f', 1.8);
        addRadialLabel(oFrag, deg, 156, isWaist ? `${row.inch}"` : row.int, '#f3eee2', isWaist ? 13 : 14.5, '700');
        addRadialTick(oFrag, deg + step / 2, 122, 129, '#7a7568', 0.9);

        addRadialTick(iFrag, deg, 114, 98, '#8f6324', 1.6);
        addRadialLabel(iFrag, deg, 86, isWaist ? `${row.cm}` : `EU ${row.eu}`, '#26231e', isWaist ? 12 : 10, '700');
        addRadialLabel(iFrag, deg, 70, row.jp, '#786b57', 8.5, '500');
      });
      outerMarks.appendChild(oFrag);
      innerMarks.appendChild(iFrag);
      return;
    }

    if (d === 'temp') {
      const oFrag = document.createDocumentFragment();
      const iFrag = document.createDocumentFragment();
      for (let c = M.TEMP_RANGE.minC; c <= M.TEMP_RANGE.maxC; c += 5) {
        const deg = M.tempCAngle(c);
        const isMajor = c % 20 === 0;
        const isMid = c % 10 === 0 && !isMajor;
        addRadialTick(oFrag, deg, 122, isMajor ? 140 : isMid ? 133 : 128, isMajor ? '#e2c27f' : '#9c9688', isMajor ? 1.8 : 0.9);
        if (c % 40 === 0 || c === 0 || c === 100 || c === 180) {
          addRadialLabel(oFrag, deg, 156, `${c}°`, c === 100 || c === 0 ? '#e8c982' : '#f3eee2', 11.5, '700');
        }
        const f = Math.round(M.cToF(c));
        addRadialTick(iFrag, deg, 114, isMajor ? 100 : isMid ? 106 : 109, isMajor ? '#8f6324' : '#9d9078', isMajor ? 1.5 : 0.8);
        if (c % 40 === 0 || c === 0 || c === 100 || c === 180) {
          addRadialLabel(iFrag, deg, 86, `${f}°`, '#26231e', 10.5, '700');
        }
      }
      // Subtle brass end-stop markers at -40°C and +260°C
      for (const endC of [M.TEMP_RANGE.minC, M.TEMP_RANGE.maxC]) {
        const deg = M.tempCAngle(endC);
        const rad = (deg - 90) * Math.PI / 180;
        oFrag.appendChild(svgEl('circle', {
          cx: (Math.cos(rad) * 145).toFixed(2),
          cy: (Math.sin(rad) * 145).toFixed(2),
          r: '3.2',
          fill: '#9e4731'
        }));
      }
      // Landmark dots on inner wheel
      for (const lm of M.TEMP_LANDMARKS) {
        const deg = M.tempCAngle(lm.c);
        const rad = (deg - 90) * Math.PI / 180;
        iFrag.appendChild(svgEl('circle', {
          cx: (Math.cos(rad) * 72).toFixed(2),
          cy: (Math.sin(rad) * 72).toFixed(2),
          r: '2.5',
          fill: '#9e4731'
        }));
      }
      outerMarks.appendChild(oFrag);
      innerMarks.appendChild(iFrag);
    }
  }

  function activeState() {
    return state[state.dial];
  }

  function updateTransforms() {
    const s = activeState();
    outerRing.style.transform = `rotate(${s.outerRot.toFixed(3)}deg)`;
    innerWheel.style.transform = `rotate(${s.innerRot.toFixed(3)}deg)`;
    // Brass latch engages visually on bottom rim when locked
    if (s.locked) {
      latchBody.setAttribute('fill', 'url(#brassBezelGrad)');
      latchDot.setAttribute('cx', '0');
      latchClasp.setAttribute('transform', 'translate(0 183)');
    } else {
      latchBody.setAttribute('fill', '#c8beab');
      latchDot.setAttribute('cx', '0');
      latchClasp.setAttribute('transform', 'translate(0 189)');
    }
    lockBtn.setAttribute('aria-pressed', String(s.locked));
    lockLabel.textContent = t(s.locked ? 'locked' : 'unlocked');
  }

  function formatMultiplier(m) {
    if (m === 0.1) return '÷10';
    if (m >= 1000) return `×${m / 1000}K`;
    return `×${m}`;
  }

  function formatExpScale(exp) {
    if (exp === 0) return '×1';
    if (exp === -1) return '÷10';
    if (exp === -2) return '÷100';
    if (exp === 1) return '×10';
    if (exp === 2) return '×100';
    if (exp === 3) return '×1K';
    if (exp === 4) return '×10K';
    if (exp > 0) return `×10^${exp}`;
    return `÷10^${Math.abs(exp)}`;
  }

  function currentReadout() {
    const d = state.dial;
    const s = activeState();

    if (d === 'fx') {
      const outM = M.logMantissa(s.outerRot);
      const rate = s.locked ? s.rate : M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      const outVal = outM * s.scale;
      const inVal = outVal * rate;
      const inExp = Math.floor(Math.log10(Math.max(1e-9, inVal)));
      return {
        outerLabel: s.from,
        outerVal: M.formatSmartNumber(outVal),
        outerSub: formatMultiplier(s.scale),
        innerLabel: s.to,
        innerVal: M.formatSmartNumber(inVal),
        innerSub: formatExpScale(inExp),
        detail: `1 ${s.from} = ${M.formatRate(rate)} ${s.to} · ${t('offlineBaseline')}`
      };
    }

    if (d === 'bake') {
      const outM = M.logMantissa(s.outerRot);
      const ing = M.BAKE_INGREDIENTS.find(i => i.id === s.ing) || M.BAKE_INGREDIENTS[0];
      const baseDensity = s.customDensity ?? getBakeDefaultDensity(ing, state.cupMl);
      const gramsPerCup = s.locked ? baseDensity : M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      const cups = outM * s.scale;
      const grams = cups * gramsPerCup;
      const frac = M.formatFraction(cups);
      const oz = grams / 28.3495;
      const ml = cups * state.cupMl;
      const tbsp = cups * 16;
      const gExp = Math.floor(Math.log10(Math.max(1e-9, grams)));
      const densityTag = s.customDensity !== null || !s.locked
        ? `${Math.round(gramsPerCup)} g/${t('labelCup').toLowerCase()}`
        : t('short_' + ing.id);
      return {
        outerLabel: t('labelCup'),
        outerVal: frac || M.formatSmartNumber(cups, 2),
        outerSub: `${cups.toFixed(2)} · ${formatMultiplier(s.scale)}`,
        innerLabel: t('labelGram'),
        innerVal: `${M.formatSmartNumber(grams, grams >= 100 ? 0 : 1)} g`,
        innerSub: formatExpScale(gExp),
        detail: `${densityTag} · ${oz.toFixed(1)} oz · ${Math.round(ml)} ml · ${M.formatSmartNumber(tbsp, 1)} tbsp`
      };
    }

    if (d === 'shoe') {
      const n = M.SHOE_TABLE.length;
      const step = 360 / n;
      const outIdx = M.mod(Math.round(-s.outerRot / step), n);
      const inIdx = M.mod(Math.round(-s.innerRot / step), n);
      const oRow = M.SHOE_TABLE[outIdx];
      const iRow = M.SHOE_TABLE[inIdx];
      const offset = M.mod(inIdx - outIdx + n / 2, n) - n / 2;
      const modeText = s.mode === 'usM' ? t('modeUsM') : s.mode === 'usW' ? t('modeUsW') : t('modeUk');
      const offsetNote = offset !== 0 ? ` · ${t('calibratedOffset')} ${offset > 0 ? '+' : ''}${offset / 2}` : '';
      return {
        outerLabel: t('labelEu'),
        outerVal: String(oRow.eu),
        outerSub: `${oRow.cm.toFixed(1)} ${t('labelCm')}`,
        innerLabel: modeText,
        innerVal: String(iRow[s.mode]),
        innerSub: `${iRow.cm.toFixed(1)} ${t('labelCm')}`,
        detail: `CM ${iRow.cm.toFixed(1)} · UK ${iRow.uk} · US M ${iRow.usM} · US W ${iRow.usW}${offsetNote}`
      };
    }

    if (d === 'cloth') {
      const isWaist = s.mode === 'waist';
      const list = isWaist ? M.CLOTH_WAIST : M.CLOTH_TOPS;
      const n = list.length;
      const step = 360 / n;
      const outIdx = M.mod(Math.round(-s.outerRot / step), n);
      const inIdx = M.mod(Math.round(-s.innerRot / step), n);
      const oRow = list[outIdx];
      const iRow = list[inIdx];
      if (isWaist) {
        return {
          outerLabel: t('labelWaist'),
          outerVal: `${oRow.inch}"`,
          outerSub: `IN`,
          innerLabel: t('labelCm'),
          innerVal: `${iRow.cm} cm`,
          innerSub: `EU ${iRow.eu} · JP ${iRow.jp}`,
          detail: `EU ${iRow.eu} · JP/TW ${iRow.jp} · ${iRow.cm} cm`
        };
      }
      return {
        outerLabel: t('labelTops'),
        outerVal: oRow.int,
        outerSub: `${t('labelChest')} ${oRow.chest} cm`,
        innerLabel: t('labelEu'),
        innerVal: iRow.eu,
        innerSub: `US ${iRow.us} · JP ${iRow.jp} · UK ${iRow.uk}`,
        detail: `JP/TW ${iRow.jp} · EU ${iRow.eu} · US ${iRow.us} · UK ${iRow.uk} · ${iRow.chest} cm`
      };
    }

    // Temperature
    const c = M.tempAngleToC(s.outerRot);
    const cDisp = Math.round(c);
    const offsetC = Math.round((s.outerRot - s.innerRot) * (M.TEMP_RANGE.maxC - M.TEMP_RANGE.minC) / M.TEMP_RANGE.arcDeg);
    const effectiveC = c + offsetC;
    const f = M.cToF(effectiveC);
    const k = (effectiveC + 273.15).toFixed(1);
    const gas = M.gasMarkForC(Math.round(effectiveC));
    const lm = M.TEMP_LANDMARKS.find(item => Math.abs(item.c - cDisp) <= 1.5);
    const parts = [`${k} K`];
    if (gas) parts.push(`${t('labelGas')} ${gas}`);
    if (lm) parts.push(t(lm.key));
    if (offsetC !== 0) parts.push(`${t('calibratedOffset')} ${offsetC > 0 ? '+' : ''}${offsetC}°C`);
    return {
      outerLabel: '°C',
      outerVal: `${cDisp}°`,
      outerSub: lm ? t(lm.key) : '°C',
      innerLabel: '°F',
      innerVal: `${Math.round(f)}°`,
      innerSub: gas ? `${t('labelGas')} ${gas}` : '°F',
      detail: parts.join(' · ')
    };
  }

  function updateReadout() {
    const r = currentReadout();
    outerLabel.textContent = r.outerLabel;
    outerValue.textContent = r.outerVal;
    outerSub.textContent = r.outerSub;
    innerLabel.textContent = r.innerLabel;
    innerValue.textContent = r.innerVal;
    innerSub.textContent = r.innerSub;
    detailLine.textContent = r.detail;
  }

  function syncContextualControls() {
    const d = state.dial;
    scaleBtn.hidden = !(d === 'fx' || d === 'bake');
    if (d === 'fx') scaleLabel.textContent = formatMultiplier(state.fx.scale);
    if (d === 'bake') scaleLabel.textContent = formatMultiplier(state.bake.scale);

    editRateBtn.hidden = d !== 'fx';

    modeBtn.hidden = !(d === 'shoe' || d === 'cloth');
    if (d === 'shoe') {
      modeLabel.textContent = state.shoe.mode === 'usM' ? t('modeUsM') : state.shoe.mode === 'usW' ? t('modeUsW') : t('modeUk');
    } else if (d === 'cloth') {
      modeLabel.textContent = state.cloth.mode === 'tops' ? t('modeTops') : t('modeWaist');
    }

    ingredientRow.hidden = d !== 'bake';
    bakeQuickRow.hidden = d !== 'bake';
    tempQuickRow.hidden = d !== 'temp';

    for (const btn of el('dialTabs').querySelectorAll('button')) {
      btn.setAttribute('aria-selected', String(btn.dataset.dial === d));
    }
  }

  function populateIngredients() {
    const prev = state.bake.ing;
    ingredientSelect.replaceChildren();
    for (const ing of M.BAKE_INGREDIENTS) {
      const opt = new Option(t('ing_' + ing.id), ing.id);
      ingredientSelect.add(opt);
    }
    ingredientSelect.value = prev;
  }

  function renderAll() {
    renderScaleGeometry();
    syncContextualControls();
    updateTransforms();
    updateReadout();
  }

  // Rotation & detent tracking
  let lastDetentBucket = null;
  function detentBucket(s) {
    const d = state.dial;
    if (d === 'shoe') return Math.round(-s.outerRot / (360 / M.SHOE_TABLE.length));
    if (d === 'cloth') {
      const n = s.mode === 'waist' ? M.CLOTH_WAIST.length : M.CLOTH_TOPS.length;
      return Math.round(-s.outerRot / (360 / n));
    }
    if (d === 'temp') return Math.round(M.tempAngleToC(s.outerRot));
    // Log dial ticks at ~12° spacing or major integers
    return Math.round(M.logMantissa(s.outerRot) * 10);
  }

  function clampTempRot(rot) {
    const minRot = M.tempRotForC(M.TEMP_RANGE.maxC);
    const maxRot = M.tempRotForC(M.TEMP_RANGE.minC);
    return Math.min(maxRot, Math.max(minRot, rot));
  }

  function applyDelta(targetRing, deltaDeg) {
    const s = activeState();
    const isTemp = state.dial === 'temp';
    const prevBucket = lastDetentBucket;

    if (s.locked) {
      if (isTemp) {
        const nextOut = clampTempRot(s.outerRot + deltaDeg);
        const applied = nextOut - s.outerRot;
        s.outerRot = nextOut;
        s.innerRot += applied;
      } else {
        s.outerRot += deltaDeg;
        s.innerRot += deltaDeg;
      }
    } else if (targetRing === 'outer') {
      s.outerRot = isTemp ? clampTempRot(s.outerRot + deltaDeg) : s.outerRot + deltaDeg;
      if (state.dial === 'fx') s.rate = M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      else if (state.dial === 'bake') s.customDensity = M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
    } else {
      s.innerRot = isTemp ? clampTempRot(s.innerRot + deltaDeg) : s.innerRot + deltaDeg;
      if (state.dial === 'fx') s.rate = M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      else if (state.dial === 'bake') s.customDensity = M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
    }

    const nextBucket = detentBucket(s);
    if (prevBucket !== null && nextBucket !== prevBucket) {
      const isMajor = (state.dial === 'temp' && nextBucket % 10 === 0) ||
        (state.dial !== 'temp' && nextBucket % 10 === 0);
      playClick(isMajor ? 'major' : 'minor');
    }
    lastDetentBucket = nextBucket;
    updateTransforms();
    updateReadout();
    saveState();
  }

  // Animation loop (inertia + gentle snap)
  let rafId = null;
  let dragState = null;

  function stopAnim() {
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
  }

  function animateTo(targetOuter, targetInner, durationMs = 280) {
    stopAnim();
    const s = activeState();
    const startOuter = s.outerRot;
    const startInner = s.innerRot;
    const dOuter = targetOuter - startOuter;
    const dInner = targetInner - startInner;
    if (Math.abs(dOuter) < 0.05 && Math.abs(dInner) < 0.05) {
      s.outerRot = targetOuter;
      s.innerRot = targetInner;
      updateTransforms();
      updateReadout();
      saveStateNow();
      return;
    }
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      s.outerRot = targetOuter;
      s.innerRot = targetInner;
      updateTransforms();
      updateReadout();
      saveStateNow();
      return;
    }
    const startTime = performance.now();
    function step(now) {
      const p = Math.min(1, (now - startTime) / durationMs);
      const ease = 1 - Math.pow(1 - p, 3);
      s.outerRot = startOuter + dOuter * ease;
      s.innerRot = startInner + dInner * ease;
      updateTransforms();
      updateReadout();
      if (p < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        rafId = null;
        lastDetentBucket = detentBucket(s);
        saveStateNow();
      }
    }
    rafId = requestAnimationFrame(step);
  }

  function snapTargetAfterCoast(targetRing) {
    const s = activeState();
    const d = state.dial;
    if (d === 'shoe') {
      const step = 360 / M.SHOE_TABLE.length;
      if (s.locked) {
        const snapOut = Math.round(s.outerRot / step) * step;
        const delta = snapOut - s.outerRot;
        animateTo(snapOut, s.innerRot + delta, 180);
      } else if (targetRing === 'outer') {
        animateTo(Math.round(s.outerRot / step) * step, s.innerRot, 160);
      } else {
        animateTo(s.outerRot, Math.round(s.innerRot / step) * step, 160);
      }
    } else if (d === 'cloth') {
      const n = s.mode === 'waist' ? M.CLOTH_WAIST.length : M.CLOTH_TOPS.length;
      const step = 360 / n;
      if (s.locked) {
        const snapOut = Math.round(s.outerRot / step) * step;
        const delta = snapOut - s.outerRot;
        animateTo(snapOut, s.innerRot + delta, 180);
      } else if (targetRing === 'outer') {
        animateTo(Math.round(s.outerRot / step) * step, s.innerRot, 160);
      } else {
        animateTo(s.outerRot, Math.round(s.innerRot / step) * step, 160);
      }
    } else if (d === 'temp') {
      const cRounded = Math.round(M.tempAngleToC(s.outerRot));
      const snapOut = M.tempRotForC(cRounded);
      if (s.locked) {
        animateTo(snapOut, s.innerRot + (snapOut - s.outerRot), 120);
      } else if (targetRing === 'outer') {
        animateTo(snapOut, s.innerRot, 120);
      }
    }
  }

  function startInertia(targetRing, velocityDegPerSec) {
    stopAnim();
    const maxV = 540;
    let vel = Math.max(-maxV, Math.min(maxV, velocityDegPerSec));
    if (Math.abs(vel) < 18) {
      snapTargetAfterCoast(targetRing);
      return;
    }
    let lastTime = performance.now();
    function frame(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      applyDelta(targetRing, vel * dt);
      vel *= Math.exp(-5.4 * dt);
      if (state.dial === 'temp') {
        const s = activeState();
        const atMin = s.outerRot <= M.tempRotForC(M.TEMP_RANGE.maxC) + 0.01;
        const atMax = s.outerRot >= M.tempRotForC(M.TEMP_RANGE.minC) - 0.01;
        if ((atMin && vel < 0) || (atMax && vel > 0)) vel = 0;
      }
      if (Math.abs(vel) > 10) {
        rafId = requestAnimationFrame(frame);
      } else {
        rafId = null;
        snapTargetAfterCoast(targetRing);
      }
    }
    rafId = requestAnimationFrame(frame);
  }

  // Pointer dragging directly on concentric rings
  function pointerAngleAndRadius(clientX, clientY) {
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const radiusRatio = Math.hypot(dx, dy) / (rect.width / 2);
    const deg = Math.atan2(dy, dx) * 180 / Math.PI;
    return { deg, radiusRatio };
  }

  function dismissGestureHint() {
    if (state.hintDismissed) return;
    state.hintDismissed = true;
    if (gestureHint) gestureHint.classList.add('is-dismissed');
  }

  function tapDialToTop(ring, clickDeg) {
    const s = activeState();
    const d = state.dial;
    const clickFromTop = M.shortestDelta(-90, clickDeg);
    if (Math.abs(clickFromTop) < 1.5) return;
    const rotDelta = -clickFromTop;
    let targetOuter = s.outerRot;
    let targetInner = s.innerRot;

    if (d === 'shoe') {
      const step = 360 / M.SHOE_TABLE.length;
      if (s.locked) {
        targetOuter = Math.round((s.outerRot + rotDelta) / step) * step;
        targetInner = s.innerRot + (targetOuter - s.outerRot);
      } else if (ring === 'outer') {
        targetOuter = Math.round((s.outerRot + rotDelta) / step) * step;
      } else {
        targetInner = Math.round((s.innerRot + rotDelta) / step) * step;
      }
    } else if (d === 'cloth') {
      const n = s.mode === 'waist' ? M.CLOTH_WAIST.length : M.CLOTH_TOPS.length;
      const step = 360 / n;
      if (s.locked) {
        targetOuter = Math.round((s.outerRot + rotDelta) / step) * step;
        targetInner = s.innerRot + (targetOuter - s.outerRot);
      } else if (ring === 'outer') {
        targetOuter = Math.round((s.outerRot + rotDelta) / step) * step;
      } else {
        targetInner = Math.round((s.innerRot + rotDelta) / step) * step;
      }
    } else if (d === 'temp') {
      if (s.locked) {
        const clamped = clampTempRot(s.outerRot + rotDelta);
        targetOuter = M.tempRotForC(Math.round(M.tempAngleToC(clamped)));
        targetInner = s.innerRot + (targetOuter - s.outerRot);
      } else if (ring === 'outer') {
        const clamped = clampTempRot(s.outerRot + rotDelta);
        targetOuter = M.tempRotForC(Math.round(M.tempAngleToC(clamped)));
      } else {
        targetInner = clampTempRot(s.innerRot + rotDelta);
      }
    } else {
      // FX / Bake logarithmic dial: softly snap to major integer if clicked near one
      const snapLogRot = candidateRot => {
        const m = M.logMantissa(candidateRot);
        const nearestInt = Math.round(m);
        if (nearestInt >= 1 && nearestInt <= 9) {
          const intRot = M.rotForLogValue(nearestInt);
          const diff = M.shortestDelta(candidateRot, intRot);
          if (Math.abs(diff) <= 5) return candidateRot + diff;
        }
        return candidateRot;
      };
      if (s.locked) {
        targetOuter = snapLogRot(s.outerRot + rotDelta);
        targetInner = s.innerRot + (targetOuter - s.outerRot);
      } else if (ring === 'outer') {
        targetOuter = snapLogRot(s.outerRot + rotDelta);
        if (d === 'fx') s.rate = M.computeRatio(targetOuter, targetInner, s.baseExp);
        else if (d === 'bake') s.customDensity = M.computeRatio(targetOuter, targetInner, s.baseExp);
      } else {
        targetInner = snapLogRot(s.innerRot + rotDelta);
        if (d === 'fx') s.rate = M.computeRatio(targetOuter, targetInner, s.baseExp);
        else if (d === 'bake') s.customDensity = M.computeRatio(targetOuter, targetInner, s.baseExp);
      }
    }

    dismissGestureHint();
    playClick('major');
    animateTo(targetOuter, targetInner, 260);
  }

  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    // Allow direct click on latch clasp or center brass rivet
    if (e.target.closest('#latchClasp') || e.target.closest('#centerRivet')) return;
    const { deg, radiusRatio } = pointerAngleAndRadius(e.clientX, e.clientY);
    if (radiusRatio < 0.16 || radiusRatio > 0.99) return;
    stopAnim();
    ensureAudio();
    const ring = radiusRatio < 0.60 ? 'inner' : 'outer';
    lastDetentBucket = detentBucket(activeState());
    dragState = {
      pointerId: e.pointerId,
      ring,
      startDeg: deg,
      lastDeg: deg,
      startTime: performance.now(),
      movedDeg: 0,
      samples: [{ t: performance.now(), d: 0 }]
    };
    svg.classList.add('dragging');
    try { svg.setPointerCapture(e.pointerId); } catch { /* ignore */ }
  });

  svg.addEventListener('pointermove', e => {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const { deg } = pointerAngleAndRadius(e.clientX, e.clientY);
    const delta = M.shortestDelta(dragState.lastDeg, deg);
    dragState.lastDeg = deg;
    if (Math.abs(delta) > 0.001) {
      dragState.movedDeg += Math.abs(delta);
      if (dragState.movedDeg >= 3) dismissGestureHint();
      applyDelta(dragState.ring, delta);
      const now = performance.now();
      dragState.samples.push({ t: now, d: delta });
      while (dragState.samples.length > 10 && now - dragState.samples[0].t > 120) {
        dragState.samples.shift();
      }
    }
  });

  function finishDrag(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) return;
    const { ring, startDeg, startTime, movedDeg, samples } = dragState;
    dragState = null;
    svg.classList.remove('dragging');
    try { svg.releasePointerCapture(e.pointerId); } catch { /* ignore */ }
    const now = performance.now();
    if (e.type === 'pointerup' && movedDeg < 2.2 && (now - startTime) < 320) {
      tapDialToTop(ring, startDeg);
      return;
    }
    const recent = samples.filter(s => now - s.t <= 95);
    const totalD = recent.reduce((acc, s) => acc + s.d, 0);
    const dt = recent.length > 1 ? Math.max(0.016, (now - recent[0].t) / 1000) : 0.05;
    startInertia(ring, totalD / dt);
  }
  svg.addEventListener('pointerup', finishDrag);
  svg.addEventListener('pointercancel', finishDrag);

  // Mouse wheel smooth spinning
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    stopAnim();
    const { radiusRatio } = pointerAngleAndRadius(e.clientX, e.clientY);
    const ring = (e.shiftKey || radiusRatio < 0.60) ? 'inner' : 'outer';
    const step = -Math.sign(e.deltaY) * (Math.min(Math.abs(e.deltaY), 100) / 14);
    if (lastDetentBucket === null) lastDetentBucket = detentBucket(activeState());
    applyDelta(ring, step);
  }, { passive: false });

  // Latch & Center Rivet direct clicks
  function toggleLock() {
    const s = activeState();
    s.locked = !s.locked;
    if (s.locked && state.dial === 'fx') {
      s.rate = M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      const aligned = M.alignInnerToRatio(s.outerRot, s.rate);
      s.innerRot = aligned.innerRot;
      s.baseExp = aligned.baseExp;
    } else if (s.locked && state.dial === 'bake') {
      const ratio = M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      s.customDensity = ratio;
      const aligned = M.alignInnerToRatio(s.outerRot, ratio);
      s.innerRot = aligned.innerRot;
      s.baseExp = aligned.baseExp;
    }
    playClick('latch');
    updateTransforms();
    updateReadout();
    saveStateNow();
  }
  lockBtn.onclick = toggleLock;
  latchClasp.onclick = toggleLock;

  function centerCurrentDial() {
    const d = state.dial;
    const s = activeState();
    playClick('latch');
    if (d === 'fx') {
      const aligned = M.alignInnerToRatio(0, s.rate);
      s.baseExp = aligned.baseExp;
      s.locked = true;
      animateTo(0, aligned.innerRot, 260);
    } else if (d === 'bake') {
      const ing = M.BAKE_INGREDIENTS.find(i => i.id === s.ing) || M.BAKE_INGREDIENTS[0];
      s.customDensity = null;
      const aligned = M.alignInnerToRatio(0, getBakeDefaultDensity(ing, state.cupMl));
      s.baseExp = aligned.baseExp;
      s.locked = true;
      animateTo(0, aligned.innerRot, 260);
    } else if (d === 'shoe') {
      const isAligned = s.locked && Math.abs(M.shortestDelta(s.outerRot, s.innerRot)) < 0.5;
      s.locked = true;
      if (isAligned) {
        const home = -10 * (360 / M.SHOE_TABLE.length); // EU 42 / 27.0 cm
        animateTo(home, home, 260);
      } else {
        animateTo(s.outerRot, s.outerRot, 220);
      }
    } else if (d === 'cloth') {
      const isAligned = s.locked && Math.abs(M.shortestDelta(s.outerRot, s.innerRot)) < 0.5;
      s.locked = true;
      if (isAligned) {
        const isWaist = s.mode === 'waist';
        const list = isWaist ? M.CLOTH_WAIST : M.CLOTH_TOPS;
        const homeIdx = isWaist ? 6 : 3; // 32" or M
        const home = -homeIdx * (360 / list.length);
        animateTo(home, home, 260);
      } else {
        animateTo(s.outerRot, s.outerRot, 220);
      }
    } else if (d === 'temp') {
      s.locked = true;
      const target = M.tempRotForC(100);
      animateTo(target, target, 260);
    }
    showToast(t('resetToast'));
  }
  resetBtn.onclick = centerCurrentDial;
  centerRivet.onclick = centerCurrentDial;

  // Dial tabs switching (shared by clicks and keyboard 1–5)
  function switchDial(next) {
    if (!M.DIAL_IDS.includes(next) || next === state.dial) return;
    stopAnim();
    state.dial = next;
    lastDetentBucket = detentBucket(activeState());
    playClick('major');
    renderAll();
    saveStateNow();
  }

  for (const btn of el('dialTabs').querySelectorAll('button')) {
    btn.onclick = () => switchDial(btn.dataset.dial);
  }

  // Contextual controls
  scaleBtn.onclick = () => {
    playClick('major');
    if (state.dial === 'fx') {
      const idx = M.FX_SCALES.indexOf(state.fx.scale);
      state.fx.scale = M.FX_SCALES[(idx + 1) % M.FX_SCALES.length];
    } else if (state.dial === 'bake') {
      const idx = M.BAKE_SCALES.indexOf(state.bake.scale);
      state.bake.scale = M.BAKE_SCALES[(idx + 1) % M.BAKE_SCALES.length];
    }
    syncContextualControls();
    updateReadout();
    saveStateNow();
  };

  modeBtn.onclick = () => {
    playClick('major');
    if (state.dial === 'shoe') {
      const order = ['usM', 'usW', 'uk'];
      state.shoe.mode = order[(order.indexOf(state.shoe.mode) + 1) % order.length];
      renderAll();
    } else if (state.dial === 'cloth') {
      state.cloth.mode = state.cloth.mode === 'tops' ? 'waist' : 'tops';
      state.cloth.outerRot = 0;
      state.cloth.innerRot = 0;
      state.cloth.locked = true;
      renderAll();
    }
    saveStateNow();
  };

  ingredientSelect.onchange = () => {
    const id = ingredientSelect.value;
    const ing = M.BAKE_INGREDIENTS.find(i => i.id === id);
    if (!ing) return;
    state.bake.ing = id;
    state.bake.customDensity = null;
    state.bake.locked = true;
    const aligned = M.alignInnerToRatio(state.bake.outerRot, getBakeDefaultDensity(ing, state.cupMl));
    state.bake.baseExp = aligned.baseExp;
    playClick('latch');
    animateTo(state.bake.outerRot, aligned.innerRot, 260);
    saveStateNow();
  };

  for (const chip of el('bakeQuickRow').querySelectorAll('button')) {
    chip.onclick = () => {
      const cups = Number(chip.dataset.cups);
      if (!Number.isFinite(cups) || cups <= 0) return;
      const s = state.bake;
      s.scale = cups < 1 ? 0.1 : 1;
      const rawTarget = M.rotForLogValue(cups);
      const targetOuter = s.outerRot + M.shortestDelta(s.outerRot, rawTarget);
      const ing = M.BAKE_INGREDIENTS.find(i => i.id === s.ing) || M.BAKE_INGREDIENTS[0];
      const density = s.locked
        ? (s.customDensity ?? getBakeDefaultDensity(ing, state.cupMl))
        : M.computeRatio(s.outerRot, s.innerRot, s.baseExp);
      const aligned = M.alignInnerToRatio(targetOuter, density);
      s.baseExp = aligned.baseExp;
      s.locked = true;
      syncContextualControls();
      playClick('major');
      animateTo(targetOuter, aligned.innerRot, 260);
    };
  }

  for (const chip of el('tempQuickRow').querySelectorAll('button')) {
    chip.onclick = () => {
      const c = Number(chip.dataset.temp);
      if (!Number.isFinite(c)) return;
      state.temp.locked = true;
      const rot = M.tempRotForC(c);
      playClick('major');
      animateTo(rot, rot, 280);
    };
  }

  // FX Offline Editor Dialog
  const fxPresetGrid = el('fxPresetGrid');
  const fxOuterCode = el('fxOuterCode');
  const fxInnerCode = el('fxInnerCode');
  const fxRateInput = el('fxRateInput');
  const fxRatePrompt = el('fxRatePrompt');
  const fxRateUnit = el('fxRateUnit');
  const fxPreview = el('fxPreview');
  let pendingFxScale = null;

  function updateFxDialogPreview() {
    const from = M.sanitizeCode(fxOuterCode.value, 'OUT');
    const to = M.sanitizeCode(fxInnerCode.value, 'IN');
    const r = Number(fxRateInput.value);
    fxRatePrompt.textContent = `1 ${from} =`;
    fxRateUnit.textContent = to;
    if (Number.isFinite(r) && r > 0) {
      const sample = pendingFxScale || (r < 0.2 ? 1000 : r < 2 ? 100 : 10);
      fxPreview.textContent = `${sample.toLocaleString('en-US')} ${from} = ${M.formatSmartNumber(sample * r)} ${to}`;
    } else {
      fxPreview.textContent = '—';
    }
  }

  function openFxDialog() {
    pendingFxScale = null;
    fxPresetGrid.replaceChildren();
    for (const p of M.FX_PRESETS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'preset-btn';
      b.textContent = `${p.from} → ${p.to} (${p.rate})`;
      b.onclick = () => {
        fxOuterCode.value = p.from;
        fxInnerCode.value = p.to;
        fxRateInput.value = String(p.rate);
        pendingFxScale = p.outerScale;
        updateFxDialogPreview();
      };
      fxPresetGrid.appendChild(b);
    }
    fxOuterCode.value = state.fx.from;
    fxInnerCode.value = state.fx.to;
    fxRateInput.value = String(Number(state.fx.rate.toPrecision(5)));
    updateFxDialogPreview();
    fxDialog.showModal();
  }

  editRateBtn.onclick = openFxDialog;
  el('fxClose').onclick = () => fxDialog.close();
  el('fxCancel').onclick = () => fxDialog.close();
  fxOuterCode.oninput = () => { pendingFxScale = null; updateFxDialogPreview(); };
  fxInnerCode.oninput = () => { pendingFxScale = null; updateFxDialogPreview(); };
  fxRateInput.oninput = () => { pendingFxScale = null; updateFxDialogPreview(); };

  el('fxSwapBtn').onclick = () => {
    pendingFxScale = null;
    const prevFrom = fxOuterCode.value;
    fxOuterCode.value = fxInnerCode.value;
    fxInnerCode.value = prevFrom;
    const r = Number(fxRateInput.value);
    if (Number.isFinite(r) && r > 0) {
      fxRateInput.value = String(Number((1 / r).toPrecision(5)));
    }
    updateFxDialogPreview();
  };

  el('fxApply').onclick = () => {
    const rate = Number(fxRateInput.value);
    if (!Number.isFinite(rate) || rate < 0.0001 || rate > 100000) {
      showToast(t('fxInvalidToast'));
      return;
    }
    const from = M.sanitizeCode(fxOuterCode.value, state.fx.from);
    const to = M.sanitizeCode(fxInnerCode.value, state.fx.to);
    state.fx.from = from;
    state.fx.to = to;
    state.fx.rate = rate;
    if (M.FX_SCALES.includes(pendingFxScale)) state.fx.scale = pendingFxScale;
    pendingFxScale = null;
    state.fx.locked = true;
    const aligned = M.alignInnerToRatio(state.fx.outerRot, rate);
    state.fx.baseExp = aligned.baseExp;
    fxDialog.close();
    playClick('latch');
    animateTo(state.fx.outerRot, aligned.innerRot, 260);
    syncContextualControls();
    saveStateNow();
    showToast(t('fxSavedToast'));
  };

  // Help dialog, Preferences & Share (R053 personal tool → inside Help)
  const shareBtn = el('shareBtn');
  const shareFallback = el('shareFallback');
  el('help').onclick = () => {
    shareFallback.hidden = true;
    prefCupSize.value = String(state.cupMl);
    prefSound.checked = state.sound;
    prefHaptics.checked = state.haptics;
    helpDialog.showModal();
  };

  shareBtn.onclick = async () => {
    const hash = M.buildShareHash(state);
    const base = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/volvelle/'
      : `${location.origin}${location.pathname}`;
    const shareUrl = `${base}${hash}`;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(shareUrl);
        shareFallback.hidden = true;
        showToast(t('copiedToast'));
        return;
      }
    } catch { /* fallback below */ }
    shareFallback.value = shareUrl;
    shareFallback.hidden = false;
    shareFallback.select();
    showToast(t('copiedToast'));
  };

  prefCupSize.onchange = () => {
    state.cupMl = Number(prefCupSize.value) === 240 ? 240 : 236.588;
    if (state.bake.locked && state.bake.customDensity === null) {
      const ing = M.BAKE_INGREDIENTS.find(i => i.id === state.bake.ing) || M.BAKE_INGREDIENTS[0];
      const aligned = M.alignInnerToRatio(state.bake.outerRot, getBakeDefaultDensity(ing, state.cupMl));
      state.bake.innerRot = aligned.innerRot;
      state.bake.baseExp = aligned.baseExp;
      updateTransforms();
    }
    updateReadout();
    saveStateNow();
  };

  prefSound.onchange = () => {
    state.sound = prefSound.checked;
    if (state.sound) {
      playClick('latch');
      showToast(t('soundOnToast'));
    } else {
      suspendAudio();
      showToast(t('soundOffToast'));
    }
    saveStateNow();
  };

  prefHaptics.onchange = () => {
    state.haptics = prefHaptics.checked;
    saveStateNow();
  };

  // Translation
  function translate() {
    const code = choice || detectLanguage(navigator.languages, navigator.language);
    const dict = messages[code];
    document.documentElement.lang = code;
    document.documentElement.dir = code === 'ar' ? 'rtl' : 'ltr';
    document.title = dict.appName;
    languageSelect.options[0].textContent = dict.auto;
    languageSelect.value = choice || 'auto';
    for (const id of ['language', 'help', 'close']) {
      if (el(id)) el(id).setAttribute('aria-label', dict[id]);
    }
    el('fxClose').setAttribute('aria-label', dict.close);
    el('fxSwapBtn').setAttribute('aria-label', dict.ariaSwap);
    el('resetBtn').setAttribute('aria-label', dict.ariaReset);
    el('dialTabs').setAttribute('aria-label', dict.ariaDialTabs);
    el('stage').setAttribute('aria-label', dict.ariaStage);
    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.dataset.text;
      if (!dict[k]) continue;
      if (k.startsWith('help') && dict[k].includes('**')) {
        node.replaceChildren();
        const parts = dict[k].split(/\*\*(.+?)\*\*/g);
        parts.forEach((part, idx) => {
          if (!part) return;
          if (idx % 2 === 1) {
            const strong = document.createElement('strong');
            strong.textContent = part;
            node.appendChild(strong);
          } else {
            node.appendChild(document.createTextNode(part));
          }
        });
      } else {
        node.textContent = dict[k];
      }
    }
    populateIngredients();
    renderAll();
  }

  languageSelect.onchange = () => {
    choice = matchLanguage(languageSelect.value);
    if (choice) safeSet(LANG_KEY, choice);
    else safeRemove(LANG_KEY);
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(null, '', url);
    }
    translate();
  };
  window.addEventListener('languagechange', () => { if (!choice) translate(); });

  // Keyboard shortcuts
  document.addEventListener('keydown', e => {
    if (e.target.closest('input, textarea, select')) return;
    if (e.key === '?' && !helpDialog.open && !fxDialog.open) {
      e.preventDefault();
      el('help').click();
      return;
    }
    if (e.key === 'l' || e.key === 'L') {
      if (!helpDialog.open && !fxDialog.open) {
        e.preventDefault();
        toggleLock();
      }
      return;
    }
    if (e.key >= '1' && e.key <= '5' && !e.ctrlKey && !e.metaKey && !e.altKey && !helpDialog.open && !fxDialog.open) {
      const targetDial = M.DIAL_IDS[Number(e.key) - 1];
      if (targetDial) switchDial(targetDial);
      return;
    }
    if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && !helpDialog.open && !fxDialog.open) {
      e.preventDefault();
      stopAnim();
      const stepDeg = e.shiftKey ? 18 : 3;
      const dir = e.key === 'ArrowRight' ? -1 : 1;
      applyDelta('outer', dir * stepDeg);
    }
  });

  // Pause animation & audio cleanly when page becomes hidden
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') {
      stopAnim();
      suspendAudio();
      saveStateNow();
    }
  });

  // Exposed for site.js update guard
  window.isAppBusy = () => Boolean(dragState) || helpDialog.open || fxDialog.open;

  // Boot
  buildKnurl();
  translate();
})();
