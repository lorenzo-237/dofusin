/* eslint-disable react-refresh/only-export-components -- mirrors
   auth-context.tsx: this file exports the provider component alongside
   MAX_SLOTS/useHelpRequestWizard, same as AuthProvider/useAuth. */
import * as React from "react"
import { toast } from "sonner"

import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api"
import {
  getLastCriteria,
  setLastCriteria,
} from "@/lib/help-request-wizard-store"
import { getLastJob, getLastServer, setLastJob, setLastServer } from "@/lib/last-selection-store"
import type { HelpRequestInput, HelpRequestMotifCategory } from "@/lib/types"

export const MAX_SLOTS = 8

export type TargetType = "character" | "job"

// Personnage: type -> criteria -> motif -> slots -> contact (+ submit).
// Métier: type -> criteria (+ contact + submit, all on one screen) — see
// docs on WizardShell for why the two paths have such different lengths.
export type HelpRequestWizardStep =
  | "type"
  | "character-criteria"
  | "character-motif"
  | "character-slots"
  | "character-contact"
  | "job-criteria"

interface HelpRequestWizardContextValue {
  step: HelpRequestWizardStep
  error: string
  isSending: boolean

  targetType: TargetType | null
  // Picks the path AND jumps straight to its first step — the type choice
  // itself isn't a field you "confirm" with a separate button.
  chooseType: (type: TargetType) => void

  // Step 1 fields — shared shape between both paths (see
  // help-request-wizard-store.ts for why these are the ones remembered
  // across requests).
  server: string
  setServer: (value: string) => void
  targetClass: string
  setTargetClass: (value: string) => void
  targetJob: string
  setTargetJob: (value: string) => void
  targetMinLevel: string
  setTargetMinLevel: (value: string) => void

  // Personnage-only fields (steps 2-4).
  motifCategory: HelpRequestMotifCategory
  setMotifCategory: (value: HelpRequestMotifCategory) => void
  targetTags: string[]
  setTargetTags: (value: string[]) => void
  slots: string
  setSlots: (value: string) => void
  acceptsPaid: boolean
  setAcceptsPaid: (value: boolean) => void
  maxPrice: string
  setMaxPrice: (value: string) => void

  // Contact — both paths need it, only asked on the final screen of each.
  requesterCharacterId: string
  setRequesterCharacterId: (value: string) => void

  // Validates whatever the current step is responsible for; on success
  // either moves to the next step, or — on the last step of a path —
  // submits the request. Every step's "Suivant"/"Envoyer" button just
  // calls this, see wizard-shell.tsx.
  advance: () => void
  // Previous step in the current path, or back to "type" from a path's
  // first step. No-op on "type" itself.
  back: () => void
}

const HelpRequestWizardContext = React.createContext<
  HelpRequestWizardContextValue | undefined
>(undefined)

function parseMinLevel(raw: string): { value: number | null; error: string | null } {
  if (!raw.trim()) return { value: null, error: null }
  const parsed = Number(raw.trim())
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 200) {
    return {
      value: null,
      error: "Le niveau minimum doit être un nombre entier entre 1 et 200.",
    }
  }
  return { value: parsed, error: null }
}

export function HelpRequestWizardProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const { characters, createHelpRequest } = useAuth()

  const [step, setStep] = React.useState<HelpRequestWizardStep>("type")
  const [error, setError] = React.useState("")
  const [isSending, setIsSending] = React.useState(false)
  const [targetType, setTargetType] = React.useState<TargetType | null>(null)

  const [server, setServerRaw] = React.useState(getLastServer())
  const [targetClass, setTargetClass] = React.useState("")
  const [targetJob, setTargetJobRaw] = React.useState(getLastJob())
  const [targetMinLevel, setTargetMinLevel] = React.useState("")

  const [motifCategory, setMotifCategory] =
    React.useState<HelpRequestMotifCategory>("quete")
  const [targetTags, setTargetTags] = React.useState<string[]>([])
  const [slots, setSlots] = React.useState("1")
  const [acceptsPaid, setAcceptsPaid] = React.useState(false)
  const [maxPrice, setMaxPrice] = React.useState("")

  const [requesterCharacterId, setRequesterCharacterId] = React.useState(
    () => characters.find((c) => c.server === getLastServer())?.id ?? ""
  )

  // Changing the server can't silently keep pointing at a character from
  // the previous one.
  const setServer = (next: string) => {
    setServerRaw(next)
    setLastServer(next)
    const firstOnServer = characters.find((c) => c.server === next)
    setRequesterCharacterId(firstOnServer?.id ?? "")
  }

  const setTargetJob = (next: string) => {
    setTargetJobRaw(next)
    setLastJob(next)
  }

  const chooseType = (type: TargetType) => {
    setTargetType(type)
    const last = getLastCriteria(type)
    if (last) {
      setServer(last.server)
      setTargetClass(last.targetClass)
      setTargetJobRaw(last.targetJob)
      setTargetMinLevel(last.targetMinLevel)
    }
    setError("")
    setStep(type === "character" ? "character-criteria" : "job-criteria")
  }

  const saveCriteria = (type: TargetType) => {
    setLastCriteria(type, { server, targetClass, targetJob, targetMinLevel })
  }

  const resetAfterSubmit = (type: TargetType) => {
    setTargetMinLevel("")
    setMotifCategory("quete")
    setTargetTags([])
    setSlots("1")
    setAcceptsPaid(false)
    setMaxPrice("")
    setStep(type === "character" ? "character-criteria" : "job-criteria")
  }

  const submit = async (type: TargetType, input: HelpRequestInput) => {
    setError("")
    setIsSending(true)
    try {
      await createHelpRequest(input)
      toast.success("Demande envoyée à tous les aidants disponibles !")
      saveCriteria(type)
      resetAfterSubmit(type)
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Impossible d'envoyer la demande, réessaie."
      )
    } finally {
      setIsSending(false)
    }
  }

  const advance = () => {
    switch (step) {
      case "type":
        return // chooseType() drives this transition instead

      case "character-criteria": {
        const { error: minLevelError } = parseMinLevel(targetMinLevel)
        if (minLevelError) {
          setError(minLevelError)
          return
        }
        setError("")
        setStep("character-motif")
        return
      }

      case "character-motif": {
        if (targetTags.length !== 1) {
          setError("Précise ta demande en choisissant une option (ex : Bouftou Royal).")
          return
        }
        setError("")
        setStep("character-slots")
        return
      }

      case "character-slots": {
        const parsedSlots = Number(slots.trim())
        if (!Number.isInteger(parsedSlots) || parsedSlots < 1 || parsedSlots > MAX_SLOTS) {
          setError(`Le nombre de places doit être un nombre entier entre 1 et ${MAX_SLOTS}.`)
          return
        }
        if (acceptsPaid) {
          const parsedMaxPrice = Number(maxPrice.trim())
          if (!Number.isInteger(parsedMaxPrice) || parsedMaxPrice < 0) {
            setError("Le montant max doit être un nombre entier positif.")
            return
          }
        }
        setError("")
        setStep("character-contact")
        return
      }

      case "character-contact": {
        if (!requesterCharacterId) {
          setError("Choisis un personnage à contacter.")
          return
        }
        const { value: parsedMinLevel } = parseMinLevel(targetMinLevel)
        const parsedSlots = Number(slots.trim())
        const parsedMaxPrice = acceptsPaid ? Number(maxPrice.trim()) : null
        void submit("character", {
          targetType: "character",
          server,
          targetClass: targetClass || null,
          targetMinLevel: parsedMinLevel,
          requesterCharacterId,
          motifCategory,
          targetTags: [targetTags[0]],
          slots: parsedSlots,
          targetMaxPrice: parsedMaxPrice,
        })
        return
      }

      case "job-criteria": {
        const { error: minLevelError, value: parsedMinLevel } = parseMinLevel(targetMinLevel)
        if (minLevelError) {
          setError(minLevelError)
          return
        }
        if (!requesterCharacterId) {
          setError("Choisis un personnage à contacter.")
          return
        }
        void submit("job", {
          targetType: "job",
          server,
          targetJob,
          targetMinLevel: parsedMinLevel,
          requesterCharacterId,
        })
        return
      }
    }
  }

  const back = () => {
    setError("")
    switch (step) {
      case "type":
        return
      case "character-criteria":
      case "job-criteria":
        setStep("type")
        return
      case "character-motif":
        setStep("character-criteria")
        return
      case "character-slots":
        setStep("character-motif")
        return
      case "character-contact":
        setStep("character-slots")
        return
    }
  }

  // Not memoized (unlike auth-context.tsx's top-level value, which wraps
  // every action in useCallback first): those actions close over
  // `characters`, and memoizing on top of unmemoized closures would risk
  // serving a stale `characters` snapshot to consumers whenever it changes
  // without any of the wizard's own fields changing alongside it. This
  // provider only wraps a small subtree (the wizard itself), so the
  // simplicity of a plain object outweighs the memoization win here.
  const value: HelpRequestWizardContextValue = {
    step,
    error,
    isSending,
    targetType,
    chooseType,
    server,
    setServer,
    targetClass,
    setTargetClass,
    targetJob,
    setTargetJob,
    targetMinLevel,
    setTargetMinLevel,
    motifCategory,
    setMotifCategory,
    targetTags,
    setTargetTags,
    slots,
    setSlots,
    acceptsPaid,
    setAcceptsPaid,
    maxPrice,
    setMaxPrice,
    requesterCharacterId,
    setRequesterCharacterId,
    advance,
    back,
  }

  return (
    <HelpRequestWizardContext.Provider value={value}>
      {children}
    </HelpRequestWizardContext.Provider>
  )
}

export function useHelpRequestWizard(): HelpRequestWizardContextValue {
  const context = React.useContext(HelpRequestWizardContext)
  if (context === undefined) {
    throw new Error(
      "useHelpRequestWizard must be used within a HelpRequestWizardProvider"
    )
  }
  return context
}
