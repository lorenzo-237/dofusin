type Listener = () => void

const listeners = new Set<Listener>()

/**
 * Plain module-level pub/sub (same pattern as session-expiry.ts/auth-store.ts)
 * so http-api-client.ts can signal a blocked account without depending on
 * React or the router. AuthProvider is the sole subscriber: it logs out,
 * shows a toast, and redirects to /login — same treatment as an expired
 * session, since either way the account can no longer do anything.
 */
export function notifyAccountBlocked(): void {
  listeners.forEach((listener) => listener())
}

export function onAccountBlocked(listener: Listener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}
