import * as React from "react"
import { ChevronDown } from "lucide-react"

import { AvailabilityPriceInput } from "@/components/availability/availability-price-input"
import { ClassAvatar, ClassIcon } from "@/components/shared/class-avatar"
import { MultiCategoryPicker } from "@/components/shared/multi-category-picker"
import { PurposeDetailPicker } from "@/components/shared/purpose-detail-picker"
import { Switch } from "@/components/ui/switch"
import {
  AVAILABILITY_PURPOSES,
  PURPOSE_COPY,
  sanitizeTagSlug,
  SYSTEM_TAG_SLUG,
  tagGroup,
  withoutConflictingPurposes,
} from "@/lib/game-data"
import { cn } from "@/lib/utils"
import type {
  Availability,
  AvailabilityInput,
  AvailabilityPurpose,
  Character,
} from "@/lib/types"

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
  const [openPurpose, setOpenPurpose] =
    React.useState<AvailabilityPurpose | null>(null)
  const isOn = availability != null
  // Listed in AVAILABILITY_PURPOSES order (not click order) so sections
  // don't jump around. One section per purpose rather than per tag group is
  // safe: the only purposes sharing a group (PL / passage pairs) can no
  // longer be checked together, see withoutConflictingPurposes.
  const selectedPurposes = isOn
    ? AVAILABILITY_PURPOSES.map((p) => p.value).filter((p) =>
        availability.purposes.includes(p)
      )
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
        <div className="mt-2 flex flex-col gap-3 border-t border-border pt-2">
          {/* Étape 1 : pourquoi */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[13px] font-semibold text-muted-foreground">
              Pourquoi es-tu dispo ?
            </span>
            <MultiCategoryPicker
              options={AVAILABILITY_PURPOSES}
              value={availability.purposes}
              onValueChange={(next) => {
                const purposes = withoutConflictingPurposes(
                  availability.purposes,
                  next
                )
                // At least one is required (server-enforced too) — block
                // deselecting the last one rather than letting the save
                // fail silently, since this screen has no error toasts.
                if (purposes.length === 0) return
                void onFieldChange({ purposes })
              }}
            />
          </div>

          {/* Étape 2 : une précision par motif choisi. Repliée par défaut
              (un résumé par ligne), une seule ouverte à la fois — sinon
              plusieurs grilles ouvertes rendraient la carte interminable. */}
          {selectedPurposes.map((purpose) => {
            const group = tagGroup(purpose)
            const labels = availability.tagsByGroup[group] ?? []
            const isOpen = openPurpose === purpose
            const summary =
              labels
                .map((label) =>
                  sanitizeTagSlug(label) === SYSTEM_TAG_SLUG
                    ? PURPOSE_COPY[purpose].allLabel
                    : label
                )
                .join(", ") || PURPOSE_COPY[purpose].allLabel
            return (
              <div
                key={purpose}
                className="rounded-xl border border-border bg-background"
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  onClick={() => setOpenPurpose(isOpen ? null : purpose)}
                  className="flex w-full items-center gap-2 px-2.5 py-2 text-left"
                >
                  <span className="shrink-0 text-[13px] font-semibold">
                    {PURPOSE_COPY[purpose].self}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-right text-xs text-muted-foreground">
                    {summary}
                  </span>
                  <ChevronDown
                    className={cn(
                      "size-4 shrink-0 text-muted-foreground transition-transform",
                      isOpen && "rotate-180"
                    )}
                  />
                </button>
                {isOpen ? (
                  <div className="border-t border-border p-2.5">
                    <PurposeDetailPicker
                      purpose={purpose}
                      hideTitle
                      voice="self"
                      // Demand-sorted: helpers see the words searchers use.
                      sort="search"
                      allowCreate
                      value={labels}
                      onValueChange={(labels) =>
                        void onFieldChange({
                          tagsByGroup: {
                            ...availability.tagsByGroup,
                            // Empty means "anything" — stored as the explicit
                            // "Tous" entry, same as the server's backfill.
                            [group]: labels.length > 0 ? labels : ["Tous"],
                          },
                        })
                      }
                    />
                  </div>
                ) : null}
              </div>
            )
          })}

          <div className="flex flex-col gap-1.5">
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
                  !availability.free
                    ? "text-destructive"
                    : "text-muted-foreground"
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
          </div>
        </div>
      ) : null}
    </div>
  )
}
