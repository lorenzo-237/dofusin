import type { ApiClient } from "@/lib/api/api-client"
import { ApiError } from "@/lib/api/api-client"
import {
  MOCK_HELPER_TAGS_BY_GROUP,
  MOCK_HELPERS_POOL,
  MOCK_JOB_HELPERS_POOL,
  MOCK_TAG_DICTIONARY,
} from "@/lib/api/mock-data"
import { todayISODate, yesterdayISODate } from "@/lib/date"
import {
  hasConflictingPurposes,
  pairedPurpose,
  sanitizeTagSlug,
  SYSTEM_TAG_SLUG,
  tagGroup,
} from "@/lib/game-data"
import type {
  Availability,
  AvailabilityInput,
  AuthSession,
  Character,
  CharacterInput,
  HelperSearchResult,
  HelpRequest,
  HelpRequestAcceptance,
  HelpRequestAcceptancePage,
  HelpRequestAcceptanceView,
  HelpRequestInput,
  HelpRequestPage,
  HelpRequestResponder,
  Job,
  JobAvailability,
  JobAvailabilityInput,
  JobInput,
  JobSearchFilters,
  JobSearchResult,
  LeaderboardPage,
  Profile,
  PublicProfile,
  SearchFilters,
  TagGroup,
  TagPage,
  TagQuery,
  User,
} from "@/lib/types"

const STORAGE_KEY = "dofus-dispo:mock-db"
const SIMULATED_LATENCY_MS = 350
// Mirrors dofusin-api's DEFAULT_PAGE_SIZE (src/routes/help-requests.ts).
const HELP_REQUEST_PAGE_SIZE = 20
// Placeholder "member since" for the Profil screen — this mock DB never
// actually records when the single mock account was first created.
const MOCK_ACCOUNT_CREATED_AT = "2024-01-01T00:00:00.000Z"

type MockUser = User

interface MockDb {
  users: MockUser[]
  characters: Character[]
  jobs: Job[]
  availabilities: Availability[]
  jobAvailabilities: JobAvailability[]
  helpRequests: HelpRequest[]
  tokens: Record<string, string>
}

// Auth is Discord OAuth2 only — nothing to actually validate outside Tauri,
// so there's a single deterministic mock account (no real Discord code ever
// reaches this client, see AuthProvider.loginWithDiscord). Since there's
// only ever one mock account, HelpRequest flows that need a *second*
// account (getIncomingHelpRequests, accepting) can't be meaningfully
// exercised here — same limitation as not being able to test the real
// Discord OAuth round-trip in mock mode.
function emptyDb(): MockDb {
  return {
    users: [{ id: "u1", username: "test" }],
    characters: [],
    jobs: [],
    availabilities: [],
    jobAvailabilities: [],
    helpRequests: [],
    tokens: {},
  }
}

function loadDb(): MockDb {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) return emptyDb()
  try {
    return { ...emptyDb(), ...JSON.parse(raw) } as MockDb
  } catch {
    return emptyDb()
  }
}

function saveDb(db: MockDb) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

function delay(ms = SIMULATED_LATENCY_MS) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function generateId(): string {
  return crypto.randomUUID()
}

function toSession(user: MockUser, token: string): AuthSession {
  return { user: { id: user.id, username: user.username }, token }
}

// Mirrors dofusin-api's cursor pagination (id of the last item from the
// previous page) over an already sorted-desc array.
function paginate<T extends { id: string }>(
  sorted: T[],
  cursor: string | undefined,
  limit: number
): { items: T[]; nextCursor: string | null } {
  const startIndex = cursor ? sorted.findIndex((r) => r.id === cursor) + 1 : 0
  const page = sorted.slice(startIndex, startIndex + limit)
  const nextCursor =
    startIndex + limit < sorted.length
      ? (page[page.length - 1]?.id ?? null)
      : null
  return { items: page, nextCursor }
}

// Mirrors dofusin-api's toAcceptanceResponse — flattens "one acceptance +
// its parent request's context" into a single row (see
// HelpRequestAcceptanceView in lib/types.ts).
function toAcceptanceView(
  request: HelpRequest,
  acceptance: HelpRequestAcceptance
): HelpRequestAcceptanceView {
  return {
    id: acceptance.id,
    helpRequestId: request.id,
    server: request.server,
    targetType: request.targetType,
    targetClass: request.targetClass,
    targetJob: request.targetJob,
    targetMinLevel: request.targetMinLevel,
    motifCategory: request.motifCategory,
    motifName: request.motifName,
    slots: request.slots,
    slotsRemaining: request.slotsRemaining,
    targetPurposes: request.targetPurposes,
    targetMaxPrice: request.targetMaxPrice,
    targetTags: request.targetTags,
    requesterId: request.requesterId,
    requesterCharacterId: request.requesterCharacterId,
    requesterCharacterName: request.requesterCharacterName,
    requesterCharacterClass: request.requesterCharacterClass,
    requesterCharacterLevel: request.requesterCharacterLevel,
    requesterXp: request.requesterXp,
    helperId: acceptance.helperId,
    helperCharacterId: acceptance.helperCharacterId,
    helperJobId: acceptance.helperJobId,
    helperCharacterName: acceptance.helperCharacterName,
    helperCharacterClass: acceptance.helperCharacterClass,
    helperCharacterLevel: acceptance.helperCharacterLevel,
    helperJobName: acceptance.helperJobName,
    helperJobLevel: acceptance.helperJobLevel,
    helperXp: acceptance.helperXp,
    helperFree: acceptance.helperFree,
    helperPrice: acceptance.helperPrice,
    status: acceptance.status,
    disputeReason: acceptance.disputeReason,
    resolvedAt: acceptance.resolvedAt,
    acceptedAt: acceptance.acceptedAt,
    createdAt: request.createdAt,
  }
}

/**
 * Fully client-side implementation of ApiClient: no server involved, state
 * lives in localStorage so a session survives a reload. Used while the real
 * Express API isn't wired up yet (default strategy, see `../api/index.ts`).
 */
export class MockApiClient implements ApiClient {
  private resolveUserId(db: MockDb, token: string): string {
    const userId = db.tokens[token]
    if (!userId) {
      throw new ApiError("Session invalide, merci de te reconnecter.", 401)
    }
    return userId
  }

  private assertOwnedCharacter(
    db: MockDb,
    userId: string,
    characterId: string
  ): Character {
    const character = db.characters.find(
      (c) => c.id === characterId && c.userId === userId
    )
    if (!character) {
      throw new ApiError("Personnage introuvable.", 404)
    }
    return character
  }

  // Acceptances live nested inside their parent request (see MockDb) —
  // this scans every request since an acceptance id alone doesn't say
  // which request it belongs to (same as the real API needing a join).
  private findAcceptance(
    db: MockDb,
    acceptanceId: string
  ):
    | { helpRequest: HelpRequest; acceptance: HelpRequestAcceptance }
    | undefined {
    for (const helpRequest of db.helpRequests) {
      const acceptance = helpRequest.acceptances.find(
        (a) => a.id === acceptanceId
      )
      if (acceptance) return { helpRequest, acceptance }
    }
    return undefined
  }

  private assertOwnedJob(db: MockDb, userId: string, jobId: string): Job {
    const job = db.jobs.find((j) => j.id === jobId && j.userId === userId)
    if (!job) {
      throw new ApiError("Métier introuvable.", 404)
    }
    return job
  }

  async loginWithDiscord(): Promise<AuthSession> {
    await delay()
    const db = loadDb()
    const user = db.users[0]

    const token = generateId()
    db.tokens[token] = user.id
    saveDb(db)

    return toSession(user, token)
  }

  async getCharacters(token: string): Promise<Character[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    return db.characters.filter((c) => c.userId === userId)
  }

  async createCharacter(
    token: string,
    input: CharacterInput
  ): Promise<Character> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const character: Character = { id: generateId(), userId, ...input }
    db.characters.push(character)
    saveDb(db)
    return character
  }

  async updateCharacter(
    token: string,
    id: string,
    input: CharacterInput
  ): Promise<Character> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const character = this.assertOwnedCharacter(db, userId, id)
    Object.assign(character, input)
    saveDb(db)
    return character
  }

  async deleteCharacter(token: string, id: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    this.assertOwnedCharacter(db, userId, id)
    const linkedJobs = db.jobs.filter((j) => j.characterId === id)
    if (linkedJobs.length > 0) {
      throw new ApiError(
        `Ce personnage est lié au(x) métier(s) ${linkedJobs.map((j) => j.job).join(", ")}. Réassigne-les à un autre personnage avant de le supprimer.`,
        409
      )
    }
    db.characters = db.characters.filter((c) => c.id !== id)
    db.availabilities = db.availabilities.filter((a) => a.characterId !== id)
    saveDb(db)
  }

  async getJobs(token: string): Promise<Job[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    return db.jobs.filter((j) => j.userId === userId)
  }

  async setJob(token: string, input: JobInput): Promise<Job> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)

    const character = this.assertOwnedCharacter(db, userId, input.characterId)
    if (character.server !== input.server) {
      throw new ApiError(
        "Ce personnage n'est pas sur le serveur sélectionné.",
        400
      )
    }

    const existing = db.jobs.find(
      (j) =>
        j.userId === userId && j.server === input.server && j.job === input.job
    )
    const job: Job = existing
      ? { ...existing, ...input }
      : { id: generateId(), userId, ...input }

    db.jobs = [...db.jobs.filter((j) => j.id !== job.id), job]
    saveDb(db)
    return job
  }

  async deleteJob(token: string, id: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    db.jobs = db.jobs.filter((j) => !(j.id === id && j.userId === userId))
    db.jobAvailabilities = db.jobAvailabilities.filter((a) => a.jobId !== id)
    saveDb(db)
  }

  async getMyJobAvailabilities(token: string): Promise<JobAvailability[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myJobIds = new Set(
      db.jobs.filter((j) => j.userId === userId).map((j) => j.id)
    )
    const today = todayISODate()
    return db.jobAvailabilities.filter(
      (a) => myJobIds.has(a.jobId) && a.availableDate === today
    )
  }

  async setJobAvailability(
    token: string,
    input: JobAvailabilityInput
  ): Promise<JobAvailability> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    this.assertOwnedJob(db, userId, input.jobId)

    const availability: JobAvailability = {
      ...input,
      availableDate: todayISODate(),
    }
    db.jobAvailabilities = db.jobAvailabilities.filter(
      (a) => a.jobId !== input.jobId
    )
    db.jobAvailabilities.push(availability)
    saveDb(db)
    return availability
  }

  async removeJobAvailability(token: string, jobId: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    this.assertOwnedJob(db, userId, jobId)
    db.jobAvailabilities = db.jobAvailabilities.filter((a) => a.jobId !== jobId)
    saveDb(db)
  }

  async getStaleJobAvailabilities(token: string): Promise<JobAvailability[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myJobIds = new Set(
      db.jobs.filter((j) => j.userId === userId).map((j) => j.id)
    )
    const today = todayISODate()
    return db.jobAvailabilities.filter(
      (a) => myJobIds.has(a.jobId) && a.availableDate !== today
    )
  }

  async reactivateJobAvailabilities(token: string): Promise<JobAvailability[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myJobIds = new Set(
      db.jobs.filter((j) => j.userId === userId).map((j) => j.id)
    )
    const today = todayISODate()
    db.jobAvailabilities = db.jobAvailabilities.map((a) =>
      myJobIds.has(a.jobId) ? { ...a, availableDate: today } : a
    )
    saveDb(db)
    return db.jobAvailabilities.filter(
      (a) => myJobIds.has(a.jobId) && a.availableDate === today
    )
  }

  async deactivateJobAvailabilities(token: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myJobIds = new Set(
      db.jobs.filter((j) => j.userId === userId).map((j) => j.id)
    )
    const today = todayISODate()
    const yesterday = yesterdayISODate()
    db.jobAvailabilities = db.jobAvailabilities.map((a) =>
      myJobIds.has(a.jobId) && a.availableDate === today
        ? { ...a, availableDate: yesterday }
        : a
    )
    saveDb(db)
  }

  async getMyAvailabilities(token: string): Promise<Availability[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myCharacterIds = new Set(
      db.characters.filter((c) => c.userId === userId).map((c) => c.id)
    )
    const today = todayISODate()
    return db.availabilities.filter(
      (a) => myCharacterIds.has(a.characterId) && a.availableDate === today
    )
  }

  async setAvailability(
    token: string,
    input: AvailabilityInput
  ): Promise<Availability> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    this.assertOwnedCharacter(db, userId, input.characterId)

    // Mirrors dofusin-api's availabilityInputSchema refine.
    if (hasConflictingPurposes(input.purposes)) {
      throw new ApiError(
        "« Propose » et « Cherche » s'excluent pour un même motif (PL ou passage).",
        400
      )
    }

    // Rebuilt from scratch, keyed only by the groups behind an active
    // purpose — mirrors dofusin-api's availabilityInputSchema transform.
    // Never just spread input.tagsByGroup: the UI (CharacterAvailabilityCard)
    // keeps stale entries for a purpose the user just deselected (nothing
    // clears tagsByGroup when purposes changes), so trusting whatever extra
    // groups it sends would leak a deselected motif's old tags into search.
    const tagsByGroup: Record<string, string[]> = {}
    for (const group of new Set(input.purposes.map(tagGroup))) {
      const labels = input.tagsByGroup[group]
      tagsByGroup[group] = labels && labels.length > 0 ? labels : ["Tous"]
    }

    const availability: Availability = {
      ...input,
      tagsByGroup,
      availableDate: todayISODate(),
    }
    db.availabilities = db.availabilities.filter(
      (a) => a.characterId !== input.characterId
    )
    db.availabilities.push(availability)
    saveDb(db)
    return availability
  }

  async removeAvailability(token: string, characterId: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    this.assertOwnedCharacter(db, userId, characterId)
    db.availabilities = db.availabilities.filter(
      (a) => a.characterId !== characterId
    )
    saveDb(db)
  }

  async getStaleAvailabilities(token: string): Promise<Availability[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myCharacterIds = new Set(
      db.characters.filter((c) => c.userId === userId).map((c) => c.id)
    )
    const today = todayISODate()
    return db.availabilities.filter(
      (a) => myCharacterIds.has(a.characterId) && a.availableDate !== today
    )
  }

  async reactivateAvailabilities(token: string): Promise<Availability[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myCharacterIds = new Set(
      db.characters.filter((c) => c.userId === userId).map((c) => c.id)
    )
    const today = todayISODate()
    db.availabilities = db.availabilities.map((a) =>
      myCharacterIds.has(a.characterId) ? { ...a, availableDate: today } : a
    )
    saveDb(db)
    return db.availabilities.filter(
      (a) => myCharacterIds.has(a.characterId) && a.availableDate === today
    )
  }

  async deactivateAvailabilities(token: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const myCharacterIds = new Set(
      db.characters.filter((c) => c.userId === userId).map((c) => c.id)
    )
    const today = todayISODate()
    const yesterday = yesterdayISODate()
    db.availabilities = db.availabilities.map((a) =>
      myCharacterIds.has(a.characterId) && a.availableDate === today
        ? { ...a, availableDate: yesterday }
        : a
    )
    saveDb(db)
  }

  async searchHelpers(
    token: string,
    filters: SearchFilters
  ): Promise<HelperSearchResult[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const today = todayISODate()

    // Paired with a group-scoped tag lookup (tagsByGroup) alongside each
    // result — HelperSearchResult.tags is flat/display-only, but the tag
    // filter below needs to know which group each tag belongs to, same as
    // the real backend.
    type Candidate = {
      result: HelperSearchResult
      tagsByGroup: Partial<Record<TagGroup, string[]>>
    }

    const liveHelpers: Candidate[] = db.availabilities
      .filter((a) => a.availableDate === today)
      .map((a) => {
        const character = db.characters.find((c) => c.id === a.characterId)
        if (!character || character.userId === userId) return null
        const jobs = db.jobs
          .filter(
            (j) =>
              j.userId === character.userId && j.server === character.server
          )
          .map((j) => ({ job: j.job, level: j.level }))
        return {
          result: {
            id: character.id,
            userId: character.userId,
            name: character.name,
            server: character.server,
            class: character.class,
            level: character.level,
            // No per-account xp tracked in this mock DB (same limitation as
            // getLeaderboard below) — the pool entries in mock-data.ts carry
            // plausible values, this live one (the session's own character)
            // just shows 0.
            xp: 0,
            price: a.free ? 0 : Number(a.price) || 0,
            purposes: a.purposes,
            tags: [...new Set(Object.values(a.tagsByGroup).flat())],
            jobs,
          } satisfies HelperSearchResult,
          tagsByGroup: a.tagsByGroup,
        }
      })
      .filter((h): h is Candidate => h !== null)

    const poolEntries: Candidate[] = MOCK_HELPERS_POOL.map((result) => ({
      result,
      tagsByGroup: MOCK_HELPER_TAGS_BY_GROUP[result.id] ?? {},
    }))

    const pool = [...poolEntries, ...liveHelpers]

    return pool
      .filter(({ result: h, tagsByGroup }) => {
        if (filters.server && h.server !== filters.server) return false
        if (filters.class && h.class !== filters.class) return false
        if (filters.minLevel && h.level < Number(filters.minLevel)) return false
        if (!h.purposes.some((p) => filters.purposes.includes(p))) return false
        if (filters.tags.length > 0 && filters.purposes.length === 1) {
          const group = tagGroup(filters.purposes[0])
          const characterTagSlugs = new Set(
            (tagsByGroup[group] ?? []).map(sanitizeTagSlug)
          )
          const matchesTag =
            characterTagSlugs.has(SYSTEM_TAG_SLUG) ||
            filters.tags.some((t) => characterTagSlugs.has(sanitizeTagSlug(t)))
          if (!matchesTag) return false
        }
        const isFree = h.price === 0
        if (filters.priceFilter === "free" && !isFree) return false
        if (
          filters.priceFilter === "max" &&
          !isFree &&
          !(filters.maxPrice && h.price <= Number(filters.maxPrice))
        ) {
          return false
        }
        return true
      })
      .map(({ result }) => result)
  }

  // shortcut: ignores query.sort (the static dictionary has no popularity
  // counters, unlike dofusin-api's Tag.usageCount/searchCount) — fine for
  // the handful of seed tags; port the counters here only if mock-mode
  // sorting ever needs testing.
  async searchTags(token: string, query: TagQuery): Promise<TagPage> {
    await delay()
    const db = loadDb()
    this.resolveUserId(db, token)
    const q = sanitizeTagSlug(query.query)
    const matching = MOCK_TAG_DICTIONARY[query.group].filter((tag) =>
      q ? sanitizeTagSlug(tag.label).includes(q) : true
    )
    const start = (query.page - 1) * query.pageSize
    return {
      items: matching.slice(start, start + query.pageSize),
      hasMore: matching.length > start + query.pageSize,
    }
  }

  async searchJobHelpers(
    token: string,
    filters: JobSearchFilters
  ): Promise<JobSearchResult[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const today = todayISODate()

    const liveJobHelpers: JobSearchResult[] = db.jobAvailabilities
      .filter((a) => a.availableDate === today)
      .map((a) => {
        const job = db.jobs.find((j) => j.id === a.jobId)
        if (!job || job.userId === userId) return null
        const character = db.characters.find((c) => c.id === job.characterId)
        if (!character) return null
        return {
          id: job.id,
          job: job.job,
          level: job.level,
          // Same 0-xp mock limitation as searchHelpers above.
          xp: 0,
          price: a.free ? 0 : Number(a.price) || 0,
          server: job.server,
          characterName: character.name,
          characterClass: character.class,
          characterLevel: character.level,
        } satisfies JobSearchResult
      })
      .filter((h): h is JobSearchResult => h !== null)

    const pool = [...MOCK_JOB_HELPERS_POOL, ...liveJobHelpers]

    return pool.filter(
      (h) =>
        h.server === filters.server &&
        h.job === filters.job &&
        (!filters.minLevel || h.level >= Number(filters.minLevel))
    )
  }

  async createHelpRequest(
    token: string,
    input: HelpRequestInput
  ): Promise<HelpRequest> {
    await delay()
    const db = loadDb()
    const requesterId = this.resolveUserId(db, token)
    const requesterCharacter = this.assertOwnedCharacter(
      db,
      requesterId,
      input.requesterCharacterId
    )

    const helpRequest: HelpRequest = {
      id: generateId(),
      requesterId,
      server: input.server,
      targetType: input.targetType,
      targetClass:
        input.targetType === "character" ? (input.targetClass ?? null) : null,
      targetJob: input.targetType === "job" ? input.targetJob : null,
      targetMinLevel: input.targetMinLevel ?? null,
      requesterCharacterId: requesterCharacter.id,
      requesterCharacterName: requesterCharacter.name,
      requesterCharacterClass: requesterCharacter.class,
      requesterCharacterLevel: requesterCharacter.level,
      // Same 0-xp mock limitation as searchHelpers/getLeaderboard.
      requesterXp: 0,
      // Job requests have no motif/tags/slots concept — null/1 on that
      // branch, mirrors dofusin-api's routes/help-requests.ts.
      motifCategory:
        input.targetType === "character" ? input.motifCategory : null,
      // The single tag the requester picked doubles as the historical "why"
      // label (no separate free-text field anymore).
      motifName: input.targetType === "character" ? input.targetTags[0] : null,
      slots: input.targetType === "character" ? input.slots : 1,
      slotsRemaining: input.targetType === "character" ? input.slots : 1,
      // The requester's single motif doubles as the purpose filter — no
      // separate "who to notify by purpose" input. Stored as the PAIRED
      // purpose (mirrors dofusin-api's routes/help-requests.ts) so matching
      // stays a plain overlap check.
      targetPurposes:
        input.targetType === "character"
          ? [pairedPurpose(input.motifCategory)]
          : [],
      targetMaxPrice:
        input.targetType === "character"
          ? (input.targetMaxPrice ?? null)
          : null,
      targetTags:
        input.targetType === "character"
          ? [sanitizeTagSlug(input.targetTags[0])]
          : [],
      status: "OPEN",
      acceptances: [],
      createdAt: new Date().toISOString(),
    }
    db.helpRequests.push(helpRequest)
    saveDb(db)
    return helpRequest
  }

  // Always empty in practice: with a single mock account, every request in
  // the DB was created by "me", so none can match "everyone but me". See
  // the note on emptyDb().
  async getIncomingHelpRequests(token: string): Promise<HelpRequest[]> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    return db.helpRequests.filter(
      (r) =>
        r.status === "OPEN" &&
        r.requesterId !== userId &&
        r.slotsRemaining > 0 &&
        !r.acceptances.some((a) => a.helperId === userId)
    )
  }

  async getMyHelpRequests(
    token: string,
    cursor?: string
  ): Promise<HelpRequestPage> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const sorted = db.helpRequests
      .filter((r) => r.requesterId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    return paginate(sorted, cursor, HELP_REQUEST_PAGE_SIZE)
  }

  // Always empty in practice, same reason as acceptHelpRequest can never
  // actually succeed in mock mode: a single account can't accept its own
  // requests.
  async getAcceptedHelpRequests(
    token: string,
    cursor?: string
  ): Promise<HelpRequestAcceptancePage> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const sorted = db.helpRequests
      .flatMap((r) => r.acceptances.map((a) => toAcceptanceView(r, a)))
      .filter((a) => a.helperId === userId)
      .sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt))
    return paginate(sorted, cursor, HELP_REQUEST_PAGE_SIZE)
  }

  async acceptHelpRequest(
    token: string,
    id: string,
    responder: HelpRequestResponder
  ): Promise<HelpRequestAcceptanceView> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)

    const helpRequest = db.helpRequests.find((r) => r.id === id)
    if (!helpRequest) throw new ApiError("Demande introuvable.", 404)
    if (helpRequest.requesterId === userId) {
      throw new ApiError("Tu ne peux pas répondre à ta propre demande.", 400)
    }
    if (helpRequest.status !== "OPEN" || helpRequest.slotsRemaining <= 0) {
      throw new ApiError(
        "Cette demande est complète ou n'est plus disponible.",
        409
      )
    }
    if (helpRequest.acceptances.some((a) => a.helperId === userId)) {
      throw new ApiError("Tu as déjà répondu à cette demande.", 409)
    }

    const acceptance: HelpRequestAcceptance = {
      id: generateId(),
      helperId: userId,
      helperCharacterId: null,
      helperJobId: null,
      helperCharacterName: null,
      helperCharacterClass: null,
      helperCharacterLevel: null,
      helperJobName: null,
      helperJobLevel: null,
      // Same 0-xp mock limitation as createHelpRequest's requesterXp.
      helperXp: 0,
      helperFree: null,
      helperPrice: null,
      status: "ACCEPTED",
      disputeReason: null,
      resolvedAt: null,
      acceptedAt: new Date().toISOString(),
    }

    if (responder.targetType === "character") {
      const character = this.assertOwnedCharacter(
        db,
        userId,
        responder.characterId
      )
      acceptance.helperCharacterId = character.id
      acceptance.helperCharacterName = character.name
      acceptance.helperCharacterClass = character.class
      acceptance.helperCharacterLevel = character.level
    } else {
      const job = this.assertOwnedJob(db, userId, responder.jobId)
      acceptance.helperJobId = job.id
      acceptance.helperJobName = job.job
      acceptance.helperJobLevel = job.level
      acceptance.helperCharacterName =
        db.characters.find((c) => c.id === job.characterId)?.name ?? null
    }

    helpRequest.acceptances.push(acceptance)
    helpRequest.slotsRemaining -= 1

    saveDb(db)
    return toAcceptanceView(helpRequest, acceptance)
  }

  async declineHelpRequestAndGoUnavailable(
    token: string,
    id: string,
    responder: HelpRequestResponder
  ): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)

    const helpRequest = db.helpRequests.find((r) => r.id === id)
    if (!helpRequest) throw new ApiError("Demande introuvable.", 404)

    if (responder.targetType === "character") {
      const character = this.assertOwnedCharacter(
        db,
        userId,
        responder.characterId
      )
      db.availabilities = db.availabilities.filter(
        (a) => a.characterId !== character.id
      )
    } else {
      const job = this.assertOwnedJob(db, userId, responder.jobId)
      db.jobAvailabilities = db.jobAvailabilities.filter(
        (a) => a.jobId !== job.id
      )
    }
    saveDb(db)
  }

  async validateHelpRequest(
    token: string,
    acceptanceId: string
  ): Promise<HelpRequestAcceptanceView> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)

    const found = this.findAcceptance(db, acceptanceId)
    if (!found) throw new ApiError("Acceptation introuvable.", 404)
    const { helpRequest, acceptance } = found
    if (helpRequest.requesterId !== userId) {
      throw new ApiError("Seul l'auteur de la demande peut valider.", 403)
    }
    if (acceptance.status !== "ACCEPTED") {
      throw new ApiError(
        "Cette acceptation n'est pas en attente de validation.",
        400
      )
    }

    acceptance.status = "VALIDATED"
    acceptance.resolvedAt = new Date().toISOString()
    saveDb(db)
    return toAcceptanceView(helpRequest, acceptance)
  }

  async disputeHelpRequest(
    token: string,
    acceptanceId: string,
    reason: string
  ): Promise<HelpRequestAcceptanceView> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)

    const found = this.findAcceptance(db, acceptanceId)
    if (!found) throw new ApiError("Acceptation introuvable.", 404)
    const { helpRequest, acceptance } = found
    if (helpRequest.requesterId !== userId) {
      throw new ApiError(
        "Seul l'auteur de la demande peut ouvrir un litige.",
        403
      )
    }
    if (acceptance.status !== "ACCEPTED") {
      throw new ApiError(
        "Cette acceptation n'est pas en attente de validation.",
        400
      )
    }

    acceptance.status = "DISPUTED"
    acceptance.disputeReason = reason
    acceptance.resolvedAt = new Date().toISOString()
    saveDb(db)
    return toAcceptanceView(helpRequest, acceptance)
  }

  // Same single-mock-account limitation as getIncomingHelpRequests/
  // getAcceptedHelpRequests above: with only one account, and no local xp
  // counter in this mock DB, this always comes back as one entry at 0 xp,
  // always on page 1.
  async getLeaderboard(token: string): Promise<LeaderboardPage> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new ApiError("Utilisateur introuvable.", 404)
    return {
      items: [
        {
          id: user.id,
          username: user.username,
          avatarUrl: user.avatarUrl ?? null,
          xp: 0,
        },
      ],
      page: 1,
      pageSize: 100,
      total: 1,
      totalPages: 1,
    }
  }

  // Same 0-xp, single-account limitation as getLeaderboard — always rank #1
  // since it's the only account, with a fixed placeholder join date.
  async getProfile(token: string): Promise<Profile> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new ApiError("Utilisateur introuvable.", 404)
    return {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl ?? null,
      xp: 0,
      strikes: 0,
      createdAt: MOCK_ACCOUNT_CREATED_AT,
      rank: 1,
    }
  }

  // Only the single mock account (`u1`) has a real backing row — every
  // other id a caller might pass (a MOCK_HELPERS_POOL entry's fictive
  // `mock-hN` userId, or a made-up one) 404s, same as a real backend would
  // for an unknown account. Rare to exercise in practice since there's only
  // ever one real account to view in mock mode.
  async getUserProfile(token: string, userId: string): Promise<PublicProfile> {
    await delay()
    const db = loadDb()
    this.resolveUserId(db, token)
    const user = db.users.find((u) => u.id === userId)
    if (!user) throw new ApiError("Utilisateur introuvable.", 404)
    return {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl ?? null,
      xp: 0,
      createdAt: MOCK_ACCOUNT_CREATED_AT,
      rank: 1,
    }
  }

  // Same "nothing to persist" simulation as sendFeedback below — no admin
  // UI reads reports back in this mock (or in the real app yet), see
  // dofusin-api's docs/reports-and-moderation-roadmap.md.
  async reportUser(token: string, targetUserId: string): Promise<void> {
    await delay()
    const db = loadDb()
    const userId = this.resolveUserId(db, token)
    if (targetUserId === userId) {
      throw new ApiError("Tu ne peux pas te signaler toi-même.", 400)
    }
  }

  // Read only via the admin dashboard (not part of this mock) — nothing to
  // persist here, just simulate the round-trip.
  async sendFeedback(token: string): Promise<void> {
    await delay()
    const db = loadDb()
    this.resolveUserId(db, token)
  }
}
