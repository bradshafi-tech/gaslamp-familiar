import {
  normalizeCategory,
  normalizePlayMode,
  type GameEntry,
  type GamePlatform,
} from "./catalog";
import vibeGames from "./data/vibegames.json" with { type: "json" };
import embedProbe from "./data/embed-probe.json" with { type: "json" };

type VibeAction = {
  kind?: string;
  platform?: string;
  url?: string;
  instant?: boolean;
} | null;

type VibeGame = {
  slug: string;
  title: string;
  tagline: string;
  genres: string[];
  developer: string;
  platforms: string[];
  price: string;
  freeBrowser: boolean;
  playInstant: boolean;
  playFreeUrl: string | null;
  action: VibeAction;
  cover: string | null;
  primaryTool: string | null;
  availability: string | null;
};

type Probe = { ok: boolean; reason: string; url?: string };

const COVER_HOST = "https://vibegamedb.com";
const probeMap = embedProbe as Record<string, Probe>;

const DEAD_REASONS = new Set(["timeout", "network", "http_404", "http_410", "http_503"]);

function platformOf(g: VibeGame): GamePlatform {
  const plats = g.platforms || [];
  if (plats.includes("steam") || g.action?.kind === "view_steam") return "steam";
  if (plats.includes("itch-io") || g.action?.kind === "play_itch" || g.action?.kind === "view_itch") {
    return "itch";
  }
  return "browser";
}

function rawPlayUrl(g: VibeGame): string | undefined {
  const kind = g.action?.kind || "";
  const url = g.action?.url || g.playFreeUrl || undefined;
  if (!url) return undefined;
  if (
    kind === "play_official" ||
    kind === "play_itch" ||
    kind === "play_freem" ||
    kind === "view_demo" ||
    g.freeBrowser ||
    g.playInstant
  ) {
    return url;
  }
  if (kind.startsWith("view_") || kind === "coming_soon" || kind === "none") {
    return undefined;
  }
  return url;
}

function isDead(g: VibeGame): boolean {
  const p = probeMap[g.slug];
  if (!p) return false;
  return DEAD_REASONS.has(p.reason) || /^http_5\d\d$/.test(p.reason);
}

function canIframe(g: VibeGame, url: string | undefined): boolean {
  if (!url) return false;
  if (url.includes("itch.io")) return false;
  const p = probeMap[g.slug];
  if (p) return p.ok;
  // Unprobed non-itch play URLs: don't iframe by default (safer).
  return false;
}

function mapVibe(g: VibeGame): GameEntry | null {
  if (isDead(g)) return null;

  const platform = platformOf(g);
  const play = rawPlayUrl(g);
  const actionUrl = g.action?.url || g.playFreeUrl || undefined;
  const embed = canIframe(g, play) ? play : undefined;
  const store =
    actionUrl && (!embed || platform === "itch" || platform === "steam")
      ? actionUrl
      : !embed && actionUrl
        ? actionUrl
        : !embed
          ? `https://vibegamedb.com/en/games/${g.slug}`
          : undefined;

  const cover = g.cover
    ? g.cover.startsWith("http")
      ? g.cover
      : `${COVER_HOST}${g.cover}`
    : "/covers/tap-burst.jpg";

  const kind: GameEntry["kind"] =
    !embed && platform === "steam" ? "steam" : embed ? "embed" : "embed";

  const category = normalizeCategory(g.genres?.[0] || "Other");
  const playMode = normalizePlayMode(
    platform === "steam" ? "Online Multiplayer" : g.platforms?.includes("multiplayer") ? "Online Multiplayer" : "Solo",
  );

  return {
    id: `vibe-${g.slug}`,
    title: g.title,
    creator: g.developer || "Unknown",
    plays: g.price || (g.freeBrowser ? "Free" : platform === "steam" ? "Steam" : "Online"),
    tag: category,
    category,
    playMode,
    cover,
    blurb: g.tagline || `${g.title} — AI-made game.`,
    verified: true,
    host: "link",
    embedUrl: embed,
    storeUrl: store,
    platform,
    kind,
  };
}

/** VibeGameDB dump — dead links dropped; non-frameable titles open externally. */
export const FOUND_ONLINE: GameEntry[] = (vibeGames as VibeGame[])
  .map(mapVibe)
  .filter((g): g is GameEntry => g !== null);
