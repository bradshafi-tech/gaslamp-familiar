import sharp from "sharp";
import { writeFileSync } from "fs";

/** Metal tip colours matching inventory examine / ARROW_COLORS tips. */
const TIPS = {
  bronze: { tip: [0xb8, 0x73, 0x33], shade: [0x7a, 0x48, 0x1c], hi: [0xe0, 0xa8, 0x58] },
  iron: { tip: [0x8a, 0x92, 0x9c], shade: [0x4a, 0x50, 0x58], hi: [0xc0, 0xc6, 0xce] },
  steel: { tip: [0xc8, 0xd0, 0xd8], shade: [0x6a, 0x72, 0x7a], hi: [0xf0, 0xf4, 0xf8] },
  silver: { tip: [0xd0, 0xd8, 0xe0], shade: [0x78, 0x88, 0x98], hi: [0xfa, 0xfc, 0xff] },
  forest: { tip: [0x24, 0x8c, 0x48], shade: [0x14, 0x50, 0x28], hi: [0x58, 0xd0, 0x78] },
  kings: { tip: [0xe0, 0x24, 0x30], shade: [0x6a, 0x14, 0x1c], hi: [0xff, 0x70, 0x78] },
};

const SIZE = 64;

/** Classic broadhead tip silhouette (point up-right, barbs back). */
function drawTip(buf, ox, oy, scale, cols) {
  // Local tip polygon in tip-space (point at top)
  const pts = [
    [0, -14], // point
    [7, 2],
    [4, 2],
    [6, 10], // barb
    [2, 5],
    [0, 12], // socket
    [-2, 5],
    [-6, 10],
    [-4, 2],
    [-7, 2],
  ].map(([x, y]) => [ox + x * scale, oy + y * scale]);

  // Rasterize filled polygon (scanline)
  const minY = Math.max(0, Math.floor(Math.min(...pts.map((p) => p[1]))));
  const maxY = Math.min(SIZE - 1, Math.ceil(Math.max(...pts.map((p) => p[1]))));
  for (let y = minY; y <= maxY; y++) {
    const xs = [];
    for (let i = 0; i < pts.length; i++) {
      const [x1, y1] = pts[i];
      const [x2, y2] = pts[(i + 1) % pts.length];
      if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
        xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const x0 = Math.max(0, Math.floor(xs[i]));
      const x1 = Math.min(SIZE - 1, Math.ceil(xs[i + 1]));
      for (let x = x0; x <= x1; x++) {
        const i4 = (y * SIZE + x) * 4;
        // shade by vertical position
        const t = (y - minY) / Math.max(1, maxY - minY);
        const c = t < 0.25 ? cols.hi : t > 0.7 ? cols.shade : cols.tip;
        buf[i4] = c[0];
        buf[i4 + 1] = c[1];
        buf[i4 + 2] = c[2];
        buf[i4 + 3] = 255;
      }
    }
  }
}

for (const [id, cols] of Object.entries(TIPS)) {
  const buf = Buffer.alloc(SIZE * SIZE * 4, 0);
  // Fan of 3 tips (like the arrow bundle)
  drawTip(buf, 28, 22, 1.15, cols);
  drawTip(buf, 36, 28, 1.05, cols);
  drawTip(buf, 22, 30, 1.0, cols);
  const out = await sharp(buf, { raw: { width: SIZE, height: SIZE, channels: 4 } }).png().toBuffer();
  writeFileSync(`client/public/icons/${id}_arrowtips.png`, out);
  console.log("wrote", id + "_arrowtips.png");
}
