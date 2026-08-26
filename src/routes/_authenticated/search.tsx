import * as React from "react"
import { createFileRoute } from "@tanstack/react-router"
import { Hammer, Users } from "lucide-react"

import { JobSearchPanel } from "@/components/search/job-search-panel"
import { SearchFiltersCard } from "@/components/search/search-filters-card"
import { SearchResultsList } from "@/components/search/search-results-list"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/context/auth-context"
import { getApiClient } from "@/lib/api"
import { getLastServer, setLastServer } from "@/lib/last-selection-store"
import type { HelperSearchResult, SearchFilters } from "@/lib/types"

export const Route = createFileRoute("/_authenticated/search")({
  staticData: { title: "Recherche" },
  component: SearchScreen,
})

function SearchScreen() {
  const { token } = useAuth()
  const [filters, setFilters] = React.useState<SearchFilters>({
    server: getLastServer(),
    class: "",
    minLevel: "",
    purposes: [],
    tags: [],
    priceFilter: "any",
    maxPrice: "",
  })
  const [results, setResults] = React.useState<HelperSearchResult[]>([])
  const [isPending, startTransition] = React.useTransition()
  const hasPurpose = filters.purposes.length > 0

  React.useEffect(() => {
    // Nothing to fetch while no motif is selected — with enough dispos,
    // "show everything" is unmanageable to browse/sort (see
    // docs/availability-and-search.md), so the app requires an explicit
    // choice instead of defaulting to "tous". Stale `results` are simply
    // never rendered in that case (see hasPurpose below), no need to clear
    // them here.
    if (!hasPurpose || !token) return
    let cancelled = false
    startTransition(async () => {
      const data = await getApiClient().searchHelpers(token, filters)
      if (!cancelled) setResults(data)
    })
    return () => {
      cancelled = true
    }
  }, [token, filters, hasPurpose, startTransition])

  return (
    <div className="pt-1">
      <Tabs defaultValue="characters">
        <TabsList className="mb-4 w-full">
          <TabsTrigger value="characters" className="flex-1">
            <Users className="opacity-70" />
            Personnages
          </TabsTrigger>
          <TabsTrigger value="jobs" className="flex-1">
            <Hammer className="opacity-70" />
            Métiers
          </TabsTrigger>
        </TabsList>

        <TabsContent value="characters">
          <SearchFiltersCard
            filters={filters}
            onChange={(patch) => {
              setFilters((prev) => ({ ...prev, ...patch }))
              if (patch.server) setLastServer(patch.server)
            }}
          />
          {hasPurpose ? (
            <SearchResultsList results={results} isLoading={isPending} />
          ) : (
            <p className="rounded-2xl border border-dashed border-border p-4 text-center text-sm text-muted-foreground">
              Choisis au moins un motif pour lancer la recherche.
            </p>
          )}
        </TabsContent>

        <TabsContent value="jobs">
          <JobSearchPanel />
        </TabsContent>
      </Tabs>
    </div>
  )
}
