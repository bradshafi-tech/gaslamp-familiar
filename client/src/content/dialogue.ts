import type { AuthUser } from "@shared/index";
import type { GameState } from "../game/state";
import { QUESTS } from "./quests";
import { formatAgeSince, formatCalendarDay, formatDuration } from "./playtime";

export type DialogueBeat = {
  name: string;
  text: string;
  /** Optional button label (default Continue). */
  continueLabel?: string;
};

/** Live account / playtime lines for Silas (needs AuthUser + save clocks). */
export function silasAccountBeat(
  state: GameState,
  user: AuthUser | null | undefined
): DialogueBeat {
  const created =
    (user?.createdAt && user.createdAt > 0 ? user.createdAt : null) ??
    (state.save.createdAt && state.save.createdAt > 0 ? state.save.createdAt : Date.now());
  const playMs = Math.max(0, state.save.playtimeMs ?? 0);
  const day = formatCalendarDay(created);
  const age = formatAgeSince(created);
  const played = formatDuration(playMs);
  return {
    name: "Silas the Chronicler",
    text: `Ah — a living ledger entry. Your account was written on ${day} (about ${age} ago). You've spent ${played} walking these streets. Ask again anytime; I keep the clock.`,
    continueLabel: "Thanks.",
  };
}

function completedLine(questId: string): string {
  const name = QUESTS[questId]?.name ?? "this quest";
  return `You've completed this quest line (${name}).`;
}

/** Quest / idle lines for each townsfolk. Quest flags still resolve in talkNpc. */
export function npcDialogue(npcId: string, state: GameState): DialogueBeat {
  if (npcId === "mark") {
    return {
      name: "Mark the Cutpurse",
      text: "Keep your voice down. Right-click me and Steal if you're brave — or clumsy. I wander; catch me when I pause.",
      continueLabel: "…Right.",
    };
  }
  if (npcId === "nelly") {
    return {
      name: "Nelly the Drift",
      text: "Mark taught me the trade. Right-click Steal — and don't splash me into the pond.",
      continueLabel: "Noted.",
    };
  }
  if (npcId === "pip") {
    return {
      name: "Pip the Pedlar",
      text: "Basics only — bait, bread, a spade, hammer, wick. Craft your gear, mine your bars, catch your fish. Right-click the bag to sell while I'm open.",
      continueLabel: "Browse shop",
    };
  }
  if (npcId === "lumen") {
    return {
      name: "Lumen the Orb Seller",
      text: "Orbs for coin — for now. Quests will replace this stall later. Buy an orb, then use it from your bag to awaken it.",
      continueLabel: "Browse orbs",
    };
  }
  if (npcId === "gratis") {
    return {
      name: "Gratis the Tester",
      text: "Take whatever you need — everything is free while we test. Don't get used to it.",
      continueLabel: "Browse free shop",
    };
  }
  if (npcId === "fletcher") {
    return {
      name: "Ash the Fletcher",
      text: "Shortbow, Oak Bow, bronze and iron arrows, hunter leather, Accumulator Cape. Higher bows, crossbows, and Great Archer silver leather you craft — Great gear is Archery/Attack 60.",
      continueLabel: "Browse range shop",
    };
  }
  if (npcId === "briar") {
    return {
      name: "Briar the Druid",
      text: "Grass, ashes, essence — brew Strength and Magic potions at the crafting bench. I keep Energy Shards for familiars too.",
      continueLabel: "Browse apothecary",
    };
  }
  if (npcId === "silas") {
    // Prefer silasAccountBeat(state, user) from talkNpc — fallback if called bare
    return {
      name: "Silas the Chronicler",
      text: "I keep the ledgers — the day your account was written, and how long you've walked these streets. Speak with me when you want the numbers.",
      continueLabel: "…",
    };
  }
  if (npcId === "vera") {
    return {
      name: "Vera the Makeover",
      text: "Fresh look? Skin, hair, shirt, shorts — matte colours only, even green if you fancy. No rainbow glow nonsense.",
      continueLabel: "Makeover",
    };
  }
  if (npcId === "noel") {
    return {
      name: "Noel the Snowman",
      text: "Ho-ho! I'm counting sleeps until Christmas. Open today's calendar door for a furniture gift — rarer pieces for the patient!",
      continueLabel: "Open calendar",
    };
  }
  if (npcId === "mabel") {
    const q = state.quest("q1_lamp_familiar");
    if (q.status === "available") {
      return {
        name: "Mabel the Lampwright",
        text: "Fetch tree-smoke for an enchanted wick, dear. Chop a log, then Spark it — the wick comes from the smoke.",
        continueLabel: "I'll help",
      };
    }
    if (q.status === "active") {
      if (q.step >= 2 || q.flags.burned) {
        if (state.invQty("lamp_wick") < 1) {
          return {
            name: "Mabel the Lampwright",
            text: "Burn a log with Spark. The smoke leaves an Enchanted Wick — bring it here.",
          };
        }
        return {
          name: "Mabel the Lampwright",
          text: "Ah, the wick! The lamp flares… your Light Orb is waking. Well done.",
          continueLabel: "Hand over wick",
        };
      }
      return {
        name: "Mabel the Lampwright",
        text: "Chop a tree, then cast Spark to burn a log into ash. The wick hides in the smoke.",
      };
    }
    return {
      name: "Mabel the Lampwright",
      text: `${completedLine("q1_lamp_familiar")} The gaslamps keep the old gods drowsy. Mind the pond chickens — they steal crumbs.`,
    };
  }
  if (npcId === "holt") {
    const q = state.quest("q2_catcher_path");
    if (q.status === "available") {
      return {
        name: "Forge Master Holt",
        text: "Mine copper & tin, smelt a bar at my furnace, then craft a lure at the bench. Bring the lure back.",
        continueLabel: "I'll forge it",
      };
    }
    if (q.status === "active" && state.invQty("crafted_lure") > 0) {
      return {
        name: "Forge Master Holt",
        text: "There's the lure. Take the Street Ferret — a proper Catcher familiar.",
        continueLabel: "Hand over lure",
      };
    }
    if (q.status === "active") {
      return {
        name: "Forge Master Holt",
        text: "Smelt at the forge, craft at the bench, then return with the lure.",
      };
    }
    const q3 = state.quest("q3_outskirts_delve");
    if (q3.status === "available" && state.save.pets.some((p) => p.traits.includes("catcher"))) {
      if (state.save.pets.some((p) => p.speciesId === "cobble_crow")) {
        return {
          name: "Forge Master Holt",
          text: "The crow is already yours. Defeat the Mist Shade in Shade Hollow — north cave mouth.",
          continueLabel: "Understood",
        };
      }
      return {
        name: "Forge Master Holt",
        text: "Claim the Cobble Crow north of the pond, then face the Mist Shade in Shade Hollow.",
        continueLabel: "I'll delve",
      };
    }
    if (q3.status === "active") {
      const hasCrow = !!q3.flags.crow || state.save.pets.some((p) => p.speciesId === "cobble_crow");
      return {
        name: "Forge Master Holt",
        text: hasCrow
          ? "The crow is done. The Mist Shade waits in Shade Hollow — the purple cave mouth north of town."
          : "The Cobble Crow is the pale sprite north of the pond. Claim it, then fight the Mist Shade in Shade Hollow.",
      };
    }
    const q4 = state.quest("q4_amethyst_drake");
    if (q4.status === "completed") {
      return {
        name: "Forge Master Holt",
        text: `${completedLine("q4_amethyst_drake")} The forge never sleeps. West plaza has the furnace, craft bench, and cookstove.`,
      };
    }
    if (q3.status === "completed") {
      return {
        name: "Forge Master Holt",
        text: `${completedLine("q3_outskirts_delve")} The Understreet Gate on the west wall leads to the Amethyst Drake.`,
      };
    }
    return {
      name: "Forge Master Holt",
      text: `${completedLine("q2_catcher_path")} The forge never sleeps. West plaza has the furnace, craft bench, and cookstove — open air, no roof over your head.`,
    };
  }
  if (npcId === "rhea") {
    return {
      name: "Croupier Rhea",
      text: "Watch the ball race the room border — red, black, and green tiles are the wheel. Same spin for everyone every 60s.",
      continueLabel: "Play roulette",
    };
  }
  if (npcId === "voss") {
    return {
      name: "Keno Caller Voss",
      text: "Keno on the 1–80 board. Pick a tier, mark your numbers, and check Payouts for the hit tables.",
      continueLabel: "Play keno",
    };
  }
  if (npcId === "quinn") {
    return {
      name: "Dealer Quinn",
      text: "Blackjack pays 3:2. Side bets: Perfect Pairs, Dealer Pairs, and 21+3. Insurance when I show an Ace.",
      continueLabel: "Play blackjack",
    };
  }
  if (npcId === "lira") {
    return {
      name: "Baccarat Host Lira",
      text: "Player, Banker, or Tie. The bead road keeps the last ten winners. Banker takes a thin cut.",
      continueLabel: "Play baccarat",
    };
  }
  if (npcId === "jules") {
    return {
      name: "Slots Host Jules",
      text: "Shard Slots — bet 1 to 50 Energy Shards a pull. Wins scale with your bet. A line of dice opens the bonus.",
      continueLabel: "Pull the lever",
    };
  }
  if (npcId === "nox") {
    return {
      name: "Lottery Clerk Nox",
      text: "Daily draws, unique numbers. Coin pools, silver pots, and a Rare ◉10 booth that draws the moment it fills. Claim prizes into your bank.",
      continueLabel: "Buy a ticket",
    };
  }
  if (npcId === "clo") {
    return {
      name: "Clo the Capemaker",
      text: "Skillcapes — one for every trade, but only once you've mastered it. Hit level 100 in a skill and I'll sell you its cape for a thousand coins. Wear them for looks; the skill glyph floats in the cloth.",
      continueLabel: "Browse capes",
    };
  }
  return {
    name: nodeLabel(npcId),
    text: "…",
  };
}

function nodeLabel(npcId: string): string {
  if (npcId === "mark") return "Mark";
  if (npcId === "nelly") return "Nelly";
  if (npcId === "pip") return "Pip";
  if (npcId === "mabel") return "Mabel";
  if (npcId === "vera") return "Vera";
  if (npcId === "holt") return "Holt";
  if (npcId === "lumen") return "Lumen";
  if (npcId === "gratis") return "Gratis";
  if (npcId === "fletcher") return "Ash";
  if (npcId === "briar") return "Briar";
  if (npcId === "silas") return "Silas";
  if (npcId === "rhea") return "Rhea";
  if (npcId === "voss") return "Voss";
  if (npcId === "quinn") return "Quinn";
  if (npcId === "lira") return "Lira";
  if (npcId === "jules") return "Jules";
  if (npcId === "nox") return "Nox";
  if (npcId === "clo") return "Clo";
  if (npcId === "noel") return "Noel";
  return "Someone";
}
