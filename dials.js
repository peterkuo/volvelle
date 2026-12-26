'use strict';

(function (root) {
  const FX_PRESETS = [
    { from: 'JPY', to: 'TWD', rate: 0.215, outerScale: 100 },
    { from: 'USD', to: 'TWD', rate: 32.5, outerScale: 10 },
    { from: 'EUR', to: 'TWD', rate: 34.8, outerScale: 10 },
    { from: 'KRW', to: 'TWD', rate: 0.023, outerScale: 1000 },
    { from: 'THB', to: 'TWD', rate: 0.94, outerScale: 100 },
    { from: 'GBP', to: 'USD', rate: 1.27, outerScale: 10 },
    { from: 'USD', to: 'EUR', rate: 0.93, outerScale: 10 },
    { from: 'USD', to: 'JPY', rate: 151.0, outerScale: 10 }
  ];

  const SHOE_TABLE = [
    { cm: 22.0, eu: 35, uk: 2.5, usM: 3.5, usW: 5.0 },
    { cm: 22.5, eu: 35.5, uk: 3.0, usM: 4.0, usW: 5.5 },
    { cm: 23.0, eu: 36, uk: 3.5, usM: 4.5, usW: 6.0 },
    { cm: 23.5, eu: 37, uk: 4.0, usM: 5.0, usW: 6.5 },
    { cm: 24.0, eu: 37.5, uk: 4.5, usM: 5.5, usW: 7.0 },
    { cm: 24.5, eu: 38, uk: 5.0, usM: 6.0, usW: 7.5 },
    { cm: 25.0, eu: 39, uk: 6.0, usM: 7.0, usW: 8.5 },
    { cm: 25.5, eu: 40, uk: 6.5, usM: 7.5, usW: 9.0 },
    { cm: 26.0, eu: 40.5, uk: 7.0, usM: 8.0, usW: 9.5 },
    { cm: 26.5, eu: 41, uk: 7.5, usM: 8.5, usW: 10.0 },
    { cm: 27.0, eu: 42, uk: 8.0, usM: 9.0, usW: 10.5 },
    { cm: 27.5, eu: 42.5, uk: 8.5, usM: 9.5, usW: 11.0 },
    { cm: 28.0, eu: 43, uk: 9.0, usM: 10.0, usW: 11.5 },
    { cm: 28.5, eu: 44, uk: 9.5, usM: 10.5, usW: 12.0 },
    { cm: 29.0, eu: 44.5, uk: 10.0, usM: 11.0, usW: 12.5 },
    { cm: 29.5, eu: 45, uk: 10.5, usM: 11.5, usW: 13.0 },
    { cm: 30.0, eu: 46, uk: 11.5, usM: 12.5, usW: 14.0 },
    { cm: 30.5, eu: 47, uk: 12.0, usM: 13.0, usW: 14.5 }
  ];

  const CLOTH_TOPS = [
    { int: 'XXS', jp: '0', eu: '40', us: '32', uk: '32', chest: '78–83' },
    { int: 'XS', jp: 'XS', eu: '44', us: '34', uk: '34', chest: '84–88' },
    { int: 'S', jp: 'S', eu: '46', us: '36', uk: '36', chest: '89–94' },
    { int: 'M', jp: 'M', eu: '48', us: '38', uk: '38', chest: '95–100' },
    { int: 'L', jp: 'L', eu: '50', us: '40', uk: '40', chest: '101–106' },
    { int: 'XL', jp: 'XL', eu: '52', us: '42', uk: '42', chest: '107–113' },
    { int: 'XXL', jp: '2XL', eu: '56', us: '44', uk: '44', chest: '114–120' },
    { int: '3XL', jp: '3XL', eu: '58', us: '48', uk: '48', chest: '121–128' }
  ];

  const CLOTH_WAIST = [
    { inch: 26, cm: 66, eu: '42', jp: 'XS' },
    { inch: 27, cm: 69, eu: '43', jp: 'XS' },
    { inch: 28, cm: 71, eu: '44', jp: 'S' },
    { inch: 29, cm: 74, eu: '45', jp: 'S' },
    { inch: 30, cm: 76, eu: '46', jp: 'M' },
    { inch: 31, cm: 79, eu: '47', jp: 'M' },
    { inch: 32, cm: 81, eu: '48', jp: 'M–L' },
    { inch: 33, cm: 84, eu: '49', jp: 'L' },
    { inch: 34, cm: 86, eu: '50', jp: 'L' },
    { inch: 35, cm: 89, eu: '51', jp: 'XL' },
    { inch: 36, cm: 91, eu: '52', jp: 'XL' },
    { inch: 38, cm: 97, eu: '54', jp: '2XL' },
    { inch: 40, cm: 102, eu: '56', jp: '3XL' }
  ];

  const BAKE_INGREDIENTS = [
    { id: 'apFlour', gramsPerCup: 120 },
    { id: 'breadFlour', gramsPerCup: 127 },
    { id: 'sugar', gramsPerCup: 200 },
    { id: 'brownSugar', gramsPerCup: 213 },
    { id: 'icingSugar', gramsPerCup: 120 },
    { id: 'butter', gramsPerCup: 227 },
    { id: 'water', gramsPerCup: 240 },
    { id: 'honey', gramsPerCup: 340 },
    { id: 'oats', gramsPerCup: 90 },
    { id: 'cocoa', gramsPerCup: 85 },
    { id: 'oil', gramsPerCup: 218 },
    { id: 'rice', gramsPerCup: 185 }
  ];

  const TEMP_RANGE = {
    minC: -40,
    maxC: 260,
    arcDeg: 330 // 30-degree brass stop gap centered at 6 o'clock
  };

  const TEMP_LANDMARKS = [
    { c: -18, key: 'lmFreezer' },
    { c: 0, key: 'lmFreeze' },
    { c: 20, key: 'lmRoom' },
    { c: 37, key: 'lmBody' },
    { c: 100, key: 'lmBoil' },
    { c: 180, key: 'lmBake' },
    { c: 220, key: 'lmRoast' }
  ];

  const DIAL_IDS = ['fx', 'shoe', 'cloth', 'temp', 'bake'];
  const FX_SCALES = [1, 10, 100, 1000, 10000];
  const BAKE_SCALES = [0.1, 1, 10];

  const FRACTIONS = [
    [0.125, '1/8'],
    [0.25, '1/4'],
    [1 / 3, '1/3'],
    [0.375, '3/8'],
    [0.5, '1/2'],
    [5 / 8, '5/8'],
    [2 / 3, '2/3'],
    [0.75, '3/4'],
    [0.875, '7/8']
  ];

  function mod(n, m) {
    return ((n % m) + m) % m;
  }

  function normAngle(deg) {
    return mod(deg, 360);
  }

  // Signed shortest angle delta in (-180, 180].
  function shortestDelta(fromDeg, toDeg) {
    let d = normAngle(toDeg - fromDeg);
    if (d > 180) d -= 360;
    return d;
  }

  // Logarithmic 1-decade scale [1, 10) mapped clockwise over [0, 360).
  function logMantissa(rotDeg) {
    const frac = mod(-rotDeg / 360, 1);
    return Math.pow(10, frac);
  }

  function rotForLogValue(value) {
    const v = Math.abs(value);
    if (!Number.isFinite(v) || v <= 0) return 0;
    const exp = Math.floor(Math.log10(v));
    const mantissa = v / Math.pow(10, exp);
    return -360 * Math.log10(mantissa);
  }

  function decomposeValue(value) {
    const v = Math.abs(value);
    if (!Number.isFinite(v) || v <= 0) return { mantissa: 1, exp: 0 };
    const exp = Math.floor(Math.log10(v));
    return { mantissa: v / Math.pow(10, exp), exp };
  }

  function computeRatio(outerRot, innerRot, baseExp) {
    const diff = (outerRot - innerRot) / 360;
    const expTotal = Math.max(-6, Math.min(8, baseExp + diff));
    return Math.pow(10, expTotal);
  }

  // Align inner wheel to exact ratio relative to outerRot, returning { innerRot, baseExp }.
  function alignInnerToRatio(outerRot, ratio) {
    const { mantissa, exp } = decomposeValue(ratio);
    const innerRot = outerRot - 360 * Math.log10(mantissa);
    return { innerRot, baseExp: exp };
  }

  // Temperature: arc runs clockwise from -arcDeg/2 (-40°C) through 0° (+110°C) to +arcDeg/2 (+260°C).
  function tempCAngle(c) {
    const { minC, maxC, arcDeg } = TEMP_RANGE;
    const t = (c - minC) / (maxC - minC);
    return -arcDeg / 2 + t * arcDeg;
  }

  function tempAngleToC(rotDeg) {
    const { minC, maxC, arcDeg } = TEMP_RANGE;
    // rotDeg rotates the ring: value c is at 12 o'clock when tempCAngle(c) + rotDeg = 0.
    const targetAngle = -rotDeg;
    const t = (targetAngle + arcDeg / 2) / arcDeg;
    return Math.min(maxC, Math.max(minC, minC + t * (maxC - minC)));
  }

  function tempRotForC(c) {
    return -tempCAngle(c);
  }

  function cToF(c) {
    return (c * 9) / 5 + 32;
  }

  function gasMarkForC(c) {
    if (c < 132 || c > 252) return null;
    const marks = [
      [140, '1'], [150, '2'], [165, '3'], [180, '4'],
      [190, '5'], [200, '6'], [220, '7'], [230, '8'], [240, '9']
    ];
    let best = null;
    let bestDist = 10;
    for (const [temp, mark] of marks) {
      const dist = Math.abs(c - temp);
      if (dist < bestDist) {
        bestDist = dist;
        best = mark;
      }
    }
    return best;
  }

  // Format crisp cup fractions when close (within 2.5%).
  function formatFraction(value) {
    if (!Number.isFinite(value) || value <= 0) return '0';
    const whole = Math.floor(value + 0.018);
    const rem = value - whole;
    if (Math.abs(rem) < 0.022 && whole >= 1) return String(whole);
    for (const [frac, label] of FRACTIONS) {
      if (Math.abs(rem - frac) < 0.022) {
        return whole > 0 ? `${whole} ${label}` : label;
      }
    }
    return null;
  }

  function formatSmartNumber(val, decimalsHint) {
    if (!Number.isFinite(val)) return '—';
    const abs = Math.abs(val);
    if (typeof decimalsHint === 'number') {
      return val.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: decimalsHint
      });
    }
    if (abs >= 1000) return Math.round(val).toLocaleString('en-US');
    if (abs >= 100) return (Math.round(val * 10) / 10).toLocaleString('en-US', { maximumFractionDigits: 1 });
    if (abs >= 10) return (Math.round(val * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (abs >= 1) return (Math.round(val * 100) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 });
    if (abs >= 0.1) return (Math.round(val * 1000) / 1000).toLocaleString('en-US', { maximumFractionDigits: 3 });
    return (Math.round(val * 10000) / 10000).toLocaleString('en-US', { maximumFractionDigits: 4 });
  }

  function formatRate(rate) {
    if (!Number.isFinite(rate) || rate <= 0) return '—';
    if (rate >= 100) return rate.toFixed(1).replace(/\.0$/, '');
    if (rate >= 1) return rate.toFixed(3).replace(/\.?0+$/, '');
    return rate.toFixed(4).replace(/\.?0+$/, '');
  }

  function sanitizeCode(raw, fallback) {
    const cleaned = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
    return cleaned || fallback;
  }

  function parseShareHash(hashStr) {
    const raw = String(hashStr || '').replace(/^#/, '').trim();
    if (!raw) return null;
    const params = new URLSearchParams(raw);
    const dial = params.get('dial');
    if (!dial || !DIAL_IDS.includes(dial)) return null;
    const patch = { dial };
    if (dial === 'fx') {
      const from = sanitizeCode(params.get('from'), '');
      const to = sanitizeCode(params.get('to'), '');
      const rate = Number(params.get('rate'));
      const scale = Number(params.get('scale'));
      const val = Number(params.get('val'));
      if (from && to) { patch.fxFrom = from; patch.fxTo = to; }
      if (Number.isFinite(rate) && rate >= 0.0001 && rate <= 100000) patch.fxRate = rate;
      if (FX_SCALES.includes(scale)) patch.fxScale = scale;
      if (params.has('val') && Number.isFinite(val) && val > 0 && val <= 1e7) patch.fxVal = val;
    } else if (dial === 'temp') {
      const c = Number(params.get('c'));
      if (Number.isFinite(c)) patch.tempC = Math.min(TEMP_RANGE.maxC, Math.max(TEMP_RANGE.minC, Math.round(c)));
    } else if (dial === 'bake') {
      const ing = params.get('ing');
      if (BAKE_INGREDIENTS.some(i => i.id === ing)) patch.bakeIng = ing;
      const scale = Number(params.get('scale'));
      if (BAKE_SCALES.includes(scale)) patch.bakeScale = scale;
      const cups = Number(params.get('cups'));
      if (params.has('cups') && Number.isFinite(cups) && cups > 0 && cups <= 1000) patch.bakeCups = cups;
      const gpc = Number(params.get('gpc'));
      if (params.has('gpc') && Number.isFinite(gpc) && gpc >= 10 && gpc <= 2000) patch.bakeDensity = gpc;
    } else if (dial === 'shoe') {
      const mode = params.get('mode');
      if (['usM', 'usW', 'uk'].includes(mode)) patch.shoeMode = mode;
      const idx = Number(params.get('idx'));
      if (Number.isInteger(idx) && idx >= 0 && idx < SHOE_TABLE.length) patch.shoeIdx = idx;
    } else if (dial === 'cloth') {
      const mode = params.get('mode');
      if (['tops', 'waist'].includes(mode)) patch.clothMode = mode;
      const list = (patch.clothMode || 'tops') === 'waist' ? CLOTH_WAIST : CLOTH_TOPS;
      const idx = Number(params.get('idx'));
      if (params.has('idx') && Number.isInteger(idx) && idx >= 0 && idx < list.length) patch.clothIdx = idx;
    }
    return patch;
  }

  function buildShareHash(state) {
    const p = new URLSearchParams();
    p.set('dial', state.dial);
    if (state.dial === 'fx') {
      p.set('from', state.fx.from);
      p.set('to', state.fx.to);
      p.set('rate', String(Number(state.fx.rate.toPrecision(5))));
      p.set('scale', String(state.fx.scale));
      const outVal = logMantissa(state.fx.outerRot) * state.fx.scale;
      p.set('val', String(Number(outVal.toPrecision(4))));
    } else if (state.dial === 'temp') {
      p.set('c', String(Math.round(tempAngleToC(state.temp.outerRot))));
    } else if (state.dial === 'bake') {
      p.set('ing', state.bake.ing);
      p.set('scale', String(state.bake.scale));
      const cups = logMantissa(state.bake.outerRot) * state.bake.scale;
      p.set('cups', String(Number(cups.toPrecision(4))));
      if (Number.isFinite(state.bake.customDensity) && state.bake.customDensity > 0) {
        p.set('gpc', String(Number(state.bake.customDensity.toPrecision(4))));
      }
    } else if (state.dial === 'shoe') {
      p.set('mode', state.shoe.mode);
      const idx = mod(Math.round(-state.shoe.outerRot / (360 / SHOE_TABLE.length)), SHOE_TABLE.length);
      p.set('idx', String(idx));
    } else if (state.dial === 'cloth') {
      p.set('mode', state.cloth.mode);
      const list = state.cloth.mode === 'waist' ? CLOTH_WAIST : CLOTH_TOPS;
      const idx = mod(Math.round(-state.cloth.outerRot / (360 / list.length)), list.length);
      p.set('idx', String(idx));
    }
    return '#' + p.toString();
  }

  const VolvelleMath = {
    DIAL_IDS,
    FX_PRESETS,
    FX_SCALES,
    BAKE_SCALES,
    SHOE_TABLE,
    CLOTH_TOPS,
    CLOTH_WAIST,
    BAKE_INGREDIENTS,
    TEMP_RANGE,
    TEMP_LANDMARKS,
    mod,
    normAngle,
    shortestDelta,
    logMantissa,
    rotForLogValue,
    decomposeValue,
    computeRatio,
    alignInnerToRatio,
    tempCAngle,
    tempAngleToC,
    tempRotForC,
    cToF,
    gasMarkForC,
    formatFraction,
    formatSmartNumber,
    formatRate,
    sanitizeCode,
    parseShareHash,
    buildShareHash
  };

  root.VolvelleMath = VolvelleMath;
  if (typeof module !== 'undefined' && module.exports) module.exports = VolvelleMath;
})(typeof globalThis !== 'undefined' ? globalThis : this);
