import fs from "fs";

const src = fs.readFileSync("src/found-online.ts", "utf8");
const blocks = [
  ...src.matchAll(
    /\{[\s\S]*?id: "([^"]+)"[\s\S]*?cover: "(\/covers\/[^"]+\.svg)"[\s\S]*?(?:embedUrl|storeUrl): "([^"]+)"[\s\S]*?\}/g,
  ),
];
const jobs = blocks.map((m) => ({ id: m[1], cover: m[2], url: m[3] }));
console.log("svg games", jobs.length);

async function og(url) {
  try {
    const r = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      redirect: "follow",
    });
    const html = await r.text();
    const m =
      html.match(/property=["']og:image["'][^>]*content=["']([^"']+)/i) ||
      html.match(/content=["']([^"']+)["'][^>]*property=["']og:image["']/i) ||
      html.match(/name=["']twitter:image["'][^>]*content=["']([^"']+)/i);
    return m?.[1] || null;
  } catch {
    return null;
  }
}

for (const j of jobs) {
  const img = await og(j.url);
  if (!img) {
    console.log("NOOG", j.id, j.url);
    continue;
  }
  const ext = img.includes(".webp")
    ? "webp"
    : img.includes(".png")
      ? "png"
      : "jpg";
  const out = `public/covers/${j.id}.${ext}`;
  try {
    const r = await fetch(img, { headers: { "User-Agent": "Mozilla/5.0" } });
    if (!r.ok) {
      console.log("FAIL", j.id, r.status, img);
      continue;
    }
    const buf = Buffer.from(await r.arrayBuffer());
    if (buf.length < 3000) {
      console.log("TINY", j.id, buf.length);
      continue;
    }
    fs.writeFileSync(out, buf);
    console.log("OK", j.id, buf.length, out);
  } catch (e) {
    console.log("ERR", j.id, e.message);
  }
}
