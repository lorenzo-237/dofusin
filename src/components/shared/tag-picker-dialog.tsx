import * as React from "react"
import { Check, Plus, Tags } from "lucide-react"

import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth-context"
import { getApiClient } from "@/lib/api"
import { sanitizeTagSlug, TAG_GROUP_LABELS } from "@/lib/game-data"
import type { TagGroup, TagSuggestion } from "@/lib/types"
import { cn } from "@/lib/utils"

interface TagPickerDialogProps {
  group: TagGroup
  value: string[]
  onValueChange: (labels: string[]) => void
  triggerLabel: string
  triggerClassName?: string
  // Picking a new tag replaces the current selection instead of adding to
  // it (used where exactly one tag is expected, e.g. a HelpRequest's motif
  // — see create-help-request-card.tsx). Callers still own their own
  // "at least one required" validation; this only changes toggle behavior.
  singleSelect?: boolean
}

// Search/add UI for the community tag dictionary (see TagSuggestion) —
// selection is local until "Valider" (same pattern as CopyCommandButton's
// editable message: nothing is committed to the parent until confirmed).
// Reused wherever a tag group is relevant: a character's own dispo, the
// Recherche filter, and a HelpRequest's optional tag refinement.
export function TagPickerDialog({
  group,
  value,
  onValueChange,
  triggerLabel,
  triggerClassName,
  singleSelect = false,
}: TagPickerDialogProps) {
  const { token } = useAuth()
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [suggestions, setSuggestions] = React.useState<TagSuggestion[]>([])
  const [selected, setSelected] = React.useState<string[]>(value)

  const handleOpenChange = (next: boolean) => {
    setOpen(next)
    if (next) {
      setSelected(value)
      setQuery("")
    }
  }

  React.useEffect(() => {
    if (!open || !token) return
    let cancelled = false
    getApiClient()
      .searchTags(token, group, query)
      .then((results) => {
        if (!cancelled) setSuggestions(results)
      })
    return () => {
      cancelled = true
    }
  }, [open, token, group, query])

  const selectedSlugs = new Set(selected.map(sanitizeTagSlug))
  const trimmedQuery = query.trim()
  const hasExactMatch = suggestions.some(
    (suggestion) => sanitizeTagSlug(suggestion.label) === sanitizeTagSlug(trimmedQuery)
  )

  function toggle(label: string) {
    const slug = sanitizeTagSlug(label)
    if (singleSelect) {
      setSelected((previous) =>
        previous.some((l) => sanitizeTagSlug(l) === slug) ? [] : [label]
      )
      return
    }
    setSelected((previous) =>
      previous.some((l) => sanitizeTagSlug(l) === slug)
        ? previous.filter((l) => sanitizeTagSlug(l) !== slug)
        : [...previous, label]
    )
  }

  function addNew() {
    if (!trimmedQuery) return
    toggle(trimmedQuery)
    setQuery("")
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            className={cn("w-full justify-start gap-1.5", triggerClassName)}
          />
        }
      >
        <Tags className="size-3.5" />
        {triggerLabel}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Tags — {TAG_GROUP_LABELS[group]}</DialogTitle>
          <DialogDescription>
            Précise pour quoi exactement, ou choisis « Tous » si n'importe
            quoi convient.
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher ou ajouter un tag..."
            aria-label="Rechercher un tag"
          />
          <div className="flex max-h-56 flex-col gap-1 overflow-y-auto">
            {suggestions.map((tag) => {
              const isSelected = selectedSlugs.has(sanitizeTagSlug(tag.label))
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => toggle(tag.label)}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-sm font-semibold transition-colors",
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-muted text-foreground",
                    tag.isSystem && !isSelected && "border-dashed"
                  )}
                >
                  {tag.label}
                  {isSelected ? <Check className="size-3.5" /> : null}
                </button>
              )
            })}
            {suggestions.length === 0 ? (
              <p className="px-1 py-2 text-sm text-muted-foreground">
                Aucun tag pour l'instant.
              </p>
            ) : null}
          </div>
          {trimmedQuery && !hasExactMatch ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="gap-1.5"
              onClick={addNew}
            >
              <Plus className="size-3.5" />
              Ajouter « {trimmedQuery} »
            </Button>
          ) : null}
          {selected.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {selected.map((label) => (
                <span
                  key={label}
                  className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary"
                >
                  {label}
                </span>
              ))}
            </div>
          ) : null}
        </div>
        <DialogFooter>
          <DialogClose render={<Button variant="outline" />}>
            Annuler
          </DialogClose>
          <Button
            type="button"
            onClick={() => {
              onValueChange(selected)
              setOpen(false)
            }}
          >
            Valider
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
