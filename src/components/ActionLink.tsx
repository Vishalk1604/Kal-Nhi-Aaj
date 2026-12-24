// A real way to reach a person: a phone number or a site, styled as a CTA.
import { ExternalLink, Phone } from 'lucide-react'
import { linkProps, type NextStepOption } from '../content/nextSteps'

export function ActionLink({ step, className = '' }: { step: NextStepOption; className?: string }) {
  const Icon = step.href.startsWith('tel:') ? Phone : ExternalLink
  return (
    <a
      {...linkProps(step.href)}
      className={[
        'inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-button border border-terracotta',
        'bg-peach/40 px-5 font-body text-body font-bold text-terracotta-d transition-colors hover:bg-peach/70',
        className,
      ].join(' ')}
    >
      <Icon size={18} strokeWidth={2.2} aria-hidden="true" />
      {step.cta}
    </a>
  )
}
