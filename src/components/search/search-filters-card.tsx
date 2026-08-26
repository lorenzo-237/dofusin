import { ClassSelect } from "@/components/shared/class-select"
import { MultiCategoryPicker } from "@/components/shared/multi-category-picker"
import { ServerSelect } from "@/components/shared/server-select"
import { TagPickerDialog } from "@/components/shared/tag-picker-dialog"
import { Input } from "@/components/ui/input"
import { AVAILABILITY_PURPOSES, tagGroup } from "@/lib/game-data"
import { cn } from "@/lib/utils"
import type { SearchFilters } from "@/lib/types"

interface SearchFiltersCardProps {
  filters: SearchFilters
  onChange: (patch: Partial<SearchFilters>) => void
}

const PRICE_FILTERS: { value: SearchFilters["priceFilter"]; label: string }[] = [
  { value: "any", label: "Tous" },
  { value: "free", label: "Gratuit" },
  { value: "max", label: "Payant jusqu'à" },
]

export function SearchFiltersCard({ filters, onChange }: SearchFiltersCardProps) {
  return (
    <div className="mb-4 flex flex-col gap-2.5 rounded-2xl border border-border bg-card p-4">
      <ServerSelect
        value={filters.server}
        onValueChange={(server) => onChange({ server })}
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      <ClassSelect
        value={filters.class}
        onValueChange={(characterClass) => onChange({ class: characterClass })}
        includeAllOption
        className="h-auto w-full rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />
      <Input
        value={filters.minLevel}
        onChange={(event) => onChange({ minLevel: event.target.value })}
        placeholder="Niveau min"
        aria-label="Niveau min"
        className="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
      />

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-muted-foreground">
          Motifs de dispo — au moins un requis
        </span>
        <MultiCategoryPicker
          options={AVAILABILITY_PURPOSES}
          value={filters.purposes}
          onValueChange={(purposes) => onChange({ purposes, tags: [] })}
        />
      </div>

      {filters.purposes.length === 1 ? (
        <TagPickerDialog
          group={tagGroup(filters.purposes[0])}
          value={filters.tags}
          triggerLabel={
            filters.tags.length > 0
              ? `Tags : ${filters.tags.join(", ")}`
              : "Affiner par tag (optionnel)"
          }
          onValueChange={(tags) => onChange({ tags })}
        />
      ) : null}

      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-semibold text-muted-foreground">
          Prix
        </span>
        <div className="flex flex-wrap gap-1.5">
          {PRICE_FILTERS.map((option) => {
            const isSelected = filters.priceFilter === option.value
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onChange({ priceFilter: option.value })}
                className={cn(
                  "rounded-xl border px-2.5 py-1.5 text-[13px] font-bold transition-colors",
                  isSelected
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-muted text-muted-foreground"
                )}
              >
                {option.label}
              </button>
            )
          })}
        </div>
        {filters.priceFilter === "max" ? (
          <Input
            type="number"
            min={0}
            value={filters.maxPrice}
            onChange={(event) => onChange({ maxPrice: event.target.value })}
            placeholder="Montant max"
            aria-label="Montant max"
            className="h-auto rounded-xl bg-muted px-2.5 py-2.5 text-sm"
          />
        ) : null}
      </div>
    </div>
  )
}
