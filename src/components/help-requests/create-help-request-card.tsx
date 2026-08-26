import {
  HelpRequestWizardProvider,
  useHelpRequestWizard,
} from "@/components/help-requests/wizard/help-request-wizard-context"
import { StepCharacterContact } from "@/components/help-requests/wizard/step-character-contact"
import { StepCharacterCriteria } from "@/components/help-requests/wizard/step-character-criteria"
import { StepCharacterMotif } from "@/components/help-requests/wizard/step-character-motif"
import { StepCharacterSlotsPrice } from "@/components/help-requests/wizard/step-character-slots-price"
import { StepJobCriteria } from "@/components/help-requests/wizard/step-job-criteria"
import { StepTargetType } from "@/components/help-requests/wizard/step-target-type"

/**
 * "Demander" tab — the smart-search-and-notify form: same criteria as the
 * classic Recherche filters (server + optional class, or server + job), but
 * instead of just listing who's available, it broadcasts a HelpRequest live
 * to every matching account currently marked available (see
 * docs/help-requests.md in dofusin-api). Also requires picking one of the
 * requester's own characters on that server — whoever accepts needs to know
 * who to whisper in-game, and there's otherwise no way to know.
 *
 * Guided step-by-step (see wizard/help-request-wizard-context.tsx for the
 * shared state/navigation): Personnage walks through 4 screens (critères →
 * motif → places/prix → contact+confirmation), Métier fits on a single one
 * — this component itself only wires the provider to the current step.
 */
export function CreateHelpRequestCard() {
  return (
    <HelpRequestWizardProvider>
      <WizardSteps />
    </HelpRequestWizardProvider>
  )
}

function WizardSteps() {
  const { step } = useHelpRequestWizard()

  switch (step) {
    case "type":
      return <StepTargetType />
    case "character-criteria":
      return <StepCharacterCriteria />
    case "character-motif":
      return <StepCharacterMotif />
    case "character-slots":
      return <StepCharacterSlotsPrice />
    case "character-contact":
      return <StepCharacterContact />
    case "job-criteria":
      return <StepJobCriteria />
  }
}
