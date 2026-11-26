import { z } from "zod";

export const CropIdSchema = z.enum(["soy", "wheat", "maize"]);
export type CropId = z.infer<typeof CropIdSchema>;

export const VehicleIdSchema = z.enum(["trolley", "pickup", "truck"]);
export type VehicleId = z.infer<typeof VehicleIdSchema>;

export const LangSchema = z.enum(["hi", "en"]);
export type Lang = z.infer<typeof LangSchema>;

export const MandiSchema = z.object({
  id: z.string().min(1),
  name_hi: z.string().min(1),
  name_en: z.string().min(1),
  district: z.string().min(1).optional(),
  weekly_off: z.number().int().min(0).max(6).nullable(),
});
export type Mandi = z.infer<typeof MandiSchema>;

export const CropSchema = z.object({
  id: CropIdSchema,
  name_hi: z.string().min(1),
  name_en: z.string().min(1),
  unit: z.literal("quintal"),
});
export type Crop = z.infer<typeof CropSchema>;

export const VillageSchema = z.object({
  id: z.string().min(1),
  name_hi: z.string().min(1),
  name_en: z.string().min(1),
  district: z.string().min(1),
});
export type Village = z.infer<typeof VillageSchema>;

export const VehicleSchema = z.object({
  id: VehicleIdSchema,
  name_hi: z.string().min(1),
  name_en: z.string().min(1),
  capacity_qtl: z.number().positive(),
  base_cost_rs: z.number().int().nonnegative(),
  per_km_rs: z.number().nonnegative(),
  round_trip: z.boolean(),
});
export type Vehicle = z.infer<typeof VehicleSchema>;

export const DeductionSchema = z.object({
  id: z.string().min(1),
  name_hi: z.string().min(1),
  name_en: z.string().min(1),
  mode: z.enum(["per_qtl", "percent"]),
  value: z.number().nonnegative(),
  enabled: z.boolean(),
});
export type Deduction = z.infer<typeof DeductionSchema>;

export const PriceQuoteSchema = z.object({
  mandi_id: z.string().min(1),
  crop_id: CropIdSchema,
  price_date: z.string().min(1),
  modal_price_rs: z.number().int().nonnegative(),
  min_price_rs: z.number().int().nonnegative().optional(),
  max_price_rs: z.number().int().nonnegative().optional(),
  arrivals_qtl: z.number().nonnegative().optional(),
  source: z.string().min(1),
  is_demo: z.boolean(),
  fetched_at: z.string().min(1),
});
export type PriceQuote = z.infer<typeof PriceQuoteSchema>;

export const RankQuerySchema = z.object({
  crop: CropIdSchema,
  qty: z.coerce.number().finite().positive().max(5000),
  village: z.string().min(1).default("sanwer"),
  vehicle: VehicleIdSchema.default("trolley"),
  deductions: z.array(z.string().min(1)).default([]),
});
export type RankQuery = z.infer<typeof RankQuerySchema>;

export const RankedRowSchema = z.object({
  mandi: MandiSchema,
  km: z.number().nonnegative(),
  price: z.number().int(),
  trips: z.number().int().positive(),
  freight_total: z.number().int(),
  freight_per_qtl: z.number().int(),
  deductions_per_qtl: z.number().int(),
  net_per_qtl: z.number().int(),
  total: z.number().int(),
  diff_vs_best: z.number().int().nonnegative(),
});
export type RankedRow = z.infer<typeof RankedRowSchema>;

export const ExcludedReasonSchema = z.enum([
  "closed_today",
  "missing_price",
  "expired_price",
]);
export type ExcludedReason = z.infer<typeof ExcludedReasonSchema>;

export const ExcludedMandiSchema = z.object({
  mandi: MandiSchema,
  km: z.number().nonnegative().nullable(),
  reason: ExcludedReasonSchema,
  last_price_rs: z.number().int().nullable(),
  last_fetched_at: z.string().nullable(),
});
export type ExcludedMandi = z.infer<typeof ExcludedMandiSchema>;

export const RankResponseSchema = z.object({
  crop: CropIdSchema,
  qty: z.number().positive(),
  village: z.string().min(1),
  vehicle: VehicleIdSchema,
  rows: z.array(RankedRowSchema),
  excluded: z.array(ExcludedMandiSchema),
  best: RankedRowSchema.nullable(),
  nearest: RankedRowSchema.nullable(),
  gain_vs_nearest: z.number().int(),
  as_of: z.string(),
  is_demo: z.boolean(),
  is_stale: z.boolean(),
});
export type RankResponse = z.infer<typeof RankResponseSchema>;

export const ApiErrorSchema = z.object({
  error: z.object({
    code: z.enum([
      "STALE_PRICES",
      "NO_DATA",
      "BAD_AUDIO",
      "UNCLEAR_PHOTO",
      "RATE_LIMITED",
      "BAD_REQUEST",
      "UNAUTHORIZED",
    ]),
    message_hi: z.string(),
    message_en: z.string(),
  }),
});
export type ApiError = z.infer<typeof ApiErrorSchema>;

export const PricesQuerySchema = z.object({
  crop: CropIdSchema,
  mandi: z.string().min(1).default("ujjain"),
  days: z.coerce.number().int().min(1).max(30).default(14),
});
export type PricesQuery = z.infer<typeof PricesQuerySchema>;

export const PriceSeriesPointSchema = z.object({
  date: z.string().min(1),
  price: z.number().int(),
});
export type PriceSeriesPoint = z.infer<typeof PriceSeriesPointSchema>;

export const TodayByMandiSchema = z.object({
  mandi: MandiSchema,
  price: z.number().int(),
  change_1d: z.number().int(),
});
export type TodayByMandi = z.infer<typeof TodayByMandiSchema>;

export const PricesResponseSchema = z.object({
  crop: CropIdSchema,
  mandi: MandiSchema,
  days: z.number().int().positive(),
  series: z.array(PriceSeriesPointSchema),
  today_by_mandi: z.array(TodayByMandiSchema),
  as_of: z.string(),
  is_demo: z.boolean(),
  is_stale: z.boolean(),
});
export type PricesResponse = z.infer<typeof PricesResponseSchema>;

export const IngestResponseSchema = z.object({
  inserted: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  errors: z.array(z.string()),
  as_of: z.string(),
  is_demo: z.boolean(),
});
export type IngestResponse = z.infer<typeof IngestResponseSchema>;

export const SlipQuerySchema = z.object({
  crop: CropIdSchema,
  qty: z.coerce.number().finite().positive().max(5000),
  mandi: z.string().min(1).optional(),
  village: z.string().min(1).default("sanwer"),
  vehicle: VehicleIdSchema.default("trolley"),
  deductions: z.array(z.string().min(1)).default([]),
  lang: LangSchema.default("hi"),
});
export type SlipQuery = z.infer<typeof SlipQuerySchema>;

export const VoiceIntentTypeSchema = z.enum([
  "sell_query",
  "price_query",
  "set_alert",
  "change_language",
  "unknown",
]);
export type VoiceIntentType = z.infer<typeof VoiceIntentTypeSchema>;

export const VoiceMissingSlotSchema = z.enum([
  "crop",
  "qty_qtl",
  "mandi",
  "target_rs",
]);
export type VoiceMissingSlot = z.infer<typeof VoiceMissingSlotSchema>;

export const VoiceIntentSchema = z.object({
  intent: VoiceIntentTypeSchema,
  crop: CropIdSchema.nullable().default(null),
  qty_qtl: z.number().positive().max(5000).nullable().default(null),
  mandi: z.string().min(1).nullable().default(null),
  target_rs: z.number().int().positive().nullable().default(null),
  direction: z.enum(["at_or_above", "at_or_below"]).nullable().default(null),
  lang: LangSchema.nullable().default(null),
  missing: z.array(VoiceMissingSlotSchema).default([]),
  confidence: z.number().min(0).max(1),
});
export type VoiceIntent = z.infer<typeof VoiceIntentSchema>;

export const VoiceResponseSchema = z.object({
  transcript: z.string(),
  intent: VoiceIntentSchema,
  as_of: z.string(),
  is_demo: z.boolean(),
});
export type VoiceResponse = z.infer<typeof VoiceResponseSchema>;

export const AdviceVerdictSchema = z.enum(["hold", "sell", "steady"]);
export type AdviceVerdict = z.infer<typeof AdviceVerdictSchema>;

export const AdviceRequestSchema = z.object({
  crop: CropIdSchema,
  mandi: z.string().min(1),
  history: z.array(z.number().int().positive()).min(2).max(30),
  qty: z.number().positive(),
  lang: LangSchema.default("hi"),
  storageRisk: z.boolean().optional(),
});
export type AdviceRequest = z.infer<typeof AdviceRequestSchema>;

export const AdviceResponseSchema = z.object({
  verdict: AdviceVerdictSchema,
  text_hi: z.string(),
  text_en: z.string(),
  change_7d: z.number().int(),
  pct_7d: z.number(),
  vol_pct: z.number(),
  as_of: z.string(),
  is_demo: z.boolean(),
});
export type AdviceResponse = z.infer<typeof AdviceResponseSchema>;

export const AlertDirectionSchema = z.enum(["at_or_above", "at_or_below"]);
export type AlertDirection = z.infer<typeof AlertDirectionSchema>;

export const AlertCreateSchema = z.object({
  crop: CropIdSchema,
  mandi: z.string().min(1),
  target: z.coerce.number().int().positive().max(100000),
  direction: AlertDirectionSchema.default("at_or_above"),
  phone: z.string().trim().min(10).max(15).optional(),
});
export type AlertCreate = z.infer<typeof AlertCreateSchema>;

export const AlertItemSchema = z.object({
  id: z.string().min(1),
  crop: CropIdSchema,
  mandi: z.string().min(1),
  target: z.number().int().positive(),
  direction: AlertDirectionSchema,
  active: z.boolean(),
});
export type AlertItem = z.infer<typeof AlertItemSchema>;

export const MoistureLevelSchema = z.enum(["low", "ok", "high"]);
export const QualityLevelSchema = z.enum(["low", "medium", "high"]);
export const GradeLetterSchema = z.enum(["A", "B", "C"]);
export const RetakeReasonSchema = z.enum([
  "blurry",
  "dark",
  "too_far",
  "wrong_crop",
]);

export const PhotoGradeLlmSchema = z.object({
  crop_match: z.boolean(),
  moisture: MoistureLevelSchema,
  broken: QualityLevelSchema,
  foreign: QualityLevelSchema,
  grade: GradeLetterSchema.nullable(),
  confidence: z.number().min(0).max(1),
  retake: z.boolean(),
  retake_reason: RetakeReasonSchema.nullable().default(null),
});
export type PhotoGradeLlm = z.infer<typeof PhotoGradeLlmSchema>;

export const GradeResponseSchema = z.object({
  crop: CropIdSchema,
  grade: GradeLetterSchema.nullable(),
  indicators: z.object({
    moisture: MoistureLevelSchema,
    broken: QualityLevelSchema,
    foreign: QualityLevelSchema,
  }),
  confidence: z.number().min(0).max(1),
  retake: z.boolean(),
  retake_reason: RetakeReasonSchema.nullable(),
  crop_match: z.boolean(),
  caveat_hi: z.string(),
  caveat_en: z.string(),
  as_of: z.string(),
  is_demo: z.boolean(),
});
export type GradeResponse = z.infer<typeof GradeResponseSchema>;
