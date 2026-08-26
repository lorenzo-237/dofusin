import * as React from "react"
import { Hammer, Megaphone, Users } from "lucide-react"
import { toast } from "sonner"

import { CharacterSelect } from "@/components/shared/character-select"
import { ClassSelect } from "@/components/shared/class-select"
import { JobSelect } from "@/components/shared/job-select"
import { LevelRangeInput } from "@/components/shared/level-range-input"
import { ServerSelect } from "@/components/shared/server-select"
import { TagPickerDialog } from "@/components/shared/tag-picker-dialog"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api"
import { AVAILABILITY_PURPOSES, tagGroup } from "@/lib/game-data"
import {
  getLastJob,
  getLastServer,
  setLastJob,
  setLastServer,
} from "@/lib/last-selection-store"
import type { HelpRequestMotifCategory } from "@/lib/types"
import { cn } from "@/lib/utils"

const MAX_SLOTS = 8

type TargetType = "character" | "job"

const TARGET_TYPES: {
  value: TargetType
  label: string
  icon: typeof Users
}[] = [
  { value: "character", label: "Personnage", icon: Users },
  { value: "job", label: "Métier", icon: Hammer },
]

/**
 * "Demander" tab — the smart-search-and-notify form: same criteria as the
 * classic Recherche filters (server + optional class, or server + job), but
 * instead of just listing who's available, it broadcasts a HelpRequest live
 * to every matching account currently marked available (see
 * docs/help-requests.md in dofusin-api). Also requires picking one of the
 * requester's own characters on that server — whoever accepts needs to know
 * who to whisper in-game, and there's otherwise no way to know.
 */
export function CreateHelpRequestCard() {
  const { characters, createHelpRequest } = useAuth()
  const [targetType, setTargetType] = React.useState<TargetType>("character")
  const [server, setServer] = React.useState(getLastServer())
  const [targetClass, setTargetClass] = React.useState("")
  const [targetJob, setTargetJob] = React.useState(getLastJob())
  const [targetMinLevel, setTargetMinLevel] = React.useState("")
  const [requesterCharacterId, setRequesterCharacterId] = React.useState(
    () => characters.find((c) => c.server === getLastServer())?.id ?? ""
  )
  // Both motif/tags and slots are character-only (see HelpRequestInput) —
  // a job request is just "who has this job available", nothing to
  // filter/describe beyond targetJob itself.
  const [motifCategory, setMotifCategory] =
    React.useState<HelpRequestMotifCategory>("quete")
  const [slots, setSlots] = React.useState("1")
  // Only meaningful for targetType "character" (see HelpRequestInput) — who
  // to notify by purpose is motifCategory itself (the server always uses
  // [motifCategory], no separate picker); this only controls price:
  // acceptsPaid off (the default) means only free helpers get notified.
  const [acceptsPaid, setAcceptsPaid] = React.useState(false)
  const [maxPrice, setMaxPrice] = React.useState("")
  // Exactly one — replaces the old free-text motif name entirely: the
  // chosen tag doubles as both the notification filter and the request's
  // "why" label shown in history (see HelpRequestInput.targetTags).
  const [targetTags, setTargetTags] = React.useState<string[]>([])
  const [isSending, setIsSending] = React.useState(false)
  const [error, setError] = React.useState("")

  const serverCharacters = characters.filter((c) => c.server === server)

  // Reset the pick whenever the server changes so it can't silently keep
  // pointing at a character from the previous server.
  const handleServerChange = (next: string) => {
    setServer(next)
    setLastServer(next)
    const firstOnServer = characters.find((c) => c.server === next)
    setRequesterCharacterId(firstOnServer?.id ?? "")
  }

  const handleJobChange = (next: string) => {
    setTargetJob(next)
    setLastJob(next)
  }

  const handleSubmit = async () => {
    if (!requesterCharacterId) return

    let parsedMinLevel: number | null = null
    if (targetMinLevel.trim()) {
      parsedMinLevel = Number(targetMinLevel.trim())
      if (
        !Number.isInteger(parsedMinLevel) ||
        parsedMinLevel < 1 ||
        parsedMinLevel > 200
      ) {
        setError("Le niveau minimum doit être un nombre entier entre 1 et 200.")
        return
      }
    }

    let parsedSlots = 1
    if (targetType === "character") {
      if (targetTags.length !== 1) {
        setError("Choisis un tag pour préciser ta demande (ex : Bouftou Royal).")
        return
      }
      parsedSlots = Number(slots.trim())
      if (
        !Number.isInteger(parsedSlots) ||
        parsedSlots < 1 ||
        parsedSlots > MAX_SLOTS
      ) {
        setError(`Le nombre de places doit être un nombre entier entre 1 et ${MAX_SLOTS}.`)
        return
      }
    }

    let parsedMaxPrice: number | null = null
    if (targetType === "character" && acceptsPaid) {
      parsedMaxPrice = Number(maxPrice.trim())
      if (!Number.isInteger(parsedMaxPrice) || parsedMaxPrice < 0) {
        setError("Le montant max doit être un nombre entier positif.")
        return
      }
    }

    setError("")
    setIsSending(true)
    try {
      await createHelpRequest(
        targetType === "character"
          ? {
              targetType,
              server,
              targetClass: targetClass || null,
              targetMinLevel: parsedMinLevel,
              requesterCharacterId,
              motifCategory,
              targetTags: [targetTags[0]],
              slots: parsedSlots,
              targetMaxPrice: parsedMaxPrice,
            }
          : {
              targetType,
              server,
              targetJob,
              targetMinLevel: parsedMinLevel,
              requesterCharacterId,
            }
      )
      toast.success("Demande envoyée à tous les aidants disponibles !")
      setTargetClass("")
      setTargetMinLevel("")
      setSlots("1")
      setAcceptsPaid(false)
      setMaxPrice("")
      setTargetTags([])
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Impossible d'envoyer la demande, réessaie."
      )
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex gap-1.5 rounded-xl bg-muted p-1">
        {TARGET_TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            aria-pressed={targetType === type.value}
            onClick={() => setTargetType(type.value)}
            className={cn(
              "flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5 text-[13px] font-bold transition-colors",
              targetType === type.value
                ? "bg-background text-foreground shadow-sm"
                : "text-muted-foreground"
            )}
          >
            <type.icon className="size-4 opacity-70" />
            {type.label}
          </button>
        ))}
      </div>

      <ServerSelect
        value={server}
        onValueChange={handleServerChange}
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />

      {targetType === "character" ? (
        <ClassSelect
          value={targetClass}
          onValueChange={setTargetClass}
          includeAllOption
          className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
        />
      ) : (
        <JobSelect
          value={targetJob}
          onValueChange={handleJobChange}
          className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
        />
      )}

      <LevelRangeInput
        value={targetMinLevel}
        onChange={setTargetMinLevel}
        placeholder="Niveau min (optionnel)"
        ariaLabel="Niveau min"
        inputClassName="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />

      {targetType === "character" ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-[13px] font-semibold text-muted-foreground">
            Motif de la demande
          </span>
          {/* Doubles as the notification filter — only helpers with a
              matching purpose in their own dispo get notified, see
              docs/availability-and-search.md côté dofusin-api. */}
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
          {/* The single chosen tag replaces the old free-text field — it's
              both the "why" shown in history and the notification filter. */}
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
        </div>
      ) : null}

      {targetType === "character" ? (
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
      ) : null}

      {targetType === "character" ? (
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
      ) : null}

      {error ? (
        <p className="text-[13px] font-semibold text-destructive">{error}</p>
      ) : null}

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

      <Button
        disabled={isSending || !requesterCharacterId}
        onClick={() => void handleSubmit()}
        className="h-auto gap-1.5 rounded-xl py-3 font-heading text-[15px] font-bold"
      >
        <Megaphone className="size-4" />
        {isSending ? "Envoi..." : "Notifier tout le monde"}
      </Button>
    </div>
  )
}
