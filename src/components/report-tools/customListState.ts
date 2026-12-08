import type { CatalogEntity, ListDefinition } from '@/services/api/reportToolsApi'

export type FilterValues = Record<string, string | boolean>

/** Definition sent to the API: chosen columns in catalog order, only filters with a value. */
export function buildDefinition(
  entity: CatalogEntity | undefined, columns: string[], filters: FilterValues,
): ListDefinition | null {
  if (!entity || columns.length === 0) {return null}
  const order = entity.columns.map((c) => c.key)
  const chosen = order.filter((k) => columns.includes(k))
  const clean: Record<string, string | boolean> = {}
  for (const f of entity.filters) {
    const v = filters[f.key]
    if (v === undefined || v === '' || v === false) {continue}
    clean[f.key] = v
  }
  return { entity: entity.key, columns: chosen, filters: clean }
}

export function toggleColumn(columns: string[], key: string): string[] {
  return columns.includes(key) ? columns.filter((c) => c !== key) : [...columns, key]
}

export function filtersFromDefinition(filters: Record<string, string | number | boolean>): FilterValues {
  return Object.fromEntries(Object.entries(filters).map(([k, v]) => [k, typeof v === 'boolean' ? v : String(v)]))
}
