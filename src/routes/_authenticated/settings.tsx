import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { toast } from "sonner"

import { MultiCategoryPicker } from "@/components/shared/multi-category-picker"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/context/auth-context"
import { ApiError } from "@/lib/api/api-client"
import { getApiClient } from "@/lib/api"
import { GAME_OPTIONS, type ServerCategory } from "@/lib/game-data"
import { getSelectedGames, setSelectedGames } from "@/lib/selected-games-store"
import {
  getMinimizeBehavior,
  setMinimizeBehavior,
  type MinimizeBehavior,
} from "@/lib/settings-store"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_authenticated/settings")({
  staticData: { title: "Paramètres" },
  component: SettingsScreen,
})

const MINIMIZE_OPTIONS: {
  value: MinimizeBehavior
  label: string
  description: string
}[] = [
  {
    value: "taskbar",
    label: "Barre des tâches",
    description:
      "Le bouton réduire minimise la fenêtre normalement — elle reste visible dans la barre des tâches.",
  },
  {
    value: "tray",
    label: "Icônes système (tray)",
    description:
      "Le bouton réduire cache complètement la fenêtre. Pour la retrouver, clique sur l'icône DofusIn dans la zone de notification.",
  },
]

function SettingsScreen() {
  const { token } = useAuth()
  const [behavior, setBehavior] = React.useState<MinimizeBehavior>(() =>
    getMinimizeBehavior()
  )
  const [games, setGames] = React.useState(() => getSelectedGames())
  const [feedbackMessage, setFeedbackMessage] = React.useState("")
  const [isSending, setIsSending] = React.useState(false)

  const handleChange = (value: MinimizeBehavior) => {
    setBehavior(value)
    setMinimizeBehavior(value)
  }

  const handleGamesChange = (next: ServerCategory[]) => {
    // At least one game must stay selected — same guard as onboarding's
    // games picker (selected-games-store.ts).
    if (next.length === 0) return
    setGames(next)
    setSelectedGames(next)
  }

  const handleSendFeedback = async () => {
    if (!token || !feedbackMessage.trim()) return
    setIsSending(true)
    try {
      await getApiClient().sendFeedback(token, feedbackMessage.trim())
      toast.success("Merci, ton message a été envoyé !")
      setFeedbackMessage("")
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Impossible d'envoyer le message, réessaie."
      )
    } finally {
      setIsSending(false)
    }
  }

  return (
    <div className="pt-1">
      <div className="mb-2.5 font-heading text-[15px] font-bold">
        Mes jeux
      </div>
      <p className="mb-2.5 text-[13px] text-muted-foreground">
        Filtre les serveurs proposés partout dans l'app. Au moins un jeu doit
        rester sélectionné.
      </p>
      <MultiCategoryPicker
        options={GAME_OPTIONS}
        value={games}
        onValueChange={handleGamesChange}
        showCheckIcon
        className="mb-6"
      />

      <div className="mb-2.5 font-heading text-[15px] font-bold">
        Bouton réduire
      </div>
      <div className="mb-6 flex flex-col gap-2.5">
        {MINIMIZE_OPTIONS.map((option) => {
          const isSelected = behavior === option.value
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleChange(option.value)}
              className={cn(
                "flex flex-col gap-1 rounded-2xl border px-4 py-3.5 text-left transition-colors",
                isSelected
                  ? "border-primary bg-primary/5"
                  : "border-border bg-card"
              )}
            >
              <span
                className={cn(
                  "text-sm font-bold",
                  isSelected ? "text-primary" : "text-foreground"
                )}
              >
                {option.label}
              </span>
              <span className="text-[13px] text-muted-foreground">
                {option.description}
              </span>
            </button>
          )
        })}
      </div>

      <div className="mb-2.5 font-heading text-[15px] font-bold">
        Nous contacter
      </div>
      <div className="mb-2.5 text-[13px] text-muted-foreground">
        Un bug, une idée, un souci avec un autre joueur ? Écris-nous.
      </div>
      <Textarea
        value={feedbackMessage}
        onChange={(e) => setFeedbackMessage(e.target.value)}
        placeholder="Ton message..."
        className="mb-2.5 min-h-24"
        maxLength={2000}
      />
      <Button
        onClick={handleSendFeedback}
        disabled={isSending || !feedbackMessage.trim()}
        className="h-auto w-full rounded-xl py-3 font-bold"
      >
        Envoyer
      </Button>
    </div>
  )
}
