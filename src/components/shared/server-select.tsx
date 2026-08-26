import * as React from "react"

import { CategoryPicker } from "@/components/shared/category-picker"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  SERVERS_BY_CATEGORY,
  serverCategory,
} from "@/lib/game-data"
import { getSelectedGames } from "@/lib/selected-games-store"

interface ServerSelectProps {
  value: string
  onValueChange: (value: string) => void
  className?: string
}

export function ServerSelect({
  value,
  onValueChange,
  className,
}: ServerSelectProps) {
  const allowedGames = getSelectedGames()
  const rawCategory = serverCategory(value)
  // `value` may point at a game the user just deselected in Paramètres (or
  // a stale localStorage value from before this feature) — fall back to the
  // first allowed game for what's actually rendered...
  const category = allowedGames.includes(rawCategory)
    ? rawCategory
    : allowedGames[0]
  const servers = SERVERS_BY_CATEGORY[category]
  const items = servers.map((server) => ({ value: server, label: server }))

  // ...and correct the external value to match, via effect (not during
  // render) — same "fix invalid external state after render" pattern as the
  // onboarding redirect in routes/_authenticated.tsx.
  React.useEffect(() => {
    if (!allowedGames.includes(rawCategory)) {
      onValueChange(SERVERS_BY_CATEGORY[allowedGames[0]][0])
    }
  }, [allowedGames, rawCategory, onValueChange])

  return (
    <div className="flex flex-col gap-1.5">
      <CategoryPicker
        categories={allowedGames}
        value={category}
        onValueChange={(nextCategory) =>
          onValueChange(SERVERS_BY_CATEGORY[nextCategory][0])
        }
      />
      <Select
        items={items}
        value={value}
        onValueChange={(next) => {
          if (next) onValueChange(next)
        }}
      >
        <SelectTrigger className={className}>
          <SelectValue placeholder="Serveur" />
        </SelectTrigger>
        <SelectContent>
          {servers.map((server) => (
            <SelectItem key={server} value={server}>
              {server}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}
