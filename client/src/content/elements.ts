export type ElementId = "fire" | "water" | "earth" | "electric" | "ghost" | "rock";

export const ELEMENT_LABEL: Record<ElementId, string> = {
  fire: "Fire",
  water: "Water",
  earth: "Earth",
  electric: "Electric",
  ghost: "Ghost",
  rock: "Rock",
};

/**
 * Element meta (attacker → defender they beat):
 *   Fire  > Water  > Rock/Earth  > Electric  > Fire
 * Ghost sits outside the wheel (slight universal resist as defender).
 * Same type = even (1.0). Some cross-pairs stay even when neither beats the other.
 *
 * Note: Fire beats Water (steam / boil) so water vs fire is weaker for water.
 */
export const STRONG_AGAINST: Partial<Record<ElementId, ElementId>> = {
  fire: "water",
  water: "rock",
  earth: "electric",
  electric: "fire",
  rock: "electric",
};

/** Extra edges that aren't on the main wheel (kept even or mild). */
const MILD_STRONG: Partial<Record<ElementId, ElementId>> = {
  water: "earth", // flood softens earth a little
  rock: "fire", // rock smothers flame a little
};

function family(el: ElementId): ElementId {
  return el === "rock" ? "earth" : el;
}

export function typeMultiplier(attacker: ElementId | null, defender: ElementId | null): { mult: number; note: string } {
  if (!attacker || !defender) return { mult: 1, note: "" };

  // Same type — even match (no resist tax)
  if (attacker === defender) {
    return { mult: 1, note: "" };
  }

  // Ghost defender: slight resist unless attacker is also ghost (handled above)
  if (defender === "ghost" && attacker !== "ghost") {
    return { mult: 0.85, note: "ghost resists 15%" };
  }
  // Ghost attacker vs non-ghost: mild edge
  if (attacker === "ghost" && defender !== "ghost") {
    return { mult: 1.1, note: "Ghost vs mortal +10%" };
  }

  // Direct wheel win
  if (STRONG_AGAINST[attacker] === defender) {
    return { mult: 1.3, note: `${ELEMENT_LABEL[attacker]} vs ${ELEMENT_LABEL[defender]} +30%` };
  }
  // Direct wheel loss (defender beats attacker)
  if (STRONG_AGAINST[defender] === attacker) {
    return { mult: 0.7, note: `${ELEMENT_LABEL[attacker]} vs ${ELEMENT_LABEL[defender]} -30%` };
  }

  // Rock/earth family aliases for the wheel
  const atk = family(attacker);
  const def = family(defender);
  if (atk !== attacker || def !== defender) {
    if (STRONG_AGAINST[atk] === def || STRONG_AGAINST[attacker] === def) {
      return { mult: 1.25, note: `${ELEMENT_LABEL[attacker]} vs ${ELEMENT_LABEL[defender]} +25%` };
    }
    if (STRONG_AGAINST[def] === atk || STRONG_AGAINST[defender] === atk) {
      return { mult: 0.75, note: `${ELEMENT_LABEL[attacker]} vs ${ELEMENT_LABEL[defender]} -25%` };
    }
  }

  // Mild edges
  if (MILD_STRONG[attacker] === defender) {
    return { mult: 1.15, note: `${ELEMENT_LABEL[attacker]} vs ${ELEMENT_LABEL[defender]} +15%` };
  }
  if (MILD_STRONG[defender] === attacker) {
    return { mult: 0.85, note: `${ELEMENT_LABEL[attacker]} vs ${ELEMENT_LABEL[defender]} -15%` };
  }

  // Cross-pairs with no edge stay even (e.g. fire vs ghost handled above; fire vs rock via mild)
  return { mult: 1, note: "" };
}

export function scaleTypedHit(damage: number, attacker: ElementId | null, defender: ElementId | null): { damage: number; note: string } {
  const { mult, note } = typeMultiplier(attacker, defender);
  if (mult === 1 && !note) return { damage, note: "" };
  return { damage: Math.max(1, Math.round(damage * mult)), note };
}

/** Combat style triangle: same style resists; attacking a foe's weakness hits harder. */
export type CombatStyleId = "melee" | "ranged" | "magic";

/**
 * Style matchups (independent of element colours):
 * - same style → ~0.75 (magic vs magic, melee vs melee, …)
 * - attack style matches foe weakTo → ~1.3
 * - magic vs melee / melee vs magic / range vs magic etc. → slight edge when not same
 * Familiar stays neutral (1.0).
 */
export function styleMultiplier(
  attackStyle: CombatStyleId | "familiar" | null | undefined,
  defendStyle: CombatStyleId | null | undefined,
  weakTo: CombatStyleId | null | undefined
): { mult: number; note: string } {
  if (!attackStyle || attackStyle === "familiar" || !defendStyle) return { mult: 1, note: "" };
  const notes: string[] = [];
  let mult = 1;
  if (weakTo && attackStyle === weakTo) {
    mult *= 1.3;
    notes.push(`${attackStyle} weakness +30%`);
  } else if (attackStyle === defendStyle) {
    mult *= 0.75;
    notes.push(`same style resists 25%`);
  } else {
    // Opposite styles trade blows — slight advantage either way (not same, not weakness)
    mult *= 1.15;
    notes.push(`${attackStyle} vs ${defendStyle} +15%`);
  }
  return { mult, note: notes.join(", ") };
}

export function scaleStyleHit(
  damage: number,
  attackStyle: CombatStyleId | "familiar" | null | undefined,
  defendStyle: CombatStyleId | null | undefined,
  weakTo: CombatStyleId | null | undefined
): { damage: number; note: string } {
  const { mult, note } = styleMultiplier(attackStyle, defendStyle, weakTo);
  if (!note) return { damage, note: "" };
  return { damage: Math.max(1, Math.round(damage * mult)), note };
}
