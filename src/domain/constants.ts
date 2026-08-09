export const SCHEMA_VERSION = "1.0.0" as const;
export const DEFAULT_LOCALE = "de-DE" as const;
export const DEFAULT_TIME_ZONE = "Europe/Berlin" as const;

export const AGE_BANDS = ["2_3", "4_6"] as const;
export const AVAILABLE_MINUTES = [10, 20, 30, 45, 60, 90] as const;
export const BUDGET_LIMITS_EUR = [0, 5, 15, 250] as const;
export const SETTINGS = ["indoor", "outdoor", "either"] as const;
export const ENERGY_LEVELS = ["low", "medium", "high"] as const;
export const SAFETY_LEVELS = ["low", "medium", "elevated"] as const;
export const SUPERVISION_LEVELS = [
  "within_hearing",
  "within_reach",
  "continuous_active"
] as const;

export const DEVELOPMENT_GOALS = [
  "gross_motor",
  "fine_motor",
  "language",
  "social_emotional",
  "sensory",
  "cognitive"
] as const;

export const THEME_IDS = [
  "nature",
  "movement",
  "creative",
  "learning",
  "mindfulness",
  "social",
  "water",
  "rain",
  "wind",
  "winter",
  "evening",
  "playground"
] as const;

export const MATERIAL_IDS = [
  "paper",
  "pens",
  "tape",
  "scissors",
  "bowls",
  "rice",
  "flashlight"
] as const;

export const WEATHER_FITS = [
  "sunny",
  "cloudy",
  "rainy",
  "windy",
  "cold",
  "hot"
] as const;

/**
 * The final four flags preserve frequent source risks that cannot truthfully be
 * represented by the narrower briefing taxonomy.
 */
export const HAZARD_FLAGS = [
  "choking",
  "water",
  "traffic",
  "height",
  "animals",
  "allergens",
  "weather_exposure",
  "tools",
  "fire",
  "chemicals",
  "falls_slips",
  "sharp_objects",
  "hygiene_biohazard",
  "sensory_overload"
] as const;

export const CONSTRAINT_IDS = [
  "stroller",
  "low_sensory",
  "step_free",
  "no_car",
  "no_materials",
  "low_budget"
] as const;

export const VARIANT_IDS = [
  "quieter",
  "moreActive",
  "indoor",
  "noMaterials"
] as const;

export const EDITORIAL_STATUSES = ["pending", "approved", "rejected"] as const;

export const REASON_CODES = [
  "fits_age",
  "fits_time",
  "fits_setting",
  "matches_child_energy",
  "matches_caregiver_energy",
  "within_budget",
  "supports_theme",
  "supports_development_goal",
  "weather_fit",
  "stroller_friendly",
  "low_sensory",
  "step_free",
  "car_free",
  "no_materials",
  "low_prep",
  "low_risk",
  "not_recent"
] as const;

export const HARD_GATE_CODES = [
  "editorial_not_approved",
  "age_mismatch",
  "duration_exceeds_available",
  "setting_mismatch",
  "missing_available_material",
  "excluded_material",
  "excluded_hazard",
  "accessibility_stroller",
  "accessibility_low_sensory",
  "accessibility_step_free",
  "requires_car",
  "materials_required",
  "budget_exceeds_low_budget",
  "budget_exceeds_max"
] as const;

export const LOW_BUDGET_MAX_EUR = 5;

export const AGE_BAND_MONTHS = {
  "2_3": { min: 24, max: 47 },
  "4_6": { min: 48, max: 72 }
} as const;

export const AGE_BAND_LABELS: Record<(typeof AGE_BANDS)[number], string> = {
  "2_3": "2–3 Jahre",
  "4_6": "4–6 Jahre"
};

export const AVAILABLE_MINUTE_LABELS: Record<
  (typeof AVAILABLE_MINUTES)[number],
  string
> = {
  10: "10 Minuten",
  20: "20 Minuten",
  30: "30 Minuten",
  45: "45 Minuten",
  60: "60 Minuten",
  90: "90 Minuten"
};

export const BUDGET_LIMIT_LABELS: Record<
  (typeof BUDGET_LIMITS_EUR)[number],
  string
> = {
  0: "Kostenlos",
  5: "Bis 5 €",
  15: "Bis 15 €",
  250: "Budget egal"
};

export const SETTING_LABELS: Record<(typeof SETTINGS)[number], string> = {
  indoor: "Drinnen",
  outdoor: "Draußen",
  either: "Egal"
};

export const ENERGY_LABELS: Record<(typeof ENERGY_LEVELS)[number], string> = {
  low: "Ruhig",
  medium: "Ausgeglichen",
  high: "Aktiv"
};

export const SUPERVISION_LABELS: Record<
  (typeof SUPERVISION_LEVELS)[number],
  string
> = {
  within_hearing: "In Hörweite",
  within_reach: "In Griffweite",
  continuous_active: "Durchgehend aktiv beaufsichtigen"
};

export const REASON_CODE_LABELS: Record<(typeof REASON_CODES)[number], string> = {
  fits_age: "Passt zum Altersband",
  fits_time: "Passt in eure Zeit",
  fits_setting: "Passt zum gewünschten Ort",
  matches_child_energy: "Passt zur Energie des Kindes",
  matches_caregiver_energy: "Passt zu deiner Energie",
  within_budget: "Passt zum Budget",
  supports_theme: "Passt zu euren Interessen",
  supports_development_goal: "Unterstützt euer Entwicklungsziel",
  weather_fit: "Passt zum Wetter",
  stroller_friendly: "Mit Kinderwagen möglich",
  low_sensory: "Reizarm planbar",
  step_free: "Stufenfrei planbar",
  car_free: "Ohne Auto möglich",
  no_materials: "Ohne Material",
  low_prep: "Kaum Vorbereitung",
  low_risk: "Niedriges Safety Level",
  not_recent: "Eine neue Idee für euch"
};

export const HAZARD_LABELS: Record<(typeof HAZARD_FLAGS)[number], string> = {
  choking: "Verschlucken",
  water: "Offenes Wasser",
  traffic: "Verkehr",
  height: "Höhe",
  animals: "Tiere",
  allergens: "Allergene",
  weather_exposure: "Wetterbelastung",
  tools: "Werkzeuge oder Stöcke",
  fire: "Feuer",
  chemicals: "Chemische Stoffe",
  falls_slips: "Sturz oder Ausrutschen",
  sharp_objects: "Scharfe Gegenstände",
  hygiene_biohazard: "Hygiene oder biologische Verunreinigung",
  sensory_overload: "Reizüberflutung"
};

export const THEME_LABELS: Record<(typeof THEME_IDS)[number], string> = {
  nature: "Natur",
  movement: "Bewegung",
  creative: "Kreativ",
  learning: "Lernen",
  mindfulness: "Achtsamkeit",
  social: "Miteinander",
  water: "Wasser",
  rain: "Regen",
  wind: "Wind",
  winter: "Winter",
  evening: "Abend",
  playground: "Spielplatz"
};

export const MATERIAL_LABELS: Record<(typeof MATERIAL_IDS)[number], string> = {
  paper: "Papier",
  pens: "Stifte",
  tape: "Klebeband",
  scissors: "Schere",
  bowls: "Schüsseln",
  rice: "Reis",
  flashlight: "Taschenlampe"
};

export const CONSTRAINT_LABELS: Record<(typeof CONSTRAINT_IDS)[number], string> = {
  stroller: "Mit Kinderwagen",
  low_sensory: "Reizarm",
  step_free: "Stufenfrei",
  no_car: "Ohne Auto",
  no_materials: "Ohne Material",
  low_budget: "Kleines Budget"
};
