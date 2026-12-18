/**
 * First-visit boss cutscenes — sacrificial mobs die to the boss, then the real room loads.
 */
import type { GameState } from "./state";
import type { World3D } from "./world3d";
import { mintAreaInstanceId, type AreaTemplateId } from "../content/world";
import { EMBER_LION_ID } from "../content/ember-sphere";
import { CINDER_DRAGON_ID } from "../content/cinder-den";
import { DUNGEON_ROCK_ID } from "../content/dungeon-rock";

export type IntroSplat = (
  pos: { x: number; y: number; z: number },
  text: string,
  kind: string
) => void;

type VictimSpec = {
  label: string;
  x: number;
  z: number;
  atMs: number;
  hit: string;
  tint: number[];
  kind?: "enemy" | "npc";
  meta?: Record<string, string | number | boolean>;
};

function findBossMesh(world: World3D, idPrefix: string) {
  return [...world.nodeMeshes.entries()].find(([id]) => id.startsWith(idPrefix))?.[1] ?? null;
}

function runBossIntro(opts: {
  state: GameState;
  world: World3D;
  template: AreaTemplateId;
  spawn: { x: number; z: number };
  bossIdPrefix: string;
  flag: "gooblobHideoutIntroSeen" | "emberSphereIntroSeen" | "cinderDenIntroSeen";
  openLog: string;
  closeLog: string;
  realArea: AreaTemplateId;
  victims: VictimSpec[];
  onSplat?: IntroSplat;
  endMs: number;
}) {
  const { state, world } = opts;
  if (world.cutsceneActive) return;
  const cutArea = mintAreaInstanceId(opts.template);
  world.cutsceneActive = true;
  world.moveTarget = null;
  world.enterArea(cutArea, opts.spawn);
  world.syncGroundItems(state.save.groundItems);
  state.log(opts.openLog);
  world.hidePlayerForCutscene(true);

  const bossMesh = findBossMesh(world, opts.bossIdPrefix);
  const victimIds: string[] = [];

  for (let i = 0; i < opts.victims.length; i++) {
    const v = opts.victims[i]!;
    const id = world.spawnRuntimeNpc({
      id: `intro_victim_${Date.now().toString(36)}_${i}`,
      kind: v.kind === "npc" ? "npc" : "enemy",
      label: v.label,
      x: v.x,
      z: v.z,
      meta: {
        area: cutArea,
        noSolid: true,
        hp: 1,
        maxHit: 0,
        attackTicks: 99,
        introVictim: true,
        ...(v.meta ?? {}),
      },
    });
    victimIds.push(id);
    const mesh = world.nodeMeshes.get(id);
    if (bossMesh && mesh) {
      const dx = bossMesh.position.x - mesh.position.x;
      const dz = bossMesh.position.z - mesh.position.z;
      mesh.rotation.y = Math.atan2(dx, dz);
    }
  }
  if (bossMesh && victimIds[0]) {
    const first = world.nodeMeshes.get(victimIds[0]!);
    if (first) {
      const dx = first.position.x - bossMesh.position.x;
      const dz = first.position.z - bossMesh.position.z;
      bossMesh.rotation.y = Math.atan2(dx, dz);
    }
  }

  for (let i = 0; i < opts.victims.length; i++) {
    const v = opts.victims[i]!;
    const vid = victimIds[i]!;
    window.setTimeout(() => {
      if (!world.cutsceneActive) return;
      const mesh = world.nodeMeshes.get(vid);
      const pos = mesh
        ? { x: mesh.position.x, y: 1.25, z: mesh.position.z }
        : { x: v.x, y: 1.25, z: v.z };
      opts.onSplat?.(pos, v.hit, "hurt");
      state.log(`${v.label} is struck for ${v.hit}!`);
      world.playEnemyDeathDisperse(vid, v.tint);
      window.setTimeout(() => world.removeDynamicNode(vid), 1400);
    }, v.atMs);
  }

  window.setTimeout(() => {
    if (!world.cutsceneActive) return;
    state.save[opts.flag] = true;
    state.mark();
    world.hidePlayerForCutscene(false);
    world.cutsceneActive = false;
    const doomed = cutArea;
    world.enterArea(opts.realArea, opts.spawn);
    world.syncGroundItems(state.save.groundItems);
    world.destroyAreaInstance(doomed);
    state.log(opts.closeLog);
  }, opts.endMs);
}

/** Gooblobs Hideout — knight crushed by Dungeon Rock. */
export function playGooblobHideoutIntro(
  state: GameState,
  world: World3D,
  opts?: { onSplat?: IntroSplat }
) {
  runBossIntro({
    state,
    world,
    template: "gooblob_hideout",
    spawn: { x: 0, z: -8 },
    bossIdPrefix: DUNGEON_ROCK_ID,
    flag: "gooblobHideoutIntroSeen",
    openLog: "A fallen knight faces the Dungeon Rock…",
    closeLog: "You step into Gooblobs Hideout — the Dungeon Rock waits in the fog.",
    realArea: "gooblob_hideout",
    endMs: 4200,
    onSplat: opts?.onSplat,
    victims: [
      {
        label: "Fallen Knight",
        x: 0,
        z: 0.6,
        atMs: 1600,
        hit: "50",
        tint: [0x6a8a4a, 0x3a9a48],
        kind: "npc",
        meta: { npc: "knight", character: "Knight" },
      },
    ],
  });
}

/** Ember Sphere — two gooblobs burned by the Emberwing Lion. */
export function playEmberSphereIntro(
  state: GameState,
  world: World3D,
  opts?: { onSplat?: IntroSplat }
) {
  runBossIntro({
    state,
    world,
    template: "ember_sphere",
    spawn: { x: 0, z: -8.2 },
    bossIdPrefix: EMBER_LION_ID,
    flag: "emberSphereIntroSeen",
    openLog: "Two gooblobs tremble before the Emberwing Lion…",
    closeLog: "The ashes settle — the Emberwing Lion turns its gaze on you.",
    realArea: "ember_sphere",
    endMs: 5200,
    onSplat: opts?.onSplat,
    victims: [
      {
        label: "Ash Gooblob",
        x: -1.4,
        z: -1.2,
        atMs: 1400,
        hit: "28",
        tint: [0xff6a3a, 0xffc040],
        meta: { model: "gooblob", element: "fire", tint: 0xff8a4a, scale: 0.85 },
      },
      {
        label: "Cinder Gooblob",
        x: 1.5,
        z: -0.6,
        atMs: 2800,
        hit: "34",
        tint: [0xff4a2a, 0xffe066],
        meta: { model: "gooblob", element: "fire", tint: 0xff6a2a, scale: 0.9 },
      },
    ],
  });
}

/** Cinder Den — three fire-wisps obliterated by the Cinder Dragon. */
export function playCinderDenIntro(
  state: GameState,
  world: World3D,
  opts?: { onSplat?: IntroSplat }
) {
  runBossIntro({
    state,
    world,
    template: "cinder_den",
    spawn: { x: 0, z: -8 },
    bossIdPrefix: CINDER_DRAGON_ID,
    flag: "cinderDenIntroSeen",
    openLog: "Three fire-wisps rush the Cinder Dragon — and regret it…",
    closeLog: "The den falls quiet. The Cinder Dragon waits.",
    realArea: "cinder_den",
    endMs: 6800,
    onSplat: opts?.onSplat,
    victims: [
      {
        label: "Fire Wisp",
        x: -2.0,
        z: 0.2,
        atMs: 1200,
        hit: "42",
        tint: [0xff4a2a, 0xff8a40],
        meta: { model: "gooblob", element: "fire", tint: 0xff5520, scale: 0.55 },
      },
      {
        label: "Ember Wisp",
        x: 0.2,
        z: 1.0,
        atMs: 2600,
        hit: "48",
        tint: [0xff6a3a, 0xffc040],
        meta: { model: "gooblob", element: "fire", tint: 0xff7030, scale: 0.6 },
      },
      {
        label: "Spark Wisp",
        x: 2.1,
        z: 0.4,
        atMs: 4000,
        hit: "55",
        tint: [0xffe066, 0xff4a2a],
        meta: { model: "gooblob", element: "fire", tint: 0xff9020, scale: 0.58 },
      },
    ],
  });
}
