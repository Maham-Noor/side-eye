import dns from 'node:dns'
import http from 'node:http'
import https from 'node:https'
import { BlockList, isIP, type LookupFunction } from 'node:net'
import { pipeline, type Readable } from 'node:stream'
import zlib from 'node:zlib'

/**
 * Opens a public web page on behalf of a stranger. The address comes from the
 * person using the app, so this never touches private networks: every address
 * is checked at the moment of connecting, on every redirect.
 */

export const limits = { ms: 8_000, bytes: 2_000_000, redirects: 4 } as const

/** A failure explained in words that are safe to show to anyone. */
export class PageError extends Error {
  override name = 'PageError'
}

const messages = {
  private: 'That address is not on the public web, so we will not open it.',
  unknown: 'We could not find that site. Check the spelling.',
  slow: 'The page took too long to answer.',
  noConnection: 'The site would not connect.',
  circles: 'That link kept sending us somewhere else.',
  notAPage: 'That link is a file, not a web page.',
} as const

// Two lists, because one list would compare every IPv4 address with the IPv6 ranges too.
const reserved = { ipv4: new BlockList(), ipv6: new BlockList() }
for (const range of [
  '0.0.0.0/8', '10.0.0.0/8', '100.64.0.0/10', '127.0.0.0/8', '169.254.0.0/16', '172.16.0.0/12',
  '192.0.0.0/24', '192.0.2.0/24', '192.88.99.0/24', '192.168.0.0/16', '198.18.0.0/15',
  '198.51.100.0/24', '203.0.113.0/24', '224.0.0.0/4', '240.0.0.0/4',
]) {
  const [net = '', bits] = range.split('/')
  reserved.ipv4.addSubnet(net, Number(bits), 'ipv4')
}
for (const range of [
  '::/96', '::ffff:0:0/96', '64:ff9b::/96', '64:ff9b:1::/48', '100::/64', '2001::/23',
  '2001:db8::/32', '2002::/16', 'fc00::/7', 'fe80::/10', 'fec0::/10', 'ff00::/8',
]) {
  const [net = '', bits] = range.split('/')
  reserved.ipv6.addSubnet(net, Number(bits), 'ipv6')
}

export function isPublicAddress(address: string) {
  const version = isIP(address)
  if (version === 0) return false
  const family = version === 6 ? 'ipv6' : 'ipv4'
  return !reserved[family].check(address, family)
}

/** Resolves a name and refuses it if any of its addresses is private. */
const publicLookup: LookupFunction = (hostname, options, callback) => {
  dns.lookup(hostname, { ...options, all: true }, (error, addresses) => {
    if (error) return callback(new PageError(messages.unknown), '', 0)
    const [first] = addresses
    if (!first || !addresses.every(({ address }) => isPublicAddress(address))) {
      return callback(new PageError(messages.private), '', 0)
    }
    if (options.all) callback(null, addresses)
    else callback(null, first.address, first.family)
  })
}

function checkUrl(url: URL) {
  const host = url.hostname.replace(/^\[|\]$/g, '')
  const isWeb = url.protocol === 'https:' || url.protocol === 'http:'
  // Names are checked in publicLookup. Bare IP addresses skip the lookup, so check them here.
  const isPrivate = isIP(host) !== 0 && !isPublicAddress(host)
  if (!isWeb || url.port || url.username || url.password || isPrivate) {
    throw new PageError(messages.private)
  }
}

function open(url: URL, signal: AbortSignal) {
  return new Promise<http.IncomingMessage>((resolve, reject) => {
    const client = url.protocol === 'https:' ? https : http
    client
      .get(
        url,
        {
          signal,
          lookup: publicLookup,
          headers: {
            accept: 'text/html,application/xhtml+xml',
            'accept-encoding': 'gzip, deflate, br',
            'accept-language': 'en;q=0.9,*;q=0.5',
            'user-agent': 'Mozilla/5.0 (compatible; side-eye/1.0)',
          },
        },
        resolve,
      )
      .on('error', reject)
  })
}

function explainStatus(status: number) {
  if (status === 404 || status === 410) return `There is no page at that address (${status}).`
  if (status >= 500) return `The site is having trouble of its own (${status}).`
  return `The site turned us away (${status}).`
}

const decoders: Record<string, () => zlib.Gunzip | zlib.Inflate | zlib.BrotliDecompress> = {
  gzip: () => zlib.createGunzip(),
  deflate: () => zlib.createInflate(),
  br: () => zlib.createBrotliDecompress(),
}

/** Reads the unpacked page up to the size limit, so a small zip cannot become a huge page. */
async function readBody(response: http.IncomingMessage) {
  const decoder = decoders[response.headers['content-encoding'] ?? '']?.()
  const body: Readable = decoder ? pipeline(response, decoder, () => {}) : response
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of body as AsyncIterable<Buffer>) {
    chunks.push(chunk)
    size += chunk.length
    if (size >= limits.bytes) break
  }
  response.destroy()
  return Buffer.concat(chunks).subarray(0, limits.bytes)
}

function decode(body: Buffer, contentType: string) {
  const declared =
    /charset=["']?([\w-]+)/i.exec(contentType) ??
    /<meta[^>]+charset=["']?([\w-]+)/i.exec(body.subarray(0, 1024).toString('latin1'))
  try {
    return new TextDecoder(declared?.[1] ?? 'utf-8').decode(body)
  } catch {
    return new TextDecoder().decode(body)
  }
}

export type FetchedPage = { url: string; html: string; seconds: number }

export async function fetchPage(address: string, signal?: AbortSignal): Promise<FetchedPage> {
  const startedAt = performance.now()
  const deadline = AbortSignal.timeout(limits.ms)
  const either = signal ? AbortSignal.any([signal, deadline]) : deadline

  try {
    let url = new URL(address)
    for (let hops = 0; hops <= limits.redirects; hops++) {
      checkUrl(url)
      const response = await open(url, either)
      const status = response.statusCode ?? 0

      if (status >= 300 && status < 400 && response.headers.location) {
        response.destroy()
        url = new URL(response.headers.location, url)
        continue
      }
      if (status < 200 || status >= 300) {
        response.destroy()
        throw new PageError(explainStatus(status))
      }
      const contentType = response.headers['content-type'] ?? 'text/html'
      if (!/^\s*(text\/html|application\/xhtml\+xml)/i.test(contentType)) {
        response.destroy()
        throw new PageError(messages.notAPage)
      }
      const html = decode(await readBody(response), contentType)
      return { url: url.href, html, seconds: (performance.now() - startedAt) / 1000 }
    }
    throw new PageError(messages.circles)
  } catch (error) {
    if (signal?.aborted || error instanceof PageError) throw error
    throw new PageError(deadline.aborted ? messages.slow : messages.noConnection)
  }
}
