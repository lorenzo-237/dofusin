import { useHelpRequestWizard } from "@/components/help-requests/wizard/help-request-wizard-context"
import { WizardShell } from "@/components/help-requests/wizard/wizard-shell"
import { TagPickerDialog } from "@/components/shared/tag-picker-dialog"
import { AVAILABILITY_PURPOSES, tagGroup } from "@/lib/game-data"
import { cn } from "@/lib/utils"

/**
 * Step 2 (Personnage) — motif doubles as the notification filter (only
 * helpers with a matching purpose in their own dispo get notified, see
 * docs/availability-and-search.md côté dofusin-api). The single chosen tag
 * replaces the old free-text field entirely — both the "why" shown in
 * history and part of the notification filter.
 */
export function StepCharacterMotif() {
  const { motifCategory, setMotifCategory, targetTags, setTargetTags } =
    useHelpRequestWizard()

  return (
    <WizardShell
      title="Motif de la demande"
      stepNumber={2}
      totalSteps={4}
      primaryLabel="Suivant"
    >
      <div className="flex flex-wrap gap-1.5">
        {AVAILABILITY_PURPOSES.map((category) => {
          const isSelected = motifCategory === category.value
          return (
            <button
              key={category.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                setMotifCategory(category.value)
                setTargetTags([])
              }}
              className={cn(
                "rounded-xl border px-2.5 py-1.5 text-[13px] font-bold transition-colors",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted text-muted-foreground"
              )}
            >
              {category.label}
            </button>
          )
        })}
      </div>
      <TagPickerDialog
        group={tagGroup(motifCategory)}
        value={targetTags}
        singleSelect
        triggerLabel={
          targetTags.length > 0
            ? `Tag : ${targetTags[0]}`
            : "Choisir un tag (ex : Bouftou Royal)"
        }
        onValueChange={setTargetTags}
      />
    </WizardShell>
  )
}
