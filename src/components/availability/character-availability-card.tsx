import { AvailabilityPriceInput } from "@/components/availability/availability-price-input"
import { ClassAvatar, ClassIcon } from "@/components/shared/class-avatar"
import { MultiCategoryPicker } from "@/components/shared/multi-category-picker"
import { TagPickerDialog } from "@/components/shared/tag-picker-dialog"
import { Switch } from "@/components/ui/switch"
import { AVAILABILITY_PURPOSES, TAG_GROUP_LABELS, tagGroup } from "@/lib/game-data"
import { cn } from "@/lib/utils"
import type { Availability, AvailabilityInput, Character, TagGroup } from "@/lib/types"

interface CharacterAvailabilityCardProps {
  character: Character
  availability?: Availability
  onToggle: () => void
  onFieldChange: (patch: Partial<AvailabilityInput>) => Promise<void>
}

export function CharacterAvailabilityCard({
  character,
  availability,
  onToggle,
  onFieldChange,
}: CharacterAvailabilityCardProps) {
  const isOn = availability != null
  // Every tag group with at least one checked purpose — one button per
  // group, not per purpose (see TagGroup): checking both pl_offre and
  // pl_recherche only needs one "Tags PL" button, not two redundant ones.
  const activeGroups: TagGroup[] = isOn
    ? [...new Set(availability.purposes.map(tagGroup))]
    : []

  return (
    <div className="rounded-2xl border border-border bg-card p-3">
      <div className="flex items-center gap-2.5">
        <ClassAvatar
          name={character.name}
          characterClass={character.class}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-bold">{character.name}</div>
          <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
            <span>{character.server} ·</span>
            <ClassIcon characterClass={character.class} className="size-3" />
            <span>
              {character.class}
              {character.level ? ` · N${character.level}` : ""}
            </span>
          </div>
        </div>
        <Switch checked={isOn} onCheckedChange={onToggle} />
      </div>

      {isOn ? (
        <div className="mt-2 flex flex-col gap-1.5 border-t border-border pt-2">
          <div className="flex gap-3.5">
            <button
              type="button"
              onClick={() => void onFieldChange({ free: true, price: null })}
              className={cn(
                "text-[13px] font-bold",
                availability.free ? "text-primary" : "text-muted-foreground"
              )}
            >
              ● Gratuit
            </button>
            <button
              type="button"
              onClick={() => void onFieldChange({ free: false })}
              className={cn(
                "text-[13px] font-bold",
                !availability.free ? "text-destructive" : "text-muted-foreground"
              )}
            >
              ● Payant
            </button>
          </div>
          {!availability.free ? (
            <AvailabilityPriceInput
              price={availability.price}
              onPriceChange={(price) => onFieldChange({ price })}
            />
          ) : null}
          <div className="mt-1 flex flex-col gap-1">
            <span className="text-[11px] font-semibold text-muted-foreground">
              Dispo pour
            </span>
            <MultiCategoryPicker
              options={AVAILABILITY_PURPOSES}
              value={availability.purposes}
              onValueChange={(purposes) => {
                // At least one is required (server-enforced too) — block
                // deselecting the last one rather than letting the save
                // fail silently, since this screen has no error toasts.
                if (purposes.length === 0) return
                void onFieldChange({ purposes })
              }}
            />
          </div>
          {activeGroups.length > 0 ? (
            <div className="mt-1 flex flex-col gap-1">
              <span className="text-[11px] font-semibold text-muted-foreground">
                Tags — au moins un par motif (ou « Tous »)
              </span>
              <div className="flex flex-col gap-1.5">
                {activeGroups.map((group) => {
                  const tags = availability.tagsByGroup[group] ?? []
                  return (
                    <TagPickerDialog
                      key={group}
                      group={group}
                      value={tags}
                      triggerLabel={`${TAG_GROUP_LABELS[group]} : ${
                        tags.length > 0
                          ? `${tags.length} tag${tags.length > 1 ? "s" : ""}`
                          : "aucun tag ⚠️"
                      }`}
                      triggerClassName={
                        tags.length === 0 ? "border-destructive text-destructive" : undefined
                      }
                      onValueChange={(labels) => {
                        if (labels.length === 0) return
                        void onFieldChange({
                          tagsByGroup: { ...availability.tagsByGroup, [group]: labels },
                        })
                      }}
                    />
                  )
                })}
              </div>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}
