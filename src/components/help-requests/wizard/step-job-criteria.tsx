import { Megaphone } from "lucide-react"

import { useHelpRequestWizard } from "@/components/help-requests/wizard/help-request-wizard-context"
import { WizardShell } from "@/components/help-requests/wizard/wizard-shell"
import { CharacterSelect } from "@/components/shared/character-select"
import { JobSelect } from "@/components/shared/job-select"
import { LevelRangeInput } from "@/components/shared/level-range-input"
import { ServerSelect } from "@/components/shared/server-select"
import { useAuth } from "@/context/auth-context"

/**
 * Only screen of the Métier path — much simpler than Personnage's 4 steps:
 * a job request is just "who has this job available", no motif/tags/slots
 * concept to walk through (see HelpRequestInput's job branch).
 */
export function StepJobCriteria() {
  const { characters } = useAuth()
  const {
    server,
    setServer,
    targetJob,
    setTargetJob,
    targetMinLevel,
    setTargetMinLevel,
    requesterCharacterId,
    setRequesterCharacterId,
  } = useHelpRequestWizard()

  const serverCharacters = characters.filter((c) => c.server === server)

  return (
    <WizardShell
      title="Rechercher un métier"
      primaryLabel="Envoyer"
      primaryIcon={Megaphone}
    >
      <ServerSelect
        value={server}
        onValueChange={setServer}
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      <JobSelect
        value={targetJob}
        onValueChange={setTargetJob}
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      <LevelRangeInput
        value={targetMinLevel}
        onChange={setTargetMinLevel}
        placeholder="Niveau min (optionnel)"
        ariaLabel="Niveau min"
        inputClassName="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      {serverCharacters.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-muted-foreground">
            Qui contacter si quelqu'un répond ?
          </span>
          <CharacterSelect
            value={requesterCharacterId}
            onValueChange={setRequesterCharacterId}
            characters={serverCharacters}
            className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
          />
        </div>
      ) : null}
    </WizardShell>
  )
}
