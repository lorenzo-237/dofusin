const ALERT_COOLDOWN_MS = 30_000

// Module-level, not persisted (same pattern as ws-client.ts) — resets on
// reload, which is fine since this only throttles toast/popup spam within
// a single running session, never anything that needs to survive a restart.
const lastAlertedAt = new Map<string, number>()

/**
 * Whether an incoming help request with this "kind of ask" signature
 * should trigger a toast/popup right now, or be silently absorbed because
 * a near-identical one already alerted the user in the last 30s. Only
 * gates the attention-grabbing layer (see auth-context.tsx) — the request
 * itself always still lands in incomingHelpRequests regardless, so nothing
 * is ever hidden from "Reçues", just not re-alerted for.
 */
export function shouldAlertForIncomingHelpRequest(signature: string): boolean {
  const now = Date.now()
  const last = lastAlertedAt.get(signature)
  if (last !== undefined && now - last < ALERT_COOLDOWN_MS) return false
  lastAlertedAt.set(signature, now)
  return true
}
