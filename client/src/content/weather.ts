/** Background sky / fog themes + placeable weather zones. */
export type WeatherId =
  | "day"
  | "snow_day"
  | "night"
  | "spooky"
  | "gloomy"
  | "cold"
  | "purple_spooky"
  | "thunder";

/** Map-editor weather spheres (local FX while the player stands inside). */
export type WeatherZoneId = "day" | "rain" | "snow" | "storm" | "fog" | "wind" | "night";

export type WeatherTheme = {
  id: WeatherId;
  label: string;
  /** Scene clear color / fog color. */
  sky: number;
  fogNear: number;
  fogFar: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  sunColor: number;
  sunIntensity: number;
  /** Occasional lightning flashes (thunder only). */
  lightning?: boolean;
};

export type WeatherSkyMode = "day" | "dark";

export type WeatherZoneDef = {
  id: WeatherZoneId;
  label: string;
  blurb: string;
  /** Default place radius. */
  radius: number;
  /** Tint sky/fog toward this while inside (dark / default). */
  theme: WeatherId;
  /** Brighter sky option (daylight snow, bright rain, etc.). */
  dayTheme?: WeatherId;
  /** Particle kind. `streak` = horizontal wind wisps (readable over fog mist). */
  particles: "rain" | "snow" | "mist" | "streak" | "none";
  /** Low white floor mist in the snow zone (no ground carpet). */
  snowGround?: boolean;
  /** Ambient loop key for sfx. */
  ambience: "rain" | "wind" | "storm" | "snow" | "fog" | "night" | null;
  gizmoColor: number;
  /** Offer Daylight / Dark when placing. */
  skyChoice?: boolean;
};

/**
 * Open-world fog — kept light so zoomed-out views stay readable (not a fog wall).
 */
export const WEATHER_THEMES: Record<WeatherId, WeatherTheme> = {
  day: {
    id: "day",
    label: "Day",
    sky: 0x87a8c4,
    fogNear: 28,
    fogFar: 72,
    hemiSky: 0xfff0d8,
    hemiGround: 0x4a5a48,
    hemiIntensity: 1.15,
    sunColor: 0xffe2a8,
    sunIntensity: 0.95,
  },
  /** Bright overcast winter day — snow without night gloom. */
  snow_day: {
    id: "snow_day",
    label: "Snow Day",
    sky: 0xc8d8e8,
    fogNear: 30,
    fogFar: 78,
    hemiSky: 0xf0f6fc,
    hemiGround: 0xd8e4ee,
    hemiIntensity: 1.25,
    sunColor: 0xeef4fa,
    sunIntensity: 0.72,
  },
  night: {
    id: "night",
    label: "Night",
    sky: 0x0b1020,
    fogNear: 22,
    fogFar: 70,
    hemiSky: 0x6a7aaa,
    hemiGround: 0x1a2030,
    hemiIntensity: 0.45,
    sunColor: 0xa0b0d0,
    sunIntensity: 0.18,
  },
  spooky: {
    id: "spooky",
    label: "Spooky",
    sky: 0x1a1220,
    fogNear: 18,
    fogFar: 64,
    hemiSky: 0xc8a070,
    hemiGround: 0x2a1a28,
    hemiIntensity: 0.55,
    sunColor: 0xffaa66,
    sunIntensity: 0.28,
  },
  gloomy: {
    id: "gloomy",
    label: "Gloomy",
    sky: 0x3a4450,
    fogNear: 22,
    fogFar: 68,
    hemiSky: 0x9aa8b4,
    hemiGround: 0x2a3038,
    hemiIntensity: 0.6,
    sunColor: 0xb0b8c0,
    sunIntensity: 0.32,
  },
  /** Cold dusk — distinct from rainy gloomy so rain+snow sky blend is readable. */
  cold: {
    id: "cold",
    label: "Cold",
    sky: 0x2a3a52,
    fogNear: 24,
    fogFar: 80,
    hemiSky: 0xb0c4d8,
    hemiGround: 0x3a4858,
    hemiIntensity: 0.58,
    sunColor: 0xc8d8e8,
    sunIntensity: 0.28,
  },
  purple_spooky: {
    id: "purple_spooky",
    label: "Purple Spooky",
    sky: 0x1a0a28,
    fogNear: 20,
    fogFar: 72,
    hemiSky: 0xb48cff,
    hemiGround: 0x201028,
    hemiIntensity: 0.65,
    sunColor: 0xd4a0ff,
    sunIntensity: 0.35,
  },
  thunder: {
    id: "thunder",
    label: "Thunder",
    sky: 0x1c2430,
    fogNear: 20,
    fogFar: 74,
    hemiSky: 0x8898aa,
    hemiGround: 0x182028,
    hemiIntensity: 0.5,
    sunColor: 0xc0d0e0,
    sunIntensity: 0.22,
    lightning: true,
  },
};

/** Soft floor / ceiling for editor weather spheres (map is ~340×360). */
export const WEATHER_RADIUS_MIN = 2;
/** High enough to cover the whole start map (or larger). */
export const WEATHER_RADIUS_MAX = 20000;

export const WEATHER_ZONES: Record<WeatherZoneId, WeatherZoneDef> = {
  day: {
    id: "day",
    label: "Day",
    blurb: "Local daylight · clear sky inside the sphere",
    radius: 16,
    theme: "day",
    particles: "none",
    ambience: null,
    gizmoColor: 0xffe066,
  },
  rain: {
    id: "rain",
    label: "Rain",
    blurb: "Steady rain — pick daylight or dark",
    radius: 12,
    theme: "gloomy",
    dayTheme: "day",
    particles: "rain",
    ambience: "rain",
    gizmoColor: 0x4a8ab0,
    skyChoice: true,
  },
  snow: {
    id: "snow",
    label: "Snow",
    blurb: "Snowfall + low white floor mist",
    radius: 14,
    // Dark = real night sky (was "cold" dusk, which washed out Nightfall overlaps)
    theme: "night",
    dayTheme: "snow_day",
    particles: "snow",
    snowGround: true,
    ambience: "snow",
    gizmoColor: 0xd8e8f4,
    skyChoice: true,
  },
  storm: {
    id: "storm",
    label: "Storm",
    blurb: "Heavy rain · thunder",
    radius: 16,
    theme: "thunder",
    particles: "rain",
    ambience: "storm",
    gizmoColor: 0x3a5068,
  },
  fog: {
    id: "fog",
    label: "Fog",
    blurb: "Thick mist · close fog",
    radius: 13,
    theme: "spooky",
    dayTheme: "gloomy",
    particles: "mist",
    ambience: "fog",
    gizmoColor: 0x9aa8b0,
    skyChoice: true,
  },
  wind: {
    id: "wind",
    label: "Wind",
    blurb: "Howling wind — daylight or dark",
    radius: 15,
    theme: "gloomy",
    dayTheme: "day",
    // Horizontal streaks — stays readable when overlapping fog mist
    particles: "streak",
    ambience: "wind",
    gizmoColor: 0xa8c4a0,
    skyChoice: true,
  },
  night: {
    id: "night",
    label: "Nightfall",
    blurb: "Local night · soft crickets",
    radius: 18,
    theme: "night",
    particles: "mist",
    ambience: "night",
    gizmoColor: 0x3a4060,
  },
};

/** Clamp a weather-zone radius for editor / runtime. */
export function clampWeatherRadius(r: number): number {
  if (!Number.isFinite(r)) return WEATHER_ZONES.rain.radius;
  return Math.min(WEATHER_RADIUS_MAX, Math.max(WEATHER_RADIUS_MIN, r));
}

/** Resolve which sky theme a zone uses given day/dark meta. */
export function weatherZoneThemeId(
  kind: WeatherZoneId,
  skyMode: string | undefined | null
): WeatherId {
  const def = WEATHER_ZONES[kind];
  if (skyMode === "day" && def.dayTheme) return def.dayTheme;
  return def.theme;
}

export const WEATHER_ZONE_ORDER: WeatherZoneId[] = [
  "day",
  "rain",
  "snow",
  "storm",
  "fog",
  "wind",
  "night",
];

/** Cycle leans daylight-heavy so nights feel shorter. */
export const WEATHER_ORDER: WeatherId[] = [
  "day",
  "day",
  "gloomy",
  "day",
  "night",
  "day",
  "day",
  "spooky",
  "thunder",
  "day",
];

/** Fallback period when a theme has no explicit duration. */
export const WEATHER_PERIOD_S = 180;

/** Day stays up much longer than dark themes. */
export const WEATHER_DURATION_S: Record<WeatherId, number> = {
  day: 480,
  snow_day: 400,
  gloomy: 160,
  cold: 150,
  night: 140,
  spooky: 120,
  purple_spooky: 110,
  thunder: 130,
};

export function isWeatherZoneId(raw: string): raw is WeatherZoneId {
  return raw in WEATHER_ZONES;
}
