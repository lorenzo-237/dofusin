import { useHelpRequestWizard } from "@/components/help-requests/wizard/help-request-wizard-context"
import { WizardShell } from "@/components/help-requests/wizard/wizard-shell"
import { ClassSelect } from "@/components/shared/class-select"
import { LevelRangeInput } from "@/components/shared/level-range-input"
import { ServerSelect } from "@/components/shared/server-select"

/** Step 1 (Personnage) — same criteria as the classic Recherche filters. */
export function StepCharacterCriteria() {
  const { server, setServer, targetClass, setTargetClass, targetMinLevel, setTargetMinLevel } =
    useHelpRequestWizard()

  return (
    <WizardShell title="Critères" stepNumber={1} totalSteps={4} primaryLabel="Suivant">
      <ServerSelect
        value={server}
        onValueChange={setServer}
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      <ClassSelect
        value={targetClass}
        onValueChange={setTargetClass}
        includeAllOption
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      <LevelRangeInput
        value={targetMinLevel}
        onChange={setTargetMinLevel}
        placeholder="Niveau min (optionnel)"
        ariaLabel="Niveau min"
        inputClassName="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
    </WizardShell>
  )
}
