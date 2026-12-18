import { readFileSync } from "fs";
const t = readFileSync("./client/src/content/furniture-catalog.generated.ts", "utf8");
const urls = [...t.matchAll(/url:\s*"([^"]+)"/g)].map((m) => m[1]);
const empty = [...t.matchAll(/url:\s*(null|""|undefined)/g)].length;
console.log({ urls: urls.length, empty, sample: urls.slice(0, 8) });
