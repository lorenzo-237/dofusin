import { UserRound } from "lucide-react"

interface ProfileHeaderProps {
  username: string
  avatarUrl: string | null
  createdAt: string
}

/**
 * Avatar/pseudo/"membre depuis" block, shared by the current user's own
 * "Profil" screen and another account's public profile — identical
 * everywhere except which account's data feeds it.
 */
export function ProfileHeader({
  username,
  avatarUrl,
  createdAt,
}: ProfileHeaderProps) {
  const memberSince = new Date(createdAt).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "long",
    year: "numeric",
  })

  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-card px-4 py-6">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={username}
          className="size-20 rounded-full object-cover"
        />
      ) : (
        <div className="flex size-20 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <UserRound className="size-9" />
        </div>
      )}
      <span className="font-heading text-lg font-bold text-foreground">
        {username}
      </span>
      <span className="text-[13px] text-muted-foreground">
        Membre depuis le {memberSince}
      </span>
    </div>
  )
}
