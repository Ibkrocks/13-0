// Write Transfermarkt squad numbers, CL goals and assists into data/raw/*.json
// and produce data/reports/transfermarkt-report.md. Apps are replaced with Transfermarkt's; ratings are never touched.
//   npx tsx transfermarkt/apply.ts [--only "Real Madrid 2012-13"]
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { clStatsUrl } from './clubs.js'
import { readRows } from './cache.js'
import { matchPlayers } from './match.js'
import type { TmStatsRow } from './parse.js'

type RawPlayer = {
  id: string; name: string; cl_appearances: number
  squad_number?: number; cl_goals?: number; cl_assists?: number
  [k: string]: unknown
}
type RawSeason = { club: string; season: string; players: RawPlayer[] }

const ROOT = resolve(import.meta.dirname, '..', '..')
const RAW_DIR = join(ROOT, 'data', 'raw')
const REPORT = join(ROOT, 'data', 'reports', 'transfermarkt-report.md')
const overrides: Record<string, string> = JSON.parse(
  readFileSync(join(import.meta.dirname, 'nameOverrides.json'), 'utf-8')
)

/** The raw files' hand-kept layout: season fields on their own lines, one player per line. */
function formatRaw(seasons: RawSeason[]): string {
  const inline = (o: object) => '{ ' + Object.entries(o).map(([k, v]) => `${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(', ') + ' }'
  const blocks = seasons.map(({ players, ...head }) => {
    const headLines = Object.entries(head).map(([k, v]) => `    ${JSON.stringify(k)}: ${JSON.stringify(v)},`)
    return ['  {', ...headLines, '    "players": [', players.map((p) => '      ' + inline(p)).join(',\n'), '    ]', '  }'].join('\n')
  })
  return '[\n' + blocks.join(',\n') + '\n]\n'
}

const onlyIdx = process.argv.indexOf('--only')
const only = onlyIdx >= 0 ? process.argv[onlyIdx + 1] : null

const rowsByUrl = readRows()
const lines: string[] = ['# Transfermarkt import report', '',
  'Squad numbers, Champions League apps, goals and assists as listed by Transfermarkt (group stage onward).', '']
const totals = { players: 0, numbers: 0, stats: 0, unmatched: 0, appsDiff: 0 }

for (const file of readdirSync(RAW_DIR).filter((f) => f.endsWith('.json')).sort()) {
  const path = join(RAW_DIR, file)
  const seasons: RawSeason[] = JSON.parse(readFileSync(path, 'utf-8'))
  let touched = false

  for (const cs of seasons) {
    const label = `${cs.club} ${cs.season}`
    if (only && only !== label) continue
    touched = true
    const rows: TmStatsRow[] = rowsByUrl[clStatsUrl(cs.club, cs.season)] ?? []
    const byTm = new Map(rows.map((r) => [r.tmId, r]))
    const { matched, unmatched } = matchPlayers(cs.players, rows, overrides)
    const tmFor = new Map(matched.map((m) => [m.playerId, byTm.get(m.tmId)!]))

    const section: string[] = []
    let numbers = 0
    for (const p of cs.players) {
      delete p.squad_number
      delete p.cl_goals
      delete p.cl_assists
      const tm = tmFor.get(p.id)
      if (!tm) continue
      if (tm.number !== null) { p.squad_number = tm.number; numbers++ }
      p.cl_goals = tm.goals
      p.cl_assists = tm.assists
      if (tm.apps !== p.cl_appearances) {
        section.push(`- Apps updated: ${p.name} — was ${p.cl_appearances}, Transfermarkt ${tm.apps}`)
        totals.appsDiff++
        p.cl_appearances = tm.apps // decided 2026-12-18: Transfermarkt is the source for apps too
      }
    }
    for (const id of unmatched) {
      const p = cs.players.find((x) => x.id === id)!
      section.push(`- **Unmatched:** ${p.name} (\`${id}\`)`)
    }
    const usedTm = new Set(matched.map((m) => m.tmId))
    for (const r of rows.filter((r) => !usedTm.has(r.tmId))) {
      section.push(`- Not in our data: ${r.name} (tm ${r.tmId}, ${r.apps} apps, ${r.goals} goals)`)
    }

    totals.players += cs.players.length
    totals.numbers += numbers
    totals.stats += matched.length
    totals.unmatched += unmatched.length
    lines.push(`## ${label}`, '',
      `${matched.length}/${cs.players.length} matched · ${numbers} squad numbers · goals ${cs.players.reduce((s, p) => s + (p.cl_goals ?? 0), 0)}`, '',
      ...(section.length ? section : ['- All matched, apps agree']), '')
  }
  if (touched) writeFileSync(path, formatRaw(seasons), 'utf-8')
}

lines.splice(4, 0,
  `**Summary:** ${totals.stats}/${totals.players} players matched · ${totals.numbers} squad numbers · ` +
  `${totals.unmatched} unmatched · ${totals.appsDiff} apps updated`, '')
if (!only) {
  mkdirSync(join(ROOT, 'data', 'reports'), { recursive: true })
  writeFileSync(REPORT, lines.join('\n'), 'utf-8')
}
console.log(lines[4])
