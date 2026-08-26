import * as React from "react"

import { StatCard } from "@/components/home/stat-card"
import { ProfileHeader } from "@/components/profile/profile-header"
import { ReportUserDialog } from "@/components/shared/report-user-dialog"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { useAuth } from "@/context/auth-context"
import { getApiClient } from "@/lib/api"
import type { PublicProfile } from "@/lib/types"

interface UserProfileDialogProps {
  userId: string | null
  onOpenChange: (open: boolean) => void
}

/**
 * Another account's profile, shown as a modal rather than a route — opening
 * one used to navigate to /profil/$userId, which unmounted whatever screen
 * the user was mid-way through (a half-filled search/dispo form). Rendered
 * once, controlled by UserProfileDialogProvider (see that context) so every
 * "click a name" spot just calls openUserProfile(userId) instead of each
 * owning its own dialog state.
 */
export function UserProfileDialog({
  userId,
  onOpenChange,
}: UserProfileDialogProps) {
  return (
    <Dialog open={userId !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogTitle className="sr-only">Profil</DialogTitle>
        {/* Keyed on userId (same remount-to-reset pattern as CharacterForm's
            key={editingCharacter?.id ?? "new"}) so switching to a different
            user's profile — or reopening after close — always starts from a
            clean "loading" state instead of briefly showing the previous
            profile's data. */}
        {userId ? <UserProfileContent key={userId} userId={userId} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function UserProfileContent({ userId }: { userId: string }) {
  const { token } = useAuth()
  const [profile, setProfile] = React.useState<PublicProfile | null>(null)

  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    void getApiClient()
      .getUserProfile(token, userId)
      .then((next) => {
        if (!cancelled) setProfile(next)
      })
    return () => {
      cancelled = true
    }
  }, [userId, token])

  if (!profile) {
    return (
      <p className="py-4 text-center text-[13px] text-muted-foreground">
        Chargement du profil...
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <ProfileHeader
        username={profile.username}
        avatarUrl={profile.avatarUrl}
        createdAt={profile.createdAt}
      />
      <div className="flex rounded-2xl border border-border bg-card">
        <StatCard label="XP" value={profile.xp} accent="primary" />
        <StatCard label="Rang" value={profile.rank} accent="accent" />
      </div>
      <ReportUserDialog
        targetUserId={profile.id}
        targetUsername={profile.username}
      />
    </div>
  )
}
