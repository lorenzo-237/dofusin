import * as React from "react"
import { ChevronDown, HandHeart } from "lucide-react"

import { AcceptedHelpRequestCard } from "@/components/help-requests/accepted-help-request-card"
import { MyHelpRequestCard } from "@/components/help-requests/my-help-request-card"
import { cn } from "@/lib/utils"
import type { HelpRequest, HelpRequestAcceptanceView } from "@/lib/types"

interface MyResponseListProps {
  myHelpRequests: HelpRequest[]
  acceptedHelpRequests: HelpRequestAcceptanceView[]
  myHelpRequestsHasMore: boolean
  acceptedHelpRequestsHasMore: boolean
  isLoadingMoreMyHelpRequests: boolean
  isLoadingMoreAcceptedHelpRequests: boolean
  onLoadMoreMyHelpRequests: () => void
  onLoadMoreAcceptedHelpRequests: () => void
}

type Role = "demandes" | "aides"

const ROLES: { value: Role; label: string }[] = [
  { value: "demandes", label: "Demandes" },
  { value: "aides", label: "Aides" },
]

// Still something to do: room for more acceptances, or an already-accepted
// helper still awaiting validation/dispute.
function isRequestActive(request: HelpRequest): boolean {
  return (
    request.status === "OPEN" &&
    (request.slotsRemaining > 0 ||
      request.acceptances.some((a) => a.status === "ACCEPTED"))
  )
}

// Simpler than the requester side — this row IS my one acceptance, so its
// own status already says everything (no parent request status to reason
// about).
function isAcceptanceActive(acceptance: HelpRequestAcceptanceView): boolean {
  return acceptance.status === "ACCEPTED"
}

/**
 * Split by role (toggle, not a merged/sorted list) and by state — demandes
 * and aides can each pile up over time, and mixing them into one
 * chronological list made it hard to tell which was which at a glance.
 * Resolved requests/acceptances go under a collapsed "Historique" section so
 * the list doesn't just keep growing forever — only what still needs
 * attention stays always visible.
 */
export function MyResponseList({
  myHelpRequests,
  acceptedHelpRequests,
  myHelpRequestsHasMore,
  acceptedHelpRequestsHasMore,
  isLoadingMoreMyHelpRequests,
  isLoadingMoreAcceptedHelpRequests,
  onLoadMoreMyHelpRequests,
  onLoadMoreAcceptedHelpRequests,
}: MyResponseListProps) {
  const [role, setRole] = React.useState<Role>("demandes")
  const [historyOpen, setHistoryOpen] = React.useState(false)

  if (myHelpRequests.length === 0 && acceptedHelpRequests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-dashed border-border px-4 py-8 text-center">
        <HandHeart className="size-6 text-muted-foreground" />
        <p className="text-[13px] text-muted-foreground">
          Tes demandes et tes aides apparaîtront ici.
        </p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-1.5 rounded-xl bg-muted p-1">
        {ROLES.map((r) => {
          const count =
            r.value === "demandes" ? myHelpRequests.length : acceptedHelpRequests.length
          return (
            <button
              key={r.value}
              type="button"
              aria-pressed={role === r.value}
              onClick={() => {
                setRole(r.value)
                setHistoryOpen(false)
              }}
              className={cn(
                "flex-1 rounded-lg py-1.5 text-[13px] font-bold transition-colors",
                role === r.value
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground"
              )}
            >
              {r.label}
              {count > 0 ? ` (${count})` : ""}
            </button>
          )
        })}
      </div>

      {role === "demandes" ? (
        <RoleSection
          items={myHelpRequests}
          isActive={isRequestActive}
          CardComponent={MyHelpRequestCard}
          hasMore={myHelpRequestsHasMore}
          isLoadingMore={isLoadingMoreMyHelpRequests}
          onLoadMore={onLoadMoreMyHelpRequests}
          emptyMessage="Aucune demande pour l'instant."
          historyOpen={historyOpen}
          onToggleHistory={() => setHistoryOpen((prev) => !prev)}
        />
      ) : (
        <RoleSection
          items={acceptedHelpRequests}
          isActive={isAcceptanceActive}
          CardComponent={AcceptedHelpRequestCard}
          hasMore={acceptedHelpRequestsHasMore}
          isLoadingMore={isLoadingMoreAcceptedHelpRequests}
          onLoadMore={onLoadMoreAcceptedHelpRequests}
          emptyMessage="Aucune aide pour l'instant."
          historyOpen={historyOpen}
          onToggleHistory={() => setHistoryOpen((prev) => !prev)}
        />
      )}
    </div>
  )
}

interface RoleSectionProps<T extends { id: string }> {
  items: T[]
  isActive: (item: T) => boolean
  CardComponent: React.ComponentType<{ request: T }>
  hasMore: boolean
  isLoadingMore: boolean
  onLoadMore: () => void
  emptyMessage: string
  historyOpen: boolean
  onToggleHistory: () => void
}

// Generic over T so MyHelpRequestCard (T = HelpRequest) and
// AcceptedHelpRequestCard (T = HelpRequestAcceptanceView) can share this
// layout without either card lying about its prop type.
function RoleSection<T extends { id: string }>({
  items,
  isActive,
  CardComponent,
  hasMore,
  isLoadingMore,
  onLoadMore,
  emptyMessage,
  historyOpen,
  onToggleHistory,
}: RoleSectionProps<T>) {
  if (items.length === 0) {
    return (
      <p className="py-6 text-center text-[13px] text-muted-foreground">
        {emptyMessage}
      </p>
    )
  }

  const active = items.filter(isActive)
  const resolved = items.filter((item) => !isActive(item))

  return (
    <>
      {active.length > 0 ? (
        <div className="flex flex-col gap-3">
          {active.map((item) => (
            <CardComponent key={item.id} request={item} />
          ))}
        </div>
      ) : null}

      {resolved.length > 0 ? (
        <div>
          <button
            type="button"
            onClick={onToggleHistory}
            className="flex w-full items-center justify-between rounded-xl bg-muted px-3 py-2 text-[13px] font-bold text-muted-foreground"
          >
            Historique ({resolved.length})
            <ChevronDown
              className={cn(
                "size-4 transition-transform",
                historyOpen ? "rotate-180" : ""
              )}
            />
          </button>
          {historyOpen ? (
            <div className="mt-2 flex flex-col gap-3">
              {resolved.map((item) => (
                <CardComponent key={item.id} request={item} />
              ))}
              {hasMore ? (
                <button
                  type="button"
                  onClick={onLoadMore}
                  disabled={isLoadingMore}
                  className="rounded-xl border border-dashed border-border py-2 text-[13px] font-bold text-muted-foreground disabled:opacity-60"
                >
                  {isLoadingMore ? "Chargement..." : "Charger plus"}
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </>
  )
}
