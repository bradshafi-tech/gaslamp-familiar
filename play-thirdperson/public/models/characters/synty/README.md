# Synty POLYGON (optional paid polish)

Drop purchased / exported GLBs here, then set `SYNT_ENABLED = true` in
[`src/content/synty.ts`](../../../../src/content/synty.ts).

## Expected files

| File | Class |
|------|--------|
| `Hero_Mage.glb` | Mage |
| `Hero_Knight.glb` | Melee (Knight) |
| `Hero_Barbarian.glb` | Melee (Barbarian) |
| `Hero_Archer.glb` | Archer |
| `anims/mixamo-combat.glb` | Mixamo clips retargeted to Synty humanoid |

## Buy

- [POLYGON Modular Fantasy Hero Characters](https://syntystore.com/products/polygon-modular-fantasy-hero-characters) (~$75 sale)
- Optional presets: [Fantasy Characters Pack](https://assetstore.unity.com/packages/3d/characters/humanoids/fantasy/polygon-fantasy-characters-pack-art-by-synty-97186) (~$30)

## Mixamo → GLB (Three.js)

1. Export Synty hero as FBX (humanoid / T-pose).
2. Upload to [Mixamo](https://www.mixamo.com/) → “without skin” downloads for:
   - `Walking`, `Running`, `Strafe`, `Jump`
   - `Casting Spell`, `Standing Aim Idle` / rifle aiming
   - `Sword Slash`, `Hit Reaction`, `Dying`
3. In Blender: import Synty body + Mixamo FBX → retarget → bake → export **glTF Binary**.
4. Save as `anims/mixamo-combat.glb` and enable `SYNT_ENABLED`.

Until then the game uses **KayKit Adventurers + Rig_Medium** (CC0).
