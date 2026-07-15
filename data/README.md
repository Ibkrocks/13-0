# Champions League Draft Dataset

Data for the **13-0** Champions League draft-and-simulate game.

## Scope

- **10 clubs**: Real Madrid, Barcelona, Bayern Munich, Manchester United, AC Milan, Inter Milan, Juventus, Chelsea, Arsenal, Ajax
- **5 seasons**: 2009-10, 2010-11, 2011-12, 2012-13, 2013-14
- **~44 club-seasons** (some clubs didn't participate in the CL every season)

## Data Structure

### Raw files (`data/raw/<club-slug>.json`)

Each file contains an array of season objects:

```json
{
  "club": "Real Madrid",
  "country": "Spain",
  "season": "2009-10",
  "players": [
    {
      "id": "real-madrid-2009-10-cristiano-ronaldo",
      "name": "Cristiano Ronaldo",
      "nationality": "Portugal",
      "position": "LW",
      "rating": 89,
      "cl_appearances": 8,
      "rating_source": "fifaindex"
    }
  ]
}
```

### Merged file (`data/players.json`)

All raw files concatenated, sorted by season then club.

## Rating Sources

| Season   | FIFA Edition | Source     |
|----------|-------------|-----------|
| 2009-10  | FIFA 10     | FIFAIndex |
| 2010-11  | FIFA 11     | FIFAIndex |
| 2011-12  | FIFA 12     | FIFAIndex |
| 2012-13  | FIFA 13     | FIFAIndex |
| 2013-14  | FIFA 14     | FIFAIndex |

## Squad Verification

Player inclusion criteria: **≥1 Champions League appearance** that season.

Sources cross-referenced:
- Wikipedia season articles
- UEFA.com Champions League archive
- FBref competition stats
- Transfermarkt squad pages

## CL Participation Notes

| Club             | 09-10 | 10-11 | 11-12 | 12-13 | 13-14 |
|------------------|-------|-------|-------|-------|-------|
| Real Madrid      | ✅    | ✅    | ✅    | ✅    | ✅    |
| Barcelona        | ✅    | ✅    | ✅    | ✅    | ✅    |
| Bayern Munich    | ✅    | ✅    | ✅    | ✅    | ✅    |
| Manchester United| ✅    | ✅    | ✅    | ✅    | ✅    |
| AC Milan         | ✅    | ✅    | ✅    | ✅    | ✅    |
| Inter Milan      | ✅    | ✅    | ✅    | ❌    | ❌    |
| Juventus         | ✅    | ❌    | ❌    | ✅    | ✅    |
| Chelsea          | ✅    | ✅    | ✅    | ✅    | ✅    |
| Arsenal          | ✅    | ✅    | ✅    | ✅    | ✅    |
| Ajax             | ❌    | ✅    | ✅    | ✅    | ✅    |

## Validation

```bash
cd scripts
npx tsx validate.ts   # Validate all raw files
npx tsx merge.ts      # Merge into players.json
```
