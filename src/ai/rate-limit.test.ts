// @vitest-environment node
import { lookLimit, secondsToWait } from './rate-limit'

test('allows a handful of looks, then says how long to wait, per visitor', () => {
  for (let i = 0; i < lookLimit.looks; i++) expect(secondsToWait('a', 1000 + i * 1000)).toBe(0)
  expect(secondsToWait('a', 11_000)).toBe(50)
  expect(secondsToWait('b', 11_000)).toBe(0)
  expect(secondsToWait('a', 61_000)).toBe(0)
  expect(secondsToWait('a', 61_000)).toBe(1)
})
