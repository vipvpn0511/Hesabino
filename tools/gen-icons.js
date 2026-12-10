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

/* نشان H با هاله دایره‌ای؛ ماسک‌ایبل: محتوا در ۷۲٪ مرکز */
function render(maskable, fg) {
  buf.fill(0);
  const tr = u => maskable ? ((u - 0.5) * 0.72 + 0.5) : u;
  for (let y = 0; y < S; y++) {
    for (let x = 0; x < S; x++) {
      const nx=(x+.5)/S, ny=(y+.5)/S, fx=tr(nx), fy=tr(ny);
      if (!fg) {
        const bg=sdfRoundRect(nx*S,ny*S,S/2,S/2,S/2-2,S/2-2,maskable?.02*S:.21*S);
        const a=cov(bg);
        if(a>0){
          const t=ny;
          composite(x,y,lerp(0x06,0x17,t),lerp(0x13,0x68,t),lerp(0x2d,0xe8,t),a);
        }
        const glossA=cov(sdfRoundRect(nx*S,ny*S,S/2,S*.25,S/2-2,S*.22,.21*S))*.07*(1-ny);
        if(glossA>0) composite(x,y,255,255,255,glossA);
      }
      const px=fx*S, py=fy*S;
      // New Hesabino mark: white H monogram, rising cyan arrow and three growth bars.
      const monogram=[
        {x1:.38,y1:.27,x2:.38,y2:.70},
        {x1:.64,y1:.27,x2:.64,y2:.70},
        {x1:.38,y1:.49,x2:.64,y2:.49}
      ];
      monogram.forEach(b=>{
        const d=segDist(px,py,b.x1*S,b.y1*S,b.x2*S,b.y2*S);
        const a=cov(d-.055*S);
        if(a>0) composite(x,y,245,249,255,a);
      });
      // Rising arrow with a dark outline for contrast over the monogram.
      const arrow=[{x1:.29,y1:.70,x2:.76,y2:.29},{x1:.76,y1:.29,x2:.75,y2:.43},{x1:.76,y1:.29,x2:.62,y2:.31}];
      arrow.forEach((b,i)=>{
        const d=segDist(px,py,b.x1*S,b.y1*S,b.x2*S,b.y2*S);
        const a=cov(d-(i===0?.034:.030)*S);
        if(a>0) composite(x,y,0x03,0x18,0x48,a);
        const c=cov(d-(i===0?.021:.020)*S);
        if(c>0) composite(x,y, i===0?0x16:0x22, i===0?0xc8:0xb8, 0xff,c);
      });
      // Three ascending bars at the lower-left of the mark.
      const growth=[{x:.22,y:.62,w:.055,h:.20},{x:.29,y:.53,w:.055,h:.29},{x:.36,y:.44,w:.055,h:.38}];
      growth.forEach(b=>{
        const d=sdfRoundRect(px,py,(b.x+b.w/2)*S,(b.y+b.h/2)*S,b.w*S/2,b.h*S/2,.012*S);
        const a=cov(d);
        if(a>0) composite(x,y,0x17,0xb9,0xff,a);
      });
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
        const i = (yy * S + xx) * 4, al = buf[i + 3];
        // رنگ‌ها را وزن‌دار با آلفا میانگین بگیر تا لبه‌ها تیره نشوند
        r += buf[i] * al; g += buf[i + 1] * al; b += buf[i + 2] * al; a += al; n++;
      }
      const o = (y * N + x) * 4;
      out[o] = a > 0 ? Math.round(r / a) : 0; out[o + 1] = a > 0 ? Math.round(g / a) : 0;
      out[o + 2] = a > 0 ? Math.round(b / a) : 0;
      // آلفا در بافر داخلی ۰ تا ۱ است؛ برای PNG باید ۰ تا ۲۵۵ شود
      out[o + 3] = Math.max(0, Math.min(255, Math.round(255 * a / n)));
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
