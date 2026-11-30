import type { ApiClient } from "@/lib/api/api-client"
import { ApiError } from "@/lib/api/api-client"
import { notifyAccountBlocked } from "@/lib/account-blocked"
import { getSession } from "@/lib/auth-store"
import { notifySessionExpired } from "@/lib/session-expiry"
import type {
  Availability,
  AvailabilityInput,
  AuthSession,
  Character,
  CharacterInput,
  HelperSearchResult,
  HelpRequest,
  HelpRequestAcceptanceView,
  HelpRequestAcceptancePage,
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
  TagPage,
  TagQuery,
} from "@/lib/types"

const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ?? "http://localhost:3000/api"

interface DiscordAuthResponse {
  token: string
  user: { id: string; username: string; avatarUrl: string | null }
}

async function request<T>(
  path: string,
  options: { method?: string; token?: string; body?: unknown } = {}
): Promise<T> {
  let response: Response
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method: options.method ?? "GET",
      headers: {
        "Content-Type": "application/json",
        ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    })
  } catch {
    throw new ApiError(
      "Impossible de contacter le serveur. Vérifie ta connexion."
    )
  }

  if (!response.ok) {
    // A 401 on a request that carried a token means the JWT (30d TTL, see
    // dofusin-api/src/lib/jwt.ts) is expired or otherwise invalid — without
    // this, the app just stays visually "logged in" while every request
    // silently fails. Guarded by getSession() so the burst of parallel
    // requests AuthProvider fires on mount only triggers the logout+redirect
    // once (the first 401 processed clears the session synchronously, so
    // every other 401 already in flight sees session === null and skips).
    if (response.status === 401 && options.token && getSession()) {
      notifySessionExpired()
    }
    // requireAuth (dofusin-api) only ever returns 403 for a blocked
    // account — same guard as above, so a burst of parallel requests only
    // triggers the logout+redirect once.
    if (response.status === 403 && options.token && getSession()) {
      notifyAccountBlocked()
    }
    const message = await response
      .json()
      .then((data: { message?: string }) => data.message)
      .catch(() => undefined)
    throw new ApiError(message ?? "Une erreur est survenue.", response.status)
  }

  if (response.status === 204) {
    return undefined as T
  }
  return (await response.json()) as T
}

/**
 * Real implementation of ApiClient, wired to the Express REST API described
 * in project/cahier_charges.md. Selected when VITE_API_STRATEGY=http.
 */
export class HttpApiClient implements ApiClient {
  async loginWithDiscord(code: string): Promise<AuthSession> {
    const { token, user } = await request<DiscordAuthResponse>(
      "/auth/discord",
      { method: "POST", body: { code } }
    )
    return {
      token,
      user: {
        id: user.id,
        username: user.username,
        avatarUrl: user.avatarUrl ?? undefined,
      },
    }
  }

  getCharacters(token: string): Promise<Character[]> {
    return request<Character[]>("/characters", { token })
  }

  createCharacter(token: string, input: CharacterInput): Promise<Character> {
    return request<Character>("/characters", {
      method: "POST",
      token,
      body: input,
    })
  }

  updateCharacter(
    token: string,
    id: string,
    input: CharacterInput
  ): Promise<Character> {
    return request<Character>(`/characters/${id}`, {
      method: "PUT",
      token,
      body: input,
    })
  }

  async deleteCharacter(token: string, id: string): Promise<void> {
    await request(`/characters/${id}`, { method: "DELETE", token })
  }

  // Not in the cahier des charges: professions are per-account-per-server
  // (every character a user has on a given server shares the same job
  // levels), not per-character, so this is a standalone resource rather
  // than a field on /characters.
  getJobs(token: string): Promise<Job[]> {
    return request<Job[]>("/jobs", { token })
  }

  setJob(token: string, input: JobInput): Promise<Job> {
    return request<Job>("/jobs", { method: "POST", token, body: input })
  }

  async deleteJob(token: string, id: string): Promise<void> {
    await request(`/jobs/${id}`, { method: "DELETE", token })
  }

  // Not in the cahier des charges: the frontend needs to know which of the
  // current user's characters are already available today (e.g. to render
  // the home screen and the availability toggles). Assumes the backend
  // exposes this alongside the documented availability routes.
  getMyAvailabilities(token: string): Promise<Availability[]> {
    return request<Availability[]>("/availability/me", { token })
  }

  setAvailability(
    token: string,
    input: AvailabilityInput
  ): Promise<Availability> {
    return request<Availability>("/availability", {
      method: "POST",
      token,
      body: input,
    })
  }

  async removeAvailability(token: string, characterId: string): Promise<void> {
    await request(`/availability/${characterId}`, {
      method: "DELETE",
      token,
    })
  }

  getStaleAvailabilities(token: string): Promise<Availability[]> {
    return request<Availability[]>("/availability/stale", { token })
  }

  reactivateAvailabilities(token: string): Promise<Availability[]> {
    return request<Availability[]>("/availability/reactivate", {
      method: "POST",
      token,
    })
  }

  async deactivateAvailabilities(token: string): Promise<void> {
    await request("/availability/deactivate", { method: "POST", token })
  }

  // Not in the cahier des charges: being available for a job (e.g.
  // crafting for hire) is separate from character availability, so it
  // gets its own mirror of the /availability routes keyed by jobId.
  getMyJobAvailabilities(token: string): Promise<JobAvailability[]> {
    return request<JobAvailability[]>("/job-availability/me", { token })
  }

  setJobAvailability(
    token: string,
    input: JobAvailabilityInput
  ): Promise<JobAvailability> {
    return request<JobAvailability>("/job-availability", {
      method: "POST",
      token,
      body: input,
    })
  }

  async removeJobAvailability(token: string, jobId: string): Promise<void> {
    await request(`/job-availability/${jobId}`, {
      method: "DELETE",
      token,
    })
  }

  getStaleJobAvailabilities(token: string): Promise<JobAvailability[]> {
    return request<JobAvailability[]>("/job-availability/stale", { token })
  }

  reactivateJobAvailabilities(token: string): Promise<JobAvailability[]> {
    return request<JobAvailability[]>("/job-availability/reactivate", {
      method: "POST",
      token,
    })
  }

  async deactivateJobAvailabilities(token: string): Promise<void> {
    await request("/job-availability/deactivate", { method: "POST", token })
  }

  // Not in the cahier des charges: each result also carries `jobs`, the
  // helper's account-wide job levels for that server (see Job in
  // lib/types.ts), so the backend must join them in alongside the row.
  searchHelpers(
    token: string,
    filters: SearchFilters
  ): Promise<HelperSearchResult[]> {
    const params = new URLSearchParams()
    if (filters.server) params.set("server", filters.server)
    if (filters.class) params.set("class", filters.class)
    if (filters.minLevel) params.set("minLevel", filters.minLevel)
    // Mandatory (min 1) — the caller (search.tsx) never fetches while this
    // is empty, see SearchFilters.purposes.
    params.set("purposes", filters.purposes.join(","))
    if (filters.tags.length > 0) {
      params.set("tags", filters.tags.join(","))
    }
    if (filters.priceFilter !== "any") {
      params.set("priceFilter", filters.priceFilter)
    }
    if (filters.priceFilter === "max" && filters.maxPrice) {
      params.set("maxPrice", filters.maxPrice)
    }
    const query = params.toString()
    return request<HelperSearchResult[]>(
      `/helpers${query ? `?${query}` : ""}`,
      { token }
    )
  }

  // Not in the cahier des charges: a whole new endpoint for browsing jobs
  // that were explicitly marked available for hire (JobAvailability),
  // distinct from /helpers which lists characters.
  searchJobHelpers(
    token: string,
    filters: JobSearchFilters
  ): Promise<JobSearchResult[]> {
    const params = new URLSearchParams({
      server: filters.server,
      job: filters.job,
    })
    if (filters.minLevel) params.set("minLevel", filters.minLevel)
    return request<JobSearchResult[]>(`/job-helpers?${params.toString()}`, {
      token,
    })
  }

  searchTags(token: string, query: TagQuery): Promise<TagPage> {
    const params = new URLSearchParams({
      group: query.group,
      sort: query.sort,
      page: String(query.page),
      pageSize: String(query.pageSize),
    })
    if (query.query.trim()) params.set("q", query.query.trim())
    return request<TagPage>(`/tags?${params.toString()}`, { token })
  }

  createHelpRequest(
    token: string,
    input: HelpRequestInput
  ): Promise<HelpRequest> {
    return request<HelpRequest>("/help-requests", {
      method: "POST",
      token,
      body: input,
    })
  }

  getIncomingHelpRequests(token: string): Promise<HelpRequest[]> {
    return request<HelpRequest[]>("/help-requests/incoming", { token })
  }

  getMyHelpRequests(token: string, cursor?: string): Promise<HelpRequestPage> {
    const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""
    return request<HelpRequestPage>(`/help-requests/mine${query}`, { token })
  }

  getAcceptedHelpRequests(
    token: string,
    cursor?: string
  ): Promise<HelpRequestAcceptancePage> {
    const query = cursor ? `?cursor=${encodeURIComponent(cursor)}` : ""
    return request<HelpRequestAcceptancePage>(
      `/help-requests/accepted${query}`,
      {
        token,
      }
    )
  }

  acceptHelpRequest(
    token: string,
    id: string,
    responder: HelpRequestResponder
  ): Promise<HelpRequestAcceptanceView> {
    return request<HelpRequestAcceptanceView>(`/help-requests/${id}/accept`, {
      method: "POST",
      token,
      body: responder,
    })
  }

  async declineHelpRequestAndGoUnavailable(
    token: string,
    id: string,
    responder: HelpRequestResponder
  ): Promise<void> {
    await request(`/help-requests/${id}/decline-and-unavailable`, {
      method: "POST",
      token,
      body: responder,
    })
  }

  validateHelpRequest(
    token: string,
    acceptanceId: string
  ): Promise<HelpRequestAcceptanceView> {
    return request<HelpRequestAcceptanceView>(
      `/help-requests/acceptances/${acceptanceId}/validate`,
      { method: "POST", token }
    )
  }

  disputeHelpRequest(
    token: string,
    acceptanceId: string,
    reason: string
  ): Promise<HelpRequestAcceptanceView> {
    return request<HelpRequestAcceptanceView>(
      `/help-requests/acceptances/${acceptanceId}/dispute`,
      { method: "POST", token, body: { reason } }
    )
  }

  getLeaderboard(token: string, page = 1): Promise<LeaderboardPage> {
    return request<LeaderboardPage>(`/users/leaderboard?page=${page}`, {
      token,
    })
  }

  getProfile(token: string): Promise<Profile> {
    return request<Profile>("/users/me", { token })
  }

  getUserProfile(token: string, userId: string): Promise<PublicProfile> {
    return request<PublicProfile>(`/users/${userId}`, { token })
  }

  async reportUser(
    token: string,
    targetUserId: string,
    message: string
  ): Promise<void> {
    await request("/reports", {
      method: "POST",
      token,
      body: { targetUserId, message },
    })
  }

  async sendFeedback(token: string, message: string): Promise<void> {
    await request("/feedback", { method: "POST", token, body: { message } })
  }
}
