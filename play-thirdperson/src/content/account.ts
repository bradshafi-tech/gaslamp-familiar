/**
 * Local account + character saves for Orbs 2 (browser localStorage).
 * Create / login → character style → world with starter kit.
 */

import type { Appearance } from "../appearance";
import { DEFAULT_APPEARANCE } from "../appearance";
import type { ItemId } from "../inventory";
import type { Equipment } from "../equipment";
import type { SkillId } from "./skills";
import type { OrbInstance } from "./orbs";

export type AccountRecord = {
  username: string;
  passHash: string;
  createdAt: number;
};

export type CharacterSave = {
  username: string;
  appearance: Appearance;
  inventory: { id: ItemId; qty: number }[];
  equipment: Equipment;
  skills: Partial<Record<SkillId, { level: number; xp: number }>>;
  orbs: OrbInstance[];
  bank: { id: ItemId; qty: number }[];
  updatedAt: number;
};

const ACCOUNTS_KEY = "rock-tempest-accounts-v1";
const SESSION_KEY = "rock-tempest-session-v1";

function charKey(username: string) {
  return `rock-tempest-char-${username.toLowerCase()}-v1`;
}

/** Fresh characters start with only these three tools/weapons. */
export const STARTER_KIT: ItemId[] = ["bronze_axe", "bronze_pickaxe", "bronze_sword"];

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function loadAccounts(): Record<string, AccountRecord> {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, AccountRecord>;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveAccounts(map: Record<string, AccountRecord>) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(map));
}

export function getSessionUsername(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { username?: string };
    return parsed.username?.trim() || null;
  } catch {
    return null;
  }
}

export function setSession(username: string) {
  localStorage.setItem(SESSION_KEY, JSON.stringify({ username }));
}

export function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

export async function createAccount(
  username: string,
  password: string
): Promise<{ ok: true } | { ok: false; msg: string }> {
  const name = username.trim().slice(0, 16);
  if (name.length < 3) return { ok: false, msg: "Name needs at least 3 characters" };
  if (!/^[a-zA-Z0-9_]+$/.test(name)) return { ok: false, msg: "Letters, numbers, underscore only" };
  if (password.length < 4) return { ok: false, msg: "Password needs at least 4 characters" };
  const map = loadAccounts();
  const key = name.toLowerCase();
  if (map[key]) return { ok: false, msg: "That name is taken" };
  map[key] = {
    username: name,
    passHash: await sha256(`${key}:${password}`),
    createdAt: Date.now(),
  };
  saveAccounts(map);
  setSession(name);
  return { ok: true };
}

export async function loginAccount(
  username: string,
  password: string
): Promise<{ ok: true } | { ok: false; msg: string }> {
  const name = username.trim();
  const map = loadAccounts();
  const key = name.toLowerCase();
  const rec = map[key];
  if (!rec) return { ok: false, msg: "No account with that name" };
  const hash = await sha256(`${key}:${password}`);
  if (hash !== rec.passHash) return { ok: false, msg: "Wrong password" };
  setSession(rec.username);
  return { ok: true };
}

export function loadCharacter(username: string): CharacterSave | null {
  try {
    const raw = localStorage.getItem(charKey(username));
    if (!raw) return null;
    return JSON.parse(raw) as CharacterSave;
  } catch {
    return null;
  }
}

export function saveCharacter(save: CharacterSave) {
  const next: CharacterSave = { ...save, updatedAt: Date.now() };
  localStorage.setItem(charKey(save.username), JSON.stringify(next));
}

export function blankCharacter(username: string, appearance?: Appearance): CharacterSave {
  return {
    username,
    appearance: appearance
      ? { ...appearance, name: appearance.name || username }
      : { ...DEFAULT_APPEARANCE, name: username },
    inventory: STARTER_KIT.map((id) => ({ id, qty: 1 })),
    equipment: {},
    skills: {},
    orbs: [],
    bank: [],
    updatedAt: Date.now(),
  };
}

export function hasCharacter(username: string): boolean {
  return !!loadCharacter(username);
}
