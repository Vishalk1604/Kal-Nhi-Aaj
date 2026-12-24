// ---------------------------------------------------------------------------
// IfThenPlanner — pick a cue you already do, then a time. This is the
// implementation-intention mechanic (Gollwitzer): cue-linked plans convert
// intention into action. (plan.md §9 · 10.4)
// ---------------------------------------------------------------------------

import { copy } from '../content/copy.en'
import type { CueOption, TimeOption } from '../lib/planOptions'
import { ChipSelect } from './ChipSelect'

type Props = {
  options: CueOption[]
  cue?: string
  time?: string
  onCue: (cue: string) => void
  onTime: (time: TimeOption) => void
}

export function IfThenPlanner({ options, cue, time, onCue, onTime }: Props) {
  const times = options.find((o) => o.cue === cue)?.times ?? []

  return (
    <div className="space-y-6">
      <div>
        <h2 className="mb-3 font-display text-[17px] font-bold text-ink">{copy.plan.cueHeading}</h2>
        <ChipSelect
          stacked
          label={copy.plan.cueHeading}
          options={options.map((o) => o.cue)}
          value={cue}
          onChange={onCue}
        />
      </div>

      {times.length > 0 && (
        <div>
          <h2 className="mb-3 font-display text-[17px] font-bold text-ink">{copy.plan.timeHeading}</h2>
          <ChipSelect
            label={copy.plan.timeHeading}
            options={times.map((t) => t.label)}
            value={time}
            onChange={(label) => {
              const picked = times.find((t) => t.label === label)
              if (picked) onTime(picked)
            }}
          />
        </div>
      )}
    </div>
  )
}
