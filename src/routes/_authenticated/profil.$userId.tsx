import * as React from "react"
import { createFileRoute, Navigate, useParams } from "@tanstack/react-router"

import { StatCard } from "@/components/home/stat-card"
import { ProfileHeader } from "@/components/profile/profile-header"
import { ReportUserDialog } from "@/components/shared/report-user-dialog"
import { useAuth } from "@/context/auth-context"
import { getApiClient } from "@/lib/api"
import type { PublicProfile } from "@/lib/types"

export const Route = createFileRoute("/_authenticated/profil/$userId")({
  staticData: { title: "Profil" },
  component: PublicProfileScreen,
})

function PublicProfileScreen() {
  const { userId } = useParams({ from: "/_authenticated/profil/$userId" })
  const { user, token } = useAuth()
  const [profile, setProfile] = React.useState<PublicProfile | null>(null)
  const [isPending, startTransition] = React.useTransition()

  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    startTransition(async () => {
      const next = await getApiClient().getUserProfile(token, userId)
      if (!cancelled) setProfile(next)
    })
    return () => {
      cancelled = true
    }
  }, [token, userId, startTransition])

  // Visiting your own id here (e.g. a stale link) shows the existing
  // self-view instead — no "Signaler" button makes sense on your own
  // profile, and that screen already has richer stats (character/job
  // counts, strikes) this public view deliberately omits.
  if (user && userId === user.id) {
    return <Navigate to="/profil" />
  }

  if (isPending || !profile) {
    return (
      <p className="pt-4 text-center text-[13px] text-muted-foreground">
        Chargement du profil...
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-4 pt-1">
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
