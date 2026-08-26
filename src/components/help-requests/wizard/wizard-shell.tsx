import type { ComponentType, ReactNode } from "react"
import { ChevronLeft } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useHelpRequestWizard } from "@/components/help-requests/wizard/help-request-wizard-context"

interface WizardShellProps {
  title: string
  // Omit on the "type" screen and on the Métier path (a single screen has
  // nothing to count against) — shown as "Étape N/total" otherwise.
  stepNumber?: number
  totalSteps?: number
  primaryLabel: string
  primaryIcon?: ComponentType<{ className?: string }>
  children: ReactNode
}

/**
 * Shared frame for every wizard screen: back button (hidden on "type",
 * nothing to go back to), title + step indicator, the screen's own content,
 * an error line, and one primary button whose label is the only thing each
 * step customizes — the click handler is always `advance()`, so a step
 * component never needs to know whether it's mid-path or the last one.
 */
export function WizardShell({
  title,
  stepNumber,
  totalSteps,
  primaryLabel,
  primaryIcon: PrimaryIcon,
  children,
}: WizardShellProps) {
  const { step, error, isSending, advance, back } = useHelpRequestWizard()

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex items-center gap-2">
        {step !== "type" ? (
          <button
            type="button"
            onClick={back}
            aria-label="Retour"
            className="rounded-lg p-1 text-muted-foreground hover:text-foreground"
          >
            <ChevronLeft className="size-4" />
          </button>
        ) : null}
        <span className="font-heading text-[15px] font-bold">{title}</span>
        {stepNumber && totalSteps ? (
          <span className="ml-auto text-[11px] font-semibold text-muted-foreground">
            Étape {stepNumber}/{totalSteps}
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-3">{children}</div>

      {error ? (
        <p className="text-[13px] font-semibold text-destructive">{error}</p>
      ) : null}

      <Button
        disabled={isSending}
        onClick={advance}
        className="h-auto gap-1.5 rounded-xl py-3 font-heading text-[15px] font-bold"
      >
        {PrimaryIcon ? <PrimaryIcon className="size-4" /> : null}
        {isSending ? "Envoi..." : primaryLabel}
      </Button>
    </div>
  )
}
