#!/usr/bin/env node
/* حسابینو — تولید آیکون‌های PNG (۱۹۲/۵۱۲/ماسک‌ایبل) بدون وابستگی خارجی
 * طراحی: مربع گرد سرمه‌ای/آبی + حلقه سکه سفید + سه میله رشد + نقطه طلایی */
const zlib = require('zlib');
const fs = require('fs');
const path = require('path');

const S = 1024;                 // رزولوشن رندر داخلی (برای ضدآلیاسینگ)
const buf = new Float32Array(S * S * 4);

const lerp = (a, b, t) => a + (b - a) * t;

function sdfRoundRect(px, py, cx, cy, hw, hh, r) {
  const dx = Math.abs(px - cx) - (hw - r), dy = Math.abs(py - cy) - (hh - r);
  const ox = Math.max(dx, 0), oy = Math.max(dy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(dx, dy), 0) - r;
}
const cov = d => Math.max(0, Math.min(1, 0.5 - d));
const segDist = (px, py, x1, y1, x2, y2) => {
  const dx=x2-x1,dy=y2-y1,t=Math.max(0,Math.min(1,((px-x1)*dx+(py-y1)*dy)/(dx*dx+dy*dy||1)));
  return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));
};

function composite(px, py, r, g, b, a) {
  if (a <= 0) return;
  const i = (py * S + px) * 4;
  const ia = buf[i + 3], oa = a + ia * (1 - a);
  if (oa <= 0) { buf[i] = buf[i + 1] = buf[i + 2] = buf[i + 3] = 0; return; }
  buf[i] = (r * a + buf[i] * ia * (1 - a)) / oa;
  buf[i + 1] = (g * a + buf[i + 1] * ia * (1 - a)) / oa;
  buf[i + 2] = (b * a + buf[i + 2] * ia * (1 - a)) / oa;
  buf[i + 3] = oa;
}

/* ماسک‌ایبل: محتوا در ۷۲٪ مرکز (منطقه امن) */
function render(maskable, fg) {
  buf.fill(0);
  const tr = u => maskable ? ((u - 0.5) * 0.72 + 0.5) : u;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx = (x + 0.5) / S, ny = (y + 0.5) / S;
      const fx = tr(nx), fy = tr(ny);

      if (!fg) {
        // پس‌زمینه: مربع گرد سرمه‌ای → آبی (تمام‌کادر در ماسک‌ایبل)
        const bg = sdfRoundRect(nx * S, ny * S, S / 2, S / 2, S / 2 - 2, S / 2 - 2, maskable ? 0.02 * S : 0.21 * S);
        const bgA = cov(bg);
        if (bgA > 0) {
          const t = ny;
          composite(x, y, lerp(0x0a, 0x1d, t), lerp(0x1f, 0x6d, t), lerp(0x4d, 0xf2, t), bgA);
        }
        // برق ملایم بالا
        const glossA = cov(sdfRoundRect(nx * S, ny * S, S / 2, S * 0.27, S / 2 - 2, S * 0.23, 0.21 * S)) * 0.08 * (1 - ny * 1.2);
        if (glossA > 0) composite(x, y, 255, 255, 255, glossA);
      }

      // حلقه سکه
      const cx = 0.5 * S, cy = 0.53 * S, R = 0.29 * S, th = 0.045 * S;
      const ringA = cov(Math.abs(Math.hypot(fx * S - cx, fy * S - cy) - R) - th / 2);
      if (ringA > 0) composite(x, y, 255, 255, 255, ringA);

      // میله‌های رشد
      const bw = 0.075 * S, baseY = 0.63 * S;
      const bars = [
        { cx: 0.40, h: 0.10 },
        { cx: 0.50, h: 0.16 },
        { cx: 0.60, h: 0.24 }
      ];
      bars.forEach((bar, i) => {
        const bx = bar.cx * S - bw / 2, by = baseY - bar.h * S, bh = bar.h * S;
        const barA = cov(sdfRoundRect(fx * S, fy * S, bx + bw / 2, by + bh / 2, bw / 2, bh / 2, Math.min(bw / 2, bh / 2, 0.04 * S)));
        if (barA > 0) {
          if (i === 2) { // نقطه طلایی روی بلندترین میله
            const dotA = cov(Math.hypot(fx * S - 0.60 * S, fy * S - (by - 0.035 * S)) - 0.035 * S);
            if (dotA > 0) composite(x, y, 0xd4, 0xaf, 0x37, dotA);
          }
          composite(x, y, 255, 255, 255, barA);
        }
      });

      // نوار نورانی مورب برای حس حرکت و اتصال اجزای مالی
      const px=fx*S, py=fy*S;
      const swooshD=Math.min(
        segDist(px,py,.18*S,.73*S,.34*S,.80*S),
        segDist(px,py,.34*S,.80*S,.55*S,.75*S),
        segDist(px,py,.55*S,.75*S,.78*S,.43*S)
      );
      const swooshA=cov(swooshD-.026*S);
      if(swooshA>0) composite(x,y,0x35,0xd9,0xff,swooshA*.92);

      // سه لایه سکه در پایین چپ
      const coinY=[.69,.745,.80];
      coinY.forEach((cy,i)=>{
        const d=sdfRoundRect(px,py,.255*S,cy*S,.105*S,.025*S,.022*S);
        const a=cov(d);
        if(a>0) composite(x,y,i===1?0x73:0xc9,i===1?0xc9:0xe9,0xff,a);
      });

      // نشان تأیید آبی در پایین راست
      const bx=.735*S, by=.72*S, br=.115*S;
      const bd=Math.hypot(px-bx,py-by);
      const outerA=cov(Math.abs(bd-br)-.009*S);
      if(outerA>0) composite(x,y,0x9b,0xe8,0xff,outerA);
      const innerA=cov(bd-(br-.012*S));
      if(innerA>0) composite(x,y,0x08,0x58,0xc8,innerA);
      const checkD=Math.min(segDist(px,py,.68*S,.72*S,.72*S,.76*S),segDist(px,py,.72*S,.76*S,.80*S,.66*S));
      const checkA=cov(checkD-.012*S);
      if(checkA>0) composite(x,y,255,255,255,checkA);
    }
  }
}

function downsample(N) {
  const out = Buffer.alloc(N * N * 4);
  const f = S / N;
  for (let y = 0; y < N; y++) {
    const y0 = Math.floor(y * f), y1 = Math.min(S - 1, Math.ceil((y + 1) * f) - 1);
    for (let x = 0; x < N; x++) {
      const x0 = Math.floor(x * f), x1 = Math.min(S - 1, Math.ceil((x + 1) * f) - 1);
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let yy = y0; yy <= y1; yy++) for (let xx = x0; xx <= x1; xx++) {
        const i = (yy * S + xx) * 4;
        r += buf[i]; g += buf[i + 1]; b += buf[i + 2]; a += buf[i + 3]; n++;
      }
      const o = (y * N + x) * 4;
      out[o] = Math.round(r / n); out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n); out[o + 3] = Math.round(a / n);
    }
  }
  return out;
}

/* --- کدگذار PNG --- */
const CRC_TABLE = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(buf) { let c = 0xFFFFFFFF; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const t = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([t, data])));
  return Buffer.concat([len, t, data, crc]);
}
function encodePNG(w, h, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) { raw[y * (w * 4 + 1)] = 0; rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4); }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
}

const root = path.join(__dirname, '..');
const args = process.argv.slice(2);

if (args.length >= 2) {
  const N = parseInt(args[0], 10);
  const out = path.resolve(root, args[1]);
  const mode = args[2] || 'full';
  render(mode === 'maskable', mode === 'fg');
  fs.writeFileSync(out, encodePNG(N, N, downsample(N)));
  console.log('OK: ' + out);
} else {
  render(false);
  fs.writeFileSync(path.join(root, 'icon-192.png'), encodePNG(192, 192, downsample(192)));
  fs.writeFileSync(path.join(root, 'icon-512.png'), encodePNG(512, 512, downsample(512)));
  render(true);
  fs.writeFileSync(path.join(root, 'icon-512-maskable.png'), encodePNG(512, 512, downsample(512)));
  console.log('OK: default icons');
}
