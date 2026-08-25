import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"
import type { HelpRequestAcceptanceStatus, HelpRequestStatus } from "@/lib/types"

// Covers both the parent request's own status (OPEN/EXPIRED) and a single
// acceptance's status (ACCEPTED/VALIDATED/DISPUTED) — the two unions don't
// overlap, together they're exactly the 5 labels below.
type AnyStatus = HelpRequestStatus | HelpRequestAcceptanceStatus

const STATUS_LABELS: Record<AnyStatus, string> = {
  OPEN: "En attente",
  ACCEPTED: "Accepté",
  VALIDATED: "Validé",
  DISPUTED: "Litige",
  EXPIRED: "Expirée",
}

const STATUS_CLASSES: Record<AnyStatus, string> = {
  OPEN: "bg-muted text-muted-foreground",
  ACCEPTED: "bg-accent/15 text-accent",
  VALIDATED: "bg-primary/15 text-primary",
  DISPUTED: "bg-destructive/15 text-destructive",
  EXPIRED: "bg-muted text-muted-foreground",
}

export function HelpRequestStatusBadge({ status }: { status: AnyStatus }) {
  return (
    <Badge
      className={cn(
        "h-5 shrink-0 rounded-full px-2 text-[11px] font-bold",
        STATUS_CLASSES[status]
      )}
    >
      {STATUS_LABELS[status]}
    </Badge>
  )
}
