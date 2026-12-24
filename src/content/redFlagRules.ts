// ---------------------------------------------------------------------------
// ILLUSTRATIVE, CONSERVATIVE heuristic — NOT clinical triage.
// When uncertain, the product escalates to "see someone" rather than reassures.
// These placeholder rules MUST be reviewed by a clinician before real use.
// (plan.md §10 branch · Red flag, §14)
//
// Two passes:
//   • evaluateWords()   — right after "What's on your mind?". Words that
//     describe an emergency (or thoughts of suicide) shouldn't have to wait
//     behind three more questions.
//   • evaluateRedFlag() — after the follow-ups, using body area + answers + words.
//
// The signs follow public guidance:
//   https://www.nhs.uk/symptoms/chest-pain
//   https://medlineplus.gov/ency/article/001927.htm
// ---------------------------------------------------------------------------

import type { Journey, RedFlagKind } from '../app/types'

// English, Hinglish and Hindi, because that is how people here really type.
// Crisis words are never negation-checked: "I don't want to live" IS the signal.
const CRISIS: RegExp[] = [
  /\bsuicid(e|al)\b/,
  /\b(kill|killing|hurt|hurting|harm|harming|cut|cutting) (myself|my self)\b/,
  /\bself[- ]?harm/,
  /\bend(ing)? (my life|it all)\b/,
  /\b(want|wanna|wish|going|ready) (to )?(die|be dead|disappear forever)\b/,
  /\bwish i (was|were) (dead|never born)\b/,
  /\bbetter off (dead|without me)\b/,
  /\b(don'?t|do not|dont) (want to|wanna) (live|be alive|be here any ?more|wake up)\b/,
  /\bno (reason|point) (to|in) (live|living)\b/,
  /\b(marna chaht[aei]|mar jaa?na|mar jaun|jeena nahi|jina nahi|jeene ka mann? nahi|khud ?kushi|aatma ?hatya)/,
  /(मरना चाहत|मर जाना|मर जाऊ|जीना नहीं|जीने का मन नहीं|आत्महत्या|खुदकुशी|ख़ुदकुशी)/,
]

// Signs that are an emergency on their own, whatever the follow-ups say.
const EMERGENCY: RegExp[] = [
  // breathing / choking
  /\b(can'?t|cannot|cant|can not|unable to|struggling to|hard to|difficult to) (breathe?|catch my breath)\b/,
  /\b(trouble|difficulty|problem) (in |with )?breathing\b/,
  /\bnot (able to breathe|breathing)\b/,
  /\b(choking|gasping)\b/,
  /\bsa(a)?ns (nahi|nhi|lene me)/,
  /(सांस|साँस) (नहीं|लेने में)/,
  // chest pain with a heart-attack companion sign
  /\bheart attack\b/,
  /\bcrushing\b.*\bchest\b|\bchest\b.*\bcrushing\b/,
  /\bchest\b.*\b(arm|jaw|sweat\w*|breathless\w*|short(ness)? of breath|light ?headed|dizz\w+|faint\w*)\b/,
  /\b(arm|jaw)\b.*\bchest\b/,
  // stroke
  /\bstroke\b(?! of)/,
  /\bface (is |has )?(droop\w*|dropp\w*|numb)\b|\bdrooping face\b/,
  /\b(slurr(ed|ing)|can'?t speak|cannot speak|unable to speak)\b/,
  /\b(one side|left side|right side)\b.*\b(numb\w*|weak\w*|paraly\w+)\b|\b(numb\w*|weak\w*|paraly\w+)\b.*\b(one side|left side|right side)\b/,
  /\bsudden(ly)?\b.*\b(vision loss|lost (my )?(vision|sight)|can'?t see)\b/,
  /\b(worst headache|thunderclap)\b/,
  /\blakwa\b|लकवा/,
  // consciousness / seizure
  /\b(unconscious|passed out|blacked out|faint(ed|ing)|collapsed|seizures?|convulsions?)\b/,
  /\bbehosh|बेहोश/,
  // bleeding
  /\b(vomit\w*|throw\w* up|cough\w*|spit\w*)( up)? (of )?blood\b|\bblood in (my )?vomit\b/,
  /\b(bleeding (won'?t|will not|doesn'?t|does not) stop|(won'?t|can'?t) stop bleeding|(severe|heavy) bleeding)\b/,
  /\bkhoo?n ki ulti|खून की उल्टी/,
  // poison / allergy / bites
  /\b(overdos\w*|poison(ed|ing)?|swallowed (bleach|acid|pesticide))\b/,
  /\b(swelling|swollen)\b.*\b(tongue|throat|lips?|face)\b|\b(tongue|throat|lips?|face)\b.*\b(swelling|swollen)\b/,
  /\b(snake ?bite|bitten by a snake|snake bit)\b|\bsaa?np ne\b|साँप ने|सांप ने/,
]

// Words that mean "chest or breathing" even when no body tile was tapped.
const CHEST_WORDS =
  /\b(chest|breath\w*|heart (pain|ache|racing|pounding)|palpitations?|seene|sine me|chhati|saans)\b|(सीने|छाती|सांस|साँस)/

// Deliberately narrow: only a denial sitting right in front of the sign counts.
// "I haven't eaten and fainted" must never read as "no fainting".
const NEGATION = /\b(no|not|without|(don'?t|do not) have)( (any|a|the|had|having|really))? *$/

function normalize(text?: string): string {
  return (text ?? '')
    .toLowerCase()
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[ \t\r]+/g, ' ')
    .trim()
}

/** True when a pattern matches and is not plainly denied ("no fainting").
 *  Checked clause by clause so "no fever but I fainted" still counts. */
function mentions(text: string, patterns: RegExp[]): boolean {
  const clauses = text.split(/[.;!?\n।]|\bbut\b|\blekin\b/)
  return clauses.some((clause) =>
    patterns.some((p) => {
      const m = clause.match(p)
      return m ? !NEGATION.test(clause.slice(0, m.index)) : false
    }),
  )
}

/** Red flags carried by the person's own words alone. */
export function evaluateWords(text?: string): RedFlagKind | null {
  const t = normalize(text)
  if (!t) return null
  if (CRISIS.some((p) => p.test(t))) return 'crisis'
  if (mentions(t, EMERGENCY)) return 'emergency'
  return null
}

/** Is this about the chest or breathing — from the tile or from their words? */
export function involvesChest(journey: Journey): boolean {
  return (
    journey.concern?.area === 'Chest / breath' ||
    mentions(normalize(journey.concern?.text), [CHEST_WORDS])
  )
}

/** The full check, once the follow-ups are answered. */
export function evaluateRedFlag(journey: Journey): RedFlagKind | null {
  const words = evaluateWords(journey.concern?.text)
  if (words) return words

  const f = journey.followups ?? {}
  const area = journey.concern?.area

  const today = f.duration === 'Just today'
  const recent = today || f.duration === 'A few days'
  const severe = f.severity === "It's hard to ignore"
  const moderate = f.severity === 'Quite a bit'
  const worsening = f.change === 'Getting worse'
  const easing = f.change === 'Getting better'

  // Chest or breathing: severe is always enough, however long it has gone on.
  // Moderate is enough when it is new or getting worse.
  if (involvesChest(journey)) {
    if (severe) return 'emergency'
    if (moderate && (today || worsening)) return 'emergency'
  }

  // Sudden, severe pain anywhere — unless it is already easing off.
  if (today && severe && !easing) return 'emergency'

  // Severe belly pain, or a severe fever / rash that is getting worse.
  if (area === 'Stomach' && severe && recent && !easing) return 'emergency'
  if (area === 'Skin / fever' && severe && recent && worsening) return 'emergency'

  return null
}
