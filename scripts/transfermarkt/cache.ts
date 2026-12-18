import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { clStatsUrl } from './clubs.js'
import type { TmStatsRow } from './parse.js'

// Transfermarkt answers plain scripted requests with an empty bot-check
// response, so the pages are loaded in a normal browser instead
// (collect-in-browser.js), which extracts each page's rows. The extracted rows
// are stored here, keyed by page URL. Everything downstream reads only this.
export const CACHE_DIR = resolve(import.meta.dirname, '..', '.cache', 'tm')
const ROWS_FILE = join(CACHE_DIR, 'rows.json')
const RAW_DIR = resolve(import.meta.dirname, '..', '..', 'data', 'raw')

export type Page = { club: string; season: string; url: string }

/** Every club-season in data/raw, in file then season order. */
export function datasetPages(): Page[] {
  const pages: Page[] = []
  for (const f of readdirSync(RAW_DIR).filter((f) => f.endsWith('.json')).sort()) {
    const seasons = JSON.parse(readFileSync(join(RAW_DIR, f), 'utf-8')) as { club: string; season: string }[]
    for (const cs of seasons) pages.push({ club: cs.club, season: cs.season, url: clStatsUrl(cs.club, cs.season) })
  }
  return pages
}

export function readRows(): Record<string, TmStatsRow[]> {
  if (!existsSync(ROWS_FILE)) throw new Error(`No ${ROWS_FILE}. Collect pages in the browser, then run import-batches.ts.`)
  return JSON.parse(readFileSync(ROWS_FILE, 'utf-8'))
}

export function writeRows(rows: Record<string, TmStatsRow[]>): void {
  mkdirSync(CACHE_DIR, { recursive: true })
  writeFileSync(ROWS_FILE, JSON.stringify(rows, null, 1), 'utf-8')
}
