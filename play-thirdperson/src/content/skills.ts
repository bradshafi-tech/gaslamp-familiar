/** Orbs 1 skill set — local XP until server sync. */

export type SkillId =
  | "attack"
  | "strength"
  | "defence"
  | "hitpoints"
  | "magic"
  | "archery"
  | "fishing"
  | "cooking"
  | "crafting"
  | "mining"
  | "woodcutting"
  | "thieving"
  | "potioncrafting"
  | "sharding"
  | "mobbing"
  | "farming";

export const SKILL_IDS: SkillId[] = [
  "attack",
  "strength",
  "defence",
  "hitpoints",
  "magic",
  "archery",
  "fishing",
  "cooking",
  "crafting",
  "mining",
  "woodcutting",
  "thieving",
  "potioncrafting",
  "sharding",
  "mobbing",
  "farming",
];

export const SKILL_LABELS: Record<SkillId, string> = {
  attack: "Attack",
  strength: "Strength",
  defence: "Defence",
  hitpoints: "Hitpoints",
  magic: "Magic",
  archery: "Archery",
  fishing: "Fishing",
  cooking: "Cooking",
  crafting: "Crafting",
  mining: "Mining",
  woodcutting: "Woodcutting",
  thieving: "Thieving",
  potioncrafting: "Potions",
  sharding: "Sharding",
  mobbing: "Mobbing",
  farming: "Farming",
};

export function skillIconUrl(id: SkillId): string {
  return `/icons/skill_${id}.png`;
}

type SkillState = { level: number; xp: number };

const STORAGE_KEY = "rock-tempest-skills-v2";

function xpForLevel(level: number) {
  let xp = 0;
  for (let i = 1; i < level; i++) xp += Math.floor(i + 300 * Math.pow(2, i / 7));
  return Math.floor(xp / 4);
}

function levelFromXp(xp: number) {
  let level = 1;
  while (level < 99 && xpForLevel(level + 1) <= xp) level++;
  return level;
}

function blank(): Record<SkillId, SkillState> {
  const o = {} as Record<SkillId, SkillState>;
  for (const id of SKILL_IDS) o[id] = { level: 1, xp: 0 };
  o.hitpoints = { level: 10, xp: xpForLevel(10) };
  return o;
}

/** Map legacy Orbs 2 skill names into Orbs 1 ids. */
function migrateSkillKey(key: string): SkillId | null {
  if ((SKILL_IDS as string[]).includes(key)) return key as SkillId;
  if (key === "ranged") return "archery";
  if (key === "smithing") return "crafting";
  if (key === "runecraft") return "sharding";
  if (key === "prayer") return null;
  return null;
}

export class SkillBag {
  skills: Record<SkillId, SkillState> = blank();

  constructor() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem("rock-tempest-skills-v1");
      if (raw) {
        const parsed = JSON.parse(raw) as Record<string, SkillState>;
        for (const [key, state] of Object.entries(parsed)) {
          const id = migrateSkillKey(key);
          if (id && state) this.skills[id] = state;
        }
      }
    } catch {
      /* ignore */
    }
  }

  /** Account character owns skills — stop writing the shared key. */
  accountScoped = false;

  get(id: SkillId) {
    return this.skills[id]!;
  }

  level(id: SkillId) {
    return this.skills[id]?.level ?? 1;
  }

  grant(id: SkillId, amount: number): { leveled: boolean; level: number } {
    const s = this.skills[id]!;
    const before = s.level;
    s.xp += Math.max(0, Math.floor(amount));
    s.level = levelFromXp(s.xp);
    this.persist();
    return { leveled: s.level > before, level: s.level };
  }

  loadFrom(partial: Partial<Record<SkillId, { level: number; xp: number }>>) {
    this.skills = blank();
    for (const id of SKILL_IDS) {
      const s = partial[id];
      if (s) this.skills[id] = { level: s.level || 1, xp: s.xp || 0 };
    }
  }

  exportSkills(): Record<SkillId, { level: number; xp: number }> {
    return { ...this.skills };
  }

  persist() {
    if (this.accountScoped) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.skills));
    } catch {
      /* ignore */
    }
  }
}
