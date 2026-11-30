import type { AvailabilityPurpose, TagGroup } from "@/lib/types"

export const SERVERS_BY_CATEGORY = {
  Dofus: [
    "Brial",
    "Dakal",
    "Draconiros",
    "Hell Mina",
    "Imagiro",
    "Kourial",
    "Mikhal",
    "Ombre",
    "Orumkam",
    "Rafal",
    "Salar",
    "Tal Kasha",
    "Tylezia",
  ],
  "Dofus Retro": ["Allisteria", "Boune", "Fallanster"],
  "Dofus Touch": ["Blair", "Kelerog", "Talok", "Tiliwan"],
} as const satisfies Record<string, readonly string[]>

export type ServerCategory = keyof typeof SERVERS_BY_CATEGORY

export const SERVERS = [
  ...SERVERS_BY_CATEGORY.Dofus,
  ...SERVERS_BY_CATEGORY["Dofus Retro"],
  ...SERVERS_BY_CATEGORY["Dofus Touch"],
] as const

export type Server = (typeof SERVERS)[number]

function categoryOf<C extends string>(
  byCategory: Record<C, readonly string[]>,
  item: string
): C {
  const entry = (Object.entries(byCategory) as [C, readonly string[]][]).find(
    ([, items]) => items.includes(item)
  )
  return entry?.[0] ?? (Object.keys(byCategory)[0] as C)
}

export function serverCategory(server: string): ServerCategory {
  return categoryOf(SERVERS_BY_CATEGORY, server)
}

// A "game" is just a server category (Dofus/Dofus Retro/Dofus Touch) — same
// values, reused as-is for the "which games do you play" picker (onboarding
// + Paramètres, see selected-games-store.ts) rather than introducing a
// separate parallel type.
export const GAME_OPTIONS: { value: ServerCategory; label: string }[] = (
  Object.keys(SERVERS_BY_CATEGORY) as ServerCategory[]
).map((game) => ({ value: game, label: game }))

export const CLASSES = [
  "Cra",
  "Ecaflip",
  "Eliotrope",
  "Eniripsa",
  "Enutrof",
  "Féca",
  "Forgelance",
  "Huppermage",
  "Iop",
  "Osamodas",
  "Ouginak",
  "Pandawa",
  "Roublard",
  "Sacrieur",
  "Sadida",
  "Sram",
  "Steamer",
  "Xélor",
  "Zobal",
] as const

export type CharacterClass = (typeof CLASSES)[number]

export const JOBS_BY_CATEGORY = {
  Craft: [
    "Bijoutier",
    "Bricoleur",
    "Cordonnier",
    "Eleveur",
    "Façonneur",
    "Forgeron",
    "Sculpteur",
    "Tailleur",
  ],
  Forgemagie: [
    "Cordomage",
    "Costumage",
    "Façomage",
    "Forgemage",
    "Joaillomage",
    "Sculptemage",
  ],
  Récolte: [
    "Alchimiste",
    "Bûcheron",
    "Chasseur",
    "Mineur",
    "Paysan",
    "Pêcheur",
  ],
} as const satisfies Record<string, readonly string[]>

export type JobCategory = keyof typeof JOBS_BY_CATEGORY

export const JOBS = [
  ...JOBS_BY_CATEGORY.Craft,
  ...JOBS_BY_CATEGORY.Forgemagie,
  ...JOBS_BY_CATEGORY.Récolte,
] as const

export type JobName = (typeof JOBS)[number]

export function jobCategory(job: string): JobCategory {
  return categoryOf(JOBS_BY_CATEGORY, job)
}

export const JOB_COLORS: Record<JobName, string> = {
  // Forgemagie
  Cordomage: "#7C5CD9",
  Costumage: "#A66BC9",
  Façomage: "#B07CC6",
  Forgemage: "#8E5FBF",
  Joaillomage: "#9B59B6",
  Sculptemage: "#6B4FA0",
  // Récolte
  Alchimiste: "#5FA3A3",
  Bûcheron: "#6B8E4E",
  Chasseur: "#4E8B6B",
  Mineur: "#7A7A7A",
  Paysan: "#8AA84E",
  Pêcheur: "#4A90A4",
  // Craft
  Bijoutier: "#D9A227",
  Bricoleur: "#D97706",
  Cordonnier: "#A0522D",
  Eleveur: "#8A6D3B",
  Façonneur: "#C97B3D",
  Forgeron: "#B5651D",
  Sculpteur: "#B3563F",
  Tailleur: "#C0533B",
}

export function jobColor(job: string): string {
  return JOB_COLORS[job as JobName] ?? "#8A8271"
}

export const CLASS_COLORS: Record<CharacterClass, string> = {
  Cra: "#4E9A5D",
  Ecaflip: "#E0A63A",
  Eliotrope: "#7C5CD9",
  Eniripsa: "#5FA3A3",
  Enutrof: "#8A6D3B",
  Féca: "#5A7FE0",
  Forgelance: "#708090",
  Huppermage: "#9B59B6",
  Iop: "#C0533B",
  Osamodas: "#4E8B6B",
  Ouginak: "#A0522D",
  Pandawa: "#D97706",
  Roublard: "#6B5B95",
  Sacrieur: "#B3563F",
  Sadida: "#6FA85A",
  Sram: "#52525B",
  Steamer: "#C97B3D",
  Xélor: "#C9A227",
  Zobal: "#D9738E",
}

export function classColor(cls: string): string {
  return CLASS_COLORS[cls as CharacterClass] ?? "#8A8271"
}

const COMBINING_DIACRITICS_PATTERN = new RegExp("[\\u0300-\\u036f]", "g")

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_DIACRITICS_PATTERN, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
}

// Mirrors dofusin-api's SYSTEM_TAG_SLUG in lib/text.ts — the reserved tag
// meaning "any tag in this group".
export const SYSTEM_TAG_SLUG = "tous"

// Comparison key for tag dedup — mirrors dofusin-api's sanitizeTagSlug in
// lib/text.ts exactly (keeps spaces, unlike slugify() above which is a URL
// slug). Used for local dedup/preview only; the server is the source of
// truth for what actually gets stored.
export function sanitizeTagSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(COMBINING_DIACRITICS_PATTERN, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s]/g, "")
    .replace(/\s+/g, " ")
}

// Icons live in `public/classes/<slug>.png` (see public/classes/README.md)
// so they can be dropped in without any code change.
export function classIcon(cls: string): string {
  return `/classes/${slugify(cls)}.png`
}

export function characterInitial(name: string): string {
  return (name || "?").charAt(0).toUpperCase()
}

// What a character is available FOR (Disponibilité screen, multi-select) —
// value matches AvailabilityPurpose in lib/types.ts. Also reused as-is for
// a HelpRequest's own single "motif de la demande" (HelpRequestMotifCategory
// is an alias of AvailabilityPurpose — deliberately the same list, see that
// type's comment): the requester's one recruiting reason doubles as the
// purpose filter for who gets notified, no separate picker for each.
//
// Labels are written to make sense in BOTH contexts unambiguously ("Propose
// du PL" reads fine whether it's your own dispo or your request's motif) —
// that's exactly why PL/passage are split into offre/recherche pairs instead
// of one ambiguous "PL" value, see AvailabilityPurpose.
export const AVAILABILITY_PURPOSES = [
  { value: "quete", label: "Quête" },
  { value: "farm", label: "Farm" },
  { value: "donjon_equipe", label: "Donjon en équipe" },
  { value: "pl_offre", label: "Propose du PL" },
  { value: "pl_recherche", label: "Cherche du PL" },
  { value: "passage_offre", label: "Fait passer un donjon" },
  { value: "passage_recherche", label: "Cherche un passage" },
  { value: "autre", label: "Autre" },
] as const

// Mirrors dofusin-api's pairedPurpose() in schemas/availability.ts — used
// by the mock API client (createHelpRequest has no real server to resolve
// this server-side) so mock-mode HelpRequest matching behaves the same as
// the real backend: a request motivated by "pl_offre" notifies dispos
// declaring "pl_recherche", not other "pl_offre" ones.
const PAIRED_PURPOSE: Record<AvailabilityPurpose, AvailabilityPurpose> = {
  quete: "quete",
  farm: "farm",
  donjon_equipe: "donjon_equipe",
  pl_offre: "pl_recherche",
  pl_recherche: "pl_offre",
  passage_offre: "passage_recherche",
  passage_recherche: "passage_offre",
  autre: "autre",
}

export function pairedPurpose(
  purpose: AvailabilityPurpose
): AvailabilityPurpose {
  return PAIRED_PURPOSE[purpose]
}

// A dispo is either the strong or the weak side of PL / passage, never
// both — mirrors dofusin-api's availabilityInputSchema refine. The
// asymmetric purposes are exactly those whose pair isn't themselves.
export function hasConflictingPurposes(
  purposes: AvailabilityPurpose[]
): boolean {
  return purposes.some(
    (purpose) =>
      pairedPurpose(purpose) !== purpose &&
      purposes.includes(pairedPurpose(purpose))
  )
}

// For a chip row's onValueChange: a newly checked purpose unchecks its
// opposite side ("Propose du PL" replaces "Cherche du PL"), so the user
// never hits the server-side rejection above.
export function withoutConflictingPurposes(
  previous: AvailabilityPurpose[],
  next: AvailabilityPurpose[]
): AvailabilityPurpose[] {
  const added = next.filter((purpose) => !previous.includes(purpose))
  return next.filter(
    (purpose) =>
      !added.some(
        (addedPurpose) =>
          addedPurpose !== purpose && pairedPurpose(addedPurpose) === purpose
      )
  )
}

// On-screen wording for a purpose's tag picker — "tag" is never shown to
// users. Per purpose, not per TagGroup: "propose"/"cherche" read
// differently even though they share one dictionary. `self` is the
// player's own voice (their dispo, or the motif of their help request);
// `search` is someone browsing helpers who declared that purpose.
// `allLabel` replaces the reserved "Tous" tag's label on display only.
export const PURPOSE_COPY: Record<
  AvailabilityPurpose,
  { self: string; search: string; allLabel: string; placeholder: string }
> = {
  quete: {
    self: "Quelles quêtes ?",
    search: "Pour quelle quête ?",
    allLabel: "Toutes les quêtes",
    placeholder: "Rechercher une quête…",
  },
  farm: {
    self: "Que farmes-tu ?",
    search: "Pour quel farm ?",
    allLabel: "N'importe quoi",
    placeholder: "Rechercher un farm…",
  },
  donjon_equipe: {
    self: "Quels donjons ?",
    search: "Pour quel donjon ?",
    allLabel: "Tous les donjons",
    placeholder: "Rechercher un donjon…",
  },
  pl_offre: {
    self: "Où proposes-tu du PL ?",
    search: "Quel PL cherches-tu ?",
    allLabel: "Partout",
    placeholder: "Rechercher une zone ou un donjon…",
  },
  pl_recherche: {
    self: "Où cherches-tu du PL ?",
    search: "Pour quel PL ?",
    allLabel: "Peu importe",
    placeholder: "Rechercher une zone ou un donjon…",
  },
  passage_offre: {
    self: "Quels donjons fais-tu passer ?",
    search: "Quel donjon veux-tu passer ?",
    allLabel: "Tous les donjons",
    placeholder: "Rechercher un donjon…",
  },
  passage_recherche: {
    self: "Quel donjon veux-tu passer ?",
    search: "Pour quel donjon ?",
    allLabel: "Peu importe",
    placeholder: "Rechercher un donjon…",
  },
  autre: {
    self: "Précise",
    search: "Préciser",
    allLabel: "Tout",
    placeholder: "Rechercher…",
  },
}

export function purposeLabel(purpose: string): string {
  return (
    AVAILABILITY_PURPOSES.find((p) => p.value === purpose)?.label ?? purpose
  )
}

// Tags (community dictionary, see TagSuggestion in lib/types.ts) are scoped
// to a group rather than the raw purpose above — mirrors tagGroup() in
// dofusin-api's schemas/availability.ts exactly. pl_offre/pl_recherche (and
// passage_offre/passage_recherche) share one dictionary since a tag like
// "Bouftou Royal" means the same thing on either side of that pairing —
// lets the UI show a single "Tags PL" button when either purpose is
// checked, instead of two redundant ones.
export const TAG_GROUPS: readonly TagGroup[] = [
  "quete",
  "farm",
  "donjon_equipe",
  "pl",
  "passage",
  "autre",
]

const TAG_GROUP_BY_PURPOSE: Record<AvailabilityPurpose, TagGroup> = {
  quete: "quete",
  farm: "farm",
  donjon_equipe: "donjon_equipe",
  pl_offre: "pl",
  pl_recherche: "pl",
  passage_offre: "passage",
  passage_recherche: "passage",
  autre: "autre",
}

export function tagGroup(purpose: AvailabilityPurpose): TagGroup {
  return TAG_GROUP_BY_PURPOSE[purpose]
}
