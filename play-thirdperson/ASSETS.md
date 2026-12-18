# Gaslamp & the Orbs 2 — assets

## CraftPix links (2D only — not used as 3D)

The CraftPix freebies (medieval village buildings, summer/autumn tilesets, poison swamp) are **top-down vector/PNG**. They cannot drive the WASD 3D map. We use **KayKit** 3D (Adventurers, forest, city-builder roads) and Gaslamp’s live `map-layout.json` coordinates instead. Optionally use CraftPix later as a **minimap/skin** overlay.

Hub map: **live-synced** from Orbs 1 `GET /api/world-layout` (same published Player World). Fallback: cached localStorage, then `public/data/gaslamp-hub.json`.

Offline / seed refresh:

```bash
node play-thirdperson/scripts/export-hub.mjs
node play-thirdperson/scripts/sync-missing-models.mjs
```

Ground texture: `public/textures/world/grass_repeat.png` (same as Orbs 1).

# Character & animation assets (fantasy FPS PVP)

## Active stack (Tier A — free CC0)

| Asset | Path | License |
|-------|------|---------|
| KayKit Adventurers (Mage, Knight, Barbarian, Rogue, Hooded) | `public/models/characters/kaykit/*.glb` | CC0 Kay Lousberg |
| KayKit Character Animations (Rig_Medium) | `public/models/characters/kaykit/animations/Rig_Medium/` | CC0 |
| Quaternius UAL1 (source only) | `public/models/characters/quaternius/anims/UAL1_Standard.glb` | CC0 |

**Class mapping**

- Mage → `Mage.glb`
- Archer → `Rogue_Hooded.glb` / `Rogue.glb`
- Melee → `Knight.glb` / `Barbarian.glb`

**Clip packs loaded at runtime**

- General (Idle, Hit, Death, Interact)
- MovementBasic (Walk, Run, Jump)
- MovementAdvanced (Strafe, Dodge, Crouch)
- CombatMelee / CombatRanged (swings, block, bow, magic cast)

## UAL retarget (optional polish)

KayKit already has `Running_Strafe_*`. UAL fills sprint/roll/spell/aim variants.

1. Run Blender with `scripts/retarget_ual_to_kaykit.py` (see script header).
2. Export `public/models/characters/kaykit/animations/ual-retargeted.glb`.
3. Set `UAL_RETARGETED_URL` in `src/content/ual.ts`.

Wishlist: `public/models/characters/kaykit/animations/ual-wanted.json`.

## Tier B — Synty (paid, optional)

See `public/models/characters/synty/README.md`. Enable `SYNT_ENABLED` in `src/content/synty.ts` after dropping GLBs.

## Do not use

- Quaternius modular outfit rebind onto foreign skeletons (caused headless/tilt).
- Separate skeletons per class.
- Unity-only `.anim` packs without FBX/GLTF.
