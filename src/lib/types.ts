export interface User {
  id: string
  username: string
  avatarUrl?: string
}

export interface AuthSession {
  user: User
  token: string
}

export interface Character {
  id: string
  userId: string
  name: string
  server: string
  class: string
  // 1-200 (Dofus level range).
  level: number
  // Opt-in notification floor, independent of `level` — null means "notify
  // for any matching HelpRequest". Only affects whether a request
  // notifies/shows up for this character, never accept eligibility (still
  // level >= HelpRequest.targetMinLevel).
  notifyMinLevel: number | null
}

export type CharacterInput = Pick<
  Character,
  "name" | "server" | "class" | "level" | "notifyMinLevel"
>

// Professions are per-account-per-server in the game: every character the
// user has on a given server shares the same job levels, so the level isn't
// tied to a specific Character. `characterId` is only a display/contact
// pick — which of the account's characters on that server to show (and
// whisper) alongside this job — not an ownership relationship.
export interface Job {
  id: string
  userId: string
  server: string
  characterId: string
  job: string
  // 1-200, same range as Character.level.
  level: number
  // Mirrors Character.notifyMinLevel — see that field's comment.
  notifyMinLevel: number | null
}

export type JobInput = Pick<
  Job,
  "server" | "characterId" | "job" | "level" | "notifyMinLevel"
>

// What a character is available FOR — character-only (no equivalent for
// JobAvailability). Matches dofusin-api's schemas/availability.ts. PL and
// passage de donjon are asymmetric (always a strong side and a weak side,
// either can be the one who broadcasts a HelpRequest — "je veux PL
// quelqu'un" vs. "je cherche à me faire PL"), so each is an offre/recherche
// pair rather than one value; the other purposes are symmetric.
export type AvailabilityPurpose =
  | "quete"
  | "farm"
  | "donjon_equipe"
  | "pl_offre"
  | "pl_recherche"
  | "passage_offre"
  | "passage_recherche"
  | "autre"

// Tags (community dictionary, see TagSuggestion below) are scoped to a
// group rather than the raw purpose above: pl_offre/pl_recherche (and
// passage_offre/passage_recherche) share one dictionary, since a tag like
// "Bouftou Royal" means the same thing on either side of that pairing.
// Matches dofusin-api's tagGroup() in schemas/availability.ts.
export type TagGroup =
  "quete" | "farm" | "donjon_equipe" | "pl" | "passage" | "autre"

// One suggestion from the shared tag dictionary (GET /api/tags). isSystem
// is true only for the reserved "Tous" tag ("any tag in this group") —
// pinned first in the picker, never user-editable/deletable.
export interface TagSuggestion {
  id: string
  label: string
  isSystem: boolean
}

// Popularity order for GET /api/tags — "usage" = how often helpers put the
// tag on their dispo (supply, used by Recherche so a pick yields results),
// "search" = how often it's searched/requested (demand, used by the dispo
// screen so helpers reuse the searchers' words). See dofusin-api's
// Tag.usageCount/searchCount.
export type TagSort = "usage" | "search"

export interface TagQuery {
  group: TagGroup
  query: string
  sort: TagSort
  page: number
  pageSize: number
}

export interface TagPage {
  items: TagSuggestion[]
  hasMore: boolean
}

export interface Availability {
  characterId: string
  availableDate: string
  free: boolean
  price: number | null
  // At least one required (enforced at submit, same as motifName elsewhere
  // — no type-level non-empty-array constraint in this codebase).
  purposes: AvailabilityPurpose[]
  // Every tag group backing at least one selected purpose must have at
  // least one entry (a specific tag, or the reserved "Tous") — "l'absence
  // de choix n'est pas un choix", enforced at submit same as `purposes`
  // above. Labels, not tag ids: the server finds-or-creates each by its
  // sanitized slug (see docs/availability-and-search.md).
  tagsByGroup: Partial<Record<TagGroup, string[]>>
}

export type AvailabilityInput = Pick<
  Availability,
  "characterId" | "free" | "price" | "purposes" | "tagsByGroup"
>

export interface JobAvailability {
  jobId: string
  availableDate: string
  free: boolean
  price: number | null
}

export type JobAvailabilityInput = Pick<
  JobAvailability,
  "jobId" | "free" | "price"
>

export interface HelperJobLevel {
  job: string
  level: number
}

export interface HelperSearchResult {
  id: string
  // The account behind this character — distinct from `id` above, lets the
  // frontend link to a public profile / "Signaler" (see PublicProfile).
  userId: string
  name: string
  server: string
  class: string
  level: number
  // The account's xp (see LeaderboardEntry) — shown alongside the result so
  // a searcher can gauge reliability at a glance before contacting someone.
  xp: number
  price: number
  purposes: AvailabilityPurpose[]
  // Every tag the character carries, across all groups — for display only
  // (unlike Availability.tagsByGroup, not scoped/grouped here).
  tags: string[]
  jobs: HelperJobLevel[]
}

export interface SearchFilters {
  server: string
  class: string
  minLevel: string
  // Mandatory, min 1 (enforced in the UI, see routes/_authenticated/
  // search.tsx) — with enough dispos, showing every motif at once is
  // unmanageable to browse/sort, same reasoning that already made this
  // mandatory on the dispo/demande side. No results are fetched while this
  // is empty.
  purposes: AvailabilityPurpose[]
  // Optional refinement within the selected purpose's tag group — only
  // meaningful (and only shown in the UI) when `purposes` has exactly one
  // value, since a tag is scoped to one group. Empty = no tag filter.
  tags: string[]
  // Browsing (unlike a HelpRequest) doesn't notify anyone, so this defaults
  // to "any" rather than free-only — "free"/"max" narrow it down.
  priceFilter: "any" | "free" | "max"
  // Only used when priceFilter === "max" — plain string, same contract as
  // every other numeric text input in this codebase (parent parses on use).
  maxPrice: string
}

// A job-for-hire listing: unlike HelperSearchResult (a character), this
// represents a Job that's actually marked available for craft today (see
// JobAvailability), with the account's chosen representative character
// (Job.characterId) shown alongside it for contact purposes.
export interface JobSearchResult {
  id: string
  job: string
  level: number
  // Same reliability signal as HelperSearchResult.xp.
  xp: number
  price: number
  server: string
  characterName: string
  characterClass: string
  characterLevel: number
}

export interface JobSearchFilters {
  server: string
  job: string
  minLevel: string
}

// "Recherche intelligente" broadcast: a requester asks for a character
// (optionally filtered by class) or a specific job on a server; every
// currently-available matching character/job gets notified live over
// WebSocket (see src/lib/ws-client.ts) — this shape is what both the
// REST catch-up routes and the WS `help-request:*` events carry. A request
// can have up to `slots` helpers accept independently (see
// HelpRequestAcceptance below) — the request itself is only ever "still
// open" or "expired", the accepted/validated/disputed lifecycle lives
// per-acceptance.
export type HelpRequestStatus =
  | "OPEN"
  // An OPEN request nobody accepted within the expiry window — lazily
  // swept server-side (see dofusin-api/src/routes/help-requests.ts), not a
  // status the frontend ever sets itself.
  | "EXPIRED"

export type HelpRequestAcceptanceStatus = "ACCEPTED" | "VALIDATED" | "DISPUTED"

// One motif category (why the requester is recruiting) — obligatoire at
// creation, shown to helpers and kept in history forever. Same vocabulary as
// AvailabilityPurpose (deliberately: the requester's single motif also IS
// the purpose filter used to decide who gets notified — see
// targetPurposes below — no separate "why" vs. "who to notify" pickers).
export type HelpRequestMotifCategory = AvailabilityPurpose

// One helper's acceptance of a HelpRequest — a request can have up to
// `slots` of these, each with its own independent validate/dispute
// lifecycle (the requester can validate some helpers and dispute others on
// the same request). helperCharacterLevel/helperJobLevel are frozen at
// accept time server-side (helperLevelAtAccept) rather than read live, so
// they don't silently change afterward.
export interface HelpRequestAcceptance {
  id: string
  helperId: string
  // helperCharacter* is set for character-type accepts; helperJobName/Level
  // (plus helperCharacterName, resolved from the job's own representative
  // character) for job-type accepts — helperCharacterClass/Level stay null
  // in that case since a Job has no class of its own.
  helperCharacterId: string | null
  helperJobId: string | null
  helperCharacterName: string | null
  helperCharacterClass: string | null
  helperCharacterLevel: number | null
  helperJobName: string | null
  helperJobLevel: number | null
  helperXp: number
  helperFree: boolean | null
  helperPrice: number | null
  status: HelpRequestAcceptanceStatus
  disputeReason: string | null
  resolvedAt: string | null
  acceptedAt: string
}

export interface HelpRequest {
  id: string
  requesterId: string
  server: string
  targetType: "character" | "job"
  targetClass: string | null
  targetJob: string | null
  // Applies regardless of targetType — null = no minimum.
  targetMinLevel: number | null
  // Which of the requester's own characters to whisper/be whispered by —
  // required regardless of targetType, since neither side otherwise has any
  // way to know who to contact in-game.
  requesterCharacterId: string
  requesterCharacterName: string
  requesterCharacterClass: string
  requesterCharacterLevel: number
  // The requester's account xp — same reliability signal shown in search
  // (see HelperSearchResult.xp).
  requesterXp: number
  // Why the requester is recruiting — only meaningful for targetType
  // "character" (null on a job-type request, which has no equivalent
  // concept — a job request is just "who has this job available", nothing
  // to filter/describe beyond targetJob itself). motifName is no longer
  // free text — it's the single tag the requester picked (see
  // HelpRequestInput's targetTags), shown to helpers and kept in history.
  motifCategory: HelpRequestMotifCategory | null
  motifName: string | null
  // Requested at creation, never changed afterward — slotsRemaining is
  // decremented atomically server-side on each accept. Always 1/1 for a
  // job-type request (no slots choice on that branch).
  slots: number
  slotsRemaining: number
  // Who to notify — only meaningful when targetType is "character" (always
  // empty/null on a job-type request). Empty targetPurposes = any purpose
  // matches. targetMaxPrice null = free-only (the default); a number = free
  // OR price <= targetMaxPrice.
  targetPurposes: AvailabilityPurpose[]
  targetMaxPrice: number | null
  // Optional refinement within motifCategory's tag group (see TagGroup) —
  // frozen at creation like targetPurposes/targetMaxPrice above. Empty = no
  // tag filter (allowed, unlike targetPurposes — motifCategory already
  // bounds the notified audience).
  targetTags: string[]
  status: HelpRequestStatus
  acceptances: HelpRequestAcceptance[]
  createdAt: string
}

// GET /help-requests/mine is paginated by cursor (the last item's id from
// the previous page), not by numeric offset — an offset shifts every time
// a new request is created between two calls, a cursor doesn't. nextCursor
// is null once there's no further page.
export interface HelpRequestPage {
  items: HelpRequest[]
  nextCursor: string | null
}

// Flattened "my one acceptance + its parent request's context" — returned
// by getAcceptedHelpRequests/acceptHelpRequest. status/id/disputeReason/
// resolvedAt/acceptedAt describe THIS acceptance, not the parent request
// (see dofusin-api's toAcceptanceResponse) — createdAt is the parent
// request's own creation time, kept for display alongside acceptedAt.
export interface HelpRequestAcceptanceView {
  id: string
  helpRequestId: string
  server: string
  targetType: "character" | "job"
  targetClass: string | null
  targetJob: string | null
  targetMinLevel: number | null
  motifCategory: HelpRequestMotifCategory | null
  motifName: string | null
  slots: number
  slotsRemaining: number
  targetPurposes: AvailabilityPurpose[]
  targetMaxPrice: number | null
  targetTags: string[]
  requesterId: string
  requesterCharacterId: string
  requesterCharacterName: string
  requesterCharacterClass: string
  requesterCharacterLevel: number
  requesterXp: number
  helperId: string
  helperCharacterId: string | null
  helperJobId: string | null
  helperCharacterName: string | null
  helperCharacterClass: string | null
  helperCharacterLevel: number | null
  helperJobName: string | null
  helperJobLevel: number | null
  helperXp: number
  helperFree: boolean | null
  helperPrice: number | null
  status: HelpRequestAcceptanceStatus
  disputeReason: string | null
  resolvedAt: string | null
  acceptedAt: string
  createdAt: string
}

// GET /help-requests/accepted is paginated the same way as HelpRequestPage,
// but cursor/order is on the acceptance itself (one row per acceptance, not
// per request).
export interface HelpRequestAcceptancePage {
  items: HelpRequestAcceptanceView[]
  nextCursor: string | null
}

export type HelpRequestInput =
  | {
      targetType: "character"
      server: string
      targetClass?: string | null
      targetMinLevel?: number | null
      requesterCharacterId: string
      motifCategory: HelpRequestMotifCategory
      // Who to notify by price — no Availability.purposes concept for jobs,
      // so this only exists on this branch. The purpose filter itself isn't
      // a separate input: the server always uses [motifCategory] (see
      // HelpRequest.targetPurposes) — no redundant second "who to notify"
      // picker next to "why I'm recruiting". targetMaxPrice omitted/null =
      // free-only (the default).
      targetMaxPrice?: number | null
      // Exactly one — replaces the old free-text motifName entirely. Scoped
      // to motifCategory's tag group (see TagGroup); the server sets
      // HelpRequest.motifName to this same value, doubling as both the
      // notification filter and the historical "why" label.
      targetTags: [string]
      slots: number
    }
  | {
      // No motif/tags/slots — a job request is just "who has this job
      // available", nothing to filter/describe beyond targetJob itself
      // (see HelpRequest.motifCategory).
      targetType: "job"
      server: string
      targetJob: string
      targetMinLevel?: number | null
      requesterCharacterId: string
    }

// Which of the accepting/declining side's characters or jobs is doing the
// helping — must match the request's own targetType.
export type HelpRequestResponder =
  | { targetType: "character"; characterId: string }
  | { targetType: "job"; jobId: string }

// One row per account, for the "Classement" screen — xp is the same running
// counter incremented server-side on help-request accept/validate (see
// dofusin-api's help-requests.ts and admin.ts's recalculateXp).
export interface LeaderboardEntry {
  id: string
  username: string
  avatarUrl: string | null
  xp: number
}

// Offset-paginated (not cursor, unlike HelpRequestPage) — xp changes rarely
// enough that a growing account list doesn't meaningfully shift pages
// between two loads, so a simple page number is enough.
export interface LeaderboardPage {
  items: LeaderboardEntry[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

// "Profil" screen — same account fields as LeaderboardEntry plus what only
// makes sense for the current user's own view: strikes (see dispute-dialog,
// incremented on a DISPUTED help request, never on the leaderboard row of
// other accounts), createdAt, and rank (1-based position in the leaderboard,
// computed server-side — ties share a rank).
export interface Profile {
  id: string
  username: string
  avatarUrl: string | null
  xp: number
  strikes: number
  createdAt: string
  rank: number
}

// Another account's profile — same as Profile minus `strikes` (never shown
// on anyone but yourself, see the comment above) and no character/job
// counts (the server doesn't compute those for an arbitrary account, only
// for "me" via useAuth()'s own already-loaded lists). Viewed from
// Classement, an Entraide card, or a Recherche result, and the only place
// the "Signaler" button lives (see report-user-dialog.tsx).
export interface PublicProfile {
  id: string
  username: string
  avatarUrl: string | null
  xp: number
  createdAt: string
  rank: number
}
