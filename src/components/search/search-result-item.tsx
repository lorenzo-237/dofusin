import { ClassIcon } from "@/components/shared/class-avatar"
import { CopyCommandButton } from "@/components/shared/copy-command-button"
import { Badge } from "@/components/ui/badge"
import { useUserProfileDialog } from "@/context/user-profile-dialog-context"
import { jobColor, purposeLabel } from "@/lib/game-data"
import type { HelperSearchResult } from "@/lib/types"

interface SearchResultItemProps {
  result: HelperSearchResult
}

export function SearchResultItem({ result }: SearchResultItemProps) {
  const { openUserProfile } = useUserProfileDialog()
  const priceLabel = result.price ? `${result.price} k` : "Gratuit"
  const sortedJobs = [...result.jobs].sort((a, b) =>
    a.job.localeCompare(b.job, "fr")
  )

  return (
    <div className="rounded-2xl border border-border bg-card px-3.5 py-3">
      <div className="flex items-center gap-3">
        <ClassIcon characterClass={result.class} className="size-9" />
        <div className="flex-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => openUserProfile(result.userId)}
              className="text-sm font-bold hover:underline"
            >
              {result.name}
            </button>
            <Badge className="h-5 rounded-full px-2 text-[11px] font-bold">
              Niv. {result.level}
            </Badge>
            <Badge
              variant="secondary"
              className="h-5 rounded-full px-2 text-[11px] font-bold"
            >
              {result.xp} xp
            </Badge>
          </div>
          {sortedJobs.length > 0 ? (
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {sortedJobs.map((j) => (
                <span
                  key={j.job}
                  style={{ backgroundColor: jobColor(j.job) }}
                  className="rounded-full px-1.5 py-px text-[10px] font-bold text-white"
                >
                  {j.job} {j.level}
                </span>
              ))}
            </div>
          ) : null}
          {result.purposes.length > 0 ? (
            <div className="mt-1 flex flex-wrap items-center gap-1 text-[10px] text-muted-foreground">
              {result.purposes.map((p) => purposeLabel(p)).join(" · ")}
            </div>
          ) : null}
          {result.tags.length > 0 ? (
            <div className="mt-0.5 flex flex-wrap gap-1">
              {result.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-primary/10 px-1.5 py-px text-[10px] font-semibold text-primary"
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <div className="text-xs font-bold text-primary">{priceLabel}</div>
      </div>
      <CopyCommandButton
        characterName={result.name}
        price={result.price}
        className="mt-2.5"
      />
    </div>
  )
}
