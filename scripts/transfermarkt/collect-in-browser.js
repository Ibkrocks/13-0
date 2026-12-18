// How the Transfermarkt pages were collected.
//
// Transfermarkt blocks plain scripted requests (an empty 202 bot check), so
// this runs in the console of a normal browser tab on www.transfermarkt.com.
// It loads each page in turn, 3 seconds apart, and prints one line per page:
//   <index>|<http status>|<tmId>,<shirt no>,<apps>,<goals>,<assists>,<name>;...
// Only players with at least one appearance are kept. Save the printed lines
// as scripts/.cache/tm/batch-N.txt, then run:  npx tsx transfermarkt/import-batches.ts
//
// __P must be the page paths in datasetPages() order (cache.ts), e.g. from:
//   npx tsx -e "import('./transfermarkt/cache.ts').then(m=>console.log(JSON.stringify(m.datasetPages().map(p=>p.url.replace('https://www.transfermarkt.com','')))))"
/* global __P */

window.__extract = (html) => {
  const d = new DOMParser().parseFromString(html, 'text/html')
  const t = d.querySelector('table.items')
  if (!t) return 'NOTABLE'
  const out = []
  for (const tr of t.querySelectorAll(':scope > tbody > tr')) {
    const cells = [...tr.children].filter((c) => c.tagName === 'TD')
    const a = tr.querySelector('a[href*="/profil/spieler/"]')
    if (!a || cells.length < 6) continue
    const int = (s) => (/^\d+$/.test(s.trim()) ? +s.trim() : null)
    const apps = int(cells[5].textContent) ?? 0
    if (!apps) continue
    const id = a.getAttribute('href').split('/spieler/')[1].split(/[/?#]/)[0]
    const num = int(cells[0].textContent)
    const g = int(cells[6]?.textContent ?? '') ?? 0 // "-" means zero
    const as = int(cells[7]?.textContent ?? '') ?? 0
    out.push([id, num ?? '', apps, g, as, (a.getAttribute('title') || a.textContent).trim()].join(','))
  }
  return out.join(';')
}

window.__run = async (from, to) => {
  const res = []
  for (let i = from; i < to && i < __P.length; i++) {
    if (i > from) await new Promise((r) => setTimeout(r, 3000))
    const r = await fetch(__P[i])
    res.push(i + '|' + r.status + '|' + window.__extract(await r.text()))
  }
  return res.join('\n')
}
