import { pageName, toPageUrl } from './page-url'

test.each([
  ['example.com', 'https://example.com/'],
  ['  www.example.com/about ', 'https://www.example.com/about'],
  ['http://example.com', 'http://example.com/'],
  ['example.com:8080/a', 'https://example.com:8080/a'],
])('reads "%s" as %s', (typed, url) => {
  expect(toPageUrl(typed)).toBe(url)
})

test.each(['', '   ', 'hello', 'my page.com', 'mailto:me@example.com', 'javascript:alert(1)', 'ftp://example.com', '.com'])(
  'refuses "%s"',
  (typed) => {
    expect(toPageUrl(typed)).toBeNull()
  },
)

test('shortens an address for showing', () => {
  expect(pageName('https://www.example.com/')).toBe('example.com')
  expect(pageName('http://example.com/about')).toBe('example.com/about')
})
