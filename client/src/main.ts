import "./styles.css";
import {
  ATTACK_STYLES,
  BANK_TAB_MAX,
  COMBAT_SPELLS,
  INV_SIZE,
  MAGIC_SPELLS,
  cookTicksForLevel,
  researchXpForLevel,
  SKILL_DESCRIPTIONS,
  SKILL_IDS,
  SKILL_LABELS,
  BODY_KITS,
  DEFAULT_APPEARANCE,
  FACE_KITS,
  combatLevelFromSkills,
  xpForLevel,
  WEAR_SLOTS,
  WEAR_SLOT_LABELS,
  type AppearanceState,
  type AttackStyle,
  type BodyKit,
  type CombatSpellId,
  type AuthUser,
  type CharacterSave,
  type FaceKit,
  type FamiliarForm,
  type SkillId,
  type WearSlot,
  GUEST_CLAIM_SILVER,
  guestDemoExpired,
  isGuestDemoSave,
} from "@shared/index";
import {
  PET_SPECIES,
  familiarForm,
  familiarPortraitSrc,
  familiarPortraitHtml,
  familiarCombinedDescription,
  familiarEggBadgeSrc,
  familiarUsesRockBody,
  pickEncounterFamiliar,
  FAMILIAR_FOOD,
  FAMILIAR_AUTO_LOOT_LEVEL,
  FAMILIAR_MAX_LEVEL,
  familiarFoodCost,
  familiarShardCost,
  familiarSpecialFuel,
  COLLECTION_SPECIES_ORDER,
  ELEMENT_SHARD,
  shardItemForElement,
} from "./content/pets";
import { RESEARCH_LEVEL_REWARDS } from "./content/research";
import {
  COLLECTOR_CAPE_TIERS,
  collectionEntriesForMob,
  collectionEntriesForTab,
  collectionProgress,
  type CollectionTab,
} from "./content/collection-log";
import { ADMIN_ANIM_CLIPS, PLAYER_EMOTES } from "./content/player-anims";
import { SKILL_GUIDE } from "./content/skill-guide";
import { formatTickCount, playerizeTickCopy } from "./content/tick-copy";
import {
  SHARD_REFINE_ORDER,
  energyYieldPerShard,
  shardingLevelFor,
  shardingXpFor,
} from "./content/sharding";
import { isSilverCoinItem, silverCoinRedeem } from "./content/silver-coins-furni";
import { canBuySkillcape, isSkillcapeId } from "./content/skillcapes";
import { ELEMENT_LABEL, type ElementId } from "./content/elements";
import {
  MEMBERSHIP_WEEKLY_SILVER,
  MEMBERSHIP_WEEK_MS,
  REMOVE_ADS_SILVER,
  adSlotHtml,
  ensureAdsenseScript,
  pushAdsenseSlots,
} from "./ads";

function foeElementColor(el: string): string {
  switch (el as ElementId | "") {
    case "fire":
      return "#ff8a4a";
    case "water":
      return "#6ec8ff";
    case "earth":
      return "#c4a36a";
    case "electric":
      return "#f6e27a";
    case "ghost":
      return "#c9b6ff";
    case "rock":
      return "#a89880";
    default:
      return "";
  }
}
import { QUEST_KILL_TARGETS, QUESTS, questPointsOf } from "./content/quests";
import {
  ITEMS,
  activePlateSetBonus,
  equippedWeapon,
  itemExamine,
  itemHoverStatsHtml,
  itemIconMarkup,
  itemName,
  itemWearSlot,
  wornAttackBonus,
  wornDefenceBonus,
  wornRangedBonus,
  wornStrengthBonus,
  wornBookMagicBonus,
} from "./content/items";
import { weaponSpecialDef } from "./content/weapon-specials";
import {
  generalShopWithConsignment,
  pipConsignListPrice,
  shopCatalog,
  shopSellPrice,
  shopTitle,
  type ShopOffer,
} from "./content/shop";
import {
  buyMarketListing,
  cancelMarketListing,
  claimMarketInbox,
  consignToPip,
  fetchMarketplace,
  fetchPipStock,
  postMarketListing,
} from "./net/api";
import {
  ADVENT_START_DAY,
  ADVENT_TRIAL_MAX_DAY,
  ADVENT_TRIAL_MODE,
  adventCalendarEndDay,
  adventClaimKey,
  adventDoorUnlocked,
  adventUnlockedDay,
  formatCountdown,
  rollAdventFurnitureGift,
  secondsUntilChristmas,
} from "./content/advent";
import {
  CRAFT_RECIPES,
  craftingSkillGuideRows,
  CRAFT_TABS,
  craftRecipeMatches,
  craftRecipeTab,
  maxCraftQty,
  recipeInputLine,
  type CraftTab,
} from "./content/craft";
import { SMELT_RECIPES, smeltInputLine } from "./content/smelt";
import { SHAFT_RECIPES, shaftAmount, LOG_IDS } from "./content/tools";
import {
  SEED_BY_ID,
  farmGrowProgress,
  farmPatchReady,
  farmStageCount,
  farmStageLabel,
  farmTimeStage,
  seedsForPatch,
  type FarmPatchKind,
} from "./content/farming";
import { GameState, displayPetName } from "./game/state";
import {
  SHOP_ANIMALS,
  SHOP_ANIMAL_PRICE,
  SHOP_PREMIUM_PRICE,
  shopAnimalById,
} from "./content/shop-animals";
import { World3D } from "./game/world3d";
import { perfOverlayTick } from "./ui/perf-overlay";
import {
  asHome,
  enterBookIsland,
  enterOwnHome,
  interactHomeChest,
  openFurnitureBagUi,
  openFurnitureCatalogUi,
  openHomeSettingsUi,
  openHousingDoorUi,
  openVisitHomeUi,
  pickupNearestHomeFurniture,
  setHousingUiBridge,
} from "./game/housing-ui";
import {
  BOOK_MAP_RARE_ID,
  isBookMapRareItem,
  SILVER_RARE_FURNITURE,
} from "./content/silver-rares";
import {
  beginMovePlaced,
  beginPlaceNew,
  pickupHomeFurnitureById,
  rotateHomeFurnitureById,
  setFurniturePlaceBridge,
} from "./game/furniture-place";
import {
  closeFurnitureItemView,
  openFurnitureItemView,
  refreshFurniturePreviews,
  stopFurniturePreviews,
} from "./game/furniture-preview";
import {
  openDiceRollUi,
  setCasinoUiBridge,
} from "./game/casino-ui";
import { setLotteryUiBridge } from "./game/lottery-ui";
import { KAYKIT_PROP_CATALOG, propById } from "./content/kaykit-assets";
import {
  FURNITURE_BY_ID,
  FURNITURE_CATALOG,
  HOME_LOT_LABEL,
  addFurnitureToInv,
  furnitureLabel,
  homeAreaIdForOwner,
  isPlayerHomeArea,
  removeFurnitureFromInv,
  type PlayerHomeSave,
} from "./content/housing";
import { isDiceFurniItem, isHopTileItem, SILVER_BLOCK_SHOP } from "./content/home-chests";
import { grantRussellRareOrbitPets } from "./content/russell-grants";
import {
  buyFromShop,
  buyPipConsignment,
  handleAreaQuestVisit,
  handleEnemyDefeated,
  notePvpQuestVictory,
  interact,
  sellAllOfItem,
  sellInventorySlot,
  sellItemAcrossSlots,
  setOpenBankHandler,
  setOpenDepositHandler,
  setOpenShopHandler,
  setIntroSplatHandler,
  setOpenCraftHandler,
  setOpenCookHandler,
  setOpenSmeltHandler,
  setOpenKnifeHandler,
  setOpenEvolveHandler,
  setOpenSpliceHandler,
  setOpenAltarHandler,
  setOpenFarmPatchHandler,
  setOpenAdventHandler,
  setOpenHousingDoorHandler,
  setOpenHatchHandler,
  setOpenDialogueHandler,
  setOpenMakeoverHandler,
  setOnFamiliarBagped,
  setChroniclerAuthUser,
  setDuelForfeitHandler,
} from "./game/actions";
import { ENCOUNTERS_ENABLED, GameSession } from "./game/session";
import { BattleStage, resolveBattleArena } from "./game/battle-stage";
import { MakeoverStage } from "./game/makeover-stage";
import {
  PvpDuelController,
  buildDuelRulesHtml,
  canChallengeHere,
  claimStakeToBank,
  claimStakeToInventory,
  type ActiveDuel,
  type DuelStakeResult,
} from "./game/pvp-duel";
import {
  buildDuelCombatProfile,
  rollPvpMagicDamage,
  rollPvpMeleeDamage,
  rollPvpRangedDamage,
  type DuelCombatProfile,
} from "./game/pvp-combat";
import { isGameAdmin } from "./content/admins";
import { formatGridCell } from "./content/map-grid";
import {
  TradeController,
  TRADE_SLOTS,
  TRADE_GOLD_ID,
  TRADE_SILVER_ID,
  formatTradeOffer,
  type ActiveTrade,
  type TradeOfferSlot,
} from "./game/trade";
import type { DuelRuleKey, DuelStakeSlot } from "./content/pvp";
import {
  DUEL_STAKE_GOLD_ID,
  DUEL_STAKE_SILVER_ID,
  equipmentWithoutDisabledSlots,
  formatDuelRules,
  PVP_AREA_ID,
  PVP_ENCOUNTER_REACH,
} from "./content/pvp";
import { EvolveStage } from "./game/evolve-stage";
import { HatchStage } from "./game/hatch-stage";
import { SpliceStage } from "./game/splice-stage";
import { getSfxVolume, setSfxVolume, sfx } from "./game/sfx";
import {
  defaultFpsForAuto,
  effectiveGraphicsTier,
  getFpsCapPref,
  getGraphicsQualityPref,
  beginRemoteCapSoftStart,
  graphicsProfile,
  isMobileDevice,
  normalizeFpsCapPref,
  normalizeGraphicsQuality,
  setFpsCapPref,
  setGraphicsQualityPref,
  type FpsCapPref,
  type GraphicsQuality,
} from "./game/graphics-quality";
import { familiarBlastVisualMs } from "./game/familiar-blast-fx";
import { Minimap } from "./game/minimap";
import {
  areaInstanceIdForEntrance,
  normalizeZoneTemplate,
  probeCollisionsAt,
  type WorldNode,
} from "./content/world";
import { enemyCombatLevel, enemyDisplayName, suggestedEnemyStats } from "./content/combat-level";
import {
  DROP_TABLE_CATALOG,
  chanceToOneIn,
  dropTableById,
  dropTableLabel,
  inferredDropTableId,
  isDropTableId,
  parseDropOneIn,
  parseExtraDrops,
  type DropTableId,
  type ExtraDropSpec,
} from "./content/drops";
import * as api from "./net/api";
import { WorldPresence } from "./net/presence";
import { authSplashMarkup, startAuthSceneCycle } from "./ui/auth-splash";
import {
  ensurePlaying,
  getActiveMusicTrack,
  isMusicMuted,
  kickMusicAfterSpawn,
  setMusicMuted,
  setMusicTrack,
  unlockMusicFromGesture,
} from "./audio/bgm";
import {
  MUSIC_TRACKS,
  isMusicTrackId,
  trackForArea,
  type MusicTrackId,
} from "./content/music-tracks";
import {
  EDITOR_PALETTE,
  downloadLayout,
  loadLayoutFromStorage,
  saveLayoutToStorage,
  toPlayerPublishLayout,
  type MapLayout,
} from "./content/map-layout";
import { WEATHER_ZONE_ORDER, WEATHER_ZONES, type WeatherZoneId } from "./content/weather";
import { MULTI_COMBAT_DEFAULT_RADIUS } from "./content/multi-combat";
import { XP_ZONE_DEFAULT_MULT, XP_ZONE_DEFAULT_RADIUS } from "./content/xp-zone";
import {
  mergePublishedWeaponPoses,
  setWeaponPosePersistHandler,
} from "./game/weapon-pose-editor";

const MOB_ELEMENT_ORDER: ElementId[] = ["fire", "water", "earth", "electric", "ghost", "rock"];
let mobTypePop: HTMLDivElement | null = null;

const app = document.getElementById("app")!;

/** Block the OS/browser RMB menu in-game; keep it for real text fields. */
document.addEventListener(
  "contextmenu",
  (e) => {
    const t = e.target;
    if (!(t instanceof Element)) {
      e.preventDefault();
      return;
    }
    if (t.closest("input, textarea, select, [contenteditable='true'], a[href]")) return;
    e.preventDefault();
  },
  true
);

/** Mobile long-press must not highlight HUD / world labels as selected text. */
document.addEventListener(
  "selectstart",
  (e) => {
    const t = e.target;
    if (t instanceof Element && t.closest("input, textarea, select, [contenteditable='true']")) {
      return;
    }
    e.preventDefault();
  },
  true
);

app.innerHTML = `
  <div id="auth">
    ${authSplashMarkup()}
    <div class="auth-shell">
      <header class="auth-brand">
        <img class="auth-logo" src="/icons/logo-orb.png" alt="" width="96" height="96" />
        <div class="auth-brand-text">
          <p class="auth-brand-mark">Gaslamp and the Orbs</p>
          <p class="auth-brand-sub">Adventure as Gaslamp! Can you collect all the Orbs?</p>
        </div>
      </header>
      <form class="auth-card" id="auth-form">
        <p class="tag">Pick a world, then enter the gaslit city.</p>
        <div class="map-mode-pick" role="group" aria-label="World">
          <button type="button" class="map-mode-btn active" data-mode="player" id="mode-player">
            <strong>Player World</strong>
            <span>Create account · starter kit · no free shop</span>
          </button>
          <button type="button" class="map-mode-btn" data-mode="dev" id="mode-dev">
            <strong>Dev World</strong>
            <span>Full sandbox · password lock</span>
          </button>
        </div>
        <label for="username">Username</label>
        <input id="username" name="username" autocomplete="username" required />
        <div id="auth-email-wrap">
          <label for="email">Email <span class="muted">(sign-up)</span></label>
          <input id="email" name="email" type="email" autocomplete="email" />
        </div>
        <label for="password">Password</label>
        <input id="password" name="password" type="password" autocomplete="current-password" required />
        <div id="auth-devkey-wrap" hidden>
          <label for="devkey">Dev key</label>
          <input id="devkey" name="devkey" type="password" autocomplete="off" />
        </div>
        <div class="auth-opts" role="group" aria-label="Login options">
          <label class="auth-check"><input type="checkbox" id="auth-remember" /> Remember me</label>
        </div>
        <div class="auth-actions">
          <button type="submit" class="primary" id="btn-login">Log in</button>
          <button type="button" id="btn-signup">Create account</button>
        </div>
        <button type="button" class="auth-guest-btn" id="btn-guest">Play demo (30 min)</button>
        <div class="auth-error" id="auth-error"></div>
        <p class="auth-hint" id="auth-hint">New here? Create an account — you start with 50 coins, an axe, and a pickaxe. Demo skips the ◉50 silver until you register.</p>
        <p class="auth-online" id="auth-online" aria-live="polite">Players online: …</p>
      </form>
      <section class="auth-hiscores" id="auth-hiscores" aria-label="Hiscores">
        <div class="auth-hiscores-head">
          <h2>Hiscores</h2>
          <p>Player world ranks · 6h+ playtime required</p>
        </div>
        <div class="auth-hiscores-skills" id="auth-hiscores-skills" role="tablist" aria-label="Hiscore skill"></div>
        <ol class="auth-hiscores-list" id="auth-hiscores-list">
          <li class="auth-hiscores-empty">Loading ranks…</li>
        </ol>
      </section>
    </div>
    <div id="auth-ad" class="gaslamp-ad-wrap" hidden></div>
    <button type="button" class="auth-mute" id="auth-mute" title="Toggle music" aria-pressed="false">♪</button>
  </div>
  <div id="game">
    <div id="viewport"></div>
    <div id="mobile-cam" class="mobile-cam" hidden>
      <button type="button" class="mobile-cam-btn" id="cam-zoom-in" title="Zoom in">+</button>
      <button type="button" class="mobile-cam-btn" id="cam-zoom-out" title="Zoom out">−</button>
      <p class="mobile-cam-hint">2 fingers: look · pinch: zoom</p>
    </div>
    <div id="mobile-rotate" class="mobile-rotate" hidden>
      <button type="button" class="mobile-cam-btn mobile-rotate-btn" id="cam-rotate" title="Hold and drag to look around">⟳</button>
      <p class="mobile-cam-hint">Hold · drag</p>
    </div>
    <div id="battle-screen" class="battle-screen" hidden>
      <div class="battle-backdrop"></div>
      <div class="battle-stage" id="battle-stage-host">
        <div class="battle-hud-overlay">
          <div class="battle-hud-card ally-card">
            <div class="battle-name" id="battle-player-name">You</div>
            <div class="hp-track"><div class="hp-fill ally" id="battle-player-hp"></div></div>
            <div class="hp-text" id="battle-player-hp-text">10/10</div>
            <div class="battle-pet-label" id="battle-pet-name">Light Orb</div>
            <button type="button" class="battle-special-btn" id="battle-special" title="Familiar special">
              <span class="battle-special-title">Special</span>
              <div class="orb-recharge" title="Familiar recharge">
                <div class="orb-recharge-fill" id="orb-recharge-fill"></div>
              </div>
              <div class="orb-recharge-label" id="orb-recharge-label">Ready</div>
            </button>
          </div>
          <div class="battle-hud-card foe-card">
            <div class="battle-name" id="battle-enemy-name">Enemy</div>
            <div class="hp-track"><div class="hp-fill foe" id="battle-enemy-hp"></div></div>
            <div class="hp-text" id="battle-enemy-hp-text">—</div>
          </div>
        </div>
      </div>
      <div class="battle-footer">
        <div class="battle-feed" id="battle-feed" aria-live="polite"></div>
        <div class="battle-actions">
          <button type="button" id="battle-flee">Flee</button>
        </div>
      </div>
      <div id="battle-splat-layer" class="battle-splat-layer"></div>
    </div>
    <div class="hover-label" id="hover-label"></div>
    <div id="splat-layer"></div>
    <div id="chat-head-bubble" class="chat-head-bubble" hidden></div>
    <div id="remote-chat-bubbles" aria-hidden="true"></div>
    <div id="world-float-hud" class="world-float-hud" hidden>
      <div class="float-bar float-player" id="float-player" hidden>
        <div class="float-label" id="float-player-label">You</div>
        <div class="hp-track"><div class="hp-fill ally" id="float-player-hp"></div></div>
        <div class="hp-text" id="float-player-hp-text">10/10</div>
      </div>
      <div class="float-bar float-enemy" id="float-enemy" hidden>
        <div class="float-label" id="float-enemy-label">Enemy</div>
        <div class="hp-track"><div class="hp-fill foe" id="float-enemy-hp"></div></div>
        <div class="hp-text" id="float-enemy-hp-text">—</div>
      </div>
      <button type="button" class="float-bar float-special" id="float-special" hidden title="Familiar special">
        <div class="float-label" id="float-special-label">Special</div>
        <div class="orb-recharge">
          <div class="orb-recharge-fill" id="wch-orb-fill"></div>
        </div>
        <div class="orb-recharge-label" id="wch-orb-label">Ready</div>
      </button>
    </div>
    <button type="button" id="xp-bar" class="xp-bar" title="Click to toggle XP drops">
      <div class="xp-bar-head">
        <span class="xp-bar-title">XP</span>
        <span id="xp-bar-state" class="xp-bar-state">ON</span>
      </div>
      <div id="xp-drops" class="xp-drops" aria-live="polite"></div>
    </button>
    <div id="ctx-menu" class="ctx-menu" hidden></div>
    <div id="item-stat-tip" class="item-stat-tip" hidden></div>
    <div id="skill-flash" class="skill-flash" hidden>▲</div>
    <div id="level-congrats" class="level-congrats" hidden></div>
    <div id="modal-root"></div>
    <div id="qty-root"></div>
    <div class="hud">
      <div class="topbar" id="game-topbar">
        <button type="button" class="topbar-min-btn" id="btn-topbar-min" title="Minimise / maximise Gaslamp bar">−</button>
        <div class="brand">Gaslamp and the Orbs</div>
        <div class="statline">
          <span>HP <strong id="hp">10/10</strong></span>
          <span class="gold-stat"><img class="coin-icon" src="/icons/coins.png" alt="" /><strong id="gold">0</strong></span>
          <span class="gold-stat silver-stat"><img class="coin-icon" src="/icons/silver-coins.png" alt="" /><strong id="silver">0</strong></span>
          <span id="style-label"></span>
          <span id="combat-status" class="combat-status" hidden></span>
          <span id="boost-status" class="boost-status" hidden></span>
          <span id="weather-status" class="weather-status" hidden></span>
          <span id="user-label"></span>
        </div>
        <div class="topbar-actions">
          <button type="button" class="game-mute" id="game-mute" title="Toggle music" aria-pressed="false">♪</button>
          <button type="button" id="btn-ui-lock" class="ui-lock-btn" title="Unlock to drag UI boxes around">Arrange</button>
          <button type="button" id="btn-logout">Log out</button>
        </div>
      </div>
      <div id="world-update-banner" class="world-update-banner" hidden aria-live="assertive"></div>
      <div class="left-stack">
        <div id="minimap-host" class="minimap-host"></div>
      </div>
      <div class="right-dock">
        <div class="tab-bar" id="tab-bar" role="tablist">
          <button type="button" class="tab-btn tab-icon-btn active" data-tab="inv" role="tab" title="Inventory"><img class="tab-icon" src="/icons/tab-inv.png" alt="Inventory" /></button>
          <button type="button" class="tab-btn tab-total-btn" data-tab="skills" role="tab" title="Skills — combat level (opens total)">
            <span class="tab-total-label">Total</span>
            <strong id="dock-total-level">13</strong>
            <span class="tab-combat-label">Combat</span>
            <strong id="dock-combat-level">3</strong>
          </button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="worn" role="tab" title="Worn"><img class="tab-icon" src="/icons/tab-worn.png" alt="Worn" /></button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="quests" role="tab" title="Quests"><img class="tab-icon" src="/icons/tab-quests.png" alt="Quests" /></button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="pets" role="tab" title="Familiars"><img class="tab-icon" src="/icons/tab-familiars.png" alt="Familiars" /></button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="magic" role="tab" title="Magic"><img class="tab-icon" src="/icons/tab-magic.png" alt="Magic" /></button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="research" role="tab" title="Research"><img class="tab-icon" src="/icons/magic-book.png" alt="Research" /></button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="styles" role="tab" title="Combat"><img class="tab-icon" src="/icons/tab-combat.png" alt="Combat" /></button>
          <button type="button" class="tab-btn tab-emote-btn" data-tab="emotes" role="tab" title="Emotes">Emotes</button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="home" role="tab" title="Home"><img class="tab-icon" src="/icons/tab-home.svg" alt="Home" /></button>
          <button type="button" class="tab-btn tab-icon-btn" data-tab="settings" role="tab" title="Settings"><img class="tab-icon" src="/icons/tab-settings.png" alt="Settings" /></button>
          <button type="button" class="tab-btn tab-icon-btn tab-friends-btn" data-tab="friends" role="tab" title="Friends"><span class="tab-friends-face" aria-hidden="true">☺</span></button>
          <button type="button" class="tab-btn tab-icon-btn tab-inbox-btn" data-tab="inbox" role="tab" title="Inbox"><span class="tab-inbox-face" aria-hidden="true">✉</span></button>
          <button type="button" class="tab-btn tab-chat-btn" id="tab-chat-btn" data-chat-dock="1" role="button" title="Open chat" hidden>CHAT</button>
        </div>
        <div class="tab-panel" id="tab-panel" role="tabpanel"></div>
        <div class="dock-money-col" id="dock-money-col">
          <div class="dock-money-pouches" id="dock-money-pouches">
            <div class="dock-money-row">
              <strong class="dock-money-amt" id="dock-gold" hidden>0</strong>
              <button type="button" class="dock-money" id="dock-money-gold" title="Coins — right-click show/hide amount">
                <img class="dock-money-icon" src="/icons/coins.png" alt="" />
              </button>
            </div>
            <div class="dock-money-row">
              <strong class="dock-money-amt dock-money-amt-silver" id="dock-silver" hidden>0</strong>
              <button type="button" class="dock-money dock-money-silver" id="dock-money-silver" title="Silver — right-click show/hide amount · click for pocket">
                <img class="dock-money-icon" src="/icons/silver-coins.png" alt="" />
              </button>
            </div>
          </div>
          <button
            type="button"
            class="dock-collapse-btn"
            id="dock-collapse-btn"
            title="Hide / show menu tabs"
            aria-label="Collapse menus"
            hidden
          >
            ◀
          </button>
          <button
            type="button"
            class="dock-flee-btn"
            id="dock-flee"
            title="Flee combat"
            hidden
            aria-label="Flee"
          >
            ✕
          </button>
          <button
            type="button"
            class="dock-quick-eat"
            id="dock-quick-eat"
            title="Eat cooked minnow"
            hidden
          >
            <img class="dock-money-icon" src="/icons/cooked_minnow.png" alt="" onerror="this.style.display='none'; this.nextElementSibling&&(this.nextElementSibling.hidden=false)" />
            <span class="dock-quick-eat-fallback" hidden>🐟</span>
          </button>
        </div>
      </div>
      <div class="bottom-strip" id="bottom-strip">
        <div class="info-feed" id="info-feed" aria-live="polite"></div>
        <form class="chat-form" id="chat-form">
          <input id="chat-input" maxlength="240" placeholder="Chat or read game messages below…" autocomplete="off" />
          <button type="submit" class="primary">Send</button>
        </form>
        <div class="chat-toolbar">
          <button type="button" class="bank-action active" data-chat-channel="public" id="chat-ch-public">Public</button>
          <button type="button" class="bank-action" data-chat-channel="private" id="chat-ch-private">Private</button>
          <button type="button" class="bank-action" id="chat-toggle-size" title="Minimise / maximise chat">Minimise</button>
          <span class="live-player-count" id="live-player-count" aria-live="polite">Players online: 1</span>
          <span class="guest-demo-timer" id="guest-demo-timer" hidden aria-live="polite"></span>
        </div>
      </div>
      <div id="pm-toast-host"></div>
    </div>
  </div>
`;

type SideTab =
  | "inv"
  | "skills"
  | "worn"
  | "quests"
  | "pets"
  | "magic"
  | "research"
  | "styles"
  | "emotes"
  | "home"
  | "settings"
  | "friends"
  | "inbox";

type ChatChannel = "public" | "private" | "all";
let chatChannel: ChatChannel = "public";
let chatMinimized = localStorage.getItem("va_chat_min") === "1";
let minimapMinimized = localStorage.getItem("va_map_min") === "1";
let whisperTarget: string | null = null;
/** Usernames currently online in this presence room (lowercased). */
const onlineFriendNames = new Set<string>();
const onlineIdToName = new Map<string, string>();
type MailLetter = {
  id: string;
  from: string;
  body: string;
  createdAt: number;
  read?: boolean;
  giftCoins?: number;
  giftSilver?: number;
  giftClaimed?: boolean;
};
let mailCache: MailLetter[] = [];
let mailUnread = 0;

function formatPlayersOnline(count: number, names?: string[]): string {
  const n = Math.max(0, Math.floor(count));
  const list = (names ?? []).map((s) => String(s || "").trim()).filter(Boolean);
  const head = n === 1 ? "1 player online" : `${n} players online`;
  if (!list.length) return head;
  const shown = list.slice(0, 6);
  const extra = list.length > shown.length ? ` +${list.length - shown.length}` : "";
  return `${head} — ${shown.join(", ")}${extra}`;
}

/** Self + remotes currently in this presence room. */
function livePresenceCount(): number {
  return 1 + onlineIdToName.size;
}

function setLivePlayerCount(count: number) {
  const label = formatPlayersOnline(count);
  const inGame = document.getElementById("live-player-count");
  if (inGame) inGame.textContent = label;
  const onAuth = document.getElementById("auth-online");
  if (onAuth) onAuth.textContent = label;
}

function refreshLivePlayerCountFromPresence() {
  setLivePlayerCount(livePresenceCount());
}

let authOnlineTimer = 0;

async function fetchPublicOnline(): Promise<{ count: number; names: string[] } | null> {
  try {
    const res = await fetch("/api/world/online", { credentials: "omit", cache: "no-store" });
    if (!res.ok) return null;
    const data = (await res.json()) as { count?: number; names?: string[] };
    const names = Array.isArray(data.names)
      ? data.names.map((n) => String(n || "").trim()).filter(Boolean)
      : [];
    const count = Math.max(0, Math.floor(Number(data.count) || names.length || 0));
    return { count, names };
  } catch {
    return null;
  }
}

function startAuthOnlinePoll() {
  if (authOnlineTimer) window.clearInterval(authOnlineTimer);
  const tick = async () => {
    const info = await fetchPublicOnline();
    if (!info) return;
    const el = document.getElementById("auth-online");
    if (el) el.textContent = formatPlayersOnline(info.count, info.names);
  };
  void tick();
  authOnlineTimer = window.setInterval(() => void tick(), 8_000);
}

function stopAuthOnlinePoll() {
  if (authOnlineTimer) window.clearInterval(authOnlineTimer);
  authOnlineTimer = 0;
}

type HiscoreEntry = {
  rank: number;
  username: string;
  level: number;
  xp: number;
  combat: number;
  totalLevel: number;
};

const HISCORE_TABS: { id: string; label: string }[] = [
  { id: "overall", label: "Overall" },
  { id: "combat", label: "Combat" },
  ...SKILL_IDS.map((id) => ({ id, label: SKILL_LABELS[id] })),
];

let authHiscoreSkill = "overall";
let authHiscoreTimer = 0;

function hiscoreLevelLabel(skill: string, entry: HiscoreEntry): string {
  if (skill === "overall") return `Total ${entry.level}`;
  if (skill === "combat") return `Combat ${entry.level}`;
  return `Lv ${entry.level}`;
}

function renderAuthHiscoreTabs() {
  const host = document.getElementById("auth-hiscores-skills");
  if (!host) return;
  host.innerHTML = HISCORE_TABS.map(
    (t) =>
      `<button type="button" class="auth-hiscore-tab${t.id === authHiscoreSkill ? " active" : ""}" data-skill="${t.id}" role="tab" aria-selected="${t.id === authHiscoreSkill ? "true" : "false"}">${t.label}</button>`
  ).join("");
  host.querySelectorAll<HTMLButtonElement>(".auth-hiscore-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const skill = btn.dataset.skill || "overall";
      if (skill === authHiscoreSkill) return;
      authHiscoreSkill = skill;
      renderAuthHiscoreTabs();
      void loadAuthHiscores();
    });
  });
}

function renderAuthHiscores(entries: HiscoreEntry[], skill: string) {
  const list = document.getElementById("auth-hiscores-list");
  if (!list) return;
  if (!entries.length) {
    list.innerHTML = `<li class="auth-hiscores-empty">No ranked adventurers yet — be the first.</li>`;
    return;
  }
  list.innerHTML = entries
    .map((e) => {
      const sub =
        skill === "overall"
          ? `Combat ${e.combat}`
          : skill === "combat"
            ? `Total ${e.totalLevel}`
            : `XP ${e.xp.toLocaleString()}`;
      return `<li>
        <span class="auth-hiscore-rank">${e.rank}</span>
        <span class="auth-hiscore-name">${escapeHtml(e.username)}</span>
        <span class="auth-hiscore-score">
          <strong>${hiscoreLevelLabel(skill, e)}</strong>
          <em>${sub}</em>
        </span>
      </li>`;
    })
    .join("");
}

async function loadAuthHiscores() {
  const list = document.getElementById("auth-hiscores-list");
  try {
    const res = await fetch(
      `/api/hiscores?skill=${encodeURIComponent(authHiscoreSkill)}&limit=25`,
      { credentials: "omit", cache: "no-store" }
    );
    if (!res.ok) throw new Error("hiscores failed");
    const data = (await res.json()) as { entries?: HiscoreEntry[]; skill?: string };
    renderAuthHiscores(Array.isArray(data.entries) ? data.entries : [], data.skill || authHiscoreSkill);
  } catch {
    if (list) list.innerHTML = `<li class="auth-hiscores-empty">Hiscores unavailable right now.</li>`;
  }
}

function startAuthHiscoresPoll() {
  renderAuthHiscoreTabs();
  if (authHiscoreTimer) window.clearInterval(authHiscoreTimer);
  void loadAuthHiscores();
  authHiscoreTimer = window.setInterval(() => void loadAuthHiscores(), 60_000);
}

function stopAuthHiscoresPoll() {
  if (authHiscoreTimer) window.clearInterval(authHiscoreTimer);
  authHiscoreTimer = 0;
}

let guestTimerId = 0;
let guestClaimModalOpen = false;

function stopGuestDemoTimer() {
  if (guestTimerId) window.clearInterval(guestTimerId);
  guestTimerId = 0;
  const el = document.getElementById("guest-demo-timer");
  if (el) {
    el.hidden = true;
    el.textContent = "";
    el.classList.remove("is-urgent");
  }
}

function formatGuestRemaining(ms: number): string {
  const sec = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function syncGuestDemoTimer() {
  const el = document.getElementById("guest-demo-timer");
  if (!el || !state || !isGuestDemoSave(state.save)) {
    stopGuestDemoTimer();
    return;
  }
  const until = Math.max(0, Math.floor(Number(state.save.guestExpiresAt) || 0));
  const left = until - Date.now();
  el.hidden = false;
  if (left <= 0) {
    el.textContent = "Demo ended — create account";
    el.classList.add("is-urgent");
    openGuestClaimModal(true);
    return;
  }
  el.textContent = `Demo ${formatGuestRemaining(left)} · claim for ◉${GUEST_CLAIM_SILVER}`;
  el.classList.toggle("is-urgent", left <= 5 * 60 * 1000);
}

function startGuestDemoTimer() {
  stopGuestDemoTimer();
  if (!state || !isGuestDemoSave(state.save)) return;
  syncGuestDemoTimer();
  guestTimerId = window.setInterval(() => syncGuestDemoTimer(), 1000);
}

function openGuestClaimModal(forced = false) {
  if (!state || !isGuestDemoSave(state.save)) return;
  if (guestClaimModalOpen && !forced) return;
  guestClaimModalOpen = true;
  const expired = forced || guestDemoExpired(state.save);
  openModal(
    expired ? "Demo finished" : "Keep your progress",
    `<div class="tutorial-body guest-claim-body">
      <p>${
        expired
          ? `Your 30-minute demo is over. Create a username and password to continue — you'll get <strong>◉${GUEST_CLAIM_SILVER} silver</strong>.`
          : `Playing as a guest (no starter silver). Create details anytime to lock in your progress and claim <strong>◉${GUEST_CLAIM_SILVER} silver</strong>.`
      }</p>
      <label for="guest-claim-user">Username</label>
      <input id="guest-claim-user" autocomplete="username" maxlength="24" />
      <label for="guest-claim-email">Email</label>
      <input id="guest-claim-email" type="email" autocomplete="email" />
      <label for="guest-claim-pass">Password (8+)</label>
      <input id="guest-claim-pass" type="password" autocomplete="new-password" />
      <div class="auth-error" id="guest-claim-error"></div>
      <div class="guest-claim-actions">
        <button type="button" class="primary" id="guest-claim-submit">Create account · ◉${GUEST_CLAIM_SILVER}</button>
        ${expired ? "" : `<button type="button" class="bank-action" id="guest-claim-later">Keep demoing</button>`}
      </div>
    </div>`,
    "panel"
  );
  const err = document.getElementById("guest-claim-error");
  document.getElementById("guest-claim-later")?.addEventListener("click", () => {
    guestClaimModalOpen = false;
    closeModal();
  });
  document.getElementById("guest-claim-submit")?.addEventListener("click", async () => {
    const username = (document.getElementById("guest-claim-user") as HTMLInputElement | null)?.value.trim() || "";
    const email = (document.getElementById("guest-claim-email") as HTMLInputElement | null)?.value.trim() || "";
    const password = (document.getElementById("guest-claim-pass") as HTMLInputElement | null)?.value || "";
    if (err) err.textContent = "";
    try {
      const result = await api.claimGuestAccount(username, email, password);
      if (state) {
        state.save = result.save;
        state.mark();
      }
      user = result.user;
      setChroniclerAuthUser(result.user);
      document.getElementById("user-label")!.textContent = result.user.username;
      guestClaimModalOpen = false;
      stopGuestDemoTimer();
      closeModal();
      pushLog(`Account created — +◉${result.silverGranted ?? GUEST_CLAIM_SILVER} silver. Welcome, ${result.user.username}!`);
      renderHud();
      void persist(true);
    } catch (e) {
      if (err) err.textContent = (e as Error).message || "Could not create account.";
    }
  });
}

function noteOnlinePlayer(id: string, username: string) {
  const key = username.toLowerCase();
  const prev = onlineIdToName.get(id);
  if (prev?.toLowerCase() === key && onlineFriendNames.has(key)) {
    refreshLivePlayerCountFromPresence();
    return;
  }
  if (prev) onlineFriendNames.delete(prev.toLowerCase());
  onlineIdToName.set(id, username);
  if (username) onlineFriendNames.add(key);
  refreshLivePlayerCountFromPresence();
  if (activeTab === "friends") {
    lastTabFingerprint = "";
    renderTabContent();
  }
}

function noteOfflinePlayer(id: string) {
  const name = onlineIdToName.get(id);
  if (!onlineIdToName.has(id)) return;
  onlineIdToName.delete(id);
  if (name) onlineFriendNames.delete(name.toLowerCase());
  refreshLivePlayerCountFromPresence();
  if (activeTab === "friends") {
    lastTabFingerprint = "";
    renderTabContent();
  }
}

function syncInboxBadge() {
  const btn = document.querySelector(".tab-inbox-btn") as HTMLElement | null;
  if (!btn) return;
  btn.dataset.unread = mailUnread > 0 ? String(mailUnread) : "";
  const who = user?.username?.trim() || "";
  if (who) btn.dataset.player = who;
  else delete btn.dataset.player;
  const face = btn.querySelector(".tab-inbox-face") as HTMLElement | null;
  if (face) {
    face.innerHTML = who
      ? `<span class="tab-inbox-glyph" aria-hidden="true">✉</span><span class="tab-inbox-name">${escapeHtml(who)}</span>`
      : `<span class="tab-inbox-glyph" aria-hidden="true">✉</span>`;
  }
  btn.title = who
    ? mailUnread > 0
      ? `${who}'s inbox (${mailUnread} unread)`
      : `${who}'s inbox`
    : mailUnread > 0
      ? `Inbox (${mailUnread} unread)`
      : "Inbox";
}

async function refreshMail() {
  try {
    const res = await api.fetchMail();
    mailCache = (res.mail ?? []).map((m) => ({
      id: m.id,
      from: m.from,
      body: m.body,
      createdAt: m.createdAt,
      read: !!m.read,
      giftCoins: Math.max(0, Math.floor(Number(m.giftCoins) || 0)),
      giftSilver: Math.max(0, Math.floor(Number(m.giftSilver) || 0)),
      giftClaimed: !!m.giftClaimed,
    }));
    mailUnread = res.unread ?? mailCache.filter((m) => !m.read).length;
    syncInboxBadge();
    if (activeTab === "inbox" || activeTab === "friends") {
      lastTabFingerprint = "";
      renderTabContent();
    }
  } catch {
    /* offline / first boot */
  }
}

function openLeaveLetterUi(toName: string) {
  const coins = state ? Math.max(0, Math.floor(Number(state.save.gold) || 0)) : 0;
  const silver = state ? Math.max(0, Math.floor(Number(state.save.silver) || 0)) : 0;
  openModal(
    `Letter to ${toName}`,
    `<p class="muted" style="margin:0 0 8px">Leave a letter — optionally enclose coins or silver from your pouches.</p>
     <textarea id="letter-body" maxlength="400" rows="4" placeholder="Write a short letter…" style="width:100%;box-sizing:border-box;padding:8px"></textarea>
     <div class="letter-gift-row" style="display:flex;flex-wrap:wrap;gap:10px;margin-top:10px;align-items:end">
       <label style="display:flex;flex-direction:column;gap:4px;font-size:0.78rem">
         <span>Gift coins <span class="muted">(have ${coins})</span></span>
         <input type="number" id="letter-gift-coins" min="0" max="${coins}" step="1" value="0" style="width:6.5rem;padding:6px 8px" />
       </label>
       <label style="display:flex;flex-direction:column;gap:4px;font-size:0.78rem">
         <span>Gift silver <span class="muted">(have ${silver})</span></span>
         <input type="number" id="letter-gift-silver" min="0" max="${silver}" step="1" value="0" style="width:6.5rem;padding:6px 8px" />
       </label>
     </div>
     <div style="display:flex;gap:8px;margin-top:10px">
       <button type="button" class="primary" id="letter-send">Send letter</button>
       <button type="button" class="bank-action" id="letter-cancel">Cancel</button>
     </div>`
  );
  document.getElementById("letter-cancel")?.addEventListener("click", () => closeModal());
  document.getElementById("letter-send")?.addEventListener("click", async () => {
    const body = String(
      (document.getElementById("letter-body") as HTMLTextAreaElement | null)?.value ?? ""
    ).trim();
    const giftCoins = Math.max(
      0,
      Math.floor(Number((document.getElementById("letter-gift-coins") as HTMLInputElement | null)?.value) || 0)
    );
    const giftSilver = Math.max(
      0,
      Math.floor(Number((document.getElementById("letter-gift-silver") as HTMLInputElement | null)?.value) || 0)
    );
    if (!body && giftCoins <= 0 && giftSilver <= 0) {
      pushLog("Write a letter or enclose a gift.");
      return;
    }
    if (state && giftCoins > state.save.gold) {
      pushLog(`You only have ${state.save.gold} coins.`);
      return;
    }
    if (state && giftSilver > (state.save.silver ?? 0)) {
      pushLog(`You only have ${state.save.silver ?? 0} silver.`);
      return;
    }
    try {
      await api.sendMail(toName, body, { giftCoins, giftSilver });
      if (state && (giftCoins > 0 || giftSilver > 0)) {
        state.save.gold = Math.max(0, Math.floor(Number(state.save.gold) || 0) - giftCoins);
        state.save.silver = Math.max(0, Math.floor(Number(state.save.silver) || 0) - giftSilver);
        state.mark();
        renderHud();
      }
      const giftBits = [
        giftCoins > 0 ? `${giftCoins} coins` : "",
        giftSilver > 0 ? `${giftSilver} silver` : "",
      ].filter(Boolean);
      pushLog(
        giftBits.length
          ? `Letter left for ${toName} with ${giftBits.join(" + ")}.`
          : `Letter left for ${toName}.`
      );
      closeModal();
    } catch (err) {
      pushLog(err instanceof Error ? err.message : "Could not send letter.");
    }
  });
}
const privateChatLog: { from: string; text: string; at: number }[] = [];

const DEV_GATE_KEY = "victorian";
const MAP_MODE_KEY = "va_map_mode";
type AuthMapMode = "player" | "dev";
let authMapMode: AuthMapMode = (localStorage.getItem(MAP_MODE_KEY) as AuthMapMode) || "player";

const authEl = document.getElementById("auth")!;
const gameEl = document.getElementById("game")!;
const authError = document.getElementById("auth-error")!;
const infoFeed = document.getElementById("info-feed")!;
const ctxMenu = document.getElementById("ctx-menu")!;
const itemStatTip = document.getElementById("item-stat-tip")!;
const splatLayer = document.getElementById("splat-layer")!;
const modalRoot = document.getElementById("modal-root")!;
const skillFlash = document.getElementById("skill-flash")!;
const levelCongrats = document.getElementById("level-congrats")!;
const tabPanel = document.getElementById("tab-panel")!;

let state: GameState | null = null;
let world: World3D | null = null;
let session: GameSession | null = null;
let user: AuthUser | null = null;
let battleStage: BattleStage | null = null;
/** Locked for the fight so multi-pet orbs don't re-roll every HUD sync. */
let encounterFamiliarPick: ReturnType<typeof pickEncounterFamiliar> | null = null;
let evolveStage: EvolveStage | null = null;
let hatchStage: HatchStage | null = null;
let spliceStage: SpliceStage | null = null;
let spliceSlotA: string | null = null;
let spliceSlotB: string | null = null;
let minimap: Minimap | null = null;
let saveTimer = 0;
let lastUi = 0;
let chatAfter = 0;
let chatTimer = 0;
let presence: WorldPresence | null = null;
let presenceTimer = 0;
/** Prevent double UPDATE countdowns. */
let worldUpdatePending = false;
/** Generation token so cancelled countdowns don't still reload players. */
let worldUpdateGen = 0;
let worldUpdateTickTimer = 0;
let worldUpdatePublishTimer = 0;
let worldUpdateBackupTimer = 0;
let worldUpdateBtn: HTMLButtonElement | null = null;
let worldReloadTimer = 0;
let boostHudTimer = 0;
/** Solo encounter locks — nodeId → holder presence id. */
const encounterLocks = new Map<string, string>();
let pvp: PvpDuelController | null = null;
let trade: TradeController | null = null;
let pvpBanner: HTMLDivElement | null = null;
/** Next wall-clock time local player may land a PvP hit (weapon tick gate). */
let pvpNextHitAt = 0;
/** Auto-attack engagement (like mob combat) during an active duel. */
let pvpFighting = false;
/** Social / PVP follow — trail behind another player. */
let followTarget: { id: string; name: string } | null = null;
let followAt = 0;
/** True while tick issues a follow walkTo (don't cancel follow on that intent). */
let followWalkSilent = false;
/** How far behind the leader to stand. */
const PLAYER_FOLLOW_DIST = 1.55;
/** Logout clicked during combat — runs when the fight ends. */
let pendingLogout = false;
/** Active Keep/Fight orb prompt (closes → Keep). */
let orbChoiceNodeId: string | null = null;
let orbChoiceUiTimer: ReturnType<typeof setInterval> | null = null;
let mapPlacePop: HTMLDivElement | null = null;
const seenChat = new Set<string>();

function clearOrbChoiceUiTimer() {
  if (orbChoiceUiTimer != null) {
    clearInterval(orbChoiceUiTimer);
    orbChoiceUiTimer = null;
  }
}

function inAnyCombat(): boolean {
  return !!(
    session?.combatTarget ||
    pvpFighting ||
    (pvp?.duel && pvp.duel.phase === "active")
  );
}

async function doLogout() {
  pendingLogout = false;
  guestClaimModalOpen = false;
  stopGuestDemoTimer();
  // Don't bounce straight back in via Auto-login
  try {
    localStorage.setItem("va_auth_auto", "0");
  } catch {
    /* ignore */
  }
  // Expired guests can't save — still allow leaving
  if (!(state && guestDemoExpired(state.save))) {
    await persist(true);
  }
  stopPresence();
  try {
    await api.logout();
  } catch {
    /* still leave the world UI */
  }
  location.reload();
}

/** Another device/tab logged into this account — bounce to login with a clear message. */
let sessionTakenHandling = false;
function handleSessionTaken(message = "Account is already logged in") {
  if (sessionTakenHandling) return;
  sessionTakenHandling = true;
  try {
    localStorage.setItem("va_auth_auto", "0");
  } catch {
    /* ignore */
  }
  stopPresence();
  api.setToken(null);
  api.stashSessionTakenMessage(message);
  // Skip persist — our session token is dead; don't fight the new login's save
  location.reload();
}

/** Log out now, or wait until combat ends. */
function requestLogout() {
  openModal(
    "Log out",
    `<p class="muted" style="margin:0 0 12px">Log out of Gaslamp?</p>
     <div class="modal-actions">
       <button type="button" class="primary" id="logout-yes">Yes</button>
       <button type="button" class="bank-action" id="logout-no">No</button>
     </div>`,
    "panel"
  );
  document.getElementById("logout-yes")?.addEventListener("click", () => {
    closeModal();
    confirmLogout();
  });
  document.getElementById("logout-no")?.addEventListener("click", () => closeModal());
}

/** True when still in a real fight nearby — far foes / leash break like Flee. */
function combatBlocksLogout(): boolean {
  if (pvpFighting || (pvp?.duel && pvp.duel.phase === "active")) return true;
  if (!session?.combatTarget || !world) return false;
  // Orb / encounter battle UI — must finish or flee
  if (!session.openWorldMagic) return true;
  const id = session.combatTarget;
  const node = world.allNodes().find((n) => n.id === id);
  if (!node) {
    session.stopCombat();
    return false;
  }
  const pos = world.getPlayerPos();
  const dist = Math.hypot(pos.x - node.x, pos.z - node.z);
  // Same spirit as flee: far enough away = safe to log out
  if (dist > 14) {
    world.suppressAggression(3000);
    session.stopCombat();
    return false;
  }
  return true;
}

function confirmLogout() {
  if (combatBlocksLogout()) {
    pendingLogout = true;
    pushLog("In combat — logging out when the fight ends (or walk away / flee).");
    return;
  }
  void doLogout();
}

function checkPendingLogout() {
  if (!pendingLogout) return;
  if (combatBlocksLogout()) return;
  void doLogout();
}

function closeMapPlacePop(opts?: { keepCollisionMode?: boolean }) {
  const wasCollision = mapPlacePop?.dataset.kind === "collision";
  mapPlacePop?.remove();
  mapPlacePop = null;
  if (wasCollision && !opts?.keepCollisionMode && world?.collisionEditMode) {
    world.setCollisionEditMode(false);
    const colBox = document.getElementById("opt-collision-edit") as HTMLInputElement | null;
    if (colBox) colBox.checked = false;
    pushLog("Collision edit off.");
  }
}

function placePaletteItem(idx: number) {
  if (!world) return;
  if (!world.editMode) {
    world.setWeatherEditMode(false);
    world.setEditMode(true);
    pushLog("Map edit enabled for placing.");
  }
  const pal = EDITOR_PALETTE[idx];
  if (!pal) return;
  const pos = world.getPlayerPos();
  const id = `edit_${pal.kind}_${Date.now().toString(36)}`;
  const meta = pal.meta ? { ...pal.meta } : undefined;
  // Each placed zone mouth gets its own interior instance (same type, separate cave).
  if (pal.kind === "zone" && meta) {
    const template = normalizeZoneTemplate(String(meta.zone ?? ""));
    if (template) {
      meta.zone = template;
      meta.destArea = areaInstanceIdForEntrance(template, id);
    }
  }
  world.spawnEditNode({
    id,
    kind: pal.kind,
    label: pal.label,
    x: pos.x + 1.2,
    z: pos.z + 0.4,
    meta,
  });
  pushLog(
    meta?.destArea
      ? `Placed ${pal.label} (new interior). Drag to position.`
      : `Placed ${pal.label}. Drag to position.`
  );
}

/** Admin furniture-style prop catalogue — free; click places into the world. */
function openAdminAllPropsCatalogUi(groupFilter = "", page = 0) {
  if (!world || !state) return;
  world.setWeatherEditMode(false);
  world.setCollisionEditMode(false);
  world.setEditMode(true);
  type CatEntry = { id: string; label: string; group: string; kind: "kaykit" | "furni"; url?: string; scale?: number };
  const kaykit: CatEntry[] = KAYKIT_PROP_CATALOG.map((p) => ({
    id: p.id,
    label: p.label,
    group: p.group,
    kind: "kaykit",
    url: p.url,
    scale: p.scale,
  }));
  const furni: CatEntry[] = FURNITURE_CATALOG.filter((e) => !!e.url).map((e) => ({
    id: e.id,
    label: e.label,
    group: `Furni · ${e.group}`,
    kind: "furni",
    url: e.url,
    scale: e.scale,
  }));
  const all = [...kaykit, ...furni];
  const groups = [...new Set(all.map((e) => e.group))];
  const group = groupFilter || groups[0] || "Props";
  const list = all.filter((e) => e.group === group);
  const per = 21;
  const pages = Math.max(1, Math.ceil(list.length / per));
  const p = Math.max(0, Math.min(pages - 1, page));
  const slice = list.slice(p * per, p * per + per);
  const tabs = groups
    .map(
      (g) =>
        `<button type="button" class="bank-action ${g === group ? "active" : ""}" data-admin-prop-group="${escapeHtml(
          g
        )}">${escapeHtml(g)}</button>`
    )
    .join("");
  const tiles = slice
    .map((e) => {
      const previewId = e.kind === "kaykit" ? e.id : e.id;
      return `<button type="button" class="shop-tile furni-tile admin-prop-tile" data-admin-prop="${escapeHtml(
        e.id
      )}" data-admin-prop-kind="${e.kind}" title="${escapeHtml(`${e.label} — click to place (free)`)}">
        <span class="furni-tile-art">
          <canvas class="furni-preview" width="64" height="64" data-furni-preview="${escapeHtml(previewId)}"></canvas>
          <span class="furni-tile-qty">Free</span>
        </span>
      </button>`;
    })
    .join("");
  stopFurniturePreviews();
  openModal(
    "All props (admin)",
    `<p class="muted" style="margin:0 0 8px">Free world place · ${escapeHtml(group)} · page ${p + 1}/${pages} · hover for name</p>
     <div style="display:flex;flex-wrap:wrap;gap:4px;margin-bottom:8px;max-height:72px;overflow:auto">${tabs}</div>
     <div class="shop-grid furni-catalog-grid">${tiles || "<p class='muted'>No props.</p>"}</div>
     <div style="display:flex;justify-content:space-between;margin-top:10px;gap:8px">
       <button type="button" class="bank-action" id="admin-prop-prev" ${p <= 0 ? "disabled" : ""}>← Prev</button>
       <button type="button" class="bank-action" id="admin-prop-next" ${p >= pages - 1 ? "disabled" : ""}>Next →</button>
     </div>`,
    "shop"
  );
  refreshFurniturePreviews(modalRoot);
  modalRoot.querySelectorAll("[data-admin-prop-group]").forEach((btn) => {
    btn.addEventListener("click", () => {
      openAdminAllPropsCatalogUi(String((btn as HTMLElement).dataset.adminPropGroup), 0);
    });
  });
  document.getElementById("admin-prop-prev")?.addEventListener("click", () =>
    openAdminAllPropsCatalogUi(group, p - 1)
  );
  document.getElementById("admin-prop-next")?.addEventListener("click", () =>
    openAdminAllPropsCatalogUi(group, p + 1)
  );
  modalRoot.querySelectorAll("[data-admin-prop]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (!world) return;
      const id = String((btn as HTMLElement).dataset.adminProp);
      const kind = String((btn as HTMLElement).dataset.adminPropKind);
      const pos = world.getPlayerPos();
      if (kind === "kaykit") {
        const prop = propById(id);
        if (!prop) return;
        world.spawnEditNode({
          id: `edit_prop_${Date.now().toString(36)}`,
          kind: "prop",
          label: prop.label,
          x: pos.x + 1.2,
          z: pos.z + 0.4,
          meta: {
            propId: prop.id,
            pack: prop.group,
            ...(prop.group === "Dungeon Build" && prop.id.startsWith("dung_floor")
              ? { noSolid: true }
              : {}),
          },
        });
        pushLog(`Placed ${prop.label} — drag to move · free admin prop.`);
      } else {
        const entry = FURNITURE_BY_ID[id];
        if (!entry?.url) return;
        world.spawnEditNode({
          id: `edit_furni_${Date.now().toString(36)}`,
          kind: "prop",
          label: entry.label,
          x: pos.x + 1.2,
          z: pos.z + 0.4,
          meta: {
            buildingUrl: entry.url,
            buildingScale: entry.scale ?? 1,
            noSolid: true,
            adminFurni: true,
          },
        });
        pushLog(`Placed ${entry.label} — drag to move · free catalogue prop.`);
      }
    });
  });
}

function openMapPlacePop() {
  closeMapPlacePop({ keepCollisionMode: true });
  if (world?.collisionEditMode) world.setCollisionEditMode(false);
  const groups = new Map<string, { i: number; label: string }[]>();
  EDITOR_PALETTE.forEach((p, i) => {
    const g = p.group || "Other";
    // Weather has its own UI — keep Place props for everything else
    if (g === "Weather") return;
    if (!groups.has(g)) groups.set(g, []);
    groups.get(g)!.push({ i, label: p.label });
  });
  const body = [...groups.entries()]
    .map(
      ([g, items]) =>
        `<div class="map-pal-group"><div class="map-pal-group-title">${escapeHtml(g)}</div><div class="map-pal-group-btns">${items
          .map((it) => `<button type="button" class="map-pal-btn" data-pal="${it.i}">${escapeHtml(it.label)}</button>`)
          .join("")}</div></div>`
    )
    .join("");
  const el = document.createElement("div");
  el.className = "map-place-pop";
  el.id = "map-place-pop";
  el.dataset.kind = "props";
  el.innerHTML = `<div class="map-place-pop-head"><h3>Place props</h3><button type="button" class="map-place-pop-close" id="map-place-close" title="Close">×</button></div><div class="map-place-pop-body">${body}</div>`;
  app.appendChild(el);
  mapPlacePop = el;
  el.querySelector("#map-place-close")?.addEventListener("click", () => closeMapPlacePop({ keepCollisionMode: true }));
  el.querySelectorAll("[data-pal]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const idx = Number((btn as HTMLElement).dataset.pal);
      placePaletteItem(idx);
    });
  });
}

function placeWeatherZone(kind: WeatherZoneId, skyMode: "day" | "dark" = "dark") {
  if (!world) return;
  if (!world.weatherEditMode) {
    world.setEditMode(false);
    world.setWeatherEditMode(true);
    pushLog("Weather edit enabled — place/move spheres here.");
  }
  const def = WEATHER_ZONES[kind];
  const pos = world.getPlayerPos();
  const skyLabel = skyMode === "day" ? "Daylight" : "Dark";
  world.spawnEditNode({
    id: `edit_weather_${kind}_${Date.now().toString(36)}`,
    kind: "prop",
    label: `${def.label} Weather`,
    x: pos.x + 1.2,
    z: pos.z + 0.4,
    meta: {
      weatherZone: kind,
      radius: def.radius,
      noSolid: true,
      ...(def.skyChoice ? { skyMode } : {}),
    },
  });
  pushLog(
    def.skyChoice
      ? `Placed ${def.label} (${skyLabel}) — drag to move, Scale/Length to resize.`
      : `Placed ${def.label} weather — drag to move, Scale/Length to resize.`
  );
  closeMapPlacePop();
}

/** Place a multi-combat sphere — inside it, packs can pile on / you can tag many. */
function placeMultiCombatZone() {
  if (!world) return;
  if (!world.editMode) {
    world.setWeatherEditMode(false);
    world.setEditMode(true);
    pushLog("Map edit enabled — place/move multi-combat spheres here.");
  }
  const pos = world.getPlayerPos();
  world.spawnEditNode({
    id: `edit_multi_${Date.now().toString(36)}`,
    kind: "prop",
    label: "Multi Combat",
    x: pos.x + 1.2,
    z: pos.z + 0.4,
    meta: {
      multiCombat: true,
      radius: MULTI_COMBAT_DEFAULT_RADIUS,
      noSolid: true,
    },
  });
  pushLog(
    `Placed Multi combat sphere (R=${MULTI_COMBAT_DEFAULT_RADIUS}) — drag to move, Length/Scale to resize. Arrows nudge · RMB cycles stacked spheres.`
  );
  closeMapPlacePop();
}

/** Place an XP multiplier sphere — skills grant ×N while standing inside. */
function placeXpZone(mult = XP_ZONE_DEFAULT_MULT) {
  if (!world) return;
  if (!world.editMode) {
    world.setWeatherEditMode(false);
    world.setEditMode(true);
    pushLog("Map edit enabled — place/move XP spheres here.");
  }
  const pos = world.getPlayerPos();
  const m = Math.max(1, Math.min(10, mult));
  world.spawnEditNode({
    id: `edit_xp_${Date.now().toString(36)}`,
    kind: "prop",
    label: `XP ×${m}`,
    x: pos.x + 1.2,
    z: pos.z + 0.4,
    meta: {
      xpZone: true,
      xpMultiplier: m,
      radius: XP_ZONE_DEFAULT_RADIUS,
      noSolid: true,
    },
  });
  pushLog(
    `Placed XP ×${m} sphere (R=${XP_ZONE_DEFAULT_RADIUS}) — [ ] resize · Shift+[ ] mult · arrows nudge · RMB cycle.`
  );
  closeMapPlacePop();
}

function openWeatherSkyChoice(kind: WeatherZoneId) {
  closeMapPlacePop();
  const def = WEATHER_ZONES[kind];
  const el = document.createElement("div");
  el.className = "map-place-pop";
  el.id = "map-place-pop";
  el.innerHTML = `<div class="map-place-pop-head"><h3>${escapeHtml(def.label)} — sky</h3><button type="button" class="map-place-pop-close" id="map-place-close" title="Close">×</button></div>
    <p class="muted" style="margin:0 8px 8px;font-size:0.75rem">Pick daylight (brighter) or dark for this zone.</p>
    <div class="map-place-pop-body"><div class="map-pal-group"><div class="map-pal-group-btns" style="flex-direction:column;align-items:stretch">
      <button type="button" class="map-pal-btn map-weather-btn" data-sky="day"><strong>Daylight</strong><span class="muted" style="display:block;font-size:0.72rem;margin-top:2px">Bright / overcast — snow stays white and lit</span></button>
      <button type="button" class="map-pal-btn map-weather-btn" data-sky="dark"><strong>Night / Dark</strong><span class="muted" style="display:block;font-size:0.72rem;margin-top:2px">Night sky — wins over fog when zones overlap</span></button>
    </div></div></div>`;
  app.appendChild(el);
  mapPlacePop = el;
  el.querySelector("#map-place-close")?.addEventListener("click", () => closeMapPlacePop());
  el.querySelectorAll("[data-sky]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sky = (btn as HTMLElement).dataset.sky as "day" | "dark";
      placeWeatherZone(kind, sky);
    });
  });
}

function openWeatherSkyEditPop(node: { id: string; label: string; meta?: Record<string, unknown> } | null) {
  closeMobTypePop();
  if (!node || !world?.weatherEditMode) return;
  const kind = String(node.meta?.weatherZone ?? "");
  if (!kind || !(kind in WEATHER_ZONES)) return;
  const def = WEATHER_ZONES[kind as WeatherZoneId];
  if (!def.skyChoice) return;
  const cur = String(node.meta?.skyMode ?? "dark") === "day" ? "day" : "dark";
  const body = (["day", "dark"] as const)
    .map((id) => {
      const selected = cur === id ? " selected" : "";
      const label = id === "day" ? "Daylight" : "Night / Dark";
      return `<button type="button" class="map-pal-btn mob-type-btn${selected}" data-sky="${id}"><strong>${label}</strong></button>`;
    })
    .join("");
  const el = document.createElement("div");
  el.className = "map-place-pop mob-type-pop";
  el.id = "mob-type-pop";
  el.innerHTML = `<div class="map-place-pop-head"><h3>${escapeHtml(def.label)} — sky</h3><button type="button" class="map-place-pop-close" id="mob-type-close" title="Close">×</button></div>
    <p class="muted" style="margin:0 8px 8px;font-size:0.75rem">Daylight keeps snow/rain bright; Night/Dark forces a night sky (beats fog in overlaps).</p>
    <div class="map-place-pop-body"><div class="map-pal-group"><div class="map-pal-group-btns">${body}</div></div></div>`;
  app.appendChild(el);
  mobTypePop = el;
  el.querySelector("#mob-type-close")?.addEventListener("click", () => closeMobTypePop());
  el.querySelectorAll("[data-sky]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const sky = (btn as HTMLElement).dataset.sky as "day" | "dark";
      world?.setEditWeatherSkyMode(node.id, sky);
      pushLog(`${def.label} set to ${sky === "day" ? "Daylight" : "Dark"}.`);
      closeMobTypePop();
    });
  });
}

function closeMobTypePop() {
  mobTypePop?.remove();
  mobTypePop = null;
}

function openMobTypePop(node: { id: string; label: string; meta?: Record<string, unknown> } | null) {
  closeMobTypePop();
  if (!node || !world?.editMode) return;
  const cur = String(node.meta?.element ?? "");
  const roamOn = !!node.meta?.roam;
  const aggroOn = !!node.meta?.aggressive;
  const worldFightOn = !!(
    node.meta?.worldCombatOnly ||
    node.id === "obsidian_wyrm" ||
    String(node.meta?.rewardEgg ?? "") === "obsidian_egg"
  );
  const isDrakeLabel =
    node.id === "drake" ||
    String(node.meta?.model ?? "") === "purple-dragon" ||
    String(node.label).toLowerCase().includes("drake");
  const kingsShieldReqOn =
    node.meta?.requireKingsShield !== undefined
      ? !!node.meta.requireKingsShield
      : isDrakeLabel;
  const forcedDrop = String(node.meta?.dropTable ?? "");
  const inferredDrop = inferredDropTableId(node as WorldNode);
  const dropCurrent = isDropTableId(forcedDrop) ? forcedDrop : "";
  const activeTableId = dropCurrent || inferredDrop || "";
  const activeTable = activeTableId ? dropTableById(activeTableId) : null;
  const dropOneIn = parseDropOneIn(node.meta as Record<string, unknown> | undefined);
  let extraDrops: ExtraDropSpec[] = parseExtraDrops(node.meta as Record<string, unknown> | undefined);
  const dropItemLabel = (itemId: string) => {
    if (itemId === "__random_shard__") return "Random shard";
    if (itemId === "__magic_fuel__") return "Magic fuel";
    if (itemId === "__gold__") return "Coins";
    if (itemId === "__silver__") return "Silver";
    return ITEMS[itemId]?.name ?? itemId;
  };
  const lvlNow = enemyCombatLevel(node as WorldNode);
  const sug = suggestedEnemyStats(lvlNow);
  const num = (key: string, fallback: number) => {
    const v = Number(node.meta?.[key]);
    return Number.isFinite(v) && v > 0 ? v : fallback;
  };
  const body = MOB_ELEMENT_ORDER.map((id) => {
    const selected = cur === id ? " selected" : "";
    const col = foeElementColor(id) || "#c8d0d8";
    return `<button type="button" class="map-pal-btn mob-type-btn${selected}" data-el="${id}" style="border-color:${col}">
      <span style="color:${col};font-weight:700">${escapeHtml(ELEMENT_LABEL[id])}</span>
    </button>`;
  }).join("");
  const dropRows = DROP_TABLE_CATALOG.map((d) => {
    const selected = dropCurrent === d.id ? " selected" : "";
    return `<button type="button" class="map-pal-btn mob-drop-btn${selected}" data-drop="${d.id}" title="${escapeHtml(d.blurb)}">
      <strong>${escapeHtml(d.label)}</strong>
      <span class="muted" style="display:block;font-size:0.7rem;margin-top:2px">${escapeHtml(d.blurb)}</span>
    </button>`;
  }).join("");
  const rateRowHtml = (itemId: string, chance: number | undefined, key: string) => {
    const oneIn = dropOneIn[key] ?? chanceToOneIn(chance);
    return `<div class="mob-drop-rate-row" style="display:flex;align-items:center;gap:6px;margin:4px 0;font-size:0.78rem">
      <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis" title="${escapeHtml(itemId)}">${escapeHtml(dropItemLabel(itemId))}</span>
      <span class="muted" style="white-space:nowrap">1 in</span>
      <input type="number" class="mob-drop-onein" data-drop-key="${escapeHtml(key)}" min="1" max="99999" value="${oneIn}" style="width:64px" />
    </div>`;
  };
  const buildRateRows = () => {
    if (!activeTable) {
      return `<p class="muted" style="margin:0;font-size:0.72rem">No base table — add custom drops below, or pick a table above.</p>`;
    }
    const rows: string[] = [];
    for (const e of activeTable.always ?? []) {
      rows.push(
        `<div style="display:flex;align-items:center;gap:6px;margin:4px 0;font-size:0.78rem"><span style="flex:1">${escapeHtml(dropItemLabel(e.itemId))}</span><span class="muted">always</span></div>`
      );
    }
    for (const e of activeTable.rolls ?? []) {
      rows.push(rateRowHtml(e.itemId, e.chance, e.itemId));
    }
    if (activeTable.gold) {
      rows.push(rateRowHtml("__gold__", activeTable.gold.chance, "__gold__"));
    }
    return rows.join("") || `<p class="muted" style="margin:0;font-size:0.72rem">Empty table.</p>`;
  };
  const buildExtraRows = () => {
    if (!extraDrops.length) {
      return `<p class="muted" id="mob-extra-empty" style="margin:0;font-size:0.72rem">None yet — add a rare item (e.g. kings_crossbow) with 1 in N.</p>`;
    }
    return extraDrops
      .map(
        (d, i) => `<div class="mob-extra-row" data-extra-i="${i}" style="display:flex;align-items:center;gap:6px;margin:4px 0;font-size:0.78rem;flex-wrap:wrap">
      <span style="flex:1;min-width:80px">${escapeHtml(dropItemLabel(d.itemId))} <span class="muted">×${d.qtyMin}${d.qtyMax > d.qtyMin ? `–${d.qtyMax}` : ""}</span></span>
      <span class="muted">1 in</span>
      <input type="number" class="mob-extra-onein" data-extra-i="${i}" min="1" max="99999" value="${d.oneIn}" style="width:64px" />
      <button type="button" class="map-pal-btn mob-extra-remove" data-extra-i="${i}" title="Remove" style="padding:2px 8px">×</button>
    </div>`
      )
      .join("");
  };
  const itemDatalist = Object.keys(ITEMS)
    .sort()
    .map((id) => `<option value="${escapeHtml(id)}">${escapeHtml(ITEMS[id]?.name ?? id)}</option>`)
    .join("");
  const el = document.createElement("div");
  el.className = "map-place-pop mob-type-pop";
  el.id = "mob-type-pop";
  el.innerHTML = `<div class="map-place-pop-head"><h3>${escapeHtml(node.label)}</h3><button type="button" class="map-place-pop-close" id="mob-type-close" title="Close">×</button></div>
    <p class="muted" style="margin:0 8px 8px;font-size:0.75rem">Pick element, movement, fight mode, aggression, drops, combat level, and custom stats.</p>
    <div class="map-place-pop-body">
      <div class="map-pal-group">
        <div class="map-pal-group-title">Movement</div>
        <div class="map-pal-group-btns">
          <button type="button" class="map-pal-btn mob-roam-btn${roamOn ? " selected" : ""}" data-roam="1">Movement ON</button>
          <button type="button" class="map-pal-btn mob-roam-btn${!roamOn ? " selected" : ""}" data-roam="0">Movement OFF</button>
        </div>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Fight mode</div>
        <label class="mob-world-fight-label" style="display:flex;align-items:center;gap:8px;margin:0 2px;font-size:0.85rem;cursor:pointer">
          <input type="checkbox" id="mob-world-fight" ${worldFightOn ? "checked" : ""} />
          World fight
        </label>
        <p class="muted" style="margin:6px 0 0;font-size:0.72rem">Off = encounter screen. On = open-world fight only.</p>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Aggression</div>
        <div class="map-pal-group-btns">
          <button type="button" class="map-pal-btn mob-aggro-btn${aggroOn ? " selected" : ""}" data-aggro="1">Aggressive ON</button>
          <button type="button" class="map-pal-btn mob-aggro-btn${!aggroOn ? " selected" : ""}" data-aggro="0">Aggressive OFF</button>
        </div>
        <p class="muted" style="margin:6px 0 0;font-size:0.72rem">ON = attacks any player within ~2–3 tiles.</p>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Kings Shield</div>
        <label class="mob-world-fight-label" style="display:flex;align-items:center;gap:8px;margin:0 2px;font-size:0.85rem;cursor:pointer">
          <input type="checkbox" id="mob-kings-shield" ${kingsShieldReqOn ? "checked" : ""} />
          Requires Kings Shield
        </label>
        <p class="muted" style="margin:6px 0 0;font-size:0.72rem">ON = player must wear Kings Shield to fight this mob (Drake default).</p>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Element</div>
        <div class="map-pal-group-btns">${body}</div>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Drop table</div>
        <p class="muted" id="mob-drop-current" style="margin:0 0 6px;font-size:0.72rem">Current: ${escapeHtml(
          dropCurrent
            ? dropTableLabel(dropCurrent)
            : `Original${inferredDrop ? ` (${dropTableLabel(inferredDrop)})` : ""}`
        )}</p>
        <input type="search" id="mob-drop-search" class="mob-drop-search" placeholder="Search drop tables…" autocomplete="off" />
        <div class="map-pal-group-btns mob-drop-list" id="mob-drop-list" style="margin-top:6px;flex-direction:column;align-items:stretch;max-height:140px;overflow:auto">${dropRows}</div>
        <div class="map-pal-group-btns" style="margin-top:8px;flex-wrap:wrap;gap:6px">
          <button type="button" class="map-pal-btn${!dropCurrent ? " selected" : ""}" id="mob-drop-original">Keep original</button>
        </div>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Drop rates (1 in N)</div>
        <p class="muted" style="margin:0 0 6px;font-size:0.72rem">Edit chance for each table item. Lower N = more common. Saves on change.</p>
        <div id="mob-drop-rates">${buildRateRows()}</div>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Custom drops</div>
        <p class="muted" style="margin:0 0 6px;font-size:0.72rem">Extra rolls on top of the table (e.g. Kings Crossbow 1 in 50).</p>
        <div id="mob-extra-list">${buildExtraRows()}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:8px;font-size:0.78rem">
          <input type="text" id="mob-extra-item" list="mob-extra-item-list" placeholder="item id" style="flex:1;min-width:100px" autocomplete="off" />
          <datalist id="mob-extra-item-list">${itemDatalist}</datalist>
          <label class="muted">qty <input type="number" id="mob-extra-qty" min="1" max="999" value="1" style="width:48px" /></label>
          <label class="muted">1 in <input type="number" id="mob-extra-onein" min="1" max="99999" value="50" style="width:64px" /></label>
          <button type="button" class="map-pal-btn primary" id="mob-extra-add">Add</button>
        </div>
      </div>
      <div class="map-pal-group">
        <div class="map-pal-group-title">Combat</div>
        <div class="mob-stat-grid">
          <label>Combat Lv <input type="number" id="mob-stat-level" min="1" max="200" value="${num("level", sug.level)}" /></label>
          <label>Attack <input type="number" id="mob-stat-atk" min="1" max="200" value="${num("atk", sug.atk)}" /></label>
          <label>Strength <input type="number" id="mob-stat-str" min="1" max="200" value="${num("str", sug.str)}" /></label>
          <label>Defence <input type="number" id="mob-stat-def" min="1" max="200" value="${num("def", sug.def)}" /></label>
          <label>Hitpoints <input type="number" id="mob-stat-hp" min="1" max="9999" value="${num("hp", sug.hp)}" /></label>
          <label>Max hit <input type="number" id="mob-stat-maxhit" min="0" max="200" value="${num("maxHit", sug.maxHit)}" /></label>
          <label>Atk ticks <input type="number" id="mob-stat-ticks" min="1" max="20" value="${num("attackTicks", sug.attackTicks)}" /></label>
        </div>
        <p class="muted" style="margin:6px 0 0;font-size:0.72rem">Changing Combat Lv auto-fills Atk / Str / Def / HP / Max hit.</p>
        <div class="map-pal-group-btns" style="margin-top:8px;flex-wrap:wrap;gap:6px">
          <button type="button" class="map-pal-btn primary" id="mob-stat-apply">Apply stats</button>
        </div>
      </div>
    </div>`;
  app.appendChild(el);
  mobTypePop = el;
  const readStats = () => ({
    level: Number((el.querySelector("#mob-stat-level") as HTMLInputElement).value),
    atk: Number((el.querySelector("#mob-stat-atk") as HTMLInputElement).value),
    str: Number((el.querySelector("#mob-stat-str") as HTMLInputElement).value),
    def: Number((el.querySelector("#mob-stat-def") as HTMLInputElement).value),
    hp: Number((el.querySelector("#mob-stat-hp") as HTMLInputElement).value),
    maxHit: Number((el.querySelector("#mob-stat-maxhit") as HTMLInputElement).value),
    attackTicks: Number((el.querySelector("#mob-stat-ticks") as HTMLInputElement).value),
  });
  const fillFromLevel = (persist: boolean) => {
    const lv = Number((el.querySelector("#mob-stat-level") as HTMLInputElement).value) || 1;
    const s = suggestedEnemyStats(lv);
    (el.querySelector("#mob-stat-level") as HTMLInputElement).value = String(s.level);
    (el.querySelector("#mob-stat-atk") as HTMLInputElement).value = String(s.atk);
    (el.querySelector("#mob-stat-str") as HTMLInputElement).value = String(s.str);
    (el.querySelector("#mob-stat-def") as HTMLInputElement).value = String(s.def);
    (el.querySelector("#mob-stat-hp") as HTMLInputElement).value = String(s.hp);
    (el.querySelector("#mob-stat-maxhit") as HTMLInputElement).value = String(s.maxHit);
    (el.querySelector("#mob-stat-ticks") as HTMLInputElement).value = String(s.attackTicks);
    if (persist) {
      world?.setEditEnemyCombat(node.id, s);
      pushLog(
        `${node.label} → Combat ${s.level} · Atk ${s.atk} Str ${s.str} Def ${s.def} HP ${s.hp} Max ${s.maxHit}.`
      );
    }
  };
  el.querySelector("#mob-type-close")?.addEventListener("click", () => closeMobTypePop());
  const levelInput = el.querySelector("#mob-stat-level") as HTMLInputElement | null;
  // Live-fill fields while typing; persist on change/Enter so raising Lv scales the mob
  levelInput?.addEventListener("input", () => fillFromLevel(false));
  levelInput?.addEventListener("change", () => fillFromLevel(true));
  el.querySelector("#mob-stat-apply")?.addEventListener("click", () => {
    const s = readStats();
    world?.setEditEnemyCombat(node.id, s);
    pushLog(
      `${node.label} → Combat ${s.level} · Atk ${s.atk} Str ${s.str} Def ${s.def} HP ${s.hp} Max ${s.maxHit}.`
    );
  });
  el.querySelectorAll("[data-roam]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const on = (btn as HTMLElement).dataset.roam === "1";
      world?.setEditEnemyRoam(node.id, on);
      pushLog(`${node.label} movement ${on ? "ON — will wander" : "OFF — stays put"}.`);
      el.querySelectorAll("[data-roam]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
  });
  el.querySelectorAll("[data-aggro]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const on = (btn as HTMLElement).dataset.aggro === "1";
      world?.setEditEnemyAggressive(node.id, on);
      pushLog(
        `${node.label} aggression ${on ? "ON — attacks players within ~2–3 tiles" : "OFF — click to fight"}.`
      );
      el.querySelectorAll("[data-aggro]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
  });
  el.querySelector("#mob-world-fight")?.addEventListener("change", (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    world?.setEditEnemyWorldCombat(node.id, on);
    pushLog(`${node.label} → ${on ? "World fight only" : "Encounter"}.`);
  });
  el.querySelector("#mob-kings-shield")?.addEventListener("change", (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    world?.setEditEnemyRequireKingsShield(node.id, on);
    pushLog(`${node.label} → Kings Shield ${on ? "required" : "not required"}.`);
  });
  el.querySelectorAll("[data-el]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const element = (btn as HTMLElement).dataset.el!;
      world?.setEditEnemyElement(node.id, element);
      pushLog(`${node.label} set to ${ELEMENT_LABEL[element as ElementId] ?? element}.`);
      el.querySelectorAll("[data-el]").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
    });
  });
  const dropCurrentEl = el.querySelector("#mob-drop-current");
  const dropOriginalBtn = el.querySelector("#mob-drop-original");
  const setDropSelection = (id: string | null) => {
    world?.setEditEnemyDropTable(node.id, id);
    const live = world?.allNodes().find((n) => n.id === node.id) ?? node;
    const inferred = inferredDropTableId(live as WorldNode);
    pushLog(
      id
        ? `${node.label} drops → ${dropTableLabel(id)}.`
        : `${node.label} drops → original${inferred ? ` (${dropTableLabel(inferred)})` : ""}.`
    );
    openMobTypePop(live as { id: string; label: string; meta?: Record<string, unknown> });
  };
  el.querySelectorAll("[data-drop]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = (btn as HTMLElement).dataset.drop ?? "";
      if (!isDropTableId(id)) return;
      setDropSelection(id);
    });
  });
  dropOriginalBtn?.addEventListener("click", () => setDropSelection(null));
  const dropSearch = el.querySelector("#mob-drop-search") as HTMLInputElement | null;
  dropSearch?.addEventListener("input", () => {
    const q = dropSearch.value.trim().toLowerCase();
    el.querySelectorAll("[data-drop]").forEach((btn) => {
      const id = (btn as HTMLElement).dataset.drop ?? "";
      const entry = DROP_TABLE_CATALOG.find((d) => d.id === id);
      const hay = `${entry?.label ?? ""} ${entry?.blurb ?? ""} ${id}`.toLowerCase();
      (btn as HTMLElement).hidden = !!q && !hay.includes(q);
    });
  });
  const persistDropOneIn = () => {
    const next: Record<string, number> = {};
    el.querySelectorAll(".mob-drop-onein").forEach((input) => {
      const key = (input as HTMLElement).dataset.dropKey ?? "";
      const n = Math.max(1, Math.floor(Number((input as HTMLInputElement).value) || 1));
      (input as HTMLInputElement).value = String(n);
      if (key) next[key] = n;
    });
    world?.setEditEnemyDropOneIn(node.id, Object.keys(next).length ? next : null);
  };
  el.querySelectorAll(".mob-drop-onein").forEach((input) => {
    input.addEventListener("change", () => {
      persistDropOneIn();
      const key = (input as HTMLElement).dataset.dropKey ?? "";
      const n = (input as HTMLInputElement).value;
      pushLog(`${node.label}: ${dropItemLabel(key)} → 1 in ${n}.`);
    });
  });
  const persistExtraDrops = (list: ExtraDropSpec[], logMsg?: string) => {
    extraDrops = list;
    world?.setEditEnemyExtraDrops(node.id, list.length ? list : null);
    const box = el.querySelector("#mob-extra-list");
    if (box) box.innerHTML = buildExtraRows();
    bindExtraControls();
    if (logMsg) pushLog(logMsg);
  };
  const bindExtraControls = () => {
    el.querySelectorAll(".mob-extra-onein").forEach((input) => {
      input.addEventListener("change", () => {
        const i = Number((input as HTMLElement).dataset.extraI);
        if (!Number.isFinite(i) || !extraDrops[i]) return;
        const n = Math.max(1, Math.floor(Number((input as HTMLInputElement).value) || 1));
        (input as HTMLInputElement).value = String(n);
        const next = extraDrops.map((d, idx) => (idx === i ? { ...d, oneIn: n } : d));
        persistExtraDrops(next, `${node.label}: ${dropItemLabel(next[i]!.itemId)} → 1 in ${n}.`);
      });
    });
    el.querySelectorAll(".mob-extra-remove").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number((btn as HTMLElement).dataset.extraI);
        if (!Number.isFinite(i)) return;
        const removed = extraDrops[i];
        const next = extraDrops.filter((_, idx) => idx !== i);
        persistExtraDrops(
          next,
          removed ? `${node.label}: removed ${dropItemLabel(removed.itemId)} custom drop.` : undefined
        );
      });
    });
  };
  bindExtraControls();
  el.querySelector("#mob-extra-add")?.addEventListener("click", () => {
    const itemEl = el.querySelector("#mob-extra-item") as HTMLInputElement | null;
    const qtyEl = el.querySelector("#mob-extra-qty") as HTMLInputElement | null;
    const oneEl = el.querySelector("#mob-extra-onein") as HTMLInputElement | null;
    const itemId = (itemEl?.value ?? "").trim();
    if (!itemId) {
      pushLog("Enter an item id for the custom drop.");
      return;
    }
    if (!ITEMS[itemId] && !itemId.startsWith("__")) {
      pushLog(`Unknown item “${itemId}”. Pick from the list or type a valid id.`);
      return;
    }
    const qty = Math.max(1, Math.floor(Number(qtyEl?.value) || 1));
    const oneIn = Math.max(1, Math.floor(Number(oneEl?.value) || 50));
    const next = [...extraDrops, { itemId, qtyMin: qty, qtyMax: qty, oneIn }];
    persistExtraDrops(next, `${node.label}: + ${dropItemLabel(itemId)} ×${qty} (1 in ${oneIn}).`);
    if (itemEl) itemEl.value = "";
  });
}

function openMapCollisionPop() {
  closeMapPlacePop({ keepCollisionMode: true });
  if (!world) return;
  world.setEditMode(false);
  world.setWeatherEditMode(false);
  world.setCollisionEditMode(true);
  const mapBox = document.getElementById("opt-map-edit") as HTMLInputElement | null;
  const weatherBox = document.getElementById("opt-weather-edit") as HTMLInputElement | null;
  const colBox = document.getElementById("opt-collision-edit") as HTMLInputElement | null;
  if (mapBox) mapBox.checked = false;
  if (weatherBox) weatherBox.checked = false;
  if (colBox) colBox.checked = true;
  const el = document.createElement("div");
  el.className = "map-place-pop";
  el.id = "map-place-pop";
  el.dataset.kind = "collision";
  el.innerHTML = `<div class="map-place-pop-head"><h3>Edit collisions</h3><button type="button" class="map-place-pop-close" id="map-place-close" title="Exit collision edit">×</button></div>
    <p class="muted" style="margin:0 8px 8px;font-size:0.75rem">Orange discs are walk solids. Click a disc to select · drag to move · click empty ground to add. Close this panel (× / Done) to exit.</p>
    <div class="map-place-pop-body">
      <div class="map-pal-group">
        <div class="map-pal-group-title">Actions</div>
        <div class="map-pal-group-btns" style="flex-direction:column;align-items:stretch;gap:6px">
          <button type="button" class="map-pal-btn" id="col-add-feet"><strong>Add collision at feet</strong></button>
          <button type="button" class="map-pal-btn" id="col-shrink">Shrink selected</button>
          <button type="button" class="map-pal-btn" id="col-grow">Grow selected</button>
          <button type="button" class="map-pal-btn" id="col-delete">Delete selected</button>
          <button type="button" class="map-pal-btn primary" id="col-done">Done — exit</button>
        </div>
        <p class="muted" style="margin:8px 0 0;font-size:0.72rem">Keys: Del remove · [ ] resize · Ctrl+Z undo</p>
      </div>
    </div>`;
  app.appendChild(el);
  mapPlacePop = el;
  el.querySelector("#map-place-close")?.addEventListener("click", () => closeMapPlacePop());
  el.querySelector("#col-done")?.addEventListener("click", () => closeMapPlacePop());
  el.querySelector("#col-add-feet")?.addEventListener("click", () => {
    const id = world?.placeCollisionDisc();
    pushLog(id ? `Collision placed (${id}).` : "Could not place collision.");
  });
  el.querySelector("#col-shrink")?.addEventListener("click", () => {
    if (!world?.collisionSelectedId) {
      pushLog("Select a collision disc first.");
      return;
    }
    world.scaleCollisionSelected(0.9);
    pushLog("Collision shrunk.");
  });
  el.querySelector("#col-grow")?.addEventListener("click", () => {
    if (!world?.collisionSelectedId) {
      pushLog("Select a collision disc first.");
      return;
    }
    world.scaleCollisionSelected(1.1);
    pushLog("Collision grown.");
  });
  el.querySelector("#col-delete")?.addEventListener("click", () => {
    if (!world?.collisionSelectedId) {
      pushLog("Select a collision disc first.");
      return;
    }
    world.deleteCollisionSelected();
    pushLog("Collision removed.");
  });
  pushLog("Collision edit ON — select discs or add at feet. Close panel to exit.");
}

function openMapWeatherPop() {
  closeMapPlacePop({ keepCollisionMode: true });
  if (world?.collisionEditMode) world.setCollisionEditMode(false);
  const body = WEATHER_ZONE_ORDER.map((id) => {
    const def = WEATHER_ZONES[id];
    return `<button type="button" class="map-pal-btn map-weather-btn" data-weather="${id}">
      <strong>${escapeHtml(def.label)}</strong>
      <span class="muted" style="display:block;font-size:0.72rem;margin-top:2px">${escapeHtml(def.blurb)}</span>
    </button>`;
  }).join("");
  const el = document.createElement("div");
  el.className = "map-place-pop";
  el.id = "map-place-pop";
  el.dataset.kind = "weather";
  el.innerHTML = `<div class="map-place-pop-head"><h3>Weather zones</h3><button type="button" class="map-place-pop-close" id="map-place-close" title="Close">×</button></div>
    <p class="muted" style="margin:0 8px 8px;font-size:0.75rem">Pick a type — snow/rain/fog/wind ask Daylight or Dark next. Resize with Length ± / [ ] (Alt+[ ] = big jump). Radius up to 2500.</p>
    <div class="map-place-pop-body"><div class="map-pal-group"><div class="map-pal-group-btns" style="flex-direction:column;align-items:stretch">${body}</div></div></div>`;
  app.appendChild(el);
  mapPlacePop = el;
  el.querySelector("#map-place-close")?.addEventListener("click", () => closeMapPlacePop({ keepCollisionMode: true }));
  el.querySelectorAll("[data-weather]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const kind = (btn as HTMLElement).dataset.weather as WeatherZoneId;
      if (!kind) return;
      if (WEATHER_ZONES[kind].skyChoice) openWeatherSkyChoice(kind);
      else placeWeatherZone(kind);
    });
  });
}

/** Online house directory cache (presence pose home fields). */
const remoteHomeDirectory = new Map<
  string,
  {
    id: string;
    name: string;
    access: "unlocked" | "doorbell" | "locked";
    blurb: string;
  }
>();

function noteRemoteHome(p: {
  id: string;
  username?: string;
  hasHome?: boolean;
  homeAccess?: "unlocked" | "doorbell" | "locked";
  homeName?: string;
  homeBlurb?: string;
}) {
  if (!p.hasHome) {
    remoteHomeDirectory.delete(p.id);
    return;
  }
  remoteHomeDirectory.set(p.id, {
    id: p.id,
    name: String(p.homeName || p.username || "Homeowner").slice(0, 32),
    access: p.homeAccess === "doorbell" || p.homeAccess === "locked" ? p.homeAccess : "unlocked",
    blurb: String(p.homeBlurb || "").slice(0, 80),
  });
}

function buildPresencePose() {
  const look = state?.save.appearance ?? DEFAULT_APPEARANCE;
  const eq = state?.save.equipment ?? {};
  const pos = world?.getPlayerPos() ?? { x: 0, z: 0 };
  const pet = state?.followingPet() ?? null;
  const home = state ? asHome(state.save.home) : null;
  const petForm = pet
    ? pet.meta?.spliced || pet.form === "spliced"
      ? "spliced"
      : pet.form === "spiky"
        ? "spiky"
        : pet.form === "evolved"
          ? "evolved"
          : pet.speciesId === "sporb" || pet.form === "sporb"
            ? "sporb"
            : familiarForm(pet.speciesId, pet.form)
    : null;
  return {
    area: world?.getAreaId() ?? "start",
    x: pos.x,
    z: pos.z,
    rotY: world?.getPlayerFacing() ?? 0,
    kit: look.kit,
    face: look.face,
    skin: look.skin,
    hair: look.hair,
    hairStyle: look.hairStyle,
    shirt: look.shirt,
    shorts: look.shorts,
    weapon: eq.weapon,
    hat: eq.hat,
    top: eq.top,
    bottoms: eq.bottoms,
    cape: eq.cape,
    shield: eq.shield,
    petSpecies: pet?.speciesId ?? null,
    petColor: pet?.color ?? (pet ? PET_SPECIES[pet.speciesId]?.color : undefined),
    petForm: petForm ?? undefined,
    petColors: pet?.meta?.orbColors,
    hasHome: !!home,
    homeAccess: home?.access,
    homeName: home?.ownerName || user?.username,
    homeBlurb: home
      ? `${HOME_LOT_LABEL[home.lotTier] ?? "Lot"} · ${home.theme}/${home.weather}`
      : undefined,
  };
}

function ensurePvpController(u: AuthUser) {
  if (pvp) return pvp;
  pvp = new PvpDuelController({
    log: (msg) => pushLog(msg),
    getPresence: () => presence,
    getWorld: () => world,
    getSelfId: () => presence?.getSelfId() || u.id,
    getSelfName: () => u.username,
    getMaxHp: () => Math.max(10, state?.save.skills.hitpoints.level ?? 10),
    getState: () => state,
    getCombatProfile: () => {
      if (!state) {
        return {
          atk: 1,
          str: 1,
          def: 1,
          magic: 1,
          archery: 1,
          hitpoints: 10,
          attackBonus: 0,
          strengthBonus: 0,
          rangedBonus: 0,
          magicBonus: 0,
          defenceBonus: 0,
          attackStyle: "accurate" as const,
          weaponId: "",
        };
      }
      const eq = equipmentWithoutDisabledSlots(
        state.save.equipment,
        pvp?.duel?.myDisabledSlots
      );
      return buildDuelCombatProfile({
        skills: state.save.skills,
        equipment: eq,
        attackStyle: state.save.attackStyle,
        activeStrengthBoost: () => state!.activeStrengthBoost(),
        activeArcheryBoost: () => state!.activeArcheryBoost(),
        activeMagicBoost: () => state!.activeMagicBoost(),
      });
    },
    enterDuelArena: (area, spawn) => {
      world?.enterArea(area, spawn);
      presence?.sendPose(buildPresencePose());
      pushLog("You enter a private orb arena.");
      renderHud();
    },
    leaveDuelArena: (area, returnPos) => {
      if (area) world?.destroyAreaInstance(area);
      const back = returnPos ?? { x: 0, z: -5.5 };
      // destroyAreaInstance may already warp to pvp — ensure courtyard spawn
      if (world && world.getAreaId() !== "pvp") {
        world.enterArea("pvp", back);
      } else if (world) {
        world.enterArea("pvp", back);
      }
      presence?.sendPose(buildPresencePose());
      pushLog("The private arena fades away.");
      renderHud();
    },
    pushChallengeInvite: (fromName, challengeId, fromId) => {
      const row = document.createElement("div");
      row.className = "info-line chat";
      row.innerHTML = `<span class="chat-meta">Duel</span> <strong>${escapeHtml(fromName)}</strong> challenges you!
        <button type="button" class="chat-challenge-btn" data-accept-challenge="${escapeHtml(challengeId)}" data-from-id="${escapeHtml(fromId)}" data-from-name="${escapeHtml(fromName)}">Accept</button>`;
      infoFeed.appendChild(row);
      while (infoFeed.childElementCount > 80) infoFeed.firstChild?.remove();
      infoFeed.scrollTop = infoFeed.scrollHeight;
      row.querySelector("[data-accept-challenge]")?.addEventListener("click", () => {
        pvp?.acceptChallenge(challengeId, fromId, fromName);
      });
    },
    openRulesUi: (duel) => openPvpRulesModal(duel),
    refreshRulesUi: (duel) => refreshPvpRulesModal(duel),
    closeRulesUi: () => {
      if (modalRoot.querySelector(".pvp-rules")) closeModal();
    },
    onDuelStart: (duel) => {
      showPvpBanner(duel);
      if (session) session.pvpAllowSpecials = !!duel.rules.specials;
      void api.sendChat(`Duel started vs ${duel.opponentName} (${formatDuelRules(duel.rules)})`);
      if (duel.rules.mode === "encounter") {
        pushLog(`Encounter vs ${duel.opponentName} — rooted fight!`);
        const them = world?.getRemotePlayerPos(duel.opponentId);
        if (them && world) world.faceToward(them.x, them.z);
        startPvpCombat(duel.opponentId, duel.opponentName, { force: true });
      } else if (duel.arenaArea) {
        pushLog(`Wild arena vs ${duel.opponentName} — fight until KO (Forfeit Rock to yield).`);
        const them = world?.getRemotePlayerPos(duel.opponentId);
        if (them && world) world.faceToward(them.x, them.z);
        // Brief delay so both clients finish enterArea / pose sync
        window.setTimeout(() => {
          startPvpCombat(duel.opponentId, duel.opponentName, { force: true });
        }, 400);
      } else {
        pushLog(`Fight! Click ${duel.opponentName} to Attack (faces them).`);
      }
    },
    onDuelEnd: (winnerId, duel) => {
      stopPvpCombat();
      hidePvpBanner();
      const selfId = presence?.getSelfId() || u.id;
      const won = winnerId === selfId;
      pushLog(won ? `You win the duel vs ${duel.opponentName}!` : `You lose the duel vs ${duel.opponentName}.`);
      if (won && state) notePvpQuestVictory(state);
      renderHud();
      checkPendingLogout();
    },
    onStakeResult: (result) => {
      openDuelStakeResultUi(result);
      renderHud();
    },
    onHitReceived: ({ damage, style, fromId, special }) => {
      if (!world) return;
      const me = world.getPlayerPos();
      if (style === "melee" || style === "magic" || style === "ranged") {
        world.playRemoteAttackSwing(fromId, style);
      }
      if (damage <= 0) {
        spawnSplat({ x: me.x, y: 1.2, z: me.z }, "0", "block");
        world.playBlock(false);
        updatePvpBanner();
        renderHud();
        return;
      }
      const splatKind =
        style === "special" ? "special" : style === "magic" ? "magic" : style === "ranged" ? "ranged" : "hurt";
      spawnSplat({ x: me.x, y: 1.2, z: me.z }, String(damage), splatKind);
      world.playBlock(true);
      if (special) {
        const from = world.getRemotePlayerPos(fromId);
        const fromPos = from
          ? { x: from.x, y: 1.0, z: from.z }
          : { x: me.x, y: 1.0, z: me.z };
        const form =
          (special.form as "orb" | "sprite" | "sporb" | "evolved" | "spiky" | "spliced" | null) ?? null;
        const rainbow = !!special.rainbow;
        const visualMs =
          special.kind === "orbit"
            ? Math.min(1100, familiarBlastVisualMs(form, rainbow))
            : familiarBlastVisualMs(form, rainbow);
        world.playFamiliarBlast(
          { x: me.x, y: 1.2, z: me.z },
          special.color,
          visualMs,
          special.element,
          fromPos,
          { form, rainbow }
        );
        sfx.familiar(1);
      } else {
        sfx.hit();
      }
      updatePvpBanner();
      renderHud();
    },
  });
  return pvp;
}

function ensureTradeController(u: AuthUser) {
  if (trade) return trade;
  trade = new TradeController({
    log: (msg) => pushLog(msg),
    getPresence: () => presence,
    getWorld: () => world,
    getState: () => state,
    getSelfId: () => presence?.getSelfId() || u.id,
    getSelfName: () => u.username,
    busy: () => !!(pvpFighting || session?.combatTarget || pvp?.duel?.phase === "active"),
    guestBlocked: () => !!(state && isGuestDemoSave(state.save)),
    pushTradeInvite: (fromName, tradeId, fromId) => {
      if (state && isGuestDemoSave(state.save)) {
        pushLog("Demo accounts can't trade — create a free account first.");
        presence?.sendTrade({ type: "trade_decline", toId: fromId, tradeId });
        return;
      }
      const row = document.createElement("div");
      row.className = "info-line chat";
      row.innerHTML = `<span class="chat-meta">Trade</span> <strong>${escapeHtml(fromName)}</strong> wants to trade!
        <button type="button" class="chat-challenge-btn" data-accept-trade="${escapeHtml(tradeId)}" data-from-id="${escapeHtml(fromId)}" data-from-name="${escapeHtml(fromName)}">Accept</button>`;
      infoFeed.appendChild(row);
      while (infoFeed.childElementCount > 80) infoFeed.firstChild?.remove();
      infoFeed.scrollTop = infoFeed.scrollHeight;
      row.querySelector("[data-accept-trade]")?.addEventListener("click", () => {
        trade?.acceptInvite(tradeId, fromId, fromName);
      });
    },
    openTradeUi: (t) => openTradeModal(t),
    refreshTradeUi: (t) => refreshTradeModal(t),
    openConfirmUi: (t) => openTradeConfirmModal(t),
    closeTradeUi: () => {
      if (!modalRoot.querySelector(".trade-ui, .trade-confirm")) return;
      // Clear without re-entering trade.cancel (trade already null or cancelling).
      clearConversationFacing();
      modalRoot.innerHTML = "";
      uiAnchor = null;
      hideCtx();
    },
    onTradeComplete: () => {
      sfx.coin();
      renderHud();
    },
  });
  return trade;
}

function tradeCurrencyLabel(itemId: string): string {
  if (itemId === TRADE_GOLD_ID || itemId === "__gold__") return "Coins";
  if (itemId === TRADE_SILVER_ID || itemId === "__silver__") return "Silver";
  return itemName(itemId);
}

function tradeCurrencyIcon(itemId: string): string {
  if (itemId === TRADE_GOLD_ID || itemId === "__gold__") {
    return `<img class="item-icon" src="/icons/coins.png" alt="" />`;
  }
  if (itemId === TRADE_SILVER_ID || itemId === "__silver__") {
    return `<img class="item-icon" src="/icons/silver-coins.png" alt="" />`;
  }
  return itemIconMarkup(itemId, false);
}

function tradeOfferCells(list: TradeOfferSlot[], mine: boolean, locked: boolean) {
  const cells: string[] = [];
  for (let i = 0; i < TRADE_SLOTS; i++) {
    const o = list[i];
    if (!o) {
      cells.push(`<div class="trade-slot empty"></div>`);
      continue;
    }
    const tip = `${tradeCurrencyLabel(o.itemId)}${o.token ? " (token)" : ""}`;
    const rem =
      mine && !locked
        ? ` data-trade-remove="${i}" title="Remove ${escapeHtml(tip)}"`
        : ` title="${escapeHtml(tip)}"`;
    cells.push(
      `<button type="button" class="trade-slot"${rem}>
        ${tradeCurrencyIcon(o.itemId)}
        <span class="inv-qty">${o.qty > 1 ? o.qty : ""}</span>
      </button>`
    );
  }
  return cells.join("");
}

function buildTradeHtml(t: ActiveTrade) {
  const locked = t.myAccepted;
  const myGold = t.myOffer.find((o) => o.itemId === TRADE_GOLD_ID)?.qty ?? 0;
  const mySilver = t.myOffer.find((o) => o.itemId === TRADE_SILVER_ID)?.qty ?? 0;
  return `<div class="trade-ui">
    <p class="muted" style="margin:0 0 8px">Click bag items to offer. Coins &amp; silver are tradeable. Both Accept, then confirm.</p>
    <div class="trade-cols">
      <div class="trade-col">
        <h3>You ${t.myAccepted ? "· Accepted" : ""}</h3>
        <div class="trade-grid">${tradeOfferCells(t.myOffer, true, locked)}</div>
        ${
          locked
            ? ""
            : `<div class="trade-pocket" style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;align-items:center">
          <label>Coins <input type="number" id="trade-gold" min="0" step="1" value="${myGold}" style="width:4.5rem" /></label>
          <button type="button" id="trade-gold-set">Set</button>
          <label>Silver <input type="number" id="trade-silver" min="0" step="1" value="${mySilver}" style="width:4.5rem" /></label>
          <button type="button" id="trade-silver-set">Set</button>
        </div>`
        }
      </div>
      <div class="trade-col">
        <h3>${escapeHtml(t.partnerName)} ${t.theirAccepted ? "· Accepted" : ""}</h3>
        <div class="trade-grid">${tradeOfferCells(t.theirOffer, false, true)}</div>
      </div>
    </div>
    <div class="trade-actions">
      <button type="button" class="primary" id="trade-accept">${t.myAccepted ? "Unaccept" : "Accept"}</button>
      <button type="button" id="trade-decline">Decline</button>
    </div>
  </div>`;
}

function wireTradeModal(t: ActiveTrade) {
  modalRoot.querySelectorAll("[data-trade-remove]").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number((el as HTMLElement).dataset.tradeRemove);
      trade?.removeMyOfferAt(idx);
    });
  });
  document.getElementById("trade-gold-set")?.addEventListener("click", () => {
    const raw = Number((document.getElementById("trade-gold") as HTMLInputElement | null)?.value ?? 0);
    trade?.setPocketOffer(TRADE_GOLD_ID, raw);
  });
  document.getElementById("trade-silver-set")?.addEventListener("click", () => {
    const raw = Number((document.getElementById("trade-silver") as HTMLInputElement | null)?.value ?? 0);
    trade?.setPocketOffer(TRADE_SILVER_ID, raw);
  });
  document.getElementById("trade-accept")?.addEventListener("click", () => {
    trade?.setAccepted(!t.myAccepted);
  });
  document.getElementById("trade-decline")?.addEventListener("click", () => {
    trade?.cancel();
  });
}

function openTradeModal(t: ActiveTrade) {
  openModal(`Trade with ${t.partnerName}`, buildTradeHtml(t), "panel");
  wireTradeModal(t);
}

function refreshTradeModal(t: ActiveTrade) {
  if (t.phase === "confirm") {
    openTradeConfirmModal(t);
    return;
  }
  const body = modalRoot.querySelector(".modal-body");
  if (!body || !modalRoot.querySelector(".trade-ui")) {
    openTradeModal(t);
    return;
  }
  body.innerHTML = buildTradeHtml(t);
  wireTradeModal(t);
}

function openTradeConfirmModal(t: ActiveTrade) {
  const html = `<div class="trade-confirm">
    <p><strong>Confirm this trade?</strong></p>
    <p class="muted">You give: ${escapeHtml(formatTradeOffer(t.myOffer))}</p>
    <p class="muted">You receive: ${escapeHtml(formatTradeOffer(t.theirOffer))}</p>
    <p class="muted" style="margin-top:8px">${t.myConfirmed ? "Waiting for them…" : t.theirConfirmed ? "They confirmed — your turn." : "Both must confirm."}</p>
    <div class="trade-actions">
      <button type="button" class="primary" id="trade-confirm-yes" ${t.myConfirmed ? "disabled" : ""}>Confirm</button>
      <button type="button" id="trade-confirm-no">Back</button>
    </div>
  </div>`;
  openModal(`Confirm trade · ${t.partnerName}`, html, "panel");
  document.getElementById("trade-confirm-yes")?.addEventListener("click", () => trade?.setConfirmed(true));
  document.getElementById("trade-confirm-no")?.addEventListener("click", () => trade?.setConfirmed(false));
}

function showPvpBanner(duel: ActiveDuel) {
  hidePvpBanner();
  pvpBanner = document.createElement("div");
  pvpBanner.className = "pvp-banner";
  pvpBanner.id = "pvp-banner";
  pvpBanner.textContent = `Duel vs ${duel.opponentName} · You ${duel.myHp}/${duel.myMaxHp} · Them ${duel.theirHp}/${duel.theirMaxHp} · ${formatDuelRules(duel.rules)}`;
  app.appendChild(pvpBanner);
}

function updatePvpBanner() {
  if (!pvpBanner || !pvp?.duel || pvp.duel.phase !== "active") return;
  const d = pvp.duel;
  pvpBanner.textContent = `Duel vs ${d.opponentName} · You ${d.myHp}/${d.myMaxHp} · Them ${d.theirHp}/${d.theirMaxHp}`;
}

function hidePvpBanner() {
  pvpBanner?.remove();
  pvpBanner = null;
}

function duelInvOptionsHtml(): string {
  if (!state) return `<option value="">No bag items</option>`;
  const rows = state
    .inventoryList()
    .filter((s): s is NonNullable<typeof s> => !!s && s.qty > 0 && !!ITEMS[s.itemId]);
  if (!rows.length) return `<option value="">No bag items</option>`;
  return rows
    .map(
      (s) =>
        `<option value="${escapeHtml(s.itemId)}">${escapeHtml(ITEMS[s.itemId]?.name ?? s.itemId)} ×${s.qty}</option>`
    )
    .join("");
}

function openPvpRulesModal(duel: ActiveDuel) {
  const storageFull = !!state && !state.hasItemStorageRoom();
  openModal(
    "Duel Rules",
    buildDuelRulesHtml(duel, duelInvOptionsHtml(), {
      storageFull,
      myEquipment: state?.save.equipment ?? {},
    }),
    "panel"
  );
  wirePvpRulesModal(duel);
}

function stakeLinesHtml(stake: DuelStakeSlot[]): string {
  if (!stake.length) return `<li class="muted">Nothing staked</li>`;
  return stake
    .map((s) => {
      if (s.itemId === DUEL_STAKE_GOLD_ID) return `<li><strong>${s.qty}</strong> coins</li>`;
      if (s.itemId === DUEL_STAKE_SILVER_ID) return `<li><strong>${s.qty}</strong> silver</li>`;
      return `<li><strong>${escapeHtml(ITEMS[s.itemId]?.name ?? s.itemId)}</strong> ×${s.qty}</li>`;
    })
    .join("");
}

/** Winner stake items waiting for Inventory/Bank claim (flushed on modal close). */
let pendingDuelStakeItems: DuelStakeSlot[] = [];

function flushPendingDuelStake() {
  if (!pendingDuelStakeItems.length || !state) {
    pendingDuelStakeItems = [];
    return;
  }
  const { remaining, banked } = claimStakeToBank(state, pendingDuelStakeItems);
  pendingDuelStakeItems = remaining;
  if (banked.length) pushLog("Leftover stake items were sent to your bank.");
  if (remaining.length) {
    pushLog("Some stake items couldn't fit — bank and inventory are full.");
  }
  pendingDuelStakeItems = [];
}

/** Win/lose stake summary after a duel. */
function openDuelStakeResultUi(result: DuelStakeResult) {
  pendingDuelStakeItems = [...result.pendingItems];
  const title = result.won ? "Duel Victory" : "Duel Defeat";
  const headline = result.won
    ? `You defeated ${escapeHtml(result.opponentName)}`
    : `You were defeated by ${escapeHtml(result.opponentName)}`;
  const listLabel = result.won ? "You won" : "You lost";
  const hasPending = pendingDuelStakeItems.length > 0;
  const claimBtns = result.won
    ? `<div class="pvp-stake-result-actions">
        <button type="button" class="primary" id="pvp-stake-to-inv" ${hasPending ? "" : "disabled"}>Inventory</button>
        <button type="button" id="pvp-stake-to-bank" ${hasPending ? "" : "disabled"}>Bank</button>
        <button type="button" id="pvp-stake-close">Close</button>
      </div>
      <p class="muted pvp-stake-result-note" id="pvp-stake-note">${
        hasPending
          ? "Choose where to put the items. Coins/silver are already in your pouch."
          : "Coins/silver (if any) are already in your pouch."
      }</p>`
    : `<div class="pvp-stake-result-actions">
        <button type="button" class="primary" id="pvp-stake-close">Close</button>
      </div>`;

  openModal(
    title,
    `<div class="pvp-stake-result">
      <p class="pvp-stake-result-head"><strong>${headline}</strong></p>
      <p class="muted" style="margin:0 0 6px">${listLabel}:</p>
      <ul class="pvp-stake-list" id="pvp-stake-result-list">${stakeLinesHtml(result.stake)}</ul>
      ${claimBtns}
    </div>`,
    "panel"
  );

  const refreshPendingNote = (msg?: string) => {
    const note = document.getElementById("pvp-stake-note");
    const invBtn = document.getElementById("pvp-stake-to-inv") as HTMLButtonElement | null;
    const bankBtn = document.getElementById("pvp-stake-to-bank") as HTMLButtonElement | null;
    if (invBtn) invBtn.disabled = pendingDuelStakeItems.length === 0;
    if (bankBtn) bankBtn.disabled = pendingDuelStakeItems.length === 0;
    if (note) {
      note.textContent =
        msg ??
        (pendingDuelStakeItems.length
          ? "Choose where to put the remaining items."
          : "All items claimed. You can close this window.");
    }
  };

  document.getElementById("pvp-stake-close")?.addEventListener("click", () => {
    flushPendingDuelStake();
    closeModal();
    renderHud();
  });

  document.getElementById("pvp-stake-to-inv")?.addEventListener("click", () => {
    if (!state || !pendingDuelStakeItems.length) return;
    const { remaining, banked, inventored } = claimStakeToInventory(state, pendingDuelStakeItems);
    pendingDuelStakeItems = remaining;
    if (banked.length) {
      refreshPendingNote("Inventory is full, items been placed in the bank.");
      pushLog("Inventory is full, items been placed in the bank.");
    } else if (remaining.length) {
      refreshPendingNote("Bank and inventory are full — some items are still waiting.");
    } else if (inventored.length) {
      refreshPendingNote("All items placed in your inventory.");
    }
    renderHud();
  });

  document.getElementById("pvp-stake-to-bank")?.addEventListener("click", () => {
    if (!state || !pendingDuelStakeItems.length) return;
    const { remaining, banked } = claimStakeToBank(state, pendingDuelStakeItems);
    pendingDuelStakeItems = remaining;
    if (remaining.length) {
      refreshPendingNote("Bank is full — some items are still waiting. Try Inventory.");
    } else if (banked.length) {
      refreshPendingNote("All items placed in your bank.");
    }
    renderHud();
  });
}

function refreshPvpRulesModal(duel: ActiveDuel) {
  const body = modalRoot.querySelector(".modal-body");
  if (!body || !modalRoot.querySelector(".pvp-rules")) {
    openPvpRulesModal(duel);
    return;
  }
  const storageFull = !!state && !state.hasItemStorageRoom();
  body.innerHTML = buildDuelRulesHtml(duel, duelInvOptionsHtml(), {
    storageFull,
    myEquipment: state?.save.equipment ?? {},
  });
  wirePvpRulesModal(duel);
}

function pvpWeaponStyle(): {
  isMagic: boolean;
  isArchery: boolean;
  isMelee: boolean;
  reach: number;
  style: "melee" | "magic" | "ranged";
} {
  const eq = equipmentWithoutDisabledSlots(
    state?.save.equipment ?? {},
    pvp?.duel?.myDisabledSlots
  );
  const weapon = eq.weapon ?? "";
  const isMagic = !!weapon && (weapon.includes("wand") || weapon.includes("staff") || weapon.includes("tome"));
  const isArchery = !!weapon && (weapon.includes("bow") || weapon.includes("crossbow"));
  const isMelee = !isMagic && !isArchery;
  return {
    isMagic,
    isArchery,
    isMelee,
    reach: isMagic || isArchery ? 7 : 1.7,
    style: isMagic ? "magic" : isArchery ? "ranged" : "melee",
  };
}

function stopPvpCombat(silent = false) {
  const was = pvpFighting || !!session?.pvpOpponent;
  pvpFighting = false;
  session?.setPvpOpponent(null);
  if (world) world.pvpFaceId = null;
  if (was && !silent) pushLog("[Combat] Stopped PVP fight.");
  checkPendingLogout();
}

/** Free Home Teleport — blue orbs, shrink, warp to spawn, grow back. */
function castHomeTeleport() {
  if (!world || !state || !session) return;
  if (world.isHomeTeleporting() || world.isAltarRefining()) {
    pushLog("You're already casting…");
    return;
  }
  if (pvp?.duel?.phase === "active") {
    pushLog("Can't Home Teleport during a duel.");
    return;
  }
  if (session.combatTarget) session.stopCombat();
  stopPvpCombat(true);
  stopPlayerFollow(true);
  if (session.pendingSpark) session.pendingSpark = false;
  const ok = world.playHomeTeleport(() => {
    state!.save.position = { x: 0, y: 0, z: 0 };
    presence?.sendPose(buildPresencePose());
    pushLog("You arrive at spawn.");
    renderHud();
  });
  if (!ok) {
    pushLog("Can't teleport right now.");
    return;
  }
  sfx.homeTeleport();
  pushLog("Home Teleport…");
  renderHud();
}

/** Teleport to House — 1 Energy Shard · only if you own a lot. */
function castHouseTeleport() {
  if (!world || !state || !session) return;
  if (!state.save.home) {
    pushLog("Buy a home at the Housing portal first.");
    return;
  }
  if (world.isHomeTeleporting() || world.isAltarRefining()) {
    pushLog("You're already casting…");
    return;
  }
  if (pvp?.duel?.phase === "active") {
    pushLog("Can't teleport during a duel.");
    return;
  }
  if (!state.removeItem("energy_shard", 1)) {
    pushLog("Teleport to House needs 1 Energy Shard.");
    return;
  }
  if (session.combatTarget) session.stopCombat();
  stopPvpCombat(true);
  stopPlayerFollow(true);
  if (session.pendingSpark) session.pendingSpark = false;
  const ok = world.playHomeTeleport(() => {
    enterOwnHome(state!, world!);
    presence?.sendPose(buildPresencePose());
    pushLog("You arrive at your house (−1 Energy Shard).");
    renderHud();
  });
  if (!ok) {
    state.addItem("energy_shard", 1);
    pushLog("Can't teleport right now.");
    return;
  }
  sfx.homeTeleport();
  pushLog("Teleport to House…");
  renderHud();
}

function stopPlayerFollow(silent = false) {
  if (!followTarget) return;
  const name = followTarget.name;
  followTarget = null;
  if (!silent) pushLog(`Stopped following ${name}.`);
}

function startPlayerFollow(playerId: string, playerName: string) {
  if (!world) return;
  if (world.movementBlocked?.()) {
    pushLog("You can't move right now.");
    return;
  }
  const pose = world.getRemotePlayerPose(playerId);
  if (!pose || pose.area !== world.getAreaId()) {
    pushLog("They're not nearby.");
    return;
  }
  // Encounter duels are rooted — no follow chase
  if (pvp?.duel?.phase === "active" && pvp.duel.opponentId === playerId && pvp.duel.rules.mode === "encounter") {
    pushLog("Encounter duels are rooted — no follow.");
    return;
  }
  if (pvp?.duel?.phase === "active" && pvp.duel.opponentId === playerId && !pvp.duel.rules.movement) {
    pushLog("Movement is off for this duel — walk into range manually.");
    return;
  }
  const same = followTarget?.id === playerId;
  followTarget = { id: playerId, name: playerName };
  if (!same) pushLog(`Following ${playerName}.`);
  tickPlayerFollow(performance.now(), true);
}

/** Trail behind the followed player; repath when they move. */
function tickPlayerFollow(now: number, force = false) {
  if (!followTarget || !world) return;
  if (world.movementBlocked?.()) return;
  const pose = world.getRemotePlayerPose(followTarget.id);
  if (!pose || pose.area !== world.getAreaId()) {
    pushLog(`${followTarget.name} left the area.`);
    stopPlayerFollow(true);
    return;
  }
  const behindX = pose.x - Math.sin(pose.rotY) * PLAYER_FOLLOW_DIST;
  const behindZ = pose.z - Math.cos(pose.rotY) * PLAYER_FOLLOW_DIST;
  const me = world.getPlayerPos();
  const dist = Math.hypot(me.x - behindX, me.z - behindZ);
  if (!force && dist < 0.45) return;
  if (!force && now - followAt < 220) return;
  followAt = now;
  followWalkSilent = true;
  world.walkTo(behindX, behindZ);
  followWalkSilent = false;
}

/** Attack engages continuous combat (auto-hit + follow), like mob fights. */
function startPvpCombat(opponentId: string, opponentName: string, opts?: { force?: boolean }) {
  if (!pvp?.duel || pvp.duel.phase !== "active" || !world || !state || !session) return;
  const d = pvp.duel;
  if (d.opponentId !== opponentId) return;
  const enc = d.rules.mode === "encounter";
  const { isMagic, isArchery, isMelee } = pvpWeaponStyle();
  // Encounter auto-start still engages even if current style is toggled off
  if (!opts?.force || !enc) {
    if (isMagic && !d.rules.magic) {
      pushLog("Magic is off for this duel.");
      return;
    }
    if (isArchery && !d.rules.archery) {
      pushLog("Archery is off for this duel.");
      return;
    }
    if (isMelee && !d.rules.melee) {
      pushLog("Melee is off for this duel.");
      return;
    }
  }
  if (session.combatTarget) session.stopCombat();
  session.setPvpOpponent({ id: opponentId, name: opponentName });
  session.pvpAllowSpecials = !!d.rules.specials;
  const switching = pvpFighting;
  pvpFighting = true;
  world.pvpFaceId = opponentId;
  if (!switching) {
    pushLog(enc ? `[Combat] Encounter vs ${opponentName}!` : `[Combat] Fighting ${opponentName}!`);
  }
  const them = world.getRemotePlayerPos(opponentId);
  if (them) world.faceToward(them.x, them.z);
  // Wild duels with movement: auto-trail the opponent while fighting
  if (!enc && d.rules.movement) {
    startPlayerFollow(opponentId, opponentName);
  }
  tryPvpHit(true);
  renderHud();
}

/** Land one PVP swing when in range and weapon ready. */
function tryPvpHit(fromEngage = false) {
  if (!pvpFighting || !pvp?.duel || pvp.duel.phase !== "active" || !world || !state || !session) return;
  const d = pvp.duel;
  const opponentId = d.opponentId;
  const opponentName = d.opponentName;
  const them = world.getRemotePlayerPos(opponentId);
  const me = world.getPlayerPos();
  if (!them || them.area !== world.getAreaId()) {
    if (fromEngage) pushLog("Opponent left the area.");
    return;
  }
  const dist = Math.hypot(me.x - them.x, me.z - them.z);
  const rules = d.rules;
  const { isMagic, isArchery, isMelee, reach, style } = pvpWeaponStyle();
  if (isMagic && !rules.magic) return;
  if (isArchery && !rules.archery) return;
  if (isMelee && !rules.melee) return;
  const enc = rules.mode === "encounter";
  const hitReach = enc ? Math.max(reach, PVP_ENCOUNTER_REACH) : reach;
  // Melee needs standing beside them — stacked on top (dist ~0) can't swing
  const PVP_MELEE_MIN = 0.55;
  if (isMelee && !enc && dist < PVP_MELEE_MIN) {
    if (fromEngage) pushLog("Step beside them to melee — you can't fight stacked on top.");
    return;
  }
  if (!enc && !rules.movement && dist > hitReach) {
    if (fromEngage) pushLog("No movement — walk into range first, then Attack.");
    return;
  }
  if (dist > hitReach) {
    if (enc) {
      // Rooted encounter — still allow swings if slightly out (camera/lerp lag)
      if (dist > PVP_ENCOUNTER_REACH + 2) return;
    } else if (rules.movement) {
      if (!followTarget || followTarget.id !== opponentId) {
        startPlayerFollow(opponentId, opponentName);
      }
      if (fromEngage) pushLog(`Closing on ${opponentName}…`);
      return;
    } else {
      if (fromEngage) pushLog("No movement — walk into range first, then Attack.");
      return;
    }
  }
  const ticks = Math.max(1, session.weaponTicks());
  const now = performance.now();
  if (now < pvpNextHitAt) return;
  pvpNextHitAt = now + ticks * 600;
  // Refresh attacker profile each swing (honour disabled duel gear slots)
  const duelEq = equipmentWithoutDisabledSlots(state.save.equipment, d.myDisabledSlots);
  const myProfile = buildDuelCombatProfile({
    skills: state.save.skills,
    equipment: duelEq,
    attackStyle: state.save.attackStyle,
    activeStrengthBoost: () => state!.activeStrengthBoost(),
    activeArcheryBoost: () => state!.activeArcheryBoost(),
    activeMagicBoost: () => state!.activeMagicBoost(),
  });
  d.myProfile = myProfile;
  const their =
    d.theirProfile ??
    ({
      atk: 1,
      str: 1,
      def: 1,
      magic: 1,
      archery: 1,
      hitpoints: d.theirMaxHp,
      attackBonus: 0,
      strengthBonus: 0,
      rangedBonus: 0,
      magicBonus: 0,
      defenceBonus: 0,
      attackStyle: "accurate" as const,
      weaponId: "",
    } satisfies DuelCombatProfile);
  let dmg = 0;
  if (isMagic) dmg = rollPvpMagicDamage(myProfile, their, duelEq);
  else if (isArchery) dmg = rollPvpRangedDamage(myProfile, their, duelEq);
  else dmg = rollPvpMeleeDamage(myProfile, their, duelEq);
  world.faceToward(them.x, them.z);
  world.playAttackSwing(style);
  if (dmg <= 0) {
    spawnSplat({ x: them.x, y: 1.2, z: them.z }, "0", "zero");
    pushLog(`You miss ${opponentName}.`);
  } else {
    spawnSplat({ x: them.x, y: 1.2, z: them.z }, String(dmg), style);
    pvp.dealHit(dmg, { style });
    pushLog(`You hit ${opponentName} for ${dmg}.`);
  }
  updatePvpBanner();
  renderHud();
}

function tickPvpCombat(now: number) {
  if (!pvp?.duel || pvp.duel.phase !== "active") {
    if (pvpFighting) stopPvpCombat(true);
    return;
  }
  if (!pvpFighting) return;
  if (!world) return;
  const id = pvp.duel.opponentId;
  const them = world.getRemotePlayerPos(id);
  if (!them || them.area !== world.getAreaId()) return;
  if (pvpFighting) tryPvpHit(false);
}

function wirePvpRulesModal(_duel: ActiveDuel) {
  modalRoot.querySelectorAll("[data-pvp-rule]").forEach((el) => {
    el.addEventListener("click", () => {
      const key = (el as HTMLElement).dataset.pvpRule as DuelRuleKey;
      if (!pvp?.duel) return;
      pvp.setRule(key, !pvp.duel.rules[key]);
    });
  });
  modalRoot.querySelectorAll("[data-pvp-mode]").forEach((el) => {
    el.addEventListener("click", () => {
      const mode = (el as HTMLElement).dataset.pvpMode;
      if (mode === "wild" || mode === "encounter") pvp?.setRule("mode", mode);
    });
  });
  modalRoot.querySelectorAll("[data-pvp-gear-slot]").forEach((el) => {
    el.addEventListener("click", () => {
      const slot = (el as HTMLElement).dataset.pvpGearSlot as
        | "hat"
        | "cape"
        | "top"
        | "bottoms"
        | "shield"
        | "weapon"
        | "amulet"
        | "ammo"
        | undefined;
      if (!slot || !pvp?.duel) return;
      pvp.toggleDisabledSlot(slot);
    });
  });
  document.getElementById("pvp-ready")?.addEventListener("click", () => {
    if (!pvp?.duel) return;
    pvp.setReady(!pvp.duel.myReady);
  });
  document.getElementById("pvp-cancel")?.addEventListener("click", () => pvp?.abort());

  const applyStake = (next: DuelStakeSlot[]) => pvp?.setMyStake(next);

  document.getElementById("pvp-stake-gold-set")?.addEventListener("click", () => {
    if (!pvp?.duel || !state) return;
    const raw = Number((document.getElementById("pvp-stake-gold") as HTMLInputElement | null)?.value ?? 0);
    const qty = Math.max(0, Math.floor(raw));
    if (qty > (state.save.gold ?? 0)) {
      pushLog(`You only have ${state.save.gold} coins.`);
      return;
    }
    const rest = pvp.duel.myStake.filter((s) => s.itemId !== DUEL_STAKE_GOLD_ID);
    applyStake(qty > 0 ? [{ itemId: DUEL_STAKE_GOLD_ID, qty }, ...rest] : rest);
  });

  document.getElementById("pvp-stake-silver-set")?.addEventListener("click", () => {
    if (!pvp?.duel || !state) return;
    const raw = Number((document.getElementById("pvp-stake-silver") as HTMLInputElement | null)?.value ?? 0);
    const qty = Math.max(0, Math.floor(raw));
    if (qty > state.silverBalance()) {
      pushLog(`You only have ${state.silverBalance()} silver.`);
      return;
    }
    const rest = pvp.duel.myStake.filter((s) => s.itemId !== DUEL_STAKE_SILVER_ID);
    applyStake(qty > 0 ? [{ itemId: DUEL_STAKE_SILVER_ID, qty }, ...rest] : rest);
  });

  document.getElementById("pvp-stake-add")?.addEventListener("click", () => {
    if (!pvp?.duel || !state) return;
    if (!state.hasItemStorageRoom()) {
      pushLog("Everything is full, you can only stake coins.");
      return;
    }
    const itemId = (document.getElementById("pvp-stake-inv") as HTMLSelectElement | null)?.value ?? "";
    const qty = Math.max(
      1,
      Math.floor(Number((document.getElementById("pvp-stake-qty") as HTMLInputElement | null)?.value ?? 1))
    );
    if (!itemId || !ITEMS[itemId]) return;
    if (state.invQty(itemId) < qty) {
      pushLog("You don't have that many.");
      return;
    }
    const stake = [...pvp.duel.myStake];
    const existing = stake.find((s) => s.itemId === itemId);
    if (existing) existing.qty += qty;
    else stake.push({ itemId, qty });
    applyStake(stake);
  });

  modalRoot.querySelectorAll("[data-pvp-unstake]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!pvp?.duel) return;
      const idx = Number((el as HTMLElement).dataset.pvpUnstake);
      const items = pvp.duel.myStake.filter(
        (s) => s.itemId !== DUEL_STAKE_GOLD_ID && s.itemId !== DUEL_STAKE_SILVER_ID
      );
      if (!Number.isFinite(idx) || idx < 0 || idx >= items.length) return;
      items.splice(idx, 1);
      const gold = pvp.duel.myStake.find((s) => s.itemId === DUEL_STAKE_GOLD_ID);
      const silver = pvp.duel.myStake.find((s) => s.itemId === DUEL_STAKE_SILVER_ID);
      applyStake([...(gold ? [gold] : []), ...(silver ? [silver] : []), ...items]);
    });
  });
}

/**
 * Load the published World 1 map from the server.
 * Player World always applies it. Dev World seeds from it when the local draft
 * is missing/empty/older — so Dev matches World 1 instead of the old default map.
 */
async function pullPublishedWorldLayout(reason?: string) {
  if (!world) return;
  try {
    const res = await api.fetchWorldLayout();
    if (!res.layout || typeof res.layout !== "object") return;
    const layout = { ...(res.layout as MapLayout) };
    if (layout.version !== 1 && layout.version !== 2) return;
    const publishedAt = Number(res.updatedAt) || Number(layout.updatedAt) || 0;
    if (publishedAt) layout.updatedAt = publishedAt;

    if (authMapMode === "player") {
      world.applyLayout(layout);
      pushLog(
        reason
          ? `World 1 map synced (${reason}).`
          : `World 1 map loaded${res.publishedBy ? ` · last UPDATE by ${res.publishedBy}` : ""}.`
      );
      return;
    }

    // Dev World — match World 1 unless there's a newer local editor draft
    const local = loadLayoutFromStorage("dev");
    const localAt = Number(local?.updatedAt) || 0;
    const localAreas = local?.byArea ? Object.keys(local.byArea).length : 0;
    const staleOrEmpty = !local || localAreas < 1 || localAt < publishedAt;
    if (!staleOrEmpty) return;
    world.applyLayout(layout);
    pushLog(
      reason
        ? `Dev map synced from World 1 (${reason}).`
        : `Dev map matched to World 1${res.publishedBy ? ` · last UPDATE by ${res.publishedBy}` : ""}.`
    );
  } catch (err) {
    console.warn("world-layout fetch failed", err);
  }
}

/** @deprecated alias — prefer pullPublishedWorldLayout */
async function pullPublishedPlayerLayout(reason?: string) {
  return pullPublishedWorldLayout(reason);
}

const FEED_RESET_KEY = "va_feed_reset";
const WELCOME_KIND_KEY = "va_welcome_kind";

/** Full page refresh so everyone picks up the new client + published map. */
function scheduleWorldPageReload(msg: string) {
  pushLog(msg);
  try {
    sessionStorage.setItem(FEED_RESET_KEY, "1");
    sessionStorage.setItem(WELCOME_KIND_KEY, "back");
  } catch {
    /* private mode */
  }
  if (worldReloadTimer) return;
  worldReloadTimer = window.setTimeout(() => {
    worldReloadTimer = 0;
    // Never let a hung save block the reload — race persist vs 2s hard cap
    const save = Promise.resolve()
      .then(() => persist(true))
      .catch(() => undefined);
    const cap = new Promise<void>((r) => window.setTimeout(r, 2000));
    void Promise.race([save, cap]).finally(() => {
      try {
        location.reload();
      } catch {
        location.href = location.href;
      }
    });
  }, 800);
}

/** Clear the info/chat feed and show a single welcome line. */
function resetChatFeedWelcome(kind: "new" | "back") {
  infoFeed.innerHTML = "";
  seenChat.clear();
  chatAfter = Date.now();
  pushLog(kind === "new" ? "Welcome to Gaslamp and the orbs!" : "Welcome back!");
}

const WORLD_UPDATE_COUNTDOWN_S = 60;
/** Hero banner stays centered at the top this long, then docks bottom-left. */
const WORLD_UPDATE_BANNER_S = 10;
let worldUpdateCdTimer = 0;
let worldUpdateCdAt = 0;
let worldUpdateBannerDocked = false;
let worldUpdateBannerDockTimer = 0;

/** Staged client build waiting for Apply / 00:00 GMT — not live for logins yet. */
let stagedClientPending = false;
let stagedClientNextAutoAt: number | null = null;
let stagedClientMessage = "";
let stagedClientPollTimer = 0;

const UPDATE_BTN_IDLE = "UPDATE → Player";
const UPDATE_BTN_BUSY = "Updating — click to cancel";

function syncWorldUpdateButton(btn?: HTMLButtonElement | null) {
  const el = btn ?? worldUpdateBtn ?? (document.getElementById("btn-map-update") as HTMLButtonElement | null);
  if (!el) return;
  worldUpdateBtn = el;
  el.disabled = false;
  if (worldUpdatePending) {
    el.textContent = UPDATE_BTN_BUSY;
    el.title = "Click to cancel the world update";
    el.classList.add("updating");
  } else {
    el.textContent = UPDATE_BTN_IDLE;
    el.title = "Chat warns everyone, waits 60s, publishes map, then all pages refresh";
    el.classList.remove("updating");
  }
}

function worldUpdateCountdownLabel(left: number): string {
  return left > 0
    ? `Updating in ${left} seconds — STOP WHAT YOU'RE DOING`
    : "Updating now — STOP WHAT YOU'RE DOING";
}

/** Chip beside Walk/Run — short while the top banner is up, full text after it docks. */
function worldUpdateChipLabel(left: number, full = false): string {
  if (left <= 0) return "NOW";
  return full ? `Updating · ${left}s` : `${left}s`;
}

/** Countdown chip beside the Walk/Run button (under Settings). */
function ensureWorldUpdateCountdownEl(): HTMLElement | null {
  const row =
    (document.querySelector(".tab-bar .run-row") as HTMLElement | null) ||
    (document.querySelector(".run-row") as HTMLElement | null);
  if (!row) return null;
  let cd = row.querySelector("#world-update-countdown") as HTMLElement | null;
  if (!cd) {
    cd = document.createElement("span");
    cd.id = "world-update-countdown";
    cd.className = "world-update-cd";
    cd.hidden = true;
    cd.title = "World update countdown";
    row.appendChild(cd);
  }
  return cd;
}

function ensureClientUpdateChipEl(): HTMLElement | null {
  const host =
    (document.getElementById("dock-money-col") as HTMLElement | null) ||
    (document.querySelector(".dock-money-col") as HTMLElement | null);
  if (!host) return null;
  // Remove old run-row copy if present
  document.querySelectorAll(".run-row #client-update-chip").forEach((el) => el.remove());
  let chip = host.querySelector("#client-update-chip") as HTMLElement | null;
  if (!chip) {
    chip = document.createElement("span");
    chip.id = "client-update-chip";
    chip.className = "client-update-chip";
    chip.hidden = true;
    chip.title = "Staged game update — applies at 00:00 GMT or when Admin presses Apply";
    host.appendChild(chip);
  }
  return chip;
}

function formatGmtClock(at: number): string {
  const d = new Date(at);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${hh}:${mm} GMT`;
}

function syncClientUpdateChip() {
  const chip = ensureClientUpdateChipEl();
  if (!chip) return;
  if (!stagedClientPending) {
    chip.hidden = true;
    chip.classList.remove("has-pending");
    chip.textContent = "";
    return;
  }
  const when = stagedClientNextAutoAt ? formatGmtClock(stagedClientNextAutoAt) : "00:00 GMT";
  chip.hidden = false;
  chip.classList.add("has-pending");
  chip.textContent = `Update\n${when}`;
  chip.title = stagedClientMessage
    ? `${stagedClientMessage} — goes live at ${when} or when Admin applies`
    : `Update ready — goes live at ${when} or when Admin applies`;
}

async function refreshClientReleaseStatus() {
  try {
    const res = await api.fetchClientRelease();
    stagedClientPending = !!res.pending;
    stagedClientNextAutoAt = res.nextAutoAt ?? null;
    stagedClientMessage = String(res.pendingMessage || "");
    syncClientUpdateChip();
    if (activeTab === "settings") {
      lastTabFingerprint = "";
      renderTabContent();
    }
  } catch {
    /* offline */
  }
}

function startClientReleasePolling() {
  if (stagedClientPollTimer) return;
  void refreshClientReleaseStatus();
  stagedClientPollTimer = window.setInterval(() => {
    void refreshClientReleaseStatus();
  }, 60_000);
}

function ensureWorldUpdateBannerEl(): HTMLElement | null {
  return document.getElementById("world-update-banner");
}

function clearWorldUpdateCountdown() {
  if (worldUpdateCdTimer) {
    window.clearInterval(worldUpdateCdTimer);
    worldUpdateCdTimer = 0;
  }
  if (worldUpdateBannerDockTimer) {
    window.clearTimeout(worldUpdateBannerDockTimer);
    worldUpdateBannerDockTimer = 0;
  }
  worldUpdateCdAt = 0;
  worldUpdateBannerDocked = false;
  const cd = document.getElementById("world-update-countdown");
  if (cd) {
    cd.hidden = true;
    cd.textContent = "";
    cd.classList.remove("urgent");
  }
  const banner = ensureWorldUpdateBannerEl();
  if (banner) {
    banner.classList.remove("show", "urgent", "docking", "docked");
    banner.hidden = true;
    banner.textContent = "";
  }
}

function clearWorldUpdateTimers() {
  if (worldUpdateTickTimer) {
    window.clearInterval(worldUpdateTickTimer);
    worldUpdateTickTimer = 0;
  }
  if (worldUpdatePublishTimer) {
    window.clearTimeout(worldUpdatePublishTimer);
    worldUpdatePublishTimer = 0;
  }
  if (worldUpdateBackupTimer) {
    window.clearTimeout(worldUpdateBackupTimer);
    worldUpdateBackupTimer = 0;
  }
}

/** After the intro flash, keep the update message settled above the minimap. */
function dockWorldUpdateBanner() {
  if (worldUpdateBannerDocked) return;
  worldUpdateBannerDocked = true;
  if (worldUpdateBannerDockTimer) {
    window.clearTimeout(worldUpdateBannerDockTimer);
    worldUpdateBannerDockTimer = 0;
  }
  const banner = ensureWorldUpdateBannerEl();
  const left = Math.max(0, Math.ceil((worldUpdateCdAt - Date.now()) / 1000));
  if (banner) {
    banner.hidden = false;
    banner.textContent = worldUpdateCountdownLabel(left);
    banner.classList.add("show", "docked");
    banner.classList.remove("docking");
    banner.classList.toggle("urgent", left <= 10);
  }
  const chip = ensureWorldUpdateCountdownEl();
  if (chip) {
    chip.hidden = true;
    chip.textContent = "";
  }
}

function startWorldUpdateCountdown(at: number) {
  worldUpdateCdAt = at;
  worldUpdateBannerDocked = false;
  const banner = ensureWorldUpdateBannerEl();
  const cd = ensureWorldUpdateCountdownEl();
  if (worldUpdateCdTimer) window.clearInterval(worldUpdateCdTimer);
  if (worldUpdateBannerDockTimer) window.clearTimeout(worldUpdateBannerDockTimer);

  const left0 = Math.max(0, Math.ceil((at - Date.now()) / 1000));
  if (banner) {
    banner.classList.remove("docked", "docking", "show", "urgent");
    banner.hidden = false;
    banner.textContent = worldUpdateCountdownLabel(left0);
    // Force layout so the slide-from-top transition actually plays
    void banner.offsetWidth;
  }
  if (cd) {
    cd.hidden = true;
    cd.textContent = "";
  }

  const paint = () => {
    const left = Math.max(0, Math.ceil((worldUpdateCdAt - Date.now()) / 1000));
    const label = worldUpdateCountdownLabel(left);
    const urgent = left <= 10;
    if (banner) {
      banner.hidden = false;
      banner.textContent = label;
      banner.classList.toggle("docked", worldUpdateBannerDocked);
      banner.classList.toggle("urgent", urgent);
    }
    if (cd) {
      cd.hidden = true;
      cd.textContent = "";
    }
    if (left <= 0) {
      window.clearInterval(worldUpdateCdTimer);
      worldUpdateCdTimer = 0;
    }
  };
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      banner?.classList.add("show");
      paint();
    });
  });
  worldUpdateCdTimer = window.setInterval(paint, 250);

  const remainingMs = Math.max(0, at - Date.now());
  const bannerMs = Math.min(WORLD_UPDATE_BANNER_S * 1000, Math.max(0, remainingMs - 500));
  if (bannerMs <= 0) {
    dockWorldUpdateBanner();
  } else {
    worldUpdateBannerDockTimer = window.setTimeout(() => {
      worldUpdateBannerDockTimer = 0;
      dockWorldUpdateBanner();
    }, bannerMs);
  }
}

/** Cancel a pending Admin UPDATE (local + notify other clients). */
function cancelPlayerWorldUpdate(opts?: { silent?: boolean; remote?: boolean }) {
  if (!worldUpdatePending && !worldUpdateCdAt && !opts?.remote) return;
  worldUpdateGen += 1;
  worldUpdatePending = false;
  clearWorldUpdateTimers();
  clearWorldUpdateCountdown();
  syncWorldUpdateButton();
  if (!opts?.silent) {
    pushLog(opts?.remote ? "World update cancelled." : "Update cancelled — nothing published.");
  }
  if (!opts?.remote) {
    presence?.sendWorldReloadCancel();
    void api.sendChat("Update cancelled").catch(() => {});
  }
}

/**
 * Admin UPDATE → Player: announce in chat, wait 60s, publish layout, then everyone reloads.
 * Click again while counting down to cancel.
 */
async function schedulePlayerWorldUpdate(btn: HTMLButtonElement | null) {
  if (!world || !state) return;
  if (authMapMode !== "dev") {
    pushLog("UPDATE is Admin World only.");
    return;
  }
  if (worldUpdatePending) {
    cancelPlayerWorldUpdate();
    return;
  }
  worldUpdatePending = true;
  worldUpdateGen += 1;
  const gen = worldUpdateGen;
  worldUpdateBtn = btn;
  syncWorldUpdateButton(btn);

  const draft = world.captureLayout();
  const published = toPlayerPublishLayout(draft);
  const at = Date.now() + WORLD_UPDATE_COUNTDOWN_S * 1000;
  try {
    await api.sendChat("Updating in 60 seconds");
  } catch {
    pushLog("Could not post chat warning — continuing countdown.");
  }
  if (gen !== worldUpdateGen || !worldUpdatePending) return;

  presence?.sendWorldReloadSoon(WORLD_UPDATE_COUNTDOWN_S, at);
  startWorldUpdateCountdown(at);
  pushLog("Updating in 60 seconds — click the button again to cancel.");

  const tickMarks = new Set([30, 10, 5]);
  worldUpdateTickTimer = window.setInterval(() => {
    if (gen !== worldUpdateGen || !worldUpdatePending) {
      window.clearInterval(worldUpdateTickTimer);
      worldUpdateTickTimer = 0;
      return;
    }
    const left = Math.max(0, Math.ceil((at - Date.now()) / 1000));
    syncWorldUpdateButton();
    if (tickMarks.has(left)) {
      tickMarks.delete(left);
      pushLog(`Updating in ${left} seconds — stop what you're doing.`);
    }
    if (left <= 0) {
      window.clearInterval(worldUpdateTickTimer);
      worldUpdateTickTimer = 0;
    }
  }, 250);

  worldUpdatePublishTimer = window.setTimeout(() => {
    void (async () => {
      if (gen !== worldUpdateGen || !worldUpdatePending) return;
      worldUpdatePublishTimer = 0;
      if (worldUpdateTickTimer) {
        window.clearInterval(worldUpdateTickTimer);
        worldUpdateTickTimer = 0;
      }
      if (worldUpdateBtn) {
        worldUpdateBtn.disabled = true;
        worldUpdateBtn.textContent = "Publishing…";
      }
      try {
        await api.sendChat("Update complete — refreshing…");
      } catch {
        /* ok */
      }
      if (gen !== worldUpdateGen) return;
      try {
        const res = await api.publishWorldLayout(published, DEV_GATE_KEY);
        if (gen !== worldUpdateGen) return;
        saveLayoutToStorage(published, "player");
        worldUpdatePending = false;
        pushLog(
          `Player World published (${new Date(res.updatedAt).toLocaleTimeString()}) — refreshing…`
        );
        scheduleWorldPageReload("Refreshing for the new world update…");
        // Absolute failsafe if schedule was skipped / blocked
        window.setTimeout(() => {
          try {
            location.reload();
          } catch {
            location.href = location.href;
          }
        }, 4500);
      } catch (err) {
        worldUpdatePending = false;
        clearWorldUpdateCountdown();
        syncWorldUpdateButton();
        pushLog(`UPDATE failed: ${(err as Error).message}`);
      }
    })();
  }, WORLD_UPDATE_COUNTDOWN_S * 1000);
}

function startPresence(u: AuthUser) {
  stopPresence();
  if (!world) return;
  // First seconds: only 2 remote KayKit mounts while props finish streaming
  beginRemoteCapSoftStart(8000);
  const ctrl = ensurePvpController(u);
  const tradeCtrl = ensureTradeController(u);
  presence = new WorldPresence({
    onWelcome: (selfId, players) => {
      if (session) session.selfPlayerId = selfId;
      world?.clearRemotePlayers();
      onlineFriendNames.clear();
      onlineIdToName.clear();
      remoteHomeDirectory.clear();
      for (const p of players) {
        world?.upsertRemotePlayer(p);
        if (p.id !== selfId && p.username) noteOnlinePlayer(p.id, p.username);
        noteRemoteHome(p);
      }
      setLivePlayerCount(Math.max(1, players.length));
      world?.applyGroundLootVisibility(selfId);
      void refreshMail();
    },
    onJoin: (p) => {
      world?.upsertRemotePlayer(p);
      if (p.username) noteOnlinePlayer(p.id, p.username);
      else refreshLivePlayerCountFromPresence();
      noteRemoteHome(p);
    },
    onLeave: (id) => {
      noteOfflinePlayer(id);
      remoteHomeDirectory.delete(id);
      world?.removeRemotePlayer(id);
      for (const [nodeId, holder] of [...encounterLocks.entries()]) {
        if (holder === id) encounterLocks.delete(nodeId);
      }
      if (trade?.trade?.partnerId === id) trade.cancel("Trade partner left.");
    },
    onPose: (p) => {
      world?.upsertRemotePlayer(p);
      if (p.username) noteOnlinePlayer(p.id, p.username);
      noteRemoteHome(p);
    },
    onHomeVisit: (msg) => {
      if (!state || !world) return;
      if (msg.type === "home_visit_req") {
        const home = asHome(state.save.home);
        if (!home) {
          presence?.sendHomeVisitOffer(msg.fromId, { refused: "No home on this account." });
          return;
        }
        const friend = (state.save.friends ?? []).some(
          (f) => f.username.toLowerCase() === msg.fromName.toLowerCase()
        );
        if (home.access === "locked" && !friend) {
          presence?.sendHomeVisitOffer(msg.fromId, { refused: "That house is private." });
          return;
        }
        if (home.access === "doorbell" && !friend) {
          presence?.sendHomeVisitOffer(msg.fromId, {
            refused: "Doorbell — friends may enter; wait for the owner otherwise.",
          });
          pushLog(`${msg.fromName} rang your doorbell.`);
          return;
        }
        // Snapshot without inventory bag (visitors don't need the owner's bag)
        const snap: PlayerHomeSave = {
          ...home,
          inventory: [],
          placed: home.placed.map((p) => ({ ...p })),
        };
        presence?.sendHomeVisitOffer(msg.fromId, { home: snap });
        pushLog(`${msg.fromName} is visiting your house.`);
        return;
      }
      if (msg.type === "home_visit_offer") {
        if (msg.refused || !msg.home) {
          pushLog(msg.refused || `${msg.fromName}'s house refused the visit.`);
          return;
        }
        if (session?.inFight?.() || combatBlocksLogout()) {
          pushLog("You can't visit a house while in combat.");
          return;
        }
        const guestHome = msg.home as PlayerHomeSave;
        const area = homeAreaIdForOwner(msg.fromId);
        world.enterPlayerHome(area, guestHome, { owner: false });
        pushLog(`Visiting ${msg.fromName}'s house.`);
        renderHud();
      }
    },
    onPvp: (msg) => ctrl.handleNet(msg),
    onTrade: (msg) => tradeCtrl.handleNet(msg as unknown as Record<string, unknown>),
    onWhisper: (msg) => {
      if (!msg.text) return;
      appendPrivateChat(msg.fromName, msg.text, false);
      showPmToast(msg.fromName, msg.text);
    },
    onLoot: (msg) => {
      if (!world || !state) return;
      if (msg.type === "loot_spawn") {
        const drop = msg.drop;
        if (!drop?.id || !drop.itemId) return;
        if (state.save.groundItems.some((g) => g.id === drop.id)) return;
        if (world.dynamicNodes.some((n) => n.id === drop.id)) return;
        world.spawnGroundItem(drop, true);
        world.applyGroundLootVisibility(session?.selfPlayerId ?? presence?.getSelfId() ?? null);
      } else if (msg.type === "loot_gone") {
        world.removeDynamicNode(msg.id);
        state.save.groundItems = state.save.groundItems.filter((g) => g.id !== msg.id);
      } else if (msg.type === "mob_kill_ok") {
        session?.onMobKillClaimOk(msg.nodeId);
      } else if (msg.type === "mob_kill_deny") {
        session?.onMobKillClaimDeny(msg.nodeId);
      } else if (msg.type === "mob_killed") {
        if (msg.fromId && msg.fromId !== (session?.selfPlayerId ?? "")) {
          session?.onRemoteMobKilled(msg.nodeId, msg.fromId);
        }
      } else if (msg.type === "mob_hit") {
        if (msg.fromId && msg.fromId !== (session?.selfPlayerId ?? "")) {
          session?.applyRemoteFoeHit(msg.nodeId, msg.damage, msg.fromId);
        }
      } else if (msg.type === "encounter_locks") {
        encounterLocks.clear();
        for (const lock of msg.locks ?? []) {
          if (lock?.nodeId && lock?.holderId) encounterLocks.set(lock.nodeId, lock.holderId);
        }
      } else if (msg.type === "encounter_claim") {
        if (msg.nodeId && msg.fromId) encounterLocks.set(msg.nodeId, msg.fromId);
      } else if (msg.type === "encounter_release") {
        if (msg.nodeId) {
          const holder = encounterLocks.get(msg.nodeId);
          if (!msg.fromId || holder === msg.fromId) encounterLocks.delete(msg.nodeId);
        }
      } else if (msg.type === "encounter_busy") {
        if (msg.nodeId && session?.getCombatTargetId() === msg.nodeId) {
          state.log(`[Combat] That foe is already in an encounter.`);
          session.stopCombat();
        }
      }
    },
    onLayoutUpdated: (updatedAt, reload) => {
      if (reload) {
        scheduleWorldPageReload("World update live — refreshing…");
        return;
      }
      // Soft pull without full reload (legacy / non-reload notify)
      void pullPublishedWorldLayout(`live update ${new Date(updatedAt).toLocaleTimeString()}`);
    },
    onWeaponPosesUpdated: () => {
      void (async () => {
        try {
          const wp = await api.fetchWeaponPoses();
          if (wp.poses && Object.keys(wp.poses).length) {
            mergePublishedWeaponPoses(wp.poses);
            world?.reapplyWeaponPosesFromStore();
            syncPlayerVisual({ force: true });
          }
        } catch {
          /* ignore */
        }
      })();
    },
    onWorldReloadSoon: ({ inSec, at, fromName }) => {
      // Another admin started an update — don't treat as our pending publish
      if (!worldUpdatePending) worldUpdateGen += 1;
      const gen = worldUpdateGen;
      pushLog(
        `Updating in ${inSec} seconds${fromName ? ` (${fromName})` : ""} — stop what you're doing.`
      );
      startWorldUpdateCountdown(at);
      if (worldUpdateBackupTimer) {
        window.clearTimeout(worldUpdateBackupTimer);
        worldUpdateBackupTimer = 0;
      }
      // Backup: if layout_updated is missed, still refresh shortly after the scheduled time.
      const delay = Math.max(2000, at - Date.now() + 2500);
      worldUpdateBackupTimer = window.setTimeout(() => {
        worldUpdateBackupTimer = 0;
        if (gen !== worldUpdateGen) return;
        if (worldReloadTimer) return;
        if (!worldUpdateCdAt) return;
        scheduleWorldPageReload("World update window ended — refreshing…");
      }, delay);
    },
    onWorldReloadCancel: ({ fromName }) => {
      const had = !!worldUpdateCdAt || worldUpdatePending;
      cancelPlayerWorldUpdate({ remote: true, silent: true });
      if (had) pushLog(`Update cancelled${fromName ? ` (${fromName})` : ""}.`);
    },
    onSessionTaken: (message) => handleSessionTaken(message),
  });
  presence.connect({
    username: u.username,
    userId: u.id,
    pose: buildPresencePose(),
    // Player World (1) and Admin World (2) are separate presence rooms
    realm: authMapMode === "dev" ? "admin" : "player",
  });
  let lastPoseSent = "";
  const poseMs = () => (document.hidden ? 2500 : Math.max(450, graphicsProfile().presenceMs));
  const armPoseTimer = () => {
    if (presenceTimer) window.clearInterval(presenceTimer);
    presenceTimer = window.setInterval(() => {
      const pose = buildPresencePose();
      // Skip unchanged poses — was flooding the Durable Object for every idle player
      const key = `${pose.area}|${pose.x.toFixed(2)}|${pose.z.toFixed(2)}|${pose.rotY.toFixed(2)}|${pose.weapon ?? ""}|${pose.petSpecies ?? ""}|${pose.hasHome ? 1 : 0}`;
      if (key === lastPoseSent) return;
      lastPoseSent = key;
      presence?.sendPose(pose);
    }, poseMs());
  };
  armPoseTimer();
  document.addEventListener("visibilitychange", armPoseTimer);
  // Keep a handle so settings can re-arm when graphics tier changes
  (window as unknown as { __armPoseTimer?: () => void }).__armPoseTimer = armPoseTimer;
  if (boostHudTimer) window.clearInterval(boostHudTimer);
  boostHudTimer = window.setInterval(() => {
    if (!state || document.hidden) return;
    if (state.activePotionBoostTimers().length) renderHud();
  }, 1000);
}

function stopPresence() {
  if (presenceTimer) window.clearInterval(presenceTimer);
  presenceTimer = 0;
  if (boostHudTimer) window.clearInterval(boostHudTimer);
  boostHudTimer = 0;
  encounterLocks.clear();
  presence?.disconnect();
  presence = null;
  world?.clearRemotePlayers();
  hidePvpBanner();
}
let skillInfoOpen: SkillId | null = null;
/** Skill cell under pointer — restore XP tip after HUD rebuilds. */
let skillHoverId: SkillId | null = null;
let flashSkill: SkillId | null = null;
let flashUntil = 0;
let activeTab: SideTab = "inv";
let panelMinimized = false;
/** Selected familiar in the Familiars tab detail pane. */
let selectedPetId: string | null = null;
/** Skip side-panel rebuilds when combat/UI ticks don't change the open tab (stops hover flicker). */
let lastTabFingerprint = "";
/** Avoid remounting battle gear every combat HUD tick. */
let lastBattleEquipKey = "";
let battleOpen = false;
let shopOpen: string | null = null;
let bankOpen = false;
/** Active bank tab (0-based). */
let bankUiTab = 0;
/** Swap exchanges slots; insert pushes within the tab. */
let bankDragMode: "swap" | "insert" = "swap";
/** Left-click withdraw amount. */
let bankWithdrawN: 1 | 5 | 10 | "x" = 1;
/** When on, withdraws come out as tokens (stackables ignored). */
let bankTokenMode = false;
/** World position when a modal opened — walk away to close. */
let uiAnchor: { x: number; z: number } | null = null;
const UI_WALK_AWAY = 3.2;
let battleEnemyMaxHp = 1;
let battleHudTargetId: string | null = null;

function pushLog(msg: string, kind: "system" | "combat" | "dialogue" | "deny" = "system") {
  const line = document.createElement("div");
  const cls =
    kind === "combat" || msg.startsWith("[Combat]")
      ? "info-line system combat"
      : kind === "dialogue"
        ? "info-line system dialogue"
        : kind === "deny"
          ? "info-line system deny"
          : "info-line system";
  line.className = cls;
  line.textContent = msg;
  infoFeed.appendChild(line);
  while (infoFeed.childElementCount > 80) infoFeed.firstChild?.remove();
  infoFeed.scrollTop = infoFeed.scrollHeight;
  if (battleOpen && (kind === "combat" || msg.startsWith("[Combat]"))) pushBattleFeed(msg);
}

function appendChat(msg: api.ChatMessage) {
  if (seenChat.has(msg.id)) return;
  seenChat.add(msg.id);
  const row = document.createElement("div");
  row.className = "info-line chat";
  const time = new Date(msg.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  row.innerHTML = `<span class="chat-meta">${time} <strong>${escapeHtml(msg.username)}</strong></span> ${escapeHtml(msg.body)}`;
  infoFeed.appendChild(row);
  while (infoFeed.childElementCount > 80) infoFeed.firstChild?.remove();
  infoFeed.scrollTop = infoFeed.scrollHeight;
  chatAfter = Math.max(chatAfter, msg.created_at);
  // Head bubble for other players (self already showed on send)
  if (user && msg.username !== user.username) {
    showRemoteChatBubble(msg.username, msg.body);
  }
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function syncChatChrome() {
  const strip = document.getElementById("bottom-strip");
  const feed = document.getElementById("info-feed");
  const toggle = document.getElementById("chat-toggle-size");
  const chatTab = document.getElementById("tab-chat-btn") as HTMLButtonElement | null;
  if (strip) strip.classList.toggle("chat-minimized", chatMinimized);
  if (toggle) toggle.textContent = chatMinimized ? "Maximise" : "Minimise";
  // Minimised chat collapses into the dock icon grid as CHAT
  if (chatTab) chatTab.hidden = !chatMinimized;
  if (feed) {
    feed.classList.toggle("chat-channel-public", chatChannel === "public");
    feed.classList.toggle("chat-channel-private", chatChannel === "private");
  }
  document.querySelectorAll("[data-chat-channel]").forEach((btn) => {
    const ch = String((btn as HTMLElement).dataset.chatChannel);
    btn.classList.toggle("active", ch === chatChannel);
  });
  localStorage.setItem("va_chat_min", chatMinimized ? "1" : "0");
}

function appendPrivateChat(from: string, text: string, mine = false) {
  privateChatLog.push({ from, text, at: Date.now() });
  if (privateChatLog.length > 60) privateChatLog.shift();
  const row = document.createElement("div");
  row.className = "info-line chat chat-private";
  const time = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
  const who = mine ? `→ ${from}` : from;
  row.innerHTML = `<span class="chat-meta">${time} <strong>${escapeHtml(who)}</strong> <em>private</em></span> ${escapeHtml(text)}`;
  infoFeed.appendChild(row);
  while (infoFeed.childElementCount > 80) infoFeed.firstChild?.remove();
  infoFeed.scrollTop = infoFeed.scrollHeight;
}

function showPmToast(from: string, text: string) {
  const host = document.getElementById("pm-toast-host");
  if (!host) return;
  const el = document.createElement("div");
  el.className = "pm-toast";
  el.innerHTML = `<strong>${escapeHtml(from)}</strong><div>${escapeHtml(text)}</div>`;
  el.addEventListener("click", () => {
    chatMinimized = false;
    chatChannel = "private";
    syncChatChrome();
    el.remove();
  });
  host.appendChild(el);
  window.setTimeout(() => el.remove(), 5000);
  if (chatMinimized) {
    // Auto toast only — leave minimized until they click
  }
}

function forceShellMobile(): boolean | null {
  const v = new URLSearchParams(location.search).get("view")?.toLowerCase();
  if (v === "mobile" || v === "phone") return true;
  if (v === "desktop" || v === "browser" || v === "pc") return false;
  return null;
}

function isMobileViewport(): boolean {
  const forced = forceShellMobile();
  if (forced !== null) return forced;
  return window.matchMedia("(max-width: 900px), (pointer: coarse)").matches;
}

/** True phone/tablet shell — not a Windows touch laptop that also has a mouse. */
function wantsMobileShell(): boolean {
  const forced = forceShellMobile();
  if (forced !== null) return forced;
  const narrow = window.matchMedia("(max-width: 900px)").matches;
  const coarse = window.matchMedia("(pointer: coarse)").matches;
  const fine = window.matchMedia("(pointer: fine)").matches;
  // Desktop with a real mouse: never show FS gate / native fullscreen prompt
  if (fine && !narrow) return false;
  return narrow || coarse;
}

function syncMobileCamChrome() {
  const show = isMobileViewport() && gameEl.classList.contains("active");
  const pad = document.getElementById("mobile-cam");
  const rot = document.getElementById("mobile-rotate");
  if (pad) pad.hidden = !show;
  if (rot) rot.hidden = !show;
}

/** Bottom-right rotate / re-assert fullscreen shell (Safari landscape needs a gesture). */
async function requestMobileRotateFullscreen() {
  applyMobileFullscreenShell();
  // Prefer locking to the opposite orientation when API allows (Android Chrome).
  try {
    const orient = screen.orientation as ScreenOrientation & {
      lock?: (o: string) => Promise<void>;
    };
    if (typeof orient?.lock === "function") {
      const portrait = window.matchMedia("(orientation: portrait)").matches;
      await orient.lock(portrait ? "landscape" : "portrait").catch(() => undefined);
    }
  } catch {
    /* iOS has no orientation.lock */
  }
  // Do not call requestFullscreen — that pops a second browser prompt.
  nudgeSafariLandscapeChrome();
  applyMobileFullscreenShell();
  window.setTimeout(() => {
    nudgeSafariLandscapeChrome();
    applyMobileFullscreenShell();
  }, 80);
  window.setTimeout(() => applyMobileFullscreenShell(), 320);
  window.setTimeout(() => {
    nudgeSafariLandscapeChrome();
    applyMobileFullscreenShell();
    try {
      world?.resize();
    } catch {
      /* ignore */
    }
  }, 700);
}

/**
 * How many CSS pixels of Safari URL + tab bar are still eating the landscape screen.
 * iOS reports screen size unrotated, so the short side is the landscape height.
 */
function landscapeChromeGap(): number {
  if (window.matchMedia("(orientation: portrait)").matches) return 0;
  const vv = window.visualViewport;
  const visible = vv?.height || window.innerHeight || 0;
  const full = Math.min(screen.width || 0, screen.height || 0);
  const byScreen = full > visible + 24 ? full - visible : 0;
  const byOffset = vv?.offsetTop ?? 0;
  return Math.max(byScreen, byOffset);
}

let safariNudgeLock = false;

/**
 * Safari only collapses the landscape URL + tab bar when the page actually scrolls.
 * overflow:hidden + scrollTo(0,0) was cancelling that. Scroll down, then park at 1px
 * so the bars stay tucked away (scrolling back to 0 brings them back).
 */
function nudgeSafariLandscapeChrome() {
  if (!document.body.classList.contains("mobile-fs")) return;
  if (window.matchMedia("(orientation: portrait)").matches) {
    document.documentElement.classList.remove("safari-nudge", "safari-collapsed");
    document.body.classList.remove("safari-nudge", "safari-collapsed");
    return;
  }
  if (safariNudgeLock) return;
  const gap = landscapeChromeGap();
  // Chrome came back — allow re-nudge even if we thought we were collapsed
  if (gap >= 18) {
    document.documentElement.classList.remove("safari-collapsed");
    document.body.classList.remove("safari-collapsed");
  } else if (document.body.classList.contains("safari-collapsed")) {
    return;
  }
  // Light throttle (orientationchange bypasses via force flag)
  const force = !!(nudgeSafariLandscapeChrome as unknown as { _force?: boolean })._force;
  (nudgeSafariLandscapeChrome as unknown as { _force?: boolean })._force = false;
  const now = Date.now();
  const last = (nudgeSafariLandscapeChrome as unknown as { _at?: number })._at ?? 0;
  if (!force && now - last < 900) return;
  (nudgeSafariLandscapeChrome as unknown as { _at?: number })._at = now;
  safariNudgeLock = true;
  const html = document.documentElement;
  const body = document.body;
  html.classList.add("safari-nudge");
  body.classList.add("safari-nudge");
  const tall = (window.innerHeight || 0) + Math.max(160, gap + 90);
  html.style.height = `${tall}px`;
  body.style.height = `${tall}px`;
  try {
    window.scrollTo(0, Math.max(100, gap + 40));
  } catch {
    /* ignore */
  }
  window.setTimeout(() => {
    try {
      window.scrollTo(0, 1);
    } catch {
      /* ignore */
    }
    html.style.height = "";
    body.style.height = "";
    html.classList.remove("safari-nudge");
    body.classList.remove("safari-nudge");
    html.classList.add("safari-collapsed");
    body.classList.add("safari-collapsed");
    safariNudgeLock = false;
    try {
      world?.resize();
    } catch {
      /* ignore */
    }
  }, 480);
}

function applyMobileFullscreenShell() {
  document.documentElement.classList.add("mobile-fs");
  document.body.classList.add("mobile-fs");
  gameEl.classList.add("mobile-fs");
  syncMobileOrientationClass();
  syncMobileCamChrome();
  // iOS / browsers without Fullscreen API — lock layout to visual viewport
  // Safari landscape still shows chrome; pin #game to the visualViewport box.
  const vv = window.visualViewport;
  const syncVv = () => {
    const portrait = window.matchMedia("(orientation: portrait)").matches;
    // Prefer visualViewport as the source of truth — Safari landscape chrome
    // makes window.innerHeight larger than the paintable area; inflating past
    // vv caused underfill / letterboxing. Match the visible box exactly.
    const vvH = vv?.height ?? 0;
    const vvW = vv?.width ?? 0;
    const h =
      vvH > 40
        ? vvH
        : Math.max(window.innerHeight || 0, document.documentElement.clientHeight || 0);
    const w =
      vvW > 40
        ? vvW
        : Math.max(window.innerWidth || 0, document.documentElement.clientWidth || 0);
    const top = vv?.offsetTop ?? 0;
    const left = vv?.offsetLeft ?? 0;
    document.documentElement.style.setProperty("--vvh", `${h}px`);
    document.documentElement.style.setProperty("--vvw", `${w}px`);
    document.documentElement.style.setProperty("--vvtop", `${top}px`);
    document.documentElement.style.setProperty("--vvleft", `${left}px`);
    if (gameEl.classList.contains("mobile-fs") || gameEl.classList.contains("active")) {
      gameEl.style.top = `${top}px`;
      gameEl.style.left = `${left}px`;
      gameEl.style.width = `${w}px`;
      gameEl.style.height = `${h}px`;
      gameEl.style.maxHeight = `${h}px`;
      gameEl.style.right = "auto";
      gameEl.style.bottom = "auto";
    }
    syncMobileOrientationClass();
    // Keep Three.js buffer matched to the visible shell (avoids stretched clicks)
    try {
      world?.resize();
    } catch {
      /* world may not exist yet */
    }
  };
  syncVv();
  if (!(applyMobileFullscreenShell as unknown as { _bound?: boolean })._bound) {
    (applyMobileFullscreenShell as unknown as { _bound?: boolean })._bound = true;
    vv?.addEventListener("resize", syncVv);
    vv?.addEventListener("scroll", syncVv);
    window.addEventListener("orientationchange", () => {
      (nudgeSafariLandscapeChrome as unknown as { _force?: boolean })._force = true;
      window.setTimeout(() => {
        (nudgeSafariLandscapeChrome as unknown as { _force?: boolean })._force = true;
        nudgeSafariLandscapeChrome();
        syncVv();
      }, 50);
      window.setTimeout(syncVv, 200);
      window.setTimeout(() => {
        (nudgeSafariLandscapeChrome as unknown as { _force?: boolean })._force = true;
        nudgeSafariLandscapeChrome();
        syncVv();
      }, 450);
      window.setTimeout(syncVv, 900);
      // Do NOT re-call requestFullscreen on rotate — that pops a second FS prompt.
    });
    window.addEventListener("resize", syncVv);
    // Safari ignores scroll-to-hide unless it happens inside a user gesture.
    const gestureNudge = () => {
      if (landscapeChromeGap() >= 18) nudgeSafariLandscapeChrome();
    };
    document.addEventListener("touchstart", gestureNudge, { capture: true, passive: true });
    document.addEventListener("pointerdown", gestureNudge, { capture: true, passive: true });
  }
}

/** Track portrait/landscape for shell tweaks — do NOT CSS-rotate #game. */
function syncMobileOrientationClass() {
  const on = document.body.classList.contains("mobile-fs");
  const portrait = window.matchMedia("(orientation: portrait)").matches;
  document.documentElement.classList.toggle("mobile-fs-portrait", on && portrait);
  document.body.classList.toggle("mobile-fs-portrait", on && portrait);
  document.documentElement.classList.toggle("mobile-fs-landscape", on && !portrait);
  document.body.classList.toggle("mobile-fs-landscape", on && !portrait);
}

async function tryElementFullscreen(): Promise<boolean> {
  const targets: Element[] = [gameEl, document.documentElement];
  for (const el of targets) {
    try {
      if (document.fullscreenElement) return true;
      const req = (el as HTMLElement).requestFullscreen;
      if (typeof req === "function") {
        await req.call(el, { navigationUI: "hide" } as FullscreenOptions);
        if (document.fullscreenElement) return true;
      }
      const wk = (el as unknown as { webkitRequestFullscreen?: () => void }).webkitRequestFullscreen;
      if (typeof wk === "function") {
        wk.call(el);
        return true;
      }
    } catch {
      /* try next target */
    }
  }
  return !!document.fullscreenElement;
}

let fsPromptActive = false;
/** Only one enterWorld / FS gate at a time (session restore + form submit raced). */
let enterWorldLock: Promise<void> | null = null;

async function requestMobileFullscreen(): Promise<boolean> {
  applyMobileFullscreenShell();
  // CSS shell only — never call requestFullscreen here (browser adds a 2nd popup).
  window.setTimeout(() => applyMobileFullscreenShell(), 120);
  window.setTimeout(() => applyMobileFullscreenShell(), 400);
  return true;
}

function promptMobileFullscreen(): Promise<boolean> {
  return new Promise((resolve) => {
    if (!wantsMobileShell()) {
      resolve(true);
      return;
    }
    // Already in shell — don't show another gate
    if (document.body.classList.contains("mobile-fs") || fsPromptActive) {
      applyMobileFullscreenShell();
      resolve(true);
      return;
    }
    const existing = document.querySelector(".fullscreen-gate");
    if (existing) {
      // Wait for the in-flight gate instead of stacking a second one
      const btn = existing.querySelector("#fs-yes");
      const done = () => resolve(true);
      btn?.addEventListener("click", done, { once: true });
      // Safety: if gate is orphaned, clear it
      window.setTimeout(() => {
        if (document.body.contains(existing) && fsPromptActive) return;
        resolve(true);
      }, 120_000);
      return;
    }
    fsPromptActive = true;
    const gate = document.createElement("div");
    gate.className = "fullscreen-gate";
    gate.innerHTML = `<div class="fullscreen-gate-card">
      <h2 style="margin:0 0 8px;font-family:var(--font-display);color:var(--accent)">Ready to play</h2>
      <p class="muted" style="margin:0 0 4px">Portrait or landscape — rotate anytime. Same HUD shell either way.</p>
      <p class="muted" style="margin:0 0 12px">Two fingers: drag to look · pinch to zoom. Or use + / −.</p>
      <div class="modal-actions">
        <button type="button" class="primary" id="fs-yes">Continue</button>
      </div>
    </div>`;
    document.body.appendChild(gate);
    const finish = () => {
      fsPromptActive = false;
      void requestMobileFullscreen();
      // Same tap that enters the shell — Safari will hide landscape chrome on this gesture.
      nudgeSafariLandscapeChrome();
      syncMobileCamChrome();
      gate.remove();
      resolve(true);
    };
    gate.querySelector("#fs-yes")?.addEventListener("click", finish);
  });
}

function unlockAreaMusic(template: string) {
  if (!state) return;
  // Homes keep whatever was playing; start restores the main theme so login music doesn't stick
  if (template === "player_home") return;
  if (template === "start") {
    const selected = state.save.selectedTrack ?? "main";
    if (selected === "main" || !isMusicTrackId(selected)) setMusicTrack("main");
    else setMusicTrack(selected);
    return;
  }
  const track = trackForArea(template);
  if (!track) return;
  const unlocked = new Set(state.save.unlockedTracks ?? ["main"]);
  if (!unlocked.has(track)) {
    unlocked.add(track);
    state.save.unlockedTracks = [...unlocked];
    state.mark();
    const label = MUSIC_TRACKS.find((t) => t.id === track)?.label ?? track;
    pushLog(`Soundtrack unlocked — ${label}`);
  }
  // Area theme always plays while visiting (manual pick still recorded for start / settings)
  setMusicTrack(track);
}

/** Double-confirm in the game UI (not browser alerts) before converting an orb → 250c + 50 shards. */
function confirmConvertFamiliar(petId: string, onConfirm: () => void) {
  if (!state) return;
  const pet = state.save.pets.find((p) => p.id === petId);
  const name = pet ? displayPetName(pet) : "this orb";
  openModal(
    "Convert familiar?",
    `<p>Convert <strong>${escapeHtml(name)}</strong> into <strong>250 coins + 50 shards</strong>?</p>
     <p class="muted" style="margin:8px 0 12px">This permanently removes the orb from your familiar list.</p>
     <div class="trade-actions">
       <button type="button" class="primary" id="convert-yes">Convert</button>
       <button type="button" id="convert-no">Cancel</button>
     </div>`
  );
  document.getElementById("convert-no")?.addEventListener("click", () => closeModal());
  document.getElementById("convert-yes")?.addEventListener("click", () => {
    openModal(
      "Are you sure?",
      `<p><strong>${escapeHtml(name)}</strong> will be gone for good.</p>
       <p class="muted" style="margin:8px 0 12px">Only 250 coins, 50 shards, and a tiny evolve-crystal chance remain.</p>
       <div class="trade-actions">
         <button type="button" class="primary" id="convert-yes2">Yes, convert</button>
         <button type="button" id="convert-no2">Cancel</button>
       </div>`
    );
    document.getElementById("convert-no2")?.addEventListener("click", () => closeModal());
    document.getElementById("convert-yes2")?.addEventListener("click", () => {
      closeModal();
      onConfirm();
    });
  });
}

/** Chat poll — skip when tab hidden; mobile uses 4s to keep the radio asleep. */
let chatPollInFlight = false;
let chatPollDelayMs = 4000;
let chatPollFailStreak = 0;

function chatPollBaseMs() {
  return Math.max(4000, graphicsProfile().chatPollMs);
}

async function pollChat() {
  if (!user || chatPollInFlight) return;
  if (document.hidden) return;
  chatPollInFlight = true;
  try {
    const { messages } = await api.fetchChat(chatAfter);
    for (const m of messages) appendChat(m);
    chatPollFailStreak = 0;
    chatPollDelayMs = chatPollBaseMs();
  } catch {
    chatPollFailStreak = Math.min(6, chatPollFailStreak + 1);
    const base = chatPollBaseMs();
    chatPollDelayMs = Math.min(60_000, base * Math.pow(2, chatPollFailStreak - 1));
  } finally {
    chatPollInFlight = false;
  }
}

function armChatPoll() {
  if (chatTimer) window.clearTimeout(chatTimer);
  chatTimer = 0;
  if (document.hidden) return;
  const tick = () => {
    void (async () => {
      await pollChat();
      if (document.hidden) return;
      chatTimer = window.setTimeout(tick, chatPollDelayMs);
    })();
  };
  chatTimer = window.setTimeout(tick, chatPollDelayMs);
}

function pauseChatPoll() {
  if (chatTimer) window.clearTimeout(chatTimer);
  chatTimer = 0;
}

function hideItemStatTip() {
  itemStatTip.hidden = true;
  itemStatTip.innerHTML = "";
}

function showItemStatTip(anchor: HTMLElement, html: string) {
  if (!html) {
    hideItemStatTip();
    return;
  }
  itemStatTip.innerHTML = html;
  itemStatTip.hidden = false;
  const rect = anchor.getBoundingClientRect();
  const tipW = itemStatTip.offsetWidth || 180;
  const tipH = itemStatTip.offsetHeight || 80;
  let left = rect.left + rect.width / 2 - tipW / 2;
  let top = rect.bottom + 6;
  left = Math.max(8, Math.min(left, window.innerWidth - tipW - 8));
  if (top + tipH > window.innerHeight - 8) top = Math.max(8, rect.top - tipH - 6);
  itemStatTip.style.left = `${left}px`;
  itemStatTip.style.top = `${top}px`;
}

/** Instant hover tip for skills — native title dies on HUD rebuilds / touch. */
function skillXpTipHtml(id: SkillId): string {
  if (!state) return "";
  const sk = state.save.skills[id] ?? { level: 1, xp: 0 };
  const name = SKILL_LABELS[id];
  const level = Math.max(1, Math.floor(sk.level ?? 1));
  if (level >= 100) {
    return `<div class="item-tip-name">${escapeHtml(name)}</div><div>Level 100</div>`;
  }
  const nextLvl = level + 1;
  const xpNow = Math.floor(sk.xp ?? 0);
  const xpLeft = Math.max(0, xpForLevel(nextLvl) - xpNow);
  return `<div class="item-tip-name">${escapeHtml(name)}</div><div>Level ${level}</div><div>${xpLeft.toLocaleString()} XP to level ${nextLvl}</div>`;
}

function showSkillXpTip(anchor: HTMLElement, id: SkillId) {
  skillHoverId = id;
  showItemStatTip(anchor, skillXpTipHtml(id));
}

function hideCtx() {
  ctxMenu.hidden = true;
  ctxMenu.innerHTML = "";
  hideItemStatTip();
}

function showCtx(x: number, y: number, items: { label: string; action: () => void; disabled?: boolean }[]) {
  sfx.ui();
  ctxMenu.innerHTML = "";
  for (const it of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = it.label;
    btn.disabled = !!it.disabled;
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      hideCtx();
      sfx.ui();
      it.action();
      renderHud();
    });
    ctxMenu.appendChild(btn);
  }
  ctxMenu.hidden = false;
  const pad = 8;
  const w = 200;
  const h = items.length * 28 + 6;
  ctxMenu.style.left = `${Math.min(x, window.innerWidth - w - pad)}px`;
  ctxMenu.style.top = `${Math.min(y, window.innerHeight - h - pad)}px`;
}

/** Tap ≤500ms · long-press ≥1000ms. Suppresses click after a long-press. */
const TAP_MAX_MS = 500;
const LONG_PRESS_MS = 1000;

function bindTapOrLongPress(
  el: HTMLElement,
  opts: {
    onTap: () => void;
    onLongPress: (x: number, y: number) => void;
    /** Return true to cancel press and let a drag path take over. */
    onMoveBeyondSlop?: (e: PointerEvent, delta: { dx: number; dy: number }) => boolean;
    /** Touch/pen: vertical-dominant move cancels press and yields to native scroll (no drag). */
    preferScrollOnTouch?: boolean;
    tapMaxMs?: number;
    longPressMs?: number;
    moveSlopPx?: number;
  }
) {
  const tapMax = opts.tapMaxMs ?? TAP_MAX_MS;
  const longMs = opts.longPressMs ?? LONG_PRESS_MS;
  const slop = opts.moveSlopPx ?? 12;
  let timer = 0;
  let startT = 0;
  let startX = 0;
  let startY = 0;
  let pointerId: number | null = null;
  let longFired = false;
  let suppressClick = false;
  let cancelled = false;

  const clearTimer = () => {
    if (timer) {
      window.clearTimeout(timer);
      timer = 0;
    }
  };

  el.addEventListener(
    "pointerdown",
    (e) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      clearTimer();
      longFired = false;
      cancelled = false;
      suppressClick = false;
      pointerId = e.pointerId;
      startT = performance.now();
      startX = e.clientX;
      startY = e.clientY;
      // Touch/pen: custom long-press. Mouse still uses contextmenu for RMB.
      if (e.pointerType === "touch" || e.pointerType === "pen") {
        timer = window.setTimeout(() => {
          timer = 0;
          if (cancelled || pointerId !== e.pointerId) return;
          longFired = true;
          suppressClick = true;
          opts.onLongPress(startX, startY);
        }, longMs);
      }
    },
    { passive: true }
  );

  el.addEventListener(
    "pointermove",
    (e) => {
      if (pointerId !== e.pointerId || cancelled) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.hypot(dx, dy) > slop) {
        // Movement = scroll/drag intent — never treat the eventual click as a tap.
        suppressClick = true;
        const touchy = e.pointerType === "touch" || e.pointerType === "pen";
        if (opts.preferScrollOnTouch && touchy && Math.abs(dy) >= Math.abs(dx) - 2) {
          clearTimer();
          cancelled = true;
          return;
        }
        if (opts.onMoveBeyondSlop?.(e, { dx, dy })) {
          clearTimer();
          cancelled = true;
          return;
        }
        clearTimer();
        cancelled = true;
      }
    },
    { passive: true }
  );

  const end = (e: PointerEvent) => {
    if (pointerId !== e.pointerId) return;
    const held = performance.now() - startT;
    clearTimer();
    pointerId = null;
    if (longFired || cancelled) return;
    // Touch tap: fire onTap if released quickly (don't wait for synthetic click)
    if ((e.pointerType === "touch" || e.pointerType === "pen") && held <= tapMax) {
      suppressClick = true;
      opts.onTap();
    }
  };
  el.addEventListener("pointerup", end);
  el.addEventListener("pointercancel", end);

  el.addEventListener(
    "click",
    (e) => {
      if (suppressClick) {
        e.preventDefault();
        e.stopPropagation();
        suppressClick = false;
        return;
      }
      // Mouse / leftover synthetic click
      opts.onTap();
    },
    true
  );

  el.addEventListener("contextmenu", (e) => {
    e.preventDefault();
    e.stopPropagation();
    clearTimer();
    cancelled = true;
    opts.onLongPress(e.clientX, e.clientY);
  });
}

document.addEventListener("pointerdown", (e) => {
  sfx.unlock();
  if (!ctxMenu.hidden && !ctxMenu.contains(e.target as Node)) hideCtx();
});

const XP_DROPS_KEY = "va_xp_drops";
let xpDropsEnabled = localStorage.getItem(XP_DROPS_KEY) !== "0";

function syncXpBarUi() {
  const bar = document.getElementById("xp-bar");
  const stateEl = document.getElementById("xp-bar-state");
  if (stateEl) stateEl.textContent = xpDropsEnabled ? "ON" : "OFF";
  bar?.classList.toggle("off", !xpDropsEnabled);
}

function toggleXpDrops() {
  xpDropsEnabled = !xpDropsEnabled;
  localStorage.setItem(XP_DROPS_KEY, xpDropsEnabled ? "1" : "0");
  syncXpBarUi();
  if (!xpDropsEnabled) document.getElementById("xp-drops")!.innerHTML = "";
  pushLog(xpDropsEnabled ? "XP drops on." : "XP drops off.");
}

function spawnXpDrop(skill: SkillId, base: number, bonus = 0) {
  if (!xpDropsEnabled || (base <= 0 && bonus <= 0)) return;
  const layer = document.getElementById("xp-drops");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "xp-drop";
  const label = SKILL_LABELS[skill];
  if (bonus > 0) {
    el.innerHTML =
      `<span class="xp-base">+${base}</span>` +
      `<span class="xp-bonus"> +${bonus}</span>` +
      `<span class="xp-skill"> ${label}</span>`;
  } else {
    el.textContent = `+${base} ${label}`;
  }
  layer.appendChild(el);
  while (layer.childElementCount > 6) layer.firstChild?.remove();
  setTimeout(() => el.remove(), 1700);
}

/** Level-up line under the XP bar (same stack as XP drops — readable on mobile). */
function spawnLevelDrop(skill: SkillId, level: number) {
  const layer = document.getElementById("xp-drops");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "xp-drop level-drop";
  el.innerHTML = `<span class="level-drop-mark">▲</span> <span class="level-drop-text">${escapeHtml(
    SKILL_LABELS[skill]
  )} ${level}</span>`;
  layer.appendChild(el);
  while (layer.childElementCount > 7) layer.firstChild?.remove();
  setTimeout(() => el.remove(), 3200);
}

/** Familiar orbit heal — sits under the XP bar for a few seconds. */
function spawnOrbHealToast(amount: number, famName: string) {
  const layer = document.getElementById("xp-drops");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = "orb-heal-toast";
  el.textContent = `Your orb gives you some energy and healed you ${amount} amount`;
  el.title = famName;
  layer.appendChild(el);
  while (layer.childElementCount > 5) layer.firstChild?.remove();
  setTimeout(() => el.remove(), 3800);
}

/** Casino win/lose lines under the XP bar (roulette settles even if the table is closed). */
function spawnCasinoToast(lines: string[], net: number, holdMs = 4200) {
  const layer = document.getElementById("xp-drops");
  if (!layer) return;
  const el = document.createElement("div");
  const long = holdMs >= 8000;
  el.className = `casino-toast ${net >= 0 ? "win" : "lose"}${long ? " long" : ""}`;
  el.innerHTML = lines
    .map((l, i) =>
      i === 0
        ? escapeHtml(l)
        : `<span class="casino-toast-line">${escapeHtml(l)}</span>`
    )
    .join("");
  layer.appendChild(el);
  while (layer.childElementCount > 6) layer.firstChild?.remove();
  setTimeout(() => el.remove(), holdMs);
}

function spawnSplat(
  worldPos: { x: number; y: number; z: number },
  text: string,
  kind: "melee" | "magic" | "ranged" | "zero" | "block" | "heal" | "hurt" | "special"
) {
  if (battleOpen) {
    spawnBattleSplat(text, kind);
    return;
  }
  if (!world) return;
  const scr = world.projectToScreen(worldPos.x, worldPos.y + (kind === "special" ? 0.55 : 0), worldPos.z);
  if (!scr) return;
  const el = document.createElement("div");
  el.className = `splat splat-${kind}`;
  el.textContent = text;
  // Centered on the projected point (CSS translate -50%, -50%)
  el.style.left = `${scr.x}px`;
  el.style.top = `${scr.y}px`;
  splatLayer.appendChild(el);
  requestAnimationFrame(() => el.classList.add("go"));
  setTimeout(() => el.remove(), kind === "special" ? 1400 : 1100);
}

function spawnBattleSplat(
  text: string,
  kind: "melee" | "magic" | "ranged" | "zero" | "block" | "heal" | "hurt" | "special"
) {
  const layer = document.getElementById("battle-splat-layer");
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `splat splat-${kind} battle-splat`;
  el.textContent = text;
  // Player hits land over the foe (right); incoming damage / blocks over the ally (left)
  const overFoe =
    kind === "melee" || kind === "magic" || kind === "ranged" || kind === "zero" || kind === "special";
  el.style.left = overFoe ? "72%" : "22%";
  el.style.top = overFoe ? (kind === "special" ? "28%" : "34%") : "58%";
  layer.appendChild(el);
  requestAnimationFrame(() => el.classList.add("go"));
  setTimeout(() => el.remove(), kind === "special" ? 1400 : 1100);
}

function playSpellFx(
  spell: "water" | "fire" | "earth" | "ghost",
  hit: boolean,
  worldPos: { x: number; y: number; z: number }
) {
  const layer = battleOpen ? document.getElementById("battle-splat-layer") : splatLayer;
  if (!layer) return;
  const el = document.createElement("div");
  el.className = `spell-fx spell-${spell}${hit ? " hit" : ""}`;
  if (battleOpen) {
    el.style.left = "72%";
    el.style.top = "40%";
  } else if (world) {
    const scr = world.projectToScreen(worldPos.x, worldPos.y + 0.4, worldPos.z);
    if (!scr) return;
    el.style.position = "fixed";
    el.style.left = `${scr.x}px`;
    el.style.top = `${scr.y}px`;
  }
  layer.appendChild(el);
  setTimeout(() => el.remove(), spell === "fire" || spell === "ghost" ? 980 : 760);
}

function pushBattleFeed(msg: string) {
  const feed = document.getElementById("battle-feed");
  if (!feed) return;
  const line = document.createElement("div");
  line.textContent = msg.replace(/^\[Combat\]\s*/, "");
  feed.appendChild(line);
  while (feed.childElementCount > 6) feed.firstChild?.remove();
  feed.scrollTop = feed.scrollHeight;
}

function openBattle(node: WorldNode) {
  const screen = document.getElementById("battle-screen");
  if (!screen || !state || !world) return;
  battleOpen = true;
  lastBattleEquipKey = "";
  gameEl.classList.add("battle-open");
  battleHudTargetId = node.id;
  battleEnemyMaxHp = Math.max(1, world.enemyHp.get(node.id) ?? Number(node.meta?.hp ?? 5));
  screen.hidden = false;
  // Keep inventory / skills / chat usable — resize battle canvas into overlay panel
  requestAnimationFrame(() => battleStage?.resize());
  const foeType = String(node.meta?.element ?? (node.meta?.boss ? "ghost" : ""));
  const foeTypeLabel = foeType && foeType in ELEMENT_LABEL ? ELEMENT_LABEL[foeType as keyof typeof ELEMENT_LABEL] : "";
  const foeName = document.getElementById("battle-enemy-name")!;
  foeName.textContent = enemyDisplayName(node, foeTypeLabel || undefined);
  foeName.style.color = foeElementColor(foeType);
  const pet = state.followingPet() ?? state.lightOrb() ?? state.activePet();
  encounterFamiliarPick = pet ? pickEncounterFamiliar(pet) : null;
  const enc = encounterFamiliarPick;
  document.getElementById("battle-pet-name")!.textContent =
    enc?.label ?? pet?.name ?? "No pet";
  document.getElementById("battle-feed")!.innerHTML = "";
  if (!battleStage) {
    const host = document.getElementById("battle-stage-host");
    if (host) battleStage = new BattleStage(host);
  }
  if (battleStage) {
    battleStage.onPetClick = () => {
      session?.lightOrbCharge();
      renderHud();
    };
    battleStage.onOrbitDisperse = () => {
      session?.resolveFamiliarOrbitPoke();
      renderHud();
      refreshBattleHud();
    };
  }
  const arena = resolveBattleArena({
    orbCatch: !!node.meta?.orbCatch,
    weatherZone: world.getActiveWeatherZone(),
    weatherId: world.getWeatherId(),
  });
  screen.dataset.arena = arena;
  battleStage?.show({
    enemy: node,
    petSpeciesId: enc?.speciesId ?? pet?.speciesId ?? null,
    petColor: enc?.color ?? pet?.color,
    petForm: enc?.form,
    petColors: enc?.orbColors ?? pet?.meta?.orbColors,
    petRainbow: !!enc?.rainbow,
    petRockBody: !!enc?.rockBody,
    petMultiAura: !!enc?.multiAura,
    equipment: state.save.equipment,
    appearance: state.save.appearance ?? DEFAULT_APPEARANCE,
    arena,
  });
  syncPlayerVisual();
  refreshBattleHud();
}

function closeBattle() {
  const screen = document.getElementById("battle-screen");
  if (screen) {
    screen.hidden = true;
    delete screen.dataset.arena;
  }
  battleHudTargetId = null;
  battleOpen = false;
  encounterFamiliarPick = null;
  gameEl.classList.remove("battle-open");
  battleStage?.hide();
  document.getElementById("battle-splat-layer")!.innerHTML = "";
}

async function loadShopCatalog(which: string): Promise<ShopOffer[]> {
  if (which !== "general") return shopCatalog(which);
  try {
    const { stock } = await fetchPipStock();
    return generalShopWithConsignment(stock);
  } catch {
    return shopCatalog("general");
  }
}

function shopOfferMatches(offer: ShopOffer, q: string): boolean {
  if (!q) return true;
  const def = ITEMS[offer.itemId];
  const name = (def?.name ?? offer.itemId).toLowerCase();
  const blurb = (offer.blurb ?? "").toLowerCase();
  const id = offer.itemId.toLowerCase();
  return name.includes(q) || blurb.includes(q) || id.includes(q);
}

function shopTileHtml(offer: ShopOffer, i: number, which: string, gold: number): string {
  const def = ITEMS[offer.itemId];
  const stock = offer.consignId ? (offer.qty ?? 0) : (offer.qty ?? 0);
  const unlimited = which === "free" || which === "admin";
  const soldOut = !offer.consignId && !unlimited && stock < 1;
  const can = !soldOut && gold >= offer.price;
  const name = def?.name ?? offer.itemId;
  const stockNote =
    offer.consignId
      ? ` ·×${stock}`
      : unlimited
        ? ""
        : soldOut
          ? " · sold out"
          : ` ·×${stock}`;
  const tip = offer.blurb
    ? `${name} — ${offer.price}c · ${offer.blurb}${soldOut ? " · sold out (restocks over time)" : stockNote ? ` · ${stock} in stock` : ""}`
    : `${name} — ${offer.price} coins${soldOut ? " · sold out" : stockNote ? ` · ${stock} in stock` : ""}`;
  return `<button type="button" class="shop-tile ${can ? "" : "disabled"}" data-buy-idx="${i}" title="${escapeHtml(tip)}" ${can ? "" : "disabled"}>
      ${itemIconMarkup(offer.itemId)}
      <span class="tile-qty"><img class="coin-icon" src="/icons/coins.png" alt="" />${offer.price}${stockNote}</span>
    </button>`;
}

function bindShopBuyTiles(which: string, catalog: ShopOffer[]) {
  modalRoot.querySelectorAll("[data-buy-idx]").forEach((node) => {
    const el = node as HTMLElement;
    const idx = Number(el.dataset.buyIdx);
    const offer = catalog[idx];
    if (!offer) return;
    const price = offer.price;
    const buy = async (qty: number) => {
      if (!state) return;
      const ok = offer.consignId
        ? await buyPipConsignment(state, offer.consignId, price, qty)
        : buyFromShop(state, offer.itemId, which, qty);
      if (ok) {
        sfx.coin();
        const kept =
          (document.getElementById("shop-search") as HTMLInputElement | null)?.value ?? "";
        openShopUi(which, kept);
        renderHud();
      }
    };
    const openBuyMenu = (x: number, y: number) => {
      const unlimited = which === "free" || which === "admin";
      const maxAfford = price > 0 && state ? Math.floor(state.save.gold / price) : unlimited ? 999 : 0;
      const maxStock = unlimited ? 999 : (offer.qty ?? 0);
      showCtx(x, y, [
        {
          label: `Buy 1 (${price}c)`,
          action: () => void buy(1),
          disabled: !state || state.save.gold < price || maxStock < 1,
        },
        {
          label: `Buy 5 (${price * 5}c)`,
          action: () => void buy(5),
          disabled: !state || state.save.gold < price * 5 || maxStock < 5,
        },
        {
          label: "Buy X",
          action: () =>
            askQty(
              "Buy how many?",
              Math.max(1, Math.min(50, maxAfford || 1, maxStock || 1)),
              (n) => void buy(n)
            ),
          disabled: maxAfford < 1 || maxStock < 1,
        },
        {
          label: "Research",
          action: () => {
            session?.researchItem(offer.itemId);
            renderHud();
          },
        },
      ]);
    };
    bindTapOrLongPress(el, {
      onTap: () => {
        const name = ITEMS[offer.itemId]?.name ?? offer.itemId;
        pushLog(`${name} costs ${price}c to buy.`);
      },
      // Right-click / long-press only — no left-click buy
      onLongPress: openBuyMenu,
    });
  });
}

/** Filter shop tiles without rebuilding the search input (keeps typing focus). */
function filterShopGrid(which: string, fullCatalog: ShopOffer[], searchQuery: string) {
  if (!state) return;
  const gold = state.save.gold;
  const q = searchQuery.trim().toLowerCase();
  const catalog = fullCatalog.filter((offer) => shopOfferMatches(offer, q));
  const grid = modalRoot.querySelector(".shop-grid");
  if (!grid) return;
  const goldEl = modalRoot.querySelector(".gold-stat strong");
  if (goldEl) goldEl.textContent = String(gold);
  grid.innerHTML =
    catalog.map((offer, i) => shopTileHtml(offer, i, which, gold)).join("") ||
    `<p class="muted" style="grid-column:1/-1;margin:8px 0">No items match “${escapeHtml(searchQuery)}”.</p>`;
  bindShopBuyTiles(which, catalog);
}

const SILVER_PACKS: { id: string; silver: number; gbp: number; once?: boolean; label?: string }[] = [
  { id: "silver_starter", silver: 50, gbp: 0.5, once: true, label: "New player deal" },
  { id: "silver_100", silver: 100, gbp: 5 },
  { id: "silver_200", silver: 200, gbp: 8 },
  { id: "silver_500", silver: 500, gbp: 20 },
  { id: "silver_1000", silver: 1000, gbp: 30 },
];

async function startSilverCheckout(packIdOrSilver: string | number) {
  const pack =
    typeof packIdOrSilver === "string"
      ? SILVER_PACKS.find((p) => p.id === packIdOrSilver)
      : SILVER_PACKS.find((p) => p.silver === packIdOrSilver);
  if (!pack) {
    pushLog("Unknown silver pack.");
    return;
  }
  const buyBtns = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-silver-pack-buy]")
  );
  for (const btn of buyBtns) {
    btn.disabled = true;
    if (btn.dataset.silverPackBuy === pack.id) btn.textContent = "Opening Stripe…";
  }
  pushLog("Opening Stripe checkout…");
  try {
    const result = await api.buySilverPack(pack.id);
    if (result.demo) {
      const data = await api.loadCharacter();
      if (state) {
        state.save.silver = Math.max(0, Math.floor(Number(data.save.silver) || 0));
      }
      pushLog(result.message || `+${result.silver} silver (demo).`);
      renderHud();
      openSilverPocketUi();
      return;
    }
    if (result.url) {
      pushLog("Redirecting to Stripe…");
      location.href = result.url;
      return;
    }
    pushLog("Checkout unavailable — try again.");
  } catch (e) {
    pushLog(e instanceof Error ? e.message : "Silver checkout failed");
  } finally {
    // If we didn't navigate away, restore buttons on next pocket open / re-enable.
    for (const btn of buyBtns) {
      if (!document.body.contains(btn)) continue;
      const id = btn.dataset.silverPackBuy || "";
      const p = SILVER_PACKS.find((x) => x.id === id);
      if (!p) continue;
      const priceLabel = p.gbp < 1 ? `${Math.round(p.gbp * 100)}p` : `£${p.gbp}`;
      btn.disabled = false;
      btn.textContent = `Buy ${priceLabel}`;
    }
  }
}

function openSilverNeedFunds() {
  openModal(
    "Need more silver",
    `<p style="margin:0 0 10px">Buy a silver pack with Stripe, then spend it in the Emporium.</p>
     <p class="muted" style="margin:0 0 12px"><strong>100 silver = £5</strong> · tradeable · stakeable</p>
     <div class="modal-actions"><button type="button" class="primary" id="silver-need-buy">Buy silver</button></div>`,
    "panel"
  );
  document.getElementById("silver-need-buy")?.addEventListener("click", () => openSilverPocketUi());
}

function adsAreRemoved(): boolean {
  return Boolean(state?.save.adsRemoved);
}

/** Month-1: Member Orb. Months 2–12 reserved (must stay consecutive). */
function grantMembershipMonthRewards() {
  if (!state?.save.adsRemoved) return;
  let streak = Math.max(0, Math.floor(Number(state.save.membershipStreakMonths) || 0));
  if (streak < 1) {
    streak = 1;
    state.save.membershipStreakMonths = 1;
  }
  let claimed = Math.max(0, Math.floor(Number(state.save.membershipRewardMonth) || 0));
  // Month 1 — purple/silver hoop orb (level 1)
  if (claimed < 1 && streak >= 1) {
    const owned = state.save.pets.some((p) => p.speciesId === "member_orb");
    if (!owned) {
      const pet = state.unlockPet("member_orb", "Member Orb", {
        level: 1,
        color: 0xc5b0ff,
        colorName: "violet-silver",
        allowDuplicate: false,
      });
      if (pet) {
        pushLog("Membership reward (month 1/12): Member Orb — purple & silver with hoops.");
      }
    }
    claimed = 1;
    state.save.membershipRewardMonth = 1;
    state.mark();
  }
  // Months 2–12: come later — consecutive streak required.
}

/** Membership: +50 silver once per week + month rewards. */
function claimMembershipWeeklyIfDue() {
  if (!state?.save.adsRemoved) return;
  grantMembershipMonthRewards();
  const last = Math.max(0, Math.floor(Number(state.save.membershipWeeklyAt) || 0));
  const now = Date.now();
  if (last > 0 && now - last < MEMBERSHIP_WEEK_MS) return;
  state.save.membershipWeeklyAt = now;
  state.addSilver(MEMBERSHIP_WEEKLY_SILVER);
  pushLog(`Membership weekly: +◉${MEMBERSHIP_WEEKLY_SILVER} silver.`);
  renderHud();
}

function syncAdsUi() {
  const authAd = document.getElementById("auth-ad");
  const onAuth = !gameEl.classList.contains("active");
  // Ads only on the login page (bottom of form). Never in-game.
  if (!authAd) return;
  if (!onAuth) {
    authAd.hidden = true;
    authAd.innerHTML = "";
    return;
  }
  ensureAdsenseScript();
  if (!authAd.querySelector("ins.adsbygoogle")) {
    authAd.innerHTML = adSlotHtml("auth");
    pushAdsenseSlots(authAd);
  }
  authAd.hidden = false;
}

function buyRemoveAds() {
  if (!state) return;
  if (state.save.adsRemoved) {
    pushLog("Membership already active — ◉50 silver weekly.");
    claimMembershipWeeklyIfDue();
    if (modalRoot && !modalRoot.hidden) openSilverPocketUi();
    return;
  }
  const bal = state.silverBalance();
  // Can't afford — Silver Pocket shop only.
  if (bal < REMOVE_ADS_SILVER) {
    pushLog(`Need ◉${REMOVE_ADS_SILVER} silver for membership (you have ◉${bal}).`);
    openSilverPocketUi();
    return;
  }
  if (
    !confirm(
      `Membership for ◉${REMOVE_ADS_SILVER} silver?\n\n◉${MEMBERSHIP_WEEKLY_SILVER} silver every week. You have ◉${bal}.`
    )
  ) {
    return;
  }
  if (!state.spendSilver(REMOVE_ADS_SILVER)) {
    pushLog(`Need ◉${REMOVE_ADS_SILVER} silver (you have ◉${state.silverBalance()}).`);
    openSilverPocketUi();
    return;
  }
  state.save.adsRemoved = true;
  state.save.membershipWeeklyAt = 0;
  state.save.membershipStreakMonths = Math.max(1, Math.floor(Number(state.save.membershipStreakMonths) || 0) || 1);
  pushLog(
    `Membership on — ◉${REMOVE_ADS_SILVER} spent. ◉${MEMBERSHIP_WEEKLY_SILVER}/week · 12-month reward track starts.`
  );
  grantMembershipMonthRewards();
  claimMembershipWeeklyIfDue();
  syncAdsUi();
  openSilverPocketUi();
  if (activeTab === "settings") renderTabContent();
}

/** Map pack sizes → Stripe furniture pack meshes (delivered to furniture inventory). */
const SILVER_PACK_PREVIEW: Record<number, string> = {
  50: "furni_silver_pack_50",
  100: "furni_silver_pack_100",
  200: "furni_silver_pack_200",
  500: "furni_silver_pack_500",
  1000: "furni_silver_pack_1000",
};

/** Silver pocket — real-money pack shop via Stripe. */
async function openSilverPocketUi() {
  if (!state) return;
  bankOpen = false;
  shopOpen = null;
  const silver = state.silverBalance();
  let usedStarter = false;
  let usedStarterIp = false;
  try {
    const data = await api.fetchSilverPacks();
    const starter = data.packs?.find((p) => p.id === "silver_starter") as
      | { used?: boolean; usedIp?: boolean }
      | undefined;
    usedStarter = Boolean(starter?.used);
    usedStarterIp = Boolean(starter?.usedIp);
  } catch {
    /* ignore — show packs anyway */
  }
  const packs = SILVER_PACKS.map((p) => {
    const previewId = SILVER_PACK_PREVIEW[p.silver] ?? "furni_silver_coin";
    const priceLabel = p.gbp < 1 ? `${Math.round(p.gbp * 100)}p` : `£${p.gbp}`;
    const locked = Boolean(p.once && usedStarter);
    const lockLabel = locked ? (usedStarterIp ? "Used on this IP" : "Claimed") : `Buy ${priceLabel}`;
    return `<div class="silver-pack-card${p.once ? " is-deal" : ""}" data-silver-pack="${escapeHtml(p.id)}">
      <div class="silver-pack-art">
        <canvas class="furni-preview" width="80" height="80" data-furni-preview="${escapeHtml(previewId)}"></canvas>
        <span class="silver-pack-qty">◉${p.silver}</span>
      </div>
      <div class="silver-pack-gbp">${p.label ? `<small>${escapeHtml(p.label)}</small><br>` : ""}${priceLabel}${
        p.once ? " · once / IP" : ""
      }</div>
      <button type="button" class="silver-pack-buy" data-silver-pack-buy="${escapeHtml(p.id)}" ${
        locked ? "disabled" : ""
      }>${lockLabel}</button>
    </div>`;
  }).join("");
  stopFurniturePreviews();
  const adsGone = Boolean(state.save.adsRemoved);
  const membershipBlock = adsGone
    ? `<div class="silver-membership-card is-active">
         <strong>Membership ✓</strong>
         <span class="muted">◉${MEMBERSHIP_WEEKLY_SILVER}/week · month ${Math.max(1, state.save.membershipStreakMonths || 1)}/12 rewards</span>
       </div>`
    : `<div class="silver-membership-card">
         <div>
           <strong>Membership · ◉${REMOVE_ADS_SILVER}</strong>
           <p class="muted" style="margin:4px 0 0;font-size:0.75rem">◉${MEMBERSHIP_WEEKLY_SILVER}/week + rare Member Orb (month 1). Twelve consecutive months for the full set.</p>
         </div>
         <button type="button" class="primary" id="silver-remove-ads">Get Membership</button>
       </div>`;
  openModal(
    "Silver Pocket",
    `<p class="muted silver-pocket-bal" style="margin:0 0 12px"><img class="coin-icon" src="/icons/silver-coins.png" alt="" /> <strong id="silver-pocket-bal">${silver}</strong> silver · Stripe packs land in <strong>furniture inventory</strong> (redeem / trade / place)</p>
     ${membershipBlock}
     <div class="silver-pack-grid">${packs}</div>
     <div style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">
       <button type="button" class="bank-action" id="silver-pocket-emporium">Silver Emporium</button>
     </div>`,
    "panel"
  );
  refreshFurniturePreviews(modalRoot);
  modalRoot.querySelectorAll("[data-silver-pack-buy]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = (el as HTMLElement).dataset.silverPackBuy!;
      void startSilverCheckout(id);
    });
  });
  document.getElementById("silver-pocket-emporium")?.addEventListener("click", () => openSilverShopUi());
  document.getElementById("silver-remove-ads")?.addEventListener("click", () => buyRemoveAds());
}

function openSilverShopUi(searchQuery = "") {
  if (!state) return;
  bankOpen = false;
  shopOpen = "silver";
  setActiveTab("inv", { forceOpen: true });
  const silver = state.silverBalance();
  const q = searchQuery.trim().toLowerCase();
  const animals = SHOP_ANIMALS.filter(
    (a) => !q || a.name.toLowerCase().includes(q) || a.blurb.toLowerCase().includes(q)
  );
  const rares = SILVER_RARE_FURNITURE.filter(
    (r) =>
      !q ||
      r.label.toLowerCase().includes(q) ||
      (r.blurb ?? "").toLowerCase().includes(q) ||
      r.group.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q)
  );
  const blocks = SILVER_BLOCK_SHOP.filter(
    (b) =>
      !q ||
      b.label.toLowerCase().includes(q) ||
      (b.blurb ?? "").toLowerCase().includes(q) ||
      b.group.toLowerCase().includes(q) ||
      b.id.toLowerCase().includes(q)
  );
  const rareTiles = rares
    .map((r) => {
      const price = r.priceSilver;
      const can = silver >= price;
      const tip = `${r.label} — ◉${price} · ${r.blurb ?? "Rare"}`;
      return `<button type="button" class="shop-tile silver-pet-tile ${can ? "" : "disabled"}" data-silver-rare="${escapeHtml(
        r.id
      )}" title="${escapeHtml(tip)}">
        <span class="furni-tile-art">
          <canvas class="furni-preview" width="72" height="72" data-furni-preview="${escapeHtml(r.id)}"></canvas>
          <span class="furni-tile-qty silver-pet-price">◉${price}</span>
        </span>
        <span class="shop-tile-name">${escapeHtml(r.label)}</span>
      </button>`;
    })
    .join("");
  const blockTiles = blocks
    .map((b) => {
      const price = b.priceSilver;
      const can = silver >= price;
      const tip = `${b.label} — ◉${price} · ${b.blurb ?? "Block"}`;
      return `<button type="button" class="shop-tile silver-pet-tile ${can ? "" : "disabled"}" data-silver-block="${escapeHtml(
        b.id
      )}" title="${escapeHtml(tip)}">
        <span class="furni-tile-art">
          <canvas class="furni-preview" width="72" height="72" data-furni-preview="${escapeHtml(b.id)}"></canvas>
          <span class="furni-tile-qty silver-pet-price">◉${price}</span>
        </span>
        <span class="shop-tile-name">${escapeHtml(b.label)}</span>
      </button>`;
    })
    .join("");
  const tiles = animals
    .map((a) => {
      const price = a.premium ? SHOP_PREMIUM_PRICE : SHOP_ANIMAL_PRICE;
      const can = silver >= price;
      return `<button type="button" class="shop-tile silver-pet-tile ${can ? "" : "disabled"}" data-silver-pet="${a.id}" title="${escapeHtml(
        `${a.name} — ◉${price} · ${a.blurb}`
      )}">
        <span class="furni-tile-art">
          <canvas class="furni-preview" width="72" height="72" data-furni-preview="${escapeHtml(a.id)}"></canvas>
          <span class="furni-tile-qty silver-pet-price">◉${price}</span>
        </span>
      </button>`;
    })
    .join("");
  stopFurniturePreviews();
  const adsGone = Boolean(state.save.adsRemoved);
  const membershipRow = adsGone
    ? `<span class="muted" style="font-size:0.82rem;align-self:center">Membership ✓ · ◉${MEMBERSHIP_WEEKLY_SILVER}/week</span>`
    : `<button type="button" class="primary" id="silver-shop-membership">Membership · ◉${REMOVE_ADS_SILVER}</button>`;
  const rareBlock =
    rareTiles || (!q && SILVER_RARE_FURNITURE.length)
      ? `<h3 class="bank-split-pane-title" style="margin:4px 0 6px">Rares</h3>
     <div class="shop-grid furni-catalog-grid silver-emporium-grid" style="margin-bottom:12px">${
       rareTiles || `<p class="muted" style="grid-column:1/-1;margin:8px 0">No rares match.</p>`
     }</div>`
      : "";
  const blocksBlock =
    blockTiles || (!q && SILVER_BLOCK_SHOP.length)
      ? `<h3 class="bank-split-pane-title" style="margin:4px 0 6px">Blocks · ◉3</h3>
     <div class="shop-grid furni-catalog-grid silver-emporium-grid" style="margin-bottom:12px">${
       blockTiles || `<p class="muted" style="grid-column:1/-1;margin:8px 0">No blocks match.</p>`
     }</div>`
      : "";
  openModal(
    "Silver Emporium",
    `<p class="muted" style="margin:0 0 8px"><img class="coin-icon" src="/icons/silver-coins.png" alt="" /> <strong>${silver}</strong> silver · 100 = £5 · click a tile for a full 3D view</p>
     <div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 10px;align-items:center">
       <button type="button" class="bank-action" id="silver-buy-pack">Buy silver</button>
       ${membershipRow}
     </div>
     ${
       adsGone
         ? ""
         : `<p class="muted" style="margin:0 0 10px;font-size:0.75rem">Membership: ◉${MEMBERSHIP_WEEKLY_SILVER}/week + Member Orb (month 1). Paid from silver.</p>`
     }
     <label class="shop-search-label" for="shop-search">Search</label>
     <input type="search" id="shop-search" class="shop-search" placeholder="Filter rares, blocks &amp; animals…" value="${escapeHtml(searchQuery)}" autocomplete="off" />
     ${blocksBlock}
     ${rareBlock}
     <h3 class="bank-split-pane-title" style="margin:4px 0 6px">Familiars</h3>
     <div class="shop-grid furni-catalog-grid silver-emporium-grid">${tiles || `<p class="muted" style="grid-column:1/-1;margin:8px 0">No animals match.</p>`}</div>`,
    "shop"
  );
  refreshFurniturePreviews(modalRoot);
  document.getElementById("silver-buy-pack")?.addEventListener("click", () => openSilverPocketUi());
  document.getElementById("silver-shop-membership")?.addEventListener("click", () => buyRemoveAds());
  const searchEl = document.getElementById("shop-search") as HTMLInputElement | null;
  searchEl?.addEventListener("input", () => openSilverShopUi(searchEl.value));
  const buySilverFurniture = (id: string, kind: "rare" | "block") => {
    if (!state) return;
    const entry = FURNITURE_BY_ID[id] as (typeof FURNITURE_BY_ID)[string] & { blurb?: string } | undefined;
    if (!entry) return;
    const price = entry.priceSilver;
    const silverNow = state.silverBalance();
    const home = asHome(state.save.home);
    const maxBySilver = price > 0 ? Math.max(1, Math.floor(silverNow / price)) : 99;
    openFurnitureItemView(id, {
      title: entry.label,
      blurb: entry.blurb ?? (kind === "block" ? "Stackable Block Bits cube." : "Goes to your furniture inventory."),
      unitPrice: price,
      maxQty: Math.min(99, maxBySilver),
      buyDisabled: silverNow < price || !home,
      onBuy: (qty) => {
        if (!state) return;
        const n = Math.max(1, Math.floor(qty) || 1);
        const total = price * n;
        if (!home) {
          pushLog("Buy a home first — furniture goes to your furniture inventory.");
          return;
        }
        if (state.silverBalance() < total) {
          pushLog(`Need ◉${total} silver for ×${n} (you have ${state.silverBalance()}).`);
          openSilverNeedFunds();
          return;
        }
        if (!state.spendSilver(total)) {
          pushLog(`Need ◉${total} silver (you have ${state.silverBalance()}).`);
          openSilverNeedFunds();
          return;
        }
        const h = asHome(state.save.home);
        if (!h) return;
        h.inventory = addFurnitureToInv(h.inventory, id, n);
        state.mark();
        sfx.coin();
        pushLog(
          id === BOOK_MAP_RARE_ID
            ? `Bought ${entry.label} ×${n} for ◉${total} — place in your home for Book Island.`
            : kind === "block"
              ? `Bought ${entry.label} ×${n} for ◉${total} — stacks in your furniture bag.`
              : `Bought ${entry.label} ×${n} for ◉${total} — place from your furniture bag.`
        );
        openSilverShopUi(searchQuery);
        renderHud();
      },
    });
    if (silverNow < price) {
      pushLog(`Need ${price} silver (you have ${silverNow}).`);
    } else if (!home) {
      pushLog("Buy a home first — furniture goes to your furniture inventory.");
    }
  };
  modalRoot.querySelectorAll("[data-silver-rare]").forEach((el) => {
    el.addEventListener("click", () => {
      buySilverFurniture((el as HTMLElement).dataset.silverRare!, "rare");
    });
  });
  modalRoot.querySelectorAll("[data-silver-block]").forEach((el) => {
    el.addEventListener("click", () => {
      buySilverFurniture((el as HTMLElement).dataset.silverBlock!, "block");
    });
  });
  modalRoot.querySelectorAll("[data-silver-pet]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.silverPet!;
      const def = shopAnimalById(id);
      if (!def) return;
      const price = def.premium ? SHOP_PREMIUM_PRICE : SHOP_ANIMAL_PRICE;
      const silverNow = state.silverBalance();
      // Familiars are unique unlocks — qty stays 1
      openFurnitureItemView(id, {
        title: def.name,
        blurb: def.blurb,
        unitPrice: price,
        maxQty: 1,
        showQty: false,
        buyDisabled: silverNow < price,
        onBuy: () => {
          if (!state) return;
          if (!state.spendSilver(price)) {
            pushLog(`Need ${price} silver (you have ${state.silverBalance()}).`);
            openSilverNeedFunds();
            return;
          }
          const pet = state.unlockShopAnimal(id);
          if (!pet) {
            state.addSilver(price);
            pushLog("Could not awaken that familiar.");
            openSilverShopUi(searchQuery);
            return;
          }
          sfx.coin();
          pushLog(
            def.premium
              ? `${pet.name} joins at level ${pet.level} — rainbow rock orbs spinning!`
              : `${pet.name} joins your orb panel (${pet.colorName ?? "element"}).`
          );
          openSilverShopUi(searchQuery);
          syncPetVisual();
          renderHud();
        },
      });
      if (silverNow < price) pushLog(`Need ${price} silver (you have ${silverNow}).`);
    });
  });
  if (searchQuery) {
    searchEl?.focus({ preventScroll: true });
    const len = searchEl?.value.length ?? 0;
    searchEl?.setSelectionRange(len, len);
  }
}

function renderShopInvSellHtml(): string {
  if (!state) return "";
  const slots = state.inventoryList();
  const cells = Array.from({ length: INV_SIZE }, (_, i) => {
    const slot = slots[i];
    if (!slot) return `<button type="button" class="inv-slot empty" data-shop-inv-slot="${i}"></button>`;
    const short = itemName(slot.itemId);
    const tokenCls = slot.token ? " is-token" : "";
    const title = slot.token ? `${short} (token)` : short;
    return `<button type="button" class="inv-slot${tokenCls}" data-shop-inv-slot="${i}" title="${escapeHtml(title)}">
      ${itemIconMarkup(slot.itemId, !!slot.token)}
      <span class="inv-qty">${slot.qty > 1 ? slot.qty : ""}</span>
    </button>`;
  }).join("");
  const filled = slots.filter(Boolean).length;
  return `<h3 class="bank-split-pane-title">Inventory <span class="muted">${filled}/${INV_SIZE}</span></h3>
    <p class="muted bank-split-pane-hint">Tap for sell price · right-click / long-press to sell</p>
    <div class="bank-split-inv-scroll"><div class="inv-grid bank-split-inv-grid">${cells}</div></div>`;
}

function bindShopInvSell(which: string, keepSearch: () => string) {
  modalRoot.querySelectorAll("[data-shop-inv-slot]").forEach((node) => {
    const el = node as HTMLElement;
    const index = Number(el.dataset.shopInvSlot);
    bindTapOrLongPress(el, {
      onTap: () => {
        if (!state || !shopOpen) return;
        const slot = state.inventoryList()[index];
        if (!slot) return;
        const name = itemName(slot.itemId);
        const price = shopSellPrice(slot.itemId);
        pushLog(`${name} sells for ${price}c.`);
      },
      // Right-click / long-press opens sell menu — no left-click sell
      onLongPress: (x, y) => renderInvSlotMenu(index, x, y),
    });
  });
}

function openShopUi(which = "general", searchQuery = "") {
  if (!state) return;
  if (which === "silver") {
    openSilverShopUi(searchQuery);
    return;
  }
  bankOpen = false;
  shopOpen = which;
  const mobileSplit = useMobileBankSplit();
  if (mobileSplit) {
    panelMinimized = true;
    document.querySelector(".right-dock")?.classList.add("minimized");
  } else {
    setActiveTab("inv", { forceOpen: true });
  }
  void (async () => {
    if (!state || shopOpen !== which) return;
    const gold = state.save.gold;
    const skills = state.save.skills;
    let fullCatalog = await loadShopCatalog(which);
    if (which === "capes") {
      fullCatalog = fullCatalog.filter(
        (offer) => !isSkillcapeId(offer.itemId) || canBuySkillcape(skills, offer.itemId)
      );
    }
    if (shopOpen !== which) return;
    const q = searchQuery.trim().toLowerCase();
    const catalog = fullCatalog.filter((offer) => shopOfferMatches(offer, q));
    const rows = catalog.map((offer, i) => shopTileHtml(offer, i, which, gold)).join("");
    const pipNote =
      which === "general"
        ? " · Sell to Pip — goods stay ~1 hour for others"
        : "";
    const stockNote =
      which === "free" || which === "admin" ? "" : " Stock regenerates over time.";
    const adminNote =
      which === "admin" ? " Admin only — free test stock + orb unlocks. Not on the map." : "";
    const capeNote =
      which === "capes" ? " Capes unlock at level 100 in that skill." : "";
    const emptyMsg =
      which === "capes" && !q && fullCatalog.length < 1
        ? "No skillcapes unlocked yet — hit level 100 in a skill first."
        : rows
          ? ""
          : `No items match “${escapeHtml(searchQuery)}”.`;
    const shopChrome = `<p class="muted bank-split-hint" style="margin:0 0 8px"><span class="gold-stat"><img class="coin-icon" src="/icons/coins.png" alt="" /><strong>${gold}</strong></span> · Tap for price · right-click / long-press to buy or sell.${pipNote}${stockNote}${adminNote}${capeNote}</p>
     <label class="shop-search-label" for="shop-search">Search</label>
     <input type="search" id="shop-search" class="shop-search" placeholder="Filter items…" value="${escapeHtml(searchQuery)}" autocomplete="off" />
     <div class="shop-grid${mobileSplit ? " bank-split-bank-grid" : ""}">${rows || `<p class="muted" style="grid-column:1/-1;margin:8px 0">${emptyMsg}</p>`}</div>`;
    const bodyHtml = mobileSplit
      ? `<div class="bank-split-layout">
           <div class="bank-split-bank">
             <h3 class="bank-split-pane-title">${escapeHtml(shopTitle(which))}</h3>
             ${shopChrome}
           </div>
           <div class="bank-split-inv">${renderShopInvSellHtml()}</div>
         </div>`
      : shopChrome;
    openModal(shopTitle(which), bodyHtml, mobileSplit ? "bank-split" : "panel");
    const keepSearch = () =>
      (document.getElementById("shop-search") as HTMLInputElement | null)?.value ?? searchQuery;
    const searchEl = document.getElementById("shop-search") as HTMLInputElement | null;
    searchEl?.addEventListener("input", () => {
      filterShopGrid(which, fullCatalog, searchEl.value);
    });
    bindShopBuyTiles(which, catalog);
    if (mobileSplit) bindShopInvSell(which, keepSearch);
    if (searchQuery) {
      searchEl?.focus({ preventScroll: true });
      const len = searchEl?.value.length ?? 0;
      searchEl?.setSelectionRange(len, len);
    }
  })();
}

function openKnifeUi() {
  if (!state) return;
  const wcLv = state.save.skills.woodcutting.level;
  const rows = SHAFT_RECIPES.map((recipe) => {
    const need = recipe.requiredWoodcutting;
    const locked = wcLv < need;
    const have = state!.invQty(recipe.logId);
    const req = need > 1 ? ` · Woodcutting ${need}` : "";
    return `<div class="shop-row craft-row${locked ? " locked" : ""}">
      <span class="shop-icon">${itemIconMarkup(recipe.shaftId)}</span>
      <span class="shop-info"><strong>${escapeHtml(recipe.name)}</strong><span class="muted">1 ${escapeHtml(itemName(recipe.logId))} → ${recipe.outputQty} shafts${req}${locked ? " (locked)" : ""} · have ${have}</span></span>
      <span class="craft-qty">
        <button type="button" data-shaft="${recipe.id}" data-n="1" ${locked ? "disabled" : ""}>1</button>
        <button type="button" data-shaft="${recipe.id}" data-n="5" ${locked ? "disabled" : ""}>5</button>
        <button type="button" data-shaft="${recipe.id}" data-n="x" ${locked ? "disabled" : ""}>X</button>
        <button type="button" data-shaft="${recipe.id}" data-n="all" ${locked ? "disabled" : ""}>All</button>
      </span>
    </div>`;
  }).join("");
  openModal(
    "Knife — Cut Shafts",
    `<p class="muted" style="margin:0 0 10px">Woodcutting ${wcLv}. Cut logs into arrow shafts (also on the Crafting Bench · Range tab — knife must be in your bag). Then tips + feathers → arrows.</p><div class="shop-list">${rows}</div>`,
    true
  );
  modalRoot.querySelectorAll("[data-shaft]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.shaft!;
      const raw = (el as HTMLElement).dataset.n;
      const run = (qty: number) => {
        if (!state || !Number.isFinite(qty) || qty < 1) return;
        if (shaftAmount(state, id, qty) > 0) {
          openKnifeUi();
          renderHud();
        }
      };
      if (raw === "x") askQty("How many logs to cut?", 1, run);
      else if (raw === "all") run(100);
      else run(Number(raw));
    });
  });
}

let craftUiTab: CraftTab = "melee";

function craftRowHtml(
  recipe: (typeof CRAFT_RECIPES)[number],
  craftLv: number,
  potLv: number
): string {
  const needPot = recipe.requiredPotioncrafting ?? 0;
  const need = recipe.requiredCrafting ?? 1;
  const locked = needPot > 0 ? potLv < needPot : craftLv < need;
  const req =
    needPot > 0
      ? ` · Potions ${needPot}`
      : need > 1
        ? ` · Crafting ${need}`
        : "";
  return `<div class="shop-row craft-row${locked ? " locked" : ""}">
      <span class="shop-icon">${itemIconMarkup(recipe.outputId)}</span>
      <span class="shop-info"><strong>${escapeHtml(recipe.name)}</strong><span class="muted">${escapeHtml(recipeInputLine(recipe))}${req}${locked ? " (locked)" : ""}</span></span>
      <span class="craft-qty">
        <button type="button" data-craft="${recipe.id}" data-n="1" ${locked ? "disabled" : ""}>1</button>
        <button type="button" data-craft="${recipe.id}" data-n="5" ${locked ? "disabled" : ""}>5</button>
        <button type="button" data-craft="${recipe.id}" data-n="x" ${locked ? "disabled" : ""}>X</button>
        <button type="button" data-craft="${recipe.id}" data-n="all" ${locked ? "disabled" : ""}>All</button>
      </span>
    </div>`;
}

function bindCraftButtons(_preserveSearch: string, _tab: CraftTab) {
  modalRoot.querySelectorAll("[data-craft]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state || !session) return;
      const id = (el as HTMLElement).dataset.craft!;
      const raw = (el as HTMLElement).dataset.n;
      const maxByBag = maxCraftQty(state, id);
      const run = (qty: number) => {
        if (!session || !Number.isFinite(qty) || qty < 1) return;
        session.startCrafting(id, qty);
        closeModal();
        renderHud();
      };
      if (raw === "x") askQty("How many to craft?", Math.max(1, maxByBag), run);
      else if (raw === "all") run(maxByBag);
      else run(Number(raw));
    });
  });
}

function filterCraftList(searchQuery: string, tab: CraftTab) {
  if (!state) return;
  const craftLv = state.save.skills.crafting.level;
  const potLv = state.save.skills.potioncrafting.level;
  const list = modalRoot.querySelector(".shop-list.craft-list");
  if (!list) return;
  const filtered = CRAFT_RECIPES.filter(
    (r) => craftRecipeTab(r) === tab && craftRecipeMatches(r, searchQuery)
  );
  list.innerHTML =
    filtered.map((r) => craftRowHtml(r, craftLv, potLv)).join("") ||
    `<p class="muted" style="margin:8px 0">No recipes match.</p>`;
  bindCraftButtons(searchQuery, tab);
}

function openCraftUi(searchQuery = "", tab: CraftTab = craftUiTab) {
  if (!state) return;
  craftUiTab = tab;
  const craftLv = state.save.skills.crafting.level;
  const potLv = state.save.skills.potioncrafting.level;
  const filtered = CRAFT_RECIPES.filter(
    (r) => craftRecipeTab(r) === tab && craftRecipeMatches(r, searchQuery)
  );
  const rows =
    filtered.map((r) => craftRowHtml(r, craftLv, potLv)).join("") ||
    `<p class="muted" style="margin:8px 0">No recipes match.</p>`;
  const tabs = CRAFT_TABS.map(
    (t) =>
      `<button type="button" class="craft-tab${t.id === tab ? " active" : ""}" data-craft-tab="${t.id}">${escapeHtml(t.label)}</button>`
  ).join("");
  openModal(
    "Crafting Bench",
    `<p class="muted" style="margin:0 0 8px">Crafting ${craftLv} · Potions ${potLv}. Queues 1-by-1 — stay at the bench.</p>
     <label class="shop-search-label" for="craft-search">Search</label>
     <input type="search" id="craft-search" class="shop-search" placeholder="Filter recipes…" value="${escapeHtml(searchQuery)}" autocomplete="off" />
     <nav class="craft-tabs" aria-label="Craft categories">${tabs}</nav>
     <div class="shop-list craft-list">${rows}</div>`,
    true
  );
  const searchEl = document.getElementById("craft-search") as HTMLInputElement | null;
  searchEl?.addEventListener("input", () => {
    filterCraftList(searchEl.value, craftUiTab);
  });
  modalRoot.querySelectorAll("[data-craft-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      const next = ((el as HTMLElement).dataset.craftTab as CraftTab) || "melee";
      const q = searchEl?.value ?? "";
      openCraftUi(q, next);
    });
  });
  bindCraftButtons(searchQuery, tab);
  if (searchQuery) {
    searchEl?.focus({ preventScroll: true });
    const len = searchEl?.value.length ?? 0;
    searchEl?.setSelectionRange(len, len);
  }
}

function openSmeltUi() {
  if (!state) return;
  const mineLv = state.save.skills.mining.level;
  const rows = SMELT_RECIPES.map((recipe) => {
    const need = recipe.requiredMining ?? 1;
    const locked = mineLv < need;
    const canInputs = recipe.inputs.every((input) => state!.invQty(input.itemId) >= input.qty);
    const disabled = locked || !canInputs ? "disabled" : "";
    return `<div class="shop-row craft-row${locked ? " locked" : ""}">
      <span class="shop-icon">${itemIconMarkup(recipe.outputId)}</span>
      <span class="shop-info"><strong>${escapeHtml(recipe.name)}</strong><span class="muted">${smeltInputLine(recipe)}${locked ? ` · Mining ${need}` : ""}</span></span>
      <span class="craft-qty">
        <button type="button" data-smelt="${recipe.id}" data-n="1" ${disabled}>1</button>
        <button type="button" data-smelt="${recipe.id}" data-n="5" ${disabled}>5</button>
        <button type="button" data-smelt="${recipe.id}" data-n="x" ${disabled}>X</button>
        <button type="button" data-smelt="${recipe.id}" data-n="all" ${disabled}>All</button>
      </span>
    </div>`;
  }).join("");
  openModal(
    "Furnace",
    `<p class="muted" style="margin:0 0 10px">Mining ${mineLv}. Smelts 1-by-1 — stay at the furnace. XP splits Mining + Crafting.</p><div class="shop-list">${rows}</div>`,
    true
  );
  modalRoot.querySelectorAll("[data-smelt]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state || !session) return;
      const id = (el as HTMLElement).dataset.smelt!;
      const raw = (el as HTMLElement).dataset.n;
      const recipe = SMELT_RECIPES.find((r) => r.id === id);
      if (!recipe) return;
      const maxByBag = Math.min(
        100,
        ...recipe.inputs.map((input) => Math.floor(state!.invQty(input.itemId) / input.qty))
      );
      const run = (qty: number) => {
        if (!session || !Number.isFinite(qty) || qty < 1) return;
        session.startSmelting(id, qty);
        closeModal();
        renderHud();
      };
      if (raw === "x") askQty("How many bars?", Math.max(1, maxByBag), run);
      else if (raw === "all") run(maxByBag);
      else run(Number(raw));
    });
  });
}

function openCookUi() {
  if (!state) return;
  const level = state.save.skills.cooking.level;
  const ticks = cookTicksForLevel(level);
  const options: { rawId: string; cookedId: string; need: number }[] = [
    { rawId: "raw_fish", cookedId: "cooked_minnow", need: 1 },
    { rawId: "raw_trout", cookedId: "cooked_trout", need: 10 },
    { rawId: "raw_pike", cookedId: "cooked_pike", need: 15 },
    { rawId: "raw_salmon", cookedId: "cooked_salmon", need: 20 },
  ].filter((opt) => state!.invQty(opt.rawId) > 0);
  if (!options.length) {
    openModal("Cookstove", `<p class="muted" style="margin:0">No raw fish in your bag.</p>`, true);
    return;
  }
  const rows = options
    .map(({ rawId, cookedId, need }) => {
      const have = state!.invQty(rawId);
      const rawName = ITEMS[rawId]?.name ?? rawId;
      const cookedName = ITEMS[cookedId]?.name ?? cookedId;
      const heal = ITEMS[cookedId]?.heal ?? 0;
      const locked = level < need;
      const disabled = locked ? "disabled" : "";
      const lockNote = locked ? ` · needs Cooking ${need}` : "";
      return `<div class="shop-row craft-row${locked ? " locked" : ""}">
      <span class="shop-icon">${itemIconMarkup(rawId)}</span>
      <span class="shop-info"><strong>${escapeHtml(rawName)}</strong><span class="muted">${have} in bag → ${escapeHtml(cookedName)} (+${heal} hp)${lockNote}</span></span>
      <span class="craft-qty">
        <button type="button" data-cook-raw="${rawId}" data-n="1" ${disabled}>1</button>
        <button type="button" data-cook-raw="${rawId}" data-n="5" ${disabled}>5</button>
        <button type="button" data-cook-raw="${rawId}" data-n="x" ${disabled}>X</button>
        <button type="button" data-cook-raw="${rawId}" data-n="all" ${disabled}>All</button>
      </span>
    </div>`;
    })
    .join("");
  openModal(
    "Cookstove",
    `<p class="muted" style="margin:0 0 10px">Cooking ${level} · ${formatTickCount(ticks, state?.save.mapMode)} each. Only fish in your bag are listed.</p><div class="shop-list">${rows}</div>`,
    true
  );
  modalRoot.querySelectorAll("[data-cook-raw]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state || !session) return;
      const rawId = (el as HTMLElement).dataset.cookRaw!;
      const rawN = (el as HTMLElement).dataset.n;
      const have = state.invQty(rawId);
      const run = (qty: number) => {
        if (!session || !Number.isFinite(qty) || qty < 1) return;
        session.startCooking(rawId, qty);
        closeModal();
        renderHud();
      };
      if (rawN === "x") askQty(`How many ${ITEMS[rawId]?.name ?? "fish"}?`, Math.min(have, 28), run);
      else if (rawN === "all") run(have);
      else run(Number(rawN));
    });
  });
}

function pushLostProperty(
  kind: "item" | "gold",
  opts: { itemId?: string; qty?: number; gold?: number; note?: string }
) {
  if (!state) return;
  if (!state.save.marketLostProperty) state.save.marketLostProperty = [];
  state.save.marketLostProperty.push({
    id: `lp_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    kind,
    itemId: opts.itemId,
    qty: opts.qty,
    gold: opts.gold,
    note: opts.note,
    createdAt: Date.now(),
  });
  state.mark();
}

/** Prefer bag, then bank; otherwise lost property. */
function deliverMarketItem(itemId: string, qty: number, note: string): "bag" | "bank" | "lost" {
  if (!state) return "lost";
  if (state.addItem(itemId, qty)) return "bag";
  if (state.depositItem(itemId, qty)) return "bank";
  pushLostProperty("item", { itemId, qty, note });
  return "lost";
}

const ADVENT_TRASH_MARK = "__trash__";

function openAdventGiftRevealUi(day: number, gift: { id: string; label: string; priceSilver?: number }) {
  if (!state) return;
  const key = adventClaimKey(day);
  const orbs = Array.from({ length: 18 }, (_, i) => {
    const ang = (i / 18) * Math.PI * 2;
    const dist = 70 + (i % 4) * 14;
    const dx = Math.round(Math.cos(ang) * dist);
    const dy = Math.round(Math.sin(ang) * dist * 0.9 - 10);
    return `<span class="advent-orb" style="--i:${i};--dx:${dx}px;--dy:${dy}px"></span>`;
  }).join("");
  stopFurniturePreviews();
  openModal(
    `Day ${day}`,
    `<div class="advent-reveal" id="advent-reveal">
      <div class="advent-present-stage" id="advent-present-stage">
        <div class="advent-present" aria-hidden="true">
          <div class="advent-present-lid"></div>
          <div class="advent-present-box"></div>
          <div class="advent-present-bow"></div>
        </div>
        <div class="advent-orbs">${orbs}</div>
        <div class="advent-loot-peek" id="advent-loot-peek" hidden>
          <canvas class="furni-preview advent-reward-art" width="112" height="112" data-furni-preview="${escapeHtml(gift.id)}"></canvas>
          <strong class="advent-loot-peek-name">${escapeHtml(gift.label)}</strong>
        </div>
        <p class="muted advent-reveal-caption" id="advent-reveal-caption">A gift from Noel…</p>
      </div>
      <div class="advent-reward" id="advent-reward" hidden>
        <canvas class="furni-preview advent-reward-art" width="112" height="112" data-furni-preview="${escapeHtml(gift.id)}"></canvas>
        <h3 class="advent-reward-name">${escapeHtml(gift.label)}</h3>
        <p class="muted advent-reward-blurb">Furniture gift · claim it or trash it.</p>
        <div class="modal-actions advent-reward-actions">
          <button type="button" class="primary" id="advent-claim" disabled>Claim</button>
          <button type="button" class="bank-action" id="advent-trash" disabled>Trash</button>
        </div>
      </div>
    </div>`,
    "advent"
  );
  const stage = document.getElementById("advent-present-stage");
  const reward = document.getElementById("advent-reward");
  const peek = document.getElementById("advent-loot-peek");
  const caption = document.getElementById("advent-reveal-caption");
  const claimBtn = document.getElementById("advent-claim") as HTMLButtonElement | null;
  const trashBtn = document.getElementById("advent-trash") as HTMLButtonElement | null;
  const closeBtn = document.getElementById("modal-close") as HTMLButtonElement | null;
  if (closeBtn) closeBtn.disabled = true;
  // Full-screen ~11s: long shake, then spin, orbs, loot on screen, then Claim/Trash
  window.setTimeout(() => {
    stage?.classList.add("shake");
    if (caption) caption.textContent = "Something's moving…";
  }, 200);
  window.setTimeout(() => {
    stage?.classList.add("spin");
    if (caption) caption.textContent = "Hold on…";
  }, 4200);
  window.setTimeout(() => {
    stage?.classList.add("burst");
    if (caption) caption.textContent = "Unwrapping…";
    sfx.unlock();
  }, 7600);
  window.setTimeout(() => {
    stage?.classList.add("loot");
    if (peek) peek.hidden = false;
    if (caption) caption.textContent = gift.label;
    refreshFurniturePreviews(modalRoot);
  }, 9000);
  window.setTimeout(() => {
    stage?.classList.add("done");
    if (reward) reward.hidden = false;
    if (claimBtn) claimBtn.disabled = false;
    if (trashBtn) trashBtn.disabled = false;
    if (closeBtn) closeBtn.disabled = false;
    refreshFurniturePreviews(modalRoot);
    if (caption) caption.textContent = "Your gift!";
    sfx.coin();
  }, 11000);

  const finish = (keep: boolean) => {
    if (!state) return;
    if (!state.save.adventClaims) state.save.adventClaims = {};
    if (keep) {
      state.save.adventClaims[key] = gift.id;
      if (state.save.home) {
        state.save.home.inventory = addFurnitureToInv(state.save.home.inventory, gift.id, 1);
        state.mark();
        pushLog(`Noel: Today's gift is ${gift.label}! It's in your Home furniture bag.`);
      } else {
        pushLostProperty("item", {
          itemId: gift.id,
          qty: 1,
          note: `Advent gift · ${gift.label}`,
        });
        pushLog(`Noel: ${gift.label}! Buy a home or claim it from Marketplace → Lost Property.`);
      }
      sfx.coin();
    } else {
      state.save.adventClaims[key] = ADVENT_TRASH_MARK;
      state.mark();
      pushLog(`Noel: You trashed Day ${day}'s gift. That door stays closed.`);
      sfx.ui();
    }
    renderHud();
    openAdventCalendarUi();
  };
  document.getElementById("advent-claim")?.addEventListener("click", () => {
    if (claimBtn?.disabled) return;
    finish(true);
  });
  document.getElementById("advent-trash")?.addEventListener("click", () => {
    if (trashBtn?.disabled) return;
    finish(false);
  });
}

/**
 * Bump only when you intentionally want a one-time claim wipe for everyone.
 * Epoch is stored on the save (not localStorage) so Day 1 stops resetting.
 */
const ADVENT_CLAIMS_EPOCH = "2026-12-04-d4";

function maybeResetAdventClaims(announce = false) {
  if (!state) return;
  const onSave = String(state.save.adventClaimsEpoch ?? "");
  if (onSave === ADVENT_CLAIMS_EPOCH) return;
  // First time seeing this epoch: stamp it. Only wipe when migrating from a prior stamped epoch.
  if (!onSave) {
    state.save.adventClaimsEpoch = ADVENT_CLAIMS_EPOCH;
    if (!state.save.adventClaims) state.save.adventClaims = {};
    state.mark();
    try {
      localStorage.setItem("va_advent_claims_epoch", ADVENT_CLAIMS_EPOCH);
    } catch {
      /* private mode */
    }
    return;
  }
  state.save.adventClaimsEpoch = ADVENT_CLAIMS_EPOCH;
  state.save.adventClaims = {};
  state.mark();
  try {
    localStorage.setItem("va_advent_claims_epoch", ADVENT_CLAIMS_EPOCH);
  } catch {
    /* private mode */
  }
  if (announce) pushLog("Noel: Calendar doors reset — open today's gift again.");
}

function openQuestCompleteBoard() {
  if (!state) return;
  const rows = state.save.quests
    .filter((q) => q.status === "completed")
    .map((q) => {
      const def = QUESTS[q.questId];
      if (!def) return "";
      const qp = questPointsOf(def);
      return `<div class="shop-row"><span class="shop-info"><strong>${escapeHtml(def.name)}</strong>
        <span class="muted">${qp} QP · ${escapeHtml(def.summary)}</span></span>
        <span class="muted">${qp} QP</span></div>`;
    })
    .filter(Boolean)
    .join("");
  const total = state.save.quests
    .filter((q) => q.status === "completed")
    .reduce((n, q) => n + (QUESTS[q.questId] ? questPointsOf(QUESTS[q.questId]!) : 0), 0);
  openModal(
    "Quest complete board",
    `<p class="muted" style="margin:0 0 10px">Quests finished: <strong>${state.save.quests.filter((q) => q.status === "completed").length}</strong> · Total quest points: <strong>${total}</strong></p>
     <div class="shop-list">${rows || `<p class="muted">No completed quests yet.</p>`}</div>`,
    "panel"
  );
}

function openAdventCalendarUi() {
  if (!state) return;
  maybeResetAdventClaims(true);
  if (!state.save.adventClaims) state.save.adventClaims = {};
  const claims = state.save.adventClaims;
  const now = new Date();
  const todayDay = adventUnlockedDay(now);
  const left = formatCountdown(secondsUntilChristmas());
  const endDay = adventCalendarEndDay();
  const trialNote = ADVENT_TRIAL_MODE
    ? ` Trial: doors 1–${ADVENT_TRIAL_MAX_DAY} only — one new door each day.`
    : "";
  const doors: string[] = [];
  for (let d = ADVENT_START_DAY; d <= endDay; d++) {
    const key = adventClaimKey(d);
    const claimed = !!claims[key];
    const unlocked = adventDoorUnlocked(d, now);
    const isToday = todayDay > 0 && d === todayDay;
    const status = claimed
      ? claims[key] === ADVENT_TRASH_MARK
        ? "Trashed"
        : "Claimed"
      : unlocked
        ? isToday
          ? "Open today"
          : "Open"
        : "Locked";
    const disabled = claimed || !unlocked;
    doors.push(`<button type="button" class="advent-door${claimed ? " claimed" : ""}${isToday ? " today" : ""}" data-advent-day="${d}" ${
      disabled ? "disabled" : ""
    }><strong>${d}</strong><span>${status}</span></button>`);
  }
  openModal(
    "Noel's Calendar",
    `<p class="muted" style="margin:0 0 10px">Countdown to Christmas: <strong>${escapeHtml(left)}</strong>. One furniture gift per day — rarer pieces lean expensive.${escapeHtml(trialNote)}</p>
     <div class="advent-grid">${doors.join("")}</div>
     <p class="muted" style="margin:10px 0 0;font-size:0.75rem">Open a door → present unwraps into orbs → Claim or Trash.</p>`,
    "panel"
  );
  modalRoot.querySelectorAll("[data-advent-day]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state) return;
      const day = Number((el as HTMLElement).dataset.adventDay);
      const key = adventClaimKey(day);
      if (state.save.adventClaims?.[key]) {
        pushLog("You already opened that door.");
        return;
      }
      if (!adventDoorUnlocked(day)) {
        pushLog("That door isn't ready yet.");
        return;
      }
      const gift = rollAdventFurnitureGift(day);
      openAdventGiftRevealUi(day, gift);
    });
  });
}

async function openMarketplaceUi(searchQ = "") {
  if (!state) return;
  openModal(
    "Marketplace",
    `<p class="muted" style="margin:0 0 8px">Loading listings…</p>`,
    "panel"
  );
  let data: Awaited<ReturnType<typeof fetchMarketplace>>;
  try {
    data = await fetchMarketplace(searchQ);
  } catch (err) {
    openModal(
      "Marketplace",
      `<p class="muted">${escapeHtml((err as Error).message || "Couldn't load marketplace.")}</p>`,
      "panel"
    );
    return;
  }
  // Auto-claim gold sales into wallet; items try bag/bank/lost
  for (const row of [...data.inbox]) {
    if (row.kind === "gold" && row.gold > 0) {
      try {
        await claimMarketInbox(row.id);
        state.save.gold = Math.max(0, Math.floor(state.save.gold) + row.gold);
        state.mark();
        pushLog(`Marketplace sale: +${row.gold} coins.`);
      } catch {
        /* leave in inbox */
      }
    }
  }
  try {
    data = await fetchMarketplace(searchQ);
  } catch {
    /* keep first */
  }
  const invRows = state
    .ensureInv()
    .map((s, idx) => (s ? { idx, itemId: s.itemId, qty: s.qty } : null))
    .filter(Boolean) as { idx: number; itemId: string; qty: number }[];
  const listOpts = invRows
    .map(
      (s) =>
        `<option value="${escapeHtml(s.itemId)}" data-max="${s.qty}">${escapeHtml(
          ITEMS[s.itemId]?.name ?? s.itemId
        )} ×${s.qty}</option>`
    )
    .join("");
  const listings = data.listings
    .map((l) => {
      const name = ITEMS[l.itemId]?.name ?? FURNITURE_BY_ID[l.itemId]?.label ?? l.itemId;
      const leftH = Math.max(0, Math.ceil((l.expiresAt - Date.now()) / 3600000));
      return `<div class="shop-row market-row">
        <span class="shop-icon">${itemIconMarkup(l.itemId)}</span>
        <span class="shop-info"><strong>${escapeHtml(name)}</strong>
          <span class="muted">×${l.qty} · ${l.price}c each · ${escapeHtml(l.sellerName)} · ${leftH}h left</span>
        </span>
        ${
          l.mine
            ? `<button type="button" data-market-cancel="${l.id}">Cancel</button>`
            : `<button type="button" class="primary" data-market-buy="${l.id}" data-total="${
                l.price * l.qty
              }">Buy ${l.price * l.qty}c</button>`
        }
      </div>`;
    })
    .join("");
  const lost = (state.save.marketLostProperty ?? [])
    .map((r) => {
      if (r.kind === "gold") {
        return `<div class="shop-row"><span class="shop-info"><strong>${r.gold ?? 0} coins</strong><span class="muted">${escapeHtml(
          r.note ?? "Sale payout"
        )}</span></span>
          <button type="button" data-lp-claim="${r.id}" data-lp-kind="gold">Claim</button></div>`;
      }
      const label = ITEMS[r.itemId ?? ""]?.name ?? FURNITURE_BY_ID[r.itemId ?? ""]?.label ?? r.itemId;
      return `<div class="shop-row"><span class="shop-icon">${itemIconMarkup(r.itemId ?? "")}</span>
        <span class="shop-info"><strong>${escapeHtml(String(label))}</strong>
          <span class="muted">×${r.qty ?? 1} · ${escapeHtml(r.note ?? "Lost property")}</span></span>
        <button type="button" data-lp-claim="${r.id}" data-lp-kind="item">Claim</button></div>`;
    })
    .join("");
  const inboxItems = data.inbox
    .filter((r) => r.kind === "item")
    .map(
      (r) => `<div class="shop-row"><span class="shop-icon">${itemIconMarkup(r.itemId ?? "")}</span>
        <span class="shop-info"><strong>${escapeHtml(
          ITEMS[r.itemId ?? ""]?.name ?? FURNITURE_BY_ID[r.itemId ?? ""]?.label ?? r.itemId ?? "?"
        )}</strong>
          <span class="muted">×${r.qty} · ${escapeHtml(r.note || "Returned listing")}</span></span>
        <button type="button" data-inbox-claim="${r.id}">Claim</button></div>`
    )
    .join("");

  openModal(
    "Marketplace",
    `<div class="market-ui">
      <p class="muted" style="margin:0 0 8px">Player listings · 7-day expiry · coins to seller wallet. Search by item or seller.</p>
      <div class="friend-add-controls" style="margin-bottom:10px">
        <input id="market-search" class="friend-add-input" maxlength="48" placeholder="Search listings…" value="${escapeHtml(
          searchQ
        )}" />
        <button type="button" class="friend-add-btn" id="market-search-btn">Search</button>
      </div>
      <h3 class="research-cat">Post a listing</h3>
      <div class="market-post" style="display:flex;flex-wrap:wrap;gap:8px;align-items:end;margin-bottom:12px">
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.75rem">Item
          <select id="market-item">${listOpts || "<option value=''>Bag empty</option>"}</select>
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.75rem">Qty
          <input id="market-qty" type="number" min="1" value="1" style="width:4.5rem;padding:6px 8px" />
        </label>
        <label style="display:flex;flex-direction:column;gap:4px;font-size:0.75rem">Price each (coins)
          <input id="market-price" type="number" min="1" value="10" style="width:6rem;padding:6px 8px" />
        </label>
        <button type="button" class="primary" id="market-post-btn">Post listing</button>
      </div>
      <h3 class="research-cat">Listings (${data.listings.length})</h3>
      <div class="shop-list">${listings || "<p class='muted'>No listings right now.</p>"}</div>
      <h3 class="research-cat">Lost property / returns</h3>
      <div class="shop-list">${inboxItems || ""}${lost || (!inboxItems ? "<p class='muted'>Nothing waiting.</p>" : "")}</div>
    </div>`,
    "panel"
  );

  document.getElementById("market-search-btn")?.addEventListener("click", () => {
    const q = (document.getElementById("market-search") as HTMLInputElement | null)?.value ?? "";
    void openMarketplaceUi(q);
  });
  document.getElementById("market-post-btn")?.addEventListener("click", () => {
    if (!state) return;
    const itemId = (document.getElementById("market-item") as HTMLSelectElement | null)?.value ?? "";
    const qty = Math.max(1, Math.floor(Number((document.getElementById("market-qty") as HTMLInputElement)?.value) || 1));
    const price = Math.max(1, Math.floor(Number((document.getElementById("market-price") as HTMLInputElement)?.value) || 1));
    if (!itemId) {
      pushLog("Pick an item from your bag.");
      return;
    }
    if (state.invQty(itemId) < qty) {
      pushLog("Not enough of that item.");
      return;
    }
    const name = ITEMS[itemId]?.name ?? itemId;
    openModal(
      "Confirm listing",
      `<p>List <strong>${escapeHtml(name)}</strong> ×${qty} for <strong>${price}c</strong> each (${price * qty}c total)?</p>
       <p class="muted" style="margin:8px 0 0;font-size:0.75rem">Unsold after 7 days returns to bank (or Lost Property if full).</p>
       <div class="modal-actions">
         <button type="button" class="primary" id="market-confirm-yes">Yes, post</button>
         <button type="button" class="bank-action" id="market-confirm-no">No</button>
       </div>`,
      "panel"
    );
    document.getElementById("market-confirm-no")?.addEventListener("click", () => {
      void openMarketplaceUi(searchQ);
    });
    document.getElementById("market-confirm-yes")?.addEventListener("click", async () => {
      if (!state) return;
      if (!state.removeItem(itemId, qty)) {
        pushLog("Couldn't remove that item.");
        void openMarketplaceUi(searchQ);
        return;
      }
      try {
        await postMarketListing(itemId, qty, price);
        state.mark();
        pushLog(`Listed ${name} ×${qty} for ${price}c each.`);
        sfx.coin();
        renderHud();
        void openMarketplaceUi(searchQ);
      } catch (err) {
        state.addItem(itemId, qty);
        state.mark();
        pushLog(`Listing failed: ${(err as Error).message}`);
        void openMarketplaceUi(searchQ);
      }
    });
  });

  modalRoot.querySelectorAll("[data-market-buy]").forEach((el) => {
    el.addEventListener("click", async () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.marketBuy!;
      const total = Math.max(1, Number((el as HTMLElement).dataset.total) || 1);
      if (state.save.gold < total) {
        pushLog(`Need ${total} coins.`);
        return;
      }
      try {
        const res = await buyMarketListing(id);
        state.save.gold -= res.total;
        const where = deliverMarketItem(res.itemId, res.qty, "Marketplace purchase");
        state.mark();
        const name = ITEMS[res.itemId]?.name ?? res.itemId;
        pushLog(
          where === "lost"
            ? `Bought ${name} — bag & bank full; sent to Lost Property.`
            : `Bought ${name} ×${res.qty} for ${res.total}c (${where}).`
        );
        sfx.coin();
        renderHud();
        void openMarketplaceUi(searchQ);
      } catch (err) {
        pushLog(`Buy failed: ${(err as Error).message}`);
      }
    });
  });

  modalRoot.querySelectorAll("[data-market-cancel]").forEach((el) => {
    el.addEventListener("click", async () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.marketCancel!;
      try {
        const res = await cancelMarketListing(id);
        const where = deliverMarketItem(res.itemId, res.qty, "Cancelled listing");
        state.mark();
        pushLog(where === "lost" ? "Listing cancelled — item in Lost Property." : "Listing cancelled — item returned.");
        renderHud();
        void openMarketplaceUi(searchQ);
      } catch (err) {
        pushLog(`Cancel failed: ${(err as Error).message}`);
      }
    });
  });

  modalRoot.querySelectorAll("[data-inbox-claim]").forEach((el) => {
    el.addEventListener("click", async () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.inboxClaim!;
      try {
        const res = await claimMarketInbox(id);
        if (res.kind === "item" && res.itemId) {
          // Furniture returns go to home bag when possible
          if (FURNITURE_BY_ID[res.itemId] && state.save.home) {
            state.save.home.inventory = addFurnitureToInv(state.save.home.inventory, res.itemId, res.qty || 1);
            state.mark();
            pushLog(`Claimed ${furnitureLabel(res.itemId)} into Home bag.`);
          } else {
            const where = deliverMarketItem(res.itemId, res.qty || 1, res.note || "Market return");
            pushLog(where === "lost" ? "Still full — kept in Lost Property." : `Claimed return (${where}).`);
          }
        }
        renderHud();
        void openMarketplaceUi(searchQ);
      } catch (err) {
        pushLog(`Claim failed: ${(err as Error).message}`);
      }
    });
  });

  modalRoot.querySelectorAll("[data-lp-claim]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.lpClaim!;
      const kind = (el as HTMLElement).dataset.lpKind;
      const list = state.save.marketLostProperty ?? [];
      const row = list.find((r) => r.id === id);
      if (!row) return;
      if (kind === "gold") {
        state.save.gold += Math.max(0, row.gold ?? 0);
        state.save.marketLostProperty = list.filter((r) => r.id !== id);
        state.mark();
        pushLog(`Claimed ${row.gold ?? 0} coins.`);
        sfx.coin();
        renderHud();
        void openMarketplaceUi(searchQ);
        return;
      }
      const itemId = row.itemId ?? "";
      if (FURNITURE_BY_ID[itemId]) {
        if (!state.save.home) {
          pushLog("Buy a home first to claim furniture gifts.");
          return;
        }
        state.save.home.inventory = addFurnitureToInv(state.save.home.inventory, itemId, row.qty ?? 1);
        state.save.marketLostProperty = list.filter((r) => r.id !== id);
        state.mark();
        pushLog(`Claimed ${furnitureLabel(itemId)} into Home bag.`);
        renderHud();
        void openMarketplaceUi(searchQ);
        return;
      }
      if (state.addItem(itemId, row.qty ?? 1) || state.depositItem(itemId, row.qty ?? 1)) {
        state.save.marketLostProperty = list.filter((r) => r.id !== id);
        state.mark();
        pushLog("Claimed from Lost Property.");
        renderHud();
        void openMarketplaceUi(searchQ);
      } else {
        pushLog("Still no room in bag or bank.");
      }
    });
  });
}

function openFarmPatchUi(node: WorldNode) {
  if (!state || !session) return;
  const kind = String(node.meta?.farmPatch ?? "") as FarmPatchKind;
  if (kind !== "allotment" && kind !== "orb" && kind !== "tree") {
    pushLog("That isn't a farm patch.");
    return;
  }
  const plant = session.farmPatchInfo(node.id);
  const farmLv = state.save.skills.farming?.level ?? 1;
  const hasSpade = state.save.equipment.weapon === "spade";
  const title =
    kind === "allotment" ? "Allotment" : kind === "orb" ? "Orb Patch" : "Tree Patch";
  const kindBlurb =
    kind === "allotment"
      ? "Shard crops grow here."
      : kind === "orb"
        ? "Orb-bed plants grow here."
        : "Saplings grow here — ready trees can be Harvested (Farming + Woodcutting XP). Planted trees also sprout Orb Trees nearby (Great Axe → shards).";

  if (plant) {
    // Checking stages grants XP — no spade required to inspect
    const check = session.checkFarmPatch(node.id);
    const def = SEED_BY_ID[plant.seedId];
    const ready = check?.ready ?? farmPatchReady(plant);
    const stageCount = check?.stageCount ?? (def ? farmStageCount(def) : 2);
    const stage = check?.stage ?? farmTimeStage(plant, stageCount);
    const prog = Math.round(farmGrowProgress(plant) * 100);
    const left = Math.max(0, Math.ceil((plant.readyAt - Date.now()) / 1000));
    const name = def?.name ?? plant.seedId;
    const stageName = farmStageLabel(stage, stageCount, ready);
    const stageLine = ready
      ? `<span style="color:#c9e27a">Ready to Harvest</span>`
      : `Stage ${stage}/${stageCount} · ${escapeHtml(stageName)} · ${prog}% · ~${left}s`;
    const spadeNote = hasSpade
      ? ""
      : `<p class="muted" style="margin:8px 0 0">You'll need to have a spade for that (Harvest / Plant).</p>`;
    openModal(
      title,
      `<p class="muted" style="margin:0 0 10px">${escapeHtml(kindBlurb)}</p>
       <p style="margin:0 0 8px"><strong>${escapeHtml(name)}</strong> · ${stageLine}</p>
       ${spadeNote}
       <div class="auth-actions" style="margin-top:12px">
         <button type="button" class="primary" id="farm-harvest-btn" ${ready ? "" : "disabled"}>Harvest</button>
         <button type="button" id="farm-patch-close">Close</button>
       </div>`,
      true
    );
    document.getElementById("farm-harvest-btn")?.addEventListener("click", () => {
      if (!session || !state) return;
      if (state.save.equipment.weapon !== "spade") {
        pushLog("You'll need to have a spade for that.");
        return;
      }
      if (session.harvestFarmPatch(node.id)) {
        closeModal();
        renderHud();
      }
    });
    document.getElementById("farm-patch-close")?.addEventListener("click", () => closeModal());
    return;
  }

  const seeds = seedsForPatch(kind);
  const rows = seeds
    .map((s) => {
      const have = state!.invQty(s.id);
      const locked = farmLv < s.level;
      const stages = farmStageCount(s);
      const can = !locked && have > 0;
      const growSec = Math.round(s.growMs / 1000);
      return `<div class="shop-row craft-row${locked ? " locked" : ""}">
        <span class="shop-icon">${itemIconMarkup(s.id)}</span>
        <span class="shop-info"><strong>${escapeHtml(s.name)}</strong>
          <span class="muted">Farming ${s.level} · ${stages} stages · ${growSec}s · ${s.xp} XP · ${escapeHtml(s.blurb)} · have ${have}</span>
        </span>
        <button type="button" data-plant-seed="${s.id}" ${can ? "" : "disabled"}>${
          locked ? `Lvl ${s.level}` : have < 1 ? "No seed" : "Plant"
        }</button>
      </div>`;
    })
    .join("");
  const spadeHint = hasSpade
    ? `Farming ${farmLv}. Spade ready.`
    : `Farming ${farmLv}. You'll need to have a spade for that (to Plant).`;
  openModal(
    title,
    `<p class="muted" style="margin:0 0 10px">${escapeHtml(spadeHint)} ${escapeHtml(kindBlurb)}</p>
     <div class="shop-list">${rows || `<p class="muted">No seeds for this patch yet.</p>`}</div>`,
    true
  );
  modalRoot.querySelectorAll("[data-plant-seed]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!session || !state) return;
      if (state.save.equipment.weapon !== "spade") {
        pushLog("You'll need to have a spade for that.");
        return;
      }
      const seedId = (el as HTMLElement).dataset.plantSeed!;
      if (session.plantFarmSeed(node.id, seedId)) {
        closeModal();
        renderHud();
      }
    });
  });
}

function openSpliceUi() {
  if (!state) return;
  spliceSlotA = null;
  spliceSlotB = null;
  renderSpliceUi();
}

/** Book map rare — move between bags or place portal rock in home. */
function openBookMapRareUi(itemId: string, from: "inv" | "furni" = "inv") {
  if (!state || !isBookMapRareItem(itemId)) return;
  const name = ITEMS[itemId]?.name ?? itemId;
  const inHome = !!world && String(world.getAreaId()).startsWith("player_home");
  openModal(
    name,
    `<p class="muted" style="margin:0 0 12px">Tradeable portal rock. Move to your ${
      from === "furni" ? "main inventory to trade" : "furniture inventory"
    }, or place in your home for a private Book Island.</p>
     <div class="modal-actions" style="display:flex;gap:8px;flex-wrap:wrap">
       <button type="button" class="bank-action" id="book-map-move">${
         from === "furni" ? "Move to inventory" : "Move to furniture bag"
       }</button>
       <button type="button" class="primary" id="book-map-place" ${inHome ? "" : "disabled"}>${
         inHome ? "Place in home" : "Enter home to place"
       }</button>
     </div>`,
    "panel"
  );
  const takeOne = (): boolean => {
    if (!state) return false;
    if (from === "inv") return state.removeItem(itemId, 1);
    const home = asHome(state.save.home);
    if (!home) return false;
    const next = removeFurnitureFromInv(home.inventory, itemId, 1);
    if (!next) return false;
    home.inventory = next;
    state.mark();
    return true;
  };
  document.getElementById("book-map-move")?.addEventListener("click", () => {
    if (!state || !takeOne()) return;
    if (from === "furni") {
      if (!state.addItem(itemId, 1)) {
        const home = asHome(state.save.home);
        if (home) home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
        state.log("Inventory full.");
        return;
      }
      state.log(`Moved ${name} to inventory (tradeable).`);
    } else {
      const home = asHome(state.save.home);
      if (!home) {
        state.addItem(itemId, 1);
        state.log("Buy a home first.");
        return;
      }
      home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
      state.mark();
      state.log(`Moved ${name} to furniture inventory.`);
    }
    closeModal();
    renderHud();
  });
  document.getElementById("book-map-place")?.addEventListener("click", () => {
    if (!state || !world || !inHome) return;
    const home = asHome(state.save.home);
    if (!home) {
      state.log("Buy a home first.");
      return;
    }
    if (!takeOne()) return;
    home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
    state.mark();
    closeModal();
    beginPlaceNew(itemId);
    renderHud();
  });
}

/** Silver coin / stack — convert, move between bags, or place in home. */
function openSilverCoinUi(itemId: string, from: "inv" | "furni" = "inv") {
  if (!state || !isSilverCoinItem(itemId)) return;
  const redeem = silverCoinRedeem(itemId);
  const name = ITEMS[itemId]?.name ?? itemId;
  const inHome = !!world && String(world.getAreaId()).startsWith("player_home");
  openModal(
    name,
    `<p class="muted" style="margin:0 0 12px"><img class="coin-icon" src="/icons/silver-coins.png" alt="" /> Convert to <strong>◉${redeem}</strong> silver, move to your ${
      from === "furni" ? "main inventory to trade" : "furniture inventory"
    }, or place in your home.</p>
     <div class="modal-actions" style="display:flex;gap:8px;flex-wrap:wrap">
       <button type="button" class="primary" id="silver-coin-convert">Convert ◉${redeem}</button>
       <button type="button" class="bank-action" id="silver-coin-move">${
         from === "furni" ? "Move to inventory" : "Move to furniture bag"
       }</button>
       <button type="button" class="bank-action" id="silver-coin-place" ${inHome ? "" : "disabled"}>${
         inHome ? "Place in home" : "Enter home to place"
       }</button>
     </div>`,
    "panel"
  );
  const takeOne = (): boolean => {
    if (!state) return false;
    if (from === "inv") return state.removeItem(itemId, 1);
    const home = asHome(state.save.home);
    if (!home) return false;
    const next = removeFurnitureFromInv(home.inventory, itemId, 1);
    if (!next) return false;
    home.inventory = next;
    state.mark();
    return true;
  };
  document.getElementById("silver-coin-convert")?.addEventListener("click", () => {
    if (!state || !takeOne()) return;
    state.addSilver(redeem);
    sfx.coin();
    state.log(`Converted ${name} → ◉${redeem} silver.`);
    closeModal();
    renderHud();
  });
  document.getElementById("silver-coin-move")?.addEventListener("click", () => {
    if (!state || !takeOne()) return;
    if (from === "furni") {
      if (!state.addItem(itemId, 1)) {
        const home = asHome(state.save.home);
        if (home) home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
        state.log("Inventory full.");
        return;
      }
      state.log(`Moved ${name} to inventory (tradeable).`);
    } else {
      const home = asHome(state.save.home);
      if (!home) {
        state.addItem(itemId, 1);
        state.log("Buy a home first.");
        return;
      }
      home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
      state.mark();
      state.log(`Moved ${name} to furniture inventory.`);
    }
    closeModal();
    renderHud();
  });
  document.getElementById("silver-coin-place")?.addEventListener("click", () => {
    if (!state || !world || !inHome) return;
    const home = asHome(state.save.home);
    if (!home) {
      state.log("Buy a home first.");
      return;
    }
    if (!takeOne()) return;
    if (from === "inv") {
      home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
      state.mark();
    } else {
      // Already removed from furni bag — put one back for the placer to consume, or place directly
      home.inventory = addFurnitureToInv(home.inventory, itemId, 1);
      state.mark();
    }
    closeModal();
    beginPlaceNew(itemId);
    renderHud();
  });
}

/** Refine typed / orb shards into Energy Shards — Sharding skill (like cooking). */
function openAltarUi() {
  if (!state) return;
  const skillLvl = state.save.skills.sharding?.level ?? 1;
  const energyHave = state.invQty("energy_shard");
  const rows = SHARD_REFINE_ORDER.map((id) => {
    const qty = state!.invQty(id);
    const def = ITEMS[id];
    const need = shardingLevelFor(id);
    const xp = shardingXpFor(id);
    const locked = skillLvl < need;
    return {
      id,
      qty,
      name: def?.name ?? id,
      color: def?.iconColor ?? "#e8c84a",
      need,
      xp,
      locked,
      can: !locked && qty > 0,
    };
  });
  const eligible = rows.filter((r) => r.can);
  const total = eligible.reduce((s, r) => s + r.qty, 0);
  const list = rows
    .map((r) => {
      const yieldNote =
        r.id === "greater_shard" || r.id === "kings_shard" ? "1–3 Energy" : "1 Energy";
      const right = r.locked
        ? `<span class="muted">Lvl ${r.need}</span>`
        : r.qty > 0
          ? `<span class="muted">×${r.qty} · ${r.xp} XP → ${yieldNote}</span>`
          : `<span class="muted">Lvl ${r.need} · ${r.xp} XP</span>`;
      const dim = r.locked || r.qty < 1 ? "opacity:0.55" : "";
      return `<div class="shop-row" style="display:flex;justify-content:space-between;gap:8px;${dim}">
            <span style="color:${r.color}">${escapeHtml(r.name)}</span>
            ${right}
          </div>`;
    })
    .join("");
  openModal(
    "Shard Altar",
    `<p class="muted" style="margin:0 0 10px">Refine shards into <b>Energy Shards</b>. Most are 1∶1; <b>Greater</b> / <b>Kings</b> yield 1–3 each (Sharding 40 / 50). Specials spend Energy.</p>
     <p class="muted" style="margin:0 0 8px">Sharding <b>${skillLvl}</b> · Energy on hand: <b>${energyHave}</b></p>
     <div class="shop-list">${list}</div>
     <div class="modal-actions">
       <button type="button" class="primary" id="altar-refine" ${total > 0 ? "" : "disabled"}>
         Refine eligible (${total})
       </button>
     </div>`,
    true
  );
  document.getElementById("altar-refine")?.addEventListener("click", () => {
    if (!state || !world) return;
    const lvl = state.save.skills.sharding?.level ?? 1;
    const batch: { id: string; q: number; xp: number; energy: number; color: number }[] = [];
    for (const id of SHARD_REFINE_ORDER) {
      if (lvl < shardingLevelFor(id)) continue;
      const q = state.invQty(id);
      if (q < 1) continue;
      let energy = 0;
      for (let i = 0; i < q; i++) energy += energyYieldPerShard(id);
      const hex = Number.parseInt(String(ITEMS[id]?.iconColor ?? "#e8c84a").replace("#", ""), 16);
      batch.push({
        id,
        q,
        xp: shardingXpFor(id) * q,
        energy,
        color: Number.isFinite(hex) ? hex : 0xe8c84a,
      });
    }
    if (batch.length < 1) {
      state.log("Nothing you can refine yet — check your Sharding level.");
      return;
    }
    // Take shards up front so you can't double-click mid-animation
    for (const b of batch) state.removeItem(b.id, b.q);
    state.mark();
    closeModal();
    const colors = batch.map((b) => b.color);
    const n = batch.reduce((s, b) => s + b.energy, 0);
    const xpGain = batch.reduce((s, b) => s + b.xp, 0);
    state.log("The altar gathers light around you…");
    sfx.altarMystic();
    world.playAltarRefine(5500, colors, () => {
      if (!state) return;
      state.addItem("energy_shard", n);
      if (xpGain > 0) state.grantXp("sharding", xpGain);
      state.log(`The altar refines ${n} Energy Shard${n === 1 ? "" : "s"} (+${xpGain} Sharding XP).`);
      // Force outfit remount after cinematic (altar spin was leaving gear visually stuck)
      syncPlayerVisual({ force: true });
      renderHud();
    });
    renderHud();
  });
}

function renderSpliceUi() {
  if (!state) return;
  const pets = state.save.pets.filter((p) => state!.canSplicePet(p));
  const pickCell = (slot: "a" | "b", id: string | null) => {
    const pet = id ? state!.save.pets.find((p) => p.id === id) : null;
    if (!pet) {
      return `<button type="button" class="splice-slot empty" data-clear-slot="${slot}">
        <span class="muted">Slot ${slot.toUpperCase()}</span>
      </button>`;
    }
    const form = pet.form ?? familiarForm(pet.speciesId);
    const eggTag = state!.hasEggLineage(pet) ? `<span class="muted">egg-line</span>` : "";
    const spliceTag = pet.meta?.spliced ? `<span class="muted">spliced</span>` : "";
    return `<button type="button" class="splice-slot filled" data-clear-slot="${slot}" title="Click to clear">
      ${familiarPortraitHtml(pet)}
      <strong>${escapeHtml(pet.name)}</strong>
      <span class="muted">Lv ${pet.level}</span>
      ${eggTag}${spliceTag}
    </button>`;
  };
  const pool = pets
    .map((p) => {
      const used = p.id === spliceSlotA || p.id === spliceSlotB;
      const el = PET_SPECIES[p.speciesId]?.element;
      const tip = state!.hasEggLineage(p) ? " · egg lineage" : "";
      return `<button type="button" class="inv-slot fam-slot${used ? " selected" : ""}" data-splice-pick="${p.id}" ${used ? "disabled" : ""} title="${escapeHtml(p.name)}${tip}">
        ${familiarPortraitHtml(p)}
        <span class="inv-qty">Lv${p.level}</span>
        <span class="splice-type muted">${el ? ELEMENT_LABEL[el] : ""}${p.meta?.spliced ? " · Σ" : ""}</span>
      </button>`;
    })
    .join("");
  const aPet = spliceSlotA ? state.save.pets.find((p) => p.id === spliceSlotA) : null;
  const bPet = spliceSlotB ? state.save.pets.find((p) => p.id === spliceSlotB) : null;
  const pairOk = !!(aPet && bPet && state.canSplicePair(aPet, bPet));
  const ready = !!(spliceSlotA && spliceSlotB && pairOk);
  const pairHint =
    aPet && bPet && !pairOk
      ? `<p class="muted" style="margin:8px 0 0;color:#c97878">Need an Amethyst Egg hatchling (or a splice that already used one) in one slot.</p>`
      : `<p class="muted" style="margin:0 0 10px">Load two familiars — their real forms collide in the machine. One side must be egg-lineage (Dwarf Dragon hatch or a splice from one). Spliced hybrids can re-splice with any orb.</p>`;
  openModal(
    "Splicing Machine",
    `${pairHint}
     <div class="splice-slots">${pickCell("a", spliceSlotA)}<span class="splice-x">×</span>${pickCell("b", spliceSlotB)}</div>
     <button type="button" class="primary splice-go" id="splice-go" ${ready ? "" : "disabled"}>Splice</button>
     <h3 class="skill-guide-head" style="margin-top:14px">Your orbs</h3>
     <div class="inv-grid fam-grid">${pool || `<p class="muted">No spliceable orbs.</p>`}</div>`,
    "panel"
  );
  modalRoot.querySelectorAll("[data-splice-pick]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = (el as HTMLElement).dataset.splicePick!;
      if (!spliceSlotA) spliceSlotA = id;
      else if (!spliceSlotB && id !== spliceSlotA) spliceSlotB = id;
      else if (id !== spliceSlotA && id !== spliceSlotB) {
        spliceSlotA = spliceSlotB;
        spliceSlotB = id;
      }
      renderSpliceUi();
    });
  });
  modalRoot.querySelectorAll("[data-clear-slot]").forEach((el) => {
    el.addEventListener("click", () => {
      const slot = (el as HTMLElement).dataset.clearSlot;
      if (slot === "a") spliceSlotA = null;
      else spliceSlotB = null;
      renderSpliceUi();
    });
  });
  document.getElementById("splice-go")?.addEventListener("click", () => {
    if (!state || !spliceSlotA || !spliceSlotB) return;
    const a = state.save.pets.find((p) => p.id === spliceSlotA);
    const b = state.save.pets.find((p) => p.id === spliceSlotB);
    if (!a || !b) return;
    const colorA = a.color ?? PET_SPECIES[a.speciesId]?.color ?? 0xf6e27a;
    const colorB = b.color ?? PET_SPECIES[b.speciesId]?.color ?? 0xf6e27a;
    const result = state.spliceFamiliars(a.id, b.id);
    if (!result) {
      renderHud();
      return;
    }
    closeModal();
    const modeLabel =
      result.meta?.spliceMode === "duo"
        ? "Duo-type"
        : result.meta?.spliceMode === "damage"
          ? "Heavy strikes"
          : result.meta?.spliceMode === "recharge"
            ? "Fast recharge"
            : "Solo";
    if (!spliceStage) spliceStage = new SpliceStage();
    const companionsOut =
      result.meta?.spliceCompanions ??
      (result.meta?.spliceCompanion ? [result.meta.spliceCompanion] : null);
    spliceStage.play({
      nameA: a.name,
      nameB: b.name,
      colorA,
      colorB,
      colorOut: result.color ?? 0xe6c15a,
      resultName: result.name,
      modeLabel,
      speciesA: a.speciesId,
      speciesB: b.speciesId,
      formA: a.form ?? familiarForm(a.speciesId),
      formB: b.form ?? familiarForm(b.speciesId),
      resultSpecies: result.speciesId,
      resultForm: result.form ?? "spiky",
      resultRockBody: familiarUsesRockBody(result),
      diamondA: a.speciesId === "diamond_eye" || !!a.meta?.diamondEye,
      diamondB: b.speciesId === "diamond_eye" || !!b.meta?.diamondEye,
      diamondOut: result.speciesId === "diamond_eye" || !!result.meta?.diamondEye,
      orbColorsA: a.meta?.orbColors,
      orbColorsB: b.meta?.orbColors,
      orbColorsOut: result.meta?.orbColors,
      companionsOut: companionsOut ?? null,
      onDone: () => {
        syncPetVisual();
        renderHud();
      },
    });
    spliceSlotA = null;
    spliceSlotB = null;
    syncPetVisual();
    renderHud();
  });
}

function openEvolveCrystalUi() {
  if (!state) return;
  const candidates = state.save.pets.filter((p) => {
    const form = p.form ?? familiarForm(p.speciesId);
    return form !== "sporb" && form !== "spliced" && form !== "spiky" && p.speciesId !== "sporb";
  });
  if (candidates.length < 1) {
    state.log("No orbs left to evolve (spiky is max).");
    return;
  }
  const rows = candidates
    .map((p) => {
      const form = p.form ?? familiarForm(p.speciesId);
      const next = form === "evolved" ? "spiky" : "evolved";
      return `<button type="button" class="shop-row craft-row" data-evolve="${p.id}" style="width:100%;text-align:left;cursor:pointer">
      <span class="shop-icon"><img class="item-icon" src="${familiarPortraitSrc(p.speciesId, p.form)}" alt="" /></span>
      <span class="shop-info"><strong>${escapeHtml(p.name)}</strong><span class="muted">Lv ${p.level} · ${form} → ${next}</span></span>
    </button>`;
    })
    .join("");
  openModal(
    "Evolve Crystal",
    `<p class="muted" style="margin:0 0 10px">Orb → evolved → spiky. Spiky adds spikes and a smoky glow.</p><div class="shop-list">${rows}</div>`,
    true
  );
  modalRoot.querySelectorAll("[data-evolve]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state) return;
      const id = (el as HTMLElement).dataset.evolve!;
      const pet = state.save.pets.find((p) => p.id === id);
      if (!pet) return;
      const fromForm = pet.form ?? familiarForm(pet.speciesId);
      const toForm = fromForm === "evolved" ? "spiky" : "evolved";
      const color = pet.color ?? PET_SPECIES[pet.speciesId]?.color ?? 0xf6e27a;
      const element = PET_SPECIES[pet.speciesId]?.element ?? null;
      if (!state.evolveFamiliar(id)) return;
      closeModal();
      if (!evolveStage) evolveStage = new EvolveStage();
      const speciesBase =
        PET_SPECIES[pet.speciesId]?.form === "sprite"
          ? "sprite"
          : pet.speciesId === "sporb"
            ? "sporb"
            : "orb";
      evolveStage.play({
        name: pet.name,
        colorHex: color,
        element,
        speciesId: pet.speciesId,
        baseForm: speciesBase,
        fromForm:
          fromForm === "sprite"
            ? "sprite"
            : fromForm === "sporb"
              ? "sporb"
              : fromForm === "evolved"
                ? "evolved"
                : fromForm === "spiky"
                  ? "spiky"
                  : "orb",
        toForm,
        onDone: () => {
          syncPetVisual();
          renderHud();
        },
      });
      renderHud();
    });
  });
}

function openDepositUi() {
  if (!state) return;
  shopOpen = null;
  bankOpen = true; // reuse walk-away + inv deposit click path
  setActiveTab("inv", { forceOpen: true });
  openModal(
    "Deposit Chest",
    `<p class="muted" style="margin:0 0 10px">Deposit only — click bag items or Bank all. Withdraw at the Bank House in town.</p>
     <div class="toolbar" style="margin:0 0 10px">
       <button type="button" class="primary" id="deposit-all-inv">Deposit all inventory</button>
     </div>
     <p class="muted fam-hint">Items go to your bank. This chest cannot withdraw.</p>`,
    "panel"
  );
  document.getElementById("deposit-all-inv")?.addEventListener("click", () => {
    if (!state) return;
    state.depositAllInventory();
    openDepositUi();
    renderHud();
  });
}

function bankSlotMatches(slot: { itemId: string }, q: string): boolean {
  if (!q) return true;
  const def = ITEMS[slot.itemId];
  const name = (def?.name ?? slot.itemId).toLowerCase();
  return name.includes(q) || slot.itemId.toLowerCase().includes(q);
}

function bankSearchValue(fallback = ""): string {
  return (document.getElementById("bank-search") as HTMLInputElement | null)?.value ?? fallback;
}

function bankFilledCount(): number {
  if (!state) return 0;
  return state.ensureBank().reduce((n, s) => (s ? n + 1 : n), 0);
}

/** Indices shown on the active tab (items + empties owned by that tab). */
function bankTabIndices(tab: number): number[] {
  if (!state) return [];
  const bank = state.ensureBank();
  const tabs = state.ensureBankSlotTabs();
  const t = Math.max(0, Math.min(state.bankTabCount() - 1, tab));
  const owned: number[] = [];
  for (let i = 0; i < bank.length; i++) {
    if (tabs[i] === t) owned.push(i);
  }
  // Tab with no assigned empties yet — surface free slots as drop targets
  if (!owned.some((i) => !bank[i])) {
    for (let i = 0; i < bank.length; i++) {
      if (!bank[i] && !owned.includes(i)) owned.push(i);
      if (owned.filter((idx) => !bank[idx]).length >= 24) break;
    }
  }
  return owned;
}

function bankTileHtml(index: number, slot: { itemId: string; qty: number } | null): string {
  // Match inventory slot chrome so mobile bank+inv split feels like one UI
  if (!slot) {
    return `<button type="button" class="inv-slot bank-tile empty" data-bank-slot="${index}" title="Empty"></button>`;
  }
  const name = ITEMS[slot.itemId]?.name ?? slot.itemId;
  const stackable = !!ITEMS[slot.itemId]?.stackable;
  return `<button type="button" class="inv-slot bank-tile" draggable="true" data-bank-slot="${index}" title="${escapeHtml(name)}${stackable ? "" : " · can token"}">
      ${itemIconMarkup(slot.itemId)}
      <span class="inv-qty">${slot.qty > 1 ? slot.qty : ""}</span>
    </button>`;
}

function resolveBankWithdrawQty(have: number, onQty: (n: number) => void) {
  if (bankWithdrawN === "x") {
    askQty("Withdraw how many?", Math.max(1, have), onQty);
    return;
  }
  onQty(bankWithdrawN);
}

function showBankWithdrawMenu(index: number, x: number, y: number, keepSearch: () => string) {
  if (!state) return;
  const slot = state.ensureBank()[index];
  if (!slot) return;
  const itemId = slot.itemId;
  const have = slot.qty;
  const stackable = !!ITEMS[itemId]?.stackable;
  const ask = (qty: number, asToken: boolean) => {
    if (!state) return;
    if (state.withdrawBankSlot(index, qty, asToken)) {
      openBankUi(keepSearch());
      renderHud();
    }
  };
  const tabCount = state.bankTabCount();
  const tabMoves = Array.from({ length: tabCount }, (_, t) => ({
    label: `Move to tab ${t + 1}`,
    action: () => {
      if (!state) return;
      state.setBankSlotTab(index, t);
      openBankUi(keepSearch());
    },
    disabled: t === bankUiTab,
  }));
  showCtx(x, y, [
    { label: "Withdraw 1", action: () => ask(1, false) },
    { label: "Withdraw 5", action: () => ask(5, false) },
    { label: "Withdraw 10", action: () => ask(10, false) },
    {
      label: "Withdraw X",
      action: () => askQty("Withdraw how many?", have, (n) => ask(n, false)),
    },
    {
      label: "Withdraw all",
      action: () => {
        if (!state) return;
        if (state.withdrawFillInvent(itemId)) {
          openBankUi(keepSearch());
          renderHud();
        }
      },
    },
    ...(stackable
      ? []
      : [
          { label: "Token 1", action: () => ask(1, true) },
          { label: "Token 5", action: () => ask(5, true) },
          { label: "Token 10", action: () => ask(10, true) },
          {
            label: "Token X",
            action: () => askQty("Token how many?", have, (n) => ask(n, true)),
          },
          { label: "Token all", action: () => ask(have, true) },
        ]),
    ...tabMoves,
  ]);
}

function bindBankGrid(keepSearch: () => string) {
  if (!state) return;
  let skipClick = false;
  let touchDragFrom: number | null = null;
  let touchDragActive = false;
  let touchOverEl: HTMLElement | null = null;

  const clearTouchOver = () => {
    touchOverEl?.classList.remove("drag-over");
    touchOverEl = null;
  };

  modalRoot.querySelectorAll("[data-bank-slot]").forEach((node) => {
    const el = node as HTMLElement;
    const index = Number(el.dataset.bankSlot);

    // Desktop HTML5 DnD
    el.addEventListener("dragstart", (ev) => {
      const e = ev as DragEvent;
      if (!state?.ensureBank()[index]) {
        e.preventDefault();
        return;
      }
      skipClick = true;
      e.dataTransfer?.setData("text/plain", String(index));
      e.dataTransfer?.setData("application/x-bank-slot", String(index));
      if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
      el.classList.add("dragging");
    });
    el.addEventListener("dragend", () => {
      el.classList.remove("dragging");
      setTimeout(() => {
        skipClick = false;
      }, 0);
    });
    el.addEventListener("dragover", (ev) => {
      ev.preventDefault();
      const e = ev as DragEvent;
      if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      el.classList.add("drag-over");
    });
    el.addEventListener("dragleave", () => {
      el.classList.remove("drag-over");
    });
    el.addEventListener("drop", (ev) => {
      ev.preventDefault();
      el.classList.remove("drag-over");
      if (!state) return;
      const from = Number(
        (ev as DragEvent).dataTransfer?.getData("application/x-bank-slot") ||
          (ev as DragEvent).dataTransfer?.getData("text/plain")
      );
      if (Number.isNaN(from)) return;
      state.moveBankSlot(from, index, bankDragMode);
      if (state.ensureBank()[index]) state.setBankSlotTab(index, bankUiTab);
      openBankUi(keepSearch());
      renderHud();
    });

    // Touch drag + tap / long-press
    bindTapOrLongPress(el, {
      onTap: () => {
        if (skipClick || touchDragActive || !state) return;
        const slot = state.ensureBank()[index];
        if (!slot) return;
        resolveBankWithdrawQty(slot.qty, (qty) => {
          if (!state) return;
          if (state.withdrawBankSlot(index, qty, bankTokenMode)) {
            openBankUi(keepSearch());
            renderHud();
          }
        });
      },
      onLongPress: (x, y) => {
        if (touchDragActive) return;
        showBankWithdrawMenu(index, x, y, keepSearch);
      },
      preferScrollOnTouch: true,
      moveSlopPx: useMobileBankSplit() ? 18 : 12,
      onMoveBeyondSlop: (e, delta) => {
        if (!state?.ensureBank()[index]) return false;
        if (e.pointerType !== "touch" && e.pointerType !== "pen") return false;
        // Vertical already yielded via preferScrollOnTouch; require a clear sideways drag to rearrange.
        if (Math.abs(delta.dx) < 28 || Math.abs(delta.dx) <= Math.abs(delta.dy) + 4) return false;
        touchDragFrom = index;
        touchDragActive = true;
        skipClick = true;
        el.classList.add("dragging");
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        const onMove = (ev: PointerEvent) => {
          if (!touchDragActive || ev.pointerId !== e.pointerId) return;
          const under = document.elementFromPoint(ev.clientX, ev.clientY);
          const slotEl = under?.closest?.("[data-bank-slot]") as HTMLElement | null;
          const tabEl = under?.closest?.("[data-bank-tab]") as HTMLElement | null;
          clearTouchOver();
          if (slotEl) {
            touchOverEl = slotEl;
            slotEl.classList.add("drag-over");
          } else if (tabEl) {
            touchOverEl = tabEl;
            tabEl.classList.add("drag-over");
          }
        };
        const onUp = (ev: PointerEvent) => {
          if (ev.pointerId !== e.pointerId) return;
          window.removeEventListener("pointermove", onMove, true);
          window.removeEventListener("pointerup", onUp, true);
          window.removeEventListener("pointercancel", onUp, true);
          el.classList.remove("dragging");
          const from = touchDragFrom;
          const over = touchOverEl;
          clearTouchOver();
          touchDragFrom = null;
          touchDragActive = false;
          setTimeout(() => {
            skipClick = false;
          }, 0);
          if (from == null || !state || !over) return;
          if (over.dataset.bankSlot != null) {
            const to = Number(over.dataset.bankSlot);
            if (!Number.isNaN(to) && to !== from) {
              state.moveBankSlot(from, to, bankDragMode);
              if (state.ensureBank()[to]) state.setBankSlotTab(to, bankUiTab);
              openBankUi(keepSearch());
              renderHud();
            }
          } else if (over.dataset.bankTab != null) {
            const tab = Number(over.dataset.bankTab);
            if (!Number.isNaN(tab)) {
              state.setBankSlotTab(from, tab);
              openBankUi(keepSearch());
              renderHud();
            }
          }
        };
        window.addEventListener("pointermove", onMove, true);
        window.addEventListener("pointerup", onUp, true);
        window.addEventListener("pointercancel", onUp, true);
        return true;
      },
    });
  });
}

function renderBankGridHtml(searchQuery: string): string {
  if (!state) return "";
  const q = searchQuery.trim().toLowerCase();
  const bank = state.ensureBank();
  const indices = bankTabIndices(bankUiTab);
  const tiles = indices
    .map((i) => {
      const slot = bank[i];
      if (slot && q && !bankSlotMatches(slot, q)) return null;
      if (!slot && q) return null;
      return bankTileHtml(i, slot);
    })
    .filter((x): x is string => !!x);
  if (!tiles.length) {
    return `<p class="muted" style="grid-column:1/-1;margin:8px 0">${
      q ? `No bank items match “${escapeHtml(searchQuery)}”.` : "This tab is empty — deposit from inventory."
    }</p>`;
  }
  return tiles.join("");
}

function filterBankGrid(searchQuery: string) {
  if (!state) return;
  const grid = modalRoot.querySelector(".bank-grid");
  if (!grid) return;
  grid.innerHTML = renderBankGridHtml(searchQuery);
  bindBankGrid(() => bankSearchValue(searchQuery));
}

/** Confirm before deleting a bank tab (not Main). Reopens the bank afterward. */
function promptDeleteBankTab(tab: number, keepSearch: () => string) {
  if (!state) return;
  if (tab <= 0) {
    state.log("Can't delete the Main tab.");
    return;
  }
  const label = String(tab + 1);
  const tabs = state.ensureBankSlotTabs();
  const stacks = tabs.reduce((n, t) => n + (t === tab ? 1 : 0), 0);
  const stackNote =
    stacks > 0
      ? `<strong>${stacks}</strong> stack${stacks === 1 ? "" : "s"} on this tab will move to <strong>Main</strong>.`
      : `This tab is empty.`;
  openModal(
    "Delete bank tab?",
    `<p style="margin:0 0 10px">Delete tab <strong>${escapeHtml(label)}</strong>?</p>
     <p class="muted" style="margin:0 0 14px">${stackNote}</p>
     <div class="trade-actions">
       <button type="button" class="primary" id="bank-del-yes">Yes, delete</button>
       <button type="button" id="bank-del-no">No</button>
     </div>`
  );
  const cancel = () => openBankUi(keepSearch());
  const confirm = () => {
    if (!state) return;
    if (!state.removeBankTab(tab)) {
      openBankUi(keepSearch());
      return;
    }
    if (bankUiTab === tab) bankUiTab = 0;
    else if (bankUiTab > tab) bankUiTab -= 1;
    openBankUi(keepSearch());
  };
  // Replace default close/backdrop handlers so Cancel reopens the bank (not full close)
  const backdrop = document.getElementById("modal-backdrop");
  if (backdrop) {
    const fresh = backdrop.cloneNode(true) as HTMLElement;
    backdrop.replaceWith(fresh);
    fresh.id = "modal-backdrop";
    fresh.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) cancel();
    });
  }
  const closeBtn = document.getElementById("modal-close");
  if (closeBtn) {
    const fresh = closeBtn.cloneNode(true) as HTMLButtonElement;
    closeBtn.replaceWith(fresh);
    fresh.addEventListener("click", cancel);
  }
  document.getElementById("bank-del-yes")?.addEventListener("click", confirm);
  document.getElementById("bank-del-no")?.addEventListener("click", cancel);
}

function useMobileBankSplit(): boolean {
  return isMobileViewport() || document.body.classList.contains("mobile-fs");
}

function renderBankInvDepositHtml(): string {
  if (!state) return "";
  const slots = state.inventoryList();
  const cells = Array.from({ length: INV_SIZE }, (_, i) => {
    const slot = slots[i];
    if (!slot) return `<button type="button" class="inv-slot empty" data-bank-inv-slot="${i}"></button>`;
    const short = itemName(slot.itemId);
    const tokenCls = slot.token ? " is-token" : "";
    const title = slot.token ? `${short} (token)` : short;
    return `<button type="button" class="inv-slot${tokenCls}" data-bank-inv-slot="${i}" title="${escapeHtml(title)}">
      ${itemIconMarkup(slot.itemId, !!slot.token)}
      <span class="inv-qty">${slot.qty > 1 ? slot.qty : ""}</span>
    </button>`;
  }).join("");
  const filled = slots.filter(Boolean).length;
  return `<h3 class="bank-split-pane-title">Inventory <span class="muted">${filled}/${INV_SIZE}</span></h3>
    <p class="muted bank-split-pane-hint">Tap to deposit · long-press for options</p>
    <div class="bank-split-inv-scroll"><div class="inv-grid bank-split-inv-grid">${cells}</div></div>`;
}

function bindBankInvDeposit(keepSearch: () => string) {
  modalRoot.querySelectorAll("[data-bank-inv-slot]").forEach((node) => {
    const el = node as HTMLElement;
    const index = Number(el.dataset.bankInvSlot);
    bindTapOrLongPress(el, {
      preferScrollOnTouch: true,
      moveSlopPx: useMobileBankSplit() ? 18 : 12,
      onTap: () => {
        if (!state || !bankOpen) return;
        const slot = state.inventoryList()[index];
        if (!slot) return;
        if (state.depositFromSlot(index, slot.qty, bankUiTab)) {
          openBankUi(keepSearch());
          renderHud();
        }
      },
      onLongPress: (x, y) => renderInvSlotMenu(index, x, y),
    });
  });
}

function openBankUi(searchQuery = "") {
  if (!state) return;
  shopOpen = null;
  bankOpen = true;
  const mobileSplit = useMobileBankSplit();
  const splitScroll = mobileSplit
    ? {
        bank: (modalRoot.querySelector(".bank-split-bank") as HTMLElement | null)?.scrollTop ?? 0,
        inv: (modalRoot.querySelector(".bank-split-inv-scroll") as HTMLElement | null)?.scrollTop ?? 0,
      }
    : null;
  const tabCount = state.bankTabCount();
  if (bankUiTab >= tabCount) bankUiTab = Math.max(0, tabCount - 1);
  if (mobileSplit) {
    // Embedded inv pane — hide dock inv so we don't stack two bags
    panelMinimized = true;
    document.querySelector(".right-dock")?.classList.add("minimized");
  } else {
    setActiveTab("inv", { forceOpen: true });
  }
  const filled = bankFilledCount();
  const tabBtns = Array.from({ length: tabCount }, (_, t) => {
    const label = t === 0 ? "Main" : String(t + 1);
    // Delete only via the toolbar bin — no × next to tab numbers
    return `<span class="bank-tab-wrap"><button type="button" class="bank-tab${t === bankUiTab ? " active" : ""}" data-bank-tab="${t}">${label}</button></span>`;
  }).join("");
  const addTab =
    tabCount < BANK_TAB_MAX
      ? `<button type="button" class="bank-tab bank-tab-add" id="bank-tab-add" title="New tab">+</button>`
      : "";
  const qtyBtn = (n: 1 | 5 | 10 | "x") =>
    `<button type="button" class="bank-qty${bankWithdrawN === n ? " active" : ""}" data-bank-qty="${n}">${n === "x" ? "X" : n}</button>`;
  const canDeleteActive = bankUiTab > 0;
  const bankChrome = `<p class="muted bank-split-hint" style="margin:0 0 8px">${filled}/${state.ensureBank().length} used · Click map to close${
    mobileSplit ? "" : " · Inventory click deposits to this tab"
  }</p>
     <div class="bank-tabs" aria-label="Bank tabs">${tabBtns}${addTab}</div>
     <label class="shop-search-label" for="bank-search">Search</label>
     <input type="search" id="bank-search" class="shop-search" placeholder="Filter this tab…" value="${escapeHtml(searchQuery)}" autocomplete="off" />
     <div class="bank-toolbar">
       <div class="bank-toolbar-group" title="Withdraw amount">
         ${qtyBtn(1)}${qtyBtn(5)}${qtyBtn(10)}${qtyBtn("x")}
       </div>
       <button type="button" class="bank-token-toggle${bankTokenMode ? " on" : ""}" id="bank-token-toggle" title="Withdraw as tokens (not stackables)">Token</button>
       <button type="button" class="bank-drag-mode" id="bank-drag-mode" title="Drag behaviour">${
         bankDragMode === "swap" ? "Drag · Swap" : "Drag · Insert"
       }</button>
       <button type="button" class="bank-action bank-icon-action" id="bank-all-inv" title="Bank all inv — deposit entire inventory into this tab">
         <img class="bank-action-icon" src="/icons/tab-inv.png" alt="" />
         <span class="bank-action-label">Bank all inv</span>
       </button>
       <button type="button" class="bank-action bank-icon-action" id="bank-all-worn" title="Bank worn — deposit worn equipment into this tab">
         <img class="bank-action-icon" src="/icons/tab-worn.png" alt="" />
         <span class="bank-action-label">Bank worn</span>
       </button>
       <button type="button" class="bank-action bank-organise" id="bank-organise" title="Group matching sets with their weapons, pack gaps">Organise</button>
       <button type="button" class="bank-action bank-tab-bin${canDeleteActive ? "" : " disabled"}" id="bank-tab-bin" title="${
         canDeleteActive ? "Delete this tab — items go to Main" : "Can't delete Main"
       }" ${canDeleteActive ? "" : "disabled"} aria-label="Delete tab">🗑</button>
     </div>
     <div class="${mobileSplit ? "inv-grid bank-grid bank-split-bank-grid" : "shop-grid bank-grid"}">${renderBankGridHtml(searchQuery)}</div>`;
  const bodyHtml = mobileSplit
    ? `<div class="bank-split-layout">
         <div class="bank-split-bank">
           <h3 class="bank-split-pane-title">Bank <span class="muted">${filled}/${state.ensureBank().length}</span></h3>
           ${bankChrome}
         </div>
         <div class="bank-split-inv">${renderBankInvDepositHtml()}</div>
       </div>`
    : bankChrome;
  openModal("Bank House", bodyHtml, mobileSplit ? "bank-split" : "panel");
  const keepSearch = () => bankSearchValue(searchQuery);
  const searchEl = document.getElementById("bank-search") as HTMLInputElement | null;
  searchEl?.addEventListener("input", () => {
    filterBankGrid(searchEl.value);
  });
  modalRoot.querySelectorAll("[data-bank-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      bankUiTab = Number((el as HTMLElement).dataset.bankTab) || 0;
      openBankUi(keepSearch());
    });
    el.addEventListener("dragover", (ev) => {
      ev.preventDefault();
    });
    el.addEventListener("drop", (ev) => {
      ev.preventDefault();
      if (!state) return;
      const from = Number((ev as DragEvent).dataTransfer?.getData("application/x-bank-slot"));
      const tab = Number((el as HTMLElement).dataset.bankTab);
      if (Number.isNaN(from) || Number.isNaN(tab)) return;
      state.setBankSlotTab(from, tab);
      openBankUi(keepSearch());
    });
  });
  document.getElementById("bank-tab-add")?.addEventListener("click", () => {
    if (!state) return;
    const created = state.addBankTab();
    if (created >= 0) {
      bankUiTab = created;
      openBankUi(keepSearch());
    }
  });
  modalRoot.querySelectorAll("[data-bank-qty]").forEach((el) => {
    el.addEventListener("click", () => {
      const raw = (el as HTMLElement).dataset.bankQty!;
      bankWithdrawN = raw === "x" ? "x" : (Number(raw) as 1 | 5 | 10);
      openBankUi(keepSearch());
    });
  });
  document.getElementById("bank-token-toggle")?.addEventListener("click", () => {
    bankTokenMode = !bankTokenMode;
    openBankUi(keepSearch());
  });
  document.getElementById("bank-drag-mode")?.addEventListener("click", () => {
    bankDragMode = bankDragMode === "swap" ? "insert" : "swap";
    openBankUi(keepSearch());
  });
  document.getElementById("bank-all-inv")?.addEventListener("click", () => {
    if (!state) return;
    state.depositAllInventory(bankUiTab);
    openBankUi(keepSearch());
    syncPetVisual();
    renderHud();
  });
  document.getElementById("bank-all-worn")?.addEventListener("click", () => {
    if (!state) return;
    state.depositAllWorn(bankUiTab);
    openBankUi(keepSearch());
    syncPetVisual();
    syncPlayerVisual();
    renderHud();
  });
  document.getElementById("bank-organise")?.addEventListener("click", () => {
    if (!state) return;
    state.organiseBank(bankUiTab);
    openBankUi(keepSearch());
    renderHud();
  });
  document.getElementById("bank-tab-bin")?.addEventListener("click", () => {
    if (!state || bankUiTab <= 0) return;
    promptDeleteBankTab(bankUiTab, keepSearch);
  });
  bindBankGrid(keepSearch);
  if (mobileSplit) bindBankInvDeposit(keepSearch);
  if (splitScroll) {
    requestAnimationFrame(() => {
      const bankEl = modalRoot.querySelector(".bank-split-bank") as HTMLElement | null;
      const invEl = modalRoot.querySelector(".bank-split-inv-scroll") as HTMLElement | null;
      if (bankEl) bankEl.scrollTop = splitScroll.bank;
      if (invEl) invEl.scrollTop = splitScroll.inv;
    });
  }
  if (searchQuery) {
    searchEl?.focus({ preventScroll: true });
    const len = searchEl?.value.length ?? 0;
    searchEl?.setSelectionRange(len, len);
  }
}

function refreshBattleHud() {
  if (!state || !session || !world) return;
  const id = session.combatTarget;
  const node = id ? world.allNodes().find((n) => n.id === id) : null;
  const playerHp = state.save.hp;
  const playerMax = state.save.maxHp;
  const pet = state.followingPet() ?? state.lightOrb() ?? state.activePet();

  if (battleOpen) {
    const pFill = document.getElementById("battle-player-hp") as HTMLElement | null;
    const pText = document.getElementById("battle-player-hp-text");
    if (pFill) pFill.style.width = `${Math.max(0, (100 * playerHp) / playerMax)}%`;
    if (pText) pText.textContent = `${playerHp}/${playerMax}`;
    if (node) {
      const eHp = world.enemyHp.get(node.id) ?? Number(node.meta?.hp ?? 5);
      const eMax = Math.max(battleEnemyMaxHp, eHp, Number(node.meta?.hp ?? 5));
      battleEnemyMaxHp = eMax;
      const eFill = document.getElementById("battle-enemy-hp") as HTMLElement | null;
      const eText = document.getElementById("battle-enemy-hp-text");
      const infinite = !!(node.meta?.trainingDummy || node.meta?.infiniteHp);
      if (eFill) eFill.style.width = infinite ? "100%" : `${Math.max(0, (100 * Math.max(0, eHp)) / eMax)}%`;
      if (eText) eText.textContent = infinite ? "∞" : `${Math.max(0, eHp)}/${eMax}`;
      const foeType = String(node.meta?.element ?? (node.meta?.boss ? "ghost" : ""));
      const foeTypeLabel = foeType ? ELEMENT_LABEL[foeType as keyof typeof ELEMENT_LABEL] : "";
      const nameEl = document.getElementById("battle-enemy-name");
      if (nameEl) {
        nameEl.textContent = enemyDisplayName(node, foeTypeLabel || undefined);
        nameEl.style.color = foeElementColor(foeType);
      }
    }
    const petName = document.getElementById("battle-pet-name");
    if (petName) petName.textContent = pet ? displayPetName(pet) : "Familiar";
    const eqKey = Object.entries(state.save.equipment)
      .map(([k, v]) => `${k}:${v ?? ""}`)
      .join(",");
    if (eqKey !== lastBattleEquipKey) {
      lastBattleEquipKey = eqKey;
      battleStage?.setEquipment(state.save.equipment);
    }
  }

  // World-space HP above player/foe + special above familiar (open-world fights)
  const floatHud = document.getElementById("world-float-hud");
  if (floatHud) {
    const show = !!node && !battleOpen;
    floatHud.hidden = !show;
    if (show && node) {
      const metaHp = Number(node.meta?.hp ?? 5);
      const eHp = world.enemyHp.get(node.id) ?? metaHp;
      if (node.id !== battleHudTargetId) {
        battleHudTargetId = node.id;
        battleEnemyMaxHp = Math.max(eHp, metaHp);
      }
      const eMax = Math.max(battleEnemyMaxHp, eHp, metaHp);
      battleEnemyMaxHp = eMax;
      const wp = document.getElementById("float-player-hp") as HTMLElement | null;
      const wpt = document.getElementById("float-player-hp-text");
      if (wp) wp.style.width = `${Math.max(0, (100 * playerHp) / playerMax)}%`;
      if (wpt) wpt.textContent = `${playerHp}/${playerMax}`;
      const we = document.getElementById("float-enemy-hp") as HTMLElement | null;
      const wet = document.getElementById("float-enemy-hp-text");
      const infinite = !!(node.meta?.trainingDummy || node.meta?.infiniteHp);
      if (we) we.style.width = infinite ? "100%" : `${Math.max(0, (100 * Math.max(0, eHp)) / eMax)}%`;
      if (wet) wet.textContent = infinite ? "∞" : `${Math.max(0, eHp)}/${eMax}`;
      const en = document.getElementById("float-enemy-label");
      const foeType = String(node.meta?.element ?? (node.meta?.boss ? "ghost" : ""));
      const foeTypeLabel = foeType ? ELEMENT_LABEL[foeType as keyof typeof ELEMENT_LABEL] : "";
      if (en) {
        en.textContent = enemyDisplayName(node, foeTypeLabel || undefined);
        en.style.color = foeElementColor(foeType);
      }
      const pn = document.getElementById("float-special-label");
      if (pn) {
        const fuel = pet ? familiarSpecialFuel(pet.speciesId) : null;
        pn.textContent = fuel
          ? fuel.itemId === fuel.altId
            ? `${pet!.name} · ${fuel.label}`
            : `${pet!.name} · ${fuel.label} / Energy`
          : pet?.name ?? "Special";
      }
      const bs = document.getElementById("battle-special");
      if (bs && pet) {
        const fuel = familiarSpecialFuel(pet.speciesId);
        bs.title =
          fuel.itemId === fuel.altId
            ? `Special · spends 1 ${fuel.label}`
            : `Special · spends 1 ${fuel.label} (or Energy Shard)`;
      }
    }
  }
}

/** Pin floating combat bars above player, foe, and familiar in screen space. */
function updateBattleFoeHpAnchor() {
  if (!battleOpen || !battleStage) return;
  const foe = document.querySelector(".battle-hud-overlay .foe-card") as HTMLElement | null;
  if (!foe) return;
  const scr = battleStage.projectEnemyFeet();
  if (!scr) return;
  foe.style.left = `${scr.x}px`;
  foe.style.top = `${scr.y}px`;
}

function showDockFlee(on: boolean) {
  const ff = document.getElementById("dock-flee");
  if (!ff) return;
  ff.hidden = !on;
}

let lastFloatCombatKey = "";

function updateFloatCombatBars() {
  const root = document.getElementById("world-float-hud");
  const fp = document.getElementById("float-player");
  const fe = document.getElementById("float-enemy");
  const fs = document.getElementById("float-special");
  if (!root || !fp || !fe || !fs) return;

  // Encounter screen: red X under money / arrow
  if (battleOpen) {
    updateBattleFoeHpAnchor();
    const key = `battle:${session?.combatTarget ?? ""}`;
    if (key !== lastFloatCombatKey) {
      lastFloatCombatKey = key;
      root.hidden = false;
      fp.hidden = true;
      fe.hidden = true;
      fs.hidden = true;
      showDockFlee(!!session?.combatTarget);
      if (!session?.combatTarget) root.hidden = true;
    } else {
      showDockFlee(!!session?.combatTarget);
    }
    return;
  }
  if (!world || !state) {
    if (lastFloatCombatKey) {
      lastFloatCombatKey = "";
      root.hidden = true;
      showDockFlee(false);
    }
    return;
  }
  const id = session?.combatTarget;
  const node = id ? world.allNodes().find((n) => n.id === id) : null;
  if (!node) {
    if (lastFloatCombatKey) {
      lastFloatCombatKey = "";
      root.hidden = true;
      showDockFlee(false);
      fp.hidden = true;
      fe.hidden = true;
      fs.hidden = true;
    }
    return;
  }
  const key = `world:${id}`;
  if (key !== lastFloatCombatKey) {
    lastFloatCombatKey = key;
    root.hidden = false;
    showDockFlee(true);
  }
  const place = (el: HTMLElement, x: number, y: number, z: number, rise: number) => {
    const scr = world!.projectToScreen(x, y + rise, z);
    if (!scr || scr.x < -80 || scr.y < -40 || scr.x > window.innerWidth + 80 || scr.y > window.innerHeight + 40) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    el.style.left = `${scr.x}px`;
    el.style.top = `${scr.y}px`;
  };
  const p = world.getPlayerPos();
  place(fp, p.x, 0, p.z, 2.15);
  const ep = world.nodeWorldPos(node.id) || { x: node.x, y: 1.2, z: node.z };
  place(fe, ep.x, 0, ep.z, 2.05);
  showDockFlee(true);
  const pet = state.followingPet() ?? state.lightOrb() ?? state.activePet();
  const charging = !!(session?.familiarCharge());
  if (charging && pet?.following !== false && world.getPetWorldPos) {
    const pp = world.getPetWorldPos();
    place(fs, pp.x, pp.y, pp.z, 0.55);
  } else {
    fs.hidden = true;
  }
}

/** Keep bank/shop scroll where it was when the panel rebuilds after withdraw/buy. */
function capturePanelScroll(): number {
  const card = modalRoot.querySelector(".modal-card.panel, .modal-card.shop") as HTMLElement | null;
  return card?.scrollTop ?? 0;
}

function restorePanelScroll(top: number) {
  requestAnimationFrame(() => {
    const card = modalRoot.querySelector(".modal-card.panel, .modal-card.shop") as HTMLElement | null;
    if (card) card.scrollTop = top;
  });
}

function openModal(
  title: string,
  bodyHtml: string,
  wide:
    | boolean
    | "shop"
    | "panel"
    | "research"
    | "dialogue"
    | "makeover"
    | "casino"
    | "bank-split"
    | "advent" = false
) {
  const scrollTop =
    wide === "panel" || wide === "shop" || wide === "casino" ? capturePanelScroll() : 0;
  const extra =
    wide === "casino"
      ? " panel casino-panel"
      : wide === "advent"
        ? " advent-card"
        : wide === "bank-split"
          ? " panel bank-split-card"
          : wide === "panel"
            ? " panel"
            : wide === "makeover"
              ? " makeover-card"
              : wide === "shop"
                ? " wide shop"
                : wide === "research"
                  ? " wide research-book-card"
                  : wide === "dialogue"
                    ? " dialogue-card"
                    : wide
                      ? " wide"
                      : "";
  const backdropClass =
    wide === "casino"
      ? "modal-backdrop casino-center"
      : wide === "advent"
        ? "modal-backdrop advent-center"
        : wide === "bank-split"
          ? "modal-backdrop bank-split-backdrop"
          : wide === "panel"
            ? "modal-backdrop dock"
            : wide === "makeover"
              ? "modal-backdrop makeover-backdrop"
              : "modal-backdrop";
  modalRoot.innerHTML = `<div class="${backdropClass}" id="modal-backdrop"><div class="modal-card${extra}"><div class="modal-head"><h2>${title}</h2><button type="button" id="modal-close">✕</button></div><div class="modal-body">${bodyHtml}</div></div></div>`;
  document.getElementById("modal-close")!.addEventListener("click", closeModal);
  document.getElementById("modal-backdrop")!.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeModal();
  });
  const pos = world?.getPlayerPos();
  uiAnchor = pos ? { x: pos.x, z: pos.z } : null;
  if (wide === "panel" || wide === "shop" || wide === "casino") restorePanelScroll(scrollTop);
}

function appearanceHex(n: number) {
  return `#${(n & 0xffffff).toString(16).padStart(6, "0")}`;
}

const OUTFIT_COLOUR_PRESETS: { name: string; hex: number }[] = [
  { name: "Steel blue", hex: 0x5a6a9a },
  { name: "Navy", hex: 0x3a4a7a },
  { name: "Crimson", hex: 0x8b3a3a },
  { name: "Forest", hex: 0x3d6b3a },
  { name: "Plum", hex: 0x5a4a6a },
  { name: "Gold", hex: 0xc9a227 },
  { name: "Charcoal", hex: 0x2a2a32 },
  { name: "Copper", hex: 0xb87333 },
  { name: "Ivory", hex: 0xe8e0d4 },
  { name: "Moss", hex: 0x6a8a4a },
];
const OUTFIT_HEXES = OUTFIT_COLOUR_PRESETS.map((p) => p.hex);
/** Natural tones + the full fun palette that used to be hair-only. */
const SKIN_PRESETS = [
  0xffdbac, 0xf1c27d, 0xd4b896, 0xe8d4c0, 0xc68642, 0xb08d57, 0x8d5524, 0x5c3317, 0x4a3728, 0x3b2216,
  0x3a2a1a, 0x1a120c, 0x6b4423, 0xc4a35a, 0xd4d0c8, 0x8b2020, 0x2a4a8a, 0x4a2a6a, 0xe8a020, 0x2f6b3a,
];
const KIT_LABELS: Record<BodyKit, string> = {
  Mage: "Mage",
  Knight: "Knight",
  Barbarian: "Barbarian",
  Rogue: "Rogue",
};
const FACE_LABELS: Record<FaceKit, string> = {
  Mage: "Mage",
  Knight: "Knight",
  Barbarian: "Barbarian",
  Rogue: "Rogue · Nelly",
};

let makeoverStage: MakeoverStage | null = null;

function cycleIndex<T>(list: readonly T[], current: T, dir: -1 | 1): T {
  const i = Math.max(0, list.indexOf(current));
  return list[(i + dir + list.length) % list.length]!;
}

function outfitColourName(hex: number): string {
  return OUTFIT_COLOUR_PRESETS.find((p) => p.hex === hex)?.name ?? "Custom";
}

function refreshMakeoverLabels(look: AppearanceState) {
  const kit = document.getElementById("mk-kit-value");
  const face = document.getElementById("mk-face-value");
  const outfit = document.getElementById("mk-outfit-value");
  const outfitSwatch = document.getElementById("mk-outfit-swatch");
  if (kit) kit.textContent = KIT_LABELS[look.kit] ?? look.kit;
  if (face) face.textContent = FACE_LABELS[look.face] ?? look.face;
  if (outfit) outfit.textContent = outfitColourName(look.shirt);
  if (outfitSwatch) outfitSwatch.style.background = appearanceHex(look.shirt);
  document.querySelectorAll(".mk-skin-swatch[data-skin]").forEach((el) => {
    el.classList.toggle("active", Number((el as HTMLElement).dataset.skin) === look.skin);
  });
  document.querySelectorAll(".mk-outfit-swatch[data-outfit]").forEach((el) => {
    el.classList.toggle("active", Number((el as HTMLElement).dataset.outfit) === look.shirt);
  });
}

function applyMakeoverPatch(patch: Partial<AppearanceState>) {
  if (!state) return;
  state.setAppearance(patch);
  const look = state.save.appearance ?? DEFAULT_APPEARANCE;
  syncPlayerVisual();
  makeoverStage?.setAppearance(look, state.save.equipment);
  refreshMakeoverLabels(look);
}

function openMakeoverUi() {
  if (!state) return;
  makeoverStage?.dispose();
  makeoverStage = null;
  const look = state.save.appearance ?? DEFAULT_APPEARANCE;
  openModal(
    "Makeover",
    `<div class="makeover-ui">
      <aside class="makeover-controls" aria-label="Look controls">
        <label class="settings-toggle" style="margin:0 0 10px">
          <input type="checkbox" id="mk-show-armour" />
          <span>Preview worn armour</span>
        </label>
        <div class="makeover-arrows">
          <div class="mk-row">
            <span class="mk-row-label">Body</span>
            <button type="button" class="mk-arrow" data-cycle="kit" data-dir="-1" aria-label="Previous body">‹</button>
            <em id="mk-kit-value" class="mk-value">Mage</em>
            <button type="button" class="mk-arrow" data-cycle="kit" data-dir="1" aria-label="Next body">›</button>
          </div>
          <div class="mk-row">
            <span class="mk-row-label">Face</span>
            <button type="button" class="mk-arrow" data-cycle="face" data-dir="-1" aria-label="Previous face">‹</button>
            <em id="mk-face-value" class="mk-value">Mage</em>
            <button type="button" class="mk-arrow" data-cycle="face" data-dir="1" aria-label="Next face">›</button>
          </div>
          <div class="mk-row">
            <span class="mk-row-label">Clothes</span>
            <button type="button" class="mk-arrow" data-cycle="outfit" data-dir="-1" aria-label="Previous outfit colour">‹</button>
            <span class="mk-outfit-chip"><i id="mk-outfit-swatch" class="mk-outfit-dot" style="background:${appearanceHex(look.shirt)}"></i><em id="mk-outfit-value" class="mk-value">${outfitColourName(look.shirt)}</em></span>
            <button type="button" class="mk-arrow" data-cycle="outfit" data-dir="1" aria-label="Next outfit colour">›</button>
          </div>
        </div>
        <span class="makeover-side-label">Clothes colour</span>
        <div class="makeover-skin-grid">
          ${OUTFIT_COLOUR_PRESETS.map(
            (p) =>
              `<button type="button" class="mk-skin-swatch mk-outfit-swatch${look.shirt === p.hex ? " active" : ""}" data-outfit="${p.hex}" style="background:${appearanceHex(p.hex)}" title="${p.name}"></button>`
          ).join("")}
        </div>
        <span class="makeover-side-label">Skin</span>
        <div class="makeover-skin-grid">
          ${SKIN_PRESETS.map(
            (c) =>
              `<button type="button" class="mk-skin-swatch${look.skin === c ? " active" : ""}" data-skin="${c}" style="background:${appearanceHex(c)}" title="${appearanceHex(c)}"></button>`
          ).join("")}
        </div>
      </aside>
      <div class="makeover-stage-wrap">
        <div class="makeover-preview" id="makeover-preview-host"></div>
        <p class="makeover-drag-hint">Drag to rotate</p>
      </div>
      <div class="makeover-footer">
        <p class="muted" id="mk-footer-hint">Heads — Mage / Knight / Barbarian / Rogue (Nelly). Helms use the Knight head; wizard hats keep your face.</p>
        <button type="button" class="primary" id="makeover-done">Done</button>
      </div>
    </div>`,
    "makeover"
  );
  const host = document.getElementById("makeover-preview-host");
  const stageWrap = modalRoot.querySelector(".makeover-stage-wrap") as HTMLElement | null;
  if (host) {
    makeoverStage = new MakeoverStage(host, stageWrap ?? host);
    makeoverStage.setAppearance(look, state!.save.equipment);
    makeoverStage.start();
    requestAnimationFrame(() => makeoverStage?.resize());
  }
  refreshMakeoverLabels(look);
  document.getElementById("mk-show-armour")?.addEventListener("change", (ev) => {
    makeoverStage?.setShowWornGear((ev.target as HTMLInputElement).checked);
  });
  modalRoot.querySelectorAll(".mk-skin-swatch[data-skin]").forEach((el) => {
    el.addEventListener("click", () => applyMakeoverPatch({ skin: Number((el as HTMLElement).dataset.skin) }));
  });
  modalRoot.querySelectorAll(".mk-outfit-swatch[data-outfit]").forEach((el) => {
    el.addEventListener("click", () => {
      const hex = Number((el as HTMLElement).dataset.outfit);
      applyMakeoverPatch({ shirt: hex, shorts: hex });
    });
  });
  modalRoot.querySelectorAll("[data-cycle]").forEach((el) => {
    el.addEventListener("click", () => {
      if (!state) return;
      const cur = state.save.appearance ?? DEFAULT_APPEARANCE;
      const kind = (el as HTMLElement).dataset.cycle!;
      const dir = Number((el as HTMLElement).dataset.dir) as -1 | 1;
      if (kind === "kit") applyMakeoverPatch({ kit: cycleIndex(BODY_KITS, cur.kit, dir) });
      else if (kind === "face") applyMakeoverPatch({ face: cycleIndex(FACE_KITS, cur.face, dir) });
      else if (kind === "outfit") {
        const next = cycleIndex(OUTFIT_HEXES, cur.shirt, dir);
        applyMakeoverPatch({ shirt: next, shorts: next });
      }
    });
  });
  document.getElementById("makeover-done")?.addEventListener("click", () => {
    if (state && state.save.area === "starter_path") {
      state.save.starterMakeoverDone = true;
      state.mark();
      pushLog("Looking sharp — talk to Pathwarden Rowan when you're ready.");
    } else {
      pushLog("Vera: Looking sharp.");
    }
    closeModal();
    renderHud();
  });
}

function openDialogueUi(opts: {
  name: string;
  text: string;
  continueLabel?: string;
  onContinue?: () => void;
  choices?: { label: string; onPick: () => void }[];
}) {
  shopOpen = null;
  bankOpen = false;
  pushLog(`${opts.name}: ${opts.text}`, "dialogue");
  const choiceHtml =
    opts.choices && opts.choices.length > 0
      ? `<div class="dialogue-choices">${opts.choices
          .map(
            (c, i) =>
              `<button type="button" class="primary dialogue-choice" data-choice="${i}">${escapeHtml(c.label)}</button>`
          )
          .join("")}</div>`
      : `<button type="button" class="primary" id="dialogue-continue">${escapeHtml(opts.continueLabel ?? "Continue")}</button>`;
  openModal(
    opts.name,
    `<div class="dialogue-box">
      <p class="dialogue-text">${escapeHtml(opts.text)}</p>
      ${choiceHtml}
    </div>`,
    "dialogue"
  );
  if (opts.choices && opts.choices.length > 0) {
    modalRoot.querySelectorAll("[data-choice]").forEach((el) => {
      el.addEventListener("click", () => {
        const i = Number((el as HTMLElement).dataset.choice);
        const pick = opts.choices![i];
        closeModal();
        pick?.onPick();
        renderHud();
      });
    });
  } else {
    document.getElementById("dialogue-continue")?.addEventListener("click", () => {
      closeModal();
      opts.onContinue?.();
      renderHud();
    });
  }
}

function clearConversationFacing() {
  world?.clearConversationFacing();
}

function closeModal() {
  if (trade?.trade && (trade.trade.phase === "open" || trade.trade.phase === "confirm")) {
    // Closing the window cancels the trade for both sides
    trade.cancel();
    return;
  }
  // Closing Keep/Fight = Keep (same as letting the timer expire)
  if (orbChoiceNodeId && session?.hasPendingOrbChoice()) {
    const id = orbChoiceNodeId;
    session.chooseOrbKeep(id);
    renderHud();
    return;
  }
  if (pendingDuelStakeItems.length) flushPendingDuelStake();
  const wasBank = bankOpen;
  clearConversationFacing();
  makeoverStage?.dispose();
  makeoverStage = null;
  closeFurnitureItemView();
  stopFurniturePreviews();
  modalRoot.innerHTML = "";
  const qty = document.getElementById("qty-root");
  if (qty) qty.innerHTML = "";
  skillInfoOpen = null;
  const reopenGuestGate = guestClaimModalOpen && !!state && guestDemoExpired(state.save);
  guestClaimModalOpen = false;
  shopOpen = null;
  bankOpen = false;
  uiAnchor = null;
  hideCtx();
  // Pack withdrawn holes so the next open isn't full of empty gaps
  if (wasBank && state) state.compactBankSlots();
  focusChatIfIdle();
  if (reopenGuestGate) {
    // Don't let them dismiss the end-of-demo gate
    window.setTimeout(() => openGuestClaimModal(true), 0);
  }
}

function tickWalkAwayMenus() {
  if (!world || !uiAnchor) return;
  const hasModal = modalRoot.childElementCount > 0;
  const qty = document.getElementById("qty-root");
  const hasQty = !!qty && qty.childElementCount > 0;
  if (!hasModal && !hasQty) {
    uiAnchor = null;
    return;
  }
  const pos = world.getPlayerPos();
  if (Math.hypot(uiAnchor.x - pos.x, uiAnchor.z - pos.z) > UI_WALK_AWAY) {
    closeModal();
  }
}

function openSkillInfo(id: SkillId) {
  if (!state) return;
  skillInfoOpen = id;
  const sk = state.save.skills[id];
  const guide =
    id === "crafting"
      ? craftingSkillGuideRows()
      : [...SKILL_GUIDE[id]].sort((a, b) => a.level - b.level);
  const rows = guide
    .map((row) => {
      const open = sk.level >= row.level;
      const ico = row.itemId
        ? `<span class="skill-guide-ico">${itemIconMarkup(row.itemId)}</span>`
        : `<span class="skill-guide-ico empty"></span>`;
      return `<div class="skill-guide-row ${open ? "open" : "locked"}">
        <span class="skill-guide-lv">Lv ${row.level}</span>
        ${ico}
        <span class="skill-guide-text">${escapeHtml(playerizeTickCopy(row.text, state?.save.mapMode))}</span>
        <span class="skill-guide-tag">${open ? "Unlocked" : "Locked"}</span>
      </div>`;
    })
    .join("");
  const body = `<p>${SKILL_DESCRIPTIONS[id]}</p>
    <p><strong>Level ${sk.level}</strong> · ${sk.xp} xp</p>
    <h3 class="skill-guide-head">${id === "crafting" ? "Craftable items" : "Levels"}</h3>
    <div class="skill-guide">${rows}</div>`;
  openModal(SKILL_LABELS[id], body);
}

function setActiveTab(tab: SideTab, opts?: { forceOpen?: boolean }) {
  const dock = document.querySelector(".right-dock");
  hideItemStatTip();
  // Re-clicking the open tab minimises — unless forceOpen (bank/shop need the bag visible).
  if (!opts?.forceOpen && tab === activeTab && !panelMinimized) {
    panelMinimized = true;
    dock?.classList.add("minimized");
    document.querySelectorAll(".tab-btn").forEach((el) => {
      el.classList.toggle("active", (el as HTMLElement).dataset.tab === tab);
    });
    return;
  }
  panelMinimized = false;
  dock?.classList.remove("minimized");
  activeTab = tab;
  document.querySelectorAll(".tab-btn").forEach((el) => {
    el.classList.toggle("active", (el as HTMLElement).dataset.tab === tab);
  });
  dock?.classList.toggle("pets-open", tab === "pets" || tab === "skills");
  dock?.classList.toggle(
    "compact-panel",
    tab === "settings" ||
      tab === "home" ||
      tab === "research" ||
      tab === "quests" ||
      tab === "emotes" ||
      tab === "friends" ||
      tab === "inbox"
  );
  dock?.classList.toggle("home-panel", tab === "home");
  dock?.classList.toggle("research-open", tab === "research");
  lastTabFingerprint = "";
  renderHud();
}

function petsTabFingerprint(): string {
  if (!state) return "";
  const s = state.save;
  const pets = s.pets
    .map(
      (p) =>
        `${p.id}:${p.following ? 1 : 0}:${p.level}:${p.xp}:${p.form ?? ""}:${p.power ?? ""}:${p.meta?.spliceMode ?? ""}:${p.meta?.spliced ? 1 : 0}`
    )
    .join(",");
  return `${selectedPetId ?? ""}|${pets}|${s.pets.length}`;
}

/** Stable signature for the open side tab — skip DOM rebuild when combat ticks only. */
function sideTabFingerprint(): string {
  if (!state) return "";
  const s = state.save;
  const tab = activeTab;
  if (tab === "inv") {
    const slots = state.inventoryList();
    const cells = Array.from({ length: INV_SIZE }, (_, i) => {
      const slot = slots[i];
      if (!slot) return `${i}:`;
      return `${i}:${slot.itemId}:${slot.qty}:${slot.token ? 1 : 0}`;
    }).join("|");
    const eq = Object.entries(s.equipment)
      .map(([k, v]) => `${k}:${v ?? ""}`)
      .join(",");
    return `inv|${cells}|${eq}|${s.ammoQty ?? 0}|${session?.pendingSpark ? 1 : 0}`;
  }
  if (tab === "worn") {
    const eq = Object.entries(s.equipment)
      .map(([k, v]) => `${k}:${v ?? ""}`)
      .join(",");
    return `worn|${eq}|${s.ammoQty ?? 0}`;
  }
  if (tab === "skills") {
    const sk = SKILL_IDS.map(
      (id) => `${id}:${s.skills[id]?.level ?? 1}:${Math.floor(s.skills[id]?.xp ?? 0)}`
    ).join(",");
    const flash = flashSkill && performance.now() < flashUntil ? flashSkill : "";
    return `skills|${sk}|${flash}|${skillInfoOpen ?? ""}`;
  }
  if (tab === "pets") return `pets|${petsTabFingerprint()}`;
  if (tab === "quests") {
    return `quests|${(s.quests ?? [])
      .map((q) => `${q.questId}:${q.status}:${q.step}`)
      .join(",")}`;
  }
  if (tab === "magic") {
    return `magic|${s.selectedSpell ?? ""}|${s.skills.magic?.level ?? 1}|${s.home ? 1 : 0}|${state.invQty("energy_shard")}`;
  }
  if (tab === "friends") {
    const friends = s.friends ?? [];
    return `friends|${friends.map((f) => f.username).join(",")}|${[...onlineFriendNames].sort().join(",")}|${mailUnread}`;
  }
  if (tab === "inbox") {
    return `inbox|${mailUnread}|${mailCache.length}`;
  }
  if (tab === "styles") {
    const wpnId = s.equipment.weapon ?? "";
    const hasSpec = !!(ITEMS[wpnId]?.weaponSpecialId);
    const armed = session?.weaponSpecialIsArmed() ? 1 : 0;
    // Charge % is patched live by syncWeaponSpecialBar — don't include it here
    return `styles|${s.attackStyle}|${s.selectedSpell ?? ""}|${s.autoRetaliate === false ? 0 : 1}|${s.familiarAutoCombat === false ? 0 : 1}|${wpnId}|${hasSpec ? 1 : 0}|${armed}`;
  }
  if (tab === "research") {
    return `research|${s.researchXp ?? 0}|${(s.research ?? []).length}`;
  }
  if (tab === "emotes") return "emotes";
  if (tab === "home") {
    const h = s.home;
    if (!h) return "home|none";
    return `home|${h.lotTier}|${h.access}|${h.theme}|${h.weather}|${h.placed.length}|${h.inventory.length}|${state.silverBalance()}`;
  }
  if (tab === "settings") return "settings";
  return tab;
}

function openResearchBookUi() {
  if (!state) return;
  openModal("Research Book", researchBookBody(), "research");
}

function openCollectionLogUi(tab: CollectionTab = "all", mobId: DropTableId | null = null) {
  if (!state) return;
  const obtained = state.collectionSet();
  const prog = collectionProgress(obtained);
  const claims = new Set(state.save.collectionCapeClaims ?? []);
  const capeRows = COLLECTOR_CAPE_TIERS.map((t) => {
    const unlocked = prog.ratio + 1e-9 >= t.ratio;
    const claimed = claims.has(t.id);
    const pct = Math.round(t.ratio * 100);
    let action = `<span class="muted">Need ${pct}%</span>`;
    if (claimed) action = `<strong style="color:#6ecf6a">Owned</strong>`;
    else if (unlocked)
      action = `<button type="button" class="primary" data-claim-cape="${t.id}">Claim</button>`;
    return `<div class="clog-cape-row">
      ${itemIconMarkup(t.id)}
      <div><strong>${escapeHtml(t.label)}</strong><span class="muted"> · ${pct}% · +10 Atk/Str/Range/Mage</span></div>
      ${action}
    </div>`;
  }).join("");

  const tabBtns = (["all", "mobs", "craft", "boss", "capes"] as CollectionTab[])
    .map(
      (id) =>
        `<button type="button" class="bank-action ${tab === id && !mobId ? "primary" : ""}" data-clog-tab="${id}">${
          id === "all" ? "All" : id === "mobs" ? "Mobs" : id === "craft" ? "Crafted" : id === "boss" ? "Boss / rare" : "Capes"
        }</button>`
    )
    .join("");

  const mobBtns = DROP_TABLE_CATALOG.map(
    (m) =>
      `<button type="button" class="bank-action ${mobId === m.id ? "primary" : ""}" data-clog-mob="${m.id}">${escapeHtml(
        m.label
      )}</button>`
  ).join("");

  const entries = mobId
    ? collectionEntriesForMob(mobId)
    : collectionEntriesForTab(tab);
  const rows = entries
    .map((e) => {
      const def = ITEMS[e.itemId];
      if (!def) return "";
      const have = obtained.has(e.itemId);
      const mobs =
        e.mobs.length > 0
          ? `<span class="muted clog-mobs">${e.mobs
              .map((id) => DROP_TABLE_CATALOG.find((c) => c.id === id)?.label ?? id)
              .join(", ")}</span>`
          : "";
      return `<div class="clog-row ${have ? "have" : "missing"}">
        ${itemIconMarkup(e.itemId)}
        <div class="clog-body">
          <strong>${have ? escapeHtml(def.name) : "???"}</strong>
          <span class="muted">${escapeHtml(e.note)}</span>
          ${mobs}
        </div>
        <span class="clog-mark">${have ? "✓" : "·"}</span>
      </div>`;
    })
    .filter(Boolean)
    .join("");

  const mobTitle = mobId
    ? DROP_TABLE_CATALOG.find((c) => c.id === mobId)?.label ?? mobId
    : null;

  openModal(
    "Collection Log",
    `<div class="clog">
      <p class="muted" style="margin:0 0 8px;font-size:0.8rem">
        <strong>${prog.have}/${prog.total}</strong> · ${Math.floor(prog.ratio * 100)}% complete
        (excludes collector capes themselves)
      </p>
      <div class="clog-bar"><div class="clog-bar-fill" style="width:${Math.min(100, Math.floor(prog.ratio * 100))}%"></div></div>
      <h3 class="research-cat">Collector capes</h3>
      <div class="clog-capes">${capeRows}</div>
      <div class="toolbar" style="flex-wrap:wrap;gap:6px;margin:12px 0 8px">${tabBtns}</div>
      ${
        tab === "mobs" || mobId
          ? `<p class="muted" style="margin:0 0 6px;font-size:0.75rem">Pick a mob family:</p>
             <div class="toolbar" style="flex-wrap:wrap;gap:6px;margin:0 0 10px">${mobBtns}</div>`
          : ""
      }
      <h3 class="research-cat">${mobTitle ? escapeHtml(mobTitle) + " drops" : "Items"} (${entries.length})</h3>
      <div class="clog-list">${rows || `<p class="muted">Nothing in this tab.</p>`}</div>
    </div>`,
    "panel"
  );

  document.querySelectorAll("[data-clog-tab]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = String((el as HTMLElement).dataset.clogTab) as CollectionTab;
      openCollectionLogUi(id, null);
    });
  });
  document.querySelectorAll("[data-clog-mob]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = String((el as HTMLElement).dataset.clogMob) as DropTableId;
      openCollectionLogUi("mobs", id);
    });
  });
  document.querySelectorAll("[data-claim-cape]").forEach((el) => {
    el.addEventListener("click", () => {
      const id = String((el as HTMLElement).dataset.claimCape);
      if (!state) return;
      if (state.claimCollectorCape(id)) {
        pushLog(`Collection Log: claimed ${ITEMS[id]?.name ?? id}`);
        renderHud();
        openCollectionLogUi(tab, mobId);
      }
    });
  });
}

function researchBookBody(): string {
  if (!state) return "";
  const xp = state.save.researchXp ?? 0;
  const level = state.researchLevel();
  const curFloor = researchXpForLevel(level);
  const nextFloor = level >= 20 ? curFloor : researchXpForLevel(level + 1);
  const into = xp - curFloor;
  const span = Math.max(1, nextFloor - curFloor);
  const pct = level >= 20 ? 100 : Math.min(100, Math.floor((into / span) * 100));
  const entries = [...state.save.research].sort((a, b) => a.name.localeCompare(b.name));
  const earnedXp = entries.reduce((n, e) => n + (e.xpGained ?? 0), 0);
  const earnedGold = entries.reduce((n, e) => n + (e.goldGained ?? 0), 0);
  const miles = RESEARCH_LEVEL_REWARDS.map((m) => {
    const done = level >= m.level;
    return `<div class="research-mile-row ${done ? "done" : ""}">
      <span>Lv ${m.level} · ${escapeHtml(m.label)}</span>
      <strong>${done ? "Claimed" : `+${m.gold}c`}</strong>
    </div>`;
  }).join("");
  const head = `<div class="research-book">
    <div class="research-level">
      <div class="research-level-row"><strong>Book Lv ${level}</strong><span class="muted">${xp} xp · ${entries.length} subjects</span></div>
      <div class="research-bar"><div class="research-bar-fill" style="width:${pct}%"></div></div>
    </div>
    <div class="research-summary muted">Rewards so far: <strong>+${earnedXp} xp</strong> · <strong>+${earnedGold}c</strong> from subjects. Level milestones pay extra coins.</div>
    <h3 class="research-cat">Level rewards</h3>
    <div class="research-miles">${miles}</div>
    <p class="muted" style="margin:10px 0 8px;font-size:0.78rem">Right-click world objects, familiars, or bag items → <strong>Research</strong>. Each new subject grants research xp + coins once.</p>
    <h3 class="research-cat">Discovered (${entries.length})</h3>`;
  if (!entries.length) {
    return `${head}<p class="muted">Empty — research a tree, the pond, or a Gooblob to start earning.</p></div>`;
  }
  const cats = Array.from(new Set(entries.map((e) => e.category)));
  const body = cats
    .map((cat) => {
      const rows = entries
        .filter((e) => e.category === cat)
        .map((e) => {
          const reward =
            e.xpGained || e.goldGained
              ? `<span class="research-reward">+${e.xpGained ?? 0} xp${e.goldGained ? ` · +${e.goldGained}c` : ""}</span>`
              : "";
          return `<div class="research-row"><div class="research-row-head"><strong>${escapeHtml(e.name)}</strong>${reward}</div><div class="muted">${escapeHtml(e.note)}</div></div>`;
        })
        .join("");
      return `<h3 class="research-cat">${escapeHtml(cat)}</h3>${rows}`;
    })
    .join("");
  return `${head}${body}</div>`;
}

function renderInvSlotMenu(index: number, clientX: number, clientY: number) {
  if (!state || !session) return;
  const slot = state.inventoryList()[index];
  if (!slot) return;
  const def = ITEMS[slot.itemId];
  const wear = def?.wearSlot ?? itemWearSlot(slot.itemId);
  const isToken = !!slot.token;
  const isFamFood = Object.values(FAMILIAR_FOOD).includes(slot.itemId);
  let useLabel = `Use ${itemName(slot.itemId)}`;
  if (slot.itemId === "amethyst_egg" || slot.itemId === "obsidian_egg")
    useLabel = isToken ? "Hatch egg (token)" : "Hatch Dwarf Dragon";
  else if (def?.category === "food" && def.heal) useLabel = `Eat ${itemName(slot.itemId)}`;
  else if (isToken) useLabel = "Token (sell / deposit only)";
  else if (slot.itemId === "knife") useLabel = "Cut shafts…";
  else if (isSilverCoinItem(slot.itemId))
    useLabel = `Convert / Place ${itemName(slot.itemId)}`;
  else if (isBookMapRareItem(slot.itemId))
    useLabel = `Place / Trade ${itemName(slot.itemId)}`;
  else if ((LOG_IDS as readonly string[]).includes(slot.itemId))
    useLabel = `Burn ${itemName(slot.itemId)} → ash`;
  else if (wear) {
    useLabel =
      state.save.equipment[wear] === slot.itemId
        ? `Remove ${itemName(slot.itemId)}`
        : `Wear ${itemName(slot.itemId)}`;
  }
  const tokenUsable =
    slot.itemId === "amethyst_egg" ||
    slot.itemId === "obsidian_egg" ||
    isFamFood ||
    slot.itemId.endsWith("_shard") ||
    slot.itemId === "orb_shard";
  const alreadyWorn = !!(wear && state.save.equipment[wear] === slot.itemId);
  const items: { label: string; action: () => void; disabled?: boolean }[] = [
    {
      label: useLabel,
      disabled: isToken && !tokenUsable,
      action: () => {
        if (alreadyWorn && wear) session!.unequipSlot(wear);
        else session!.useItem(slot.itemId, isToken);
        renderHud();
      },
    },
    {
      label: "Examine",
      action: () => {
        if (isToken) {
          state!.log(
            `Bank token of ${itemName(slot.itemId)}. Stacks in your bag. Sell at a shop, or deposit and withdraw as an item to use.`
          );
        } else session!.examineItem(slot.itemId);
      },
    },
    { label: "Research", action: () => session!.researchItem(slot.itemId) },
    { label: "Drop", action: () => session!.dropItemSlot(index) },
  ];
  if (shopOpen) {
    const which = shopOpen;
    const price = shopSellPrice(slot.itemId);
    const isTok = !!slot.token;
    const total = state
      .inventoryList()
      .reduce((n, s) => (s && s.itemId === slot.itemId && !!s.token === isTok ? n + s.qty : n), 0);
    const ask = async (qty: number) => {
      if (!state || !shopOpen) return;
      const itemId = slot.itemId;
      const ok =
        qty <= 1
          ? sellInventorySlot(state, index, 1)
          : sellItemAcrossSlots(state, itemId, isTok, qty);
      if (!ok) return;
      sfx.coin();
      const sold = qty <= 1 ? 1 : Math.min(qty, total);
      // Await Pip restock so the general shelf refreshes with the new stock immediately
      if (which === "general" && !isTok) {
        try {
          await consignToPip(itemId, sold, pipConsignListPrice(itemId));
        } catch {
          state?.log("Sold — Pip couldn't restock the shelf (offline?).");
        }
      }
      syncPlayerVisual();
      openShopUi(which);
      renderHud();
    };
    items.splice(1, 0, {
      label: `Sell 1 (${price}c)`,
      action: () => ask(1),
    }, {
      label: "Sell 5",
      action: () => ask(5),
      disabled: total < 1,
    }, {
      label: "Sell X",
      action: () => askQty("Sell how many?", total, ask),
      disabled: total < 1,
    }, {
      label: `Sell All (${total})`,
      action: () => {
        void (async () => {
          if (!state || !shopOpen) return;
          const itemId = slot.itemId;
          if (!sellAllOfItem(state, itemId, isTok)) return;
          if (which === "general" && !isTok) {
            try {
              await consignToPip(itemId, total, pipConsignListPrice(itemId));
            } catch {
              state?.log("Sold — Pip couldn't restock the shelf (offline?).");
            }
          }
          syncPlayerVisual();
          openShopUi(which);
          renderHud();
        })();
      },
      disabled: total < 1,
    });
  }
  if (bankOpen) {
    const have = state.invQtyAny(slot.itemId);
    const ask = (qty: number) => {
      if (!state || !bankOpen) return;
      if (state.depositFromSlot(index, qty, bankUiTab)) {
        openBankUi();
        renderHud();
      }
    };
    items.splice(1, 0, {
      label: "Store 1",
      action: () => ask(1),
    }, {
      label: "Store 5",
      action: () => ask(5),
    }, {
      label: "Store X",
      action: () => askQty("Store how many?", have, ask),
    }, {
      label: "Store all",
      action: () => ask(have),
    });
  }
  showCtx(clientX, clientY, items);
}

/** In-game quantity picker — never uses the browser prompt. */
function askQty(title: string, initial: number, onOk: (n: number) => void) {
  const host = document.getElementById("qty-root");
  if (!host) return;
  const start = Math.max(1, Math.floor(initial) || 1);
  host.innerHTML = `<div class="qty-backdrop"><div class="qty-card">
    <h3>${escapeHtml(title)}</h3>
    <input id="qty-input" type="number" min="1" max="999" value="${start}" />
    <div class="qty-actions">
      <button type="button" class="primary" id="qty-ok">OK</button>
      <button type="button" id="qty-cancel">Cancel</button>
    </div>
  </div></div>`;
  if (!uiAnchor) {
    const pos = world?.getPlayerPos();
    uiAnchor = pos ? { x: pos.x, z: pos.z } : null;
  }
  const input = document.getElementById("qty-input") as HTMLInputElement;
  const finish = (ok: boolean) => {
    const n = Number(input.value);
    host.innerHTML = "";
    if (!modalRoot.childElementCount) uiAnchor = null;
    if (ok && Number.isFinite(n) && n >= 1) onOk(Math.floor(n));
    focusChatIfIdle();
  };
  document.getElementById("qty-ok")!.addEventListener("click", () => finish(true));
  document.getElementById("qty-cancel")!.addEventListener("click", () => finish(false));
  host.querySelector(".qty-backdrop")!.addEventListener("click", (e) => {
    if (e.target === e.currentTarget) finish(false);
  });
  input.focus();
  input.select();
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") finish(true);
    if (e.key === "Escape") finish(false);
  });
}

function renderSkills() {
  if (!state) return;
  const s = state.save;
  const totalLevel = SKILL_IDS.reduce((sum, id) => sum + (s.skills[id]?.level ?? 1), 0);
  const combatLevel = combatLevelFromSkills(s.skills);
  const dockTotal = document.getElementById("dock-total-level");
  const dockCombat = document.getElementById("dock-combat-level");
  if (dockTotal) dockTotal.textContent = String(totalLevel);
  if (dockCombat) dockCombat.textContent = String(combatLevel);
  // Full skills list only when the Skills tab is open (2-col grid, no left-rail scroll).
  if (activeTab !== "skills") return;
}

function renderTabContent() {
  if (!state) return;
  const s = state.save;
  const settingsScroll = activeTab === "settings" ? tabPanel.scrollTop : 0;
  const restoreSettingsScroll = () => {
    if (activeTab !== "settings") return;
    requestAnimationFrame(() => {
      tabPanel.scrollTop = settingsScroll;
    });
  };

  // Combat / potion ticks call renderHud often — don't nuke hovered inv slots
  const tabFp = sideTabFingerprint();
  if (tabFp === lastTabFingerprint) return;
  lastTabFingerprint = tabFp;

  if (activeTab === "inv") {
    const slots = state.inventoryList();
    const cells = Array.from({ length: INV_SIZE }, (_, i) => {
      const slot = slots[i];
      if (!slot) return `<button type="button" class="inv-slot empty" data-slot="${i}"></button>`;
      const def = ITEMS[slot.itemId];
      const short = itemName(slot.itemId);
      const worn =
        !slot.token && def?.wearSlot && s.equipment[def.wearSlot] === slot.itemId ? " worn" : "";
      const sparkTarget =
        session?.pendingSpark && (LOG_IDS as readonly string[]).includes(slot.itemId)
          ? " spark-target"
          : "";
      const tokenCls = slot.token ? " is-token" : "";
      const title = slot.token ? `${short} (token)` : short;
      const wear = !slot.token && def?.wearSlot ? "1" : "";
      return `<button type="button" class="inv-slot${worn}${sparkTarget}${tokenCls}" draggable="true" data-slot="${i}" data-item="${escapeHtml(slot.itemId)}" data-wearable="${wear}" title="${escapeHtml(title)}">
        ${itemIconMarkup(slot.itemId, !!slot.token)}
        <span class="inv-qty">${slot.qty > 1 ? slot.qty : ""}</span>
      </button>`;
    }).join("");
    const sparkHint = session?.pendingSpark
      ? `<p class="muted spark-hint">Spark armed — click a highlighted log.</p>`
      : "";
    tabPanel.innerHTML = `<h2>Inventory <span class="muted" style="font-weight:400">${slots.filter(Boolean).length}/${INV_SIZE}</span></h2>
      ${sparkHint}
      <div class="inv-grid">${cells}</div>
      <nav class="inv-subtabs" aria-label="Bag panels">
        <button type="button" class="inv-subtab active" data-goto="inv" title="Inventory"><img class="tab-icon" src="/icons/tab-inv.png" alt="" /></button>
        <button type="button" class="inv-subtab" data-goto="worn" title="Worn"><img class="tab-icon" src="/icons/tab-worn.png" alt="" /></button>
      </nav>`;
    tabPanel.querySelectorAll("[data-goto]").forEach((el) => {
      el.addEventListener("click", () => setActiveTab((el as HTMLElement).dataset.goto as SideTab));
    });
    let skipClick = false;
    tabPanel.querySelectorAll("[data-slot]").forEach((el) => {
      const index = Number((el as HTMLElement).dataset.slot);
      const host = el as HTMLElement;
      host.addEventListener("pointerenter", () => {
        const itemId = host.dataset.item;
        if (!itemId || !state || host.dataset.wearable !== "1") return;
        host.removeAttribute("title");
        showItemStatTip(host, itemHoverStatsHtml(itemId, state.save.equipment, "compare"));
      });
      host.addEventListener("pointerleave", () => hideItemStatTip());
      el.addEventListener("dragstart", (ev) => {
        const e = ev as DragEvent;
        if (!state!.inventoryList()[index]) {
          e.preventDefault();
          return;
        }
        hideItemStatTip();
        skipClick = true;
        e.dataTransfer?.setData("text/plain", String(index));
        if (e.dataTransfer) e.dataTransfer.effectAllowed = "move";
      });
      el.addEventListener("dragover", (ev) => {
        ev.preventDefault();
        const e = ev as DragEvent;
        if (e.dataTransfer) e.dataTransfer.dropEffect = "move";
      });
      el.addEventListener("drop", (ev) => {
        ev.preventDefault();
        const from = Number((ev as DragEvent).dataTransfer?.getData("text/plain"));
        if (!Number.isNaN(from)) state!.moveInventorySlot(from, index);
        renderHud();
      });
      el.addEventListener("dragend", () => {
        setTimeout(() => {
          skipClick = false;
        }, 0);
      });
      bindTapOrLongPress(el as HTMLElement, {
        onTap: () => {
          if (skipClick) return;
          const slot = state!.inventoryList()[index];
          if (!slot || !session) return;
          if (trade?.trade?.phase === "open" && !trade.trade.myAccepted) {
            trade.offerFromInventorySlot(index);
            return;
          }
          if (shopOpen) {
            const name = itemName(slot.itemId);
            const price = shopSellPrice(slot.itemId);
            pushLog(`${name} sells for ${price}c.`);
            return;
          }
          if (bankOpen) {
            if (state!.depositFromSlot(index, slot.qty, bankUiTab)) {
              openBankUi();
              renderHud();
            }
            return;
          }
          const sparkArmed = session.pendingSpark;
          session.useItem(slot.itemId, !!slot.token);
          if (sparkArmed && !session.pendingSpark) {
            setActiveTab("magic");
            return;
          }
          renderHud();
        },
        onLongPress: (x, y) => renderInvSlotMenu(index, x, y),
      });
    });
    return;
  }

  if (activeTab === "worn") {
    const eq = s.equipment;
    const cell = (slot: WearSlot | null, label: string) => {
      if (!slot) {
        return `<div class="worn-slot worn-ph" title="${escapeHtml(label)}" aria-hidden="true"><span class="worn-label">${escapeHtml(label)}</span></div>`;
      }
      const id = eq[slot];
      const def = id ? ITEMS[id] : null;
      const ammoN = slot === "ammo" && id ? Math.max(1, s.ammoQty ?? 1) : 0;
      const tip = def
        ? `${def.name}${ammoN > 1 ? ` ×${ammoN}` : ""}`
        : WEAR_SLOT_LABELS[slot];
      return `<button type="button" class="worn-slot ${id ? "" : "empty"}" data-wear="${slot}" title="${escapeHtml(tip)}">
        <span class="worn-label">${WEAR_SLOT_LABELS[slot]}</span>
        ${def ? itemIconMarkup(def.id) : `<span class="worn-empty-mark">·</span>`}
        ${ammoN > 1 ? `<span class="inv-qty">${ammoN}</span>` : ""}
      </button>`;
    };
    const wpn = equippedWeapon(eq.weapon);
    const defB = wornDefenceBonus(eq);
    const atkB = wornAttackBonus(eq) + (wpn.attackBonus ?? 0);
    const strB = wornStrengthBonus(eq) + (wpn.strengthBonus ?? 0);
    const rngB = wornRangedBonus(eq) + (wpn.rangedBonus ?? 0) + (wpn.allowsRanged ? wpn.attackBonus ?? 0 : 0);
    const magB = wornBookMagicBonus(eq) + (wpn.magicBonus ?? 0);
    const plateSet = activePlateSetBonus(eq);
    const setLine = plateSet
      ? `<div class="worn-set-bonus"><span class="muted">Set</span> ${escapeHtml(plateSet.metal)} +${plateSet.bonus} Def</div>`
      : "";
    tabPanel.innerHTML = `<h2>Worn</h2>
      <div class="worn-doll" aria-label="Equipment">
        <div class="worn-doll-row worn-r-head">${cell("hat", "Helmet")}</div>
        <div class="worn-doll-row worn-r-neck">${cell("cape", "Cape")}${cell("amulet", "Orbulet")}${cell("ammo", "Ammo")}</div>
        <div class="worn-doll-row worn-r-body">${cell("weapon", "Weapon")}${cell("top", "Body")}${cell("shield", "Shield / Book")}</div>
        <div class="worn-doll-row worn-r-legs">${cell("bottoms", "Legs")}</div>
      </div>
      <div class="worn-bonuses" aria-label="Armour bonuses">
        <div><span class="muted">Def</span> +${defB}</div>
        <div><span class="muted">Acc</span> +${atkB}</div>
        <div><span class="muted">Str</span> +${strB}</div>
        <div><span class="muted">Range</span> +${rngB}</div>
        <div><span class="muted">Magic</span> +${magB}</div>
        ${setLine}
      </div>
      <p class="muted worn-hint">Mix hat, cape, top, legs, shield or spellbook — books boost magic; metal shields dampen spells. Orbulets are coloured neck orbs. Click a slot to remove.</p>
      <nav class="inv-subtabs" aria-label="Bag panels">
        <button type="button" class="inv-subtab" data-goto="inv" title="Inventory"><img class="tab-icon" src="/icons/tab-inv.png" alt="" /></button>
        <button type="button" class="inv-subtab active" data-goto="worn" title="Worn"><img class="tab-icon" src="/icons/tab-worn.png" alt="" /></button>
      </nav>`;
    tabPanel.querySelectorAll("[data-goto]").forEach((el) => {
      el.addEventListener("click", () => setActiveTab((el as HTMLElement).dataset.goto as SideTab));
    });
    tabPanel.querySelectorAll("[data-wear]").forEach((el) => {
      const host = el as HTMLElement;
      host.addEventListener("pointerenter", () => {
        const slot = host.dataset.wear as WearSlot;
        const id = state?.save.equipment[slot];
        if (!id || !state) return;
        host.removeAttribute("title");
        showItemStatTip(host, itemHoverStatsHtml(id, state.save.equipment, "worn"));
      });
      host.addEventListener("pointerleave", () => hideItemStatTip());
      host.addEventListener("click", () => {
        const slot = host.dataset.wear as WearSlot;
        if (state!.save.equipment[slot]) {
          hideItemStatTip();
          session?.unequipSlot(slot);
          renderHud();
        }
      });
    });
    return;
  }

  if (activeTab === "skills") {
    const totalLevel = SKILL_IDS.reduce((sum, id) => sum + (s.skills[id]?.level ?? 1), 0);
    const combatLevel = combatLevelFromSkills(s.skills);
    const cells = SKILL_IDS.map((id) => {
      const sk = s.skills[id] ?? { level: 1, xp: 0 };
      const flash = flashSkill === id && performance.now() < flashUntil ? " flash" : "";
      const name = SKILL_LABELS[id];
      const ico = id === "mobbing" ? "/icons/tab-combat.png" : `/icons/skill_${id}.png`;
      return `<button type="button" class="skill-cell${flash}${skillInfoOpen === id ? " selected" : ""}" data-skill="${id}">
        <img class="skill-ico" src="${ico}" alt="" />
        <span class="skill-cell-name">${name}</span>
        <strong>${sk.level}</strong>
      </button>`;
    }).join("");
    const task = s.mobbingTask;
    const pobs = Math.max(0, Math.floor(Number(s.mobbingPoints) || 0));
    const mobbingBlock = task
      ? `<div class="mobbing-panel">
          <h3 class="research-cat">Mobbing task</h3>
          <p style="margin:0 0 6px"><strong>${escapeHtml(task.label)}</strong> — ${task.have}/${task.need}</p>
          <p class="muted" style="margin:0 0 8px;font-size:0.72rem">${pobs} Pobs · finish for Mobbing XP + more Pobs. Talk to Bones the Mobber (skeleton mage in town) for a new task.</p>
          <button type="button" class="bank-action" id="mobbing-skip">Skip task</button>
        </div>`
      : `<div class="mobbing-panel">
          <h3 class="research-cat">Mobbing</h3>
          <p class="muted" style="margin:0 0 8px;font-size:0.72rem">${pobs} Pobs · talk to <strong>Bones the Mobber</strong> (skeleton mage near spawn) to get a cull task.</p>
        </div>`;
    tabPanel.innerHTML = `<h2>Skills <span class="muted" style="font-weight:400">Total ${totalLevel} · Combat ${combatLevel}</span></h2>
      <div class="skills-grid">${cells}</div>
      ${mobbingBlock}
      <p class="muted fam-hint">Combat uses Attack, Strength, Defence, Hitpoints, Archery & Magic (cap 75). Click a skill for the guide.</p>`;
    tabPanel.querySelectorAll("[data-skill]").forEach((el) => {
      const host = el as HTMLElement;
      host.addEventListener("pointerenter", () => {
        const id = host.dataset.skill as SkillId;
        if (!id) return;
        showSkillXpTip(host, id);
      });
      host.addEventListener("pointerleave", () => {
        if (skillHoverId === host.dataset.skill) skillHoverId = null;
        hideItemStatTip();
      });
      host.addEventListener("click", () => {
        const id = host.dataset.skill as SkillId;
        skillHoverId = null;
        hideItemStatTip();
        if (flashSkill === id) {
          flashSkill = null;
          skillFlash.hidden = true;
        }
        openSkillInfo(id);
        renderHud();
      });
    });
    if (skillHoverId) {
      const still = tabPanel.querySelector(`[data-skill="${skillHoverId}"]`) as HTMLElement | null;
      if (still) showSkillXpTip(still, skillHoverId);
      else {
        skillHoverId = null;
        hideItemStatTip();
      }
    }
    document.getElementById("mobbing-skip")?.addEventListener("click", () => {
      if (!state) return;
      state.save.mobbingTask = null;
      state.mark();
      pushLog("Mobbing task skipped.");
      lastTabFingerprint = "";
      renderTabContent();
    });
    return;
  }

  if (activeTab === "quests") {
    const done = s.quests.filter((q) => q.status === "completed");
    const qpTotal = done.reduce((n, q) => {
      const def = QUESTS[q.questId];
      return n + (def ? questPointsOf(def) : 0);
    }, 0);
    tabPanel.innerHTML =
      `<h2>Quests</h2>
       <p class="muted" style="margin:0 0 8px;font-size:0.75rem">Completed <strong>${done.length}</strong> · <strong>${qpTotal}</strong> quest points (harder quests pay more QP).</p>
       <button type="button" class="bank-action" id="quest-complete-board" style="margin:0 0 10px">Quest complete board</button>` +
      s.quests
        .map((q) => {
          const def = QUESTS[q.questId];
          if (!def) return "";
          let step =
            q.status === "completed"
              ? `Completed · ${questPointsOf(def)} QP`
              : q.status === "active"
                ? def.steps[Math.min(q.step, def.steps.length - 1)]
                : def.selfStart
                  ? "Ready — click Start"
                  : "Speak to a townsfolk to start";
          if (q.status === "active" && QUEST_KILL_TARGETS[q.questId]) {
            const need = QUEST_KILL_TARGETS[q.questId]!;
            const have = Number(q.flags.kills ?? 0);
            const label =
              q.questId === "q_visit_pvp"
                ? "Defeat players"
                : q.questId === "q_ember_slayer"
                  ? "Defeat Emberwing"
                  : q.questId === "q_gooblob_cull"
                    ? "Defeat gooblobs"
                    : q.questId === "q_chicken_cull"
                      ? "Defeat chickens"
                      : q.questId === "q_skeleton_cull"
                        ? "Defeat skeletons"
                        : q.questId === "q_dragon_cull"
                          ? "Defeat dragons"
                          : q.questId === "q_shade_cull"
                            ? "Defeat Mist Shade"
                            : q.questId === "q_drake_cull"
                              ? "Defeat Amethyst Drake"
                              : q.questId === "q_cinder_cull"
                                ? "Defeat Cinder Dragon"
                                : q.questId === "q_obsidian_cull"
                                  ? "Defeat Obsidian Dragon"
                                  : "Progress";
            step = `${label} (${have}/${need})`;
          } else if (
            q.status === "active" &&
            q.questId.startsWith("q_visit_") &&
            q.questId !== "q_visit_pvp"
          ) {
            step = q.flags.entered
              ? def.steps[Math.min(1, def.steps.length - 1)] ?? step
              : def.steps[0] ?? step;
          }
          if (q.status === "active" && q.questId === "q_tri_boss") {
            const bits = [
              q.flags.gooblob ? "Gooblob✓" : "Gooblob",
              q.flags.ember ? "Ember✓" : "Ember",
              q.flags.cinder ? "Cinder✓" : "Cinder",
            ];
            step = bits.join(" · ");
          }
          if (q.status === "active" && q.questId === "q_timber_trail") {
            const bits = [
              q.flags.tree ? "Tree✓" : "Tree",
              q.flags.oak ? "Oak✓" : "Oak",
              q.flags.willow ? "Willow✓" : "Willow",
              q.flags.maple ? "Maple✓" : "Maple",
            ];
            step = bits.join(" · ");
          }
          const startBtn =
            q.status === "available" && def.selfStart
              ? `<button type="button" class="bank-action" data-start-quest="${q.questId}">Start</button>`
              : "";
          const rewardHint =
            typeof def.rewardGold === "number" && def.rewardGold > 0 && def.rewardSilverRandom === false
              ? ` · ${def.rewardGold}c`
              : typeof def.rewardSilver === "number"
                ? ` · ◉${def.rewardSilver}`
                : def.rewardSilverRandom === false
                  ? ""
                  : " · ◉5–20";
          const qpHint = ` · ${questPointsOf(def)} QP`;
          return `<div class="quest-item"><strong>${escapeHtml(def.name)}</strong>${rewardHint}${qpHint}<div class="status">${q.status} — ${escapeHtml(
            step
          )}</div>${startBtn}<p class="muted" style="margin:4px 0 0;font-size:0.72rem">${escapeHtml(
            def.summary
          )}</p></div>`;
        })
        .join("");
    tabPanel.querySelectorAll("[data-start-quest]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = String((btn as HTMLElement).dataset.startQuest);
        state?.startQuest(id);
        renderHud();
      });
    });
    document.getElementById("quest-complete-board")?.addEventListener("click", () => {
      openQuestCompleteBoard();
    });
    return;
  }

  if (activeTab === "pets") {
    if (!s.pets.length) {
      tabPanel.innerHTML = `<h2>Familiars</h2><p class="muted fam-hint">Orb follows you. Claim the Cobble Crow north of the pond.</p>`;
      return;
    }
    if (selectedPetId && !s.pets.some((p) => p.id === selectedPetId)) selectedPetId = null;
    const pet = selectedPetId ? s.pets.find((p) => p.id === selectedPetId) : null;
    const cells = s.pets
      .map((p) => {
        const form = p.form ?? (p.speciesId === "sporb" ? "sporb" : familiarForm(p.speciesId));
        const sel = p.id === selectedPetId ? " selected" : "";
        const follow = p.following ? " following" : "";
        const egg = familiarEggBadgeSrc(p.speciesId);
        return `<button type="button" class="inv-slot fam-slot${sel}${follow}" data-pet="${p.id}" data-species="${p.speciesId}" title="${escapeHtml(displayPetName(p))}">
          ${familiarPortraitHtml(p)}
          <span class="inv-qty">${egg ? `<img class="fam-egg-badge" src="${egg}" alt="" />` : ""}Lv${p.level}</span>
        </button>`;
      })
      .join("");
    let detail = `<div class="fam-detail fam-detail-empty"><p class="muted fam-hint">Click an orb for stats. Convert → 250 coins + 50 shards (1/1000 crystal).</p></div>`;
    if (pet) {
      const sp = PET_SPECIES[pet.speciesId];
      const form = pet.form ?? (pet.speciesId === "sporb" ? "sporb" : familiarForm(pet.speciesId));
      const power = pet.power ?? pet.level;
      const element = sp?.element;
      const typeLabel = element ? ELEMENT_LABEL[element] : "—";
      const foodId = FAMILIAR_FOOD[pet.speciesId] ?? "energy_shard";
      const foodName = itemName(foodId);
      const foodNeed = familiarFoodCost(pet.level);
      const shardNeed = familiarShardCost(pet.level);
      const formLabel =
        form === "spiky"
          ? "Spiky"
          : form === "evolved"
            ? "Evolved"
            : form === "sporb"
              ? "Sporb"
              : form === "spliced" || pet.meta?.spliced
                ? "Spliced"
                : form === "sprite"
                  ? "Sprite"
                  : "Orb";
      const feedBtn =
        form !== "sporb" && pet.level < FAMILIAR_MAX_LEVEL
          ? `<button type="button" class="fam-btn primary" data-feed="${pet.id}" title="Preferred food and/or Energy Shards — Energy covers food and shard costs">Feed ${escapeHtml(
              foodId === "energy_shard" ? "Energy Shards" : foodName
            )} ×${foodNeed}${foodId === "energy_shard" ? "" : " (or Energy)"}</button>`
          : "";
      const followBtn = pet.following
        ? `<button type="button" class="fam-btn" data-bag-toggle="${pet.id}">Bag</button>`
        : `<button type="button" class="fam-btn primary" data-bag-toggle="${pet.id}">Follow</button>`;
      const autoOn = s.familiarAutoCombat !== false;
      const autoBtn =
        pet.level >= FAMILIAR_AUTO_LOOT_LEVEL
          ? `<button type="button" class="fam-btn${autoOn ? " primary" : ""}" data-fam-auto="1" title="${
              autoOn
                ? "Auto on: pickup loot + orbit attacks in fights. Click to pickup-only."
                : "Auto off: pickup loot only — no orbit attacks. Click for pickup + attack."
            }">Auto · ${autoOn ? "On" : "Off"}</button>`
          : "";
      const convertBtn =
        s.pets.length > 1
          ? `<button type="button" class="fam-btn danger" data-convert="${pet.id}" title="250 coins + 50 shards · 1/1000 evolve crystal">Convert · 250c + 50 shards</button>`
          : "";
      const mode = pet.meta?.spliceMode;
      const modeLine = mode
        ? `<div><span class="muted">Combat</span> ${
            mode === "duo"
              ? `Duo (${(pet.meta?.elements ?? []).join("/") || "dual"})`
              : mode === "damage"
                ? `Heavy ×${(pet.meta?.specialDamage ?? 1.3).toFixed(2)}`
                : mode === "recharge"
                  ? "Fast recharge"
                  : "Solo"
          }</div>`
        : "";
      const nColors = pet.meta?.orbColors?.length ?? 1;
      const styleLine = pet.meta?.spliced
        ? `<div><span class="muted">Style</span> ${escapeHtml(
            pet.meta.styleLabel ?? (nColors > 1 ? `${nColors}-colour` : "Spiked")
          )}${
            pet.meta.styleRarity ? ` · ${pet.meta.styleRarity}` : ""
          }${nColors > 1 ? ` · ${nColors} colours` : ""}</div>`
        : "";
      const typeShow =
        pet.meta?.elements && pet.meta.elements.length > 1
          ? pet.meta.elements.map((e) => ELEMENT_LABEL[e as ElementId] ?? e).join(" / ")
          : typeLabel;
      const eggSrc = familiarEggBadgeSrc(pet.speciesId);
      const shownName = displayPetName(pet);
      const comboDesc = familiarCombinedDescription(pet);
      const comboLine = comboDesc
        ? `<p class="fam-combo-desc" title="${escapeHtml(comboDesc)}">${escapeHtml(comboDesc)}</p>`
        : "";
      detail = `<div class="fam-detail">
        <div class="fam-detail-art-wrap">
          ${familiarPortraitHtml(pet, { detail: true })}
          ${eggSrc ? `<img class="fam-detail-egg" src="${eggSrc}" alt="Purple egg" title="Amethyst egg hatch" />` : ""}
        </div>
        <div class="fam-detail-body">
          <strong class="fam-detail-name" title="${escapeHtml(pet.name)}">${escapeHtml(shownName)}</strong>
          ${comboLine}
          <span class="type-pip ${element ?? "neutral"}">${typeShow}</span>
          <div class="fam-detail-stats">
            <div><span class="muted">Form</span> ${pet.meta?.spliced ? "Spliced Spiky" : formLabel}</div>
            <div><span class="muted">Level</span> ${pet.level}</div>
            <div title="Familiar special max-hit. Level is the base; splice adds a modest bonus (not a full parent sum)."><span class="muted">Power</span> ${power}</div>
            <div><span class="muted">Shards</span> ${pet.xp}${
              form !== "sporb" && pet.level < FAMILIAR_MAX_LEVEL && !pet.meta?.spliced ? ` / ${shardNeed}` : ""
            }</div>
            ${styleLine}
            ${modeLine}
          </div>
          <div class="fam-detail-actions">${followBtn}${autoBtn}${feedBtn}${convertBtn}
            <button type="button" class="fam-btn" data-rename-pet="${pet.id}" title="Rename for ◉10 silver">Rename · ◉10</button>
            ${
              pet.meta?.originalName && pet.meta.originalName !== pet.name
                ? `<button type="button" class="fam-btn" data-revert-pet-name="${pet.id}" title="Restore spliced / original name">Revert name</button>`
                : ""
            }
          </div>
          <p class="muted fam-hint fam-detail-foot">Power ≈ special strike strength (level + small splice bonus). Splice at the workshop machine.${
            pet.level >= FAMILIAR_AUTO_LOOT_LEVEL
              ? autoOn
                ? " Auto On: scoops loot and may poke foes in fights."
                : " Auto Off: scoops loot only — click the orb to special."
              : ` Auto pickup/combat unlocks at familiar level ${FAMILIAR_AUTO_LOOT_LEVEL}.`
          }</p>
        </div>
      </div>`;
    }
    tabPanel.innerHTML = `<h2>Familiars <span class="muted" style="font-weight:400">${s.pets.length}</span></h2>
      <div class="toolbar" style="margin:0 0 8px">
        <button type="button" class="primary" id="fam-collection-btn">Collection log</button>
      </div>
      <div class="inv-grid fam-grid">${cells}</div>
      <div class="fam-detail-host">${detail}</div>`;
    document.getElementById("fam-collection-btn")?.addEventListener("click", () => openFamiliarCollectionLog());
    tabPanel.querySelectorAll("[data-pet]").forEach((el) => {
      el.addEventListener("click", () => {
        selectedPetId = (el as HTMLElement).dataset.pet!;
        renderHud();
      });
      el.addEventListener("contextmenu", (ev) => {
        const e = ev as MouseEvent;
        e.preventDefault();
        const species = (el as HTMLElement).dataset.species!;
        const petId = (el as HTMLElement).dataset.pet!;
        showCtx(e.clientX, e.clientY, [
          {
            label: "Inspect",
            action: () => {
              selectedPetId = petId;
              renderHud();
            },
          },
          {
            label: "Follow",
            action: () => {
              state!.setPetFollowing(petId);
              syncPetVisual();
              renderHud();
            },
          },
          {
            label: "Put in bag",
            action: () => {
              state!.putPetInBag(petId);
              syncPetVisual();
              renderHud();
            },
          },
          {
            label: "Convert",
            action: () => {
              confirmConvertFamiliar(petId, () => {
                if (state!.convertFamiliar(petId)) {
                  if (selectedPetId === petId) selectedPetId = null;
                  syncPetVisual();
                  renderHud();
                }
              });
            },
          },
          { label: "Research", action: () => session?.researchPetSpecies(species) },
        ]);
      });
    });
    tabPanel.querySelectorAll("[data-bag-toggle]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.bagToggle!;
        const p = state!.save.pets.find((x) => x.id === id);
        if (!p) return;
        if (p.following) state!.putPetInBag(id);
        else state!.setPetFollowing(id);
        syncPetVisual();
        renderHud();
      });
    });
    tabPanel.querySelectorAll("[data-fam-auto]").forEach((el) => {
      el.addEventListener("click", () => {
        const next = state!.save.familiarAutoCombat === false;
        state!.setFamiliarAutoCombat(next);
        state!.log(
          next
            ? "Familiar Auto On — loot pickup + orbit attacks in fights."
            : "Familiar Auto Off — loot pickup only (no orbit attacks)."
        );
        renderHud();
      });
    });
    tabPanel.querySelectorAll("[data-feed]").forEach((el) => {
      el.addEventListener("click", () => {
        if (state!.feedFamiliar((el as HTMLElement).dataset.feed!)) renderHud();
      });
    });
    tabPanel.querySelectorAll("[data-convert]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.convert!;
        confirmConvertFamiliar(id, () => {
          if (!state!.convertFamiliar(id)) return;
          if (selectedPetId === id) selectedPetId = null;
          syncPetVisual();
          renderHud();
        });
      });
    });
    tabPanel.querySelectorAll("[data-rename-pet]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = String((el as HTMLElement).dataset.renamePet);
        const p = state!.save.pets.find((x) => x.id === id);
        if (!p) return;
        const next = window.prompt(`Rename ${displayPetName(p)} (◉10 silver):`, p.name);
        if (next == null) return;
        if (state!.renamePet(id, next)) renderHud();
      });
    });
    tabPanel.querySelectorAll("[data-revert-pet-name]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = String((el as HTMLElement).dataset.revertPetName);
        if (state!.revertPetName(id)) renderHud();
      });
    });
    return;
  }

  if (activeTab === "magic") {
    const magicLvl = s.skills.magic.level;
    const staffOn = !!equippedWeapon(s.equipment.weapon).allowsMagic;
    const pref = s.preferredSpell;
    const essence = state.invQty("water_essence");
    const fireRunes = state.invQty("fire_rune");
    const grassQty = state.invQty("grass");
    tabPanel.innerHTML =
      `<h2>Magic</h2>
      <p class="muted" style="margin:0 0 6px;font-size:0.78rem">Level ${magicLvl}${staffOn ? " · staff worn" : ""}${
        pref ? ` · preset ${COMBAT_SPELLS.find((x) => x.id === pref)?.label ?? pref}` : ""
      }</p>
      <p class="muted" style="margin:0 0 8px;font-size:0.75rem">Home Teleport is free. Teleport to House costs 1 Energy Shard. Right-click a combat spell to preset. Ghost needs Magic 25 + Ghost Essence.</p>
      <div class="magic-fuel">
        <span class="magic-fuel-chip">${itemIconMarkup("water_essence")} ${essence}</span>
        <span class="magic-fuel-chip">${itemIconMarkup("grass")} ${grassQty}</span>
        <span class="magic-fuel-chip">${itemIconMarkup("fire_rune")} ${fireRunes}</span>
        <span class="magic-fuel-chip">${itemIconMarkup("ghost_essence")} ${state.invQty("ghost_essence")}</span>
        <span class="magic-fuel-chip">${itemIconMarkup("energy_shard")} ${state.invQty("energy_shard")}</span>
      </div>
      <div class="style-list">` +
      MAGIC_SPELLS.filter((sp) => sp.id !== "house" || !!s.home)
        .map((sp) => {
        const locked = magicLvl < sp.level;
        const sparkArmed = sp.id === "spark" && !!session?.pendingSpark;
        const homeBusy =
          (sp.id === "home" || sp.id === "house") && !!world?.isHomeTeleporting();
        const active =
          (sp.kind === "combat" && (s.selectedSpell === sp.id || pref === sp.id)) ||
          sparkArmed ||
          homeBusy;
        return `<button type="button" class="style-pick spell-pick ${active ? "active" : ""}" data-magic="${sp.id}" ${locked ? "disabled" : ""}>
          <img class="spell-ico" src="/icons/${sp.icon}" alt="" />
          <span class="spell-body"><strong>${sp.label}</strong> <span class="muted">Lv ${sp.level}</span><br/><span class="muted">${
            sp.id === "spark" && sparkArmed
              ? "Click a log in Inventory…"
              : (sp.id === "home" || sp.id === "house") && homeBusy
                ? "Teleporting…"
                : pref === sp.id
                  ? `Preset · ${sp.desc}`
                  : sp.desc
          }</span></span>
        </button>`;
      }).join("") +
      `</div>`;
    tabPanel.querySelectorAll("[data-magic]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.magic;
        if (id === "spark") {
          session?.armSpark();
          if (session?.pendingSpark) setActiveTab("inv");
          else renderHud();
          return;
        }
        if (id === "home") {
          castHomeTeleport();
          return;
        }
        if (id === "house") {
          castHouseTeleport();
          return;
        }
        if (id === "water" || id === "fire" || id === "earth" || id === "ghost") {
          if (session) session.pendingSpark = false;
          const spell = COMBAT_SPELLS.find((sp) => sp.id === id);
          if ((state!.save.skills.magic.level ?? 1) < (spell?.level ?? 1)) {
            pushLog(`${spell?.label ?? "That spell"} needs Magic ${spell?.level}.`);
            return;
          }
          const w = equippedWeapon(state!.save.equipment.weapon);
          if (!w.allowsMagic) {
            pushLog(`Preset ${spell?.label} — wear a staff to cast it in combat.`);
            state!.setPreferredSpell(id as CombatSpellId);
            renderHud();
            return;
          }
          if (state!.save.selectedSpell === id) {
            state!.setSelectedSpell(null);
            pushLog(`${spell?.label} deselected — melee styles.`);
          } else {
            state!.setSelectedSpell(id as CombatSpellId);
            state!.setPreferredSpell(id as CombatSpellId);
            pushLog(`Casting ${spell?.label}.`);
          }
          renderHud();
        }
      });
      el.addEventListener("contextmenu", (ev) => {
        const e = ev as MouseEvent;
        e.preventDefault();
        const id = (el as HTMLElement).dataset.magic;
        if (id !== "water" && id !== "fire" && id !== "earth" && id !== "ghost") return;
        const spell = COMBAT_SPELLS.find((sp) => sp.id === id);
        if ((state!.save.skills.magic.level ?? 1) < (spell?.level ?? 1)) {
          pushLog(`${spell?.label ?? "That spell"} needs Magic ${spell?.level}.`);
          return;
        }
        showCtx(e.clientX, e.clientY, [
          {
            label: `Cast with staff when equipped`,
            action: () => {
              state!.setPreferredSpell(id as CombatSpellId);
              const w = equippedWeapon(state!.save.equipment.weapon);
              if (w.allowsMagic) state!.setSelectedSpell(id as CombatSpellId);
              pushLog(
                w.allowsMagic
                  ? `Staff will cast ${spell?.label}.`
                  : `${spell?.label} preset — wear a staff to use it.`
              );
              renderHud();
            },
          },
          {
            label: "Clear preset",
            action: () => {
              state!.setPreferredSpell(null);
              if (state!.save.selectedSpell === id) state!.setSelectedSpell(null);
              pushLog("Spell preset cleared.");
              renderHud();
            },
          },
        ]);
      });
    });
    return;
  }

  if (activeTab === "research") {
    const prog = collectionProgress(state?.collectionSet() ?? []);
    tabPanel.innerHTML = `<h2>Research</h2>
      <p class="muted" style="font-size:0.8rem;margin:0 0 12px">Tap the book to open your Research Book.</p>
      <button type="button" class="research-book-btn" id="btn-open-research" title="Open Research Book">
        <img src="/icons/magic-book.png" alt="Research Book" class="research-book-icon" />
      </button>
      <h2 style="margin-top:18px">Collection Log</h2>
      <p class="muted" style="font-size:0.8rem;margin:0 0 10px">${prog.have}/${prog.total} items · ${Math.floor(prog.ratio * 100)}% · milestone capes at 25 / 50 / 75 / 100%</p>
      <button type="button" class="primary" id="btn-open-collection">Open Collection Log</button>`;
    tabPanel.querySelector("#btn-open-research")?.addEventListener("click", () => openResearchBookUi());
    tabPanel.querySelector("#btn-open-collection")?.addEventListener("click", () => openCollectionLogUi());
    return;
  }

  if (activeTab === "styles") {
    const wpnId = s.equipment.weapon;
    const wpn = wpnId && ITEMS[wpnId] ? ITEMS[wpnId] : ITEMS.fist;
    const ticks = wpn.attackTicks ?? 5;
    const spellActive = s.selectedSpell;
    const listedAtk = wpn.reqAttackListed ?? wpn.reqAttack;
    const listedArch = wpn.reqArcheryListed ?? wpn.reqArchery;
    const specPct = session?.weaponSpecialPercent() ?? 0;
    const hasSpec = !!wpn.weaponSpecialId;
    const specReady = !!session?.weaponSpecialReady();
    const specArmed = !!session?.weaponSpecialIsArmed();
    const atkReqLine =
      listedAtk != null
        ? ` · Attack ${listedAtk}${
            wpn.reqAttackListed != null && wpn.reqAttack != null && wpn.reqAttackListed > wpn.reqAttack
              ? " (testing wear)"
              : ""
          }`
        : listedArch != null
          ? ` · Archery ${listedArch}${
              wpn.reqArcheryListed != null && wpn.reqArchery != null && wpn.reqArcheryListed > wpn.reqArchery
                ? " (testing wear)"
                : ""
            }`
          : "";
    tabPanel.innerHTML =
      `<h2>Combat</h2>
      <p class="muted" style="margin:0 0 10px;font-size:0.82rem">Weapon: <strong>${escapeHtml(wpn.name)}</strong> · ${formatTickCount(ticks, s.mapMode)}${atkReqLine}${
        wpnId ? ` · <button type="button" class="linkish" id="btn-unequip">Unequip</button>` : " (unarmed)"
      }${
        spellActive
          ? ` · casting <strong>${COMBAT_SPELLS.find((x) => x.id === spellActive)?.label ?? spellActive}</strong>`
          : ""
      }</p>
      <h3 class="combat-subhead">Melee styles</h3>
      <div class="style-list">` +
      ATTACK_STYLES.map(
        (st) =>
          `<button type="button" class="style-pick ${!spellActive && s.attackStyle === st.id ? "active" : ""}" data-style="${st.id}">
            <strong>${st.label}</strong>
            <span class="muted">${st.desc}</span>
          </button>`
      ).join("") +
      `</div>
      <p class="muted" style="margin-top:12px;font-size:0.78rem">Spells live in the Magic tab — right-click to preset, wear a staff to cast. Splats: red melee · purple magic · blue 0.</p>
      <h3 class="combat-subhead" style="margin-top:16px">Special attacks</h3>
      <div class="style-list">` +
      (hasSpec
        ? (() => {
            const specUi = weaponSpecialDef(wpn.weaponSpecialId);
            const title = specUi?.title ?? "Special";
            const cost = specUi?.chargeCost ?? 100;
            const blurb = specArmed
              ? `ARMED — next attack uses this special · ${cost}% cost`
              : (specUi?.blurb ?? `${cost}% charge`);
            const canClick = specReady || specArmed;
            return `<button type="button" class="style-pick weapon-spec-pick ${specReady ? "spec-ready" : ""} ${specArmed ? "spec-armed" : ""}" id="btn-weapon-special" ${
              canClick ? "" : "disabled"
            }>
            <strong>${escapeHtml(title)}</strong>
            <span class="muted">${escapeHtml(blurb)}</span>
            <div class="weapon-spec-bar" title="Special charge"><div class="weapon-spec-fill" style="width:${specPct}%"></div></div>
            <span class="weapon-spec-pct">${specPct}% · +10% / 10s · click to ${specArmed ? "cancel" : "arm"}</span>
          </button>`;
          })()
        : `<p class="muted" style="margin:0;font-size:0.78rem">No special on this weapon. Equip Kings / Great weapons or the Mystic Wand.</p>`) +
      `</div>
      <h3 class="combat-subhead" style="margin-top:16px">Auto retaliate</h3>
      <label class="settings-toggle" style="margin-top:6px">
        <input type="checkbox" id="opt-auto-retaliate" ${s.autoRetaliate !== false ? "checked" : ""} />
        <span>Auto retaliate</span>
      </label>
      <p class="muted" style="margin:6px 0 0;font-size:0.75rem">Open-world only. On: hit back when struck (not while running away). Off: only attack when you click the mob. Encounter fights always auto-attack.</p>`;
    tabPanel.querySelector("#btn-unequip")?.addEventListener("click", () => {
      session?.unequipWeapon();
      renderHud();
    });
    tabPanel.querySelectorAll("[data-style]").forEach((el) => {
      el.addEventListener("click", () => {
        state!.setAttackStyle((el as HTMLElement).dataset.style as AttackStyle);
        pushLog(`Combat: melee · ${ATTACK_STYLES.find((x) => x.id === (el as HTMLElement).dataset.style)?.label}`);
        renderHud();
      });
    });
    tabPanel.querySelector("#btn-weapon-special")?.addEventListener("click", () => {
      session?.fireWeaponSpecial();
      renderHud();
    });
    tabPanel.querySelector("#opt-auto-retaliate")?.addEventListener("change", (ev) => {
      const on = (ev.target as HTMLInputElement).checked;
      state!.setAutoRetaliate(on);
      pushLog(on ? "Auto retaliate: ON." : "Auto retaliate: OFF — click a foe to attack.");
      renderHud();
    });
    return;
  }

  if (activeTab === "emotes") {
    const rows = PLAYER_EMOTES.map(
      (e) =>
        `<button type="button" class="emote-btn" data-emote="${escapeHtml(e.id)}">${escapeHtml(e.label)}</button>`
    ).join("");
    tabPanel.innerHTML = `<h2>Emotes</h2>
      <p class="muted" style="margin:0 0 10px;font-size:0.75rem">Play a pose. Sit / lie stay until you Cancel or walk.</p>
      <div class="emote-grid">${rows}</div>
      <button type="button" class="emote-btn emote-cancel" id="emote-cancel" style="margin-top:10px;width:100%">Cancel emote</button>`;
    tabPanel.querySelectorAll("[data-emote]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = (el as HTMLElement).dataset.emote;
        const def = PLAYER_EMOTES.find((e) => e.id === id);
        if (!def || !world) return;
        world.playEmote(def.play, def.loop, def.stand);
        pushLog(`Emote: ${def.label}`);
      });
    });
    tabPanel.querySelector("#emote-cancel")?.addEventListener("click", () => {
      world?.clearEmote();
      pushLog("Emote cancelled.");
    });
    return;
  }

  if (activeTab === "home") {
    const h = s.home;
    const silver = state.silverBalance();
    if (!h) {
      tabPanel.innerHTML = `
        <h2>Home</h2>
        <p class="muted">Buy a home at the <strong>Housing portal</strong> (south-west of town) for <strong>10,000 coins</strong>, or open it here.</p>
        <p class="muted" style="margin:8px 0">◉ ${silver} silver · furniture catalogue uses silver.</p>
        <div style="display:flex;flex-direction:column;gap:6px">
          <button type="button" class="primary" id="home-tab-open">Open house door</button>
          <button type="button" class="bank-action" id="home-tab-visit">Visit someone</button>
          <button type="button" class="bank-action" id="home-tab-market">Marketplace</button>
        </div>`;
    } else {
      tabPanel.innerHTML = `
        <h2>Home</h2>
        <p class="muted"><strong>${escapeHtml(h.ownerName)}</strong> · ${h.access} · lot ${h.lotTier}</p>
        <p class="muted" style="margin:6px 0">◉ ${silver} silver · ${h.inventory.reduce((n, x) => n + x.qty, 0)} furni in bag · ${h.placed.length} placed</p>
        <div style="display:flex;flex-direction:column;gap:6px">
          <button type="button" class="primary" id="home-tab-enter">Enter home</button>
          <button type="button" class="bank-action" id="home-tab-visit">Visit someone</button>
          <button type="button" class="bank-action" id="home-tab-market">Marketplace</button>
          <button type="button" class="bank-action" id="home-tab-catalog">Catalogue</button>
          <button type="button" class="bank-action" id="home-tab-bag">Furniture inventory</button>
          <button type="button" class="bank-action" id="home-tab-settings">Lot settings</button>
          <button type="button" class="bank-action" id="home-tab-pickup">Pick up nearest furni</button>
        </div>`;
    }
    document.getElementById("home-tab-open")?.addEventListener("click", () => {
      if (world && state) openHousingDoorUi(state, world);
    });
    document.getElementById("home-tab-enter")?.addEventListener("click", () => {
      if (world && state) enterOwnHome(state, world);
    });
    document.getElementById("home-tab-market")?.addEventListener("click", () => {
      void openMarketplaceUi();
    });
    document.getElementById("home-tab-catalog")?.addEventListener("click", () => {
      if (state) openFurnitureCatalogUi(state);
    });
    document.getElementById("home-tab-bag")?.addEventListener("click", () => {
      if (world && state) openFurnitureBagUi(state, world);
    });
    document.getElementById("home-tab-settings")?.addEventListener("click", () => {
      if (world && state) openHomeSettingsUi(state, world);
    });
    document.getElementById("home-tab-pickup")?.addEventListener("click", () => {
      if (world && state) pickupNearestHomeFurniture(state, world);
    });
    document.getElementById("home-tab-visit")?.addEventListener("click", () => {
      if (world && state) openVisitHomeUi(state, world);
    });
    return;
  }

  if (activeTab === "friends") {
    const friends = state.save.friends ?? [];
    const rows = friends
      .map((f) => {
        const online = onlineFriendNames.has(f.username.toLowerCase());
        return `<div class="friend-row-wrap">
          <button type="button" class="shop-row friend-row" data-friend="${escapeHtml(
            f.username
          )}" data-online="${online ? "1" : "0"}" title="${
            online ? "Online — click to message" : "Offline — click to leave a letter · right-click to remove"
          }">
            <strong class="friend-name">${escapeHtml(f.username)}</strong>
            <span class="muted">${online ? "Online" : "Offline"}</span>
          </button>
          <button type="button" class="friend-letter-btn" data-letter="${escapeHtml(
            f.username
          )}" title="Send letter / gift coins or silver">✉ Letter</button>
        </div>`;
      })
      .join("");
    tabPanel.innerHTML = `
      <h2>Friends</h2>
      <p class="muted" style="margin:0 0 8px;font-size:0.78rem">PM online friends, or send a letter with pouch coins/silver anytime. Right-click a name to remove.</p>
      <div class="friend-add-row">
        <label class="friend-add-label" for="friend-add-name">Player name</label>
        <div class="friend-add-controls">
          <input id="friend-add-name" class="friend-add-input" maxlength="32" placeholder="Who to add…" autocomplete="off" />
          <button type="button" class="friend-add-btn" id="friend-add-btn">Add</button>
        </div>
      </div>
      <div class="shop-list">${rows || "<p class='muted'>No friends yet.</p>"}</div>`;
    const addFriend = () => {
      if (!state) return;
      const input = document.getElementById("friend-add-name") as HTMLInputElement | null;
      const name = String(input?.value ?? "").trim().slice(0, 32);
      if (!name) return;
      if (name.toLowerCase() === (user?.username ?? "").toLowerCase()) {
        pushLog("You can't add yourself.");
        return;
      }
      const list = state.save.friends ?? [];
      if (list.some((f) => f.username.toLowerCase() === name.toLowerCase())) {
        pushLog(`${name} is already on your friends list.`);
        return;
      }
      list.push({ username: name, addedAt: Date.now() });
      state.save.friends = list;
      state.mark();
      pushLog(`Added ${name} to friends.`);
      lastTabFingerprint = "";
      renderTabContent();
    };
    document.getElementById("friend-add-btn")?.addEventListener("click", addFriend);
    document.getElementById("friend-add-name")?.addEventListener("keydown", (ev) => {
      if ((ev as KeyboardEvent).key === "Enter") {
        ev.preventDefault();
        addFriend();
      }
    });
    tabPanel.querySelectorAll("[data-friend]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const name = String((btn as HTMLElement).dataset.friend);
        const online = (btn as HTMLElement).dataset.online === "1";
        if (online) {
          whisperTarget = name;
          chatMinimized = false;
          chatChannel = "private";
          syncChatChrome();
          const input = document.getElementById("chat-input") as HTMLInputElement | null;
          if (input) {
            input.placeholder = `Private → ${name}`;
            input.focus();
          }
          pushLog(`Messaging ${name} — type below and Send.`);
        } else {
          openLeaveLetterUi(name);
        }
      });
      btn.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        if (!state) return;
        const name = String((btn as HTMLElement).dataset.friend);
        state.save.friends = (state.save.friends ?? []).filter(
          (f) => f.username.toLowerCase() !== name.toLowerCase()
        );
        state.mark();
        if (whisperTarget?.toLowerCase() === name.toLowerCase()) whisperTarget = null;
        pushLog(`Removed ${name} from friends.`);
        lastTabFingerprint = "";
        renderTabContent();
      });
    });
    tabPanel.querySelectorAll("[data-letter]").forEach((btn) => {
      btn.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopPropagation();
        openLeaveLetterUi(String((btn as HTMLElement).dataset.letter));
      });
    });
    return;
  }

  if (activeTab === "inbox") {
    const giftHint = (m: MailLetter) => {
      const coins = m.giftCoins ?? 0;
      const sil = m.giftSilver ?? 0;
      if (coins <= 0 && sil <= 0) return "";
      const parts = [
        coins > 0 ? `${coins}c` : "",
        sil > 0 ? `${sil}s` : "",
      ].filter(Boolean);
      return m.giftClaimed
        ? ` · gift claimed (${parts.join("+")})`
        : ` · gift ${parts.join("+")}`;
    };
    const rows = mailCache
      .map(
        (m) =>
          `<button type="button" class="shop-row mail-row ${m.read ? "" : "mail-unread"}" data-mail="${escapeHtml(
            m.id
          )}" title="From ${escapeHtml(m.from)}">
            <strong>${escapeHtml(m.from)}</strong>
            <span class="muted">${escapeHtml(m.body.slice(0, 40))}${m.body.length > 40 ? "…" : ""}${escapeHtml(
              giftHint(m)
            )}</span>
          </button>`
      )
      .join("");
    tabPanel.innerHTML = `
      <h2>Inbox ${mailUnread ? `(${mailUnread})` : ""}</h2>
      <p class="muted" style="margin:0 0 8px;font-size:0.78rem">Letters &amp; pouch gifts from friends. Click to read — gifts claim on open.</p>
      <div class="shop-list">${rows || "<p class='muted'>No letters yet.</p>"}</div>`;
    tabPanel.querySelectorAll("[data-mail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = String((btn as HTMLElement).dataset.mail);
        const letter = mailCache.find((m) => m.id === id);
        if (!letter) return;
        const giftCoins = letter.giftCoins ?? 0;
        const giftSilver = letter.giftSilver ?? 0;
        const hasGift = giftCoins > 0 || giftSilver > 0;
        const giftLine = !hasGift
          ? ""
          : letter.giftClaimed
            ? `<p class="muted" style="margin:0 0 12px">Gift already claimed (${[
                giftCoins > 0 ? `${giftCoins} coins` : "",
                giftSilver > 0 ? `${giftSilver} silver` : "",
              ]
                .filter(Boolean)
                .join(" + ")}).</p>`
            : `<p style="margin:0 0 12px;color:var(--accent)">Enclosed gift: ${[
                giftCoins > 0 ? `${giftCoins} coins` : "",
                giftSilver > 0 ? `${giftSilver} silver` : "",
              ]
                .filter(Boolean)
                .join(" + ")} — claimed when you open this letter.</p>`;
        openModal(
          `Letter from ${letter.from}`,
          `<p style="white-space:pre-wrap;margin:0 0 12px">${escapeHtml(letter.body)}</p>
           ${giftLine}
           <button type="button" class="primary" id="mail-dismiss">Close</button>`
        );
        document.getElementById("mail-dismiss")?.addEventListener("click", () => closeModal());
        const wasUnread = !letter.read;
        const needsClaim = hasGift && !letter.giftClaimed;
        if (wasUnread || needsClaim) {
          letter.read = true;
          void api
            .markMailRead(letter.id)
            .then((res) => {
              const claimedCoins = Math.max(0, Math.floor(Number(res.claimedCoins) || 0));
              const claimedSilver = Math.max(0, Math.floor(Number(res.claimedSilver) || 0));
              if (state && (claimedCoins > 0 || claimedSilver > 0)) {
                state.save.gold = Math.max(0, Math.floor(Number(state.save.gold) || 0) + claimedCoins);
                state.save.silver =
                  Math.max(0, Math.floor(Number(state.save.silver) || 0) + claimedSilver);
                state.mark();
                renderHud();
                const bits = [
                  claimedCoins > 0 ? `${claimedCoins} coins` : "",
                  claimedSilver > 0 ? `${claimedSilver} silver` : "",
                ].filter(Boolean);
                pushLog(`You claim ${bits.join(" + ")} from ${letter.from}'s letter.`);
              }
              if (hasGift) letter.giftClaimed = true;
              lastTabFingerprint = "";
              renderTabContent();
            })
            .catch(() => {});
          mailUnread = mailCache.filter((m) => !m.read).length;
          syncInboxBadge();
          lastTabFingerprint = "";
          renderTabContent();
        }
      });
    });
    return;
  }

  // settings
  const muted = isMusicMuted();
  const isDevMap = state.save.mapMode === "dev";
  const editing = !!world?.editMode;
  const weatherEditing = !!world?.weatherEditMode;
  const collisionEditing = !!world?.collisionEditMode;
  const gqPref = normalizeGraphicsQuality(state.save.graphicsQuality ?? getGraphicsQualityPref());
  const gqLive = effectiveGraphicsTier(gqPref);
  const fpsPref = normalizeFpsCapPref(state.save.fpsCap ?? getFpsCapPref());
  const fpsLive = fpsPref === "auto" ? defaultFpsForAuto(gqPref) : fpsPref;
  const fpsLiveLabel = fpsLive === 0 ? "Unlimited" : `${fpsLive} FPS`;
  const adsGone = Boolean(state.save.adsRemoved);
  tabPanel.innerHTML = `
    <h2>Settings</h2>
    <div class="toolbar settings-actions">
      <button type="button" id="btn-logout-panel">Log out</button>
      <p class="muted" style="margin:8px 0 0;font-size:0.72rem">Progress auto-saves every 20s.</p>
    </div>
    <h3 class="research-cat">Membership</h3>
    <p class="muted" style="margin:0 0 8px;font-size:0.78rem">${
      adsGone
        ? `Active — ◉${MEMBERSHIP_WEEKLY_SILVER}/week · reward track month ${Math.max(1, state.save.membershipStreakMonths || 1)}/12 (Member Orb at month 1).`
        : `Silver Pocket · <strong>◉${REMOVE_ADS_SILVER}</strong> — weekly silver + <strong>Member Orb</strong> (month 1). Stay consecutive for all 12 rewards.`
    }</p>
    <div class="toolbar settings-actions" style="margin-bottom:12px">
      ${
        adsGone
          ? `<span class="muted">Membership ✓</span>`
          : `<button type="button" class="primary" id="btn-remove-ads">Open Silver Pocket</button>`
      }
    </div>
    <h3 class="research-cat">Look</h3>
    <p class="muted look-hint" style="margin-bottom:12px">Talk to <strong>Vera the Makeover</strong> by the market for the full booth.</p>
    <h3 class="research-cat">Interface</h3>
    <div class="toolbar settings-actions" style="flex-wrap:wrap;gap:6px;margin-bottom:8px">
      <button type="button" class="primary" id="btn-move-ui" title="Unlock HUD so you can drag panels">Move UI around</button>
      <button type="button" id="btn-reset-ui" title="Clear saved panel positions">Reset UI layout</button>
    </div>
    <p class="muted" style="margin:0 0 12px;font-size:0.72rem">Move UI unlocks drag mode (same as <strong>Arrange</strong> in the top bar). Drag the top bar, dock, minimap, XP bar, and mobile controls — tap <strong>Done</strong> when finished.</p>
    <h3 class="research-cat">Graphics</h3>
    <label class="settings-volume">
      <span class="settings-volume-row"><span>Graphics</span><span class="settings-volume-val">${gqLive === "low" ? "Battery Saver" : "High"} live</span></span>
      <select id="opt-graphics-quality" style="width:100%;margin:4px 0 8px;padding:6px 8px">
        <option value="auto" ${gqPref === "auto" ? "selected" : ""}>Auto — recommended for this device</option>
        <option value="low" ${gqPref === "low" ? "selected" : ""}>Low (Battery Saver)</option>
        <option value="high" ${gqPref === "high" ? "selected" : ""}>High (beefy PC only)</option>
      </select>
    </label>
    <label class="settings-volume">
      <span class="settings-volume-row"><span>FPS limit</span><span class="settings-volume-val">${fpsLiveLabel}</span></span>
      <select id="opt-fps-cap" style="width:100%;margin:4px 0 8px;padding:6px 8px">
        <option value="auto" ${fpsPref === "auto" ? "selected" : ""}>Auto (recommended → 30 FPS)</option>
        <option value="30" ${fpsPref === 30 ? "selected" : ""}>30 FPS — coolest</option>
        <option value="40" ${fpsPref === 40 ? "selected" : ""}>40 FPS</option>
        <option value="60" ${fpsPref === 60 ? "selected" : ""}>60 FPS</option>
        <option value="0" ${fpsPref === 0 ? "selected" : ""}>Unlimited</option>
      </select>
    </label>
    <p class="muted" style="margin:0 0 10px;font-size:0.72rem">Auto = Battery Saver (sharp AA, no shadows) — best for the busy hub. High is opt-in if your PC still feels smooth. Reload once after switching.</p>
    <h3 class="research-cat">Audio</h3>
    <label class="settings-toggle">
      <input type="checkbox" id="opt-music-mute" ${muted ? "checked" : ""} />
      <span>Mute adventure music</span>
    </label>
    <p class="muted" style="margin:4px 0 8px;font-size:0.72rem">Same toggle as the login ♪ button.</p>
    <label class="settings-volume">
      <span class="settings-volume-row"><span>Soundtrack</span></span>
      <select id="opt-music-track" style="width:100%;margin:4px 0 8px;padding:6px 8px">
        ${MUSIC_TRACKS.filter((t) => (state!.save.unlockedTracks ?? ["main"]).includes(t.id))
          .map(
            (t) =>
              `<option value="${t.id}" ${
                (state!.save.selectedTrack ?? "main") === t.id || getActiveMusicTrack() === t.id
                  ? "selected"
                  : ""
              }>${escapeHtml(t.label)}</option>`
          )
          .join("")}
      </select>
    </label>
    <p class="muted" style="margin:0 0 8px;font-size:0.72rem">Visit rock teleports to unlock more tracks (homes never change music).</p>
    <label class="settings-volume">
      <span class="settings-volume-row"><span>Sound effects</span><span class="settings-volume-val" id="sfx-vol-val">${Math.round(getSfxVolume() * 100)}%</span></span>
      <input type="range" id="opt-sfx-volume" min="0" max="100" step="1" value="${Math.round(getSfxVolume() * 100)}" />
    </label>
    ${
      isDevMap
        ? `<h3 class="research-cat">Map editor (Dev)</h3>
    <label class="settings-toggle">
      <input type="checkbox" id="opt-map-edit" ${editing ? "checked" : ""} />
      <span>Map edit — props, rivers, mobs</span>
    </label>
    <label class="settings-toggle">
      <input type="checkbox" id="opt-weather-edit" ${weatherEditing ? "checked" : ""} />
      <span>Weather edit — rain/snow spheres only</span>
    </label>
    <label class="settings-toggle">
      <input type="checkbox" id="opt-collision-edit" ${collisionEditing ? "checked" : ""} />
      <span>Collision edit — opens the collisions panel (close panel to exit)</span>
    </label>
    <p class="muted" style="margin:4px 0 8px;font-size:0.72rem">Edit on Admin World, then <strong>UPDATE → Player</strong> — chats “Updating in 60 seconds”, publishes the map, then everyone’s page refreshes. Admin shops stay on <code>::adminshop</code>.</p>
    <div class="toolbar settings-actions" style="flex-wrap:wrap;gap:6px">
      <button type="button" class="primary" id="btn-map-place">Place props…</button>
      <button type="button" class="primary" id="btn-map-all-props" title="Furniture-style catalogue of every prop — free to place">All props…</button>
      <button type="button" class="primary" id="btn-map-weather">Weather…</button>
      <button type="button" class="primary" id="btn-map-multi" title="Sphere where many mobs can fight you at once">Multi combat…</button>
      <button type="button" class="primary" id="btn-map-xp" title="Sphere that multiplies all skill XP while you stand in it">XP sphere…</button>
      <button type="button" class="primary" id="btn-map-collision" title="Enter collision edit mode — select, add, resize solids">Edit collisions…</button>
      <button type="button" class="primary" id="btn-map-undo" title="Undo last map change (Ctrl+Z)">Undo</button>
      <button type="button" class="primary" id="btn-map-update" title="Chat warns everyone, waits 60s, publishes map, then all pages refresh">${worldUpdatePending ? "Updating — click to cancel" : "UPDATE → Player"}</button>
      <button type="button" id="btn-map-export">Export JSON</button>
      <button type="button" id="btn-map-import">Import JSON</button>
      <button type="button" id="btn-map-length-down" title="River length / weather radius − (weather: big steps)">Length −</button>
      <button type="button" id="btn-map-length-up" title="River length / weather radius + (weather up to R=2500)">Length +</button>
      <button type="button" id="btn-map-width-down" title="River width −">Width −</button>
      <button type="button" id="btn-map-width-up" title="River width +">Width +</button>
      <button type="button" id="btn-map-scale-down" title="Uniform scale −">Scale −</button>
      <button type="button" id="btn-map-scale-up" title="Uniform scale +">Scale +</button>
    </div>
    <h3 class="research-cat">Game update</h3>
    <p class="muted" style="margin:4px 0 8px;font-size:0.72rem">${
      stagedClientPending
        ? `Staged build waiting — live players keep the old client until you <strong>Apply update</strong> or <strong>00:00 GMT</strong>${
            stagedClientNextAutoAt ? ` (${formatGmtClock(stagedClientNextAutoAt)})` : ""
          }. New logins will not see it early.`
        : "Deploys stage first (preload). Nothing goes live until Apply or the daily 00:00 GMT restart."
    }</p>
    <div class="toolbar settings-actions" style="flex-wrap:wrap;gap:6px">
      <button type="button" class="primary" id="btn-apply-client" ${
        stagedClientPending ? "" : "disabled"
      } title="Promote staged client to live traffic, then 60s refresh">${
      stagedClientPending ? "Apply update" : "No staged update"
    }</button>
    </div>
    <input type="file" id="map-import-file" accept="application/json,.json" hidden />`
        : stagedClientPending
          ? `<h3 class="research-cat">Game update</h3>
    <p class="muted" style="margin:4px 0 8px;font-size:0.72rem">A new build is staged and will go live at <strong>${
      stagedClientNextAutoAt ? formatGmtClock(stagedClientNextAutoAt) : "00:00 GMT"
    }</strong> (or sooner if an admin applies it). You will keep this client until then.</p>`
          : ""
    }
    <h3 class="research-cat">Rate the game</h3>
    <p class="muted" style="margin:0 0 6px;font-size:0.78rem">1–5 stars. Stored on your account.</p>
    <p class="rate-overall" id="rate-overall" hidden></p>
    <div class="rate-stars" id="rate-stars">
      ${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="rate-star" data-stars="${n}" title="${n} star${n > 1 ? "s" : ""}">★</button>`).join("")}
    </div>
    <textarea id="rate-note" class="rate-note" maxlength="240" rows="2" placeholder="Optional note…"></textarea>
    <button type="button" class="rate-submit" id="btn-rate-submit">Submit rating</button>
    <p class="muted" id="rate-status" style="margin-top:8px;font-size:0.75rem"></p>`;
  tabPanel.querySelector("#opt-graphics-quality")?.addEventListener("change", (ev) => {
    if (!state) return;
    const id = normalizeGraphicsQuality((ev.target as HTMLSelectElement).value);
    state.save.graphicsQuality = id;
    state.mark();
    setGraphicsQualityPref(id);
    world?.applyGraphicsQuality();
    (window as unknown as { __armPoseTimer?: () => void }).__armPoseTimer?.();
    chatPollDelayMs = chatPollBaseMs();
    pushLog(
      `Graphics → ${
        id === "auto"
          ? `Auto (${effectiveGraphicsTier(id) === "low" ? "Battery Saver" : "High"})`
          : id === "low"
            ? "Low (Battery Saver)"
            : "High"
      }.`
    );
    renderTabContent();
  });
  tabPanel.querySelector("#opt-fps-cap")?.addEventListener("change", (ev) => {
    if (!state) return;
    const raw = String((ev.target as HTMLSelectElement).value);
    const cap = normalizeFpsCapPref(raw === "auto" ? "auto" : Number(raw));
    state.save.fpsCap = cap;
    state.mark();
    setFpsCapPref(cap);
    const live = cap === "auto" ? defaultFpsForAuto(getGraphicsQualityPref()) : cap;
    pushLog(`FPS limit → ${cap === "auto" ? `Auto (${live === 0 ? "unlimited" : live})` : live === 0 ? "Unlimited" : `${live}`}.`);
    renderTabContent();
  });
  tabPanel.querySelector("#opt-music-mute")?.addEventListener("change", (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    setMusicMuted(on);
    syncMuteButtons();
    if (!on) void ensurePlaying(true);
  });
  tabPanel.querySelector("#opt-music-track")?.addEventListener("change", (ev) => {
    if (!state) return;
    const id = String((ev.target as HTMLSelectElement).value);
    if (!isMusicTrackId(id)) return;
    if (!(state.save.unlockedTracks ?? ["main"]).includes(id)) return;
    state.save.selectedTrack = id;
    state.mark();
    setMusicTrack(id as MusicTrackId);
    void ensurePlaying(true);
  });
  const sfxSlider = tabPanel.querySelector("#opt-sfx-volume") as HTMLInputElement | null;
  const sfxVal = tabPanel.querySelector("#sfx-vol-val");
  const onSfxVol = () => {
    if (!sfxSlider) return;
    const pct = Number(sfxSlider.value);
    setSfxVolume(pct / 100);
    if (sfxVal) sfxVal.textContent = `${Math.round(pct)}%`;
    sfx.unlock();
    sfx.ui();
  };
  sfxSlider?.addEventListener("input", onSfxVol);
  sfxSlider?.addEventListener("change", onSfxVol);
  tabPanel.querySelector("#opt-map-edit")?.addEventListener("change", (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (on && weatherBox) weatherBox.checked = false;
    if (on && colBox) colBox.checked = false;
    if (on) closeMapPlacePop({ keepCollisionMode: true });
    world?.setEditMode(on);
    if (!on) {
      closeMapPlacePop({ keepCollisionMode: true });
      closeMobTypePop();
    }
    pushLog(on ? "Map edit ON — props/rivers/mobs." : "Map edit off.");
  });
  tabPanel.querySelector("#opt-weather-edit")?.addEventListener("change", (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (on && mapBox) mapBox.checked = false;
    if (on && colBox) colBox.checked = false;
    if (on) {
      closeMapPlacePop({ keepCollisionMode: true });
      world?.setWeatherEditMode(true);
      openMapWeatherPop();
    } else {
      closeMapPlacePop({ keepCollisionMode: true });
      world?.setWeatherEditMode(false);
    }
    pushLog(on ? "Weather edit ON — place/move rain & snow spheres." : "Weather edit off.");
  });
  tabPanel.querySelector("#opt-collision-edit")?.addEventListener("change", (ev) => {
    const on = (ev.target as HTMLInputElement).checked;
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    if (on && mapBox) mapBox.checked = false;
    if (on && weatherBox) weatherBox.checked = false;
    closeMobTypePop();
    if (on) openMapCollisionPop();
    else {
      closeMapPlacePop({ keepCollisionMode: true });
      world?.setCollisionEditMode(false);
      pushLog("Collision edit off.");
    }
  });
  tabPanel.querySelector("#btn-map-collision")?.addEventListener("click", () => {
    if (mapPlacePop?.dataset.kind === "collision") closeMapPlacePop();
    else openMapCollisionPop();
  });
  tabPanel.querySelector("#btn-map-undo")?.addEventListener("click", () => {
    if (!world) return;
    if (world.undoLastEdit()) pushLog("Undid last map edit.");
    else pushLog("Nothing to undo.");
  });
  tabPanel.querySelector("#btn-map-place")?.addEventListener("click", () => {
    if (mapPlacePop?.dataset.kind === "props") {
      closeMapPlacePop({ keepCollisionMode: true });
      return;
    }
    world?.setWeatherEditMode(false);
    world?.setCollisionEditMode(false);
    world?.setEditMode(true);
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (mapBox) mapBox.checked = true;
    if (weatherBox) weatherBox.checked = false;
    if (colBox) colBox.checked = false;
    openMapPlacePop();
  });
  tabPanel.querySelector("#btn-map-all-props")?.addEventListener("click", () => {
    world?.setWeatherEditMode(false);
    world?.setCollisionEditMode(false);
    world?.setEditMode(true);
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (mapBox) mapBox.checked = true;
    if (weatherBox) weatherBox.checked = false;
    if (colBox) colBox.checked = false;
    openAdminAllPropsCatalogUi();
  });
  tabPanel.querySelector("#btn-map-weather")?.addEventListener("click", () => {
    if (mapPlacePop?.dataset.kind === "weather") {
      closeMapPlacePop({ keepCollisionMode: true });
      return;
    }
    world?.setEditMode(false);
    world?.setCollisionEditMode(false);
    world?.setWeatherEditMode(true);
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (mapBox) mapBox.checked = false;
    if (weatherBox) weatherBox.checked = true;
    if (colBox) colBox.checked = false;
    openMapWeatherPop();
  });
  tabPanel.querySelector("#btn-map-multi")?.addEventListener("click", () => {
    closeMapPlacePop({ keepCollisionMode: true });
    world?.setCollisionEditMode(false);
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (mapBox) mapBox.checked = true;
    if (weatherBox) weatherBox.checked = false;
    if (colBox) colBox.checked = false;
    placeMultiCombatZone();
  });
  tabPanel.querySelector("#btn-map-xp")?.addEventListener("click", () => {
    closeMapPlacePop({ keepCollisionMode: true });
    world?.setCollisionEditMode(false);
    const mapBox = tabPanel.querySelector("#opt-map-edit") as HTMLInputElement | null;
    const weatherBox = tabPanel.querySelector("#opt-weather-edit") as HTMLInputElement | null;
    const colBox = tabPanel.querySelector("#opt-collision-edit") as HTMLInputElement | null;
    if (mapBox) mapBox.checked = true;
    if (weatherBox) weatherBox.checked = false;
    if (colBox) colBox.checked = false;
    placeXpZone();
  });
  tabPanel.querySelector("#btn-map-length-down")?.addEventListener("click", () => {
    world?.scaleEditSelected(0.9, "length");
    pushLog("Length −");
  });
  tabPanel.querySelector("#btn-map-length-up")?.addEventListener("click", () => {
    world?.scaleEditSelected(1.1, "length");
    pushLog("Length +");
  });
  tabPanel.querySelector("#btn-map-width-down")?.addEventListener("click", () => {
    world?.scaleEditSelected(0.9, "width");
    pushLog("Width −");
  });
  tabPanel.querySelector("#btn-map-width-up")?.addEventListener("click", () => {
    world?.scaleEditSelected(1.1, "width");
    pushLog("Width +");
  });
  tabPanel.querySelector("#btn-map-scale-down")?.addEventListener("click", () => {
    world?.scaleEditSelected(0.9, "scale");
    pushLog("Scale −");
  });
  tabPanel.querySelector("#btn-map-scale-up")?.addEventListener("click", () => {
    world?.scaleEditSelected(1.1, "scale");
    pushLog("Scale +");
  });
  {
    const updateBtn = tabPanel.querySelector("#btn-map-update") as HTMLButtonElement | null;
    if (updateBtn) {
      syncWorldUpdateButton(updateBtn);
      updateBtn.addEventListener("click", () => {
        void schedulePlayerWorldUpdate(updateBtn);
      });
    }
    const applyClientBtn = tabPanel.querySelector("#btn-apply-client") as HTMLButtonElement | null;
    applyClientBtn?.addEventListener("click", () => {
      if (!stagedClientPending) {
        pushLog("No staged game update waiting.");
        return;
      }
      applyClientBtn.disabled = true;
      applyClientBtn.textContent = "Applying…";
      void api
        .applyClientRelease(DEV_GATE_KEY, WORLD_UPDATE_COUNTDOWN_S)
        .then((res) => {
          if (res.skipped) {
            pushLog(res.reason || "Nothing to apply.");
            void refreshClientReleaseStatus();
            return;
          }
          pushLog("Staged update promoted — refreshing everyone in 60s.");
          stagedClientPending = false;
          syncClientUpdateChip();
          const at = res.at ?? Date.now() + WORLD_UPDATE_COUNTDOWN_S * 1000;
          startWorldUpdateCountdown(at);
        })
        .catch((err) => {
          pushLog(`Apply failed: ${(err as Error).message}`);
          applyClientBtn.disabled = false;
          applyClientBtn.textContent = "Apply update";
        });
    });
  }
  tabPanel.querySelector("#btn-map-export")?.addEventListener("click", () => {
    if (!world) return;
    const layout = world.captureLayout();
    downloadLayout(layout, `map-layout-all.json`);
    pushLog("Map layout exported (all areas).");
  });
  tabPanel.querySelector("#btn-map-import")?.addEventListener("click", () => {
    document.getElementById("map-import-file")?.click();
  });
  tabPanel.querySelector("#map-import-file")?.addEventListener("change", async (ev) => {
    const file = (ev.target as HTMLInputElement).files?.[0];
    if (!file || !world) return;
    try {
      const text = await file.text();
      const layout = JSON.parse(text) as MapLayout;
      if (layout?.version !== 1 && layout?.version !== 2) throw new Error("bad layout");
      if (!layout.byArea && !Array.isArray(layout.nodes)) throw new Error("bad layout");
      world.importEditLayout(layout);
      const n =
        layout.byArea && Object.keys(layout.byArea).length
          ? Object.values(layout.byArea).reduce((a, s) => a + s.nodes.length, 0)
          : layout.nodes?.length ?? 0;
      pushLog(`Imported ${n} nodes${layout.byArea ? " (multi-area)" : ` for ${layout.area}`}.`);
    } catch {
      pushLog("Could not import that map file.");
    }
  });
  tabPanel.querySelector("#btn-logout-panel")?.addEventListener("click", () => requestLogout());
  tabPanel.querySelector("#btn-remove-ads")?.addEventListener("click", () => {
    if (state?.save.adsRemoved) buyRemoveAds();
    else openSilverPocketUi();
  });
  tabPanel.querySelector("#btn-move-ui")?.addEventListener("click", () => {
    const api = (window as unknown as { __vaUiArrange?: { setUnlocked: (on: boolean) => void } }).__vaUiArrange;
    api?.setUnlocked(true);
    setActiveTab("inv");
    pushLog("UI arrange on — drag panels, then tap Done in the top bar.");
  });
  tabPanel.querySelector("#btn-reset-ui")?.addEventListener("click", () => {
    const api = (window as unknown as { __vaUiArrange?: { reset: () => void } }).__vaUiArrange;
    api?.reset();
    pushLog("UI layout reset.");
  });
  let pickedStars = 0;
  const paintStars = () => {
    tabPanel.querySelectorAll(".rate-star").forEach((el) => {
      const n = Number((el as HTMLElement).dataset.stars);
      el.classList.toggle("on", n <= pickedStars);
    });
  };
  tabPanel.querySelectorAll(".rate-star").forEach((el) => {
    el.addEventListener("click", () => {
      pickedStars = Number((el as HTMLElement).dataset.stars);
      paintStars();
    });
  });
  const paintOverall = (avg: number | null | undefined, count: number | null | undefined) => {
    const el = document.getElementById("rate-overall");
    if (!el) return;
    if (avg == null || !count || count < 1) {
      el.hidden = true;
      el.textContent = "";
      return;
    }
    el.hidden = false;
    el.textContent = `Community: ${avg.toFixed(1)}/5 · ${count} review${count === 1 ? "" : "s"}`;
  };
  void api.getRating().then((r) => {
    if (r.rating) {
      pickedStars = r.rating.stars;
      paintStars();
      const note = document.getElementById("rate-note") as HTMLTextAreaElement | null;
      if (note && r.rating.note) note.value = r.rating.note;
      const st = document.getElementById("rate-status");
      if (st) st.textContent = `Your rating: ${r.rating.stars}/5`;
      paintOverall(r.overall?.avg, r.overall?.count);
    } else {
      paintOverall(null, null);
    }
  }).catch(() => {});
  tabPanel.querySelector("#btn-rate-submit")?.addEventListener("click", async () => {
    const st = document.getElementById("rate-status");
    if (pickedStars < 1 || pickedStars > 5) {
      if (st) st.textContent = "Pick 1–5 stars first.";
      return;
    }
    const note = (document.getElementById("rate-note") as HTMLTextAreaElement | null)?.value ?? "";
    try {
      const res = await api.submitRating(pickedStars, note);
      if (st) st.textContent = `Thanks — saved ${pickedStars}/5.`;
      paintOverall(res.overall?.avg, res.overall?.count);
      pushLog(`Rated the game ${pickedStars}/5.`);
    } catch (err) {
      if (st) st.textContent = err instanceof Error ? err.message : "Could not save rating.";
    }
  });
  restoreSettingsScroll();
}

let lastHudGold: number | null = null;

/** Patch special-charge bar every frame so it depletes/regens without leaving the Combat tab. */
function syncWeaponSpecialBar() {
  if (!session || activeTab !== "styles") return;
  const fill = document.querySelector(".weapon-spec-fill") as HTMLElement | null;
  const pctEl = document.querySelector(".weapon-spec-pct") as HTMLElement | null;
  const btn = document.getElementById("btn-weapon-special") as HTMLButtonElement | null;
  if (!fill && !pctEl && !btn) return;
  const pct = session.weaponSpecialPercent();
  const ready = session.weaponSpecialReady();
  const armed = session.weaponSpecialIsArmed();
  if (fill) fill.style.width = `${pct}%`;
  if (pctEl) pctEl.textContent = `${pct}% · +10% / 10s · click to ${armed ? "cancel" : "arm"}`;
  if (btn) {
    btn.disabled = !(ready || armed);
    btn.classList.toggle("spec-ready", ready);
    btn.classList.toggle("spec-armed", armed);
  }
}

function renderHud() {
  if (!state) return;
  const s = state.save;
  document.getElementById("hp")!.textContent = `${s.hp}/${s.maxHp}`;
  if (lastHudGold != null && s.gold > lastHudGold) sfx.coin();
  lastHudGold = s.gold;
  document.getElementById("gold")!.textContent = String(s.gold);
  const dockGold = document.getElementById("dock-gold");
  if (dockGold) dockGold.textContent = String(s.gold);
  const silverBal = state.silverBalance();
  const silverEl = document.getElementById("silver");
  if (silverEl) silverEl.textContent = String(silverBal);
  const dockSilver = document.getElementById("dock-silver");
  if (dockSilver) dockSilver.textContent = String(silverBal);
  if (s.selectedSpell) {
    const spell = COMBAT_SPELLS.find((sp) => sp.id === s.selectedSpell);
    document.getElementById("style-label")!.textContent = spell ? `Spell ${spell.label}` : "";
  } else {
    const style = ATTACK_STYLES.find((x) => x.id === s.attackStyle);
    document.getElementById("style-label")!.textContent = style ? `Style ${style.label}` : "";
  }
  const combatEl = document.getElementById("combat-status")!;
  const combat = session?.combatStatus() ?? null;
  if (combat) {
    combatEl.hidden = false;
    combatEl.textContent = combat;
  } else {
    combatEl.hidden = true;
    combatEl.textContent = "";
  }
  const boostEl = document.getElementById("boost-status");
  if (boostEl) {
    const boosts = state.activePotionBoostTimers();
    if (boosts.length) {
      boostEl.hidden = false;
      boostEl.textContent = boosts
        .map((b) => {
          const sec = Math.max(0, Math.ceil(b.remainMs / 1000));
          const m = Math.floor(sec / 60);
          const s = String(sec % 60).padStart(2, "0");
          return `${b.label} +${b.bonus} ${m}:${s}`;
        })
        .join(" · ");
    } else {
      boostEl.hidden = true;
      boostEl.textContent = "";
    }
  }
  syncWeatherStatus();
  refreshBattleHud();
  renderSkills();
  renderTabContent();
  syncDockQuickEat();
}

/** Topbar chip — shows merged zone labels so overlaps are obvious (Rain · Snow). */
function syncWeatherStatus() {
  const el = document.getElementById("weather-status");
  if (!el) return;
  const label = world?.getWeatherZoneLabel() ?? "";
  if (label) {
    el.hidden = false;
    el.textContent = label;
  } else {
    el.hidden = true;
    el.textContent = "";
  }
}

function syncPlayerVisual(opts?: { force?: boolean }) {
  if (!state || !world) return;
  const look = state.save.appearance ?? DEFAULT_APPEARANCE;
  world.setPlayerAppearance(look);
  world.setPlayerEquipment(state.save.equipment, opts);
  battleStage?.setEquipment(state.save.equipment, look);
}

function syncPetVisual() {
  if (!state || !world) return;
  const pet = state.followingPet();
  if (!pet) {
    world.setActivePetSpecies(null);
    if (battleOpen) {
      encounterFamiliarPick = null;
      battleStage?.setFamiliar({ petSpeciesId: null });
      const petName = document.getElementById("battle-pet-name");
      if (petName) petName.textContent = "Familiar";
    }
    syncPlayerVisual();
    return;
  }
  if (
    pet.speciesId === "dwarf_dragon" &&
    pet.form !== "sporb" &&
    pet.form !== "evolved" &&
    pet.form !== "spiky" &&
    pet.form !== "spliced" &&
    !pet.meta?.spliced
  ) {
    world.setActivePetSpecies(pet.speciesId, pet.color, pet.form ?? "orb");
    if (battleOpen) {
      const enc = encounterFamiliarPick ?? pickEncounterFamiliar(pet);
      encounterFamiliarPick = enc;
      battleStage?.setFamiliar({
        petSpeciesId: enc.speciesId,
        petColor: enc.color,
        petForm: enc.form,
        petRainbow: enc.rainbow,
        petRockBody: enc.rockBody,
        petMultiAura: enc.multiAura,
      });
      const petName = document.getElementById("battle-pet-name");
      if (petName) petName.textContent = enc.label ?? displayPetName(pet);
    }
    syncPlayerVisual();
    return;
  }
  const form =
    pet.meta?.spliced || pet.form === "spliced"
      ? "spliced"
      : pet.form === "spiky"
        ? "spiky"
        : pet.form === "evolved"
          ? "evolved"
          : pet.speciesId === "sporb" || pet.form === "sporb"
            ? "sporb"
            : familiarForm(pet.speciesId, pet.form);
  const rainbow =
    pet.traits.includes("rainbow") ||
    pet.traits.includes("aurora") ||
    pet.speciesId === "sparring_imp";
  const rockBody = familiarUsesRockBody(pet);
  world.setActivePetSpecies(
    pet.speciesId,
    pet.color ?? PET_SPECIES[pet.speciesId]?.color,
    form,
    pet.meta?.orbColors,
    rainbow,
    rockBody,
    pet.meta?.spliceCompanions?.length
      ? pet.meta.spliceCompanions
      : pet.meta?.spliceCompanion ?? null,
    pet.meta?.spliceOrbitPets ?? null
  );
  if (battleOpen) {
    const enc = encounterFamiliarPick ?? pickEncounterFamiliar(pet);
    encounterFamiliarPick = enc;
    battleStage?.setFamiliar({
      petSpeciesId: enc.speciesId,
      petColor: enc.color ?? PET_SPECIES[enc.speciesId]?.color,
      petForm: enc.form,
      petColors: enc.orbColors,
      petRainbow: enc.rainbow,
      petRockBody: enc.rockBody,
      petMultiAura: enc.multiAura,
    });
    const petName = document.getElementById("battle-pet-name");
    if (petName) petName.textContent = enc.label ?? displayPetName(pet);
  }
  syncPlayerVisual();
}

let lastMinimapDraw = 0;
function drawMinimap(force = false) {
  if (!minimap || !world) return;
  const now = performance.now();
  // Full redraw is pricey while running — graphics preset throttles on phones
  if (!force && now - lastMinimapDraw < graphicsProfile().minimapMs) return;
  lastMinimapDraw = now;
  const pos = world.getPlayerPos();
  const pet = state?.followingPet();
  const rainbow =
    pet &&
    (pet.speciesId === "sparring_imp" ||
      pet.traits.includes("rainbow") ||
      pet.traits.includes("aurora") ||
      PET_SPECIES[pet.speciesId]?.traits.includes("rainbow"))
      ? { x: pos.x - Math.sin(world.getPlayerFacing()) * 0.9, z: pos.z - Math.cos(world.getPlayerFacing()) * 0.9 }
      : undefined;
  minimap.draw(
    { x: pos.x, z: pos.z, rotY: world.getPlayerFacing(), camYaw: world.getCameraYaw() },
    world.nodesForMinimap(),
    { area: world.getAreaId(), rainbowPet: rainbow }
  );
}

/** Accrue wall-clock time spent in-world since last flush. */
let playSessionStartedAt = 0;

/** Playtime accrues quietly — does NOT dirty the save (was forcing a full PUT every 20s). */
let playtimeDirtySoft = false;
let lastPlaytimeForceSaveAt = 0;

function flushPlaytime() {
  if (!state || !playSessionStartedAt) return;
  const now = Date.now();
  const delta = Math.max(0, now - playSessionStartedAt);
  playSessionStartedAt = now;
  if (delta < 500) return;
  state.save.playtimeMs = Math.max(0, (state.save.playtimeMs ?? 0) + delta);
  if (!state.save.createdAt || state.save.createdAt <= 0) {
    state.save.createdAt = user?.createdAt && user.createdAt > 0 ? user.createdAt : now;
  }
  playtimeDirtySoft = true;
}

/** Force a playtime-only cloud save at most once per 5 minutes if nothing else changed. */
function shouldForcePlaytimeSave(): boolean {
  if (!playtimeDirtySoft) return false;
  const now = Date.now();
  if (now - lastPlaytimeForceSaveAt < 5 * 60_000) return false;
  lastPlaytimeForceSaveAt = now;
  playtimeDirtySoft = false;
  return true;
}

async function persist(force = false) {
  if (!state) return;
  if (guestDemoExpired(state.save)) {
    openGuestClaimModal(true);
    return;
  }
  flushPlaytime();
  if (!force && !state.dirty && !shouldForcePlaytimeSave()) return;
  state.save.position = world?.getPlayerPos() ?? state.save.position;
  if (world) state.save.area = world.getAreaId();
  try {
    await api.saveCharacter(state.save);
    state.dirty = false;
    playtimeDirtySoft = false;
    if (force) pushLog("Progress saved.");
  } catch (e) {
    const msg = (e as Error).message || "";
    // Session wiped by another login — bounce out (handler may already be firing)
    if (/unauthor/i.test(msg) || /401/.test(msg) || /already logged in/i.test(msg)) {
      state.dirty = false;
      handleSessionTaken("Account is already logged in");
      return;
    }
    if (/guest_expired|demo ended|create a username/i.test(msg)) {
      state.dirty = false;
      openGuestClaimModal(true);
      return;
    }
    pushLog(`Save failed: ${msg}`);
  }
}

function doInteract(node: WorldNode) {
  if (!state || !world || !session) return;
  interact(node, state, world, session);
  syncPetVisual();
  renderHud();
}

function openFamiliarCollectionLog() {
  if (!state) return;
  const owned = state.save.pets;
  const bySpecies = new Map<string, typeof owned>();
  for (const p of owned) {
    const list = bySpecies.get(p.speciesId) ?? [];
    list.push(p);
    bySpecies.set(p.speciesId, list);
  }
  // Spliced hybrids keep a parent speciesId — still count toward the Sporb log row.
  const splicePets = owned.filter(
    (p) =>
      p.speciesId === "sporb" ||
      p.form === "sporb" ||
      p.form === "spliced" ||
      !!p.meta?.spliced
  );
  const rows = COLLECTION_SPECIES_ORDER.map((sid) => {
    const sp = PET_SPECIES[sid];
    if (!sp) return "";
    const pets = sid === "sporb" ? splicePets : bySpecies.get(sid) ?? [];
    const caught = pets.length > 0;
    const forms = new Set(
      pets.map((p) => {
        if (p.form === "spliced" || p.meta?.spliced) return "spliced";
        if (p.form === "sporb" || p.speciesId === "sporb") return "sporb";
        return p.form ?? familiarForm(sid);
      })
    );
    const baseForm = sp.form;
    type CollStage = { id: FamiliarForm; label: string };
    const stages: CollStage[] =
      sid === "sporb"
        ? [
            { id: "sporb", label: "Sporb" },
            { id: "spliced", label: "Spliced" },
          ]
        : [
            { id: baseForm, label: baseForm === "sprite" ? "Sprite" : "Orb" },
            { id: "evolved", label: "Evolved" },
            { id: "spiky", label: "Spiky" },
          ];
    const stageHtml = stages
      .map((st) => {
        const has = forms.has(st.id) || (st.id === baseForm && caught);
        const portraitForm: FamiliarForm =
          st.id === "orb" || st.id === "sprite" ? baseForm : st.id;
        return `<span class="coll-stage ${has ? "have" : "miss"}" title="${st.label}">${
          has ? `<img src="${familiarPortraitSrc(sid, portraitForm)}" alt="" />` : "·"
        }<em>${st.label}</em></span>`;
      })
      .join("");
    const el = sp.element ? ELEMENT_LABEL[sp.element] : "—";
    const shard = sp.element ? ELEMENT_SHARD[sp.element] : "orb_shard";
    const obtained = escapeHtml(sp.obtainedBy);
    return `<div class="coll-row ${caught ? "caught" : "locked"}">
      <img class="coll-portrait ${caught ? "" : "dim"}" src="${familiarPortraitSrc(sid, baseForm)}" alt="" />
      <div class="coll-body">
        <strong>${caught ? escapeHtml(sp.name) : "???"}</strong>
        <span class="muted">${caught ? `${el} · ${sp.rarity}` : "Not caught yet"}</span>
        <span class="muted coll-obtained">Obtained by: ${obtained}</span>
        <div class="coll-stages">${stageHtml}</div>
        ${caught ? `<span class="muted coll-shard">Levels with ${itemName(shard)}</span>` : ""}
      </div>
    </div>`;
  }).join("");
  openModal(
    "Familiar collection",
    `<p class="muted" style="margin:0 0 10px">Every orb / sprite in order. Obtained-by is always shown. Caught entries also show form progress.</p>
     <div class="coll-log">${rows}</div>`,
    "panel"
  );
}

/** Starter Path / tutorial UI retired — keep stubs so old session hooks stay quiet. */
function showTutorialOverlay() {
  if (!state) return;
  state.save.tutorialDone = true;
  state.save.starterMakeoverDone = true;
  state.save.starterGuideTalked = true;
  state.save.starterSwordTaken = true;
  state.save.starterOrbTaken = true;
  state.save.starterExitTouched = true;
  if (state.save.area === "starter_path") {
    state.save.area = "start";
    state.save.position = { x: 0, y: 0, z: 0.8 };
  }
}

function openStarterPathDefeatUi() {
  if (!state) return;
  state.save.pets = state.save.pets.filter((p) => p.name !== "Trial Orb");
  state.save.tutorialDone = true;
  state.save.area = "start";
  state.save.position = { x: 0, y: 0, z: 0.8 };
  state.mark();
  closeModal();
  pushLog("Welcome to the gaslit city.");
  renderHud();
  void persist(true);
}

/** One-shot: anyone still on the buggy Starter Path / unfinished tutorial → town + kit. */
function migrateOffStarterTutorial() {
  if (!state) return;
  const save = state.save;
  const wasOnPath = save.area === "starter_path" || world?.getAreaId() === "starter_path";
  const stuck =
    wasOnPath || save.tutorialDone === false || save.starterMakeoverDone === false;
  save.tutorialDone = true;
  save.starterMakeoverDone = true;
  save.starterGuideTalked = true;
  save.starterSwordTaken = true;
  save.starterOrbTaken = true;
  save.starterExitTouched = true;
  if (wasOnPath) {
    save.area = "start";
    save.position = { x: 0, y: 0, z: 0.8 };
    world?.enterArea("start", { x: 0, z: 0.8 });
  }
  if (!stuck) return;
  void import("./content/starter-path").then(({ STARTER_KIT, STARTER_KIT_GOLD }) => {
    if (!state) return;
    const inv = state.save.inventory ?? [];
    const hasAxe = inv.some((s) => s && s.itemId === "bronze_axe");
    if (!hasAxe) {
      for (const row of STARTER_KIT) state.addItem(row.itemId, row.qty);
      if ((state.save.gold ?? 0) < STARTER_KIT_GOLD) {
        state.save.gold = Math.max(state.save.gold ?? 0, STARTER_KIT_GOLD);
      }
    }
    state.save.pets = state.save.pets.filter((p) => p.name !== "Trial Orb");
    state.mark();
    pushLog("Tutorial retired — you're in town with a starter kit.");
    renderHud();
  });
}

function ensureWorldLoadingOverlay(): HTMLElement {
  let el = document.getElementById("world-loading-overlay");
  if (!el) {
    el = document.createElement("div");
    el.id = "world-loading-overlay";
    el.className = "world-loading-overlay";
    el.hidden = true;
    el.innerHTML = `<p class="world-loading-title">Loading world…</p><p class="world-loading-sub" id="world-loading-sub"></p>`;
    document.body.appendChild(el);
  }
  return el;
}

function showWorldLoading(title: string, sub = "") {
  const el = ensureWorldLoadingOverlay();
  const titleEl = el.querySelector(".world-loading-title");
  const subEl = el.querySelector("#world-loading-sub");
  if (titleEl) titleEl.textContent = title;
  if (subEl) subEl.textContent = sub;
  el.hidden = false;
  el.style.display = "flex";
  el.style.pointerEvents = "auto";
  el.style.visibility = "visible";
  el.removeAttribute("aria-hidden");
}

function hideWorldLoading() {
  const el = document.getElementById("world-loading-overlay");
  if (!el) return;
  el.hidden = true;
  el.style.display = "none";
  el.style.pointerEvents = "none";
  el.style.visibility = "hidden";
  el.setAttribute("aria-hidden", "true");
}

async function claimSilverPaidReturn() {
  const params = new URLSearchParams(location.search);
  if (params.get("silver_paid") !== "1") return;
  let gotFurni = false;
  try {
    for (let i = 0; i < 6; i++) {
      const { save } = await api.loadCharacter();
      if (state) {
        const beforeInv = JSON.stringify(state.save.home?.inventory || []);
        state.save.silver = Math.max(0, Math.floor(Number(save.silver) || 0));
        state.save.home = save.home ?? state.save.home;
        const afterInv = JSON.stringify(state.save.home?.inventory || []);
        gotFurni = beforeInv !== afterInv || i === 5;
        if (gotFurni) {
          pushLog("Thank you for your purchase — check your furniture inventory!");
          renderHud();
          break;
        }
      }
      await new Promise((r) => setTimeout(r, 700));
    }
  } catch {
    /* ignore */
  }
  openModal(
    "Thank you!",
    `<p style="margin:0 0 10px">Thank you for your purchase — check your <strong>furniture inventory</strong>!</p>
     <p class="muted" style="margin:0 0 12px">Your silver coin pack is there to <strong>redeem</strong>, <strong>trade</strong> (move to inventory), or <strong>place</strong> in your home.</p>
     <div class="modal-actions"><button type="button" class="primary" id="silver-thanks-ok">Got it</button></div>`,
    "panel"
  );
  document.getElementById("silver-thanks-ok")?.addEventListener("click", () => closeModal());
  params.delete("silver_paid");
  params.delete("session_id");
  params.delete("silver_cancel");
  const next = `${location.pathname}${params.toString() ? `?${params}` : ""}${location.hash}`;
  history.replaceState({}, "", next);
}

async function enterWorld(u: AuthUser, save: CharacterSave) {
  if (enterWorldLock) {
    await enterWorldLock.catch(() => undefined);
    if (gameEl.classList.contains("active") && user && world) return;
  }
  let releaseLock!: () => void;
  enterWorldLock = new Promise<void>((r) => {
    releaseLock = r;
  });
  try {
    await enterWorldInner(u, save);
    void claimSilverPaidReturn();
  } catch (err) {
    console.error("enterWorld failed", err);
    hideWorldLoading();
    world = null;
    const viewport = document.getElementById("viewport");
    if (viewport) viewport.innerHTML = "";
    gameEl.classList.remove("active");
    authEl.style.display = "";
    const msg = err instanceof Error ? err.message : "Could not load the world.";
    authError.textContent = msg || "Could not load the world.";
    throw err;
  } finally {
    releaseLock();
    enterWorldLock = null;
  }
}

async function enterWorldInner(u: AuthUser, save: CharacterSave) {
  // Mobile order: login done → one Continue gate → THEN loading curtain.
  // Never leave the loading overlay up during the fullscreen gate (it blocks taps + click-to-move).
  hideWorldLoading();
  document.querySelectorAll(".fullscreen-gate").forEach((el) => {
    if (!fsPromptActive) el.remove();
  });
  await promptMobileFullscreen().catch(() => true);
  if (wantsMobileShell()) applyMobileFullscreenShell();
  showWorldLoading("Loading world…", "Preparing Gaslamp…");
  const loadStarted = performance.now();
  stopAuthScenes();
  stopAuthOnlinePoll();
  stopAuthHiscoresPoll();
  void kickMusicAfterSpawn();
  user = u;
  setChroniclerAuthUser(u);
  syncInboxBadge();
  authEl.style.display = "none";
  gameEl.classList.add("active");
  setLivePlayerCount(1);
  claimMembershipWeeklyIfDue();
  syncAdsUi();
  syncMobileCamChrome();
  startGuestDemoTimer();
  if (guestDemoExpired(save)) {
    window.setTimeout(() => openGuestClaimModal(true), 400);
  }
  // Force a layout pass so mobile canvas isn't 0×0 / stretched after shell apply
  window.setTimeout(() => {
    try {
      world?.resize();
    } catch {
      /* ignore */
    }
  }, 50);
  window.setTimeout(() => {
    try {
      world?.resize();
    } catch {
      /* ignore */
    }
  }, 400);
  const zoomIn = document.getElementById("cam-zoom-in");
  const zoomOut = document.getElementById("cam-zoom-out");
  if (zoomIn && !(zoomIn as HTMLButtonElement).dataset.bound) {
    (zoomIn as HTMLButtonElement).dataset.bound = "1";
    zoomIn.addEventListener("click", () => world?.adjustCamZoom(-2.2));
    zoomOut?.addEventListener("click", () => world?.adjustCamZoom(2.2));
  }
  const rotBtn = document.getElementById("cam-rotate");
  if (rotBtn && !(rotBtn as HTMLButtonElement).dataset.bound) {
    (rotBtn as HTMLButtonElement).dataset.bound = "1";
    // Hold + drag on ⟳ to orbit the camera (not a second fullscreen popup)
    let rotDragging = false;
    let rotPointerId: number | null = null;
    let rotLastX = 0;
    let rotLastY = 0;
    const onRotMove = (e: PointerEvent) => {
      if (!rotDragging || (rotPointerId != null && e.pointerId !== rotPointerId)) return;
      e.preventDefault();
      const dx = e.clientX - rotLastX;
      const dy = e.clientY - rotLastY;
      rotLastX = e.clientX;
      rotLastY = e.clientY;
      world?.nudgeCamOrbit(dx, dy);
    };
    const endRot = (e: PointerEvent) => {
      if (!rotDragging) return;
      if (rotPointerId != null && e.pointerId !== rotPointerId) return;
      rotDragging = false;
      rotPointerId = null;
      rotBtn.classList.remove("holding");
      window.removeEventListener("pointermove", onRotMove, true);
      window.removeEventListener("pointerup", endRot, true);
      window.removeEventListener("pointercancel", endRot, true);
      try {
        (rotBtn as HTMLElement).releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    rotBtn.addEventListener(
      "pointerdown",
      (e) => {
        // Arrange mode: let the parent #mobile-rotate handle drag-to-reposition
        if (document.body.classList.contains("ui-arrange")) return;
        e.preventDefault();
        e.stopPropagation();
        rotDragging = true;
        rotPointerId = e.pointerId;
        rotLastX = e.clientX;
        rotLastY = e.clientY;
        rotBtn.classList.add("holding");
        window.addEventListener("pointermove", onRotMove, { capture: true, passive: false });
        window.addEventListener("pointerup", endRot, { capture: true });
        window.addEventListener("pointercancel", endRot, { capture: true });
        try {
          (rotBtn as HTMLElement).setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
      },
      { passive: false }
    );
    // Double-tap still re-asserts mobile shell for Safari landscape
    rotBtn.addEventListener("dblclick", (e) => {
      e.preventDefault();
      void requestMobileRotateFullscreen();
    });
  }
  // Wipe leftover mobile arrange offsets on desktop so they can't block click-to-move
  try {
    (window as unknown as { __vaSyncUiLayout?: () => void }).__vaSyncUiLayout?.();
  } catch {
    /* ignore */
  }
  document.getElementById("user-label")!.textContent = u.username;
  // Restore selected track
  const sel = save.selectedTrack;
  if (sel && isMusicTrackId(sel)) setMusicTrack(sel);
  syncChatChrome();

  // Session world choice wins for this login
  save.mapMode = authMapMode;
  // Seed account / character clocks for Silas the Chronicler
  if (!save.createdAt || save.createdAt <= 0) {
    save.createdAt = u.createdAt && u.createdAt > 0 ? u.createdAt : Date.now();
  }
  if (save.playtimeMs == null || !Number.isFinite(save.playtimeMs)) save.playtimeMs = 0;
  playSessionStartedAt = Date.now();

  // Parallel: weapon grips + World 1 map — build the hub once with the real layout
  showWorldLoading("Loading world…", "Fetching World 1 map…");
  let prefetchedLayout: MapLayout | null = null;
  {
    const [wpSettled, layoutSettled] = await Promise.allSettled([
      api.fetchWeaponPoses(),
      api.fetchWorldLayout(),
    ]);
    if (wpSettled.status === "fulfilled") {
      const wp = wpSettled.value;
      if (wp.poses && Object.keys(wp.poses).length) {
        mergePublishedWeaponPoses(wp.poses);
      }
    }
    if (layoutSettled.status === "fulfilled") {
      const res = layoutSettled.value;
      if (res.layout && typeof res.layout === "object") {
        const layout = { ...(res.layout as MapLayout) };
        if (layout.version === 1 || layout.version === 2) {
          const publishedAt = Number(res.updatedAt) || Number(layout.updatedAt) || 0;
          if (publishedAt) layout.updatedAt = publishedAt;
          prefetchedLayout = layout;
          saveLayoutToStorage(layout, authMapMode === "player" ? "player" : "dev");
        }
      }
    }
    if (!prefetchedLayout) {
      prefetchedLayout =
        loadLayoutFromStorage(authMapMode === "player" ? "player" : "dev") ??
        loadLayoutFromStorage("player");
    }
  }

  // Admin Enter on ::aniweapon / ::weapon pushes to the server so grips stick for every player
  setWeaponPosePersistHandler((poses, key) => {
    if (authMapMode !== "dev") return;
    void api
      .publishWeaponPoses(poses, DEV_GATE_KEY)
      .then(() => pushLog(`Weapon pose published (${key}) — live for all players.`))
      .catch((err) => pushLog(`Weapon pose publish failed: ${(err as Error).message}`));
  });

  const grantedOrbits = grantRussellRareOrbitPets(save, u.username);
  state = new GameState(save, pushLog);
  // Auto-assign recommended graphics for this device on login.
  // v15: re-assert Auto after the potato-render / flat-tree emergency cuts + 30fps cap removal.
  {
    try {
      if (!localStorage.getItem("va_gq_auto_v15")) {
        state.save.graphicsQuality = "auto";
        state.save.fpsCap = "auto";
        localStorage.setItem("va_gq_auto_v15", "1");
        localStorage.setItem("va_gq_auto_v14", "1");
        localStorage.setItem("va_gq_auto_v13", "1");
        localStorage.setItem("va_gq_auto_v12", "1");
        localStorage.setItem("va_gq_auto_v11", "1");
        localStorage.setItem("va_gq_auto_v10", "1");
        localStorage.setItem("va_gq_auto_v9", "1");
        localStorage.setItem("va_gq_auto_v8", "1");
        localStorage.setItem("va_gq_auto_v7", "1");
        state.mark();
      }
    } catch {
      /* private mode */
    }
    const pref = normalizeGraphicsQuality(state.save.graphicsQuality ?? "auto");
    state.save.graphicsQuality = pref;
    setGraphicsQualityPref(pref);
    const fps = normalizeFpsCapPref(state.save.fpsCap ?? "auto");
    state.save.fpsCap = fps;
    setFpsCapPref(fps);
  }
  // Backfill Collection Log from current bag / bank / worn
  {
    let filled = false;
    const mark = (id: string | null | undefined) => {
      if (id && state!.markCollection(id)) filled = true;
    };
    for (const s of state.ensureInv()) if (s) mark(s.itemId);
    for (const s of state.ensureBank()) if (s) mark(s.itemId);
    for (const id of Object.values(state.save.equipment)) mark(id);
    if (filled) state.mark();
  }
  if (grantedOrbits) {
    state.mark();
    pushLog(
      "Russell grant: orbit pets + Menagerie ×100 + Collector Cape (Gold) — Menagerie is following."
    );
  }
  lastHudGold = save.gold;
  state.onXp = (skill, base, bonus) => spawnXpDrop(skill, base, bonus ?? 0);
  state.onLevelUp = (skill, level) => {
    sfx.levelUp();
    flashSkill = skill;
    flashUntil = performance.now() + 8000;
    skillFlash.hidden = false;
    skillFlash.textContent = `▲ ${SKILL_LABELS[skill]} ${level}`;
    const row = tabPanel.querySelector(`[data-skill="${skill}"]`) as HTMLElement | null;
    if (row) {
      const r = row.getBoundingClientRect();
      skillFlash.style.left = `${r.right + 6}px`;
      skillFlash.style.top = `${r.top}px`;
    }
    skillFlash.onclick = () => {
      openSkillInfo(skill);
      flashSkill = null;
      skillFlash.hidden = true;
    };
    levelCongrats.hidden = true;
    levelCongrats.classList.remove("go");
    spawnLevelDrop(skill, level);
    pushLog(`Congratulations — you levelled ${SKILL_LABELS[skill]} to ${level}!`);
    world?.playLevelUpCelebration(skill);
    renderHud();
  };

  const viewport = document.getElementById("viewport")!;
  viewport.innerHTML = "";
  showWorldLoading("Loading world…", "Building hub…");
  world = new World3D(viewport, {
    mapMode: authMapMode,
    layout: prefetchedLayout,
  });
  world.applyGraphicsQuality();
  // Mode already set in constructor — only respawns if Admin↔Player actually flips
  world.setMapMode(authMapMode);
  world.onAreaEntered = (area, template) => {
    unlockAreaMusic(template);
    if (state) {
      state.save.area = area;
      state.mark();
      handleAreaQuestVisit(template, state);
    }
  };
  // Restore last area + spot (restarts / reloads — not forced to town spawn)
  {
    let area = String(save.area ?? "start").trim() || "start";
    let px = Number(save.position?.x) || 0;
    let pz = Number(save.position?.z) || 0;
    if (area === "unreal_frontier" || area.startsWith("unreal_")) {
      area = "start";
      px = Number(save.position?.x) || 0;
      pz = Number(save.position?.z) || 0;
      save.area = "start";
      save.position = { x: px, y: 0, z: pz };
    }
    if (isPlayerHomeArea(area)) {
      const home = asHome(save.home);
      if (home) {
        try {
          world.enterPlayerHome(area as import("./content/world").AreaId, home, { owner: true });
          world.setPlayerPosition(px, pz);
        } catch {
          world.setPlayerPosition(px, pz);
        }
      } else {
        area = "start";
        world.setPlayerPosition(px, pz);
      }
    } else if (area !== "start") {
      try {
        world.enterArea(area as import("./content/world").AreaId, { x: px, z: pz });
      } catch {
        world.setPlayerPosition(px, pz);
      }
    } else {
      world.setPlayerPosition(px, pz);
    }
  }
  world.setPlayerAppearance(save.appearance ?? DEFAULT_APPEARANCE);
  world.setPlayerEquipment(save.equipment);
  // KayKit GLBs finish async — re-stamp gear once after a beat so login never shows layered skins
  window.setTimeout(() => {
    if (!world || !state) return;
    world.setPlayerEquipment(state.save.equipment);
  }, 400);
  world.syncGroundItems(state.save.groundItems);
  syncPetVisual();

  const mapHost = document.getElementById("minimap-host");
  if (mapHost) {
    mapHost.innerHTML = "";
    minimap = new Minimap(mapHost);
    minimap.adminTeleportEnabled = isGameAdmin(user?.username) || state?.save.mapMode === "dev";
    minimap.onAdminGridTeleport = ({ cellLabel, x, z }) => {
      const w = world;
      if (!w || !minimap?.adminTeleportEnabled) return;
      if (w.getAreaId() !== "start") w.enterArea("start", { x, z });
      else {
        w.player.position.x = x;
        w.player.position.z = z;
      }
      presence?.sendPose(buildPresencePose());
      pushLog(`Admin teleport → ${cellLabel} (${x.toFixed(0)}, ${z.toFixed(0)}).`);
      minimap?.closeLargeView();
      renderHud();
    };
    setDuelForfeitHandler(() => {
      pvp?.forfeit();
      renderHud();
    });
    // Only one Walk/Run control — strip duplicates from prior enterWorld
    document.querySelectorAll(".run-row").forEach((el) => el.remove());
    const runRow = document.createElement("div");
    runRow.className = "run-row";
    const runBtn = document.createElement("button");
    runBtn.type = "button";
    runBtn.id = "run-toggle";
    runBtn.className = "run-toggle";
    runBtn.textContent = "Walk";
    runBtn.title = "Toggle walk / run (hold Shift to sprint)";
    runBtn.dataset.latched = "0";
    const syncRunBtn = (on: boolean) => {
      runBtn.textContent = on ? "Run" : "Walk";
      runBtn.classList.toggle("on", on);
    };
    runBtn.addEventListener("click", () => {
      if (!world) return;
      const on = world.toggleRunning();
      runBtn.dataset.latched = on ? "1" : "0";
      syncRunBtn(on);
    });
    const updateCd = document.createElement("span");
    updateCd.id = "world-update-countdown";
    updateCd.className = "world-update-cd";
    updateCd.hidden = true;
    updateCd.title = "World update countdown";
    runRow.appendChild(runBtn);
    runRow.appendChild(updateCd);
    ensureClientUpdateChipEl();
    syncClientUpdateChip();
    // Sit under Settings on the right dock (not under the minimap)
    const tabBar = document.getElementById("tab-bar");
    if (tabBar) tabBar.appendChild(runRow);
    else mapHost.appendChild(runRow);
    startClientReleasePolling();
    window.addEventListener("keydown", (e) => {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        world?.setRunning(true);
        syncRunBtn(true);
      }
    });
    window.addEventListener("keyup", (e) => {
      if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
        const preferRun = runBtn.dataset.latched === "1";
        world?.setRunning(preferRun);
        syncRunBtn(preferRun);
      }
    });
    drawMinimap();
  }

  setOpenShopHandler((which) => openShopUi(which));
  setIntroSplatHandler((pos, text, kind) =>
    spawnSplat(pos, text, (kind === "hurt" ? "hurt" : "melee") as "hurt" | "melee")
  );
  setOpenBankHandler(() => openBankUi());
  setOpenDepositHandler(() => openDepositUi());
  setOpenCraftHandler(() => openCraftUi());
  setOpenCookHandler(() => openCookUi());
  setOpenSmeltHandler(() => openSmeltUi());
  setOpenKnifeHandler(() => openKnifeUi());
  setOpenEvolveHandler(() => openEvolveCrystalUi());
  setOpenSpliceHandler(() => openSpliceUi());
  setOpenAltarHandler(() => openAltarUi());
  setOpenFarmPatchHandler((node) => openFarmPatchUi(node));
  setOpenAdventHandler(() => openAdventCalendarUi());
  setOpenHousingDoorHandler((st, w) => openHousingDoorUi(st, w));
  maybeResetAdventClaims(true);
  world.setFarmPatchState(state.save.farmPatches);
  setOnFamiliarBagped(() => {
    syncPetVisual();
    renderHud();
  });
  setHousingUiBridge({
    openModal,
    closeModal,
    getSelfName: () => user?.username ?? "Homeowner",
    getSelfId: () => presence?.getSelfId() || session?.selfPlayerId || user?.id || null,
    onEnteredHome: () => {
      if (!state || !world) return;
      state.save.area = world.areaId;
      const p = world.player.position;
      state.save.position = { x: p.x, y: 0, z: p.z };
      state.mark();
      presence?.sendPose(buildPresencePose());
    },
    visitLookup: (name) => {
      const q = name.trim().toLowerCase();
      if (!q) return null;
      for (const e of remoteHomeDirectory.values()) {
        if (e.name.toLowerCase() === q) return { id: e.id, name: e.name };
      }
      if (!world) return null;
      for (const remote of world.listRemotePlayersInArea()) {
        if (String(remote.username || "").toLowerCase() === q) {
          return { id: remote.id, name: remote.username };
        }
      }
      return null;
    },
    listHouseDirectory: () => {
      const selfId = presence?.getSelfId() || user?.id || "";
      const out = [...remoteHomeDirectory.values()].map((e) => ({
        ...e,
        isSelf: e.id === selfId,
        online: true,
      }));
      return out;
    },
    requestVisitHome: (ownerId, ownerName) => {
      if (!presence) {
        pushLog("Not connected to the world — try again in a moment.");
        return;
      }
      pushLog(`Requesting visit to ${ownerName}'s house…`);
      presence.sendHomeVisitReq(ownerId);
    },
    inCombatCheck: () => !!(session?.inFight?.() || combatBlocksLogout()),
    isFriendName: (name) =>
      !!(state?.save.friends ?? []).some((f) => f.username.toLowerCase() === name.toLowerCase()),
  });
  setFurniturePlaceBridge({
    getState: () => state,
    getWorld: () => world,
    log: (msg) => pushLog(msg),
    onReturnToBag: () => {
      if (state && world) openFurnitureBagUi(state, world);
    },
  });
  setCasinoUiBridge({
    openModal,
    closeModal,
    pushLog,
    renderHud,
    escapeHtml,
    casinoToast: spawnCasinoToast,
  });
  setLotteryUiBridge({
    openModal,
    closeModal,
    pushLog,
    renderHud,
    escapeHtml,
  });
  if (world) {
    world.syncPlayerSavePos = () => {
      if (!state || !world) return;
      const p = world.getPlayerPos();
      state.save.position = { x: p.x, y: 0, z: p.z };
      state.mark();
    };
    world.onHomeDiceRolled = (_placedId, face) => {
      pushLog(`Dice landed on ${face}.`);
    };
    world.onHomeFurniUse = (placedId, itemId) => {
      if (!state || !world) return;
      const selfId = presence?.getSelfId() || user?.id || "local";
      const ownArea = homeAreaIdForOwner(selfId);
      const isOwner = world.getAreaId() === ownArea;
      if (isHopTileItem(itemId)) {
        if (!world.tryHopOntoTile(placedId)) {
          pushLog("Move within 1–2 tiles of the Jump Tile to hop up.");
        }
        return;
      }
      if (isBookMapRareItem(itemId)) {
        enterBookIsland(state, world, placedId);
        return;
      }
      if (isSilverCoinItem(itemId)) {
        if (!isOwner) {
          pushLog("Unfortunately not!", "deny");
          return;
        }
        const home = asHome(state.save.home);
        if (!home) return;
        const placed = home.placed.find((p) => p.id === placedId);
        if (!placed) return;
        const redeem = silverCoinRedeem(placed.itemId);
        const name = ITEMS[placed.itemId]?.name ?? placed.itemId;
        openModal(
          name,
          `<p class="muted" style="margin:0 0 12px">Convert this placed stack back to <strong>◉${redeem}</strong> silver?</p>
           <div class="modal-actions"><button type="button" class="primary" id="silver-placed-convert">Convert ◉${redeem}</button></div>`,
          "panel"
        );
        document.getElementById("silver-placed-convert")?.addEventListener("click", () => {
          if (!state || !world) return;
          const h = asHome(state.save.home);
          if (!h) return;
          const i = h.placed.findIndex((p) => p.id === placedId);
          if (i < 0) return;
          h.placed.splice(i, 1);
          world.removeHomeFurniture(placedId);
          state.addSilver(redeem);
          state.mark();
          sfx.coin();
          state.log(`Converted ${name} → ◉${redeem} silver.`);
          closeModal();
          renderHud();
        });
        return;
      }
      interactHomeChest(state, world, placedId, { isOwner });
      renderHud();
    };
  }
  setOpenHatchHandler((opts) => {
    if (!hatchStage) hatchStage = new HatchStage();
    hatchStage.play({
      name: opts.name,
      colorHex: opts.colorHex,
      colorName: opts.colorName,
      speciesId: opts.speciesId,
      onDone: () => {
        opts.onDone?.();
        syncPetVisual();
        renderHud();
      },
    });
  });
  setOpenDialogueHandler((opts) => openDialogueUi(opts));
  setOpenMakeoverHandler(() => openMakeoverUi());

  session = new GameSession(state, world);
  state.getAreaXpMultiplier = () => world?.playerXpMultiplier() ?? 1;
  world.distanceEngage = () => !!session?.wantsDistanceCombat();
  world.combatMoveAllowed = () => !!session?.openWorldMagic;
  world.onCombatLeash = () => session?.breakCombatLeash();
  world.onCombatTargetCleared = (prev, next) => session?.onWorldCombatTargetCleared(prev, next);
  world.movementBlocked = () => {
    if (world?.isAltarRefining()) return true;
    if (world?.isHomeTeleporting()) return true;
    const d = pvp?.duel;
    if (d?.phase !== "active") return false;
    return !d.rules.movement || d.rules.mode === "encounter";
  };
  session.onPlayerSwing = (style = "melee") => {
    world?.playAttackSwing(style);
    battleStage?.playAttack(style);
  };
  session.onWeaponSpecial = ({ target, weaponId }) => {
    world?.playWeaponSpecial(target, weaponId);
    battleStage?.playWeaponSpecial(target, weaponId);
  };
  session.onFoodCombatDelay = () => {
    if (!session) return;
    // Reset PVP swing clock the same way as a weapon attack
    pvpNextHitAt = performance.now() + Math.max(1, session.weaponTicks()) * 600;
  };
  session.onPlayerBlock = (hit = false) => {
    world?.playBlock(hit);
    battleStage?.playBlock(hit);
  };
  session.onEnemySwing = () => {
    const tid = session?.getCombatTargetId();
    world?.playEnemyAttackSwing(tid);
    battleStage?.playEnemyAttack();
  };
  session.selfPlayerId = presence?.getSelfId() ?? null;
  session.onLootSpawn = (drop) => {
    presence?.sendLoot({ type: "loot_spawn", drop });
  };
  session.onMobKillClaim = (nodeId, area) => {
    presence?.sendLoot({ type: "mob_kill_claim", nodeId, area });
  };
  session.onLootGone = (id) => {
    presence?.sendLoot({ type: "loot_gone", id });
  };
  session.onSilverCoinUse = (itemId) => openSilverCoinUi(itemId);
  session.onBookMapRareUse = (itemId) => openBookMapRareUi(itemId);
  session.onDiceUse = () => {
    if (state) openDiceRollUi(state);
  };
  session.onMobHitBroadcast = (nodeId, damage, area) => {
    presence?.sendLoot({ type: "mob_hit", nodeId, area, damage, fromId: session?.selfPlayerId ?? "" });
  };
  session.onEncounterClaim = (nodeId, area) => {
    const selfId = session?.selfPlayerId ?? presence?.getSelfId() ?? "";
    if (selfId) encounterLocks.set(nodeId, selfId);
    presence?.sendLoot({ type: "encounter_claim", nodeId, area, fromId: selfId });
  };
  session.onEncounterRelease = (nodeId) => {
    const selfId = session?.selfPlayerId ?? presence?.getSelfId() ?? "";
    if (encounterLocks.get(nodeId) === selfId) encounterLocks.delete(nodeId);
    presence?.sendLoot({ type: "encounter_release", nodeId, fromId: selfId });
  };
  session.isEncounterLocked = (nodeId) => {
    const selfId = session?.selfPlayerId ?? presence?.getSelfId() ?? "";
    const holder = encounterLocks.get(nodeId);
    return !!holder && holder !== selfId;
  };
  session.onBattlePlayerDeath = () => {
    battleStage?.playPlayerDeathDisperse();
  };
  session.onStarterPathDefeat = () => {
    openStarterPathDefeatUi();
  };
  session.onBattleEnemyDeath = (colors) => {
    battleStage?.playEnemyDeathDisperse(colors);
  };
  session.onSplat = spawnSplat;
  session.onSpellFx = playSpellFx;
  session.onProjectile = (kind, meta) => {
    if (battleOpen) {
      battleStage?.launch(kind, meta);
      return;
    }
    const tid = session?.getCombatTargetId();
    if (tid && world) world.launchProjectile(kind, tid, meta);
  };
  session.onEnemyShot = (kind) => {
    if (battleOpen) {
      battleStage?.launchFromEnemy(kind);
      return;
    }
    const tid = session?.getCombatTargetId();
    if (tid && world) world.launchEnemyProjectile(tid, kind);
  };
  session.onFamiliarBlast = (colorHex, element, opts) => {
    if (battleOpen) {
      const ms =
        opts?.ms ?? familiarBlastVisualMs(opts?.form, opts?.rainbow);
      battleStage?.playFamiliarBlast(colorHex, ms, element, {
        form: opts?.form,
        fromBody: opts?.fromBody,
        rainbow: opts?.rainbow,
      });
    }
  };
  session.onUi = () => renderHud();
  session.onBattleOpen = (node) => openBattle(node);
  session.onBattleClose = () => {
    closeBattle();
    checkPendingLogout();
  };
  session.onOrbChoiceClear = () => {
    clearOrbChoiceUiTimer();
    orbChoiceNodeId = null;
    if (modalRoot.querySelector(".orb-choice-card")) {
      modalRoot.innerHTML = "";
      uiAnchor = null;
      focusChatIfIdle();
    }
  };
  session.onOrbChoice = ({ nodeId, label, speciesId, seconds }) => {
    clearOrbChoiceUiTimer();
    orbChoiceNodeId = nodeId;
    const sp = PET_SPECIES[speciesId];
    const portrait = familiarPortraitSrc(speciesId, sp?.form);
    const tint = sp?.color != null ? `#${(sp.color & 0xffffff).toString(16).padStart(6, "0")}` : "#f6e27a";
    let left = Math.max(1, Math.floor(seconds));
    modalRoot.innerHTML = `<div class="modal-backdrop" id="modal-backdrop"><div class="modal-card orb-choice-card">
      <div class="modal-head"><h2>Orb coalesces!</h2><button type="button" id="modal-close" title="Keep">✕</button></div>
      <div class="modal-body">
        <div class="orb-choice-layout">
          <div class="orb-choice-copy">
            <p class="muted">A <strong>${escapeHtml(label)}</strong> forms from the foe.</p>
            <p>Keep it as a familiar, or fight a tougher orb (~2×). If you don't Fight, it is kept automatically.</p>
            <p class="orb-choice-timer" id="orb-choice-timer">Auto-keep in <strong>${left}s</strong></p>
            <div class="row gap orb-choice-actions">
              <button type="button" class="primary" id="orb-keep">Keep</button>
              <button type="button" id="orb-fight">Fight</button>
            </div>
          </div>
          <div class="orb-choice-preview" style="--orb-tint:${tint}">
            <img class="orb-choice-art" src="${escapeHtml(portrait)}" alt="" />
            <span class="orb-choice-name">${escapeHtml(label)}</span>
          </div>
        </div>
      </div>
    </div></div>`;
    const pos = world?.getPlayerPos();
    uiAnchor = pos ? { x: pos.x, z: pos.z } : null;
    const doKeep = () => {
      session?.chooseOrbKeep(nodeId);
      renderHud();
    };
    const doFight = () => {
      session?.chooseOrbFight(nodeId);
      renderHud();
    };
    document.getElementById("orb-keep")?.addEventListener("click", doKeep);
    document.getElementById("orb-fight")?.addEventListener("click", doFight);
    document.getElementById("modal-close")?.addEventListener("click", doKeep);
    document.getElementById("modal-backdrop")?.addEventListener("click", (e) => {
      if (e.target === e.currentTarget) doKeep();
    });
    orbChoiceUiTimer = setInterval(() => {
      left -= 1;
      const el = document.getElementById("orb-choice-timer");
      if (!el) {
        clearOrbChoiceUiTimer();
        return;
      }
      if (left <= 0) {
        el.innerHTML = `Auto-keep…`;
        clearOrbChoiceUiTimer();
        return;
      }
      el.innerHTML = `Auto-keep in <strong>${left}s</strong>`;
    }, 1000);
  };
  const fleeCombat = (e?: Event) => {
    e?.preventDefault();
    e?.stopPropagation();
    // Brief aggro immunity so nearby aggressive packs don't re-pull instantly
    world?.suppressAggression(3000);
    session?.stopCombat();
    state?.log("[Combat] You break away — foes ignore you for a moment.");
    renderHud();
  };
  document.getElementById("battle-flee")?.addEventListener("click", fleeCombat);
  const dockFlee = document.getElementById("dock-flee");
  dockFlee?.addEventListener("click", fleeCombat);
  dockFlee?.addEventListener(
    "pointerup",
    (e) => {
      if (e.pointerType === "touch" || e.pointerType === "pen") fleeCombat(e);
    },
    { passive: false }
  );
  session.onEnemyDefeated = (node) => {
    if (!state || !world) return;
    handleEnemyDefeated(node, state, world);
    syncPetVisual();
    renderHud();
  };

  world.onInteract = (node) => doInteract(node);
  world.onCanvasPrimary = () => {
    // Docked bank leaves the map free — close on any world click (HUD/chat stay usable).
    if (bankOpen) closeModal();
  };
  world.onMoveIntent = () => {
    session?.cancelSteal();
    session?.stopFishing("You walk away from fishing.");
    // Manual walk cancels follow; tick-driven follow walkTo is flagged silent.
    if (followTarget && !followWalkSilent) {
      stopPlayerFollow();
    }
    // Open-world: walking away pauses your attacks (foe may still chase). Session.update also checks.
  };
  world.onPetClick = () => {
    if (!session?.inFight()) {
      state?.log("Your familiar only strikes during a fight.");
      return;
    }
    session.lightOrbCharge();
    renderHud();
  };
  world.onPetOrbitDisperse = () => {
    session?.resolveFamiliarOrbitPoke();
    renderHud();
  };
  session.onPvpFamiliarHit = (dmg, kind) => {
    if (!pvp?.duel || pvp.duel.phase !== "active" || dmg <= 0) return;
    if (!pvp.duel.rules.specials) return;
    const their = pvp.duel.theirProfile;
    if (their) {
      // Defence can deflect familiar specials / orbit pokes (same idea as enemy→player)
      const atkRoll = Math.random() * (dmg * 5 + 14);
      const defRoll =
        their.def + their.defenceBonus + Math.random() * (their.def * 0.55 + their.defenceBonus * 0.45 + 8);
      if (defRoll > atkRoll) {
        const them = world?.getRemotePlayerPos(pvp.duel.opponentId);
        if (them) spawnSplat({ x: them.x, y: 1.2, z: them.z }, "0", "zero");
        pushLog(`${pvp.duel.opponentName} deflects your familiar.`);
        return;
      }
    }
    const pet = state?.followingPet() ?? state?.lightOrb() ?? state?.activePet();
    const color = pet?.color ?? (pet ? PET_SPECIES[pet.speciesId]?.color : undefined) ?? 0xf6e27a;
    const element = pet ? PET_SPECIES[pet.speciesId]?.element ?? null : null;
    const rainbow =
      pet?.speciesId === "sparring_imp" ||
      !!PET_SPECIES[pet?.speciesId ?? ""]?.traits.includes("rainbow");
    pvp.dealHit(dmg, {
      style: "special",
      special: {
        color,
        element,
        form: pet?.form ?? null,
        kind: kind === "orbit" ? "orbit" : "special",
        rainbow,
      },
    });
    updatePvpBanner();
    renderHud();
  };
  session.onFamiliarWindup = (sec) => {
    world?.startFamiliarRechargeOrbit(sec);
    battleStage?.startFamiliarRechargeOrbit(sec);
  };
  session.onFamiliarReady = () => {
    world?.endFamiliarRechargeOrbit();
    battleStage?.endFamiliarRechargeOrbit();
  };
  session.onFamiliarHeal = (amount, famName) => {
    spawnOrbHealToast(amount, famName);
    if (battleOpen) battleStage?.playFamiliarHealFx(2800);
    else world?.playFamiliarHealFx(2800);
  };
  const fireFamiliarSpecial = () => {
    if (!session?.inFight()) {
      state?.log("Your familiar only strikes during a fight.");
      return;
    }
    if (pvp?.duel?.phase === "active" && !pvp.duel.rules.specials) {
      state?.log("Specials are off for this duel.");
      return;
    }
    session.lightOrbCharge();
    renderHud();
  };
  document.getElementById("float-special")?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    fireFamiliarSpecial();
  });
  document.getElementById("battle-special")?.addEventListener("click", (e) => {
    e.preventDefault();
    e.stopPropagation();
    fireFamiliarSpecial();
  });
  world.onHover = (label) => {
    const el = document.getElementById("hover-label")!;
    if (!label) {
      el.classList.remove("show");
      return;
    }
    el.textContent = label;
    el.classList.add("show");
  };
  world.onEditEnemySelect = (node) => openMobTypePop(node);
  world.onEditWeatherSelect = (node) => openWeatherSkyEditPop(node);
  world.onAggressiveEngage = (node) => {
    if (!session || !state) return;
    // Keep/Fight pause — orb must not get pile-on swings from the pack
    if (session.hasPendingOrbChoice()) return;
    const inMulti = !!world?.playerInMultiCombatZone();
    const current = session.getCombatTargetId();
    if (current && !inMulti) return;
    if (current === node.id) return;
    if (pvp?.duel?.phase === "active") return;
    if (world?.isAltarRefining() || world?.isHomeTeleporting()) return;
    // Aggro pull — Auto retaliate decides whether you swing back.
    // Multi-combat spheres allow extra pulls while already fighting.
    session.startCombat(node, { fromAggro: true });
    renderHud();
  };
  // Left-click duel opponent → face them and fight (same auto-hit path as right-click Attack)
  world.onRemoteClick = ({ id, username }) => {
    if (!pvp?.duel || pvp.duel.phase !== "active") return;
    if (pvp.duel.opponentId !== id) return;
    startPvpCombat(id, username);
  };
  world.onContext = ({ clientX, clientY, ground, node, hitPet, remotePlayer }) => {
    if (!state || !world || !session) return;
    const items: { label: string; action: () => void }[] = [];
    // Home placed props — Move / Rotate / Pick up (RMB + long-press)
    if (String(world.getAreaId()).startsWith("player_home")) {
      const fid = world.pickHomeFurnitureId(clientX, clientY);
      if (fid) {
        const itemId = String(world.getHomeFurnitureItemId(fid) ?? "");
        const name = furnitureLabel(itemId) || "Prop";
        const selfId = presence?.getSelfId() || user?.id || "local";
        const isOwner = world.getAreaId() === homeAreaIdForOwner(selfId);
        if (isDiceFurniItem(itemId)) {
          items.push({
            label: `Roll ${name}`,
            action: () => world!.spinHomeDice(fid),
          });
        }
        if (isHopTileItem(itemId)) {
          items.push({
            label: "Jump onto tile",
            action: () => {
              if (!world!.tryHopOntoTile(fid)) {
                pushLog("Move within 1–2 tiles of the Jump Tile to hop up.");
              }
            },
          });
        }
        if (isOwner) {
          items.push({
            label: `Move ${name}`,
            action: () => beginMovePlaced(fid),
          });
          items.push({
            label: `Rotate ${name}`,
            action: () => rotateHomeFurnitureById(fid),
          });
          items.push({
            label: `Pick up ${name}`,
            action: () => {
              pickupHomeFurnitureById(fid);
              renderHud();
            },
          });
        }
        if (items.length) {
          showCtx(clientX, clientY, items);
          return;
        }
      }
    }
    // Admin / Dev map edit — rename cave mouths (and other zones) without play actions
    if (world.editMode && node?.kind === "zone") {
      items.push({
        label: `Rename ${node.label}`,
        action: () => {
          const next = window.prompt("Cave / zone name", node.label)?.trim();
          if (!next || next === node.label) return;
          world!.applyNodeMeta(node.id, {}, next);
          world!.captureLayout();
          pushLog(`Renamed to ${next}.`);
          renderHud();
        },
      });
      items.push({
        label: "Delete",
        action: () => {
          world!.selectEditNode(node.id);
          world!.deleteEditSelected();
          pushLog(`Deleted ${node.label}.`);
          renderHud();
        },
      });
      showCtx(clientX, clientY, items);
      return;
    }
    // Stacked ground loot — list every pile piece, not only the top sprite
    const nearLoot = world.groundItemsNear(ground.x, ground.z);
    for (const gi of nearLoot) {
      const itemId = String(gi.meta?.itemId ?? "");
      const qty = Math.max(1, Number(gi.meta?.qty ?? 1));
      const name = ITEMS[itemId]?.name ?? (gi.label.replace(/^Pick up\s+/i, "") || "item");
      const qtyBit = qty > 1 ? ` ×${qty}` : "";
      items.push({
        label: `Pick up ${name}${qtyBit}`,
        action: () => {
          world!.walkTo(gi.x, gi.z, gi.id);
        },
      });
      items.push({
        label: `Research ${name}`,
        action: () => session!.researchNode(gi),
      });
    }

    if (remotePlayer) {
      const duel = pvp?.duel;
      const followingThem = followTarget?.id === remotePlayer.id;
      if (duel?.phase === "active" && duel.opponentId === remotePlayer.id) {
        items.push({
          label: `Attack ${remotePlayer.username}`,
          action: () => startPvpCombat(remotePlayer.id, remotePlayer.username),
        });
        if (pvpFighting) {
          items.push({
            label: "Stop combat",
            action: () => {
              stopPvpCombat();
              renderHud();
            },
          });
        }
      } else {
        if (state && isGuestDemoSave(state.save)) {
          items.push({
            label: `Trade ${remotePlayer.username} (create account)`,
            action: () => {
              pushLog("Demo accounts can't trade — create a free account first.");
              openGuestClaimModal(false);
            },
          });
        } else {
          items.push({
            label: `Trade ${remotePlayer.username}`,
            action: () => {
              ensureTradeController(user!);
              trade?.sendInvite(remotePlayer.id, remotePlayer.username);
            },
          });
        }
        // Challenges only in the Orb Courtyard
        if (world.getAreaId() === PVP_AREA_ID) {
          const gate = canChallengeHere(world, remotePlayer.id);
          items.push({
            label: gate.ok
              ? `Challenge ${remotePlayer.username}`
              : `Challenge ${remotePlayer.username} (${
                  gate.reason.includes("closer")
                    ? "too far"
                    : gate.reason.includes("Sphere")
                      ? "need duel sphere"
                      : "courtyard only"
                })`,
            action: () => {
              ensurePvpController(user!);
              pvp?.sendChallenge(remotePlayer.id, remotePlayer.username);
            },
          });
        }
      }
      // Follow — trail behind them wherever they go (any time you can move)
      const canFollow =
        !world.movementBlocked?.() &&
        !(duel?.phase === "active" && duel.opponentId === remotePlayer.id && duel.rules.mode === "encounter");
      if (canFollow || followingThem) {
        items.push({
          label: followingThem ? "Stop follow" : `Follow ${remotePlayer.username}`,
          action: () => {
            if (followingThem) stopPlayerFollow();
            else startPlayerFollow(remotePlayer.id, remotePlayer.username);
          },
        });
      }
    }
    if (node?.kind === "enemy") {
      const foeName = enemyDisplayName(node);
      const worldOnly = !!(
        node.meta?.worldCombatOnly ||
        node.id === "obsidian_wyrm" ||
        String(node.meta?.rewardEgg ?? "") === "obsidian_egg"
      );
      const dummy = !!(
        node.meta?.trainingDummy ||
        node.meta?.infiniteHp ||
        node.meta?.model === "training_dummy"
      );
      items.push({
        label: `Attack ${foeName}`,
        action: () => {
          stopPvpCombat(true);
          session!.pendingCombatMode = null;
          world!.walkTo(node.x, node.z, node.id);
        },
      });
      if (ENCOUNTERS_ENABLED && !worldOnly) {
        items.push({
          label: `Encounter ${foeName}`,
          action: () => {
            stopPvpCombat(true);
            session!.pendingCombatMode = "encounter";
            world!.walkTo(node.x, node.z, node.id);
          },
        });
      }
      // World fight option — always available while encounters are off (incl. dummies)
      if (!dummy || !ENCOUNTERS_ENABLED) {
        items.push({
          label: `World fight ${foeName}`,
          action: () => {
            stopPvpCombat(true);
            session!.pendingCombatMode = "world";
            world!.walkTo(node.x, node.z, node.id);
          },
        });
      }
      if (session.combatTarget === node.id) {
        items.push({
          label: "Stop combat",
          action: () => session!.stopCombat(),
        });
      }
    }
    // Fish / skilling first — Walk here used to bury "Fish" under pond/river clicks
    if (node) {
      if (node.kind === "fish") {
        items.push({
          label: `Fish ${node.label}`,
          action: () => {
            world!.walkTo(node.x, node.z, node.id);
          },
        });
      } else if (node.meta?.thieving) {
        items.push({
          label: node.kind === "crate" || node.meta?.crate ? `Loot ${node.label}` : `Steal from ${node.label}`,
          action: () => session!.queueSteal(node.id),
        });
      } else if (node.kind === "ground_item" || node.kind === "ground_egg") {
        // Ground loot / eggs already listed via groundItemsNear (or egg handler below)
        if (node.kind === "ground_egg") {
          items.push({
            label: node.label.startsWith("Pick") ? node.label : `Pick up ${node.label}`,
            action: () => world!.walkTo(node.x, node.z, node.id),
          });
        }
      } else if (node.kind !== "enemy" && !node.meta?.waterBody) {
        items.push({
          label: `Use ${node.label}`,
          action: () => {
            world!.walkTo(node.x, node.z, node.id);
          },
        });
      }
    }
    items.push({
      label: "Walk here",
      action: () => {
        if (session!.combatTarget) session!.stopCombat();
        if (followTarget) stopPlayerFollow(true);
        world!.walkTo(ground.x, ground.z);
      },
    });
    if (hitPet) {
      const pet = state.activePet() ?? state.followingPet() ?? state.lightOrb();
      if (pet) {
        const shortName = displayPetName(pet);
        const styleBit = pet.meta?.styleLabel ? ` · ${pet.meta.styleLabel}` : "";
        const comboBit = familiarCombinedDescription(pet);
        items.unshift({
          label: `${shortName} · Lv${pet.level}${styleBit}`,
          action: () => {
            selectedPetId = pet.id;
            setActiveTab("pets", { forceOpen: true });
            renderHud();
          },
        });
        if (comboBit) {
          items.splice(1, 0, {
            label: comboBit.length > 54 ? `${comboBit.slice(0, 52)}…` : comboBit,
            action: () => {
              selectedPetId = pet.id;
              setActiveTab("pets", { forceOpen: true });
              renderHud();
            },
          });
        }
        if (session.inFight()) {
          items.push({
            label: `${shortName} special`,
            action: () => {
              session!.lightOrbCharge();
              renderHud();
            },
          });
        }
        items.push({
          label: `Research ${shortName}`,
          action: () => session!.researchPetSpecies(pet.speciesId),
        });
      }
    }
    if (node) {
      if (
        !node.meta?.thieving &&
        !node.meta?.waterBody &&
        node.kind !== "ground_item" // already listed per-loot above
      ) {
        items.push({
          label: `Research ${node.label}`,
          action: () => session!.researchNode(node),
        });
      }
    }
    showCtx(clientX, clientY, items);
  };

  let welcomeKind: "new" | "back" | null = null;
  let feedReset = false;
  try {
    feedReset = sessionStorage.getItem(FEED_RESET_KEY) === "1";
    const stored = sessionStorage.getItem(WELCOME_KIND_KEY);
    if (stored === "new" || stored === "back") welcomeKind = stored;
    sessionStorage.removeItem(FEED_RESET_KEY);
    sessionStorage.removeItem(WELCOME_KIND_KEY);
  } catch {
    /* ignore */
  }
  if (!welcomeKind) {
    // New characters: little/no playtime. Tutorial flag is always true now.
    welcomeKind = (save.playtimeMs ?? 0) < 60_000 ? "new" : "back";
  }
  if (feedReset || welcomeKind) {
    resetChatFeedWelcome(welcomeKind);
  } else {
    pushLog(
      "Start map ready. Walk by default — toggle Run under the map. Right-click Mark/Nelly to Steal; Lockbox Crate at Thieving 15. Drake needs Kings Shield. Rainbow orbs & spikes on multi-pets + Housing H. Greater/Kings shards · Duelling Sphere · Silver Coins in furniture."
    );
  }
  renderHud();
  chatPollDelayMs = chatPollBaseMs();
  chatPollFailStreak = 0;
  void pollChat();
  armChatPoll();
  // Soft revalidate — applyLayout no-ops when updatedAt already matches the prefetch
  void pullPublishedWorldLayout();
  // Presence/bots wait until after the scenery curtain — 6 KayKit remotes on login was melting load-in.

  (window as unknown as { __va?: unknown }).__va = {
    state: () => state,
    world: () => world,
    session: () => session,
    interactNearest: () => interactNearest(),
    interactNode: (id: string) => {
      const node = world?.allNodes().find((n) => n.id === id);
      if (node) doInteract(node);
    },
    setPos: (x: number, z: number) => {
      world?.setPlayerPosition(x, z);
      if (state) {
        state.save.position = { x, y: 0, z };
        state.mark();
      }
    },
  };

  let prev = performance.now();
  let lastFrameAt = 0;
  let loopAlive = false;
  const loop = (now: number) => {
    // Tab hidden / app backgrounded — stop rendering & DOM work until visible again.
    if (document.hidden) {
      loopAlive = false;
      return;
    }
    loopAlive = true;
    // Cap FPS on mobile / Low — ProMotion 120Hz must not drive the GPU that hard
    const maxFps = graphicsProfile().maxFps;
    if (maxFps > 0) {
      const minGap = 1000 / maxFps;
      if (lastFrameAt && now - lastFrameAt < minGap - 0.5) {
        requestAnimationFrame(loop);
        return;
      }
      lastFrameAt = now;
    }
    const dt = Math.min(0.05, (now - prev) / 1000);
    perfOverlayTick(now, now - prev, world);
    prev = now;
    session?.update(dt);
    world?.update(dt);
    tickPlayerFollow(now);
    tickPvpCombat(now);
    if (pendingLogout) checkPendingLogout();
    tickWalkAwayMenus();
    const charge = session?.familiarCharge() ?? null;
    const charging = !!charge;
    battleStage?.setCharge(charge ? charge.ratio : 1, charging);
    const ratio = charge ? charge.ratio : 1;
    const readyTxt = charge ? `${charge.left}t` : "Ready";
    for (const fillId of ["orb-recharge-fill", "wch-orb-fill"]) {
      const fill = document.getElementById(fillId);
      if (fill) fill.style.width = `${Math.round(ratio * 100)}%`;
    }
    for (const labelId of ["orb-recharge-label", "wch-orb-label"]) {
      const label = document.getElementById(labelId);
      if (label) label.textContent = readyTxt;
    }
    const battleSpecial = document.getElementById("battle-special");
    if (battleSpecial) battleSpecial.classList.toggle("charging", charging);
    updateFloatCombatBars();
    syncWeaponSpecialBar();
    updateChatHeadBubble();
    syncWeatherStatus();
    drawMinimap();
    if (flashSkill && now > flashUntil) {
      flashSkill = null;
      skillFlash.hidden = true;
    }
    if (now - lastUi > graphicsProfile().hudMs) {
      lastUi = now;
      renderHud();
    }
    if (now - saveTimer > 20000) {
      saveTimer = now;
      void persist(false);
    }
    requestAnimationFrame(loop);
  };
  const resumeGameLoop = () => {
    if (document.hidden || loopAlive) return;
    prev = performance.now();
    lastFrameAt = 0;
    requestAnimationFrame(loop);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      pauseChatPoll();
      loopAlive = false;
      return;
    }
    chatPollDelayMs = chatPollBaseMs();
    void pollChat();
    armChatPoll();
    resumeGameLoop();
  });
  requestAnimationFrame(loop);

  window.addEventListener("beforeunload", (e) => {
    void persist(true);
    if (inAnyCombat()) {
      // Warn — staying lets the fight finish; leaving vanishes you for others.
      e.preventDefault();
      e.returnValue = "You're in combat. Leave anyway and your character will vanish.";
      return e.returnValue;
    }
    presence?.disconnect();
  });
  window.addEventListener("pagehide", () => {
    // Tab closed / refreshed — drop presence so others see you leave.
    presence?.disconnect();
  });

  migrateOffStarterTutorial();
  requestAnimationFrame(() => focusChatIfIdle());

  // Old shell service worker cached every asset through a proxy — retire it (sw.js now self-unregisters).
  if ("serviceWorker" in navigator) {
    void navigator.serviceWorker
      .getRegistrations()
      .then((regs) => regs.forEach((r) => void r.unregister()))
      .catch(() => undefined);
  }

  // Near scenery only under the curtain — far hub soft-streams after (full-hub login melted FPS).
  showWorldLoading("Loading world…", "Loading map…");
  try {
    world.primeLoadInStreaming();
    await world.waitForStartupProps({
      radius: isMobileDevice() ? 26 : 32,
      timeoutMs: isMobileDevice() ? 8000 : 11000,
    });
  } catch {
    /* enter anyway */
  }
  const remain = Math.max(0, 160 - (performance.now() - loadStarted));
  window.setTimeout(() => {
    hideWorldLoading();
    requestAnimationFrame(() => hideWorldLoading());
    // Connect presence after the curtain so bots don't compete with prop decode
    startPresence(u);
  }, remain);
}

function syncAuthModeUi() {
  localStorage.setItem(MAP_MODE_KEY, authMapMode);
  document.querySelectorAll(".map-mode-btn").forEach((el) => {
    el.classList.toggle("active", (el as HTMLElement).dataset.mode === authMapMode);
  });
  const emailWrap = document.getElementById("auth-email-wrap");
  const signupBtn = document.getElementById("btn-signup") as HTMLButtonElement | null;
  const guestBtn = document.getElementById("btn-guest") as HTMLButtonElement | null;
  const devWrap = document.getElementById("auth-devkey-wrap");
  const hint = document.getElementById("auth-hint");
  const player = authMapMode === "player";
  if (emailWrap) emailWrap.hidden = !player;
  if (signupBtn) signupBtn.hidden = !player;
  if (guestBtn) guestBtn.hidden = !player;
  if (devWrap) devWrap.hidden = player;
  if (hint) {
    hint.innerHTML = player
      ? "New here? Create an account — you start with <strong>50 coins</strong>, an axe, and a pickaxe. Demo skips the <strong>◉50 silver</strong> until you register."
      : "Dev World needs the <strong>dev key</strong>.";
  }
}

document.querySelectorAll(".map-mode-btn").forEach((el) => {
  el.addEventListener("click", () => {
    authMapMode = ((el as HTMLElement).dataset.mode as AuthMapMode) || "player";
    syncAuthModeUi();
  });
});
syncAuthModeUi();

// Show takeover message after another login kicked this tab
{
  const taken = api.takeSessionTakenMessage();
  if (taken) authError.textContent = taken;
}
api.setUnauthorizedHandler((message) => handleSessionTaken(message));

function syncMuteButtons() {
  const muted = isMusicMuted();
  for (const id of ["auth-mute", "game-mute"]) {
    const btn = document.getElementById(id);
    if (!btn) continue;
    btn.classList.toggle("muted", muted);
    btn.setAttribute("aria-pressed", muted ? "true" : "false");
    btn.title = muted ? "Unmute music" : "Mute music";
    btn.textContent = muted ? "×" : "♪";
  }
}

function syncAuthMuteBtn() {
  syncMuteButtons();
}

const stopAuthScenes = startAuthSceneCycle(authEl);
startAuthOnlinePoll();
startAuthHiscoresPoll();
authEl.addEventListener(
  "pointerdown",
  () => {
    unlockMusicFromGesture();
  },
  { once: true }
);
function toggleMusicMute(e?: Event) {
  e?.stopPropagation();
  setMusicMuted(!isMusicMuted());
  syncMuteButtons();
  if (!isMusicMuted()) void ensurePlaying(true);
}
document.getElementById("auth-mute")?.addEventListener("click", toggleMusicMute);
document.getElementById("game-mute")?.addEventListener("click", toggleMusicMute);
syncMuteButtons();

const AUTH_REMEMBER_KEY = "va_auth_remember";
const AUTH_AUTO_KEY = "va_auth_auto";
const AUTH_CRED_KEY = "va_auth_cred_v1";

function readAuthCred(): { username: string; password: string } | null {
  try {
    const raw = localStorage.getItem(AUTH_CRED_KEY);
    if (!raw) return null;
    const o = JSON.parse(raw) as { username?: string; password?: string };
    if (!o?.username || !o?.password) return null;
    return { username: String(o.username), password: String(o.password) };
  } catch {
    return null;
  }
}

function persistAuthCred(username: string, password: string, remember: boolean) {
  localStorage.setItem(AUTH_REMEMBER_KEY, remember ? "1" : "0");
  // Auto-login removed — always clear the old flag
  localStorage.setItem(AUTH_AUTO_KEY, "0");
  if (remember) {
    try {
      localStorage.setItem(AUTH_CRED_KEY, JSON.stringify({ username, password }));
    } catch {
      /* ignore quota */
    }
  } else {
    localStorage.removeItem(AUTH_CRED_KEY);
  }
}

function syncAuthOptChecks() {
  const rem = document.getElementById("auth-remember") as HTMLInputElement | null;
  if (rem) rem.checked = localStorage.getItem(AUTH_REMEMBER_KEY) === "1";
}

function fillSavedAuthFields() {
  const cred = readAuthCred();
  if (!cred) return;
  const u = document.getElementById("username") as HTMLInputElement | null;
  const p = document.getElementById("password") as HTMLInputElement | null;
  if (u && !u.value) u.value = cred.username;
  if (p && !p.value) p.value = cred.password;
}

syncAuthOptChecks();
fillSavedAuthFields();
// Clear any leftover auto-login flag from older builds
try {
  localStorage.setItem(AUTH_AUTO_KEY, "0");
} catch {
  /* ignore */
}

let authSubmitInFlight = false;

document.getElementById("auth-form")!.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (authSubmitInFlight || gameEl.classList.contains("active")) return;
  authSubmitInFlight = true;
  const loginBtn = document.getElementById("btn-login") as HTMLButtonElement | null;
  if (loginBtn) loginBtn.disabled = true;
  // Unlock inside the submit gesture before the async login gap
  await unlockMusicFromGesture();
  authError.textContent = "";
  hideWorldLoading();
  document.querySelectorAll(".fullscreen-gate").forEach((el) => el.remove());
  fsPromptActive = false;
  if (authMapMode === "dev") {
    const key = (document.getElementById("devkey") as HTMLInputElement)?.value ?? "";
    if (key !== DEV_GATE_KEY) {
      authError.textContent = "Wrong dev key.";
      authSubmitInFlight = false;
      if (loginBtn) loginBtn.disabled = false;
      return;
    }
  }
  const username = (document.getElementById("username") as HTMLInputElement).value.trim();
  const password = (document.getElementById("password") as HTMLInputElement).value;
  if (!username || !password) {
    authError.textContent = "Enter username and password.";
    authSubmitInFlight = false;
    if (loginBtn) loginBtn.disabled = false;
    return;
  }
  const remember = !!(document.getElementById("auth-remember") as HTMLInputElement | null)?.checked;
  persistAuthCred(username, password, remember);
  showWorldLoading(remember ? "Saving credentials…" : "Signing in…", "Signing in…");
  try {
    try {
      sessionStorage.setItem(WELCOME_KIND_KEY, "back");
    } catch {
      /* ignore */
    }
    const u = await api.login(username, password);
    const { save } = await api.loadCharacter();
    hideWorldLoading(); // clear before fullscreen gate
    await enterWorld(u, save);
  } catch (err) {
    hideWorldLoading();
    document.querySelectorAll(".fullscreen-gate").forEach((el) => el.remove());
    fsPromptActive = false;
    authError.textContent = (err as Error).message || "Login failed — try again.";
  } finally {
    authSubmitInFlight = false;
    if (loginBtn) loginBtn.disabled = false;
  }
});

document.getElementById("guest-demo-timer")?.addEventListener("click", () => {
  if (!state || !isGuestDemoSave(state.save)) return;
  openGuestClaimModal(guestDemoExpired(state.save));
});

document.getElementById("btn-guest")?.addEventListener("click", async () => {
  if (authSubmitInFlight || gameEl.classList.contains("active")) return;
  authError.textContent = "";
  if (authMapMode !== "player") {
    authError.textContent = "Guest demo is only on Player World.";
    return;
  }
  authSubmitInFlight = true;
  await unlockMusicFromGesture();
  showWorldLoading("Starting demo…", "30 minutes · create an account later for ◉50 silver");
  try {
    try {
      sessionStorage.setItem(WELCOME_KIND_KEY, "guest");
    } catch {
      /* ignore */
    }
    const data = await api.startGuestDemo();
    hideWorldLoading();
    await enterWorld(data.user, data.save);
    pushLog("Guest demo started — 30 minutes. Create an account before it ends to keep playing (+◉50 silver).");
  } catch (err) {
    hideWorldLoading();
    authError.textContent = (err as Error).message || "Could not start demo.";
  } finally {
    authSubmitInFlight = false;
  }
});

document.getElementById("btn-signup")!.addEventListener("click", async () => {
  if (authSubmitInFlight || gameEl.classList.contains("active")) return;
  authError.textContent = "";
  if (authMapMode !== "player") {
    authError.textContent = "Create account is only on Player World.";
    return;
  }
  authSubmitInFlight = true;
  await unlockMusicFromGesture();
  const username = (document.getElementById("username") as HTMLInputElement).value.trim();
  const email = (document.getElementById("email") as HTMLInputElement).value.trim();
  const password = (document.getElementById("password") as HTMLInputElement).value;
  const remember = !!(document.getElementById("auth-remember") as HTMLInputElement | null)?.checked;
  persistAuthCred(username, password, remember);
  showWorldLoading(remember ? "Saving credentials…" : "Creating account…", "Creating your account…");
  try {
    try {
      sessionStorage.setItem(WELCOME_KIND_KEY, "new");
    } catch {
      /* ignore */
    }
    const u = await api.signup(username, email, password, "player");
    const { save } = await api.loadCharacter();
    hideWorldLoading();
    await enterWorld(u, save);
  } catch (err) {
    hideWorldLoading();
    authError.textContent = (err as Error).message || "Signup failed — try again.";
  } finally {
    authSubmitInFlight = false;
  }
});

document.getElementById("btn-logout")!.addEventListener("click", () => requestLogout());

document.getElementById("xp-bar")?.addEventListener("click", (e) => {
  e.preventDefault();
  toggleXpDrops();
});
syncXpBarUi();

// Top bar minimise (Gaslamp + orbs brand / stats)
(() => {
  const bar = document.getElementById("game-topbar");
  const btn = document.getElementById("btn-topbar-min");
  if (!bar || !btn) return;
  const apply = () => {
    const on = localStorage.getItem("va_topbar_min") === "1";
    bar.classList.toggle("topbar-minimized", on);
    btn.textContent = on ? "+" : "−";
  };
  apply();
  btn.addEventListener("click", () => {
    localStorage.setItem("va_topbar_min", localStorage.getItem("va_topbar_min") === "1" ? "0" : "1");
    apply();
  });
})();

// UI arrange — drag HUD boxes (Settings → Move UI, or Arrange in the top bar)
(() => {
  const lockBtn = document.getElementById("btn-ui-lock");
  if (!lockBtn) return;
  lockBtn.hidden = false;
  let unlocked = localStorage.getItem("va_ui_unlocked") === "1";
  const sync = () => {
    document.body.classList.toggle("ui-arrange", unlocked);
    lockBtn.textContent = unlocked ? "Done" : "Arrange";
    lockBtn.title = unlocked
      ? "Tap Done when finished dragging UI"
      : "Unlock to drag HUD boxes around the screen";
    lockBtn.classList.toggle("active", unlocked);
  };
  const setUnlocked = (on: boolean) => {
    unlocked = on;
    localStorage.setItem("va_ui_unlocked", unlocked ? "1" : "0");
    sync();
  };
  sync();
  lockBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    setUnlocked(!unlocked);
  });
  // Whole dock moves as one unit (not just the tab column). Include ⟳ so Arrange can reposition it.
  const ids = ["game-topbar", "minimap-host", "bottom-strip", "right-dock", "xp-bar", "mobile-rotate"];
  const keyFor = (id: string) => `va_ui_pos_${id}`;
  const clearFixed = (el: HTMLElement) => {
    for (const prop of [
      "position",
      "left",
      "top",
      "right",
      "bottom",
      "margin",
      "z-index",
      "pointer-events",
      "height",
      "width",
      "max-height",
    ]) {
      el.style.removeProperty(prop);
    }
  };
  const clampPos = (el: HTMLElement, x: number, y: number) => {
    const r = el.getBoundingClientRect();
    const maxX = Math.max(0, window.innerWidth - Math.min(r.width, window.innerWidth));
    const maxY = Math.max(0, window.innerHeight - Math.min(r.height, window.innerHeight));
    return {
      x: Math.min(maxX, Math.max(0, x)),
      y: Math.min(maxY, Math.max(0, y)),
    };
  };
  const applyFixed = (el: HTMLElement, x: number, y: number) => {
    const p = clampPos(el, x, y);
    // !important beats mobile-fs dock/rotate rules (top/right/bottom + pointer-events: none)
    el.style.setProperty("position", "fixed", "important");
    el.style.setProperty("left", `${p.x}px`, "important");
    el.style.setProperty("top", `${p.y}px`, "important");
    el.style.setProperty("right", "auto", "important");
    el.style.setProperty("bottom", "auto", "important");
    el.style.setProperty("margin", "0", "important");
    el.style.setProperty("z-index", "92", "important");
    el.style.setProperty("height", "auto", "important");
    el.style.setProperty("width", "auto", "important");
    el.style.setProperty("max-height", "none", "important");
    // Dock/rotate shells stay click-through; children keep pointer-events:auto via CSS
    if (el.id === "right-dock" || el.id === "mobile-rotate") {
      el.style.setProperty("pointer-events", "none", "important");
    } else {
      el.style.setProperty("pointer-events", "auto", "important");
    }
    return p;
  };
  const syncLayoutPositions = () => {
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      try {
        const raw = localStorage.getItem(keyFor(id));
        if (raw) {
          const p = JSON.parse(raw) as { x: number; y: number };
          if (Number.isFinite(p.x) && Number.isFinite(p.y)) applyFixed(el, p.x, p.y);
          else clearFixed(el);
        } else {
          clearFixed(el);
        }
      } catch {
        clearFixed(el);
      }
    }
  };
  const resetLayout = () => {
    for (const id of ids) {
      localStorage.removeItem(keyFor(id));
      const el = document.getElementById(id);
      if (el) clearFixed(el);
    }
    setUnlocked(false);
  };
  syncLayoutPositions();
  window.addEventListener("resize", syncLayoutPositions);
  // Expose so enterWorld / Settings can sync or reset
  (window as unknown as { __vaSyncUiLayout?: () => void }).__vaSyncUiLayout = syncLayoutPositions;
  (window as unknown as {
    __vaUiArrange?: { setUnlocked: (on: boolean) => void; reset: () => void; isUnlocked: () => boolean };
  }).__vaUiArrange = {
    setUnlocked,
    reset: resetLayout,
    isUnlocked: () => unlocked,
  };
  for (const id of ids) {
    const el = document.getElementById(id);
    if (!el) continue;
    let dragging = false;
    let moved = false;
    let ox = 0;
    let oy = 0;
    el.addEventListener(
      "pointerdown",
      (e) => {
        if (!unlocked) return;
        // Never start a drag from the Arrange/Done control itself
        if ((e.target as HTMLElement).closest("#btn-ui-lock, #btn-logout, a")) return;
        dragging = true;
        moved = false;
        el.classList.add("ui-dragging");
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* ignore */
        }
        const r = el.getBoundingClientRect();
        ox = e.clientX - r.left;
        oy = e.clientY - r.top;
        e.preventDefault();
      },
      { passive: false }
    );
    el.addEventListener(
      "pointermove",
      (e) => {
        if (!dragging) return;
        moved = true;
        applyFixed(el, e.clientX - ox, e.clientY - oy);
        e.preventDefault();
      },
      { passive: false }
    );
    const endDrag = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      el.classList.remove("ui-dragging");
      try {
        el.releasePointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
      const r = el.getBoundingClientRect();
      const p = applyFixed(el, r.left, r.top);
      localStorage.setItem(keyFor(id), JSON.stringify(p));
      // If we dragged, swallow the following click so buttons don't fire
      if (moved) {
        const swallow = (ev: Event) => {
          ev.preventDefault();
          ev.stopPropagation();
        };
        el.addEventListener("click", swallow, { capture: true, once: true });
      }
    };
    el.addEventListener("pointerup", endDrag);
    el.addEventListener("pointercancel", endDrag);
  }
})();

{
  const DOCK_AMT_KEY = "va_dock_money_amt";
  const DOCK_COLLAPSE_KEY = "va_dock_collapsed";
  // Default hidden — amounts sit left of the coin buttons when shown
  const showAmt = () => localStorage.getItem(DOCK_AMT_KEY) === "1";
  const applyDockAmtVisibility = () => {
    const on = showAmt();
    for (const id of ["dock-gold", "dock-silver"]) {
      const el = document.getElementById(id);
      if (el) el.hidden = !on;
    }
  };
  applyDockAmtVisibility();
  const toggleDockAmt = (ev?: Event) => {
    ev?.preventDefault();
    localStorage.setItem(DOCK_AMT_KEY, showAmt() ? "0" : "1");
    applyDockAmtVisibility();
  };
  // Tap gold (or right-click either) to show/hide amounts — mobile has no reliable context menu
  document.getElementById("dock-money-gold")?.addEventListener("click", (ev) => {
    ev.preventDefault();
    toggleDockAmt();
  });
  document.getElementById("dock-money-gold")?.addEventListener("contextmenu", toggleDockAmt);
  document.getElementById("dock-money-silver")?.addEventListener("contextmenu", toggleDockAmt);
  document.getElementById("dock-money-silver")?.addEventListener("click", () => {
    openSilverPocketUi();
  });

  const dock = document.querySelector(".right-dock");
  const collapseBtn = document.getElementById("dock-collapse-btn");
  const applyDockCollapse = () => {
    const on = localStorage.getItem(DOCK_COLLAPSE_KEY) === "1";
    dock?.classList.toggle("dock-collapsed", on);
    if (collapseBtn) {
      collapseBtn.hidden = !isMobileViewport();
      collapseBtn.setAttribute("aria-expanded", on ? "false" : "true");
      collapseBtn.title = on ? "Show menu tabs" : "Hide menu tabs";
    }
    syncDockQuickEat();
  };
  applyDockCollapse();
  collapseBtn?.addEventListener("click", () => {
    const wasCollapsed = localStorage.getItem(DOCK_COLLAPSE_KEY) === "1";
    localStorage.setItem(DOCK_COLLAPSE_KEY, wasCollapsed ? "0" : "1");
    applyDockCollapse();
    // Expanding the ◀/▶ arrow should only reveal tab icons — not dump inventory open
    if (wasCollapsed) {
      panelMinimized = true;
      dock?.classList.add("minimized");
    }
  });
  window.addEventListener("resize", () => {
    if (collapseBtn) collapseBtn.hidden = !isMobileViewport();
    syncDockQuickEat();
  });
  document.getElementById("dock-quick-eat")?.addEventListener("click", () => {
    if (!session || !state) return;
    if (state.invQty("cooked_minnow") < 1) {
      pushLog("No cooked minnow to eat.");
      syncDockQuickEat();
      return;
    }
    session.useItem("cooked_minnow");
    syncDockQuickEat();
    renderHud();
  });
}

function syncDockQuickEat() {
  const btn = document.getElementById("dock-quick-eat");
  if (!btn) return;
  const dock = document.querySelector(".right-dock");
  const collapsed = !!dock?.classList.contains("dock-collapsed");
  const hasMinnow = !!state && state.invQty("cooked_minnow") > 0;
  const show = isMobileViewport() && collapsed && hasMinnow;
  btn.hidden = !show;
}

document.getElementById("tab-bar")!.addEventListener("click", (e) => {
  const btn = (e.target as HTMLElement).closest("[data-tab]") as HTMLElement | null;
  if (!btn?.dataset.tab) return;
  setActiveTab(btn.dataset.tab as SideTab);
});

/** Head bubbles linger 5–10s based on message length. */
function chatBubbleHoldMs(text: string): number {
  const len = text.trim().length;
  const t = 5000 + Math.min(5000, (len / 72) * 5000);
  return Math.round(Math.min(10000, Math.max(5000, t)));
}

let chatBubbleUntil = 0;
let chatBubbleText = "";
let chatBubbleTyping = false;

/** Local head bubble — typing shows "…"; sent messages include your name. */
function setChatHeadBubble(text: string, typing: boolean, holdMs = 0) {
  const el = document.getElementById("chat-head-bubble");
  if (!el) return;
  const trimmed = text.trim();
  if (!trimmed && !typing) {
    el.hidden = true;
    chatBubbleText = "";
    chatBubbleTyping = false;
    return;
  }
  chatBubbleTyping = typing;
  if (typing) {
    chatBubbleText = "…";
  } else {
    const name = user?.username?.trim() || "You";
    chatBubbleText = `${name}: ${trimmed.slice(0, 100)}`;
  }
  el.textContent = chatBubbleText;
  el.classList.toggle("typing", typing);
  el.hidden = false;
  const hold = holdMs > 0 ? holdMs : chatBubbleHoldMs(trimmed);
  chatBubbleUntil = typing ? 0 : performance.now() + hold;
}

type RemoteChatBubble = { el: HTMLDivElement; until: number; username: string };
const remoteChatBubbles = new Map<string, RemoteChatBubble>();

function showRemoteChatBubble(username: string, body: string) {
  if (!world) return;
  const pos = world.getRemotePlayerPosByName(username);
  if (!pos) return;
  const host = document.getElementById("remote-chat-bubbles");
  if (!host) return;
  let entry = remoteChatBubbles.get(username);
  if (!entry) {
    const el = document.createElement("div");
    el.className = "chat-head-bubble remote";
    host.appendChild(el);
    entry = { el, until: 0, username };
    remoteChatBubbles.set(username, entry);
  }
  entry.el.textContent = `${username}: ${body.trim().slice(0, 100)}`;
  entry.el.hidden = false;
  entry.el.classList.remove("typing");
  entry.until = performance.now() + chatBubbleHoldMs(body);
}

function updateChatHeadBubble() {
  const el = document.getElementById("chat-head-bubble");
  if (!el || !world) return;
  const input = document.getElementById("chat-input") as HTMLInputElement | null;
  const focused = !!(input && document.activeElement === input);
  const typing = focused && !!input!.value.trim();
  if (typing) {
    setChatHeadBubble("…", true);
  } else if (chatBubbleTyping && !typing) {
    // Stopped typing without sending — clear the dots
    if (!chatBubbleUntil) {
      el.hidden = true;
      chatBubbleText = "";
      chatBubbleTyping = false;
    }
  } else if (chatBubbleUntil && performance.now() > chatBubbleUntil) {
    el.hidden = true;
    chatBubbleText = "";
    chatBubbleUntil = 0;
  }
  if (!el.hidden && chatBubbleText) {
    const p = world.getPlayerPos();
    const scr = world.projectToScreen(p.x, 2.35, p.z);
    if (!scr) el.hidden = true;
    else {
      el.style.left = `${scr.x}px`;
      el.style.top = `${scr.y}px`;
    }
  }
  const now = performance.now();
  for (const [name, bub] of [...remoteChatBubbles]) {
    if (now > bub.until) {
      bub.el.remove();
      remoteChatBubbles.delete(name);
      continue;
    }
    const pos = world.getRemotePlayerPosByName(name);
    if (!pos) {
      bub.el.hidden = true;
      continue;
    }
    const scr = world.projectToScreen(pos.x, 2.35, pos.z);
    if (!scr) {
      bub.el.hidden = true;
      continue;
    }
    bub.el.hidden = false;
    bub.el.style.left = `${scr.x}px`;
    bub.el.style.top = `${scr.y}px`;
  }
}

/** True when focus is in a real text field (not buttons / checkboxes). */
function isTypingField(el: Element | null): boolean {
  if (!el || !(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag !== "INPUT") return false;
  const type = ((el as HTMLInputElement).type || "text").toLowerCase();
  return !["button", "submit", "checkbox", "radio", "file", "reset", "image", "color", "range", "hidden"].includes(
    type
  );
}

function isChatInput(el: Element | null): boolean {
  return !!el && (el as HTMLElement).id === "chat-input";
}

/** Keep chat ready unless the player is in shop/bank search, qty, etc. */
function focusChatIfIdle() {
  if (!gameEl.classList.contains("active")) return;
  if (world?.isEditorActive?.() || world?.editMode || world?.weatherEditMode || world?.weaponEditor?.active)
    return;
  const chat = document.getElementById("chat-input") as HTMLInputElement | null;
  if (!chat || chat.disabled) return;
  const ae = document.activeElement;
  if (isTypingField(ae) && !isChatInput(ae)) return;
  if (isChatInput(ae)) return;
  chat.focus({ preventScroll: true });
}

document.getElementById("chat-input")?.addEventListener("input", () => {
  const input = document.getElementById("chat-input") as HTMLInputElement;
  if (input.value.trim()) setChatHeadBubble("…", true);
  else setChatHeadBubble("", false);
});

document.getElementById("chat-form")!.addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = document.getElementById("chat-input") as HTMLInputElement;
  const text = input.value.trim();
  if (!text) return;
  input.value = "";
  if (handleAdminChatCommand(text)) {
    focusChatIfIdle();
    return;
  }
  // Private message when Private channel / friend selected / /w command
  {
    let body = text;
    let to = whisperTarget;
    const m = text.match(/^\/(?:w|msg)\s+(\S+)\s+(.+)$/i);
    if (m) {
      to = m[1]!;
      body = m[2]!;
    }
    const wantPrivate =
      chatChannel === "private" || !!m || text.startsWith("/w ") || text.startsWith("/msg ");
    if (wantPrivate) {
      if (!to) {
        pushLog("Pick a friend (☺) or use /w Name message");
        focusChatIfIdle();
        return;
      }
      if (!onlineFriendNames.has(to.toLowerCase())) {
        openLeaveLetterUi(to);
        focusChatIfIdle();
        return;
      }
      presence?.sendWhisper(to, body);
      appendPrivateChat(to, body, true);
      setChatHeadBubble(body, false, chatBubbleHoldMs(body));
      focusChatIfIdle();
      return;
    }
  }
  setChatHeadBubble(text, false, chatBubbleHoldMs(text));
  try {
    const { message } = await api.sendChat(text);
    appendChat(message);
  } catch (err) {
    pushLog(`Chat failed: ${(err as Error).message}`);
  }
  focusChatIfIdle();
});

document.querySelectorAll("[data-chat-channel]").forEach((btn) => {
  btn.addEventListener("click", () => {
    chatChannel = String((btn as HTMLElement).dataset.chatChannel) as ChatChannel;
    syncChatChrome();
  });
});
document.getElementById("chat-toggle-size")?.addEventListener("click", () => {
  chatMinimized = !chatMinimized;
  syncChatChrome();
});
document.getElementById("tab-chat-btn")?.addEventListener("click", () => {
  chatMinimized = false;
  syncChatChrome();
  const input = document.getElementById("chat-input") as HTMLInputElement | null;
  input?.focus();
});
syncChatChrome();

/** Type into chat without clicking it; leave shop/bank search alone. */
window.addEventListener(
  "keydown",
  (e) => {
    if (!gameEl.classList.contains("active") || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (world?.isEditorActive?.() || world?.editMode || world?.weatherEditMode || world?.weaponEditor?.active)
    return;
    const ae = document.activeElement;
    if (isTypingField(ae) && !isChatInput(ae)) return;
    if (e.key.startsWith("Arrow") || e.key === "Tab" || e.key === "Escape") return;

    const chat = document.getElementById("chat-input") as HTMLInputElement | null;
    if (!chat) return;

    if (isChatInput(ae)) return;

    const typingKey =
      e.key.length === 1 || e.key === "Backspace" || e.key === "Delete" || e.key === "Enter";
    if (!typingKey) return;

    chat.focus({ preventScroll: true });
    if (e.key === "Enter") {
      e.preventDefault();
      (document.getElementById("chat-form") as HTMLFormElement | null)?.requestSubmit();
      return;
    }
    if (e.key.length === 1) {
      e.preventDefault();
      const max = chat.maxLength > 0 ? chat.maxLength : 240;
      const start = chat.selectionStart ?? chat.value.length;
      const end = chat.selectionEnd ?? chat.value.length;
      if (chat.value.length - (end - start) >= max) return;
      chat.value = chat.value.slice(0, start) + e.key + chat.value.slice(end);
      const caret = start + 1;
      chat.setSelectionRange(caret, caret);
      chat.dispatchEvent(new Event("input", { bubbles: true }));
      return;
    }
    if (e.key === "Backspace") {
      e.preventDefault();
      const start = chat.selectionStart ?? chat.value.length;
      const end = chat.selectionEnd ?? chat.value.length;
      if (start === end && start > 0) {
        chat.value = chat.value.slice(0, start - 1) + chat.value.slice(end);
        chat.setSelectionRange(start - 1, start - 1);
      } else if (start !== end) {
        chat.value = chat.value.slice(0, start) + chat.value.slice(end);
        chat.setSelectionRange(start, start);
      }
      chat.dispatchEvent(new Event("input", { bubbles: true }));
    }
  },
  true
);

document.addEventListener("pointerup", () => {
  if (!gameEl.classList.contains("active")) return;
  requestAnimationFrame(() => focusChatIfIdle());
});

/** Dev-map / allowlisted admin slash commands (not sent to public chat). */
function handleAdminChatCommand(text: string): boolean {
  if (!text.startsWith("::")) return false;
  const adminOk = state?.save.mapMode === "dev" || isGameAdmin(user?.username);
  if (!state || !adminOk) {
    pushLog("Admin commands need the Dev map (or an admin account).");
    return true;
  }
  if (!world) return true;
  const parts = text.slice(2).trim().toLowerCase().split(/\s+/);
  const cmd = parts[0] ?? "";
  if (cmd === "adminshop" || cmd === "ashop") {
    openShopUi("admin");
    pushLog("Admin shop open — free test items + orbs (map stalls removed).");
    return true;
  }
  if (cmd === "silvershop" || cmd === "silver") {
    openShopUi("silver");
    pushLog("Silver Emporium open.");
    return true;
  }
  if (cmd === "givesilver") {
    const n = Math.max(1, Math.floor(Number(parts[1]) || 100));
    state.addSilver(n);
    pushLog(`Granted ${n} silver (now ${state.silverBalance()}).`);
    renderHud();
    return true;
  }
  if (cmd === "adminpets" || cmd === "apets") {
    const sub = parts[1] ?? "";
    const list = SHOP_ANIMALS;
    if (!sub || sub === "list" || sub === "help") {
      pushLog("::adminpets <id|all|prism> — spawn Silver Emporium pets into orb panel.");
      for (const a of list) pushLog(`  ${a.id}${a.premium ? " (premium)" : ""}`);
      return true;
    }
    if (sub === "all") {
      let n = 0;
      for (const a of list) {
        if (state.unlockShopAnimal(a.id, { admin: true })) n += 1;
      }
      pushLog(`Spawned ${n} shop pets into your orb panel.`);
      syncPetVisual();
      renderHud();
      return true;
    }
    const id =
      sub === "prism"
        ? "shop_animal_prism"
        : list.find((a) => a.id === sub || a.id.endsWith(sub) || a.name.toLowerCase().includes(sub))
            ?.id;
    if (!id) {
      pushLog(`Unknown shop pet “${sub}”. Try ::adminpets list`);
      return true;
    }
    const pet = state.unlockShopAnimal(id, { admin: true });
    pushLog(pet ? `Spawned ${pet.name} into orb panel.` : "Could not spawn pet.");
    syncPetVisual();
    renderHud();
    return true;
  }
  if (cmd === "vec" || cmd === "pos" || cmd === "collision" || cmd === "col") {
    // ::vec — dump pos + nearby solids/water. Optional: ::vec x z   or   ::vec x,z
    const rawArgs = text.slice(2).trim().split(/\s+/).slice(1);
    let px = world.getPlayerPos().x;
    let pz = world.getPlayerPos().z;
    if (rawArgs.length >= 1) {
      const joined = rawArgs.join(" ").replace(/,/g, " ").trim();
      const nums = joined
        .split(/\s+/)
        .map((s) => Number(s))
        .filter((n) => Number.isFinite(n));
      if (nums.length >= 2) {
        px = nums[0]!;
        pz = nums[1]!;
      }
    }
    const area = world.areaId;
    const probe = probeCollisionsAt(px, pz, area);
    const nodeBits = world
      .allNodes()
      .map((n) => {
        const d = Math.hypot(n.x - px, n.z - pz);
        if (d > probe.scanR + 1.5) return null;
        return {
          id: n.id,
          kind: n.kind,
          label: n.label,
          x: Math.round(n.x * 1000) / 1000,
          z: Math.round(n.z * 1000) / 1000,
          dist: Math.round(d * 1000) / 1000,
          propId: n.meta?.propId ?? n.meta?.model ?? undefined,
          noSolid: n.meta?.noSolid === true ? true : undefined,
          solidR: n.meta?.solidR != null ? Number(n.meta.solidR) : undefined,
          waterBody: n.meta?.waterBody,
        };
      })
      .filter(Boolean)
      .sort((a, b) => (a!.dist as number) - (b!.dist as number))
      .slice(0, 20);
    const blockers = probe.solids.filter((s) => s.blocking);
    const blob = {
      kind: "va_vec",
      v: 1,
      mapMode: state.save.mapMode,
      area: probe.area,
      pos: { x: probe.x, z: probe.z },
      resolved: probe.resolved,
      pushed: probe.pushed,
      inBounds: probe.inBounds,
      bounds: probe.bounds,
      padding: probe.padding,
      blocking: blockers,
      solids: probe.solids,
      water: probe.water,
      nodes: nodeBits,
    };
    const json = JSON.stringify(blob);
    const pretty = JSON.stringify(blob, null, 2);
    void navigator.clipboard?.writeText(json).then(
      () => pushLog("::vec copied to clipboard — paste it in chat with me."),
      () => pushLog("::vec ready (clipboard blocked — copy from the log below).")
    );
    state.log(
      `Vec ${probe.x.toFixed(2)}, ${probe.z.toFixed(2)} · ${area}` +
        (probe.pushed > 0.01 ? ` · pushed ${probe.pushed.toFixed(2)}` : " · free") +
        (blockers.length ? ` · BLOCKED by ${blockers.map((b) => b.id).join(", ")}` : "")
    );
    for (const line of pretty.split("\n")) pushLog(line);
    return true;
  }
  if (cmd === "weapon" || cmd === "aniweapon") {
    const ani = cmd === "aniweapon";
    const sub = parts[1] ?? "";
    world.onWeaponEditorLog = (msg) => {
      state?.log(msg);
      pushLog(msg);
    };
    if (sub === "dump" || sub === "print") {
      world.weaponEditor.dump();
      return true;
    }
    if (sub === "off" || sub === "close" || sub === "cancel") {
      if (world.weaponEditor.active) world.weaponEditor.close(false);
      return true;
    }
    if (sub === "done" || sub === "save") {
      if (world.weaponEditor.active) world.weaponEditor.confirm();
      else world.weaponEditor.open(undefined, { ani });
      return true;
    }
    if (sub === "snap") {
      if (!world.weaponEditor.active) world.weaponEditor.open(undefined, { ani });
      world.weaponEditor.snapToHand();
      return true;
    }
    world.weaponEditor.toggle(undefined, { ani });
    return true;
  }
  if (cmd === "animations" || cmd === "anims" || cmd === "anim") {
    const sub = (parts[1] ?? "").trim();
    if (!sub || sub === "help" || sub === "?") {
      pushLog("::animations list | next | stop | <ClipName> | loop <ClipName>");
      pushLog(`Clips: ${ADMIN_ANIM_CLIPS.slice(0, 12).join(", ")}… (${ADMIN_ANIM_CLIPS.length} total)`);
      return true;
    }
    if (sub === "list") {
      for (let i = 0; i < ADMIN_ANIM_CLIPS.length; i += 6) {
        pushLog(ADMIN_ANIM_CLIPS.slice(i, i + 6).join(", "));
      }
      return true;
    }
    if (sub === "stop" || sub === "clear" || sub === "off") {
      world.clearEmote();
      pushLog("Animations cleared.");
      return true;
    }
    if (sub === "next" || sub === "cycle") {
      const idx = Number(world.player.userData.adminAnimIdx ?? 0) % ADMIN_ANIM_CLIPS.length;
      const clip = ADMIN_ANIM_CLIPS[idx]!;
      world.player.userData.adminAnimIdx = idx + 1;
      world.playAdminAnim(clip, false);
      pushLog(`Anim ${idx + 1}/${ADMIN_ANIM_CLIPS.length}: ${clip}`);
      return true;
    }
    if (sub === "loop") {
      const clip = parts.slice(2).join("_") || parts[2] || "";
      // Allow ::animations loop Death_A or ::animations loop Death A
      const name =
        parts.length > 2
          ? text
              .slice(2)
              .trim()
              .replace(/^anims?(ations)?\s+loop\s+/i, "")
              .trim()
          : "";
      const clipName = name || clip;
      if (!clipName) {
        pushLog("Usage: ::animations loop Clip_Name");
        return true;
      }
      world.playAdminAnim(clipName, true);
      pushLog(`Looping ${clipName}`);
      return true;
    }
    // ::animations Death_A  or  ::animations Death A
    const clipName = text
      .slice(2)
      .trim()
      .replace(/^anims?(ations)?\s+/i, "")
      .trim()
      .replace(/\s+/g, "_");
    if (!clipName) {
      pushLog("Usage: ::animations <ClipName>");
      return true;
    }
    world.playAdminAnim(clipName, false);
    pushLog(`Playing ${clipName}`);
    return true;
  }
  pushLog(`Unknown admin command ::${cmd}`);
  return true;
}

function interactNearest() {
  if (!state || !world) return;
  const pos = world.getPlayerPos();
  let best = null as ReturnType<World3D["allNodes"]>[number] | null;
  let bestD = 2.8;
  for (const node of world.allNodes()) {
    if (node.kind === "zone") continue;
    const mesh = world.nodeMeshes.get(node.id);
    if (mesh && !mesh.visible) continue;
    const d = Math.hypot(node.x - pos.x, node.z - pos.z);
    const score = d - (node.kind === "ground_egg" ? 1.5 : 0);
    if (score < bestD) {
      bestD = score;
      best = node;
    }
  }
  if (!best) {
    pushLog("Nothing nearby to interact with.");
    return;
  }
  doInteract(best);
}

syncAdsUi();

(async () => {
  if (!api.getToken()) return;
  // Don't fight a manual login already in progress
  if (authSubmitInFlight || gameEl.classList.contains("active")) return;
  showWorldLoading("Signing in…", "Restoring your session…");
  try {
    const { user: u } = await api.me();
    const { save } = await api.loadCharacter();
    if (authSubmitInFlight || gameEl.classList.contains("active")) {
      hideWorldLoading();
      return;
    }
    hideWorldLoading();
    await enterWorld(u, save);
  } catch {
    hideWorldLoading();
    document.querySelectorAll(".fullscreen-gate").forEach((el) => el.remove());
    fsPromptActive = false;
    api.setToken(null);
    syncAdsUi();
  }
})();
