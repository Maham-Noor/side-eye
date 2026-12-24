// @vitest-environment node
import { readPage } from './read-page'

test('reads what a page says about itself', () => {
  const facts = readPage(`<!doctype html><html lang="en"><head><title> My  page </title>
    <meta name="description" content="About me"><meta name="viewport" content="width=device-width">
    <meta property="og:image" content="/me.png"><style>p { color: red }</style></head>
    <body><h1>Hello<br>there</h1><h3>Skipped</h3><p>Some w<b>or</b>ds.</p><script>var ignored = 1</script></body></html>`)
  expect(facts).toMatchObject({
    title: 'My page',
    description: 'About me',
    language: 'en',
    viewport: 'width=device-width',
    shareImage: '/me.png',
    headings: [{ level: 1, text: 'Hello there' }, { level: 3, text: 'Skipped' }],
    words: 5,
    opening: 'Hello there Skipped Some words.',
  })
})

test('an almost empty page has nothing optional and does not break', () => {
  expect(readPage('')).toEqual({
    headings: [],
    pictures: { total: 0, undescribed: 0 },
    links: { total: 0, nameless: 0, vague: [] },
    words: 0,
    buzzwords: {},
  })
})

test('copes with a missing </head>, and does not take a drawing’s title for the page’s', () => {
  const facts = readPage('<html><head><body><svg><title>Logo</title></svg><h1>Still here</h1>')
  expect(facts.title).toBeUndefined()
  expect(facts.headings).toEqual([{ level: 1, text: 'Still here' }])
})

test('tells decoration from pictures nobody described', () => {
  const { pictures } = readPage('<img alt=""><img alt="A cat"><img src="x.png"><img role="presentation"><noscript><img></noscript>')
  expect(pictures).toEqual({ total: 4, undescribed: 1 })
})

test('finds links that do not say where they go', () => {
  const { links } = readPage(`<a href="/a">Read more</a><a href="/b"><svg></svg></a><a href="/c"><img alt="Shop"></a>
    <a href="/d" aria-label="Menu"></a><a href="/e">Prices</a><a name="anchor"></a>`)
  expect(links).toEqual({ total: 5, nameless: 1, vague: ['read more'] })
})

test('does not read what is hidden from everyone or from screen readers', () => {
  const facts = readPage(`<h1><span>Let me look.</span><span aria-hidden="true"><b>l<br>k</b><img></span></h1>
    <div hidden><a href="/x"></a><h2>Later</h2></div><p>After</p>`)
  expect(facts.headings).toEqual([{ level: 1, text: 'Let me look.' }])
  expect(facts).toMatchObject({ words: 4, links: { total: 0 }, pictures: { total: 0 } })
})

test('counts buzzwords in the text only', () => {
  const { buzzwords } = readPage('<p>Seamless. Unlock seamless growth.</p><script>"seamless"</script>')
  expect(buzzwords).toEqual({ seamless: 2, unlock: 1 })
})

test('a page made of 400 thousand nested tags cannot keep the server busy', () => {
  const startedAt = performance.now()
  expect(readPage('<h1>Top</h1>' + '<div>'.repeat(400_000)).headings).toHaveLength(1)
  expect(performance.now() - startedAt).toBeLessThan(1000)
})

test('a long, flat page is read to the end', () => {
  expect(readPage('<p>word<br>word</p><img alt="">'.repeat(5000)).words).toBe(10_000)
})
