import { supabaseServer } from '../../../ama/lib/server'
import { boundedJson } from '../response-limits'

export type TerrainAction = 'dem' | 'satellite'
// Existing development-only tests are preserved; deployments must authenticate and consume a quota.
export async function authorizeTerrain(action: TerrainAction): Promise<Response | null> {
  if (process.env.NODE_ENV === 'development') return null
  try {
    const client = await supabaseServer()
    const { data: { user }, error } = await client.auth.getUser()
    if (error || !user) return boundedJson({ error: 'Inicie sesión en AMA para utilizar Terrain Ultra.' }, 401)
    const { data, error: quotaError } = await client.rpc('ama_consume_terrain_quota', { p_kind: action })
    if (quotaError || typeof data !== 'boolean') return boundedJson({ error: 'El control de consumo de Terrain no está disponible. Intente más tarde.' }, 503)
    if (!data) return boundedJson({ error: 'Límite temporal de consultas de Terrain alcanzado. Intente más tarde.' }, 429)
    return null
  } catch {
    return boundedJson({ error: 'El control de acceso de Terrain no está disponible. Intente más tarde.' }, 503)
  }
}
