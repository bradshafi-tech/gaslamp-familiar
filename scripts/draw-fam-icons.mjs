import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";

const outDir = path.resolve("client/public/icons/fam");
fs.mkdirSync(outDir, { recursive: true });

const C = {
  ".": null,
  K: [20, 16, 18, 255],
  Y: [246, 214, 90, 255],
  y: [255, 244, 180, 255],
  O: [255, 140, 40, 255],
  o: [255, 90, 30, 255],
  R: [180, 50, 30, 255],
  T: [70, 170, 150, 255],
  t: [150, 220, 200, 255],
  B: [120, 80, 40, 255],
  b: [70, 46, 24, 255],
  W: [236, 228, 210, 255],
  G: [150, 170, 190, 255],
  g: [90, 110, 140, 255],
  P: [140, 80, 190, 255],
  p: [80, 40, 120, 255],
  E: [80, 200, 255, 255],
  S: [196, 150, 70, 255],
  s: [120, 80, 30, 255],
};

function grid(rows) {
  const h = rows.length;
  const w = rows[0].length;
  const scale = 4;
  const rgba = Buffer.alloc(w * scale * h * scale * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const col = C[rows[y][x]] ?? [0, 0, 0, 0];
      for (let dy = 0; dy < scale; dy++) {
        for (let dx = 0; dx < scale; dx++) {
          const i = ((y * scale + dy) * w * scale + (x * scale + dx)) * 4;
          rgba[i] = col[0];
          rgba[i + 1] = col[1];
          rgba[i + 2] = col[2];
          rgba[i + 3] = col[3];
        }
      }
    }
  }
  return png(w * scale, h * scale, rgba);
}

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

function png(w, h, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    rgba.copy(raw, y * (w * 4 + 1) + 1, y * w * 4, (y + 1) * w * 4);
  }
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([sig, chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}

const art = {
  lamp_moth: [
    "................",
    "......yyyy......",
    "....yyKKKKyy....",
    "...yKYYYYYKy....",
    "..yKYYYYYYYKy...",
    "..KYKYYYYYKYY...",
    ".KYYKYYYYYKYYK..",
    ".KYYYYYYYYYYYK..",
    ".KYYYYYYYYYYYK..",
    "..KYYYYYYYYYK...",
    "..yKYYYYYYYKy...",
    "...yKKKKKKyy....",
    "....yy..yy......",
    "................",
    "................",
    "................",
  ],
  river_newt: [
    "................",
    "......TTTT......",
    "....TTKKKTt.....",
    "...TKTtttTT.....",
    "..TTTtttttTT....",
    "..TKtTttttTT....",
    ".TTKtTtttttTTt..",
    ".TTttttttttTTT..",
    "..TtttttttTT....",
    "...TTTTTTt......",
    "....Tt..Tt......",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  street_ferret: [
    "................",
    ".....BBBB.......",
    "...BBKKKBb......",
    "..BBbBBBBbB.....",
    "..BBBBBBBBBB....",
    ".BBkBBBBBBBbB...",
    ".BBBBBBBBBBBB...",
    "..BBBBBBBBB.....",
    "...BBBBBb.......",
    "....Bb.Bb.......",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  ember_sprite: [
    "................",
    "......oo........",
    ".....oKKo.......",
    "....oOOOOo......",
    "...oOKOOOOo.....",
    "..oOOOkOOOOo....",
    "..OOYYYYOOO.....",
    ".oOOYYYYYOo.....",
    "..oOOYYYOo......",
    "...oOOOOo.......",
    "....oOOo........",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  cobble_crow: [
    "................",
    "....GGGG........",
    "...GKKKGg.......",
    "..GgGGGGGg......",
    ".GGGkGGGGGG.....",
    ".GGGGGGGGGg.....",
    "..GGGGGGG.......",
    "...GGGGg........",
    "....Gg.G........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  sparring_imp: [
    "................",
    "...R....R.......",
    "..RRRRRRRR......",
    ".RRkRRRRkR......",
    ".RRRRRRRRR......",
    "..RRRRRRR.......",
    "...RRRR.........",
    "....RR..........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  mist_hare: [
    "....W....W......",
    "...WW...WW......",
    "..WWWWWWWW......",
    ".WWkWWWWWkW.....",
    ".WWWWWWWWW......",
    "..WWWWWWW.......",
    "...WWWW.........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  understreet_wisp: [
    "................",
    "......EE........",
    "....EEKKEE......",
    "...EEEEEEE......",
    "..EEkEEEEEE.....",
    "..EEEEEEEE......",
    "...EEEEEE.......",
    "....EEEE........",
    ".....EE.........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  dwarf_dragon: [
    "................",
    "....PPPP........",
    "...PKKPPP.......",
    "..PPPkPPPP......",
    ".PPPPPPPPP......",
    "..PPPPPPP.......",
    "...PPPP.........",
    "....PP..........",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  sporb: [
    "................",
    ".....yyyy.......",
    "...yyKKKKyy.....",
    "..yKYYYYYYKy....",
    ".yKYKYYYYYKYy...",
    ".KYYYYYYYYYYK...",
    ".KYYYYYYYYYYK...",
    "..KYYYYYYYYK....",
    "...yKKKKKKy.....",
    ".....yyyy.......",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  "bag-closed": [
    "................",
    ".....SSSS.......",
    "....SKKKSS......",
    "...SSSSSSSS.....",
    "..SSSSSSSSSS....",
    "..SSSSSSSSSS....",
    "..SSSSSSSSSS....",
    "...SSSSSSSS.....",
    "....SSSSSS......",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
  "bag-open": [
    "................",
    "...s....s.......",
    "..SSSSSSSS......",
    "..SKKKKKKS......",
    ".SSSSSSSSSS.....",
    ".SSSSSSSSSS.....",
    "..SSSSSSSS......",
    "...SSSSSS.......",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
    "................",
  ],
};

for (const [name, rows] of Object.entries(art)) {
  fs.writeFileSync(path.join(outDir, `${name}.png`), grid(rows));
}
console.log("wrote", Object.keys(art).length);
