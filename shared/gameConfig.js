/**
 * Centralized game balance, rarity tiers, depth scaling, crowd-penalty rules,
 * ocean zones, avatar customization options, and theme palette for KrilliEOn.
 */

export const DEPTH_PER_POINT = 10;

export const DEFAULT_ROUND_SECONDS = 25;
export const MIN_ROUND_SECONDS = 10;
export const MAX_ROUND_SECONDS = 90;
export const REVEAL_DIVE_DELAY_MS = 1400;
export const PIN_LENGTH = 6;
export const MAX_NICKNAME_LENGTH = 18;
export const MAX_ANSWER_LENGTH = 80;

export const AI_MODEL_NAME = 'gemini-3.5-flash-lite';

export const THEME_COLORS = {
  abyssTop: '#040d1a',
  abyssMid: '#071a30',
  abyssBottom: '#0a2540',
  eoCoral: '#ff6b4a',
  eoCoralGlow: '#ff8a6e',
  bioCyan: '#00f5d4',
  surfaceFoam: '#7dd3fc',
  missSlate: '#64748b',
};

export const RARITY_TIERS = [
  {
    id: 'plankton',
    order: 0,
    points: 10,
    depthMeters: 10 * DEPTH_PER_POINT,
    labelKey: 'tier_plankton',
    shortLabelKey: 'tier_plankton_short',
    descKey: 'tier_plankton_desc',
    color: '#38bdf8',
    bgClass: 'bg-[#0b3354]',
    borderClass: 'border-[#38bdf8]',
    textClass: 'text-[#7dd3fc]',
    glowShadow: '3px 3px 0px #020813',
  },
  {
    id: 'schooler',
    order: 1,
    points: 30,
    depthMeters: 30 * DEPTH_PER_POINT,
    labelKey: 'tier_schooler',
    shortLabelKey: 'tier_schooler_short',
    descKey: 'tier_schooler_desc',
    color: '#10b981',
    bgClass: 'bg-[#08382c]',
    borderClass: 'border-[#10b981]',
    textClass: 'text-[#6ee7b7]',
    glowShadow: '3px 3px 0px #020813',
  },
  {
    id: 'rare',
    order: 2,
    points: 60,
    depthMeters: 60 * DEPTH_PER_POINT,
    labelKey: 'tier_rare',
    shortLabelKey: 'tier_rare_short',
    descKey: 'tier_rare_desc',
    color: '#a855f7',
    bgClass: 'bg-[#2c124d]',
    borderClass: 'border-[#a855f7]',
    textClass: 'text-[#d8b4fe]',
    glowShadow: '3px 3px 0px #020813',
  },
  {
    id: 'deep_cut',
    order: 3,
    points: 85,
    depthMeters: 85 * DEPTH_PER_POINT,
    labelKey: 'tier_deep_cut',
    shortLabelKey: 'tier_deep_cut_short',
    descKey: 'tier_deep_cut_desc',
    color: '#f59e0b',
    bgClass: 'bg-[#422506]',
    borderClass: 'border-[#fbbf24]',
    textClass: 'text-[#fde68a]',
    glowShadow: '3px 3px 0px #020813',
  },
  {
    id: 'one_in_a_krillieon',
    order: 4,
    points: 100,
    depthMeters: 100 * DEPTH_PER_POINT,
    labelKey: 'tier_krillieon',
    shortLabelKey: 'tier_krillieon_short',
    descKey: 'tier_krillieon_desc',
    color: '#ff6b4a',
    bgClass: 'bg-[#45102b]',
    borderClass: 'border-[#00f5d4]',
    textClass: 'text-[#00f5d4]',
    glowShadow: '3px 3px 0px #ff6b4a',
  },
];

export const MISS_TIER = {
  id: 'miss',
  order: -1,
  points: 0,
  depthMeters: 0,
  labelKey: 'tier_miss',
  shortLabelKey: 'tier_miss',
  color: '#64748b',
  bgClass: 'bg-[#1a2436]',
  borderClass: 'border-[#64748b]',
  textClass: 'text-[#94a3b8]',
  glowShadow: '3px 3px 0px #020813',
};

export const RARITY_BY_ID = Object.fromEntries(
  RARITY_TIERS.map((tier) => [tier.id, tier])
);

export function getTierById(tierId) {
  return RARITY_BY_ID[tierId] || MISS_TIER;
}

export const CROWD_PENALTY_RULES = {
  minCountForPenalty: 2,
  heavyCrowdRatio: 0.4,
  mediumCrowdRatio: 0.3,
  lightCrowdRatio: 0.2,
  heavyDropToTierId: 'plankton',
  mediumTierDrop: 2,
  lightTierDrop: 1,
  multiGuessDefaultDrop: 1,
};

export const FUZZY_MATCH_RULES = {
  maxEditDistanceShort: 1,  // length <= 5
  maxEditDistanceMedium: 2, // length 6..11
  maxEditDistanceLong: 3,   // length >= 12
  minSimilarityRatio: 0.76,
};

export const OCEAN_ZONES = [
  { minDepth: 0, id: 'sunlight', labelKey: 'zone_sunlight', color: '#38bdf8' },
  { minDepth: 200, id: 'twilight', labelKey: 'zone_twilight', color: '#3b82f6' },
  { minDepth: 1000, id: 'midnight', labelKey: 'zone_midnight', color: '#6366f1' },
  { minDepth: 4000, id: 'abyssal', labelKey: 'zone_abyssal', color: '#a855f7' },
  { minDepth: 6000, id: 'hadal', labelKey: 'zone_hadal', color: '#00f5d4' },
];

export const KRILL_COLORS = [
  { id: 'eo_coral', hex: '#ff6b4a', glow: '#ffa38c', shade: '#b83218', labelKey: 'color_coral' },
  { id: 'bio_cyan', hex: '#00f5d4', glow: '#99ffef', shade: '#009985', labelKey: 'color_cyan' },
  { id: 'violet_abyss', hex: '#a855f7', glow: '#e2c2ff', shade: '#6b21a8', labelKey: 'color_violet' },
  { id: 'gold_angler', hex: '#fbbf24', glow: '#fef08a', shade: '#b45309', labelKey: 'color_gold' },
  { id: 'emerald_kelp', hex: '#10b981', glow: '#86efac', shade: '#047857', labelKey: 'color_emerald' },
  { id: 'magenta_jelly', hex: '#f472b6', glow: '#fbcfe8', shade: '#be185d', labelKey: 'color_pink' },
];

export const KRILL_ACCESSORIES = [
  { id: 'none', labelKey: 'acc_none' },
  { id: 'crown', labelKey: 'acc_crown' },
  { id: 'snorkel', labelKey: 'acc_snorkel' },
  { id: 'tophat', labelKey: 'acc_tophat' },
  { id: 'eo_pin', labelKey: 'acc_eo_pin' },
  { id: 'glasses', labelKey: 'acc_glasses' },
];

export const GAME_PHASES = {
  LOBBY: 'lobby',
  PROMPT: 'prompt',
  GRADING: 'grading',
  REVEAL: 'reveal',
  PODIUM: 'podium',
};

export const OCEAN_CANVAS_CONFIG = {
  minScaleDepth: 1200,
  minDisplayScale: 1500,
  scaleHeadroomRatio: 1.12,
  diveViewportHeightPx: 520,
  podiumViewportHeightPx: 480,
  podiumWorldHeightPx: 1800,
  lobbyGridColumns: 5,
};

export const PODIUM_TIMINGS_MS = {
  revealThirdMs: 1300,
  revealSecondMs: 2900,
  revealFirstMs: 4600,
};

