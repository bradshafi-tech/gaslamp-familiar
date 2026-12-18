# UAL → KayKit retarget

**Status:** KayKit `Rig_Medium_MovementAdvanced` already ships `Running_Strafe_Left/Right`, dodges, and crouch — enough for FPS PVP without UAL.

Quaternius `UAL1_Standard.glb` stays in `../quaternius/anims/` as a **source** for optional polish clips listed in `ual-wanted.json`.

## Bake once (Blender)

```text
blender --python play-thirdperson/scripts/retarget_ual_to_kaykit.py
```

(or open Mage.glb + UAL1 in Blender and run the script)

Export → `ual-retargeted.glb` here, then set in code:

```ts
// src/content/ual.ts
export const UAL_RETARGETED_URL = "/models/characters/kaykit/animations/ual-retargeted.glb";
```
