/**
 * Quaternius Universal Animation Library — fillers only.
 * Do NOT rebuild modular Quaternius bodies; retarget clips onto KayKit Rig_Medium once.
 *
 * Source (already in repo): /models/characters/quaternius/anims/UAL1_Standard.glb
 * Retargeted output (after Blender script): /models/characters/kaykit/animations/ual-retargeted.glb
 */

/** Clips from UAL that fill gaps / polish FPS aim (KayKit already has strafe). */
export const UAL_WANTED_CLIPS = [
  "Sprint_Loop",
  "Roll",
  "Spell_Simple_Enter",
  "Spell_Simple_Idle_Loop",
  "Spell_Simple_Exit",
  "Spell_Simple_Shoot",
  "Pistol_Aim_Neutral", // staff / wand aim overlay
  "Pistol_Aim_Up",
  "Pistol_Aim_Down",
  "Hit_Chest",
  "Hit_Head",
  "Death01",
  "Jog_Fwd_Loop",
] as const;

export const UAL_SOURCE_URL = "/models/characters/quaternius/anims/UAL1_Standard.glb";

/**
 * Set after running `scripts/retarget_ual_to_kaykit.py` in Blender.
 * Loader merges this pack when the file exists / URL is non-null.
 */
/** Becomes a string path after Blender retarget script writes the GLB. */
export const UAL_RETARGETED_URL: string | null = null;

export const UAL_CLIP_REMAP: Record<string, string> = {
  Sprint_Loop: "Running_A",
  Roll: "Dodge_Forward",
  Spell_Simple_Idle_Loop: "Ranged_Magic_Spellcasting",
  Spell_Simple_Shoot: "Ranged_Magic_Shoot",
  Pistol_Aim_Neutral: "Ranged_1H_Aiming",
  Hit_Chest: "Hit_A",
  Death01: "Death_A",
  Jog_Fwd_Loop: "Running_B",
};
