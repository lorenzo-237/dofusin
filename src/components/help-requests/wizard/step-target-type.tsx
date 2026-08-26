import { Hammer, Users } from "lucide-react"

import { useHelpRequestWizard } from "@/components/help-requests/wizard/help-request-wizard-context"

const TARGET_TYPES = [
  {
    value: "character" as const,
    label: "Personnage",
    description: "Trouver quelqu'un pour une quête, un donjon, du PL...",
    icon: Users,
  },
  {
    value: "job" as const,
    label: "Métier",
    description: "Trouver quelqu'un qui a un métier de dispo",
    icon: Hammer,
  },
]

/** Step 0, both paths start here — picking one jumps straight into it. */
export function StepTargetType() {
  const { chooseType } = useHelpRequestWizard()

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
      <span className="font-heading text-[15px] font-bold">
        Rechercher le BG ultime
      </span>
      <div className="flex flex-col gap-2.5">
        {TARGET_TYPES.map((type) => (
          <button
            key={type.value}
            type="button"
            onClick={() => chooseType(type.value)}
            className="flex items-center gap-3 rounded-xl border border-border bg-muted p-3.5 text-left transition-colors hover:border-primary"
          >
            <type.icon className="size-6 shrink-0 text-primary" />
            <div>
              <div className="text-sm font-bold">{type.label}</div>
              <div className="text-[12px] text-muted-foreground">
                {type.description}
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  )
}
