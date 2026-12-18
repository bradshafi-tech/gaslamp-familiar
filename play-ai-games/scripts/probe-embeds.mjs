import fs from "fs";

const games = JSON.parse(fs.readFileSync("src/data/vibegames.json", "utf8"));

function candidateUrl(g) {
  const kind = g.action?.kind || "";
  const url = g.action?.url || g.playFreeUrl;
  if (!url) return null;
  // itch pages almost never allow iframes
  if (url.includes("itch.io")) return null;
  if (
    g.freeBrowser ||
    g.playInstant ||
    ["play_official", "play_freem", "view_demo"].includes(kind)
  ) {
    return url;
  }
  if (kind === "play_itch") return null;
  return null;
}

function frameAllowed(headers) {
  const xfo = (headers.get("x-frame-options") || "").toLowerCase();
  if (xfo.includes("deny") || xfo.includes("sameorigin")) return false;

  const csp = (headers.get("content-security-policy") || "").toLowerCase();
  const m = csp.match(/frame-ancestors\s+([^;]+)/);
  if (m) {
    const v = m[1].trim();
    if (v === "'none'" || v === "none") return false;
    if (v.includes("'self'") && !v.includes("*") && !v.includes("http")) return false;
    // explicit ancestors list without * / our host → blocked for us
    if (!v.includes("*") && !v.includes("flawless-resistance") && !v.includes("playaigames")) {
      // still might allow if only 'self' already handled; other hosts = blocked
      if (!v.includes("'self'") || v.split(/\s+/).length > 1) {
        // if only foreign hosts, blocked
        if (!v.includes("*")) return false;
      }
    }
  }
  return true;
}

const jobs = [];
for (const g of games) {
  const url = candidateUrl(g);
  if (url) jobs.push({ slug: g.slug, url });
}

console.log("probing", jobs.length, "urls");

const CONCURRENCY = 24;
const results = {};
let done = 0;

async function probe(job) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 9000);
  try {
    let res = await fetch(job.url, {
      method: "HEAD",
      redirect: "follow",
      signal: ctrl.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; PlayAIGamesEmbedProbe/1.0)",
        Accept: "text/html",
      },
    });
    // some hosts reject HEAD
    if (res.status === 405 || res.status === 501 || res.status === 403) {
      res = await fetch(job.url, {
        method: "GET",
        redirect: "follow",
        signal: ctrl.signal,
        headers: {
          "User-Agent":
            "Mozilla/5.0 (compatible; PlayAIGamesEmbedProbe/1.0)",
          Accept: "text/html",
        },
      });
    }
    clearTimeout(t);
    if (!res.ok && res.status >= 400) {
      results[job.slug] = { ok: false, reason: `http_${res.status}`, url: job.url };
      return;
    }
    const allowed = frameAllowed(res.headers);
    results[job.slug] = {
      ok: allowed,
      reason: allowed ? "ok" : "frame_blocked",
      url: res.url || job.url,
      xfo: res.headers.get("x-frame-options"),
      csp: (res.headers.get("content-security-policy") || "").slice(0, 180) || null,
    };
  } catch (e) {
    clearTimeout(t);
    results[job.slug] = {
      ok: false,
      reason: e.name === "AbortError" ? "timeout" : "network",
      url: job.url,
    };
  } finally {
    done++;
    if (done % 50 === 0 || done === jobs.length) {
      console.log(`progress ${done}/${jobs.length}`);
    }
  }
}

for (let i = 0; i < jobs.length; i += CONCURRENCY) {
  await Promise.all(jobs.slice(i, i + CONCURRENCY).map(probe));
}

const ok = Object.values(results).filter((r) => r.ok).length;
const bad = Object.values(results).filter((r) => !r.ok).length;
console.log({ ok, bad, probed: jobs.length });

fs.writeFileSync("src/data/embed-probe.json", JSON.stringify(results, null, 0));
console.log("wrote src/data/embed-probe.json");
