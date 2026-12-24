// @vitest-environment node
import { pretendSite } from '../../../../tests/support/pretend-site'
import { POST } from './route'

const send = (body: string) => POST(new Request('http://localhost/api/review', { method: 'POST', body }))

beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => {}))
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test.each(['', 'nonsense', '{}', '{"url":7}', '{"url":"not a link"}', '{"url":"javascript:alert(1)"}'])(
  'refuses %j before asking the AI anything',
  async (body) => {
    const response = await send(body)
    expect(response.status).toBe(400)
    expect(await response.text()).toBe('That is not a web address we can open.')
  },
)

test('without a key it says so politely', async () => {
  vi.stubEnv('GEMINI_API_KEY', ' ')
  const response = await send('{"url":"example.com"}')
  expect(response.status).toBe(503)
  expect(await response.text()).toBe('The critic is not connected yet.')
})

test('more than a handful of looks in a minute is answered with 429 and a time to wait', async () => {
  vi.stubEnv('GEMINI_API_KEY', 'pretend-key')
  vi.stubGlobal('fetch', async () => new Response('', { status: 400 }))
  const look = () =>
    POST(
      new Request('http://localhost/api/review', {
        method: 'POST',
        body: '{"url":"example.com"}',
        headers: { 'x-real-ip': '1.2.3.4' },
      }),
    )
  for (let i = 0; i < 6; i++) expect((await look()).status).toBe(200)
  const response = await look()
  expect(response.status).toBe(429)
  expect(Number(response.headers.get('retry-after'))).toBeGreaterThan(50)
})

test('with a key, Gemini calls the tool, gets the report back, and gives a verdict', async () => {
  const site = await pretendSite((_request, response) =>
    response.writeHead(200, { 'content-type': 'text/html' }).end('<title>A page about chairs</title><h1>Chairs</h1>'),
  )
  const asked: { headers: Headers; body: string }[] = []
  const answers = [
    [{ functionCall: { name: 'inspectPage', args: { url: 'http://chairs.test/' } } }],
    [{ text: 'Lovely chairs.' }],
  ]
  vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
    const parts = answers[asked.length]
    asked.push({ headers: new Headers(init.headers), body: String(init.body) })
    const answer = { candidates: [{ content: { role: 'model', parts }, finishReason: 'STOP' }] }
    return new Response(`data: ${JSON.stringify(answer)}\n\n`, { headers: { 'content-type': 'text/event-stream' } })
  })
  vi.stubEnv('GEMINI_API_KEY', 'pretend-key')

  const text = await (await send('{"url":"http://chairs.test/"}')).text()
  site.close()

  expect(text).toContain('"type":"tool-output-available"')
  expect(text).toContain('A page about chairs')
  expect(text).toContain('Lovely chairs.')
  expect(text).not.toContain('pretend-key')
  expect(asked).toHaveLength(2)
  expect(asked[0]?.headers.get('x-goog-api-key')).toBe('pretend-key')
  expect(asked[0]?.body).toContain('"allowedFunctionNames":["inspectPage"]')
  expect(asked[1]?.body).toContain('A page about chairs')
})
