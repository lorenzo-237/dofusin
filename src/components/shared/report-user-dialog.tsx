import * as React from "react"
import { Flag } from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/context/auth-context"
import { ApiError, getApiClient } from "@/lib/api"

interface ReportUserDialogProps {
  targetUserId: string
  targetUsername: string
}

/**
 * "Signaler" button, only ever shown on another account's public profile
 * (see routes/_authenticated/profil.$userId.tsx) — writes to a dedicated
 * Report row (dofusin-api's routes/reports.ts), distinct from the generic
 * Feedback form. Same shape as DisputeDialog (the closest existing
 * precedent: reason textarea + toast + ApiError handling) — but calls
 * getApiClient() directly rather than going through useAuth(), same as
 * sendFeedback in settings.tsx: nothing in AuthContext's state needs
 * updating afterward, unlike disputeHelpRequest which patches a tracked
 * list.
 */
export function ReportUserDialog({
  targetUserId,
  targetUsername,
}: ReportUserDialogProps) {
  const { token } = useAuth()
  const [open, setOpen] = React.useState(false)
  const [message, setMessage] = React.useState("")
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) setMessage("")
  }

  const handleSubmit = async () => {
    const trimmed = message.trim()
    if (!trimmed || !token) return
    setIsSubmitting(true)
    try {
      await getApiClient().reportUser(token, targetUserId, trimmed)
      toast.success("Signalement envoyé.")
      setOpen(false)
    } catch (err) {
      toast.error(
        err instanceof ApiError ? err.message : "Une erreur est survenue."
      )
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            className="h-auto gap-1.5 rounded-xl py-3 text-[13px] font-bold text-destructive hover:text-destructive"
          />
        }
      >
        <Flag className="size-3.5" />
        Signaler
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Signaler {targetUsername}</DialogTitle>
          <DialogDescription>
            Décris le problème — ça part directement dans la file de
            modération, sans passer par le formulaire de contact général.
          </DialogDescription>
        </DialogHeader>
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={4}
          className="min-h-28"
          placeholder="Ce qui s'est passé..."
          aria-label="Motif du signalement"
        />
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Annuler
          </DialogClose>
          <Button
            variant="destructive"
            disabled={!message.trim() || isSubmitting}
            onClick={() => void handleSubmit()}
          >
            {isSubmitting ? "..." : "Envoyer le signalement"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
