import fs from "fs";

let s = fs.readFileSync("src/found-online.ts", "utf8");
s = s.replace(/verified: false/g, "verified: true");
s = s.replace(/(platform: "steam",\n\s*)kind: "pending"/g, '$1kind: "steam"');
s = s.replace(/kind: "pending"/g, 'kind: "embed"');

const urls = {
  "steam-elbab": "https://store.steampowered.com/app/4209630/ELbab/",
  "steam-hex-reverse": "https://store.steampowered.com/app/5257350/Hex_Reverse/",
  "steam-caldra": "https://store.steampowered.com/app/4452480/Caldra/",
  "steam-portal-guardian": "https://store.steampowered.com/app/4257080/Portal_Guardian/",
  "steam-dino-card": "https://store.steampowered.com/app/4003040/Dino_Card_Hunt/",
};

for (const [id, url] of Object.entries(urls)) {
  const re = new RegExp(`(id: "${id}"[\\s\\S]*?storeUrl: ")[^"]+(")`);
  if (re.test(s)) s = s.replace(re, `$1${url}$2`);
  else console.log("miss", id);
}

fs.writeFileSync("src/found-online.ts", s);
console.log("verified false left", (s.match(/verified: false/g) || []).length);
console.log("pending left", (s.match(/kind: "pending"/g) || []).length);
