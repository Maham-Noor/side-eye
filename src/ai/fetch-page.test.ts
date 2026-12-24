// @vitest-environment node
import dns from 'node:dns'
import zlib from 'node:zlib'
import { pretendSite } from '../../tests/support/pretend-site'
import { fetchPage, isPublicAddress, limits } from './fetch-page'

type Site = Awaited<ReturnType<typeof pretendSite>>
let site: Site

beforeAll(async () => {
  site = await pretendSite((request, response) => {
    const html = (body: string | Buffer, headers = {}) =>
      response.writeHead(200, { 'content-type': 'text/html; charset=utf-8', ...headers }).end(body)
    switch (request.url) {
      case '/page': return html('<h1>Héllo</h1>')
      case '/zipped': return html(zlib.gzipSync('<h1>Unzipped</h1>'), { 'content-encoding': 'gzip' })
      case '/bomb': return html(zlib.gzipSync('a'.repeat(30_000_000)), { 'content-encoding': 'gzip' })
      case '/latin': return html(Buffer.from('caf\xe9', 'latin1'), { 'content-type': 'text/html; charset=iso-8859-1' })
      case '/moved': return response.writeHead(302, { location: '/page' }).end()
      case '/circle': return response.writeHead(302, { location: '/circle' }).end()
      case '/inside': return response.writeHead(302, { location: 'http://169.254.169.254/latest/meta-data' }).end()
      case '/file': return html('%PDF', { 'content-type': 'application/pdf' })
      case '/slow': return
      case '/blocked': return response.writeHead(403).end()
      case '/broken': return response.writeHead(500).end()
      default: return response.writeHead(404).end()
    }
  })
})
afterAll(() => site.close())
beforeEach(() => void site.get.mockClear())

test('reads a page, with its accents', async () => {
  const page = await fetchPage('http://site.test/page')
  expect(page).toMatchObject({ url: 'http://site.test/page', html: '<h1>Héllo</h1>' })
  expect((await fetchPage('http://site.test/latin')).html).toBe('café')
})

test('unpacks zipped pages, and stops at the size limit', async () => {
  expect((await fetchPage('http://site.test/zipped')).html).toBe('<h1>Unzipped</h1>')
  expect((await fetchPage('http://site.test/bomb')).html).toHaveLength(limits.bytes)
})

test('follows a redirect and says where it ended up', async () => {
  expect((await fetchPage('http://site.test/moved')).url).toBe('http://site.test/page')
})

test.each([
  ['/missing', 'There is no page at that address (404).'],
  ['/blocked', 'The site turned us away (403).'],
  ['/broken', 'The site is having trouble of its own (500).'],
  ['/file', 'That link is a file, not a web page.'],
  ['/circle', 'That link kept sending us somewhere else.'],
  ['/inside', 'That address is not on the public web, so we will not open it.'],
])('%s is explained in plain words', async (path, message) => {
  await expect(fetchPage(`http://site.test${path}`)).rejects.toThrow(message)
})

test('gives up on a page that never answers', async () => {
  const timeout = vi.spyOn(AbortSignal, 'timeout').mockImplementation(() => {
    const controller = new AbortController()
    setTimeout(() => controller.abort(), 50)
    return controller.signal
  })
  await expect(fetchPage('http://site.test/slow')).rejects.toThrow('The page took too long to answer.')
  timeout.mockRestore()
})

test.each([
  'http://127.0.0.1/', 'http://2130706433/', 'http://0x7f.1/', 'http://10.0.0.8/', 'http://192.168.1.1/',
  'http://169.254.169.254/latest/meta-data', 'http://[::1]/', 'http://[::ffff:127.0.0.1]/', 'http://[fd00::1]/',
  'http://site.test:8080/', 'http://user:password@site.test/', 'file:///etc/passwd',
])('never connects to %s', async (address) => {
  await expect(fetchPage(address)).rejects.toThrow('not on the public web')
  expect(site.get).not.toHaveBeenCalled()
})

test('a public name that points to a private address is refused', async () => {
  site.get.mockRestore()
  const lookup = vi.spyOn(dns, 'lookup').mockImplementation(((
    _name: string,
    _options: object,
    callback: (error: null, addresses: dns.LookupAddress[]) => void,
  ) => callback(null, [{ address: '93.184.215.14', family: 4 }, { address: '10.0.0.8', family: 4 }])) as typeof dns.lookup)
  await expect(fetchPage('http://sneaky.test/')).rejects.toThrow('not on the public web')
  await expect(fetchPage('https://sneaky.test/')).rejects.toThrow('not on the public web')
  lookup.mockRestore()
})

test('knows public addresses from reserved ones', () => {
  expect(['93.184.215.14', '2606:4700::6810:84e5'].every(isPublicAddress)).toBe(true)
  expect(['100.64.0.1', '172.20.0.1', '0.0.0.0', '::', 'fe80::1', 'nonsense'].some(isPublicAddress)).toBe(false)
})
