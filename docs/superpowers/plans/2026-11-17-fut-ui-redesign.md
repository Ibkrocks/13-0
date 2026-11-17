# FIFA 17 Ultimate Team UI Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give 13-0 a FIFA 17 Ultimate Team look: gold/silver/bronze shield cards with club kits and real season data, a pitch-centred draft screen, and a squad-preview landing page.

**Architecture:** Data first. A Transfermarkt pipeline in `scripts/transfermarkt/` (fetch with a disk cache, then parse, match and apply) writes squad numbers and Champions League apps, goals and assists into `data/raw/*.json`. Tests check the result against UEFA's goal totals. Pure display logic goes in `src/lib/` (card tier, card name, flags, kits, card face, draft UI state), all unit tested. React components then render it: a shared `GameFrame` and `Pitch`, a `FutCard` in three sizes, and rewritten `FormationPicker` and `DraftScreen`.

**Tech Stack:** Next.js 16 App Router, React 19, TypeScript, Zustand 5, Tailwind 4, framer-motion, Vitest (node env, `tests/**/*.test.ts`, `@` → `./src`). The data scripts use tsx and zod in `scripts/`, plus `node-html-parser` (new). The UI adds `flag-icons` (MIT) and the Google font Barlow Condensed via `next/font`.

**Spec:** `docs/superpowers/specs/2026-11-17-fut-ui-redesign-design.md`. Read it before any task. The approved mockups it references are in `.superpowers/brainstorm/` (not committed): `1315-1794774063/content/card-v5.html` (card tiers), `1747-1794951282/content/draft-detail-v8.html` (draft), `1869-1794952977/content/landing-v4.html` (landing). Open them in a browser while building the UI tasks.

## Global Constraints

- No new UI framework. Stack as above. `src/lib/` imports no React or Zustand.
- **Never invent data.** A value Transfermarkt doesn't have stays empty. Empty squad number → blank shirt. Empty goals/assists → `–`.
- **One source:** squad number, apps, goals and assists all come from Transfermarkt. UEFA is used only to check goal totals. Never fill a gap from a second site.
- Champions League means **group stage onward**. Qualifying-round games are excluded from apps, goals and assists.
- Tiers: gold ≥ 80, silver 75–79, bronze ≤ 74.
- Gold gradient `#fbeaa0 → #e3bd55 → #c9982e → #f1d57a`. Background navy radial `#27467a → #13233f → #0a1324`. Gold accents `#f1d57a`, `#fbeaa0`, `#d9ae47`.
- No EA/FIFA logos, card art, club crests or sponsor marks. Kits are plain drawn shirts.
- Flags are drawn (flag-icons SVGs), never emoji.
- On viewports ≥ 768px wide, the game screen fits the window height with no page scroll. Width = `min(100%, (100vh − 30px) × 880/520)`, an 880:520 frame. Only the squad list scrolls.
- Behaviour that must survive: dedupe drafted players by **name**, dead-spin free re-spin, re-spin budgets per difficulty, `isEligibleForSlot`, and the move to reordering when 11 slots are filled.
- Transfermarkt fetching is polite: one request at a time, at least 3 s apart, a generic User-Agent (`13-0-data-script`, no personal details), every page cached on disk and fetched only once.
- Commits end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- **Player with no squad number / goals / assists**: the card shows a blank shirt and the strip shows `–`. Pinned in Task 7 (`cardFace` tests).
- **Long surnames** (`Schweinsteiger`, `Van Bommel`): the name must fit the card width. Pinned in Task 6 (`cardName` length test), and FutCard compresses text above 9 characters (Task 9).
- **Same person at a second club-season after being drafted**: greyed out, can't be tapped. Pinned in Task 8 (`pickState` test with a different id, same name).
- **Tapping a filled slot or a slot the player can't fill**: nothing happens. Pinned in Task 8 (`eligibleOpenSlotIds` excludes filled and ineligible slots).
- **Transfermarkt name spelled differently** (`Mesut Özil` vs `Mesut Ozil`, `Xavi` vs `Xavi Hernández`): it must match, not silently drop. Pinned in Task 3 (normalisation tests), and unmatched players are listed in the report rather than skipped quietly.

---

### Task 1: Optional data fields, invariants and fetch cache

**Files:**
- Modify: `scripts/types.ts` (PlayerSchema)
- Modify: `src/types/game.ts` (Player)
- Modify: `.gitignore`
- Create: `tests/playerStatsData.test.ts`

**Interfaces:**
- Produces: `Player` gains `squad_number?: number`, `cl_goals?: number`, `cl_assists?: number` (in both the zod schema and the app type). The zod rules are `squad_number` int 1–99, and `cl_goals`/`cl_assists` int ≥ 0, all `.optional()`.

- [ ] **Step 1: Write the failing test** `tests/playerStatsData.test.ts`. It loads `data/players.json` and asserts:
  - `it('squad numbers are 1-99 integers when present')`
  - `it('goals and assists are non-negative integers when present')`
  - `it('no two players share a squad number at the same club-season')`
  - `it('no goals or assists without an appearance')`: if `cl_goals > 0` or `cl_assists > 0`, then `cl_appearances >= 1`
  - `it('Player type accepts the optional fields')`: a typed literal `const p: Player = { ...base, squad_number: 7, cl_goals: 12, cl_assists: 3 }` compiles and round-trips

- [ ] **Step 2: Run** `npx vitest run tests/playerStatsData.test.ts`. Expected: FAIL on the type test (`squad_number` doesn't exist on `Player`). The data assertions pass vacuously.

- [ ] **Step 3: Add the three optional fields** to `src/types/game.ts` `Player` and to `scripts/types.ts` `PlayerSchema`. Add `/scripts/.cache/` and `/scripts/node_modules/` to `.gitignore`.

- [ ] **Step 4: Run** `npx vitest run` (all suites) and `cd scripts && npx tsx validate.ts`. Expected: all pass, `Errors: 0`.

- [ ] **Step 5: Commit**: `feat(data): optional squad number, CL goals and assists fields`

### Task 2: Transfermarkt fetcher and page parsers

**Files:**
- Create: `scripts/transfermarkt/clubs.ts`, `scripts/transfermarkt/fetch.ts`, `scripts/transfermarkt/parse.ts`
- Create: `tests/fixtures/transfermarkt/` (two saved pages, trimmed to the table)
- Create: `tests/transfermarktParse.test.ts`
- Modify: `scripts/package.json` (add `node-html-parser`)

**Interfaces:**
- Produces:
  - `TM_CLUBS: Record<string, { slug: string; id: number }>`, keyed by our club name. Starting values: Real Madrid `real-madrid`/418, Barcelona `fc-barcelona`/131, Bayern Munich `fc-bayern-munchen`/27, Manchester United `manchester-united`/985, AC Milan `ac-mailand`/5, Inter Milan `inter-mailand`/46, Juventus `juventus-turin`/506, Chelsea `fc-chelsea`/631, Arsenal `fc-arsenal`/11, Ajax `ajax-amsterdam`/610. Verify each by loading one page; Transfermarkt redirects on the id, so a wrong slug is harmless but should still be fixed.
  - `seasonStartYear(season: string): number` (`'2009-10'` → `2009`)
  - `squadUrl(club, season)`: `https://www.transfermarkt.com/{slug}/kader/verein/{id}/saison_id/{year}/plus/1`
  - `clStatsUrl(club, season)`: the club's per-player performance page filtered to the Champions League for that season (`/{slug}/leistungsdaten/verein/{id}/reldata/CL%26{year}/plus/1`). **Confirm in a browser first** that this excludes qualifying games. If it doesn't, find the filter that does and record the URL shape in a comment.
  - `fetchCached(url: string): Promise<string>`: returns HTML from `scripts/.cache/tm/<sha1(url)>.html` if present. Otherwise it waits ≥ 3 s since the last request, fetches with `User-Agent: 13-0-data-script`, writes the cache, and returns the HTML.
  - `type TmSquadRow = { tmId: string; name: string; number: number | null }`
  - `type TmStatsRow = { tmId: string; name: string; apps: number; goals: number | null; assists: number | null }`
  - `parseSquad(html: string): TmSquadRow[]`: `"-"` → `null`
  - `parseClStats(html: string): TmStatsRow[]`: Transfermarkt's `-` in goals or assists → `null` (unknown), not 0

- [ ] **Step 1: Save fixtures.** Fetch the Real Madrid 2012-13 squad page and CL stats page once (by hand in a browser, or with `fetchCached` after writing it). Trim each to the players table and save as `tests/fixtures/transfermarkt/rma-2012-squad.html` and `rma-2012-cl.html`.

- [ ] **Step 2: Write the failing test** `tests/transfermarktParse.test.ts`:
  - `parseSquad(fixture)` contains `{ name: 'Cristiano Ronaldo', number: 7 }` and `{ name: 'Iker Casillas', number: 1 }`. Every row has a non-empty `tmId`.
  - `parseClStats(fixture)` contains Cristiano Ronaldo with `apps: 12, goals: 12`. Every row has `apps >= 0`.
  - `seasonStartYear('2009-10') === 2009`, and `squadUrl('Real Madrid','2012-13')` ends with `/verein/418/saison_id/2012/plus/1`.
  - `TM_CLUBS` has an entry for every club in `data/players.json`.

- [ ] **Step 3: Run** `npx vitest run tests/transfermarktParse.test.ts`. Expected: FAIL (modules missing).

- [ ] **Step 4: Implement** `clubs.ts`, `fetch.ts` and `parse.ts` as specified, using `node-html-parser` (`npm i node-html-parser` inside `scripts/`). The player id comes from the `/spieler/<id>` part of each player link.

- [ ] **Step 5: Run** the test. Expected: PASS.

- [ ] **Step 6: Commit**: `feat(data): Transfermarkt fetcher with disk cache and page parsers`

### Task 3: Match our players to Transfermarkt rows

**Files:**
- Create: `scripts/transfermarkt/match.ts`, `scripts/transfermarkt/nameOverrides.json` (starts as `{}`)
- Create: `tests/transfermarktMatch.test.ts`

**Interfaces:**
- Consumes: `TmSquadRow`, `TmStatsRow` (Task 2); `Player`.
- Produces:
  - `normaliseName(name: string): string`: NFD, strips diacritics, lowercase, removes punctuation, collapses spaces
  - `type MatchResult = { matched: Array<{ playerId: string; tmId: string }>; unmatched: string[] /* our player ids */ }`
  - `matchPlayers(players: Player[], tmRows: { tmId: string; name: string }[], overrides: Record<string, string> /* our id → tmId */): MatchResult`

  Matching order: (1) the override by our id; (2) exact `normaliseName` equality; (3) one side's normalised name is a whole-word subset of the other's (`xavi` ⊂ `xavi hernandez`), but only if exactly one Transfermarkt row qualifies; (4) otherwise unmatched. Never match two of our players to one Transfermarkt row.

- [ ] **Step 1: Write the failing test** with these cases:
  - `normaliseName('Mesut Özil') === normaliseName('Mesut Ozil')`, and `normaliseName("Samuel Eto'o") === 'samuel etoo'`
  - `'Xavi'` matches the single row `'Xavi Hernández'`
  - Two rows `'Gabriel Milito'` and `'Diego Milito'` with our `'Diego Milito'` → matched to Diego only
  - Our `'Pepe'` with rows `'Pepe'` and `'Pepe Reina'` → exact match wins
  - Ambiguous subset (our `'Ronaldo'`, rows `'Cristiano Ronaldo'` and `'Ronaldo'`) → exact wins. With only `'Cristiano Ronaldo'` and `'Ronaldo Nazário'` → unmatched.
  - An override `{ 'x-id': 'tm9' }` beats the name rules
  - Our player with no candidate appears in `unmatched`

- [ ] **Step 2: Run** the test. Expected: FAIL.
- [ ] **Step 3: Implement** `match.ts`.
- [ ] **Step 4: Run** the test. Expected: PASS.
- [ ] **Step 5: Commit**: `feat(data): match dataset players to Transfermarkt rows`

### Task 4: Apply script and report

**Files:**
- Create: `scripts/transfermarkt/apply.ts`
- Modify: `scripts/package.json` (script `"tm:apply": "tsx transfermarkt/apply.ts"`)
- Create (generated, committed): `data/reports/transfermarkt-report.md`

**Interfaces:**
- Consumes: everything from Tasks 2–3.
- Produces: `data/raw/*.json` players gain `squad_number`, `cl_goals` and `cl_assists` where Transfermarkt has them, and the report.

Behaviour: for each club-season in every raw file, fetch (cached) the squad and CL stats pages, then match on **each** page separately using `nameOverrides.json`.
- Set `squad_number` from the squad page when it's not null.
- Set `cl_goals` and `cl_assists` from the stats page when not null.
- **Never** change `cl_appearances`, `rating` or anything else.
- If a field is null or unmatched, delete it from the player object (so re-runs are clean).
- Write each raw file back with 2-space JSON.

The report is grouped by club-season. It lists (a) unmatched players per page, (b) **apps disagreements** (our `cl_appearances` ≠ Transfermarkt `apps`), (c) Transfermarkt CL players with ≥ 1 app who aren't in our dataset, and (d) per-club-season counts of how many numbers, goals and assists were filled.

- [ ] **Step 1: Run on one club-season.** Add a `--only "Real Madrid 2012-13"` flag and run `cd scripts && npm run tm:apply -- --only "Real Madrid 2012-13"`. Expected: Ronaldo gets `squad_number: 7, cl_goals: 12`; `npx vitest run tests/playerStatsData.test.ts` passes; `git diff data/raw/real-madrid.json` touches only the three fields.
- [ ] **Step 2: Commit**: `feat(data): Transfermarkt apply script with review report`

### Task 5: Gather all data and check goals against UEFA

**Files:**
- Create: `data/checks/uefaClubGoals.json`
- Create: `tests/goalsCheck.test.ts`
- Modify: `data/raw/*.json`, `data/players.json` (generated), `scripts/transfermarkt/nameOverrides.json`, `data/README.md`

**Interfaces:**
- Produces: `uefaClubGoals.json`, an array of `{ club: string; season: string; uefaGoals: number; opponentOwnGoals: number; knownMismatch?: string }`, one entry per club-season (45). `uefaGoals` is the club's group-stage-onward goal total from uefa.com, entered by hand from each season's statistics page (club "Goals" full ranking). `opponentOwnGoals` starts at 0.

- [ ] **Step 1: Write the failing test** `tests/goalsCheck.test.ts`:
  - `it('has a UEFA total for every club-season')`: the set of `club+season` pairs equals those in `players.json`
  - `it('player goals add up to the UEFA total')`: for each entry without `knownMismatch`, `sum(cl_goals ?? 0) + opponentOwnGoals === uefaGoals`, with a failure message naming the club-season and both numbers
  - `it('every known mismatch has a reason')`: `knownMismatch` is a non-empty string when present
- [ ] **Step 2: Run** `npx vitest run tests/goalsCheck.test.ts`. Expected: FAIL (file missing).
- [ ] **Step 3: Fill `uefaClubGoals.json`** for all 45 club-seasons from uefa.com.
- [ ] **Step 4: Run the full pipeline:** `cd scripts && npm run tm:apply` (about 90 cached page loads; the first run takes about 5 minutes).
- [ ] **Step 5: Resolve the report.**
  - For each unmatched player, find the Transfermarkt id on the page and add `"<our id>": "<tmId>"` to `nameOverrides.json`, then re-run until no unmatched players remain.
  - For each goals mismatch, check the club's matches on uefa.com. Set `opponentOwnGoals` when own goals explain the gap. Otherwise set `knownMismatch` to a one-line reason. **Don't edit player goals by hand.**
  - Leave apps disagreements as they are, listed in the report for the user.
- [ ] **Step 6: Merge and run all checks:** `cd scripts && npx tsx validate.ts && npx tsx merge.ts`, then `npx vitest run`. Expected: all pass.
- [ ] **Step 7: Update `data/README.md`.** Add a "Season stats" section: "Squad numbers, CL apps, goals and assists as listed by Transfermarkt (group stage onward); goal totals checked against UEFA.com; see `data/reports/transfermarkt-report.md` for gaps and disagreements."
- [ ] **Step 8: Commit**: `data: squad numbers, CL goals and assists from Transfermarkt, checked against UEFA`
- [ ] **Step 9: Stop and show the user** the report's summary: fill rates per field, the apps-disagreement count, and any `knownMismatch` entries. Ask whether to overwrite `cl_appearances` with Transfermarkt's figures. Do not change apps without their answer.

### Task 6: Card tier, card name and flags

**Files:**
- Create: `src/lib/cardTier.ts`, `src/lib/cardName.ts`, `src/lib/flags.ts`
- Create: `tests/cardLabels.test.ts`
- Modify: `package.json` (add `flag-icons`)

**Interfaces:**
- Produces:
  - `type CardTier = 'gold' | 'silver' | 'bronze'`; `cardTier(rating: number): CardTier`
  - `cardName(fullName: string): string`. Rule: an override if present. Otherwise the last word, and if the word before it is a particle (`van, de, di, da, dos, del, der, ter`), include it with a capitalised first letter. Overrides (exact full name → card name) cover at least: `Cristiano Ronaldo`→`Ronaldo`, `Xavi`→`Xavi`, `Kaka`→`Kaka`, `Pepe`→`Pepe`, `John Obi Mikel`→`Mikel`, `Thiago Alcantara`→`Thiago`, `Thiago Silva`→`T. Silva`, `David Silva`→`D. Silva`. Add any the length test exposes.
  - `flagCode(nationality: string): string | null`: a flag-icons code (`'Portugal'`→`'pt'`, `'England'`→`'gb-eng'`, `'Scotland'`→`'gb-sct'`, `'Wales'`→`'gb-wls'`, `'Northern Ireland'`→`'gb-nir'`, `'Ivory Coast'`→`'ci'`, `'South Korea'`→`'kr'`, `'North Macedonia'`→`'mk'`, `'Czech Republic'`→`'cz'`, `'Ireland'`→`'ie'`)

- [ ] **Step 1: Write the failing test** `tests/cardLabels.test.ts`:
  - `cardTier(80)==='gold'`, `cardTier(79)==='silver'`, `cardTier(75)==='silver'`, `cardTier(74)==='bronze'`, `cardTier(64)==='bronze'`. Counts over `players.json` are 457 gold / 219 silver / 86 bronze.
  - `cardName('Angel Di Maria')==='Di Maria'`, `cardName('Robin van Persie')==='Van Persie'`, `cardName('Cristiano Ronaldo')==='Ronaldo'`, `cardName('Bastian Schweinsteiger')==='Schweinsteiger'`
  - Every player in `players.json` gets a non-empty card name of **≤ 14 characters**
  - Every nationality in `players.json` has a non-null `flagCode`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** the three modules. Run `npm i flag-icons`.
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `feat(ui): card tier, card name and flag code helpers`

### Task 7: Club kits and card face

**Files:**
- Create: `src/data/kits.ts`, `src/lib/cardFace.ts`
- Create: `tests/cardFace.test.ts`

**Interfaces:**
- Consumes: Tasks 1, 6; `getEligiblePositions` from `@/lib/eligibility`.
- Produces:
  - `type Kit = { body: string; outline: string; collar: string; number: string; stripes?: string; sleeves?: string; band?: string }`
  - `CLUB_KITS: Record<string, { outfield: Kit; gk: Kit }>`. Pinned outfield values from the mockups: Real Madrid body `#fbfbf7`, outline `#3a3a3a`, collar `#1d1d1d`, number `#262626`. Barcelona body `#a50044`, stripes `#004d98`, number `#f6d000`. Man United body `#d81f26`, collar `#ffffff`, number `#ffffff`. Bayern `#dc052d`. Chelsea `#034694`. Inter body `#101010`, stripes `#0b5cb5`. Arsenal body `#db0007`, sleeves `#ffffff`. Choose AC Milan (red/black stripes), Juventus (white/black stripes) and Ajax (white with a red central `band`) from the real home kits. Each club's `gk` must differ in `body` from its `outfield`.
  - `kitFor(club: string, position: Position): Kit`: the `gk` kit when position is `'GK'`
  - `type CardFace = { tier: CardTier; rating: number; position: Position; name: string; fullName: string; flagCode: string | null; club: string; season: string; kit: Kit; number: number | null; apps: number; goals: number | null; assists: number | null; otherPositions: Position[] }`
  - `cardFace(player: Player, clubSeason: Pick<ClubSeason,'club'|'season'>): CardFace`. `otherPositions` = `getEligiblePositions(player)` minus `player.position`, at most 2.
  - `statLabel(n: number | null): string`: `null` → `'–'`, otherwise `String(n)`

- [ ] **Step 1: Write the failing test** `tests/cardFace.test.ts`:
  - Every club in `players.json` has a `CLUB_KITS` entry, and `gk.body !== outfield.body`
  - `kitFor('Real Madrid','GK')` is the gk kit; `kitFor('Real Madrid','LW').body === '#fbfbf7'`
  - Ronaldo 2012-13 from `players.json`: `name 'Ronaldo'`, `tier 'gold'`, `number 7`, `goals 12`, `otherPositions ['RW','ST']`
  - A player object with no `squad_number`, `cl_goals` or `cl_assists` → `number null`, `goals null`, `assists null`, and `statLabel(null) === '–'`
  - `statLabel(0) === '0'`, so a real zero is not shown as a dash
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `feat(ui): club kits and card face view model`

### Task 8: Draft UI state helpers

**Files:**
- Create: `src/lib/draftUi.ts`
- Create: `tests/draftUi.test.ts`

**Interfaces:**
- Consumes: `isEligibleForSlot`; `DraftSlot`, `Player`.
- Produces:
  - `type PickState = 'pickable' | 'ineligible' | 'taken'`
  - `pickState(player: Player, draftSlots: DraftSlot[]): PickState`: `taken` if any filled slot's player has the same `name`; `ineligible` if no **empty** slot accepts him; otherwise `pickable`
  - `eligibleOpenSlotIds(player: Player, draftSlots: DraftSlot[]): string[]`: ids of empty slots where `isEligibleForSlot` holds

- [ ] **Step 1: Write the failing test** `tests/draftUi.test.ts`:
  - The same name with a different id (Schweinsteiger at Bayern 2010-11 already drafted, then Bayern 2012-13 offered) → `'taken'`
  - A CB when only LW/RW slots are empty → `'ineligible'`
  - A LW (Ronaldo: LW, alts RW/ST) with empty LW, RW and CM slots → `eligibleOpenSlotIds` returns the LW and RW ids only
  - A filled LW slot is never returned, even if he is eligible for it
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run.** Expected: PASS.
- [ ] **Step 5: Commit**: `feat(ui): draft pick-state and open-slot helpers`

### Task 9: Theme, game frame, pitch and FutCard

**Files:**
- Modify: `src/app/layout.tsx` (Barlow Condensed via `next/font/google`, weights 500/600/700, CSS variable `--font-game`; import `flag-icons/css/flag-icons.min.css`)
- Modify: `src/app/globals.css` (theme tokens and the navy body background)
- Create: `src/components/ui/GameFrame.tsx`, `src/components/pitch/Pitch.tsx`, `src/components/card/KitShirt.tsx`, `src/components/card/FutCard.tsx`, `src/components/card/EmptySlot.tsx`

**Interfaces:**
- Consumes: `CardFace`, `Kit`, `statLabel` (Task 7).
- Produces:
  - `<GameFrame>{children}</GameFrame>`: at ≥ 768px, the 880:520 frame sized per Global Constraints, `container-type: inline-size` (children size in `cqw`), navy background. Below 768px it is full width with natural height.
  - `<Pitch>{children}</Pitch>`: the green pitch with lines. Children are absolutely positioned by `%`.
  - `<PitchSlot x={number} y={number}>`: positions a child centred at the slot's `x`/`y` %.
  - `<KitShirt kit={Kit} number={number | null} />`: the SVG shirt from the mockup. The number sits upper-middle of the back (mockup `y=62`, `font-size=38` in a 120×110 viewBox). No number when `null`.
  - `<FutCard face={CardFace} size="full" | "panel" | "pitch" state?="normal" | "selected" | "disabled" onClick? />`. Contents per size follow the spec's "Card sizes". **full**: rating, position, flag, kit, name, rule, club · season, `N APPS | ALT · ALT`. **panel**: rating, position, kit, name, rule, `N APPS`. **pitch**: rating, position, kit, name. Shield path and tier gradients are copied from `card-v5.html`. The name uses SVG `textLength` compression above 9 characters. `selected` lifts and glows; `disabled` is 32% opacity with greyscale and no pointer events.
  - `<EmptySlot position={Position} glow={boolean} onClick? />`: dashed shield with the position. When glowing it's solid gold with "Place".

- [ ] **Step 1: Implement** all of the above. Copy shapes, gradients and sizes from the mockups; Tailwind for layout, inline SVG for card art.
- [ ] **Step 2: Add a temporary preview** at `src/app/card-preview/page.tsx`. It renders Ronaldo, Wilshere (Arsenal 2010-11, silver) and Mueller (Bayern 2009-10, bronze) at all three sizes, plus a goalkeeper and a player with no number.
- [ ] **Step 3: Verify in the browser** (`npm run dev`, open `/card-preview`). Compare against `card-v5.html`: tiers, kit colours, the GK kit, a blank shirt, flags rendered (not emoji), no text overflowing the card at any size. Check `npx tsc --noEmit` and `npm run lint` are clean.
- [ ] **Step 4: Delete the preview page and commit**: `feat(ui): FIFA 17 theme, game frame, pitch and player cards`

### Task 10: Landing page

**Files:**
- Rewrite: `src/components/formation/FormationPicker.tsx`
- Modify: `docs/superpowers/plans/2026-07-17-formation-variants.md` (mark Task 2 "superseded by 2026-11-17-fut-ui-redesign Task 10")

**Interfaces:**
- Consumes: `FORMATION_FAMILIES`, `FORMATIONS` (`@/data/formations`); store `selectFormation`, `difficulty`, `setDifficulty`; `GameFrame`, `Pitch`, `PitchSlot`, `EmptySlot`.

Layout and behaviour per the spec's "The landing page" and `landing-v4.html`:
- Logo and one-line tagline at top left.
- Family tiles on the left, with "N styles" when there is more than one.
- The pitch in the middle with `EmptySlot`s for the current formation. Slots animate position (framer-motion `layout` or a CSS transition on left/top) when the style changes; key slots by index so they slide.
- Style chips under the pitch, hidden for single-style families.
- Difficulty tiles (`Easy · Unlimited re-spins`, `Normal · 3 re-spins`, `Hard · No re-spins`) and a gold **Start draft** button on the right.
- Initial state is `4-3-3 Flat` and the store's difficulty (default `normal`). Start draft is always enabled and calls `selectFormation(current.name)`.
- Choosing a family selects its `isDefault` variant.
- Below 768px: stacked (logo, families, pitch with chips, difficulty, Start).

- [ ] **Step 1: Implement.**
- [ ] **Step 2: Verify in the browser** at 1440×850 and 375×812:
  - no page scroll on desktop
  - each family selects its default style
  - switching style slides the slots
  - single-style families show no chips
  - the difficulty change sticks
  - Start draft with no other clicks enters the draft as 4-3-3 Flat on Normal
- [ ] **Step 3: Run** `npx vitest run`, `npx tsc --noEmit` and `npm run lint`. Expected: clean.
- [ ] **Step 4: Commit**: `feat(ui): squad-preview landing page`

### Task 11: Draft screen

**Files:**
- Rewrite: `src/components/draft/DraftScreen.tsx`, `src/components/draft/SlotMachine.tsx` (restyle only)
- Create: `src/components/draft/SquadPanel.tsx`, `src/components/draft/DetailStrip.tsx`, `src/components/draft/DraftPitch.tsx`
- Delete: `src/components/draft/SlotChooser.tsx`, `PlayerList.tsx`, `PlayerCard.tsx`, `DraftProgress.tsx`

**Interfaces:**
- Consumes: `pickState`, `eligibleOpenSlotIds` (Task 8); `cardFace`, `statLabel` (Task 7); `FutCard`, `EmptySlot`, `GameFrame`, `Pitch`, `PitchSlot` (Task 9); store `draftSlots`, `setCurrentSpin`, `draftPlayerToSlot`, `respinsLeft`, `spendRespin`, `clearSpin`, `difficulty`.

Layout and flow per the spec's "The draft screen" and `draft-detail-v8.html`:
- **Top bar:** logo, `Pick {filled+1} of 11`, `{Difficulty} · {n} re-spins left` (`∞` on Easy).
- **Left half:** `DraftPitch`, which shows a pitch card for each filled slot and an `EmptySlot` for each open one. An open slot glows when it's in `eligibleOpenSlotIds(selected)`.
- **Right half:** `SquadPanel`. The header has the club name, season and country, and `Re-spin (n)` when `respinsLeft > 0` (it spends a re-spin and resets, as today). The body shows the restyled `SlotMachine` before landing, or the dead-spin message with a free re-spin, or the squad as **panel** cards, five per row, sorted by rating descending, `disabled` unless `pickState === 'pickable'`. The panel body scrolls.
- **DetailStrip** (only when a player is selected), all centred:
  - flag + full name
  - `{club} · {season} Champions League`
  - three boxes, `APPS` / `GOALS` / `ASSISTS`, using `statLabel`
  - `Can fill: [LW] [RW] — tap a glowing slot`
- Tap a pickable card to select it; tap another to switch. Tap a glowing slot to call `draftPlayerToSlot(id, slotId)`, which clears the selection and resets the machine. Taps on non-glowing slots do nothing.
- `SlotMachine` keeps its props, timing and `getRandomClubSeason` behaviour; only its look changes (navy and gold, condensed font).
- Below 768px: the pitch is pinned (`sticky top-0`) above the panel, and the page scrolls.

- [ ] **Step 1: Implement**, then delete the four replaced components and their imports.
- [ ] **Step 2: Verify in the browser** at 1440×850. Play a full draft on Normal:
  - no page scroll
  - greyed players can't be tapped
  - a player drafted at one club-season is greyed at another
  - only eligible open slots glow
  - re-spin count goes 3 → 0 and the button disappears
  - a dead spin offers a free re-spin
  - a player with missing stats shows `–`
  - after the 11th pick the game moves to reordering
- [ ] **Step 3: Verify at 375×812:** stacked, pitch pinned, glowing slots visible after tapping a card low in the list.
- [ ] **Step 4: Run** `npx vitest run`, `npx tsc --noEmit` and `npm run lint`. Expected: clean.
- [ ] **Step 5: Commit**: `feat(ui): pitch-centred FIFA 17 draft screen`

### Task 12: End-to-end check

- [ ] **Step 1:** Run `npm run build`. Expected: succeeds.
- [ ] **Step 2:** In the browser, play landing → draft → reorder → simulate → results on Easy and on Hard. Expected: no console errors, and the reorder/simulate/results screens still work (unchanged layouts).
- [ ] **Step 3:** Take screenshots of the landing and draft screens at 1440×850 and share them with the user.
- [ ] **Step 4: Commit** any fixes: `fix(ui): end-to-end polish`
