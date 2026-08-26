import { Check } from "lucide-react"

import { cn } from "@/lib/utils"

interface MultiCategoryPickerProps<C extends string> {
  options: readonly { value: C; label: string }[]
  value: C[]
  onValueChange: (values: C[]) => void
  className?: string
  // Off by default (existing chip rows — availability purposes/filters —
  // already convey selection via color alone). Opt in for pickers where a
  // checkmark reads clearer, e.g. "quels jeux tu joues".
  showCheckIcon?: boolean
}

/**
 * Chip row where any number of options can be toggled on/off — unlike
 * CategoryPicker (single-select, and assumes the category value IS the
 * label) or CharacterCheckboxGroup (single-select despite the name, and
 * Character-typed). Used for availability purposes and their filters
 * (search, HelpRequest creation) — anywhere a fixed {value, label} list
 * needs multi-selection.
 */
export function MultiCategoryPicker<C extends string>({
  options,
  value,
  onValueChange,
  className,
  showCheckIcon = false,
}: MultiCategoryPickerProps<C>) {
  const toggle = (option: C) => {
    onValueChange(
      value.includes(option)
        ? value.filter((v) => v !== option)
        : [...value, option]
    )
  }

  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {options.map((option) => {
        const isSelected = value.includes(option.value)
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => toggle(option.value)}
            className={cn(
              "flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-[13px] font-bold transition-colors",
              isSelected
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border bg-muted text-muted-foreground"
            )}
          >
            {showCheckIcon && isSelected ? <Check className="size-3.5" /> : null}
            {option.label}
          </button>
        )
      })}
    </div>
  )
}
