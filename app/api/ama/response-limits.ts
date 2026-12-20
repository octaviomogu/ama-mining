// Common bounded JSON transport for geospatial endpoints (server only).
export const MAX_JSON_BYTES = 4_000_000
export class PayloadLimitError extends Error {
  constructor() { super('La respuesta o solicitud excede el límite de datos.') }
}
export async function readBoundedJson(input: Request | Response, limit: number): Promise<unknown> {
  const declared = input.headers.get('content-length')
  if (declared !== null && (!/^\d+$/.test(declared) || Number(declared) > limit)) throw new PayloadLimitError()
  if (!input.body) throw new SyntaxError('Contenido vacío.')
  const reader = input.body.getReader(), decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0, content = ''
  try {
    for (;;) {
      const { done, value } = await reader.read()
      if (done) break
      bytes += value.byteLength
      if (bytes > limit) throw new PayloadLimitError()
      content += decoder.decode(value, { stream: true })
    }
    return JSON.parse(content + decoder.decode())
  } catch (e) {
    void reader.cancel().catch(() => {})
    throw e
  } finally { reader.releaseLock() }
}
export function boundedJson(data: unknown, status = 200, extraHeaders: Record<string, string> = {}): Response {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'private, no-store', ...extraHeaders }
  const source = JSON.stringify(data)
  if (new TextEncoder().encode(source).byteLength > MAX_JSON_BYTES)
    return new Response(JSON.stringify({ error: 'Resultado demasiado grande. Reduzca el área y vuelva a consultar.' }), { status: 413, headers })
  return new Response(source, { status, headers })
}
