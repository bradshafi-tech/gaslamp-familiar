/** Cycling login hero scenes built from in-game icon art. */

export type AuthScene = {
  id: string;
  caption: string;
  tint: string;
  pieces: { src: string; className: string; alt?: string }[];
};

export const AUTH_SCENES: AuthScene[] = [
  {
    id: "fire-cast",
    caption: "Gaslamp in Fire robes — Ember Sprite special",
    tint: "rgba(226, 91, 42, 0.5)",
    pieces: [
      { src: "/icons/fire_wizard_hat.png", className: "piece hat" },
      { src: "/icons/fire_wizard_top.png", className: "piece top" },
      { src: "/icons/fire_wizard_robe.png", className: "piece robe" },
      { src: "/icons/fire_staff.png", className: "piece weapon" },
      { src: "/icons/fam/ember_sprite.png", className: "piece familiar" },
      { src: "/icons/spell_fire.png", className: "piece spell" },
      { src: "/icons/orb_fire_1.png", className: "piece orb-float" },
    ],
  },
  {
    id: "water-cast",
    caption: "River Newt follows a Water wand cast",
    tint: "rgba(58, 160, 255, 0.48)",
    pieces: [
      { src: "/icons/water_amulet.png", className: "piece amulet" },
      { src: "/icons/mystic_cap.png", className: "piece hat" },
      { src: "/icons/mystic_smock.png", className: "piece top" },
      { src: "/icons/mystic_robe.png", className: "piece robe" },
      { src: "/icons/water_wand.png", className: "piece weapon" },
      { src: "/icons/fam/river_newt.png", className: "piece familiar" },
      { src: "/icons/spell_water.png", className: "piece spell" },
      { src: "/icons/orb_earth_1.png", className: "piece orb-float alt" },
    ],
  },
  {
    id: "ghost-cast",
    caption: "Ghost set — Understreet Wisp at Magic 25",
    tint: "rgba(180, 140, 255, 0.45)",
    pieces: [
      { src: "/icons/ghost_wizard_hat.png", className: "piece hat" },
      { src: "/icons/ghost_wizard_top.png", className: "piece top" },
      { src: "/icons/ghost_wizard_robe.png", className: "piece robe" },
      { src: "/icons/ghost_staff.png", className: "piece weapon" },
      { src: "/icons/fam/understreet_wisp.png", className: "piece familiar" },
      { src: "/icons/spell_ghost.png", className: "piece spell" },
      { src: "/icons/orb_ghost.png", className: "piece orb-float" },
    ],
  },
  {
    id: "melee",
    caption: "Steel plate vs alley threats — Crow on the wing",
    tint: "rgba(160, 140, 90, 0.42)",
    pieces: [
      { src: "/icons/steel_helm.png", className: "piece hat" },
      { src: "/icons/steel_platebody.png", className: "piece top" },
      { src: "/icons/steel_platelegs.png", className: "piece robe" },
      { src: "/icons/steel_sword.png", className: "piece weapon slash" },
      { src: "/icons/steel_shield.png", className: "piece shield" },
      { src: "/icons/fam/cobble_crow.png", className: "piece familiar foe" },
      { src: "/icons/fam/sparring_imp.png", className: "piece foe" },
    ],
  },
  {
    id: "archery",
    caption: "Shortbow lines — Mist Hare keeps pace",
    tint: "rgba(90, 140, 80, 0.42)",
    pieces: [
      { src: "/icons/linen_cap.png", className: "piece hat" },
      { src: "/icons/work_smock.png", className: "piece top" },
      { src: "/icons/cord_trousers.png", className: "piece robe" },
      { src: "/icons/oak_shortbow.png", className: "piece weapon bow" },
      { src: "/icons/bronze_arrows.png", className: "piece ammo" },
      { src: "/icons/fam/mist_hare.png", className: "piece familiar" },
      { src: "/icons/fam/street_ferret.png", className: "piece foe" },
    ],
  },
  {
    id: "earth-cast",
    caption: "Earth robes and Dwarf Dragon charge",
    tint: "rgba(100, 150, 70, 0.48)",
    pieces: [
      { src: "/icons/earth_wizard_hat.png", className: "piece hat" },
      { src: "/icons/earth_wizard_top.png", className: "piece top" },
      { src: "/icons/earth_wizard_robe.png", className: "piece robe" },
      { src: "/icons/earth_wand.png", className: "piece weapon" },
      { src: "/icons/fam/dwarf_dragon.png", className: "piece familiar" },
      { src: "/icons/spell_earth.png", className: "piece spell" },
      { src: "/icons/orb_earth_2.png", className: "piece orb-float" },
    ],
  },
  {
    id: "sporb",
    caption: "Gaslamp and the Orbs — Sprites, Sporbs, and more",
    tint: "rgba(201, 162, 39, 0.48)",
    pieces: [
      { src: "/icons/fam/sporb.png", className: "piece sporb-hero" },
      { src: "/icons/rainbow_orb_t1.png", className: "piece orb-float" },
      { src: "/icons/orb_yellow.png", className: "piece orb-float alt" },
      { src: "/icons/fam/lamp_moth.png", className: "piece familiar" },
      { src: "/icons/fam/ember_sprite.png", className: "piece foe" },
      { src: "/icons/evolve_crystal.png", className: "piece spell" },
    ],
  },
];

/** Floating pickups / eyed familiars around the login frame. */
const AUTH_MOTES: { src: string; className: string; style: string }[] = [
  { src: "/icons/orb_yellow.png", className: "auth-mote eyed", style: "--x:8%;--y:18%;--s:52px;--d:0s;--dur:7.5s" },
  { src: "/icons/orb_fire_2.png", className: "auth-mote eyed", style: "--x:88%;--y:22%;--s:46px;--d:1.2s;--dur:8.2s" },
  { src: "/icons/orb_ghost.png", className: "auth-mote eyed", style: "--x:78%;--y:68%;--s:58px;--d:0.4s;--dur:6.8s" },
  { src: "/icons/orb_spark_1.png", className: "auth-mote eyed", style: "--x:14%;--y:72%;--s:48px;--d:2s;--dur:9s" },
  { src: "/icons/orb_rare_1.png", className: "auth-mote eyed", style: "--x:92%;--y:48%;--s:42px;--d:1.6s;--dur:7.2s" },
  { src: "/icons/rainbow_orb_t1.png", className: "auth-mote eyed", style: "--x:4%;--y:46%;--s:44px;--d:0.8s;--dur:8.6s" },
  { src: "/icons/water_essence.png", className: "auth-mote symbol", style: "--x:22%;--y:12%;--s:36px;--d:0.3s;--dur:6.4s" },
  { src: "/icons/ghost_essence.png", className: "auth-mote symbol", style: "--x:70%;--y:10%;--s:34px;--d:1.4s;--dur:7s" },
  { src: "/icons/fire_rune.png", className: "auth-mote symbol", style: "--x:84%;--y:36%;--s:32px;--d:2.2s;--dur:5.8s" },
  // Most rock orbs look like plain ore — a few blink as a rare-orb hint
  { src: "/icons/copper_ore.png", className: "auth-mote symbol", style: "--x:6%;--y:32%;--s:38px;--d:0.6s;--dur:8s" },
  { src: "/icons/tin_ore.png", className: "auth-mote symbol", style: "--x:18%;--y:58%;--s:34px;--d:1.8s;--dur:7.4s" },
  { src: "/icons/iron_ore.png", className: "auth-mote eyed rock-orb", style: "--x:86%;--y:82%;--s:44px;--d:0.9s;--dur:6.6s" },
  { src: "/icons/silver_ore.png", className: "auth-mote eyed rock-orb", style: "--x:30%;--y:84%;--s:42px;--d:2.5s;--dur:8.8s" },
  { src: "/icons/copper_ore.png", className: "auth-mote eyed rock-orb", style: "--x:72%;--y:40%;--s:40px;--d:3.1s;--dur:7.9s" },
  { src: "/icons/orb_shard.png", className: "auth-mote symbol", style: "--x:62%;--y:78%;--s:30px;--d:1.1s;--dur:6.2s" },
  { src: "/icons/water_shard.png", className: "auth-mote symbol", style: "--x:42%;--y:8%;--s:28px;--d:1.7s;--dur:7.8s" },
  { src: "/icons/fire_shard.png", className: "auth-mote symbol", style: "--x:54%;--y:88%;--s:28px;--d:0.2s;--dur:5.5s" },
  { src: "/icons/ghost_shard.png", className: "auth-mote symbol", style: "--x:96%;--y:14%;--s:30px;--d:2.8s;--dur:9.2s" },
  { src: "/icons/evolve_crystal.png", className: "auth-mote symbol", style: "--x:10%;--y:88%;--s:34px;--d:1.3s;--dur:7.6s" },
  { src: "/icons/orb_spark_2.png", className: "auth-mote eyed", style: "--x:48%;--y:16%;--s:40px;--d:2.4s;--dur:8.4s" },
  { src: "/icons/orb_earth_2.png", className: "auth-mote eyed", style: "--x:36%;--y:76%;--s:44px;--d:0.5s;--dur:6.9s" },
];

export function authSplashMarkup(): string {
  const scenes = AUTH_SCENES.map(
    (sc, i) => `
    <div class="auth-scene ${i === 0 ? "active" : ""}" data-scene="${sc.id}" style="--scene-tint:${sc.tint}">
      <div class="auth-scene-glow"></div>
      <div class="auth-scene-stage">
        ${sc.pieces.map((p) => `<img class="${p.className}" src="${p.src}" alt="" draggable="false" />`).join("")}
      </div>
      <p class="auth-scene-caption">${sc.caption}</p>
    </div>`
  ).join("");

  const motes = AUTH_MOTES.map(
    (m) =>
      `<span class="${m.className}" style="${m.style}"><img src="${m.src}" alt="" draggable="false" /></span>`
  ).join("");

  return `
  <div class="auth-stage" aria-hidden="true">
    <div class="auth-fog"></div>
    <div class="auth-orb-ring"></div>
    <div class="auth-motes">${motes}</div>
    ${scenes}
  </div>`;
}

export function startAuthSceneCycle(root: HTMLElement): () => void {
  const scenes = [...root.querySelectorAll<HTMLElement>(".auth-scene")];
  if (scenes.length < 2) return () => {};
  let idx = 0;
  const id = window.setInterval(() => {
    scenes[idx]?.classList.remove("active");
    idx = (idx + 1) % scenes.length;
    scenes[idx]?.classList.add("active");
  }, 5200);
  return () => clearInterval(id);
}
