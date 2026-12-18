// Transfermarkt club slugs and ids, keyed by the club name used in data/raw.
// Transfermarkt redirects on the numeric id, so the slug only affects the URL text.
export const TM_CLUBS: Record<string, { slug: string; id: number }> = {
  'Real Madrid': { slug: 'real-madrid', id: 418 },
  Barcelona: { slug: 'fc-barcelona', id: 131 },
  'Bayern Munich': { slug: 'fc-bayern-munchen', id: 27 },
  'Manchester United': { slug: 'manchester-united', id: 985 },
  'AC Milan': { slug: 'ac-mailand', id: 5 },
  'Inter Milan': { slug: 'inter-mailand', id: 46 },
  Juventus: { slug: 'juventus-turin', id: 506 },
  Chelsea: { slug: 'fc-chelsea', id: 631 },
  Arsenal: { slug: 'fc-arsenal', id: 11 },
  Ajax: { slug: 'ajax-amsterdam', id: 610 },
}

/** '2009-10' → 2009 (Transfermarkt's season id is the start year). */
export function seasonStartYear(season: string): number {
  const year = Number(season.slice(0, 4))
  if (!Number.isInteger(year)) throw new Error(`Bad season: ${season}`)
  return year
}

/**
 * The club's per-player Champions League stats for one season (group stage
 * onward; Transfermarkt files qualifying under a separate competition).
 * One page carries shirt number, appearances, goals and assists.
 */
export function clStatsUrl(club: string, season: string): string {
  const c = TM_CLUBS[club]
  if (!c) throw new Error(`No Transfermarkt id for club: ${club}`)
  return `https://www.transfermarkt.com/${c.slug}/leistungsdaten/verein/${c.id}/reldata/CL%26${seasonStartYear(season)}/plus/1`
}
