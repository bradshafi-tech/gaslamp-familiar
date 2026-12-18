/**
 * Unlockable soundtracks — rock/cave teleports grant a track on first visit.
 * Homes never unlock or switch music.
 */
import type { AreaTemplateId } from "./world";

export type MusicTrackId =
  | "main"
  | "off_to_mining"
  | "gooblob_depths"
  | "shade_whisper"
  | "arcane_hollow"
  | "amethyst_lair"
  | "obsidian_deep"
  | "crypt_echo"
  | "twisted_maze"
  | "ember_sphere"
  | "cinder_den"
  | "hideout_fog"
  | "timber_trail"
  | "castle_mist"
  | "orb_courtyard"
  | "starter_path"
  | "bat_haunting";

export type MusicTrackDef = {
  id: MusicTrackId;
  label: string;
  blurb: string;
};

export const MUSIC_TRACKS: MusicTrackDef[] = [
  { id: "main", label: "Main Adventure", blurb: "Default town & travel theme." },
  { id: "off_to_mining", label: "Off to Mining We Go!", blurb: "Mining Pit theme." },
  { id: "gooblob_depths", label: "Gooblob Depths", blurb: "Gooblob Cave." },
  { id: "hideout_fog", label: "Hideout Fog", blurb: "Gooblobs Hideout." },
  { id: "ember_sphere", label: "Ember Sphere", blurb: "Emberwing arena." },
  { id: "cinder_den", label: "Cinder Den", blurb: "Cinder Dragon den." },
  { id: "shade_whisper", label: "Shade Whisper", blurb: "Shade Cave." },
  { id: "arcane_hollow", label: "Arcane Hollow", blurb: "Mage Cave." },
  { id: "amethyst_lair", label: "Amethyst Lair", blurb: "Drake Cave." },
  { id: "obsidian_deep", label: "Obsidian Deep", blurb: "Obsidian Lair." },
  { id: "crypt_echo", label: "Crypt Echo", blurb: "Dungeon Crypt." },
  { id: "twisted_maze", label: "Twisted Maze", blurb: "Maze Cave." },
  { id: "timber_trail", label: "Timber Trail", blurb: "Forest." },
  { id: "castle_mist", label: "Castle Mist", blurb: "Castle." },
  { id: "orb_courtyard", label: "Orb Courtyard", blurb: "PVP courtyard." },
  { id: "starter_path", label: "Path of First Light", blurb: "Starter path adventure theme." },
  { id: "bat_haunting", label: "Bat Haunting", blurb: "Haunted Bat Cave." },
];

export const MUSIC_TRACK_BY_ID: Record<string, MusicTrackDef> = Object.fromEntries(
  MUSIC_TRACKS.map((t) => [t.id, t])
);

/** Area template → unlockable track (homes omitted). */
export const AREA_MUSIC_TRACK: Partial<Record<AreaTemplateId, MusicTrackId>> = {
  mining_pit: "off_to_mining",
  gooblob_cave: "gooblob_depths",
  gooblob_hideout: "hideout_fog",
  ember_sphere: "ember_sphere",
  cinder_den: "cinder_den",
  shade_cave: "shade_whisper",
  mage_cave: "arcane_hollow",
  drake_cave: "amethyst_lair",
  obsidian_lair: "obsidian_deep",
  dungeon_crypt: "crypt_echo",
  maze_cave: "twisted_maze",
  forest: "timber_trail",
  castle: "castle_mist",
  pvp: "orb_courtyard",
  starter_path: "starter_path",
  bat_cave: "bat_haunting",
};

export function trackForArea(template: string): MusicTrackId | null {
  return AREA_MUSIC_TRACK[template as AreaTemplateId] ?? null;
}

export function isMusicTrackId(id: string): id is MusicTrackId {
  return id in MUSIC_TRACK_BY_ID;
}
