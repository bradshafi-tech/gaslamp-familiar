/**
 * Shared Orbs 1 map → Orbs 2 hub.
 * Pulls live `/api/world-layout` (same published Player World as Orbs 1),
 * flattens byArea.start, caches locally, falls back to shipped gaslamp-hub.json.
 */

export type HubNode = {
  id: string;
  kind: string;
  x: number;
  z: number;
  rotY?: number;
  label?: string;
  meta?: Record<string, unknown>;
};

export type HubData = {
  version?: number;
  title: string;
  source?: string;
  exportedAt?: string;
  updatedAt?: number;
  spawn: { x: number; y: number; z: number };
  bounds: { minX: number; maxX: number; minZ: number; maxZ: number };
  roads: { from: [number, number]; to: [number, number] }[];
  collisionDiscs?: { x: number; z: number; r: number }[];
  removedIds?: string[];
  nodes: HubNode[];
  /** Full Orbs 1 layout kept so pocket areas can reuse byArea slices later. */
  fullLayout?: unknown;
};

type MapAreaSlice = {
  nodes?: HubNode[];
  removedIds?: string[];
  collisionDiscs?: { x: number; z: number; r: number }[];
};

type MapLayout = {
  version?: number;
  updatedAt?: number;
  byArea?: Record<string, MapAreaSlice>;
  nodes?: HubNode[];
  removedIds?: string[];
  collisionDiscs?: { x: number; z: number; r: number }[];
  area?: string;
};

const STORAGE_KEY = "gaslamp2_hub_layout_v1";
const REMOTE_URLS = [
  "/api/world-layout",
  "https://gaslampandtheorbs.co.uk/api/world-layout",
  "https://victorian-adventure.flawless-resistance.workers.dev/api/world-layout",
];

let cachedFullLayout: MapLayout | null = null;

export function getCachedFullLayout(): MapLayout | null {
  return cachedFullLayout;
}

/** Nodes for an Orbs 1 area id (forest, mining_pit, …) from the last synced layout. */
export function getAreaSliceNodes(areaId: string): HubNode[] {
  const slice = cachedFullLayout?.byArea?.[areaId];
  return Array.isArray(slice?.nodes) ? slice!.nodes! : [];
}

function synthRoads(nodes: HubNode[], spawn: { x: number; z: number }) {
  const dests: [number, number][] = [];
  for (const n of nodes) {
    if (["shop", "bank", "forge", "bench", "stove", "splicer", "altar"].includes(n.kind)) {
      dests.push([n.x, n.z]);
    }
    if (n.kind === "zone") dests.push([n.x, n.z]);
  }
  const out: { from: [number, number]; to: [number, number] }[] = [];
  const seen = new Set<string>();
  for (const [x, z] of dests) {
    const key = `${Math.round(x * 2)}_${Math.round(z * 2)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ from: [spawn.x, spawn.z], to: [x, z] });
  }
  return out;
}

function boundsFromNodes(nodes: HubNode[], pad = 8) {
  let minX = Infinity,
    maxX = -Infinity,
    minZ = Infinity,
    maxZ = -Infinity;
  for (const n of nodes) {
    if (!Number.isFinite(n.x) || !Number.isFinite(n.z)) continue;
    minX = Math.min(minX, n.x);
    maxX = Math.max(maxX, n.x);
    minZ = Math.min(minZ, n.z);
    maxZ = Math.max(maxZ, n.z);
  }
  if (!Number.isFinite(minX)) {
    return { minX: -40, maxX: 40, minZ: -40, maxZ: 40 };
  }
  return { minX: minX - pad, maxX: maxX + pad, minZ: minZ - pad, maxZ: maxZ + pad };
}

/** Flatten Orbs 1 MapLayout → Orbs 2 HubData (start area). */
export function flattenLayoutToHub(layout: MapLayout, meta?: { source?: string; updatedAt?: number }): HubData {
  const start =
    layout.byArea?.start ??
    (layout.area === "start" || !layout.byArea
      ? {
          nodes: layout.nodes ?? [],
          removedIds: layout.removedIds ?? [],
          collisionDiscs: layout.collisionDiscs ?? [],
        }
      : null);
  const nodes = Array.isArray(start?.nodes) ? start!.nodes! : [];
  const spawn = { x: 0, y: 0, z: 4 };
  const updatedAt = meta?.updatedAt ?? layout.updatedAt ?? Date.now();
  cachedFullLayout = layout;
  return {
    version: 2,
    title: "Gaslamp Hub (live Orbs 1)",
    source: meta?.source ?? "api/world-layout#byArea.start",
    exportedAt: new Date(updatedAt).toISOString(),
    updatedAt,
    spawn,
    bounds: boundsFromNodes(nodes),
    roads: synthRoads(nodes, spawn),
    collisionDiscs: start?.collisionDiscs ?? [],
    removedIds: start?.removedIds ?? [],
    nodes,
    fullLayout: layout,
  };
}

function isHubData(v: unknown): v is HubData {
  return !!v && typeof v === "object" && Array.isArray((v as HubData).nodes) && !!(v as HubData).bounds;
}

function readCache(): HubData | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as HubData;
    if (!isHubData(parsed) || !parsed.nodes.length) return null;
    if (parsed.fullLayout && typeof parsed.fullLayout === "object") {
      cachedFullLayout = parsed.fullLayout as MapLayout;
    }
    return parsed;
  } catch {
    return null;
  }
}

function writeCache(hub: HubData) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(hub));
  } catch {
    /* quota */
  }
}

async function fetchLiveLayout(): Promise<HubData | null> {
  let best: HubData | null = null;
  for (const url of REMOTE_URLS) {
    try {
      const res = await fetch(url, { credentials: "omit" });
      if (!res.ok) continue;
      const data = (await res.json()) as { layout?: MapLayout; updatedAt?: number };
      if (!data?.layout || typeof data.layout !== "object") continue;
      const hub = flattenLayoutToHub(data.layout, {
        source: url,
        updatedAt: Number(data.updatedAt) || data.layout.updatedAt || Date.now(),
      });
      if (!hub.nodes.length) continue;
      if (!best || (hub.updatedAt ?? 0) >= (best.updatedAt ?? 0)) best = hub;
    } catch {
      /* try next */
    }
  }
  return best;
}

async function fetchShippedHub(): Promise<HubData | null> {
  try {
    const res = await fetch("/data/gaslamp-hub.json", { credentials: "omit" });
    if (!res.ok) return null;
    const hub = (await res.json()) as HubData;
    return isHubData(hub) && hub.nodes.length ? hub : null;
  } catch {
    return null;
  }
}

/**
 * Prefer live Orbs 1 published layout, then cache, then shipped JSON.
 */
export async function loadSharedHub(): Promise<HubData> {
  const cached = readCache();
  const live = await fetchLiveLayout();
  if (live && live.nodes.length) {
    // Prefer live if newer or cache empty
    if (!cached || (live.updatedAt ?? 0) >= (cached.updatedAt ?? 0) || live.nodes.length >= cached.nodes.length * 0.8) {
      writeCache(live);
      return live;
    }
  }
  if (cached?.nodes.length) return cached;
  const shipped = await fetchShippedHub();
  if (shipped) {
    writeCache(shipped);
    return shipped;
  }
  throw new Error("No hub map available (live layout + local fallback failed)");
}
