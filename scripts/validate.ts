import { readFileSync, readdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { RawFileSchema } from "./types.js";

const RAW_DIR = resolve(import.meta.dirname, "..", "data", "raw");

// ── Collect all raw JSON files ─────────────────────────────────
const files = readdirSync(RAW_DIR).filter((f) => f.endsWith(".json"));

if (files.length === 0) {
  console.error("❌ No JSON files found in", RAW_DIR);
  process.exit(1);
}

let totalClubSeasons = 0;
let totalPlayers = 0;
let errors = 0;
const allIds = new Map<string, string>(); // id → file for dupe check
const clubSeasonSummaries: string[] = [];

for (const file of files) {
  const filePath = join(RAW_DIR, file);
  const slug = file.replace(".json", "");

  try {
    const raw = JSON.parse(readFileSync(filePath, "utf-8"));
    const result = RawFileSchema.safeParse(raw);

    if (!result.success) {
      console.error(`\n❌ ${file} — validation failed:`);
      for (const issue of result.error.issues) {
        console.error(`   ${issue.path.join(".")} — ${issue.message}`);
      }
      errors++;
      continue;
    }

    const data = result.data;
    totalClubSeasons += data.length;

    for (const season of data) {
      const playerCount = season.players.length;
      totalPlayers += playerCount;
      clubSeasonSummaries.push(
        `  ${season.club} ${season.season}: ${playerCount} players`
      );

      // Check for duplicate IDs
      for (const player of season.players) {
        if (allIds.has(player.id)) {
          console.error(
            `\n❌ Duplicate ID "${player.id}" in ${file} (also in ${allIds.get(player.id)})`
          );
          errors++;
        } else {
          allIds.set(player.id, file);
        }
      }
    }

    console.log(`✅ ${file} — ${data.length} season(s), valid`);
  } catch (err) {
    console.error(`\n❌ ${file} — failed to parse:`, (err as Error).message);
    errors++;
  }
}

// ── Summary ────────────────────────────────────────────────────
console.log("\n" + "═".repeat(50));
console.log("VALIDATION REPORT");
console.log("═".repeat(50));
console.log(`Files processed:    ${files.length}`);
console.log(`Club-seasons:       ${totalClubSeasons}`);
console.log(`Total players:      ${totalPlayers}`);
console.log(`Unique player IDs:  ${allIds.size}`);
console.log(`Errors:             ${errors}`);
console.log("─".repeat(50));
console.log("Club-season breakdown:");
for (const s of clubSeasonSummaries.sort()) {
  console.log(s);
}
console.log("═".repeat(50));

if (errors > 0) {
  console.error(`\n❌ ${errors} error(s) found. Fix and re-run.`);
  process.exit(1);
} else {
  console.log("\n✅ All files valid. No errors.");
}
