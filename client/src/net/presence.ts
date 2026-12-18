import { getToken } from "./api";
import type { DuelRules } from "../content/pvp";
import type { DuelCombatProfile } from "../game/pvp-combat";
import type { GroundItem, WearSlot } from "@shared/index";

export type RemotePose = {
  id: string;
  username: string;
  area: string;
  x: number;
  z: number;
  rotY: number;
  kit?: string;
  face?: string;
  skin?: number;
  hair?: number;
  hairStyle?: string;
  shirt?: number;
  shorts?: number;
  weapon?: string;
  hat?: string;
  top?: string;
  bottoms?: string;
  cape?: string;
  shield?: string;
  /** Ambient bot skilling pose (mine/chop/fish/forge/magic). */
  task?: string;
  /** Following familiar — visible to other players. */
  petSpecies?: string | null;
  petColor?: number;
  petForm?: string;
  petColors?: number[];
  /** House directory — online owners advertising a private world. */
  hasHome?: boolean;
  homeAccess?: "unlocked" | "doorbell" | "locked";
  homeName?: string;
  homeBlurb?: string;
};

export type PvpNetMsg =
  | { type: "challenge"; fromId: string; fromName: string; challengeId: string }
  | { type: "challenge_accept"; fromId: string; fromName: string; challengeId: string }
  | { type: "challenge_decline"; fromId: string; challengeId: string }
  | {
      type: "duel_rules";
      fromId: string;
      challengeId: string;
      rules: Partial<DuelRules>;
      readyA?: boolean;
      readyB?: boolean;
      /** Wear slots the sender has turned off for this duel (red in UI). */
      disabledSlots?: WearSlot[];
    }
  | {
      type: "duel_ready";
      fromId: string;
      challengeId: string;
      ready: boolean;
      profile?: DuelCombatProfile;
      maxHp?: number;
    }
  | {
      type: "duel_start";
      fromId: string;
      challengeId: string;
      rules: Partial<DuelRules>;
      hostProfile?: DuelCombatProfile;
      hostMaxHp?: number;
      guestProfile?: DuelCombatProfile;
      guestMaxHp?: number;
      arenaArea?: string;
    }
  | {
      type: "duel_stake";
      fromId: string;
      challengeId: string;
      stake: { itemId: string; qty: number }[];
    }
  | {
      type: "duel_hit";
      fromId: string;
      challengeId: string;
      damage: number;
      hpLeft: number;
      style?: "melee" | "magic" | "ranged" | "special";
      special?: {
        color: number;
        element: string | null;
        form?: string | null;
        kind?: "special" | "orbit";
      };
    }
  | { type: "duel_end"; fromId: string; challengeId: string; winnerId: string }
  | { type: "duel_abort"; fromId: string; challengeId: string; reason?: string };

export type LootNetMsg =
  | { type: "loot_spawn"; drop: GroundItem }
  | { type: "loot_gone"; id: string }
  | { type: "mob_hit"; nodeId: string; area: string; damage: number; fromId: string }
  | { type: "mob_kill_claim"; nodeId: string; area: string }
  | { type: "mob_kill_ok"; nodeId: string }
  | { type: "mob_kill_deny"; nodeId: string; holderId: string }
  | { type: "mob_killed"; nodeId: string; area: string; fromId: string }
  | { type: "encounter_claim"; nodeId: string; area: string; fromId: string }
  | { type: "encounter_release"; nodeId: string; fromId?: string }
  | { type: "encounter_busy"; nodeId: string; holderId: string }
  | { type: "encounter_locks"; locks: { nodeId: string; holderId: string }[] };

export type TradeOfferPayload = { itemId: string; qty: number; token?: boolean };

export type TradeNetMsg =
  | { type: "trade_invite"; fromId: string; fromName: string; tradeId: string }
  | { type: "trade_accept"; fromId: string; fromName: string; tradeId: string }
  | { type: "trade_decline"; fromId: string; tradeId: string }
  | { type: "trade_offer"; fromId: string; tradeId: string; offer: TradeOfferPayload[] }
  | { type: "trade_accept_offer"; fromId: string; tradeId: string; accepted: boolean }
  | { type: "trade_confirm"; fromId: string; tradeId: string; confirmed: boolean }
  | { type: "trade_cancel"; fromId: string; tradeId: string; reason?: string };

export type WhisperNetMsg = {
  type: "whisper";
  fromId: string;
  fromName: string;
  text: string;
};

type Handlers = {
  onWelcome: (selfId: string, players: RemotePose[]) => void;
  onJoin: (player: RemotePose) => void;
  onLeave: (id: string) => void;
  onPose: (player: RemotePose) => void;
  onPvp?: (msg: PvpNetMsg) => void;
  onTrade?: (msg: TradeNetMsg) => void;
  onLoot?: (msg: LootNetMsg) => void;
  onWhisper?: (msg: WhisperNetMsg) => void;
  /** Admin published a new Player World layout. */
  onLayoutUpdated?: (updatedAt: number, reload?: boolean) => void;
  /** Admin published ::weapon / ::aniweapon grips — refresh local + remotes. */
  onWeaponPosesUpdated?: (updatedAt: number) => void;
  /** Admin scheduled a world push — warn everyone before refresh. */
  onWorldReloadSoon?: (info: { inSec: number; at: number; fromName: string }) => void;
  /** Admin cancelled a pending world push. */
  onWorldReloadCancel?: (info: { fromName: string }) => void;
  /** Guest asked for our house layout / we received a layout. */
  onHomeVisit?: (msg: HomeVisitNetMsg) => void;
  /** Another login took this account — stop reconnecting and bounce to auth. */
  onSessionTaken?: (message: string) => void;
};

export type HomeVisitNetMsg =
  | { type: "home_visit_req"; fromId: string; fromName: string }
  | {
      type: "home_visit_offer";
      fromId: string;
      fromName: string;
      home?: unknown;
      refused?: string;
    };

/** Live shared-world presence over WebSocket Durable Object. */
export class WorldPresence {
  private ws: WebSocket | null = null;
  private selfId = "";
  private closed = false;
  private pingTimer = 0;
  private reconnectAttempt = 0;
  private handlers: Handlers;

  constructor(handlers: Handlers) {
    this.handlers = handlers;
  }

  getSelfId() {
    return this.selfId;
  }

  connect(hello: {
    username: string;
    userId: string;
    pose: Omit<RemotePose, "id" | "username">;
    /** player = live world (1); admin = editor world (2). Separate presence rooms. */
    realm?: "player" | "admin";
  }) {
    this.disconnect();
    this.closed = false;
    const token = getToken();
    if (!token) return;
    const proto = location.protocol === "https:" ? "wss" : "ws";
    const realm = hello.realm === "admin" ? "admin" : "player";
    const url = `${proto}://${location.host}/api/world?token=${encodeURIComponent(token)}&realm=${realm}`;
    const ws = new WebSocket(url);
    this.ws = ws;
    ws.addEventListener("open", () => {
      if (this.ws !== ws) return;
      this.reconnectAttempt = 0;
      ws.send(
        JSON.stringify({
          type: "hello",
          username: hello.username,
          userId: hello.userId,
          pose: hello.pose,
        })
      );
      this.pingTimer = window.setInterval(() => {
        if (this.ws === ws && ws.readyState === WebSocket.OPEN) {
          ws.send(JSON.stringify({ type: "ping" }));
        }
      }, 15_000);
    });
    ws.addEventListener("message", (ev) => {
      if (this.ws !== ws) return;
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(ev.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = String(msg.type ?? "");
      if (type === "welcome" && msg.selfId && Array.isArray(msg.players)) {
        this.selfId = String(msg.selfId);
        this.handlers.onWelcome(this.selfId, msg.players as RemotePose[]);
      } else if (type === "join" && msg.player) {
        const p = msg.player as RemotePose;
        if (p.id !== this.selfId) this.handlers.onJoin(p);
      } else if (type === "leave" && msg.id) {
        this.handlers.onLeave(String(msg.id));
      } else if (type === "pose" && msg.player) {
        const p = msg.player as RemotePose;
        if (p.id !== this.selfId) this.handlers.onPose(p);
      } else if (
        type === "challenge" ||
        type === "challenge_accept" ||
        type === "challenge_decline" ||
        type === "duel_rules" ||
        type === "duel_ready" ||
        type === "duel_start" ||
        type === "duel_stake" ||
        type === "duel_hit" ||
        type === "duel_end" ||
        type === "duel_abort"
      ) {
        this.handlers.onPvp?.(msg as unknown as PvpNetMsg);
      } else if (
        type === "trade_invite" ||
        type === "trade_accept" ||
        type === "trade_decline" ||
        type === "trade_offer" ||
        type === "trade_accept_offer" ||
        type === "trade_confirm" ||
        type === "trade_cancel"
      ) {
        this.handlers.onTrade?.(msg as unknown as TradeNetMsg);
      } else if (
        type === "loot_spawn" ||
        type === "loot_gone" ||
        type === "mob_hit" ||
        type === "mob_kill_ok" ||
        type === "mob_kill_deny" ||
        type === "mob_killed" ||
        type === "encounter_claim" ||
        type === "encounter_release" ||
        type === "encounter_busy" ||
        type === "encounter_locks"
      ) {
        this.handlers.onLoot?.(msg as unknown as LootNetMsg);
      } else if (type === "layout_updated") {
        this.handlers.onLayoutUpdated?.(Number(msg.updatedAt) || Date.now(), !!msg.reload);
      } else if (type === "weapon_poses_updated") {
        this.handlers.onWeaponPosesUpdated?.(Number(msg.updatedAt) || Date.now());
      } else if (type === "world_reload_soon") {
        this.handlers.onWorldReloadSoon?.({
          inSec: Math.max(1, Number(msg.inSec) || 60),
          at: Number(msg.at) || Date.now() + 60_000,
          fromName: String(msg.fromName ?? "Admin"),
        });
      } else if (type === "world_reload_cancel") {
        this.handlers.onWorldReloadCancel?.({
          fromName: String(msg.fromName ?? "Admin"),
        });
      } else if (type === "whisper") {
        this.handlers.onWhisper?.({
          type: "whisper",
          fromId: String(msg.fromId ?? ""),
          fromName: String(msg.fromName ?? "Someone"),
          text: String(msg.text ?? "").slice(0, 240),
        });
      } else if (type === "home_visit_req") {
        this.handlers.onHomeVisit?.({
          type: "home_visit_req",
          fromId: String(msg.fromId ?? ""),
          fromName: String(msg.fromName ?? "Someone"),
        });
      } else if (type === "home_visit_offer") {
        this.handlers.onHomeVisit?.({
          type: "home_visit_offer",
          fromId: String(msg.fromId ?? ""),
          fromName: String(msg.fromName ?? "Someone"),
          home: msg.home,
          refused: msg.refused ? String(msg.refused) : undefined,
        });
      }
    });
    ws.addEventListener("close", (ev) => {
      // Stale socket (we already opened a newer one) — never treat as takeover / reconnect storm
      if (this.ws !== ws) return;
      if (this.pingTimer) window.clearInterval(this.pingTimer);
      this.pingTimer = 0;
      this.ws = null;
      // Newer login on another device/tab replaced us
      if (ev.reason === "replaced") {
        this.closed = true;
        this.handlers.onSessionTaken?.("Account is already logged in");
        return;
      }
      if (!this.closed) {
        // Exponential backoff + jitter — fixed 2.5s reconnect was a DO/D1 storm on blips
        const attempt = Math.min(8, (Number(this.reconnectAttempt) || 0) + 1);
        this.reconnectAttempt = attempt;
        const delay = Math.min(60_000, 1500 * Math.pow(2, attempt - 1) + Math.random() * 800);
        window.setTimeout(() => {
          if (this.closed) return;
          if (this.ws) return;
          if (!getToken()) {
            this.closed = true;
            return;
          }
          this.connect(hello);
        }, delay);
      }
    });
    ws.addEventListener("error", () => {
      /* close handler drives reconnect / session-taken */
    });
  }

  sendPose(pose: Partial<RemotePose>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "pose", pose }));
  }

  sendPvp(payload: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  sendTrade(payload: Record<string, unknown>) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  sendLoot(payload: LootNetMsg) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify(payload));
  }

  /** Private message — deliver by username (server resolves online player). */
  sendWhisper(toName: string, text: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: "whisper",
        toName: String(toName || "").trim().slice(0, 32),
        text: String(text || "").trim().slice(0, 240),
      })
    );
  }

  /** Announce a scheduled world refresh (Admin UPDATE countdown). */
  sendWorldReloadSoon(inSec: number, at = Date.now() + inSec * 1000) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "world_reload_soon", inSec, at }));
  }

  /** Cancel a scheduled world refresh. */
  sendWorldReloadCancel() {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "world_reload_cancel" }));
  }

  /** Ask another player for their house layout (directory visit). */
  sendHomeVisitReq(toId: string) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(JSON.stringify({ type: "home_visit_req", toId }));
  }

  /** Reply with a home snapshot (or refuse). */
  sendHomeVisitOffer(toId: string, payload: { home?: unknown; refused?: string }) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) return;
    this.ws.send(
      JSON.stringify({
        type: "home_visit_offer",
        toId,
        home: payload.home,
        refused: payload.refused,
      })
    );
  }

  disconnect() {
    this.closed = true;
    if (this.pingTimer) window.clearInterval(this.pingTimer);
    this.pingTimer = 0;
    const ws = this.ws;
    // Null first so the close handler ignores this socket (avoids false "replaced" boots)
    this.ws = null;
    if (!ws) return;
    try {
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: "goodbye" }));
      }
    } catch {
      /* */
    }
    try {
      ws.close(1000, "goodbye");
    } catch {
      /* */
    }
  }
}
