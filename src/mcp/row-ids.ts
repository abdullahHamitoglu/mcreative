import type { Plugin } from 'payload'

type Row = Record<string, unknown>

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && !Array.isArray(value)

const contentOf = (row: Row): string =>
  JSON.stringify(
    Object.entries(row)
      .filter(([key, value]) => key !== 'id' && value !== null && value !== undefined && value !== '')
      .sort(([a], [b]) => (a < b ? -1 : 1)),
  )

function matchRows(next: unknown[], previous: unknown[]): unknown[] {
  const oldRows = previous.filter((row): row is Row => isRow(row) && Boolean(row.id))
  const oldIds = new Set(oldRows.map((row) => row.id))
  // Payload has already given every item without an id a new one, so an unknown id means "no id".
  const matched = (row: Row) => oldIds.has(row.id)
  const sent = new Set(next.filter(isRow).map((row) => row.id))
  const free = new Set(oldRows.filter((row) => !sent.has(row.id)))
  const take = (row: Row | undefined): Row | undefined => (row && free.delete(row) ? row : undefined)

  const same = next.map((row) => (isRow(row) && !matched(row) ? take([...free].find((old) => contentOf(old) === contentOf(row))) : undefined))
  return next.map((row, i) => {
    if (!isRow(row) || matched(row)) return row
    const old = same[i] ?? take(previous[i] as Row | undefined)
    return old ? { ...keepRowIds(row, old), id: old.id } : row
  })
}

/**
 * Gives the items of a list the ids they had before: first the items that did not change, wherever they
 * are now, then the rest by position.
 */
export function keepRowIds<T>(next: T, previous: unknown): T {
  if (Array.isArray(next)) return Array.isArray(previous) ? (matchRows(next, previous) as T) : next
  if (!isRow(next) || !isRow(previous)) return next
  return Object.fromEntries(Object.entries(next).map(([key, value]) => [key, keepRowIds(value, previous[key])])) as T
}

/**
 * The MCP tools do not accept the id of a list item. Payload finds the other languages of an item by that
 * id, so without this an English change to a gallery would erase its Arabic and Turkish captions.
 */
export const keepRowIdsPlugin: Plugin = (config) => ({
  ...config,
  collections: config.collections?.map((collection) => ({
    ...collection,
    hooks: {
      ...collection.hooks,
      beforeValidate: [
        ...(collection.hooks?.beforeValidate ?? []),
        ({ data, originalDoc, req }) => (req.payloadAPI === 'MCP' && data ? keepRowIds(data, originalDoc) : data),
      ],
    },
  })),
  globals: config.globals?.map((global) => ({
    ...global,
    hooks: {
      ...global.hooks,
      beforeValidate: [
        ...(global.hooks?.beforeValidate ?? []),
        ({ data, originalDoc, req }) => (req.payloadAPI === 'MCP' ? keepRowIds(data, originalDoc) : data),
      ],
    },
  })),
})
