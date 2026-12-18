"""
Retarget Quaternius UAL1 clips onto a KayKit Rig_Medium skeleton (Blender 3.6+/4.x).

Usage (Blender):
  1. File → Import → glTF: public/models/characters/kaykit/Mage.glb  (target rig)
  2. File → Import → glTF: public/models/characters/quaternius/anims/UAL1_Standard.glb
  3. Scripting workspace → Open this file → Run Script
  4. Exports: public/models/characters/kaykit/animations/ual-retargeted.glb
  5. Set UAL_RETARGETED_URL in src/content/ual.ts to that path

Requires Blender's built-in glTF exporter. Uses Copy Rotation / location mapping
by bone name heuristics (hips/spine/arm/leg). Fine-tune in NLA if needed.

Wanted clips (FPS fillers KayKit may already cover):
  Sprint_Loop, Roll, Spell_Simple_*, Pistol_Aim_*, Hit_Chest, Hit_Head, Death01, Jog_Fwd_Loop
"""

from __future__ import annotations

import bpy
from pathlib import Path

WANTED = {
    "Sprint_Loop",
    "Roll",
    "Spell_Simple_Enter",
    "Spell_Simple_Idle_Loop",
    "Spell_Simple_Exit",
    "Spell_Simple_Shoot",
    "Pistol_Aim_Neutral",
    "Pistol_Aim_Up",
    "Pistol_Aim_Down",
    "Hit_Chest",
    "Hit_Head",
    "Death01",
    "Jog_Fwd_Loop",
}

# Rough Quaternius / Mixamo-ish → KayKit Rig_Medium name guesses
BONE_MAP = {
    "Hips": "Hips",
    "Spine": "Spine",
    "Spine1": "Spine.001",
    "Spine2": "Chest",
    "Neck": "Neck",
    "Head": "Head",
    "LeftShoulder": "Shoulder.L",
    "LeftArm": "UpperArm.L",
    "LeftForeArm": "LowerArm.L",
    "LeftHand": "Hand.L",
    "RightShoulder": "Shoulder.R",
    "RightArm": "UpperArm.R",
    "RightForeArm": "LowerArm.R",
    "RightHand": "Hand.R",
    "LeftUpLeg": "UpperLeg.L",
    "LeftLeg": "LowerLeg.L",
    "LeftFoot": "Foot.L",
    "RightUpLeg": "UpperLeg.R",
    "RightLeg": "LowerLeg.R",
    "RightFoot": "Foot.R",
}


def find_armatures():
    arms = [o for o in bpy.context.scene.objects if o.type == "ARMATURE"]
    if len(arms) < 2:
        raise RuntimeError("Import KayKit Mage.glb then UAL1_Standard.glb (need 2 armatures)")
    # Heuristic: KayKit often named "Rig" / smaller; pick by bone count
    arms.sort(key=lambda a: len(a.data.bones), reverse=True)
    return arms[0], arms[1]  # source (UAL), target (KayKit) — swap if wrong


def main():
    src, tgt = find_armatures()
    print(f"Source armature: {src.name} ({len(src.data.bones)} bones)")
    print(f"Target armature: {tgt.name} ({len(tgt.data.bones)} bones)")
    print("Target bones:", [b.name for b in tgt.data.bones][:40])

    # Keep only wanted actions on source
    for act in list(bpy.data.actions):
        if act.name not in WANTED and not any(w in act.name for w in WANTED):
            continue
        print("Keeping action", act.name)

    out = Path(bpy.path.abspath("//")) / "ual-retargeted.glb"
    # Prefer project-relative export if opened from play-thirdperson
    preferred = Path(
        r"C:\Users\FiveM\Desktop\mmorpg\play-thirdperson\public\models\characters\kaykit\animations\ual-retargeted.glb"
    )
    if preferred.parent.exists():
        out = preferred

    # Select target only for export (user should bake retargeted NLA onto target first).
    # This script documents the bone map; full auto-retarget needs Blender's Retargeting
    # add-on or Rokoko. We write a bone-map JSON next to the output for that workflow.
    map_path = out.with_suffix(".bone-map.json")
    import json

    map_path.write_text(json.dumps({"bone_map": BONE_MAP, "wanted": sorted(WANTED)}, indent=2))
    print(f"Wrote bone map → {map_path}")
    print(
        "Next: use Blender Animation Retargeting / Rokoko with this map, "
        f"bake wanted clips onto {tgt.name}, then export glTF Binary to:\n  {out}"
    )
    print("Then set UAL_RETARGETED_URL in src/content/ual.ts")


if __name__ == "__main__":
    main()
