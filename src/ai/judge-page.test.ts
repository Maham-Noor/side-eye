// @vitest-environment node
import { judgePage } from './judge-page'
import type { PageFacts } from './read-page'

const good: PageFacts = {
  title: 'Tiny gardens for small balconies',
  description: 'How to grow herbs, tomatoes and far too many chillies on two square metres of balcony.',
  language: 'en',
  viewport: 'width=device-width, initial-scale=1',
  shareImage: '/garden.jpg',
  headings: [{ level: 1, text: 'Tiny gardens' }, { level: 2, text: 'Herbs' }],
  pictures: { total: 3, undescribed: 0 },
  links: { total: 4, nameless: 0, vague: [] },
  words: 300,
  buzzwords: {},
}
const find = (facts: Partial<PageFacts>, check: string) =>
  judgePage({ ...good, ...facts }).findings.find((finding) => finding.check === check)

test('a careful page gets full marks and nothing to fix', () => {
  const { score, findings } = judgePage(good)
  expect(score).toBe(100)
  expect(findings).toHaveLength(10)
  expect(findings.every(({ fix }) => fix === undefined)).toBe(true)
})

test('an empty page gets the lowest marks, and checks that do not apply are left out', () => {
  const { score, findings } = judgePage({
    headings: [], pictures: { total: 0, undescribed: 0 }, links: { total: 0, nameless: 0, vague: [] }, words: 0, buzzwords: {},
  })
  expect(findings.map(({ check }) => check)).toEqual(['Title', 'Summary', 'Headline', 'Phones', 'Language', 'Share picture'])
  expect(score).toBe(8)
})

test('the worst findings come first', () => {
  const { findings } = judgePage({ ...good, shareImage: undefined, language: undefined })
  expect(findings.slice(0, 3).map(({ judgement }) => judgement)).toEqual(['ouch', 'meh', 'fine'])
})

test.each([
  ['Title', { title: 'Home' }, 'meh'],
  ['Title', { title: 'x'.repeat(66) }, 'meh'],
  ['Summary', { description: 'Short.' }, 'meh'],
  ['Headline', { headings: [{ level: 1, text: 'a' }, { level: 1, text: 'b' }] }, 'meh'],
  ['Heading order', { headings: [{ level: 1, text: 'a' }, { level: 4, text: 'b' }] }, 'meh'],
  ['Pictures', { pictures: { total: 4, undescribed: 1 } }, 'meh'],
  ['Pictures', { pictures: { total: 4, undescribed: 2 } }, 'ouch'],
  ['Links', { links: { total: 3, nameless: 1, vague: ['here'] } }, 'ouch'],
  ['Links', { links: { total: 100, nameless: 5, vague: [] } }, 'meh'],
  ['Links', { links: { total: 3, nameless: 0, vague: ['here'] } }, 'meh'],
  ['Phones', { viewport: 'width=device-width, maximum-scale=1' }, 'meh'],
  ['Phones', { viewport: 'width=device-width, maximum-scale=5' }, 'fine'],
  ['Buzzwords', { buzzwords: { synergy: 1 } }, 'fine'],
  ['Buzzwords', { buzzwords: { seamless: 2, unlock: 1 } }, 'meh'],
  ['Buzzwords', { buzzwords: { seamless: 3, unlock: 1 } }, 'ouch'],
] as const)('%s with %j is %s', (check, facts, judgement) => {
  const finding = find(facts as Partial<PageFacts>, check)
  expect(finding?.judgement).toBe(judgement)
  if (judgement !== 'fine') expect(finding?.fix).toBeTruthy()
})
