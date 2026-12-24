import type { PageFacts } from './read-page'

export type Judgement = 'fine' | 'meh' | 'ouch'

export type Finding = {
  check: string
  judgement: Judgement
  /** What was measured. */
  found: string
  /** What to do about it. Missing when there is nothing to fix. */
  fix?: string
}

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

const fine = (check: string, found: string): Finding => ({ check, judgement: 'fine', found })
const meh = (check: string, found: string, fix: string): Finding => ({ check, judgement: 'meh', found, fix })
const ouch = (check: string, found: string, fix: string): Finding => ({ check, judgement: 'ouch', found, fix })

function judgeTitle({ title }: PageFacts) {
  if (!title) return ouch('Title', 'There is none.', 'Name the page in under 65 characters.')
  const found = plural(title.length, 'character')
  if (title.length < 10) return meh('Title', `Only ${found}.`, 'Say what the page is, not only its name.')
  if (title.length > 65) return meh('Title', `${found}, so search results cut it off.`, 'Keep it under 65.')
  return fine('Title', `${found}, a good length.`)
}

function judgeSummary({ description }: PageFacts) {
  if (!description) return ouch('Summary', 'No description for search results.', 'Write one in 50 to 170 characters.')
  const found = plural(description.length, 'character')
  if (description.length < 50) return meh('Summary', `Only ${found}.`, 'Use the space: aim for 50 to 170.')
  if (description.length > 170) return meh('Summary', `${found}, so it gets cut off.`, 'Keep it under 170.')
  return fine('Summary', `${found}, a good length.`)
}

function judgeHeadline({ headings }: PageFacts) {
  const main = headings.filter(({ level }) => level === 1)
  if (main.length === 0) return ouch('Headline', 'No main heading.', 'Give the page one h1.')
  if (main.length > 1) return meh('Headline', `${main.length} main headings are competing.`, 'Keep one h1.')
  return fine('Headline', 'One clear main heading.')
}

function judgeOrder({ headings }: PageFacts) {
  if (headings.length < 2) return null
  const jump = headings.findIndex(({ level }, i) => i > 0 && level > (headings[i - 1]?.level ?? 6) + 1)
  if (jump === -1) return fine('Heading order', `${plural(headings.length, 'heading')}, no levels skipped.`)
  return meh(
    'Heading order',
    `Jumps from h${headings[jump - 1]?.level} to h${headings[jump]?.level}.`,
    'Go down one level at a time.',
  )
}

function judgePictures({ pictures: { total, undescribed } }: PageFacts) {
  if (total === 0) return null
  if (undescribed === 0) return fine('Pictures', `${plural(total, 'picture')}, none left unexplained.`)
  const found = `${undescribed} of ${total} have no description.`
  const fix = 'Add alt text for people who cannot see them.'
  return undescribed / total <= 0.25 ? meh('Pictures', found, fix) : ouch('Pictures', found, fix)
}

function judgeLinks({ links: { total, nameless, vague } }: PageFacts) {
  if (total === 0) return null
  if (nameless > 0) {
    const found = `${nameless} of ${total} have no name.`
    const fix = 'Give icon links a label.'
    return nameless / total <= 0.05 ? meh('Links', found, fix) : ouch('Links', found, fix)
  }
  if (vague.length > 0) {
    return meh('Links', `${vague.length} of ${total} are vague, like “${vague[0]}”.`, 'Say where each link goes.')
  }
  return fine('Links', `${plural(total, 'link')}, all say where they go.`)
}

function judgePhones({ viewport }: PageFacts) {
  if (!viewport) return ouch('Phones', 'Not set up for small screens.', 'Add a viewport tag.')
  const largest = /maximum-scale\s*=\s*([\d.]+)/i.exec(viewport)?.[1]
  if (/user-scalable\s*=\s*(no|0)/i.test(viewport) || (largest && Number(largest) < 2)) {
    return meh('Phones', 'Stops people from zooming in.', 'Let them pinch.')
  }
  return fine('Phones', 'Set up for small screens.')
}

function judgeLanguage({ language }: PageFacts) {
  if (!language) return ouch('Language', 'Not declared.', 'Add lang to the html tag so it is read aloud properly.')
  return fine('Language', `Declared as “${language.slice(0, 12)}”.`)
}

function judgeShare({ shareImage }: PageFacts) {
  if (!shareImage) return meh('Share picture', 'Shared links will look empty.', 'Add an og:image.')
  return fine('Share picture', 'Ready for the group chat.')
}

function judgeBuzz({ buzzwords, words }: PageFacts) {
  if (words === 0) return null
  const [worst] = Object.entries(buzzwords).sort((a, b) => b[1] - a[1])
  if (!worst) return fine('Buzzwords', 'None. Thank you.')
  const total = Object.values(buzzwords).reduce((sum, count) => sum + count, 0)
  // One can happen to anyone.
  if (total === 1) return fine('Buzzwords', `Just one: “${worst[0]}”.`)
  const found = `${total} of them, led by “${worst[0]}”.`
  const fix = 'Say what it does instead.'
  return total <= 3 ? meh('Buzzwords', found, fix) : ouch('Buzzwords', found, fix)
}

const judges = [
  judgeTitle, judgeSummary, judgeHeadline, judgeOrder, judgePictures,
  judgeLinks, judgePhones, judgeLanguage, judgeShare, judgeBuzz,
]
const points: Record<Judgement, number> = { ouch: 0, meh: 0.5, fine: 1 }

/**
 * Turns facts into findings, worst first, and a score out of 100: full marks for
 * fine, half for meh, none for ouch. Checks that do not apply are left out.
 */
export function judgePage(facts: PageFacts) {
  const findings = judges.map((judge) => judge(facts)).filter((finding) => finding !== null)
  const earned = findings.reduce((sum, { judgement }) => sum + points[judgement], 0)
  return {
    score: Math.round((earned / findings.length) * 100),
    findings: findings.sort((a, b) => points[a.judgement] - points[b.judgement]),
  }
}
