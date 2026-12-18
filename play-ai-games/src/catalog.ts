export type HostMode = "hosted" | "link";
export type GamePlatform = "browser" | "steam" | "itch";

export type GameKind =
  | "blackjack"
  | "poker"
  | "tap-burst"
  | "tap-reflex"
  | "flappy"
  | "jump"
  | "darts"
  | "pool"
  | "orb-bit"
  | "gaslamp"
  | "embed"
  | "steam"
  | "pending";

export type GameCategory =
  | "Adventure"
  | "Arcade"
  | "Action"
  | "Cards"
  | "Sports"
  | "Puzzle"
  | "RPG"
  | "Strategy"
  | "Simulation"
  | "Other";

export type PlayMode =
  | "Solo"
  | "Duo"
  | "Local Multiplayer"
  | "Online Multiplayer"
  | "Co-op"
  | "MMO";

export const GAME_CATEGORIES: GameCategory[] = [
  "Adventure",
  "Arcade",
  "Action",
  "Cards",
  "Sports",
  "Puzzle",
  "RPG",
  "Strategy",
  "Simulation",
  "Other",
];

export const PLAY_MODES: PlayMode[] = [
  "Solo",
  "Duo",
  "Local Multiplayer",
  "Online Multiplayer",
  "Co-op",
  "MMO",
];

/** Where the game is played / listed — floor filter options. */
export type PlatformFilterId =
  | "all"
  | "site"
  | "mobile"
  | "browser"
  | "steam"
  | "itch"
  | "external";

export const PLATFORM_FILTERS: { id: PlatformFilterId; label: string }[] = [
  { id: "all", label: "All platforms" },
  { id: "site", label: "On this site" },
  { id: "browser", label: "Browser" },
  { id: "mobile", label: "Mobile" },
  { id: "steam", label: "Steam" },
  { id: "itch", label: "itch.io" },
  { id: "external", label: "External link" },
];

export type GameEntry = {
  id: string;
  title: string;
  creator: string;
  plays: string;
  tag: string;
  cover: string;
  blurb: string;
  verified: boolean;
  host: HostMode;
  embedUrl?: string;
  storeUrl?: string;
  platform?: GamePlatform;
  passViewParams?: boolean;
  kind: GameKind;
  category?: GameCategory | string;
  playMode?: PlayMode | string;
  newRelease?: boolean;
  status?: "pending" | "approved" | "rejected";
  /** Account username that owns listing edits (no @). */
  owner?: string;
  /** Last listing / description update (ms). */
  updatedAt?: number;
  submittedAt?: number;
};

export function isSteamGame(game: Pick<GameEntry, "platform" | "kind">): boolean {
  return game.platform === "steam" || game.kind === "steam";
}

export function isItchGame(game: Pick<GameEntry, "platform">): boolean {
  return game.platform === "itch";
}

/** Playable embedded on Play AI Games (browser or mobile layout). */
export function playsOnSite(
  game: Pick<GameEntry, "platform" | "kind" | "host" | "verified" | "embedUrl">,
): boolean {
  if (isSteamGame(game)) return false;
  if (isItchGame(game)) return false;
  if (game.host === "hosted") return Boolean(game.verified) && game.kind !== "pending";
  if (game.host === "link") return Boolean(game.embedUrl);
  return game.kind !== "pending";
}

/**
 * Floor filter “On this site” — runs on Play AI Games (hosted builds + first-party),
 * not every external URL that happens to iframe.
 */
export function hostedOnThisSite(
  game: Pick<GameEntry, "id" | "platform" | "kind" | "host" | "verified">,
): boolean {
  if (isSteamGame(game) || isItchGame(game)) return false;
  if (game.id === "gaslamp" || game.kind === "gaslamp") return true;
  if (game.host === "hosted") return Boolean(game.verified) && game.kind !== "pending";
  return false;
}

/** Display titles for first-party ids (worker/API must not fall back to bare gameId). */
export const FIRST_PARTY_TITLES: Record<string, string> = {
  gaslamp: "Gaslamp and the Orbs",
  "victorian-escape": "Victorian Gaslamp Escape",
  "orb-bit": "Orb Bit",
  flappy: "Orb Hop",
  jump: "Leap Lane",
  darts: "8bit Darts",
  pool: "Felt Pool",
  blackjack: "Felt Blackjack",
  poker: "Hold'em Corner",
  "tap-burst": "Burst Tap",
  "tap-reflex": "Reflex Green",
};

/** Studio demo samples owned by the platform (Brad account) — not community uploaders. */
export const SAMPLE_DEMO_IDS = new Set([
  "flappy",
  "jump",
  "darts",
  "pool",
  "blackjack",
  "poker",
  "tap-burst",
  "tap-reflex",
]);

export function isSampleDemo(game: Pick<GameEntry, "id">): boolean {
  return SAMPLE_DEMO_IDS.has(game.id);
}

export function firstPartyTitle(gameId: string): string | undefined {
  return FIRST_PARTY_TITLES[gameId];
}

/** Default owners for first-party titles (Brad). */
export const DEFAULT_OWNERS: Record<string, string> = {
  gaslamp: "brad",
  "victorian-escape": "brad",
  "orb-bit": "brad",
};

/** Hosted titles with no owner fall back to Brad. */
export const FALLBACK_OWNER = "brad";

/** Admin logins that may appear as the seller on platform sample demos. */
export const PLATFORM_SAMPLE_SELLERS = new Set(["brad", "bradshafi"]);

/** @deprecated use PLATFORM_SAMPLE_SELLERS — kept for older imports */
export const BRAD_ALIASES = PLATFORM_SAMPLE_SELLERS;

export function normalizeUsername(username?: string | null): string {
  return String(username || "")
    .trim()
    .toLowerCase()
    .replace(/^@/, "");
}

export function sameOwnerAccount(a?: string | null, b?: string | null): boolean {
  const x = normalizeUsername(a);
  const y = normalizeUsername(b);
  return Boolean(x && y && x === y);
}

export function resolveOwner(
  game: Pick<GameEntry, "id" | "owner" | "creator" | "host">,
): string | undefined {
  const explicit = normalizeUsername(game.owner);
  if (explicit) return explicit;
  if (DEFAULT_OWNERS[game.id]) return DEFAULT_OWNERS[game.id];
  // Hosted with no owner → Brad keeps it active
  if (game.host === "hosted") return FALLBACK_OWNER;
  const fromCreator = normalizeUsername(game.creator);
  return fromCreator || undefined;
}

export function userOwnsGame(
  game: Pick<GameEntry, "id" | "owner" | "creator" | "host">,
  username?: string | null,
): boolean {
  const owner = resolveOwner(game);
  if (!owner || !username) return false;
  return sameOwnerAccount(owner, username);
}

/** Verified hosted titles always count as New Releases; link titles only when flagged. */
export function isNewReleaseGame(game: Pick<GameEntry, "verified" | "host" | "newRelease">): boolean {
  if (!game.verified) return false;
  if (game.host === "hosted") return true;
  return Boolean(game.newRelease);
}

/** Hand-picked shelf for the homepage. */
export const HOT_THIS_WEEK_IDS = [
  "gaslamp",
  "victorian-escape",
  "orb-bit",
  "blackjack",
  "flappy",
  "jump",
  "darts",
  "pool",
  "poker",
  "tap-burst",
  "tap-reflex",
] as const;

/** Always-on Featured shelf (house picks + a few top Steam AI finds; paid placements append after). */
export const FEATURED_IDS = [
  "gaslamp",
  "victorian-escape",
  "orb-bit",
  "vibe-elbab",
  "vibe-void-balls",
  "vibe-catvivors",
  "vibe-better-luck-next-run",
] as const;

/** First-party demos hosted on Play AI Games. */
export const GAMES: GameEntry[] = [
  {
    id: "gaslamp",
    title: "Gaslamp and the Orbs",
    creator: "@bradshafi",
    owner: "brad",
    plays: "12.4k",
    tag: "Adventure",
    category: "Adventure",
    playMode: "MMO",
    cover: "/covers/gaslamp-orbs-v3.jpg",
    blurb: "Fantasy MMO — black knight, red blade, familiar orbs. Live at gaslampandtheorbs.co.uk.",
    verified: true,
    host: "link",
    embedUrl: "https://gaslampandtheorbs.co.uk/",
    storeUrl: "https://gaslampandtheorbs.co.uk/",
    passViewParams: true,
    platform: "browser",
    kind: "gaslamp",
  },
  {
    id: "victorian-escape",
    title: "Victorian Gaslamp Escape",
    creator: "@bradshafi",
    owner: "brad",
    plays: "0",
    tag: "Puzzle",
    category: "Puzzle",
    playMode: "Solo",
    cover: "/covers/victorian-gaslamp-escape.jpg",
    blurb:
      "Pitch-black Victorian chambers lit only by your brass lantern. Decode ciphers, light sconces, and unlock the iron-bound exit — isometric escape rooms by Brad.",
    verified: true,
    host: "link",
    embedUrl: "https://victorian-gaslamp-escape.pages.dev/",
    storeUrl: "https://victorian-gaslamp-escape.pages.dev/",
    platform: "browser",
    kind: "embed",
    newRelease: true,
  },
  {
    id: "flappy",
    title: "Orb Hop",
    creator: "SkyTap",
    plays: "21.0k",
    tag: "Arcade",
    category: "Arcade",
    playMode: "Solo",
    cover: "/covers/flappy.svg",
    blurb: "Tap to hop the familiar orb through easy gates. Chill pace.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "flappy",
  },
  {
    id: "jump",
    title: "Leap Lane",
    creator: "HopWorks",
    plays: "11.3k",
    tag: "Arcade",
    category: "Arcade",
    playMode: "Solo",
    cover: "/covers/jump.svg",
    blurb: "Run and jump the gaps. One mistimed hop and you’re done.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "jump",
  },
  {
    id: "darts",
    title: "8bit Darts",
    creator: "Bullseye Bot",
    plays: "7.4k",
    tag: "Sports",
    category: "Sports",
    playMode: "Solo",
    cover: "/covers/darts.jpg",
    blurb: "8-bit dartboard — drag back to aim, release to throw. Skill over RNG.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "darts",
  },
  {
    id: "pool",
    title: "Felt Pool",
    creator: "CornerPocket",
    plays: "9.2k",
    tag: "Sports",
    category: "Sports",
    playMode: "Solo",
    cover: "/covers/pool.svg",
    blurb: "Drag from the cue ball, release to shoot. Pocket the colours.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "pool",
  },
  {
    id: "blackjack",
    title: "Felt Blackjack",
    creator: "TableOps AI",
    plays: "8.1k",
    tag: "Cards",
    category: "Cards",
    playMode: "Solo",
    cover: "/covers/blackjack.jpg",
    blurb: "21 with deal animation, double, split, insurance, and Perfect Pairs.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "blackjack",
  },
  {
    id: "orb-bit",
    title: "Orb Bit",
    creator: "@bradshafi",
    owner: "brad",
    plays: "1.2k",
    tag: "Adventure",
    category: "Adventure",
    playMode: "Solo",
    cover: "/covers/orb-bit.jpg",
    blurb: "8-bit fantasy stroll — walk the ground, Mario-jump platforms, grow your orb from spark to titan.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "orb-bit",
  },
  {
    id: "poker",
    title: "Hold'em Corner",
    creator: "Riverbot",
    plays: "6.7k",
    tag: "Cards",
    category: "Cards",
    playMode: "Duo",
    cover: "/covers/poker.jpg",
    blurb: "Heads-up Texas Hold'em versus a simple calling AI.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "poker",
  },
  {
    id: "tap-burst",
    title: "Burst Tap",
    creator: "DotFarm",
    plays: "15.2k",
    tag: "Arcade",
    category: "Arcade",
    playMode: "Solo",
    cover: "/covers/tap-burst.jpg",
    blurb: "Thirty seconds. Pop as many targets as you can.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "tap-burst",
  },
  {
    id: "tap-reflex",
    title: "Reflex Green",
    creator: "Latency Lab",
    plays: "9.9k",
    tag: "Arcade",
    category: "Arcade",
    playMode: "Solo",
    cover: "/covers/tap-reflex.jpg",
    blurb: "Wait for green, then tap — beat your best reaction time.",
    verified: true,
    host: "hosted",
    platform: "browser",
    kind: "tap-reflex",
  },
];

export function normalizeCategory(raw?: string | null): GameCategory {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return "Other";
  if (/adventure|explore/.test(s)) return "Adventure";
  if (/arcade|casual|runner|platform/.test(s)) return "Arcade";
  if (/action|shooter|combat/.test(s)) return "Action";
  if (/card|poker|blackjack|solitaire/.test(s)) return "Cards";
  if (/sport|ball|racing|race/.test(s)) return "Sports";
  if (/puzzle|match|brain/.test(s)) return "Puzzle";
  if (/rpg|role/.test(s)) return "RPG";
  if (/strateg|tactics|tower/.test(s)) return "Strategy";
  if (/simulat|tycoon|life|farm/.test(s)) return "Simulation";
  const hit = GAME_CATEGORIES.find((c) => c.toLowerCase() === s);
  return hit || "Other";
}

export function normalizePlayMode(raw?: string | null): PlayMode {
  const s = String(raw || "").trim().toLowerCase();
  if (!s) return "Solo";
  if (/^mmo|massively/.test(s)) return "MMO";
  if (/online|netplay|server/.test(s)) return "Online Multiplayer";
  if (/co-?op|cooperative/.test(s)) return "Co-op";
  if (/local multi|couch|hot.?seat|same.?screen/.test(s)) return "Local Multiplayer";
  if (/duo|1v1|heads.?up|two player|2.?player/.test(s)) return "Duo";
  if (/multi/.test(s)) return "Online Multiplayer";
  const hit = PLAY_MODES.find((c) => c.toLowerCase() === s);
  return hit || "Solo";
}
