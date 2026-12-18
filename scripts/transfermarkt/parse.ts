import { parse } from 'node-html-parser'

export type TmStatsRow = {
  tmId: string
  name: string
  number: number | null // null when Transfermarkt shows "-"
  apps: number
  goals: number // Transfermarkt prints "-" for zero
  assists: number
}

function toInt(text: string): number | null {
  const t = text.trim()
  return /^\d+$/.test(t) ? Number(t) : null
}

/**
 * Parse a club's "Squad statistics (Detailed view)" page filtered to one
 * competition. Columns: #, player, age, nat, in squad, apps, goals, assists, ...
 * Players listed but never used have a single "Not used" cell after "in squad".
 */
export function parseClStats(html: string): TmStatsRow[] {
  const root = parse(html)
  const table = root.querySelector('table.items')
  if (!table) throw new Error('No stats table (table.items) on page')
  const body = table.querySelector('tbody')
  if (!body) return []

  const rows: TmStatsRow[] = []
  for (const tr of body.childNodes) {
    if (!('tagName' in tr) || (tr as { tagName: string }).tagName !== 'TR') continue
    const row = tr as unknown as ReturnType<typeof parse>
    const cells = row.childNodes.filter(
      (n) => 'tagName' in n && (n as { tagName: string }).tagName === 'TD'
    ) as unknown as ReturnType<typeof parse>[]
    const link = row.querySelector('a[href*="/profil/spieler/"]')
    if (!link || cells.length < 6) continue

    const tmId = (link.getAttribute('href') ?? '').split('/spieler/')[1]?.split(/[/?#]/)[0] ?? ''
    const name = (link.getAttribute('title') ?? link.text).trim()
    const number = toInt(cells[0].text)
    const apps = toInt(cells[5].text) ?? 0
    const goals = apps > 0 ? toInt(cells[6]?.text ?? '') ?? 0 : 0
    const assists = apps > 0 ? toInt(cells[7]?.text ?? '') ?? 0 : 0
    rows.push({ tmId, name, number, apps, goals, assists })
  }
  return rows
}
