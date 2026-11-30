import * as React from "react"
import { Check, Plus, Search, X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useAuth } from "@/context/auth-context"
import { useDebouncedCallback } from "@/hooks/use-debounced-callback"
import { getApiClient } from "@/lib/api"
import {
  PURPOSE_COPY,
  sanitizeTagSlug,
  SYSTEM_TAG_SLUG,
  tagGroup,
} from "@/lib/game-data"
import type { AvailabilityPurpose, TagSort, TagSuggestion } from "@/lib/types"
import { cn } from "@/lib/utils"

const PAGE_SIZE = 8

interface PurposeDetailPickerProps {
  purpose: AvailabilityPurpose
  // Whose voice the title uses, see PURPOSE_COPY.
  voice: "self" | "search"
  sort: TagSort
  value: string[]
  onValueChange: (labels: string[]) => void
  // Picking replaces the selection instead of adding to it (a help
  // request's motif needs exactly one).
  singleSelect?: boolean
  // Only where a new entry makes sense (your own dispo, your own request) —
  // Recherche browses what exists.
  allowCreate?: boolean
  // Hide the reserved "Tous" entry (Recherche: no filter already means
  // "anything").
  showSystem?: boolean
  // When the caller already shows PURPOSE_COPY's title itself (e.g. a
  // collapsible header).
  hideTitle?: boolean
}

/**
 * Inline picker for the community tag dictionary of one purpose — replaces
 * the old TagPickerDialog modal so the user never leaves the screen. Never
 * says "tag": the title/placeholder come from PURPOSE_COPY. Suggestions are
 * paginated ("Voir plus") and sorted by popularity (see TagSort). Callers
 * should key it by purpose so switching motif resets the search box.
 *
 * Selection rules: the reserved "Tous" entry is exclusive — picking it
 * clears the others, picking anything else drops it.
 */
export function PurposeDetailPicker({
  purpose,
  voice,
  sort,
  value,
  onValueChange,
  singleSelect = false,
  allowCreate = false,
  showSystem = true,
  hideTitle = false,
}: PurposeDetailPickerProps) {
  const { token } = useAuth()
  const copy = PURPOSE_COPY[purpose]
  const group = tagGroup(purpose)

  const [input, setInput] = React.useState("")
  const [query, setQuery] = React.useState("")
  const updateQuery = useDebouncedCallback(setQuery, 250)
  const [items, setItems] = React.useState<TagSuggestion[]>([])
  const [page, setPage] = React.useState(1)
  const [hasMore, setHasMore] = React.useState(false)
  const [loadingMore, setLoadingMore] = React.useState(false)
  // Guards "Voir plus" against appending a stale page after the query
  // changed while it was in flight.
  const requestKey = `${group}|${sort}|${query}`
  const requestKeyRef = React.useRef(requestKey)
  React.useEffect(() => {
    requestKeyRef.current = requestKey
  }, [requestKey])

  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    getApiClient()
      .searchTags(token, { group, query, sort, page: 1, pageSize: PAGE_SIZE })
      .then((result) => {
        if (cancelled) return
        setItems(result.items)
        setHasMore(result.hasMore)
        setPage(1)
      })
      .catch(() => {
        // Suggestions are a convenience — an empty list is a fine fallback.
        if (!cancelled) setItems([])
      })
    return () => {
      cancelled = true
    }
  }, [token, group, query, sort])

  async function loadMore() {
    if (!token) return
    const key = requestKey
    setLoadingMore(true)
    try {
      const result = await getApiClient().searchTags(token, {
        group,
        query,
        sort,
        page: page + 1,
        pageSize: PAGE_SIZE,
      })
      if (requestKeyRef.current !== key) return
      setItems((previous) => [...previous, ...result.items])
      setHasMore(result.hasMore)
      setPage(page + 1)
    } finally {
      setLoadingMore(false)
    }
  }

  const isSystem = (label: string) => sanitizeTagSlug(label) === SYSTEM_TAG_SLUG
  const displayLabel = (label: string) =>
    isSystem(label) ? copy.allLabel : label
  const selectedSlugs = new Set(value.map(sanitizeTagSlug))

  function toggle(label: string) {
    const slug = sanitizeTagSlug(label)
    if (selectedSlugs.has(slug)) {
      onValueChange(value.filter((l) => sanitizeTagSlug(l) !== slug))
      return
    }
    if (singleSelect || isSystem(label)) {
      onValueChange([label])
      return
    }
    onValueChange([...value.filter((l) => !isSystem(l)), label])
  }

  const visibleItems = showSystem
    ? items
    : items.filter((item) => !item.isSystem)
  const trimmed = input.trim()
  const canCreate =
    allowCreate &&
    trimmed.length > 0 &&
    !items.some(
      (item) => sanitizeTagSlug(item.label) === sanitizeTagSlug(trimmed)
    ) &&
    !selectedSlugs.has(sanitizeTagSlug(trimmed))

  return (
    <div className="flex flex-col gap-2">
      {hideTitle ? null : (
        <span className="text-[13px] font-semibold text-muted-foreground">
          {copy[voice]}
        </span>
      )}

      {value.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {value.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => toggle(label)}
              aria-label={`Retirer ${displayLabel(label)}`}
              className="flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-xs font-bold text-primary-foreground"
            >
              {displayLabel(label)}
              <X className="size-3" />
            </button>
          ))}
        </div>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={input}
          onChange={(event) => {
            setInput(event.target.value)
            updateQuery(event.target.value)
          }}
          placeholder={copy.placeholder}
          aria-label={copy.placeholder}
          className="h-auto rounded-xl bg-muted py-2 pl-8 text-sm"
        />
      </div>

      <div className="grid grid-cols-2 gap-1.5">
        {visibleItems.map((item) => {
          const isSelected = selectedSlugs.has(sanitizeTagSlug(item.label))
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => toggle(item.label)}
              className={cn(
                "flex min-w-0 items-center justify-between gap-1 rounded-xl border px-2.5 py-1.5 text-left text-[13px] font-semibold transition-colors",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border bg-muted text-foreground",
                item.isSystem && !isSelected && "border-dashed"
              )}
            >
              <span className="truncate">{displayLabel(item.label)}</span>
              {isSelected ? <Check className="size-3.5 shrink-0" /> : null}
            </button>
          )
        })}
      </div>

      {visibleItems.length === 0 && !canCreate ? (
        <p className="px-1 text-xs text-muted-foreground">
          {query ? "Aucun résultat." : "Rien pour l'instant."}
        </p>
      ) : null}

      {canCreate ? (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="gap-1.5"
          onClick={() => {
            toggle(trimmed)
            setInput("")
            // Through the debouncer, so a pending keystroke can't overwrite it.
            updateQuery("")
          }}
        >
          <Plus className="size-3.5" />
          Ajouter « {trimmed} »
        </Button>
      ) : null}

      {hasMore ? (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={loadingMore}
          onClick={() => void loadMore()}
        >
          Voir plus
        </Button>
      ) : null}
    </div>
  )
}
