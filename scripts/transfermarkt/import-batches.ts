// Turn the browser-collected batch-*.txt lines into .cache/tm/rows.json.
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { CACHE_DIR, datasetPages, writeRows } from './cache.js'
import type { TmStatsRow } from './parse.js'

const pages = datasetPages()
const rows: Record<string, TmStatsRow[]> = {}

for (const f of readdirSync(CACHE_DIR).filter((f) => /^batch-\d+\.txt$/.test(f))) {
  for (const line of readFileSync(join(CACHE_DIR, f), 'utf-8').split(/\r?\n/)) {
    if (!line.trim()) continue
    const [idx, status, body] = line.split('|')
    const page = pages[Number(idx)]
    if (!page) throw new Error(`${f}: no page for index ${idx}`)
    if (status !== '200' || body === 'NOTABLE') throw new Error(`${f}: page ${idx} (${page.club} ${page.season}) failed: ${status}`)
    rows[page.url] = body.split(';').filter(Boolean).map((entry) => {
      const parts = entry.split(',')
      const [tmId, num, apps, goals, assists] = parts
      return {
        tmId,
        name: parts.slice(5).join(',').trim(),
        number: num === '' ? null : Number(num),
        apps: Number(apps),
        goals: Number(goals),
        assists: Number(assists),
      }
    })
  }
}

const missing = pages.filter((p) => !rows[p.url])
if (missing.length) throw new Error(`Missing pages: ${missing.map((p) => `${p.club} ${p.season}`).join(', ')}`)
writeRows(rows)
console.log(`✅ ${Object.keys(rows).length} pages → rows.json`)
