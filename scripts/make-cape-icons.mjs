/**
 * Build inventory cape icons: coloured cape silhouette + element mark (essence / rune / etc).
 * Run: node scripts/make-cape-icons.mjs
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const outDir = path.resolve("client/public/icons");
const SIZE = 50;

const crcTable = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

function encodePng(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const stride = w * 4;
  const raw = Buffer.alloc((stride + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

function decodePng(buf) {
  if (buf[0] !== 137) throw new Error("not png");
  let off = 8;
  let w = 0;
  let h = 0;
  const idats = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
    } else if (type === "IDAT") idats.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const rgba = Buffer.alloc(w * h * 4);
  const stride = w * 4;
  let p = 0;
  for (let y = 0; y < h; y++) {
    const filter = inflated[p++];
    for (let x = 0; x < stride; x++) {
      let v = inflated[p++];
      if (filter === 1 && x >= 4) v = (v + inflated[p - 5]) & 255;
      // only filter 0/1 expected on our icons; treat others as none
      rgba[y * stride + x] = v;
    }
  }
  // Re-decode properly for filter types 0-4 (Paeth etc.) — redo with full filter support
  return decodePngFiltered(buf);
}

function decodePngFiltered(buf) {
  let off = 8;
  let w = 0;
  let h = 0;
  let ctype = 6;
  const idats = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString("ascii", off + 4, off + 8);
    const data = buf.subarray(off + 8, off + 8 + len);
    if (type === "IHDR") {
      w = data.readUInt32BE(0);
      h = data.readUInt32BE(4);
      ctype = data[9];
    } else if (type === "IDAT") idats.push(data);
    else if (type === "IEND") break;
    off += 12 + len;
  }
  const inflated = zlib.inflateSync(Buffer.concat(idats));
  const bpp = ctype === 6 ? 4 : ctype === 2 ? 3 : 4;
  const stride = w * bpp;
  const rgba = Buffer.alloc(w * h * 4);
  const prev = Buffer.alloc(stride);
  const cur = Buffer.alloc(stride);
  let p = 0;
  const paeth = (a, b, c) => {
    const p0 = a + b - c;
    const pa = Math.abs(p0 - a);
    const pb = Math.abs(p0 - b);
    const pc = Math.abs(p0 - c);
    if (pa <= pb && pa <= pc) return a;
    if (pb <= pc) return b;
    return c;
  };
  for (let y = 0; y < h; y++) {
    const filter = inflated[p++];
    for (let i = 0; i < stride; i++) {
      const x = inflated[p++];
      const a = i >= bpp ? cur[i - bpp] : 0;
      const b = prev[i];
      const c = i >= bpp ? prev[i - bpp] : 0;
      let v = x;
      if (filter === 1) v = (x + a) & 255;
      else if (filter === 2) v = (x + b) & 255;
      else if (filter === 3) v = (x + ((a + b) >> 1)) & 255;
      else if (filter === 4) v = (x + paeth(a, b, c)) & 255;
      cur[i] = v;
    }
    for (let x = 0; x < w; x++) {
      const si = x * bpp;
      const di = (y * w + x) * 4;
      rgba[di] = cur[si];
      rgba[di + 1] = cur[si + 1];
      rgba[di + 2] = cur[si + 2];
      rgba[di + 3] = bpp === 4 ? cur[si + 3] : 255;
    }
    prev.set(cur);
  }
  return { w, h, rgba };
}

function lerp(a, b, t) {
  return (a + (b - a) * t) | 0;
}

function drawCape(rgba, w, h, color, shade) {
  // Trapezoid cape silhouette similar to accumulator_cape
  for (let y = 0; y < h; y++) {
    const t = y / (h - 1);
    const halfTop = w * 0.16;
    const halfBot = w * 0.42;
    const half = halfTop + (halfBot - halfTop) * t;
    const cx = w * 0.5;
    const y0 = h * 0.08;
    const y1 = h * 0.92;
    if (y < y0 || y > y1) continue;
    for (let x = 0; x < w; x++) {
      const dx = Math.abs(x - cx);
      if (dx > half) continue;
      const edge = 1 - dx / half;
      const fold = 0.85 + 0.15 * Math.sin((x / w) * Math.PI * 3 + t * 2);
      const lit = edge * fold;
      const r = lerp(shade[0], color[0], lit);
      const g = lerp(shade[1], color[1], lit);
      const b = lerp(shade[2], color[2], lit);
      const i = (y * w + x) * 4;
      rgba[i] = r;
      rgba[i + 1] = g;
      rgba[i + 2] = b;
      rgba[i + 3] = 255;
    }
  }
  // Collar
  for (let y = (h * 0.06) | 0; y < (h * 0.16) | 0; y++) {
    for (let x = (w * 0.32) | 0; x < (w * 0.68) | 0; x++) {
      const i = (y * w + x) * 4;
      rgba[i] = shade[0];
      rgba[i + 1] = shade[1];
      rgba[i + 2] = shade[2];
      rgba[i + 3] = 255;
    }
  }
}

function blitMark(dst, dw, dh, mark, mx, my, markSize) {
  const { w, h, rgba } = mark;
  for (let y = 0; y < markSize; y++) {
    for (let x = 0; x < markSize; x++) {
      const sx = Math.min(w - 1, ((x / markSize) * w) | 0);
      const sy = Math.min(h - 1, ((y / markSize) * h) | 0);
      const si = (sy * w + sx) * 4;
      const a = rgba[si + 3] / 255;
      if (a < 0.08) continue;
      const dx = mx + x;
      const dy = my + y;
      if (dx < 0 || dy < 0 || dx >= dw || dy >= dh) continue;
      const di = (dy * dw + dx) * 4;
      const inv = 1 - a;
      dst[di] = (rgba[si] * a + dst[di] * inv) | 0;
      dst[di + 1] = (rgba[si + 1] * a + dst[di + 1] * inv) | 0;
      dst[di + 2] = (rgba[si + 2] * a + dst[di + 2] * inv) | 0;
      dst[di + 3] = 255;
    }
  }
}

const CAPES = [
  { id: "water_wizard_cape", color: [56, 130, 210], shade: [28, 70, 120], mark: "water_essence.png" },
  { id: "fire_wizard_cape", color: [210, 70, 48], shade: [120, 30, 20], mark: "fire_rune.png" },
  { id: "earth_wizard_cape", color: [70, 140, 60], shade: [34, 72, 30], mark: "spell_earth.png" },
  { id: "electric_wizard_cape", color: [220, 180, 50], shade: [120, 90, 20], mark: "spell_spark.png" },
  { id: "ghost_wizard_cape", color: [90, 50, 140], shade: [40, 20, 70], mark: "ghost_essence.png" },
  { id: "mystic_cape", color: [120, 70, 170], shade: [55, 30, 90], mark: "orb_shard.png" },
  { id: "knight_cape", color: [160, 40, 48], shade: [80, 18, 24], mark: "steel_sword.png" },
  { id: "traveler_cape", color: [120, 90, 55], shade: [60, 42, 24], mark: "cord_trousers.png" },
];

for (const cape of CAPES) {
  const rgba = Buffer.alloc(SIZE * SIZE * 4);
  drawCape(rgba, SIZE, SIZE, cape.color, cape.shade);
  const markPath = path.join(outDir, cape.mark);
  if (fs.existsSync(markPath)) {
    try {
      const mark = decodePngFiltered(fs.readFileSync(markPath));
      const markSize = 18;
      const mx = ((SIZE - markSize) / 2) | 0;
      const my = ((SIZE - markSize) / 2 + 2) | 0;
      blitMark(rgba, SIZE, SIZE, mark, mx, my, markSize);
    } catch (err) {
      console.warn("mark failed", cape.id, cape.mark, err.message);
    }
  } else {
    console.warn("missing mark", cape.mark);
  }
  const out = path.join(outDir, `${cape.id}.png`);
  fs.writeFileSync(out, encodePng(SIZE, SIZE, rgba));
  console.log("wrote", out);
}
