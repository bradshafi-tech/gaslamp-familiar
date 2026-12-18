/** Emotes + admin clip catalogue for KayKit Rig_Medium. */

export type PlayerEmoteDef = {
  id: string;
  label: string;
  /** One-shot (or down) clip hints. */
  play: string[];
  /** Loop after play (sit/lie idle). */
  loop?: string[];
  /** Stand-up when cancelling a held pose. */
  stand?: string[];
};

export const PLAYER_EMOTES: PlayerEmoteDef[] = [
  { id: "wave", label: "Wave", play: ["Waving"] },
  { id: "cheer", label: "Cheer", play: ["Cheering"] },
  { id: "pushups", label: "Push-ups", play: ["Push_Ups"], loop: ["Push_Ups"] },
  { id: "situps", label: "Sit-ups", play: ["Sit_Ups"], loop: ["Sit_Ups"] },
  {
    id: "sit_chair",
    label: "Sit (chair)",
    play: ["Sit_Chair_Down"],
    loop: ["Sit_Chair_Idle"],
    stand: ["Sit_Chair_StandUp"],
  },
  {
    id: "sit_floor",
    label: "Sit (floor)",
    play: ["Sit_Floor_Down"],
    loop: ["Sit_Floor_Idle"],
    stand: ["Sit_Floor_StandUp"],
  },
  {
    id: "lie",
    label: "Lie down",
    play: ["Lie_Down"],
    loop: ["Lie_Idle"],
    stand: ["Lie_StandUp"],
  },
];

/** Admin `::animations` — common clips to audition (exact names). */
export const ADMIN_ANIM_CLIPS: string[] = [
  "Idle_A",
  "Idle_B",
  "Walking_A",
  "Running_A",
  "Death_A",
  "Death_B",
  "Hit_A",
  "Hit_B",
  "Interact",
  "Use_Item",
  "PickUp",
  "Throw",
  "Waving",
  "Cheering",
  "Push_Ups",
  "Sit_Ups",
  "Sit_Chair_Down",
  "Sit_Chair_Idle",
  "Sit_Chair_StandUp",
  "Sit_Floor_Down",
  "Sit_Floor_Idle",
  "Sit_Floor_StandUp",
  "Lie_Down",
  "Lie_Idle",
  "Lie_StandUp",
  "Fishing_Cast",
  "Fishing_Idle",
  "Fishing_Reeling",
  "Fishing_Tug",
  "Fishing_Bite",
  "Fishing_Struggling",
  "Fishing_Catch",
  "Lockpicking",
  "Lockpick",
  "Pickaxing",
  "Chopping",
  "Digging",
  "Hammering",
  "Sawing",
  "Melee_1H_Attack_Chop",
  "Melee_2H_Attack_Spin",
  "Melee_Block",
  "Ranged_Bow_Release",
  "Ranged_1H_Shoot",
  "Ranged_Magic_Spellcasting",
];
