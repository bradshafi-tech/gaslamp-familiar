import {
  DEFAULT_DUEL_RULES,
  DUEL_STAKE_GOLD_ID,
  DUEL_STAKE_SILVER_ID,
  DUEL_STAKE_SLOTS,
  DUEL_TOGGLE_LABELS,
  PVP_AREA_ID,
  PVP_CHALLENGE_RANGE,
  formatDuelRules,
  normalizeDisabledSlots,
  normalizeDuelRules,
  type DuelRules,
  type DuelStakeSlot,
} from "../content/pvp";
import { ITEMS, itemIconMarkup } from "../content/items";
import { WEAR_SLOT_LABELS, type WearSlot } from "@shared/index";
import type { PvpNetMsg, WorldPresence } from "../net/presence";
import type { World3D } from "./world3d";
import type { GameState } from "./state";
import {
  isDuelCombatProfile,
  plausiblePvpMaxHit,
  type DuelCombatProfile,
} from "./pvp-combat";
import { mintDuelArenaId, isDuelArenaArea } from "../content/world";

export type DuelHitStyle = "melee" | "magic" | "ranged" | "special";

export type DuelHitFx = {
  color: number;
  element: string | null;
  form?: string | null;
  kind?: "special" | "orbit";
  rainbow?: boolean;
};

export type DuelPhase = "idle" | "pending" | "rules" | "active";

/** Pending stake pot after a duel — winner claims via UI. */
export type DuelStakeResult = {
  won: boolean;
  opponentName: string;
  /** Items + coins in the pot (winner) or what you put up (loser). */
  stake: DuelStakeSlot[];
  /** Item stacks still waiting to be claimed (winner only; coins already applied). */
  pendingItems: DuelStakeSlot[];
};

export type ActiveDuel = {
  challengeId: string;
  opponentId: string;
  opponentName: string;
  /** True if local player sent the original challenge. */
  isHost: boolean;
  rules: DuelRules;
  myReady: boolean;
  theirReady: boolean;
  myHp: number;
  theirHp: number;
  /** Local max HP (from hitpoints skill). */
  myMaxHp: number;
  /** Opponent max HP (synced via ready/start). */
  theirMaxHp: number;
  /** @deprecated use myMaxHp — kept for banner compat */
  maxHp: number;
  /** Opponent combat stats for accuracy / defence rolls. */
  theirProfile: DuelCombatProfile | null;
  myProfile: DuelCombatProfile | null;
  myStake: DuelStakeSlot[];
  theirStake: DuelStakeSlot[];
  /** Wear slots local player has disabled for this duel (click red). */
  myDisabledSlots: WearSlot[];
  /** Opponent's disabled wear slots. */
  theirDisabledSlots: WearSlot[];
  /** Private wild-duel courtyard id (minted for the fight). */
  arenaArea: string | null;
  /** Courtyard return after arena teardown. */
  returnPos: { x: number; z: number } | null;
  /** Stakes already pulled from inventory/gold for this fight. */
  stakeEscrowed: boolean;
  phase: DuelPhase;
};

type Hooks = {
  log: (msg: string) => void;
  /** Push a chat-feed row that may include an Accept button. */
  pushChallengeInvite: (fromName: string, challengeId: string, fromId: string) => void;
  openRulesUi: (duel: ActiveDuel) => void;
  refreshRulesUi: (duel: ActiveDuel) => void;
  closeRulesUi: () => void;
  onDuelStart: (duel: ActiveDuel) => void;
  onDuelEnd: (winnerId: string, duel: ActiveDuel) => void;
  /** Post-fight stake summary (win claim UI / lose summary). */
  onStakeResult: (result: DuelStakeResult) => void;
  /** Opponent landed a hit on us — show local FX / update banner. */
  onHitReceived: (info: {
    damage: number;
    hpLeft: number;
    style: DuelHitStyle;
    fromId: string;
    special?: DuelHitFx;
  }) => void;
  getPresence: () => WorldPresence | null;
  getWorld: () => World3D | null;
  getSelfId: () => string;
  getSelfName: () => string;
  getMaxHp: () => number;
  /** Live combat profile for ready/start sync. */
  getCombatProfile: () => DuelCombatProfile;
  getState: () => GameState | null;
  /** Enter private arena / return to courtyard. */
  enterDuelArena: (area: string, spawn: { x: number; z: number }) => void;
  leaveDuelArena: (area: string | null, returnPos: { x: number; z: number } | null) => void;
};

/** Challenges in the Orb Courtyard, or inside a shared Duelling Sphere (homes / world). */
export function canChallengeHere(world: World3D, opponentId: string): { ok: true } | { ok: false; reason: string } {
  const me = world.getPlayerPos();
  const them = world.getRemotePlayerPos(opponentId);
  if (!them || them.area !== world.getAreaId()) {
    return { ok: false, reason: "They need to be in the same area." };
  }
  if (world.playersShareDuelZone(opponentId)) {
    if (Math.hypot(me.x - them.x, me.z - them.z) > PVP_CHALLENGE_RANGE * 1.5) {
      return { ok: false, reason: "Move closer inside the Duelling Sphere." };
    }
    return { ok: true };
  }
  if (world.getAreaId() !== PVP_AREA_ID) {
    return { ok: false, reason: "PVP challenges need the Orb Courtyard or a Duelling Sphere." };
  }
  if (them.area !== PVP_AREA_ID) {
    return { ok: false, reason: "They need to be in the Orb Courtyard too." };
  }
  if (Math.hypot(me.x - them.x, me.z - them.z) > PVP_CHALLENGE_RANGE) {
    return { ok: false, reason: "Move closer to challenge them." };
  }
  return { ok: true };
}

/** Client-side PVP challenge / rules / duel coordinator. */
export class PvpDuelController {
  duel: ActiveDuel | null = null;
  private hooks: Hooks;
  /** Pending invites we sent (challengeId → opponent). */
  private outbound = new Map<string, { opponentId: string; opponentName: string }>();

  constructor(hooks: Hooks) {
    this.hooks = hooks;
  }

  sendChallenge(opponentId: string, opponentName: string) {
    const presence = this.hooks.getPresence();
    const world = this.hooks.getWorld();
    if (!presence || !world) {
      this.hooks.log("Not connected to the live world.");
      return;
    }
    if (this.duel && this.duel.phase !== "idle") {
      this.hooks.log("Finish or cancel your current duel first.");
      return;
    }
    const gate = canChallengeHere(world, opponentId);
    if (!gate.ok) {
      this.hooks.log(gate.reason);
      return;
    }
    const challengeId = `duel_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    this.outbound.set(challengeId, { opponentId, opponentName });
    presence.sendPvp({ type: "challenge", toId: opponentId, challengeId });
    this.hooks.log(`Challenge sent to ${opponentName}. Waiting for them to accept in chat…`);
  }

  acceptChallenge(challengeId: string, fromId: string, fromName: string) {
    const presence = this.hooks.getPresence();
    const world = this.hooks.getWorld();
    if (!presence || !world) return;
    const gate = canChallengeHere(world, fromId);
    if (!gate.ok) {
      this.hooks.log(gate.reason);
      return;
    }
    presence.sendPvp({ type: "challenge_accept", toId: fromId, challengeId, fromId: this.hooks.getSelfId() });
    this.openRules(challengeId, fromId, fromName, false);
  }

  private openRules(challengeId: string, opponentId: string, opponentName: string, isHost: boolean) {
    const myMaxHp = Math.max(10, this.hooks.getMaxHp());
    const myProfile = this.hooks.getCombatProfile();
    this.duel = {
      challengeId,
      opponentId,
      opponentName,
      isHost,
      rules: { ...DEFAULT_DUEL_RULES },
      myDisabledSlots: [],
      theirDisabledSlots: [],
      myReady: false,
      theirReady: false,
      myHp: myMaxHp,
      theirHp: myMaxHp, // placeholder until their profile arrives
      myMaxHp,
      theirMaxHp: myMaxHp,
      maxHp: myMaxHp,
      theirProfile: null,
      myProfile,
      myStake: [],
      theirStake: [],
      arenaArea: null,
      returnPos: null,
      stakeEscrowed: false,
      phase: "rules",
    };
    this.hooks.openRulesUi(this.duel);
    this.broadcastRules();
  }

  setMyStake(stake: DuelStakeSlot[]) {
    if (!this.duel || this.duel.phase !== "rules") return;
    this.duel.myStake = normalizeStake(stake);
    this.duel.myReady = false;
    this.duel.theirReady = false;
    this.broadcastStake();
    this.hooks.refreshRulesUi(this.duel);
  }

  private broadcastStake() {
    const presence = this.hooks.getPresence();
    const d = this.duel;
    if (!presence || !d) return;
    presence.sendPvp({
      type: "duel_stake",
      toId: d.opponentId,
      challengeId: d.challengeId,
      stake: d.myStake,
    });
  }

  setRule<K extends keyof DuelRules>(key: K, value: DuelRules[K]) {
    if (!this.duel || this.duel.phase !== "rules") return;
    this.duel.rules = { ...this.duel.rules, [key]: value };
    this.duel.myReady = false;
    this.duel.theirReady = false;
    this.broadcastRules();
    this.hooks.refreshRulesUi(this.duel);
  }

  /** Toggle a worn slot off (red) / on for this duel — local player's gear only. */
  toggleDisabledSlot(slot: WearSlot) {
    if (!this.duel || this.duel.phase !== "rules") return;
    const set = new Set(this.duel.myDisabledSlots);
    if (set.has(slot)) set.delete(slot);
    else set.add(slot);
    this.duel.myDisabledSlots = [...set];
    this.duel.myReady = false;
    this.duel.theirReady = false;
    this.broadcastRules();
    this.hooks.refreshRulesUi(this.duel);
  }

  setReady(ready: boolean) {
    if (!this.duel || this.duel.phase !== "rules") return;
    const world = this.hooks.getWorld();
    if (world) {
      const gate = canChallengeHere(world, this.duel.opponentId);
      if (!gate.ok) {
        this.hooks.log(gate.reason.includes("Courtyard") ? gate.reason : "Stay near your opponent in the courtyard to ready up.");
        return;
      }
    }
    this.duel.myReady = ready;
    this.duel.myProfile = this.hooks.getCombatProfile();
    this.duel.myMaxHp = Math.max(10, this.duel.myProfile.hitpoints);
    this.duel.myHp = this.duel.myMaxHp;
    this.duel.maxHp = this.duel.myMaxHp;
    this.broadcastRules();
    this.hooks.refreshRulesUi(this.duel);
    this.tryStart();
  }

  private broadcastRules() {
    const presence = this.hooks.getPresence();
    const d = this.duel;
    if (!presence || !d) return;
    presence.sendPvp({
      type: "duel_rules",
      toId: d.opponentId,
      challengeId: d.challengeId,
      rules: d.rules,
      readyA: d.isHost ? d.myReady : d.theirReady,
      readyB: d.isHost ? d.theirReady : d.myReady,
      disabledSlots: d.myDisabledSlots,
    });
    presence.sendPvp({
      type: "duel_ready",
      toId: d.opponentId,
      challengeId: d.challengeId,
      ready: d.myReady,
      profile: d.myProfile ?? this.hooks.getCombatProfile(),
      maxHp: d.myMaxHp,
    });
  }

  private tryStart() {
    const d = this.duel;
    const presence = this.hooks.getPresence();
    if (!d || !presence || d.phase !== "rules") return;
    if (!d.myReady || !d.theirReady) return;
    if (!d.theirProfile) {
      this.hooks.log("Waiting for opponent combat stats…");
      return;
    }
    if (d.isHost) {
      const arenaArea = d.rules.mode === "wild" ? mintDuelArenaId() : null;
      presence.sendPvp({
        type: "duel_start",
        toId: d.opponentId,
        challengeId: d.challengeId,
        rules: d.rules,
        hostProfile: d.myProfile ?? this.hooks.getCombatProfile(),
        hostMaxHp: d.myMaxHp,
        guestProfile: d.theirProfile,
        guestMaxHp: d.theirMaxHp,
        arenaArea: arenaArea ?? undefined,
      });
      this.beginFight(d.rules, arenaArea);
    }
  }

  private beginFight(rules: DuelRules, arenaArea: string | null = null) {
    if (!this.duel) return;
    this.duel.rules = normalizeDuelRules(rules);
    this.duel.phase = "active";
    this.duel.myProfile = this.hooks.getCombatProfile();
    this.duel.myMaxHp = Math.max(10, this.duel.myProfile.hitpoints);
    this.duel.myHp = this.duel.myMaxHp;
    this.duel.maxHp = this.duel.myMaxHp;
    if (this.duel.theirProfile) {
      this.duel.theirMaxHp = Math.max(10, this.duel.theirProfile.hitpoints);
    }
    this.duel.theirHp = this.duel.theirMaxHp;

    if (!this.escrowMyStake()) {
      this.abort("Couldn't lock your stake — duel cancelled.");
      return;
    }

    const world = this.hooks.getWorld();
    if (arenaArea && world) {
      const pos = world.getPlayerPos();
      this.duel.arenaArea = arenaArea;
      this.duel.returnPos = { x: pos.x, z: pos.z };
      // Host south, guest north so they face each other
      const spawn = this.duel.isHost ? { x: 0, z: -3.2 } : { x: 0, z: 3.2 };
      this.hooks.enterDuelArena(arenaArea, spawn);
    }

    this.hooks.closeRulesUi();
    this.hooks.onDuelStart(this.duel);
    const stakeNote = formatStakeLine(this.duel.myStake, this.duel.theirStake);
    this.hooks.log(
      `Duel vs ${this.duel.opponentName} — You ${this.duel.myMaxHp} hp · Them ${this.duel.theirMaxHp} hp · ${formatDuelRules(this.duel.rules)}${stakeNote ? ` · ${stakeNote}` : ""}${
        arenaArea ? " · Private arena" : ""
      }`
    );
  }

  /** Touch the Forfeit Rock — opponent wins, stakes go to them. */
  forfeit() {
    const d = this.duel;
    const presence = this.hooks.getPresence();
    if (!d || d.phase !== "active" || !presence) {
      this.hooks.log("You're not in an active duel.");
      return;
    }
    presence.sendPvp({
      type: "duel_end",
      toId: d.opponentId,
      challengeId: d.challengeId,
      winnerId: d.opponentId,
    });
    this.hooks.log("You forfeit the duel.");
    this.finish(d.opponentId);
  }

  private escrowMyStake(): boolean {
    const d = this.duel;
    const state = this.hooks.getState();
    if (!d || !state) return false;
    if (d.stakeEscrowed) return true;
    if (!canAffordStake(state, d.myStake)) {
      this.hooks.log("You can't afford your stake.");
      return false;
    }
    if (!takeStake(state, d.myStake)) {
      this.hooks.log("Failed to lock stake items.");
      return false;
    }
    d.stakeEscrowed = true;
    return true;
  }

  private settleStakes(winnerId: string): DuelStakeResult | null {
    const d = this.duel;
    const state = this.hooks.getState();
    if (!d) return null;
    const selfId = this.hooks.getSelfId();
    const won = winnerId === selfId;
    const pot = mergeStakeSlots([...d.myStake, ...d.theirStake]);
    const lost = mergeStakeSlots([...d.myStake]);

    if (d.stakeEscrowed) {
      if (won) {
        // Coins / silver land in the pouch immediately; items wait for the claim UI
        const { coins, silver, items } = splitStake(pot);
        if (state && (coins > 0 || silver > 0)) {
          if (coins > 0) state.save.gold = (state.save.gold ?? 0) + coins;
          if (silver > 0) state.addSilver(silver);
          state.mark();
        }
        d.stakeEscrowed = false;
        return {
          won: true,
          opponentName: d.opponentName,
          stake: pot,
          pendingItems: items,
        };
      }
      // Loser already paid escrow — nothing to return
      d.stakeEscrowed = false;
      return {
        won: false,
        opponentName: d.opponentName,
        stake: lost,
        pendingItems: [],
      };
    }

    // No escrow (e.g. empty stakes) — still show the result UI
    return {
      won,
      opponentName: d.opponentName,
      stake: won ? pot : lost,
      pendingItems: [],
    };
  }

  private returnEscrowIfNeeded() {
    const d = this.duel;
    const state = this.hooks.getState();
    if (!d?.stakeEscrowed || !state) return;
    giveStake(state, d.myStake);
    d.stakeEscrowed = false;
  }

  abort(reason = "Duel cancelled.") {
    const d = this.duel;
    const presence = this.hooks.getPresence();
    if (d && presence) {
      presence.sendPvp({ type: "duel_abort", toId: d.opponentId, challengeId: d.challengeId, reason });
    }
    this.returnEscrowIfNeeded();
    if (d?.arenaArea) {
      this.hooks.leaveDuelArena(d.arenaArea, d.returnPos);
    }
    this.duel = null;
    this.hooks.closeRulesUi();
    this.hooks.log(reason);
  }

  /** Local player landed a hit — apply to opponent HP and notify (with FX for their client). */
  dealHit(damage: number, opts?: { style?: DuelHitStyle; special?: DuelHitFx }) {
    const d = this.duel;
    const presence = this.hooks.getPresence();
    if (!d || d.phase !== "active" || !presence) return;
    const style = opts?.style ?? "melee";
    const cap = plausiblePvpMaxHit(d.myProfile, style);
    const dmg = Math.max(0, Math.min(cap, Math.floor(damage)));
    if (dmg <= 0) return;
    d.theirHp = Math.max(0, d.theirHp - dmg);
    presence.sendPvp({
      type: "duel_hit",
      toId: d.opponentId,
      challengeId: d.challengeId,
      damage: dmg,
      hpLeft: d.theirHp,
      style,
      ...(opts?.special ? { special: opts.special } : {}),
    });
    if (d.theirHp <= 0) {
      presence.sendPvp({
        type: "duel_end",
        toId: d.opponentId,
        challengeId: d.challengeId,
        winnerId: this.hooks.getSelfId(),
      });
      this.finish(this.hooks.getSelfId());
    }
  }

  private finish(winnerId: string) {
    const d = this.duel;
    if (!d) return;
    const result = this.settleStakes(winnerId);
    const arena = d.arenaArea;
    const ret = d.returnPos;
    this.hooks.onDuelEnd(winnerId, d);
    this.duel = null;
    if (arena) this.hooks.leaveDuelArena(arena, ret);
    if (result) this.hooks.onStakeResult(result);
  }

  handleNet(msg: PvpNetMsg) {
    if (msg.type === "challenge") {
      this.hooks.pushChallengeInvite(msg.fromName, msg.challengeId, msg.fromId);
      this.hooks.log(`${msg.fromName} challenged you to a duel — Accept in chat.`);
      return;
    }
    if (msg.type === "challenge_accept") {
      const pending = this.outbound.get(msg.challengeId);
      if (!pending) return;
      this.outbound.delete(msg.challengeId);
      const world = this.hooks.getWorld();
      const gate = world ? canChallengeHere(world, msg.fromId) : { ok: false as const, reason: "Not in world." };
      if (!gate.ok) {
        this.hooks.log(gate.reason === "PVP challenges are only in the Orb Courtyard."
          ? "They accepted but you left the courtyard — challenge again there."
          : "They accepted but you're too far — move closer in the courtyard and challenge again.");
        return;
      }
      this.openRules(msg.challengeId, msg.fromId, pending.opponentName || msg.fromName, true);
      return;
    }
    if (msg.type === "challenge_decline") {
      this.outbound.delete(msg.challengeId);
      this.hooks.log("Challenge declined.");
      return;
    }
    if (msg.type === "duel_rules") {
      if (!this.duel || this.duel.challengeId !== msg.challengeId) return;
      this.duel.rules = normalizeDuelRules(msg.rules);
      if ("disabledSlots" in msg) {
        this.duel.theirDisabledSlots = normalizeDisabledSlots(msg.disabledSlots);
        this.duel.myReady = false;
      }
      this.hooks.refreshRulesUi(this.duel);
      return;
    }
    if (msg.type === "duel_ready") {
      if (!this.duel || this.duel.challengeId !== msg.challengeId) return;
      this.duel.theirReady = msg.ready;
      if (isDuelCombatProfile(msg.profile)) {
        this.duel.theirProfile = msg.profile;
        this.duel.theirMaxHp = Math.max(10, msg.maxHp ?? msg.profile.hitpoints);
        this.duel.theirHp = this.duel.theirMaxHp;
      } else if (typeof msg.maxHp === "number" && msg.maxHp > 0) {
        this.duel.theirMaxHp = Math.max(10, msg.maxHp);
        this.duel.theirHp = this.duel.theirMaxHp;
      }
      this.hooks.refreshRulesUi(this.duel);
      this.tryStart();
      return;
    }
    if (msg.type === "duel_stake") {
      if (!this.duel || this.duel.challengeId !== msg.challengeId || this.duel.phase !== "rules") return;
      this.duel.theirStake = normalizeStake(msg.stake);
      this.duel.myReady = false;
      this.hooks.refreshRulesUi(this.duel);
      return;
    }
    if (msg.type === "duel_start") {
      if (this.duel && this.duel.challengeId === msg.challengeId) {
        if (isDuelCombatProfile(msg.hostProfile) && isDuelCombatProfile(msg.guestProfile)) {
          if (this.duel.isHost) {
            this.duel.theirProfile = msg.guestProfile;
            this.duel.theirMaxHp = Math.max(10, msg.guestMaxHp ?? msg.guestProfile.hitpoints);
          } else {
            this.duel.theirProfile = msg.hostProfile;
            this.duel.theirMaxHp = Math.max(10, msg.hostMaxHp ?? msg.hostProfile.hitpoints);
          }
        }
        const arena =
          typeof msg.arenaArea === "string" && isDuelArenaArea(msg.arenaArea) ? msg.arenaArea : null;
        this.beginFight(normalizeDuelRules(msg.rules), arena);
      }
      return;
    }
    if (msg.type === "duel_hit") {
      if (!this.duel || this.duel.challengeId !== msg.challengeId || this.duel.phase !== "active") return;
      const style = (msg.style === "magic" || msg.style === "ranged" || msg.style === "special" || msg.style === "melee"
        ? msg.style
        : "melee") as DuelHitStyle;
      const cap = plausiblePvpMaxHit(this.duel.theirProfile, style);
      const dmg = Math.max(0, Math.min(cap, Math.floor(msg.damage)));
      // Apply locally from damage (don't trust hpLeft alone — keeps pools consistent)
      this.duel.myHp = Math.max(0, this.duel.myHp - dmg);
      const special = msg.special
        ? {
            color: Number(msg.special.color) || 0xf6e27a,
            element: (msg.special.element as string | null) ?? null,
            form: (msg.special.form as string | null | undefined) ?? null,
            kind: msg.special.kind === "orbit" ? ("orbit" as const) : ("special" as const),
          }
        : undefined;
      this.hooks.onHitReceived({
        damage: dmg,
        hpLeft: this.duel.myHp,
        style,
        fromId: msg.fromId,
        special,
      });
      if (dmg > 0) {
        this.hooks.log(`${this.duel.opponentName} hits you for ${dmg}! (${this.duel.myHp} hp)`);
      }
      return;
    }
    if (msg.type === "duel_end") {
      if (!this.duel || this.duel.challengeId !== msg.challengeId) return;
      this.finish(msg.winnerId);
      return;
    }
    if (msg.type === "duel_abort") {
      if (this.duel?.challengeId === msg.challengeId) {
        this.duel = null;
        this.hooks.closeRulesUi();
        this.hooks.log(msg.reason || "Duel cancelled.");
      }
    }
  }
}

function duelGearSlotCell(
  slot: WearSlot,
  itemId: string | undefined,
  disabled: boolean,
  interactive: boolean
): string {
  const def = itemId ? ITEMS[itemId] : undefined;
  const tip = disabled
    ? `${WEAR_SLOT_LABELS[slot]} — off for this duel`
    : def
      ? `${WEAR_SLOT_LABELS[slot]}: ${def.name}`
      : `${WEAR_SLOT_LABELS[slot]} (empty)`;
  const cls = `pvp-gear-slot worn-slot${def ? "" : " empty"}${disabled ? " off" : ""}`;
  if (!interactive) {
    return `<div class="${cls}" title="${escape(tip)}">
      <span class="worn-label">${WEAR_SLOT_LABELS[slot]}</span>
      ${def ? itemIconMarkup(def.id) : `<span class="worn-empty-mark">·</span>`}
    </div>`;
  }
  return `<button type="button" class="${cls}" data-pvp-gear-slot="${slot}" title="${escape(tip)} — click to ${disabled ? "enable" : "disable"}">
    <span class="worn-label">${WEAR_SLOT_LABELS[slot]}</span>
    ${def ? itemIconMarkup(def.id) : `<span class="worn-empty-mark">·</span>`}
  </button>`;
}

function duelGearDollHtml(
  equipment: Record<string, string | undefined>,
  disabled: WearSlot[],
  interactive: boolean
): string {
  const off = new Set(disabled);
  const cell = (slot: WearSlot) =>
    duelGearSlotCell(slot, equipment[slot], off.has(slot), interactive);
  return `<div class="worn-doll pvp-gear-doll" aria-label="Duel gear">
    <div class="worn-doll-row worn-r-head">${cell("hat")}</div>
    <div class="worn-doll-row worn-r-neck">${cell("cape")}${cell("amulet")}${cell("ammo")}</div>
    <div class="worn-doll-row worn-r-body">${cell("weapon")}${cell("top")}${cell("shield")}</div>
    <div class="worn-doll-row worn-r-legs">${cell("bottoms")}</div>
  </div>`;
}

export function buildDuelRulesHtml(
  duel: ActiveDuel,
  invOptionsHtml = "",
  opts?: { storageFull?: boolean; myEquipment?: Record<string, string | undefined> }
): string {
  const storageFull = !!opts?.storageFull;
  const myEq = opts?.myEquipment ?? {};
  const modeWild = duel.rules.mode === "wild" ? "active" : "";
  const modeEnc = duel.rules.mode === "encounter" ? "active" : "";
  const toggles = DUEL_TOGGLE_LABELS.map(({ key, label, hint }) => {
    const on = duel.rules[key];
    return `<button type="button" class="pvp-toggle${on ? " on" : ""}" data-pvp-rule="${key}" title="${hint}">
      <span>${label}</span><em>${on ? "On" : "Off"}</em>
    </button>`;
  }).join("");
  const myGearOff = duel.myDisabledSlots.length
    ? `${duel.myDisabledSlots.length} slot${duel.myDisabledSlots.length === 1 ? "" : "s"} off`
    : "all gear on";
  const theirGearOff = duel.theirDisabledSlots.length
    ? `${duel.theirDisabledSlots.length} slot${duel.theirDisabledSlots.length === 1 ? "" : "s"} off`
    : "all gear on";
  const myGold = duel.myStake.find((s) => s.itemId === DUEL_STAKE_GOLD_ID)?.qty ?? 0;
  const mySilver = duel.myStake.find((s) => s.itemId === DUEL_STAKE_SILVER_ID)?.qty ?? 0;
  const myItems = duel.myStake.filter(
    (s) => s.itemId !== DUEL_STAKE_GOLD_ID && s.itemId !== DUEL_STAKE_SILVER_ID
  );
  const theirGold = duel.theirStake.find((s) => s.itemId === DUEL_STAKE_GOLD_ID)?.qty ?? 0;
  const theirSilver = duel.theirStake.find((s) => s.itemId === DUEL_STAKE_SILVER_ID)?.qty ?? 0;
  const theirItems = duel.theirStake.filter(
    (s) => s.itemId !== DUEL_STAKE_GOLD_ID && s.itemId !== DUEL_STAKE_SILVER_ID
  );
  const myItemRows = myItems
    .map(
      (s, i) =>
        `<li>${escape(ITEMS[s.itemId]?.name ?? s.itemId)} ×${s.qty} <button type="button" class="linkish" data-pvp-unstake="${i}">Remove</button></li>`
    )
    .join("");
  const theirItemRows = theirItems
    .map((s) => `<li>${escape(ITEMS[s.itemId]?.name ?? s.itemId)} ×${s.qty}</li>`)
    .join("");
  return `<div class="pvp-rules">
    <p class="muted">Duel vs <strong>${escape(duel.opponentName)}</strong>. <strong>Wild</strong> = private orb arena · <strong>Encounter</strong> = rooted courtyard fight.</p>
    <div class="pvp-mode-row">
      <button type="button" class="pvp-mode ${modeWild}" data-pvp-mode="wild" title="Private orb arena — fight until KO or forfeit rock">Wild (arena)</button>
      <button type="button" class="pvp-mode ${modeEnc}" data-pvp-mode="encounter" title="Rooted stance in the courtyard">Encounter</button>
    </div>
    <div class="pvp-toggle-grid">${toggles}</div>
    <h3 class="combat-subhead" style="margin-top:12px">Clothing / weapons</h3>
    <p class="muted" style="margin:0">Same layout as Worn. Click a slot to turn it <span style="color:#e07060">red</span> — that piece won't count in the duel (naked fists, sword-only, etc.).</p>
    <div class="pvp-gear-row">
      <div class="pvp-gear-col">
        <strong>You <em class="muted">(${escape(myGearOff)})</em></strong>
        ${duelGearDollHtml(myEq, duel.myDisabledSlots, true)}
      </div>
      <div class="pvp-gear-col">
        <strong>Them <em class="muted">(${escape(theirGearOff)})</em></strong>
        <p class="muted" style="margin:6px 0 0;font-size:0.78rem">They toggle on their screen — synced here when they change slots.</p>
        ${
          duel.theirDisabledSlots.length
            ? `<ul class="pvp-gear-off-list">${duel.theirDisabledSlots
                .map((s) => `<li class="off">${escape(WEAR_SLOT_LABELS[s])} off</li>`)
                .join("")}</ul>`
            : `<p class="muted" style="margin:6px 0 0">No slots disabled yet.</p>`
        }
      </div>
    </div>
    <h3 class="combat-subhead" style="margin-top:12px">Stakes</h3>
    <div class="pvp-stake-grid">
      <div class="pvp-stake-col">
        <strong>Your stake</strong>
        <label class="pvp-stake-gold">Coins <input type="number" id="pvp-stake-gold" min="0" step="1" value="${myGold}" /></label>
        <button type="button" id="pvp-stake-gold-set">Set coins</button>
        <label class="pvp-stake-gold">Silver <input type="number" id="pvp-stake-silver" min="0" step="1" value="${mySilver}" /></label>
        <button type="button" id="pvp-stake-silver-set">Set silver</button>
        ${
          storageFull
            ? `<p class="muted" style="margin:6px 0;color:#e07060">Everything is full, you can only stake coins/silver.</p>`
            : `<div class="pvp-stake-add">
          <select id="pvp-stake-inv">${invOptionsHtml || `<option value="">No bag items</option>`}</select>
          <input type="number" id="pvp-stake-qty" min="1" value="1" style="width:4rem" />
          <button type="button" id="pvp-stake-add">Add item</button>
        </div>`
        }
        <ul class="pvp-stake-list">${myItemRows || "<li class='muted'>No items</li>"}</ul>
      </div>
      <div class="pvp-stake-col">
        <strong>Their stake</strong>
        <p class="muted" style="margin:4px 0">${theirGold} coins · ${theirSilver} silver</p>
        <ul class="pvp-stake-list">${theirItemRows || "<li class='muted'>No items</li>"}</ul>
      </div>
    </div>
    <p class="muted pvp-ready-line">You: ${duel.myReady ? "Ready" : "Not ready"} · Them: ${duel.theirReady ? "Ready" : "Not ready"}${
      duel.theirProfile
        ? ` · HP ${duel.myMaxHp} vs ${duel.theirMaxHp}`
        : ""
    }</p>
    <div class="pvp-actions">
      <button type="button" class="primary" id="pvp-ready">${duel.myReady ? "Unready" : "Ready"}</button>
      <button type="button" id="pvp-cancel">Cancel</button>
    </div>
  </div>`;
}

function normalizeStake(raw: unknown): DuelStakeSlot[] {
  if (!Array.isArray(raw)) return [];
  const out: DuelStakeSlot[] = [];
  for (const row of raw) {
    if (!row || typeof row !== "object") continue;
    const r = row as Record<string, unknown>;
    const itemId = String(r.itemId ?? "");
    const qty = Math.max(0, Math.floor(Number(r.qty) || 0));
    if (qty < 1) continue;
    if (itemId === DUEL_STAKE_GOLD_ID) {
      out.push({ itemId: DUEL_STAKE_GOLD_ID, qty });
    } else if (itemId === DUEL_STAKE_SILVER_ID) {
      out.push({ itemId: DUEL_STAKE_SILVER_ID, qty });
    } else if (ITEMS[itemId]) {
      out.push({ itemId, qty });
    }
    if (out.length >= DUEL_STAKE_SLOTS) break;
  }
  return mergeStakeSlots(out);
}

function mergeStakeSlots(list: DuelStakeSlot[]): DuelStakeSlot[] {
  const map = new Map<string, number>();
  for (const s of list) {
    map.set(s.itemId, (map.get(s.itemId) ?? 0) + s.qty);
  }
  return [...map.entries()].map(([itemId, qty]) => ({ itemId, qty }));
}

function splitStake(list: DuelStakeSlot[]): { coins: number; silver: number; items: DuelStakeSlot[] } {
  let coins = 0;
  let silver = 0;
  const items: DuelStakeSlot[] = [];
  for (const s of list) {
    if (s.itemId === DUEL_STAKE_GOLD_ID) coins += s.qty;
    else if (s.itemId === DUEL_STAKE_SILVER_ID) silver += s.qty;
    else items.push({ ...s });
  }
  return { coins, silver, items };
}

/** Place as much as possible into the bag; overflow goes to bank. */
export function claimStakeToInventory(
  state: GameState,
  items: DuelStakeSlot[]
): { remaining: DuelStakeSlot[]; banked: DuelStakeSlot[]; inventored: DuelStakeSlot[] } {
  const remaining: DuelStakeSlot[] = [];
  const banked: DuelStakeSlot[] = [];
  const inventored: DuelStakeSlot[] = [];
  for (const s of items) {
    if (s.itemId === DUEL_STAKE_GOLD_ID) {
      state.save.gold = (state.save.gold ?? 0) + s.qty;
      inventored.push(s);
      continue;
    }
    if (s.itemId === DUEL_STAKE_SILVER_ID) {
      state.addSilver(s.qty);
      inventored.push(s);
      continue;
    }
    const stackable = ITEMS[s.itemId]?.stackable ?? false;
    let left = s.qty;
    if (stackable) {
      if (state.addItem(s.itemId, left)) {
        inventored.push({ itemId: s.itemId, qty: left });
        left = 0;
      }
    } else {
      let took = 0;
      while (left > 0 && state.addItem(s.itemId, 1)) {
        took += 1;
        left -= 1;
      }
      if (took > 0) inventored.push({ itemId: s.itemId, qty: took });
    }
    if (left > 0) {
      if (state.putInBank(s.itemId, left)) {
        banked.push({ itemId: s.itemId, qty: left });
      } else {
        remaining.push({ itemId: s.itemId, qty: left });
      }
    }
  }
  state.mark();
  return { remaining, banked, inventored };
}

/** Place the whole pot into the bank (coins → pouch). */
export function claimStakeToBank(
  state: GameState,
  items: DuelStakeSlot[]
): { remaining: DuelStakeSlot[]; banked: DuelStakeSlot[] } {
  const remaining: DuelStakeSlot[] = [];
  const banked: DuelStakeSlot[] = [];
  for (const s of items) {
    if (s.itemId === DUEL_STAKE_GOLD_ID) {
      state.save.gold = (state.save.gold ?? 0) + s.qty;
      banked.push(s);
      continue;
    }
    if (s.itemId === DUEL_STAKE_SILVER_ID) {
      state.addSilver(s.qty);
      banked.push(s);
      continue;
    }
    if (state.putInBank(s.itemId, s.qty)) banked.push(s);
    else remaining.push(s);
  }
  state.mark();
  return { remaining, banked };
}

function canAffordStake(state: GameState, stake: DuelStakeSlot[]): boolean {
  for (const s of stake) {
    if (s.itemId === DUEL_STAKE_GOLD_ID) {
      if ((state.save.gold ?? 0) < s.qty) return false;
    } else if (s.itemId === DUEL_STAKE_SILVER_ID) {
      if (state.silverBalance() < s.qty) return false;
    } else if (state.invQty(s.itemId) < s.qty) return false;
  }
  return true;
}

function takeStake(state: GameState, stake: DuelStakeSlot[]): boolean {
  if (!canAffordStake(state, stake)) return false;
  for (const s of stake) {
    if (s.itemId === DUEL_STAKE_GOLD_ID) {
      state.save.gold = Math.max(0, (state.save.gold ?? 0) - s.qty);
    } else if (s.itemId === DUEL_STAKE_SILVER_ID) {
      if (!state.spendSilver(s.qty)) return false;
    } else if (!state.removeItem(s.itemId, s.qty)) return false;
  }
  state.mark();
  return true;
}

function giveStake(state: GameState, stake: DuelStakeSlot[]) {
  for (const s of stake) {
    if (s.itemId === DUEL_STAKE_GOLD_ID) {
      state.save.gold = (state.save.gold ?? 0) + s.qty;
    } else if (s.itemId === DUEL_STAKE_SILVER_ID) {
      state.addSilver(s.qty);
    } else {
      state.addItem(s.itemId, s.qty);
    }
  }
  state.mark();
}

function formatStakeLine(mine: DuelStakeSlot[], theirs: DuelStakeSlot[]): string {
  const parts: string[] = [];
  const mg = mine.find((s) => s.itemId === DUEL_STAKE_GOLD_ID)?.qty ?? 0;
  const tg = theirs.find((s) => s.itemId === DUEL_STAKE_GOLD_ID)?.qty ?? 0;
  if (mg || tg) parts.push(`coins ${mg}/${tg}`);
  const ms = mine.find((s) => s.itemId === DUEL_STAKE_SILVER_ID)?.qty ?? 0;
  const ts = theirs.find((s) => s.itemId === DUEL_STAKE_SILVER_ID)?.qty ?? 0;
  if (ms || ts) parts.push(`silver ${ms}/${ts}`);
  const mi = mine.filter(
    (s) => s.itemId !== DUEL_STAKE_GOLD_ID && s.itemId !== DUEL_STAKE_SILVER_ID
  ).length;
  const ti = theirs.filter(
    (s) => s.itemId !== DUEL_STAKE_GOLD_ID && s.itemId !== DUEL_STAKE_SILVER_ID
  ).length;
  if (mi || ti) parts.push(`items ${mi}/${ti}`);
  return parts.length ? `Stake ${parts.join(" · ")}` : "";
}

function escape(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
