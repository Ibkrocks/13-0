import { z } from "zod";

// ── Position enum ──────────────────────────────────────────────
export const PositionEnum = z.enum([
  "GK",
  "CB",
  "LB",
  "RB",
  "CDM",
  "CM",
  "CAM",
  "LM",
  "RM",
  "LW",
  "RW",
  "ST",
]);

// ── Rating source ──────────────────────────────────────────────
export const RatingSourceEnum = z.enum(["fifaindex", "fm_db", "estimated"]);

// ── Player schema ──────────────────────────────────────────────
export const PlayerSchema = z.object({
  id: z
    .string()
    .regex(
      /^[a-z0-9-]+$/,
      "ID must be lowercase alphanumeric with hyphens only"
    ),
  name: z.string().min(1, "Player name is required"),
  nationality: z.string().min(1, "Nationality is required"),
  position: PositionEnum,
  rating: z.number().int().min(1).max(99),
  cl_appearances: z.number().int().min(1),
  rating_source: RatingSourceEnum,
  // Season facts from Transfermarkt (group stage onward). Absent = unknown.
  squad_number: z.number().int().min(1).max(99).optional(),
  cl_goals: z.number().int().min(0).optional(),
  cl_assists: z.number().int().min(0).optional(),
});

// ── Club-season schema ─────────────────────────────────────────
export const ClubSeasonSchema = z.object({
  club: z.string().min(1),
  country: z.string().min(1),
  season: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Season must be in format YYYY-YY"),
  players: z
    .array(PlayerSchema)
    .min(1, "At least one player required per club-season"),
});

// ── Raw file schema (array of club-seasons) ────────────────────
export const RawFileSchema = z.array(ClubSeasonSchema).min(1);

// ── Inferred TypeScript types ──────────────────────────────────
export type Position = z.infer<typeof PositionEnum>;
export type RatingSource = z.infer<typeof RatingSourceEnum>;
export type Player = z.infer<typeof PlayerSchema>;
export type ClubSeason = z.infer<typeof ClubSeasonSchema>;
export type RawFile = z.infer<typeof RawFileSchema>;
