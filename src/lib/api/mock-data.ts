import { sanitizeTagSlug } from "@/lib/game-data"
import type {
  AvailabilityPurpose,
  HelperJobLevel,
  HelperSearchResult,
  JobSearchResult,
  TagGroup,
  TagSuggestion,
} from "@/lib/types"

interface MockHelperSeed {
  id: string
  name: string
  server: string
  class: string
  level: number
  xp: number
  price: number
  purposes: AvailabilityPurpose[]
  // Grouped, unlike HelperSearchResult.tags (flat, display-only) — needed
  // here so searchHelpers (mock-api-client.ts) can filter by tag scoped to
  // the requested purpose's group, same as the real backend.
  tagsByGroup: Partial<Record<TagGroup, string[]>>
  jobs: HelperJobLevel[]
}

/**
 * Fictive helpers shown in search results alongside whatever the current
 * session's own characters made available today. Stands in for the rows a
 * real backend would return from `GET /api/helpers`.
 */
const MOCK_HELPERS_SEED: MockHelperSeed[] = [
  {
    id: "h1",
    name: "Sör-Belna",
    server: "Brial",
    class: "Eniripsa",
    level: 187,
    xp: 42,
    price: 0,
    purposes: ["quete", "donjon_equipe"],
    tagsByGroup: { quete: ["Percepteur"], donjon_equipe: ["Kanigrula"] },
    jobs: [{ job: "Alchimiste", level: 92 }],
  },
  {
    id: "h2",
    name: "Kaal-Rutan",
    server: "Dakal",
    class: "Iop",
    level: 145,
    xp: 8,
    price: 3000,
    purposes: ["pl_offre"],
    tagsByGroup: { pl: ["Bouftou Royal"] },
    jobs: [{ job: "Forgeron", level: 60 }],
  },
  {
    id: "h3",
    name: "Mysha-Vent",
    server: "Draconiros",
    class: "Féca",
    level: 200,
    xp: 97,
    price: 0,
    purposes: ["farm", "donjon_equipe"],
    tagsByGroup: { farm: ["Frigost"], donjon_equipe: ["Tous"] },
    jobs: [
      { job: "Bûcheron", level: 100 },
      { job: "Mineur", level: 84 },
    ],
  },
  {
    id: "h4",
    name: "Doran-Feu",
    server: "Brial",
    class: "Cra",
    level: 120,
    xp: 3,
    price: 1500,
    purposes: ["passage_offre"],
    tagsByGroup: { passage: ["Kimbo"] },
    jobs: [],
  },
  {
    id: "h5",
    name: "Lyss-Ombre",
    server: "Hell Mina",
    class: "Sram",
    level: 160,
    xp: 21,
    price: 0,
    purposes: ["quete", "farm"],
    tagsByGroup: { quete: ["Tous"], farm: ["Astrub"] },
    jobs: [{ job: "Mineur", level: 70 }],
  },
  {
    id: "h6",
    name: "Tessa-Lune",
    server: "Imagiro",
    class: "Sadida",
    level: 20,
    xp: 1,
    price: 0,
    purposes: ["pl_recherche"],
    tagsByGroup: { pl: ["Tous"] },
    jobs: [],
  },
  {
    id: "h7",
    name: "Grunlek",
    server: "Dakal",
    class: "Sacrieur",
    level: 210,
    xp: 130,
    price: 0,
    purposes: ["donjon_equipe", "passage_offre"],
    tagsByGroup: {
      donjon_equipe: ["Comte Harebourg"],
      passage: ["Comte Harebourg"],
    },
    jobs: [
      { job: "Forgeron", level: 95 },
      { job: "Bûcheron", level: 45 },
    ],
  },
  {
    id: "h8",
    name: "Ariane-Belle",
    server: "Kourial",
    class: "Eniripsa",
    level: 130,
    xp: 15,
    price: 2000,
    purposes: ["pl_offre", "quete"],
    tagsByGroup: { pl: ["Tofu Royal"], quete: ["Quête de classe"] },
    jobs: [{ job: "Alchimiste", level: 55 }],
  },
  {
    id: "h9",
    name: "Fenrix",
    server: "Draconiros",
    class: "Xélor",
    level: 175,
    xp: 54,
    price: 0,
    purposes: ["farm"],
    tagsByGroup: { farm: ["Tous"] },
    jobs: [],
  },
  {
    id: "h10",
    name: "Coralie-Vive",
    server: "Hell Mina",
    class: "Cra",
    level: 155,
    xp: 12,
    price: 1000,
    purposes: ["passage_offre", "pl_offre"],
    tagsByGroup: { passage: ["Tous"], pl: ["Bouftou Royal"] },
    jobs: [{ job: "Mineur", level: 65 }],
  },
]

export const MOCK_HELPERS_POOL: HelperSearchResult[] = MOCK_HELPERS_SEED.map(
  (helper) => ({
    id: helper.id,
    // Fictive account id, distinct from the character id above — these
    // pool entries have no backing row in the mock DB's `users`, so
    // getUserProfile() 404s on them (see mock-api-client.ts), same as a
    // real backend would for a made-up id.
    userId: `mock-${helper.id}`,
    name: helper.name,
    server: helper.server,
    class: helper.class,
    level: helper.level,
    xp: helper.xp,
    price: helper.price,
    purposes: helper.purposes,
    tags: Object.values(helper.tagsByGroup).flat(),
    jobs: helper.jobs,
  })
)

// Keyed by helper id — the group-scoped shape searchHelpers' tag filter
// needs (see MockHelperSeed.tagsByGroup above), not exposed on
// HelperSearchResult itself.
export const MOCK_HELPER_TAGS_BY_GROUP: Record<
  string,
  Partial<Record<TagGroup, string[]>>
> = Object.fromEntries(MOCK_HELPERS_SEED.map((h) => [h.id, h.tagsByGroup]))

// Stands in for the community tag dictionary (GET /api/tags) in mock mode —
// "Tous" pinned first in every group like the real backend's reserved
// system tag, plus whatever the seed helpers above happen to use.
export const MOCK_TAG_DICTIONARY: Record<TagGroup, TagSuggestion[]> = (() => {
  const groups: TagGroup[] = [
    "quete",
    "farm",
    "donjon_equipe",
    "pl",
    "passage",
    "autre",
  ]
  const dictionary = {} as Record<TagGroup, TagSuggestion[]>
  for (const group of groups) {
    const seen = new Set<string>([sanitizeTagSlug("Tous")])
    const labels = [
      "Tous",
      ...MOCK_HELPERS_SEED.flatMap((h) => h.tagsByGroup[group] ?? []),
    ]
    dictionary[group] = labels
      .filter((label) => {
        const slug = sanitizeTagSlug(label)
        if (seen.has(slug) && label !== "Tous") return false
        seen.add(slug)
        return true
      })
      .map((label, index) => ({
        id: `${group}-${index}`,
        label,
        isSystem: label === "Tous",
      }))
  }
  return dictionary
})()

/**
 * Fictive job-for-hire listings shown in the "Métiers" search tab. Stands in
 * for the rows a real backend would return from `GET /api/job-helpers`.
 */
export const MOCK_JOB_HELPERS_POOL: JobSearchResult[] = [
  {
    id: "jh1",
    job: "Alchimiste",
    level: 92,
    xp: 42,
    price: 800,
    server: "Brial",
    characterName: "Sör-Belna",
    characterClass: "Eniripsa",
    characterLevel: 187,
  },
  {
    id: "jh2",
    job: "Forgeron",
    level: 60,
    xp: 8,
    price: 0,
    server: "Dakal",
    characterName: "Kaal-Rutan",
    characterClass: "Iop",
    characterLevel: 145,
  },
  {
    id: "jh3",
    job: "Bûcheron",
    level: 100,
    xp: 97,
    price: 500,
    server: "Draconiros",
    characterName: "Mysha-Vent",
    characterClass: "Féca",
    characterLevel: 200,
  },
  {
    id: "jh4",
    job: "Mineur",
    level: 84,
    xp: 97,
    price: 0,
    server: "Draconiros",
    characterName: "Mysha-Vent",
    characterClass: "Féca",
    characterLevel: 200,
  },
  {
    id: "jh5",
    job: "Mineur",
    level: 70,
    xp: 21,
    price: 1200,
    server: "Hell Mina",
    characterName: "Lyss-Ombre",
    characterClass: "Sram",
    characterLevel: 160,
  },
]
