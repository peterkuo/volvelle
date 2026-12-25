// Original Muji-inspired brass & cardstock volvelle icon (zero external dependencies).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

function ss(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

const PAPER = [242, 236, 224];      // warm unbleached cotton #f2ece0
const OUTER_RING = [46, 51, 47];    // deep charcoal-sage #2e332f
const INNER_CARD = [250, 246, 238]; // crisp cream cardstock #faf6ee
const BRASS = [156, 112, 42];       // brushed antique brass #9c702a
const BRASS_HI = [214, 178, 108];   // satin highlight
const VERMILION = [158, 71, 49];    // hairline index cursor #9e4731
const TICK_LIGHT = [235, 229, 214];
const TICK_DARK = [58, 54, 48];

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const cx = n / 2;
  const cy = n / 2;
  const rMax = n * 0.42;
  const rMid = n * 0.275;
  const rBrassRing = n * 0.115;
  const rHole = n * 0.048;
  const aa = Math.max(1, n * 0.004);

  for (let y = 0; y < n; y++) {
    const rowOff = y * (n * 3 + 1);
    data[rowOff] = 0;
    for (let x = 0; x < n; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const r = Math.hypot(dx, dy);
      const ang = Math.atan2(dx, -dy); // 0 at 12 o'clock, clockwise

      let col = PAPER;

      // Soft outer disc shadow
      const shadowR = Math.hypot(dx, dy - n * 0.014);
      if (shadowR > rMax - aa && shadowR < rMax + n * 0.05) {
        const s = 1 - ss(rMax - aa, rMax + n * 0.05, shadowR);
        col = blend(col, [28, 25, 20], s * 0.18);
      }

      // Outer dark cardstock ring
      if (r <= rMax + aa) {
        const mask = 1 - ss(rMax - aa, rMax + aa, r);
        col = blend(col, OUTER_RING, mask);

        // Outer ring scale ticks (24 ticks around)
        if (r > rMid + n * 0.015 && r < rMax - n * 0.015) {
          const step = (Math.PI * 2) / 24;
          const localA = Math.abs((((ang % step) + step * 1.5) % step) - step / 2);
          const idx = Math.round(((ang + Math.PI * 2) % (Math.PI * 2)) / step) % 24;
          const isMajor = idx % 6 === 0;
          const tickLen = isMajor ? n * 0.068 : n * 0.038;
          const halfW = (isMajor ? n * 0.0085 : n * 0.0048) / Math.max(1, r);
          if (r > rMax - n * 0.018 - tickLen && localA < halfW + aa / r) {
            const tm = 1 - ss(halfW, halfW + aa / r, localA);
            col = blend(col, isMajor ? BRASS_HI : TICK_LIGHT, tm * mask);
          }
        }
      }

      // Inner cream parchment wheel
      if (r <= rMid + aa) {
        const mask = 1 - ss(rMid - aa, rMid + aa, r);
        col = blend(col, INNER_CARD, mask);

        // Thin brass bevel border on inner wheel
        const ringDist = Math.abs(r - (rMid - n * 0.012));
        if (ringDist < n * 0.009) {
          col = blend(col, BRASS, (1 - ss(n * 0.004, n * 0.009, ringDist)) * 0.85 * mask);
        }

        // Inner wheel ticks (12 ticks)
        if (r > rMid - n * 0.068 && r < rMid - n * 0.024) {
          const step = (Math.PI * 2) / 12;
          const localA = Math.abs((((ang % step) + step * 1.5) % step) - step / 2);
          const halfW = (n * 0.0062) / Math.max(1, r);
          if (localA < halfW + aa / r) {
            col = blend(col, TICK_DARK, (1 - ss(halfW, halfW + aa / r, localA)) * 0.78 * mask);
          }
        }
      }

      // Brushed antique brass eyelet rivet
      if (r <= rBrassRing + aa) {
        const mask = 1 - ss(rBrassRing - aa, rBrassRing + aa, r);
        const glint = 0.5 + 0.5 * Math.cos(ang + 0.75);
        const rivetCol = blend(BRASS, BRASS_HI, glint * 0.55);
        col = blend(col, rivetCol, mask);
      }

      // Center hollow punch
      if (r <= rHole + aa) {
        const mask = 1 - ss(rHole - aa, rHole + aa, r);
        col = blend(col, [70, 52, 26], mask);
      }

      // 12 o'clock vermilion hairline index cursor
      if (dy < -rHole - n * 0.04 && dy > -rMax - n * 0.052) {
        const hw = n * 0.012;
        if (Math.abs(dx) < hw + aa) {
          const cm = 1 - ss(hw, hw + aa, Math.abs(dx));
          const cap = dy < -rMax - n * 0.012 ? 1 : 0.92;
          col = blend(col, VERMILION, cm * cap);
        }
        // Small pointer triangle tip
        const tipTop = -rMax - n * 0.055;
        const tipBot = -rMax + n * 0.012;
        if (dy >= tipTop && dy <= tipBot) {
          const wAtY = (1 - (dy - tipTop) / (tipBot - tipTop)) * n * 0.046;
          if (Math.abs(dx) < wAtY + aa) {
            col = blend(col, VERMILION, 1 - ss(wAtY, wAtY + aa, Math.abs(dx)));
          }
        }
      }

      const px = rowOff + 1 + x * 3;
      data[px] = col[0];
      data[px + 1] = col[1];
      data[px + 2] = col[2];
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync(`icons/app-${n}.png`, png);
}
console.log('Generated volvelle icons (180, 192, 512)');
