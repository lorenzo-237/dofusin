import { ClassIcon } from "@/components/shared/class-avatar"
import { Badge } from "@/components/ui/badge"
import { useUserProfileDialog } from "@/context/user-profile-dialog-context"
import { jobColor } from "@/lib/game-data"

interface HelpRequestContactProps {
  // "Moi" / "Demandeur" / "Aidant" — which side this row represents, so a
  // card showing both at once (which one am I looking at?) isn't ambiguous.
  label: string
  characterName: string | null
  characterClass?: string | null
  characterLevel?: number | null
  // Account xp — same reliability signal shown in search results (see
  // HelperSearchResult.xp). Omitted for "Moi" (no point badging yourself).
  xp?: number | null
  jobName?: string | null
  jobLevel?: number | null
  // The OTHER party's account id — omitted for "Moi" rows (no point linking
  // to your own profile from your own card). When present, the name opens
  // their public profile in a modal (see UserProfileDialog), the only place
  // to reach the "Signaler" button.
  userId?: string
}

/**
 * "Who to whisper in-game" row — shared by MyHelpRequestCard (shows "Moi"
 * + "Aidant") and AcceptedHelpRequestCard (shows "Moi" + "Demandeur"), each
 * rendering it twice, once per side. Class icon instead of a class name,
 * level as a badge — same conventions already used for job results (see
 * JobSearchResultItem).
 */
export function HelpRequestContact({
  label,
  characterName,
  characterClass,
  characterLevel,
  xp,
  jobName,
  jobLevel,
  userId,
}: HelpRequestContactProps) {
  const { openUserProfile } = useUserProfileDialog()
  if (!characterName) return null

  return (
    <div>
      <div className="mb-1 text-[10px] font-bold tracking-wide text-muted-foreground uppercase">
        {label}
      </div>
      <div className="flex items-center gap-2 rounded-xl bg-muted px-3 py-2">
        {characterClass ? (
          <ClassIcon characterClass={characterClass} className="size-5" />
        ) : null}
        {userId ? (
          <button
            type="button"
            onClick={() => openUserProfile(userId)}
            className="flex-1 truncate text-left text-[13px] font-bold hover:underline"
          >
            {characterName}
          </button>
        ) : (
          <span className="flex-1 truncate text-[13px] font-bold">
            {characterName}
          </span>
        )}
        {characterLevel ? (
          <Badge className="h-5 shrink-0 rounded-full px-2 text-[11px] font-bold">
            Niv. {characterLevel}
          </Badge>
        ) : null}
        {xp != null ? (
          <Badge
            variant="secondary"
            className="h-5 shrink-0 rounded-full px-2 text-[11px] font-bold"
          >
            {xp} xp
          </Badge>
        ) : null}
        {jobName ? (
          <Badge
            style={{ backgroundColor: jobColor(jobName) }}
            className="h-5 shrink-0 rounded-full px-2 text-[11px] font-bold text-white"
          >
            {jobName} {jobLevel}
          </Badge>
        ) : null}
      </div>
    </div>
  )
}
