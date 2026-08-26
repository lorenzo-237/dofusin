import { SERVERS_BY_CATEGORY, type ServerCategory } from "@/lib/game-data"

const SELECTED_GAMES_KEY = "dofus-dispo:selected-games"

const ALL_GAMES = Object.keys(SERVERS_BY_CATEGORY) as ServerCategory[]

/**
 * Which game editions (server categories) the pickers across the app
 * should show — read fresh wherever needed (ServerSelect, onboarding,
 * Paramètres), same convention as settings-store.ts/last-selection-store.ts.
 * Unset or invalid storage defaults to all 3 games, so an account that
 * never visited Paramètres (or predates this feature) keeps seeing
 * everything, exactly like before this feature existed.
 */
export function getSelectedGames(): ServerCategory[] {
  const raw = localStorage.getItem(SELECTED_GAMES_KEY)
  if (!raw) return ALL_GAMES
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return ALL_GAMES
    const valid = parsed.filter((game): game is ServerCategory =>
      ALL_GAMES.includes(game as ServerCategory)
    )
    return valid.length > 0 ? valid : ALL_GAMES
  } catch {
    return ALL_GAMES
  }
}

// No-op on an empty array — at least one game must always stay selected,
// enforced at the call site (onboarding/Paramètres both block deselecting
// the last chip before ever calling this), this is just a last-resort guard.
export function setSelectedGames(games: ServerCategory[]): void {
  if (games.length === 0) return
  localStorage.setItem(SELECTED_GAMES_KEY, JSON.stringify(games))
}
