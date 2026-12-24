import http, { type RequestListener } from 'node:http'
import type { AddressInfo } from 'node:net'

/**
 * Runs a site on this computer and sends every http:// page request to it, so
 * tests never use the internet. The address checks still see the original
 * address, because only the last step, the connection, is replaced.
 */
export async function pretendSite(listener: RequestListener) {
  const realGet = http.get
  const server = http.createServer(listener)
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve))
  const { port } = server.address() as AddressInfo

  const get = vi.spyOn(http, 'get').mockImplementation(((
    url: URL,
    { signal, headers }: http.RequestOptions,
    onResponse: (response: http.IncomingMessage) => void,
  ) =>
    realGet(
      { host: '127.0.0.1', port, path: url.pathname, signal, headers: { ...headers, host: url.host } },
      onResponse,
    )) as typeof http.get)

  return {
    get,
    close: () => {
      get.mockRestore()
      server.closeAllConnections()
      server.close()
    },
  }
}
