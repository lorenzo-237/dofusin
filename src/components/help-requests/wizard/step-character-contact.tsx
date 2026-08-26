import { Megaphone } from "lucide-react"

import { useHelpRequestWizard } from "@/components/help-requests/wizard/help-request-wizard-context"
import { WizardShell } from "@/components/help-requests/wizard/wizard-shell"
import { CharacterSelect } from "@/components/shared/character-select"
import { useAuth } from "@/context/auth-context"
import { purposeLabel } from "@/lib/game-data"

/**
 * Step 4 (Personnage), last one — who to contact, plus a recap of every
 * choice made so far since there's no single screen showing it all
 * anymore. Its "Confirmer et envoyer" button is where the request actually
 * gets sent (see advance() in help-request-wizard-context.tsx).
 */
export function StepCharacterContact() {
  const { characters } = useAuth()
  const {
    server,
    targetClass,
    targetMinLevel,
    motifCategory,
    targetTags,
    slots,
    acceptsPaid,
    maxPrice,
    requesterCharacterId,
    setRequesterCharacterId,
  } = useHelpRequestWizard()

  const serverCharacters = characters.filter((c) => c.server === server)

  return (
    <WizardShell
      title="Contact et confirmation"
      stepNumber={4}
      totalSteps={4}
      primaryLabel="Confirmer et envoyer"
      primaryIcon={Megaphone}
    >
      <div className="flex flex-col gap-1 rounded-xl border border-border/60 bg-muted/50 p-2.5 text-[12px] text-muted-foreground">
        <span>
          {server} · {targetClass || "Toutes classes"}
          {targetMinLevel ? ` · niv. ${targetMinLevel}+` : ""}
        </span>
        <span>
          {purposeLabel(motifCategory)} · {targetTags[0] ?? ""}
        </span>
        <span>
          {slots} place{Number(slots) > 1 ? "s" : ""} ·{" "}
          {acceptsPaid ? `payant jusqu'à ${maxPrice || "?"}` : "gratuit uniquement"}
        </span>
      </div>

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
