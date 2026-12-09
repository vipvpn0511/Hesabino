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
      // Premium wallet body and card, kept behind the H mark.
      const cardD=sdfRoundRect(px,py,S*.70,S*.57,S*.19,S*.105,S*.025);
      const cardA=cov(cardD);
      if(cardA>0) composite(x,y,0x12,0x75,0xd8,cardA);
      const walletD=sdfRoundRect(px,py,S*.50,S*.72,S*.39,S*.22,S*.075);
      const walletA=cov(walletD);
      if(walletA>0) composite(x,y,0x03,0x1b,0x49,walletA);
      const walletEdge=cov(Math.abs(walletD)-S*.006);
      if(walletEdge>0) composite(x,y,0x28,0x9d,0xff,walletEdge*.9);
      const flapD=sdfRoundRect(px,py,S*.77,S*.76,S*.17,S*.105,S*.035);
      const flapA=cov(flapD);
      if(flapA>0) composite(x,y,0x05,0x2d,0x70,flapA);
      // Blue circular halo from the approved Hesabino reference mark.
      const halo=Math.abs(Math.hypot(px-S*.5,py-S*.49)-S*.335);
      const haloA=cov(halo-3.2);
      if(haloA>0) composite(x,y,0x24,0xa9,0xff,haloA*.78);
      // Three rising columns and the sweeping cyan ribbon form the H mark.
      const bars=[{x:.29,w:.105,y:.28,h:.43},{x:.445,w:.105,y:.18,h:.53},{x:.60,w:.105,y:.36,h:.35}];
      bars.forEach((b)=>{
        const d=sdfRoundRect(px,py,(b.x+b.w/2)*S,(b.y+b.h/2)*S,b.w*S/2,b.h*S/2,.025*S);
        const a=cov(d);
        if(a>0) composite(x,y,0xe8,0xf6,0xff,a);
      });
      // Sweeping cyan stroke ties the bars together into a distinctive H.
      const d=Math.min(
        segDist(px,py,.14*S,.66*S,.34*S,.80*S),
        segDist(px,py,.34*S,.80*S,.57*S,.72*S),
        segDist(px,py,.57*S,.72*S,.84*S,.34*S)
      );
      const stroke=cov(d-.033*S);
      if(stroke>0) composite(x,y,0x35,0xd9,0xff,stroke);
      const highlight=cov(Math.min(
        segDist(px,py,.16*S,.635*S,.35*S,.765*S),
        segDist(px,py,.35*S,.765*S,.57*S,.685*S),
        segDist(px,py,.57*S,.685*S,.82*S,.32*S)
      )-.008*S);
      if(highlight>0) composite(x,y,255,255,255,highlight*.65);
      // Gold coin at the lower-left foreground.
      const coinR=Math.hypot(px-S*.25,py-S*.79);
      const coinOuter=cov(Math.abs(coinR-S*.125)-S*.009);
      if(coinOuter>0) composite(x,y,0xff,0xc2,0x35,coinOuter);
      const coinFill=cov(coinR-S*.112);
      if(coinFill>0) composite(x,y,0xf5,0xa9,0x12,coinFill);
      const coinInner=cov(Math.abs(coinR-S*.092)-S*.004);
      if(coinInner>0) composite(x,y,0xff,0xe0,0x78,coinInner);
      // Small raised coin mark.
      const mark1=cov(segDist(px,py,.205*S,.80*S,.25*S,.77*S)-S*.008);
      const mark2=cov(segDist(px,py,.25*S,.77*S,.29*S,.80*S)-S*.008);
      if(mark1>0||mark2>0) composite(x,y,0x9a,0x5b,0x08,Math.max(mark1,mark2));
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
