import { readFileSync } from 'node:fs'

const css = readFileSync('src/app/globals.css', 'utf8')

function colour(name: string) {
  const hex = new RegExp(`--color-${name}: #([0-9a-f]{6});`).exec(css)?.[1]
  if (!hex) throw new Error(`No colour called ${name}`)
  return hex
}

function luminance(hex: string) {
  const [r = 0, g = 0, b = 0] = [0, 2, 4]
    .map((start) => parseInt(hex.slice(start, start + 2), 16) / 255)
    .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}

function contrast(a: string, b: string) {
  const [low = 0, high = 0] = [luminance(colour(a)), luminance(colour(b))].sort((x, y) => x - y)
  return (high + 0.05) / (low + 0.05)
}

// Automated accessibility checks cannot read text on gradients, so every text
// colour is checked here against each colour it can sit on.
test.each([
  ['ink', 'pistachio'],
  ['ink', 'pistachio-pale'],
  ['ink', 'persimmon'],
  ['ink', 'orchid'],
  ['ink', 'butter'],
  ['ink', 'mint'],
  ['ink-soft', 'pistachio'],
  ['ink-soft', 'pistachio-pale'],
  ['ink-soft', 'pistachio-deep'],
  ['cherry', 'pistachio'],
  ['cherry', 'butter'],
  ['blush', 'cherry'],
  ['pistachio', 'ink'],
  ['butter', 'ink'],
  ['mint', 'ink'],
  ['persimmon', 'ink'],
])('%s text on %s has at least 4.5:1 contrast', (text, background) => {
  expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5)
})
