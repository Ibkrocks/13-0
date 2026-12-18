type Named = { id: string; name: string }
type TmNamed = { tmId: string; name: string }

export type MatchResult = {
  matched: Array<{ playerId: string; tmId: string }>
  unmatched: string[] // our player ids
}

/** Lowercase, no accents, no punctuation, single spaces; German "ue/oe/ae" folded to match ü/ö/ä. */
export function normaliseName(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/ß/g, 'ss')
    .replace(/ø/gi, 'o')
    .replace(/ł/gi, 'l')
    .replace(/ı/g, 'i')
    .toLowerCase()
    .replace(/-/g, ' ')
    .replace(/[^a-z ]/g, '')
    .replace(/ue/g, 'u')
    .replace(/oe/g, 'o')
    .replace(/ae/g, 'a')
    .replace(/\s+/g, ' ')
    .trim()
}

const words = (n: string) => new Set(n.split(' ').filter(Boolean))
const isSubset = (a: Set<string>, b: Set<string>) => [...a].every((w) => b.has(w))

/**
 * Match our players to Transfermarkt rows: override, then exact normalised
 * name, then a whole-word subset in either direction when exactly one free
 * row qualifies. A row is never used twice.
 */
export function matchPlayers(players: Named[], tmRows: TmNamed[], overrides: Record<string, string>): MatchResult {
  const used = new Set<string>()
  const result = new Map<string, string>()
  const norm = new Map(tmRows.map((r) => [r.tmId, normaliseName(r.name)]))

  // 1. overrides
  for (const p of players) {
    const tmId = overrides[p.id]
    if (tmId && norm.has(tmId) && !used.has(tmId)) {
      result.set(p.id, tmId)
      used.add(tmId)
    }
  }
  // 2. exact
  for (const p of players) {
    if (result.has(p.id)) continue
    const n = normaliseName(p.name)
    const hit = tmRows.find((r) => !used.has(r.tmId) && norm.get(r.tmId) === n)
    if (hit) {
      result.set(p.id, hit.tmId)
      used.add(hit.tmId)
    }
  }
  // 3. unique whole-word subset
  for (const p of players) {
    if (result.has(p.id)) continue
    const pw = words(normaliseName(p.name))
    const cands = tmRows.filter((r) => {
      if (used.has(r.tmId)) return false
      const rw = words(norm.get(r.tmId)!)
      return isSubset(pw, rw) || isSubset(rw, pw)
    })
    if (cands.length === 1) {
      result.set(p.id, cands[0].tmId)
      used.add(cands[0].tmId)
    }
  }

  return {
    matched: players.filter((p) => result.has(p.id)).map((p) => ({ playerId: p.id, tmId: result.get(p.id)! })),
    unmatched: players.filter((p) => !result.has(p.id)).map((p) => p.id),
  }
}
