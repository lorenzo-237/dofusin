import * as React from "react"
import { Check } from "lucide-react"
import { toast } from "sonner"

import { DisputeDialog } from "@/components/help-requests/dispute-dialog"
import { HelpRequestContact } from "@/components/help-requests/help-request-contact"
import { HelpRequestStatusBadge } from "@/components/help-requests/help-request-status-badge"
import { HelpRequestTargetBadge } from "@/components/help-requests/help-request-target-badge"
import { CopyCommandButton } from "@/components/shared/copy-command-button"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api"
import { purposeLabel } from "@/lib/game-data"
import type { HelpRequest, HelpRequestAcceptance } from "@/lib/types"

interface MyHelpRequestCardProps {
  request: HelpRequest
}

/**
 * A HelpRequest I created (requester side). A request can have several
 * accepted helpers (up to request.slots) — each one is its own
 * HelpRequestAcceptance, validated/disputed independently below.
 */
export function MyHelpRequestCard({ request }: MyHelpRequestCardProps) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-1 text-[10px] font-bold tracking-wide text-primary uppercase">
        Ta demande
      </div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <HelpRequestTargetBadge request={request} />
          <span className="text-xs text-muted-foreground">
            {request.server}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Badge
            variant="secondary"
            className="h-5 rounded-full px-2 text-[11px] font-bold"
          >
            {request.slots - request.slotsRemaining}/{request.slots} places
          </Badge>
          <HelpRequestStatusBadge status={request.status} />
        </div>
      </div>
      {request.motifCategory ? (
        <div className="mb-2 text-[11px] text-muted-foreground">
          {purposeLabel(request.motifCategory)} · {request.motifName}
        </div>
      ) : null}

      {request.acceptances.length > 0 ? (
        <div className="flex flex-col gap-2">
          <HelpRequestContact
            label="Moi"
            characterName={request.requesterCharacterName}
            characterClass={request.requesterCharacterClass}
            characterLevel={request.requesterCharacterLevel}
          />
          {request.acceptances.map((acceptance) => (
            <AcceptanceRow key={acceptance.id} acceptance={acceptance} />
          ))}
        </div>
      ) : null}
    </div>
  )
}

function AcceptanceRow({ acceptance }: { acceptance: HelpRequestAcceptance }) {
  const { validateHelpRequest } = useAuth()
  const [isValidating, setIsValidating] = React.useState(false)

  const handleValidate = async () => {
    setIsValidating(true)
    try {
      await validateHelpRequest(acceptance.id)
      toast.success("Validé ! +1 xp pour vous deux.")
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Une erreur est survenue."
      )
    } finally {
      setIsValidating(false)
    }
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 p-2">
      <HelpRequestContact
        label="Aidant"
        characterName={acceptance.helperCharacterName}
        characterClass={acceptance.helperCharacterClass}
        characterLevel={acceptance.helperCharacterLevel}
        xp={acceptance.helperXp}
        jobName={acceptance.helperJobName}
        jobLevel={acceptance.helperJobLevel}
        userId={acceptance.helperId}
      />

      <div className="flex items-center justify-between gap-2">
        <HelpRequestStatusBadge status={acceptance.status} />
        {acceptance.status === "ACCEPTED" ? (
          <div className="flex gap-2">
            <DisputeDialog acceptanceId={acceptance.id} />
            <Button
              size="sm"
              disabled={isValidating}
              onClick={() => void handleValidate()}
              className="h-auto gap-1 rounded-xl py-2 text-xs font-bold"
            >
              <Check className="size-3.5" />
              Valider
            </Button>
          </div>
        ) : null}
      </div>

      {acceptance.status === "DISPUTED" && acceptance.disputeReason ? (
        <p className="text-[13px] text-destructive">
          Motif : {acceptance.disputeReason}
        </p>
      ) : null}

      {acceptance.helperCharacterName ? (
        <CopyCommandButton characterName={acceptance.helperCharacterName} />
      ) : null}
    </div>
  )
}
