import * as React from "react"
import { useNavigate } from "@tanstack/react-router"

import { BrandHeader } from "@/components/auth/brand-header"
import { RegisterCharacterForm } from "@/components/auth/register-character-form"
import { MultiCategoryPicker } from "@/components/shared/multi-category-picker"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api"
import { GAME_OPTIONS, type ServerCategory } from "@/lib/game-data"
import { setSelectedGames } from "@/lib/selected-games-store"
import type { CharacterInput } from "@/lib/types"

type OnboardingScreen = "games" | "character"

/**
 * Shown right after a Discord account's very first login, when it doesn't
 * have a single character yet (see the redirect in
 * routes/_authenticated.tsx) — Discord replaced the old two-step
 * register flow, but the cahier des charges still requires a first
 * character before using the rest of the app. Two screens now: which games
 * the player plays (so every server picker downstream — starting with the
 * character form right below — only shows what's relevant, see
 * selected-games-store.ts), then the existing character form. Plain local
 * state, not a Context — only 2 screens, both fully local to this component.
 * Pre-checks "Dofus" only (not getSelectedGames()'s all-3 fallback used
 * elsewhere for accounts that predate this feature) — it's the flagship
 * edition and by far the most common one, per the cahier des charges.
 */
export function OnboardingForm() {
  const { createCharacter } = useAuth()
  const navigate = useNavigate()
  const [screen, setScreen] = React.useState<OnboardingScreen>("games")
  const [games, setGames] = React.useState<ServerCategory[]>(["Dofus"])
  const [error, setError] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleSubmit = async (character: CharacterInput) => {
    setError("")
    setIsSubmitting(true)
    try {
      await createCharacter(character)
      await navigate({ to: "/" })
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Une erreur est survenue.")
    } finally {
      setIsSubmitting(false)
    }
  }

  if (screen === "games") {
    return (
      <div className="flex flex-1 flex-col justify-center overflow-y-auto px-6.5 pt-6 pb-10">
        <BrandHeader />
        <h2 className="mb-1 font-heading text-[22px] font-bold">
          À quoi tu joues ?
        </h2>
        <p className="mb-4.5 text-[13px] text-muted-foreground">
          Pour ne te montrer que les serveurs qui te concernent. Modifiable
          plus tard dans Paramètres.
        </p>
        <MultiCategoryPicker
          options={GAME_OPTIONS}
          value={games}
          onValueChange={(next) => {
            // At least one is required — block deselecting the last one,
            // same guard used everywhere else in this codebase for
            // min-1-required chip pickers.
            if (next.length === 0) return
            setGames(next)
          }}
          showCheckIcon
          className="mb-6"
        />
        <Button
          onClick={() => {
            setSelectedGames(games)
            setScreen("character")
          }}
          className="h-auto w-full rounded-xl py-3 font-bold"
        >
          Continuer
        </Button>
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col justify-center overflow-y-auto px-6.5 pt-6 pb-10">
      <BrandHeader />
      <h2 className="mb-1 font-heading text-[22px] font-bold">
        Ton premier personnage
      </h2>
      <p className="mb-4.5 text-[13px] text-muted-foreground">
        Obligatoire pour finir l'inscription.
      </p>
      <RegisterCharacterForm
        isSubmitting={isSubmitting}
        submitError={error}
        onSubmit={handleSubmit}
      />
    </div>
  )
}
