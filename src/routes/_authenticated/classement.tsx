import * as React from "react"
import { createFileRoute, Link } from "@tanstack/react-router"
import { UserRound } from "lucide-react"

import { Button } from "@/components/ui/button"
import { useAuth } from "@/context/auth-context"
import { useUserProfileDialog } from "@/context/user-profile-dialog-context"
import { getApiClient } from "@/lib/api"
import type { LeaderboardPage } from "@/lib/types"
import { cn } from "@/lib/utils"

export const Route = createFileRoute("/_authenticated/classement")({
  staticData: { title: "Classement" },
  component: ClassementScreen,
})

const EMPTY_PAGE: LeaderboardPage = {
  items: [],
  page: 1,
  pageSize: 100,
  total: 0,
  totalPages: 1,
}

function ClassementScreen() {
  const { user, token } = useAuth()
  const { openUserProfile } = useUserProfileDialog()
  const [page, setPage] = React.useState(1)
  const [leaderboard, setLeaderboard] = React.useState<LeaderboardPage>(EMPTY_PAGE)
  const [isPending, startTransition] = React.useTransition()

  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    startTransition(async () => {
      const next = await getApiClient().getLeaderboard(token, page)
      if (!cancelled) setLeaderboard(next)
    })
    return () => {
      cancelled = true
    }
  }, [token, page, startTransition])

  if (isPending) {
    return (
      <p className="pt-4 text-center text-[13px] text-muted-foreground">
        Chargement du classement...
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2 pt-1">
      {leaderboard.items.map((entry, index) => {
        const isSelf = entry.id === user?.id
        const rowClassName = cn(
          "flex w-full items-center gap-3 rounded-2xl border px-4 py-3 text-left transition-colors hover:border-primary/60",
          isSelf ? "border-primary bg-primary/5" : "border-border bg-card"
        )
        const content = (
          <>
            <span className="w-8 shrink-0 text-center font-heading text-sm font-bold text-muted-foreground">
              {(leaderboard.page - 1) * leaderboard.pageSize + index + 1}
            </span>

            {entry.avatarUrl ? (
              <img
                src={entry.avatarUrl}
                alt={entry.username}
                className="size-10 shrink-0 rounded-full object-cover"
              />
            ) : (
              <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
                <UserRound className="size-5" />
              </div>
            )}

            <div className="flex flex-col">
              <span className="text-sm font-bold text-foreground">
                {entry.username}
              </span>
              <span className="text-[13px] text-muted-foreground">
                {entry.xp} xp
              </span>
            </div>
          </>
        )

        return isSelf ? (
          <Link key={entry.id} to="/profil" className={rowClassName}>
            {content}
          </Link>
        ) : (
          <button
            key={entry.id}
            type="button"
            onClick={() => openUserProfile(entry.id)}
            className={rowClassName}
          >
            {content}
          </button>
        )
      })}

      {leaderboard.totalPages > 1 ? (
        <div className="mt-2 flex items-center justify-between gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={leaderboard.page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="h-auto rounded-xl py-2 text-xs font-bold"
          >
            Précédent
          </Button>
          <span className="text-[13px] text-muted-foreground">
            Page {leaderboard.page} / {leaderboard.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={leaderboard.page >= leaderboard.totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="h-auto rounded-xl py-2 text-xs font-bold"
          >
            Suivant
          </Button>
        </div>
      ) : null}
    </div>
  )
}
