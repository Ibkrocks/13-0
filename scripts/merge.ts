import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import type { ClubSeason } from "./types.js";

const RAW_DIR = resolve(import.meta.dirname, "..", "data", "raw");
const OUTPUT = resolve(import.meta.dirname, "..", "data", "players.json");

// ── Read all raw files ─────────────────────────────────────────
const files = readdirSync(RAW_DIR).filter((f) => f.endsWith(".json"));
const allSeasons: ClubSeason[] = [];

for (const file of files) {
  const filePath = join(RAW_DIR, file);
  const data: ClubSeason[] = JSON.parse(readFileSync(filePath, "utf-8"));
  allSeasons.push(...data);
}

// ── Sort by season, then club name ─────────────────────────────
allSeasons.sort((a, b) => {
  const seasonCmp = a.season.localeCompare(b.season);
  if (seasonCmp !== 0) return seasonCmp;
  return a.club.localeCompare(b.club);
});

// ── Write merged output ────────────────────────────────────────
writeFileSync(OUTPUT, JSON.stringify(allSeasons, null, 2), "utf-8");

console.log(`✅ Merged ${allSeasons.length} club-seasons into ${OUTPUT}`);
console.log(
  `   Total players: ${allSeasons.reduce((sum, s) => sum + s.players.length, 0)}`
);
