# FIFA 17 Ultimate Team UI Redesign — Design

## Intent

13-0 works, but it looks like a generic dark web app (zinc greys, Inter, white buttons). The user wants it to feel like **FIFA Ultimate Team, with a nostalgic FIFA 17 look**: gold shield cards, a navy stadium-blue background, a green pitch with cards laid out in formation. The user's reference images were the FUT 17 squad screen (gold cards on a pitch) and the FIFA 17 team-management screen (kits on a pitch).

This phase redesigns the two screens the user spends the most time on:

1. **The draft screen** (the main target)
2. **The landing page** (formation and difficulty picker)

Every visual decision below was made with the user in the visual companion. The final mockups are in `.superpowers/brainstorm/` (draft: `1747-1794951282/content/draft-detail-v8.html`; landing: `1869-1794952977/content/landing-v4.html`; card tiers: `1315-1794774063/content/card-v5.html`). These files are not committed; open them in a browser for reference. They are mockups (absolute positioning, `cqw` units), not code to copy.

## Goals

- A reusable **player card** in the FUT 17 style, used on the draft screen (full size in the squad panel, compact on the pitch).
- A **draft screen** built around a pitch: your XI always visible in formation, the spun club's squad beside it, placing a player by tapping a glowing slot.
- A **landing page** where you pick a formation family, its style and a difficulty, with a live preview of the empty formation on the same pitch.
- A shared **visual theme** (colours, fonts, background, gold accents) that the two screens use, so later screens can adopt it.
- **New data** the cards need: squad number, Champions League goals and assists per player-season, plus a kit definition for each of the 10 clubs.

## Non-goals

- Restyling the **reorder, simulate and results screens**. They stay as they are in this phase. (Builder may make them use the new background/fonts if it's free, but no layout changes.)
- Changing game rules, the simulation engine, eligibility, re-spin budgets or difficulty behaviour. This is a visual and data phase.
- Player photos or face art. The data has none; the kit stands in for the photo.
- Real FIFA attribute stats (PAC/SHO/PAS…). The card shows season facts, not attributes.
- Sharing (Phase 6) and dataset expansion beyond 2013-14.

## Anti-goals

- **Do not reproduce EA/FIFA trademarks, logos, real card artwork or real club crests.** The look is "in the style of": our own shield shape, our own gradients, simple drawn kits in club colours. No club badges, no sponsor logos, no EA fonts.
- **Never invent data.** A squad number, goal or assist count that can't be confirmed is left blank, not guessed. A blank shirt is better than a wrong number.

## Constraints

- Stack stays as is: Next.js 16 App Router, React 19, TypeScript, Zustand 5, Tailwind 4, framer-motion, Vitest. No new UI framework.
- `src/lib/` stays pure (no React). Card-tier logic and kit lookup should be plain functions so they can be unit tested.
- The whole game screen must **fit the browser window height without page scrolling** on a desktop/laptop. Only the squad list scrolls (inside its panel).
- Windows doesn't render flag emoji, so flags must be drawn (CSS/SVG), not emoji. There are **49 nationalities** in the data.
- Existing behaviour that must survive the redesign: dedupe drafted players by **name**; dead-spin detection and free re-spin; re-spin budget per difficulty; slot eligibility via `isEligibleForSlot`; the draft ends and moves to reordering when all 11 slots are filled.

## The player card

A shield-shaped card (our own SVG path; see the mockup) with a gradient fill and a thin inner line.

**Tiers by rating** (user-approved cut-offs, chosen to suit this dataset, where the lowest rating is 64):

| Tier | Rating | Players in data |
|---|---|---|
| Gold | 80 and above | 457 |
| Silver | 75–79 | 219 |
| Bronze | 74 and below | 86 |

Each tier has its own gradient and text colour (gold `#fbeaa0 → #e3bd55 → #c9982e → #f1d57a`, dark brown text; silver greys with near-black text; bronze copper with dark brown text; exact values in `card-v5.html`).

**Full card contents** (squad panel):

- **Top left:** rating (largest text on the card), position under it, flag under that. Kept clear of the inner line.
- **Top right:** the club's kit (shirt) in that club's colours, with the **squad number the player wore that season** on the upper-middle of the back. Blank shirt if the number isn't confirmed.
- **Name** (surname or known-as name, uppercase), a thin rule, then **club · season**.
- **Bottom line, all on one line:** `12 APPS | RW · ST` — that season's Champions League appearances, then the other positions he can play (from `altPositions`). Omit the divider and positions if he has none.

**Card sizes on the draft screen** *(my call, following the approved draft mockup)*:

- **Squad panel card** (five per row): rating, position, kit with number, name, a thin rule, and `12 APPS`. At this size the flag, club · season and other positions would be unreadable, so they move to the detail strip.
- **Pitch card:** rating, position, kit with number, name.
- **Full card** (everything listed above, at about 200px wide): built as the base component and shown in the detail strip area or used by later screens. It doesn't appear at full size on the draft screen in this phase. It's still built and tested now because it's the design the user signed off and the other screens will use it.

The **flag** appears on the full card and in the detail strip, next to the player's name.

**Kit rules:**

- The same player looks different at different clubs (Ronaldo would be in red at United, white at Madrid). Kit is chosen by the player's club-season, not the player.
- Goalkeepers wear a goalkeeper kit, not the outfield kit. One GK colour per club is enough.
- Kit = body colour, optional stripes (Barcelona, Inter, Milan, Juventus), collar colour, number colour. A simple drawn shirt; no crests or sponsors.

## The draft screen

Layout (user chose option **A — Squad screen**, see `draft-detail-v8.html`):

- **Top bar:** gold "13–0" logo, "Pick 7 of 11", difficulty and re-spins left.
- **Left half:** the pitch with your XI in the chosen formation. Drafted players as compact cards in their club kit. Open slots as dashed shield outlines with the position written on them.
- **Right half:** the squad panel. The pitch and panel split the width roughly evenly (the user asked for the players to have more room).
  - Panel header: club name, season and country, and the **Re-spin (n)** button.
  - The spun club's whole squad as squad panel cards (see "Card sizes"), **five per row**, scrolling inside the panel.
  - **Detail strip** at the bottom of the panel, all text centred: full name; club · season Champions League; three boxes for **Apps, Goals, Assists**; "Can fill: LW RW — tap a glowing slot".

**Picking flow:**

1. Before a spin, the panel holds the spin (the existing slot-machine reel, restyled to match). Its behaviour and timing stay the same.
2. After it lands, the squad appears in the panel.
3. Players who can't fill any open slot, and players already drafted (by name), are greyed out and can't be tapped.
4. Tapping a player lifts and glows his card, fills the detail strip, and makes the open slots he's eligible for **glow on the pitch** (labelled "Place").
5. Tapping a glowing slot drafts him there. Tapping another player switches the selection. The separate "choose a slot" step (`SlotChooser`) goes away; the pitch replaces it.
6. Dead spin (no one can fill any open slot): show the existing free re-spin message in the panel.

**Sizing:** the game screen scales to the window height at the size the user settled on (in the mockup, width = `min(100%, (100vh − 30px) × 880/520)`, an 880:520 frame). On smaller screens it scales down so nothing is cut off.

## The landing page

Layout (user chose option **A — Squad preview**, see `landing-v4.html`):

- **Top left:** gold "13–0" logo, tagline "Build your dream XI. Go unbeaten." on one line.
- **Left column:** the 7 formation families (from `FORMATION_FAMILIES`) as menu tiles in declaration order. Families with more than one style show "N styles". The selected one is gold.
- **Middle:** the selected formation as **empty dashed card slots on the pitch**, the same pitch and slot style as the draft screen.
- **Under the pitch:** style chips for the selected family (Flat / Holding / Attack, etc.). Switching style animates the slots to their new positions. Single-style families show no chips.
- **Right column:** Easy / Normal / Hard tiles, each with its re-spin count, then the gold **Start draft** button.
- **Defaults:** 4-3-3 Flat and Normal are selected on load, so Start draft works immediately (today the button is disabled until you pick).

This **replaces Task 2 of the formation-variants plan** (`docs/superpowers/plans/2026-07-17-formation-variants.md`, the FamilyCard picker). That task should not be built separately. The formation data and families from that plan's Task 1 (commit `212b1a4`) are used as is.

## Phone-sized screens

Not mocked up; the user accepted these assumptions:

- Draft screen: pitch on top, squad panel below.
- Landing page: everything stacks — logo, formation list, pitch with style chips, difficulty, Start.

*(My call)* Phones are a best-effort fallback in this phase, not a polished target. The stacked layout kicks in below 768px wide. On a phone the page may scroll, and the pitch stays **pinned to the top** while the squad list scrolls underneath, so the glowing slots stay visible after you tap a player.

## Data additions

**The data comes first.** The user decided this phase is not done until the data is in: the UI work is planned after the data work, and it ships with real numbers, not blank placeholders. (Blanks still exist for values that genuinely can't be confirmed, see below.)

The card needs five things the data doesn't have yet:

1. **Squad number** per player-season (762 entries).
2. **Champions League goals** per player-season.
3. **Champions League assists** per player-season.
4. **Kit definition** for each of the 10 clubs (outfield and goalkeeper colours, stripes if any, number colour).
5. **Card name** per person: the short name shown on the card ("Ronaldo", "Di Maria", "Van Persie", "Xavi").

### Sources (user-decided)

The main problem with this kind of data is inconsistency between sites: they count assists differently, and mixing them gives numbers that don't agree with each other. So **all four fields come from one source: Transfermarkt**, for every season.

| Field | Source |
|---|---|
| Squad number | **Transfermarkt** per-season squad page for the club |
| Apps | **Transfermarkt** Champions League stats for that season |
| Goals | **Transfermarkt** Champions League stats for that season |
| Assists | **Transfermarkt** Champions League stats for that season |

Why Transfermarkt (checked on 2026-11-17, with expansion to more seasons in mind):

- Transfermarkt has CL apps, goals and assists back to **1992-93** (the start of the Champions League era) and per-season squad pages with numbers back to the 1990s.
- UEFA.com has goals back to 1992-93 but **assists only from 2001-02**, and no per-season squad lists could be found. So UEFA can't cover all fields, and it can't cover assists before 2001-02.
- One source for everything means expanding to more seasons later is the same job every time.

**UEFA is the check, not a source:** its official goal totals are used to verify Transfermarkt's goals (see Checks). Squad numbers are the number Transfermarkt lists for that season; Transfermarkt shows "-" where it doesn't know, which stays blank.

Never fill a gap from a second site. If Transfermarkt has no figure, leave the field empty.

### Checks (become automated tests)

- **Goals add up:** for each club-season, the players' Transfermarkt goals equal the club's **official UEFA** Champions League goal total minus own goals scored by opponents. A mismatch is investigated by hand, not forced.
- **Apps agree:** Transfermarkt apps are compared with the existing `cl_appearances`. Every disagreement is listed for review before anything is overwritten.
- **No goals or assists without an appearance**, and no negative values.
- **No two players share a squad number** at the same club in the same season.
- **Every value records its source.** The data README says "apps, goals, assists and squad numbers as listed by Transfermarkt".

### Storage rules

- **Leave a value empty when it can't be confirmed.** Empty number → blank shirt. Empty goals/assists → "–" in the detail strip.
- Add fields to `Player` as optional (`squad_number?`, `cl_goals?`, `cl_assists?`) so missing data is the normal case, not an error.
- Kits live in a separate per-club file, not on players.
- **Card name** *(my call)*: a small per-person override list on top of a simple rule (last word of the full name). The overrides handle known-as names and particles ("Xavi", "Kaka", "Pepe", "Ronaldo", "Van Persie", "Di Maria"). This is a display choice, not a fact, so it isn't subject to the source rules. Test it against the dataset so every player gets a non-empty name that fits the card.

## Visual theme

- Background: navy radial gradient (`#27467a` → `#13233f` → `#0a1324`).
- Accent: gold (`#f1d57a`, `#fbeaa0`, `#d9ae47`); selected tiles and the primary button use the gold gradient with dark brown text.
- Pitch: green radial gradient with faint stripes and thin white lines.
- Font: a condensed sans in the DIN/Bahnschrift family for the game UI. The mockups used the Windows system font Bahnschrift; the build should load a web font with that feel so it looks the same on every machine.

## What's left to the builder

- Component structure, file names, and how much of the mockup CSS becomes Tailwind classes vs. a small CSS module.
- How flags for the 49 nationalities are drawn (a small hand-made SVG set or an MIT-licensed flag SVG package are both fine).
- The exact web font (any free condensed DIN-style font, e.g. from Google Fonts).
- Animations beyond those described (card lift, slot glow, slots sliding between styles) — keep them short and subtle.
- How the data is gathered and stored, as long as the rules in "Data additions" hold and there are tests for them. Fetching Transfermarkt pages should be slow and polite (one request at a time, with pauses), with results cached locally so pages are fetched once.
- Whether the old `PlayerCard`, `PlayerList`, `SlotChooser`, `DraftProgress` components are rewritten or replaced.
