// ↪ branch · Red flag — safety first: get a human involved fast. Never try to
// "handle" an emergency in-app. Rules are conservative & illustrative. (plan.md §10, §14)
import { useState } from 'react'
import { motion } from 'framer-motion'
import { ShieldAlert, HeartHandshake, Phone, MapPin, Video, ChevronRight } from 'lucide-react'
import type { RedFlagKind } from '../app/types'
import { useJourney } from '../app/useJourney'
import { ScreenShell } from '../components/ScreenShell'
import { TextButton } from '../components/TextButton'
import { Disclaimer } from '../components/Disclaimer'
import { HOSPITAL_MAP_URL, TELECONSULT_URL, linkProps } from '../content/nextSteps'
import { copy } from '../content/copy.en'

const ACTION_META: Record<string, { Icon: typeof Phone; href: string }> = {
  emergency: { Icon: Phone, href: 'tel:112' },
  hospital: { Icon: MapPin, href: HOSPITAL_MAP_URL },
  doctor: { Icon: Video, href: TELECONSULT_URL },
  counsellor: { Icon: HeartHandshake, href: 'tel:14416' },
}

export function RedFlag() {
  const { journey, patch, next, back } = useJourney()
  // Fixed on arrival: carrying on clears the flag while this screen fades out.
  const [kind] = useState<RedFlagKind>(journey.redFlag === 'crisis' ? 'crisis' : 'emergency')
  const crisis = kind === 'crisis'
  const text = crisis ? copy.crisis : copy.redFlag
  const HeadIcon = crisis ? HeartHandshake : ShieldAlert

  function carryOn() {
    patch({ redFlagSeen: kind, urgencyBand: 'today' })
    next()
  }

  return (
    <ScreenShell
      onBack={back}
      contentClassName="!pb-48"
      footer={
        <div className="flex flex-col items-center">
          <TextButton onClick={back}>{copy.redFlag.back}</TextButton>
          <TextButton onClick={carryOn}>{copy.redFlag.carryOn}</TextButton>
        </div>
      }
    >
      <div className="pt-4">
        <motion.span
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 200, damping: 18 }}
          className="grid h-16 w-16 place-items-center rounded-2xl bg-urgent/[0.12] text-urgent"
        >
          <HeadIcon size={32} strokeWidth={2} aria-hidden="true" />
        </motion.span>

        <h1 className="mt-5 text-balance font-display text-display-sm text-ink">{text.title}</h1>
        <p className="mt-3 font-body text-body text-ink-soft">{text.body}</p>

        <div className="mt-6 space-y-3">
          {text.actions.map((action) => {
            const meta = ACTION_META[action.id]
            const Icon = meta.Icon
            const inner = (
              <>
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-urgent/[0.12] text-urgent">
                  <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-[17px] font-bold text-ink">{action.label}</span>
                  <span className="block font-body text-caption text-ink-soft">{action.note}</span>
                </span>
                <ChevronRight size={20} className="shrink-0 text-ink-soft" aria-hidden="true" />
              </>
            )
            const className =
              'flex w-full items-center gap-4 rounded-card border border-line bg-surface p-4 text-left shadow-soft transition-colors hover:bg-peach/20'
            return (
              <a key={action.id} {...linkProps(meta.href)} className={className}>
                {inner}
              </a>
            )
          })}
        </div>

        <div className="mt-6">
          {crisis ? (
            <p className="text-center font-body text-body font-bold text-ink">{copy.crisis.near}</p>
          ) : (
            <Disclaimer variant="diagnosis">{copy.redFlag.disclaimer}</Disclaimer>
          )}
        </div>
      </div>
    </ScreenShell>
  )
}
