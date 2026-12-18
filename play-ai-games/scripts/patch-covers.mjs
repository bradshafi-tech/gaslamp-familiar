import fs from "fs";

const dir = "public/covers";
const entries = fs.readdirSync(dir).map((f) => ({
  f,
  s: fs.statSync(`${dir}/${f}`).size,
}));

const IMG = /\.(png|jpe?g|webp|svg|gif)$/i;

function best(id) {
  const order = [`${id}.png`, `${id}.webp`, `${id}.jpg`, `${id}.jpeg`, `${id}.svg`, `${id}-page.png`, `${id}-page.jpg`];
  for (const name of order) {
    const hit = entries.find((x) => x.f === name && x.s > 15000 && IMG.test(x.f));
    if (hit) return `/covers/${hit.f}`;
  }
  const anyGood = entries.find((x) => x.f.startsWith(`${id}.`) && x.s > 15000 && IMG.test(x.f));
  if (anyGood) return `/covers/${anyGood.f}`;
  const any = entries.find((x) => x.f.startsWith(`${id}.`) && IMG.test(x.f));
  return any ? `/covers/${any.f}` : `/covers/${id}.svg`;
}

const map = {
  claudecraft: best("claudecraft"),
  geosports: best("geosports"),
  "kitty-hawks": best("kitty-hawks"),
  "kestrel-nights": best("kestrel-nights"),
  "frost-train": best("frost-train"),
  "orbit-switch": best("orbit-switch"),
  "small-hours": best("small-hours"),
  "supper-sebastian": best("supper-sebastian"),
  nearia: best("nearia"),
  "ten-thrusters": best("ten-thrusters"),
  "roadster-cramp": best("roadster-cramp"),
  "roadster-stunt": best("roadster-stunt"),
  "roadster-city": best("roadster-city"),
  "roadster-flight": best("roadster-flight"),
  "thrust-run": best("thrust-run"),
  "1in8billion": best("1in8billion"),
  "great-taxi": best("great-taxi"),
  "raccoon-heist": best("raccoon-heist"),
  machinegg: best("machinegg"),
  "dig-dan": best("dig-dan"),
  starlingdive: best("starlingdive"),
  captchaware: best("captchaware"),
  tetrisweeper: best("tetrisweeper"),
  "void-balls": best("void-balls"),
  harvesters: best("harvesters"),
  "plug-prosper": best("plug-prosper"),
  "last-light": best("last-light"),
  "cosmo-sprint": best("cosmo-sprint"),
  "silicon-uprising": best("silicon-uprising"),
  "hub-player1ai": best("player1ai"),
  "hub-genplay": best("genplay"),
  "hub-vibegamedb": best("vibegamedb"),
  "hub-everygamemade": best("everygamemade"),
  "hub-vibemade-steam": best("vibemade-steam"),
  "steam-elbab": best("elbab"),
  "steam-hex-reverse": best("hex-reverse"),
  "steam-caldra": best("caldra"),
  "steam-portal-guardian": best("portal-guardian"),
  "steam-dino-card": best("dino-card"),
  wick: best("wick"),
};

let src = fs.readFileSync("src/found-online.ts", "utf8");
for (const [id, cover] of Object.entries(map)) {
  const re = new RegExp(`(id: "${id}"[\\s\\S]*?cover: ")[^"]+(")`);
  if (re.test(src)) {
    src = src.replace(re, `$1${cover}$2`);
    console.log(id, "->", cover);
  } else console.log("MISS", id);
}
fs.writeFileSync("src/found-online.ts", src);
