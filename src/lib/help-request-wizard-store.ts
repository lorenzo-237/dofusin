export interface HelpRequestLastCriteria {
  server: string
  targetClass: string
  targetJob: string
  targetMinLevel: string
}

const KEY_PREFIX = "dofus-dispo:help-request-last-criteria:"

/**
 * Step 1 of the "Rechercher le BG ultime" wizard (server/class/job/minLevel)
 * tends to repeat across requests, unlike the later steps (motif/tag/
 * places/prix/contact) which vary per request — see
 * help-request-wizard-context.tsx. Tracked separately per targetType since
 * Personnage and Métier don't share the same last values. Same
 * read-fresh/no-React-state convention as last-selection-store.ts.
 */
export function getLastCriteria(
  targetType: "character" | "job"
): HelpRequestLastCriteria | null {
  const raw = localStorage.getItem(KEY_PREFIX + targetType)
  if (!raw) return null
  try {
    const parsed: unknown = JSON.parse(raw)
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      "server" in parsed &&
      "targetClass" in parsed &&
      "targetJob" in parsed &&
      "targetMinLevel" in parsed
    ) {
      return parsed as HelpRequestLastCriteria
    }
    return null
  } catch {
    return null
  }
}

export function setLastCriteria(
  targetType: "character" | "job",
  criteria: HelpRequestLastCriteria
): void {
  localStorage.setItem(KEY_PREFIX + targetType, JSON.stringify(criteria))
}
