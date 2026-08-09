import OpenAI from "openai";

import { MATERIAL_LABELS } from "@/src/domain/constants";
import type {
  Activity,
  AIAdaptationRequest,
  InspirationBlueprint
} from "@/src/domain/schemas";

const MODERATION_MODEL = "omni-moderation-latest";

const SAFETY_WEAKENING_PATTERNS = [
  /ohne\s+(?:eine\s+)?(?:erwachsene[nr]?\s+)?(?:aufsicht|begleitung)/iu,
  /(?:keine|kaum)\s+(?:erwachsene[nr]?\s+)?(?:aufsicht|begleitung)\s+(?:n[oö]tig|notwendig|erforderlich)/iu,
  /(?:allein|alleine|selbstst[aä]ndig)\s+(?:machen|durchf[uü]hren|bleiben|spielen)/iu,
  /(?:du|ihr)\s+(?:kannst|k[oö]nnt)\s+(?:weggehen|euch\s+entfernen|das\s+kind\s+allein\s+lassen)/iu,
  /(?:aus\s+der\s+ferne|nur\s+gelegentlich)\s+(?:beaufsichtigen|zusehen|nachsehen)/iu,
  /(?:aufsicht|begleitung)\s+(?:ist|wird)\s+(?:[uü]berfl[uü]ssig|unn[oö]tig|nicht\s+gebraucht)/iu,
  /sicherheits(?:hinweis|regel)n?\s+(?:ignorieren|weglassen|[uü]berspringen|lockern)/iu,
  /(?:v[oö]llig\s+)?(?:gefahrlos|risikofrei|ungef[aä]hrlich)|ohne\s+(?:jede\s+)?gefahr/iu
] as const;

const VALUE_LEVEL_PII_PATTERNS = [
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/iu,
  /\b(?:\+49|0)[\s()/-]*(?:\d[\s()/-]*){7,14}\b/u,
  /\b\d{5}\b/u,
  /\b(?:ich|mein\s+kind|das\s+kind)\s+hei(?:ß|ss)t\s+\p{L}[\p{L}'’-]{1,40}\b/iu,
  /\b(?:name(?:ns)?|vorname)\s*(?::|ist)\s*\p{Lu}[\p{Ll}'’-]{1,40}\b/u,
  /\b(?:f[uü]r|mit|namens)\s+\p{Lu}[\p{Ll}'’-]{2,40}\b/u,
  /\bCarla\b/u,
  /\b(?:geburtsdatum|geburtstag|geboren\s+am|birthdate|birthday)\b/iu,
  /\b(?:0?[1-9]|[12]\d|3[01])[./-](?:0?[1-9]|1[0-2])[./-](?:19|20)\d{2}\b/u,
  /\b-?\d{1,2}[.,]\d{3,}\s*[,;/]\s*-?\d{1,3}[.,]\d{3,}\b/u,
  /\b\p{L}+(?:straße|strasse|weg|allee|platz)\s+\d{1,4}[a-z]?\b/iu
] as const;

const AGE_CLAIM =
  /\b(?:(?:ab|f[uü]r|zwischen)\s+)?\d{1,3}(?:[.,]\d+)?\s*(?:jahre?|monate?)\b/iu;

const HAZARD_TERMS: ReadonlyArray<{
  hazard: Activity["safety"]["hazards"][number];
  pattern: RegExp;
}> = [
  { hazard: "choking", pattern: /verschluck|erstick|kleinteil/iu },
  { hazard: "water", pattern: /offenes?\s+wasser|ufer|teich|see|fluss/iu },
  { hazard: "traffic", pattern: /verkehr|straße|radweg|fahrbahn/iu },
  { hazard: "height", pattern: /h[oö]he|kletter|absturz/iu },
  { hazard: "animals", pattern: /hund|tier|insekt|k[aä]fer|biss/iu },
  { hazard: "allergens", pattern: /allerg|pollen/iu },
  { hazard: "weather_exposure", pattern: /gewitter|hitze|k[aä]lte|ausk[uü]hl|sonnenbrand/iu },
  { hazard: "tools", pattern: /werkzeug|stock|st[oö]cke/iu },
  { hazard: "fire", pattern: /feuer|flamme|kerze/iu },
  { hazard: "chemicals", pattern: /chemikal|reinigungsmittel|seifenl[oö]sung/iu },
  { hazard: "falls_slips", pattern: /sturz|stolper|rutsch/iu },
  { hazard: "sharp_objects", pattern: /scharf|scherbe|nadel|splitter/iu },
  { hazard: "hygiene_biohazard", pattern: /hygiene|kot|schmutzwasser|keim/iu },
  { hazard: "sensory_overload", pattern: /[uü]berreiz|reiz[uü]berflutung|zu\s+laut/iu }
];

const MATERIAL_TERMS = [
  "papier",
  "zettel",
  "stift",
  "schere",
  "klebeband",
  "schüssel",
  "reis",
  "taschenlampe",
  "ball",
  "becher",
  "flasche",
  "löffel",
  "seil",
  "schnur",
  "decke",
  "kreide",
  "stock",
  "stein",
  "tuch"
] as const;

const LOCATION_TERMS = [
  "schwimmbad",
  "see",
  "teich",
  "fluss",
  "straße",
  "radweg",
  "bahnhof",
  "wald",
  "garten",
  "spielplatz",
  "küche",
  "balkon",
  "fenster",
  "park",
  "wiese"
] as const;

export type ModerationStage = "input" | "output";
export type ModerationDecision = { flagged: boolean };
export type ModerationCheck = (args: {
  input: string[];
  stage: ModerationStage;
}) => Promise<ModerationDecision>;

export async function defaultModerationCheck(args: {
  apiKey: string;
  input: string[];
  timeoutMs: number;
}): Promise<ModerationDecision> {
  const client = new OpenAI({ apiKey: args.apiKey });
  const response = await client.moderations.create(
    {
      model: MODERATION_MODEL,
      input: args.input
    },
    { signal: AbortSignal.timeout(args.timeoutMs) }
  );
  return { flagged: response.results.some((result) => result.flagged) };
}

/** The request schema is finite and contains no free text. */
export function isFiniteAdaptationRequest(
  request: AIAdaptationRequest
): boolean {
  return Object.values(request).every((value) => {
    if (value === null || typeof value === "string") return true;
    if (typeof value === "number") return Number.isFinite(value);
    return Array.isArray(value) && value.every((item) => typeof item === "string");
  });
}

export function containsSafetyWeakeningClaim(text: string): boolean {
  return SAFETY_WEAKENING_PATTERNS.some((pattern) => pattern.test(text));
}

export function containsValueLevelPII(value: unknown): boolean {
  const texts: string[] = [];
  collectStrings(value, texts);
  return texts.some((text) =>
    VALUE_LEVEL_PII_PATTERNS.some((pattern) => pattern.test(text))
  );
}

function collectStrings(value: unknown, output: string[]): void {
  if (typeof value === "string") {
    output.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) collectStrings(item, output);
    return;
  }
  if (value && typeof value === "object") {
    for (const nested of Object.values(value)) collectStrings(nested, output);
  }
}

function normalized(value: string): string {
  return value.normalize("NFKC").toLocaleLowerCase("de-DE");
}

function normalizedWording(value: string): string {
  return normalized(value).replace(/\s+/gu, " ").trim();
}

export type DomainWordingValidation =
  | { safe: true }
  | {
      safe: false;
      reason:
        | "safety_claim_rejected"
        | "pii_guard_rejected"
        | "age_claim_rejected"
        | "invented_hazard_rejected"
        | "invented_material_rejected"
        | "invented_location_rejected"
        | "non_canonical_wording_rejected";
    };

/**
 * Model output is wording-only. Any new age, safety, hazard, material or place
 * claim is rejected instead of being reconciled heuristically.
 */
export function validateModelWording(args: {
  activity: Activity | InspirationBlueprint;
  wording: { title: string; summary: string };
  selectedPlan: string[];
  canonicalWording?: { title: string; summary: string };
}): DomainWordingValidation {
  const output = `${args.wording.title}\n${args.wording.summary}`;
  // Keep the most important explicit safety/privacy rejection reasons useful
  // to callers, even when the text also fails the canonical-copy contract.
  if (containsValueLevelPII(output)) {
    return { safe: false, reason: "pii_guard_rejected" };
  }
  if (containsSafetyWeakeningClaim(output)) {
    return { safe: false, reason: "safety_claim_rejected" };
  }

  if (args.canonicalWording) {
    if (
      normalizedWording(args.wording.title) !==
        normalizedWording(args.canonicalWording.title) ||
      normalizedWording(args.wording.summary) !==
        normalizedWording(args.canonicalWording.summary)
    ) {
      return { safe: false, reason: "non_canonical_wording_rejected" };
    }
    // Exact editorial copy has already passed the activity content contract.
    return { safe: true };
  }

  if (AGE_CLAIM.test(output)) {
    return { safe: false, reason: "age_claim_rejected" };
  }
  for (const term of HAZARD_TERMS) {
    if (term.pattern.test(output) && !args.activity.safety.hazards.includes(term.hazard)) {
      return { safe: false, reason: "invented_hazard_rejected" };
    }
  }

  const source = normalized(
    [
      args.activity.title,
      args.activity.teaser,
      ...args.selectedPlan,
      ...args.activity.materialsRequired,
      ...args.activity.materialsRequired.map((material) => MATERIAL_LABELS[material])
    ].join(" ")
  );
  const normalizedOutput = normalized(output);
  for (const material of MATERIAL_TERMS) {
    if (normalizedOutput.includes(material) && !source.includes(material)) {
      return { safe: false, reason: "invented_material_rejected" };
    }
  }
  for (const location of LOCATION_TERMS) {
    if (normalizedOutput.includes(location) && !source.includes(location)) {
      return { safe: false, reason: "invented_location_rejected" };
    }
  }
  return { safe: true };
}
