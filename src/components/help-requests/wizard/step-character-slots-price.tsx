import {
  MAX_SLOTS,
  useHelpRequestWizard,
} from "@/components/help-requests/wizard/help-request-wizard-context"
import { WizardShell } from "@/components/help-requests/wizard/wizard-shell"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"

/** Step 3 (Personnage) — how many helpers can accept, and whether paid helpers get notified too. */
export function StepCharacterSlotsPrice() {
  const { slots, setSlots, acceptsPaid, setAcceptsPaid, maxPrice, setMaxPrice } =
    useHelpRequestWizard()

  return (
    <WizardShell
      title="Places et prix"
      stepNumber={3}
      totalSteps={4}
      primaryLabel="Suivant"
    >
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-muted-foreground">
          Nombre de places
        </span>
        <Input
          type="number"
          min={1}
          max={MAX_SLOTS}
          value={slots}
          onChange={(event) => setSlots(event.target.value)}
          aria-label="Nombre de places"
          className="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
        />
      </div>

      <div className="flex flex-col gap-1.5 rounded-xl border border-border/60 p-2.5">
        <label className="flex items-center gap-2 text-[13px] font-semibold">
          <Checkbox
            checked={acceptsPaid}
            onCheckedChange={(checked) => setAcceptsPaid(checked === true)}
          />
          J'accepte de payer
        </label>
        {acceptsPaid ? (
          <Input
            type="number"
            min={0}
            value={maxPrice}
            onChange={(event) => setMaxPrice(event.target.value)}
            placeholder="Montant max"
            aria-label="Montant max"
            className="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
          />
        ) : (
          <p className="text-[11px] text-muted-foreground">
            Sans ça, seuls les aidants gratuits sont notifiés.
          </p>
        )}
      </div>
    </WizardShell>
  )
}
