import {
  CROWD_PENALTY_RULES,
  DEPTH_PER_POINT,
  FUZZY_MATCH_RULES,
  MISS_TIER,
  RARITY_TIERS,
  getTierById,
} from '../shared/gameConfig.js';
import { judgeAnswerWithAI } from './aiService.js';

export function normalizeText(str) {
  return String(str || '')
    .toLowerCase()
    .trim()
    .replace(/[.,!?;:'"()[\]{}]/g, '')
    .replace(/\s+/g, ' ');
}

export function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));
  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
    }
  }
  return dp[m][n];
}

function getAllowedEditDistance(len) {
  if (len <= 5) return FUZZY_MATCH_RULES.maxEditDistanceShort;
  if (len <= 11) return FUZZY_MATCH_RULES.maxEditDistanceMedium;
  return FUZZY_MATCH_RULES.maxEditDistanceLong;
}

function foldDiacritics(str) {
  return String(str || '')
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'a')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

export function findExactBankMatch(rawInput, answerBank = []) {
  const normalized = normalizeText(rawInput);
  if (!normalized) return null;

  for (const entry of answerBank) {
    const candidates = [entry.text, ...(entry.aliases || [])];
    const matchedCandidate = candidates.find((c) => normalizeText(c) === normalized);
    if (matchedCandidate) {
      return { entry, matchedCandidate };
    }
  }
  return null;
}

export function findDidYouMeanSuggestions(rawInput, answerBank = [], maxSuggestions = 2) {
  const normIn = normalizeText(rawInput);
  if (!normIn || normIn.length < 3 || findExactBankMatch(rawInput, answerBank)) {
    return [];
  }

  const foldedIn = foldDiacritics(normIn);
  let substringEntryCount = 0;
  for (const entry of answerBank) {
    const candidates = [entry.text, ...(entry.aliases || [])];
    if (candidates.some((c) => foldDiacritics(normalizeText(c)).includes(foldedIn))) {
      substringEntryCount += 1;
    }
  }

  const bestByCanonical = new Map();

  for (const entry of answerBank) {
    for (const candidate of [entry.text, ...(entry.aliases || [])]) {
      const normCand = normalizeText(candidate);
      if (!normCand || normCand === normIn) continue;

      const foldedCand = foldDiacritics(normCand);
      let score = 0;

      if (foldedIn === foldedCand) {
        score = 0.99;
      } else {
        const maxLen = Math.max(foldedIn.length, foldedCand.length);
        const dist = levenshteinDistance(foldedIn, foldedCand);
        const similarity = 1 - dist / maxLen;

        if (substringEntryCount >= 3 && dist > 1) {
          continue;
        }

        const isPrefixMatch =
          foldedIn.length >= 4 &&
          foldedCand.startsWith(foldedIn) &&
          foldedIn.length / foldedCand.length >= 0.52;

        if (isPrefixMatch) {
          score = Math.max(score, 0.72 + 0.25 * (foldedIn.length / foldedCand.length));
        }

        const isShortFuzzy = foldedCand.length <= 5 && dist <= 1 && similarity >= 0.65;
        const isLongFuzzy =
          foldedCand.length >= 6 &&
          similarity >= 0.62 &&
          dist <= Math.max(2, Math.floor(maxLen * 0.38));

        if (isShortFuzzy || isLongFuzzy) {
          const rawPenalty = normCand !== foldedCand && normIn !== foldedIn ? 0 : 0.01;
          score = Math.max(score, similarity - rawPenalty);
        }
      }

      if (score > 0) {
        const existing = bestByCanonical.get(entry.text);
        if (!existing || score > existing.score) {
          bestByCanonical.set(entry.text, { candidate, score });
        }
      }
    }
  }

  return Array.from(bestByCanonical.values())
    .sort((a, b) => b.score - a.score)
    .slice(0, maxSuggestions)
    .map((item) => item.candidate);
}

export function findBestBankMatch(rawInput, answerBank) {
  const exact = findExactBankMatch(rawInput, answerBank);
  if (exact) {
    return { entry: exact.entry, matchType: 'exact' };
  }

  const normalized = normalizeText(rawInput);
  if (!normalized) return null;

  let best = null;
  let bestScore = 0;

  for (const entry of answerBank) {
    for (const candidate of [entry.text, ...(entry.aliases || [])]) {
      const normCand = normalizeText(candidate);
      if (!normCand) continue;
      const maxLen = Math.max(normalized.length, normCand.length);
      const dist = levenshteinDistance(normalized, normCand);
      const similarity = 1 - dist / maxLen;

      if (dist <= getAllowedEditDistance(maxLen) && similarity >= FUZZY_MATCH_RULES.minSimilarityRatio) {
        if (similarity > bestScore) {
          bestScore = similarity;
          best = { entry, matchType: 'fuzzy' };
        }
      }
    }
  }

  return best;
}

export function applyCrowdPenalty(baseTierId, sameAnswerCount, totalPlayers) {
  const baseTier = getTierById(baseTierId);
  if (baseTier.id === MISS_TIER.id) {
    return { finalTier: MISS_TIER, isCrowdDowngraded: false, crowdRatio: 0 };
  }

  const ratio = sameAnswerCount / Math.max(1, totalPlayers);
  if (sameAnswerCount < CROWD_PENALTY_RULES.minCountForPenalty) {
    return { finalTier: baseTier, isCrowdDowngraded: false, crowdRatio: ratio };
  }

  let finalOrder = baseTier.order;
  if (ratio > CROWD_PENALTY_RULES.heavyCrowdRatio) {
    finalOrder = getTierById(CROWD_PENALTY_RULES.heavyDropToTierId).order;
  } else if (ratio >= CROWD_PENALTY_RULES.mediumCrowdRatio) {
    finalOrder = Math.max(0, baseTier.order - CROWD_PENALTY_RULES.mediumTierDrop);
  } else if (ratio > CROWD_PENALTY_RULES.lightCrowdRatio || sameAnswerCount >= CROWD_PENALTY_RULES.minCountForPenalty) {
    finalOrder = Math.max(0, baseTier.order - CROWD_PENALTY_RULES.lightTierDrop);
  }

  const finalTier = RARITY_TIERS.find((t) => t.order === finalOrder) || RARITY_TIERS[0];
  return { finalTier, isCrowdDowngraded: finalTier.order < baseTier.order, crowdRatio: ratio };
}

export async function gradeRoundSubmissions({ prompt, answerBank, submissions, totalPlayers, apiKey }) {
  const workingBank = answerBank.map((a) => ({ text: a.text, aliases: [...(a.aliases || [])], tier: a.tier }));
  const initialMatches = new Map();
  const unmatchedByNormalized = new Map();

  for (const sub of submissions) {
    const raw = String(sub.answer || '').trim();
    if (!raw) {
      initialMatches.set(sub.playerId, { matched: false, raw: '' });
      continue;
    }
    const match = findBestBankMatch(raw, workingBank);
    if (match) {
      initialMatches.set(sub.playerId, {
        matched: true,
        raw,
        canonicalText: match.entry.text,
        baseTierId: match.entry.tier,
        source: match.matchType,
      });
    } else {
      const norm = normalizeText(raw);
      initialMatches.set(sub.playerId, { matched: false, raw, pendingNorm: norm });
      if (norm && !unmatchedByNormalized.has(norm)) unmatchedByNormalized.set(norm, raw);
    }
  }

  const aiVerdicts = new Map();
  if (apiKey && unmatchedByNormalized.size > 0) {
    const judged = await Promise.all(
      Array.from(unmatchedByNormalized.entries()).map(async ([norm, raw]) => [
        norm,
        await judgeAnswerWithAI(prompt, raw, workingBank, apiKey),
      ])
    );
    for (const [norm, verdict] of judged) {
      aiVerdicts.set(norm, verdict);
      if (verdict.isValid && !findBestBankMatch(verdict.canonicalText, workingBank)) {
        workingBank.push({
          text: verdict.canonicalText,
          aliases: norm !== normalizeText(verdict.canonicalText) ? [unmatchedByNormalized.get(norm)] : [],
          tier: verdict.tier,
        });
      }
    }
  }

  const resolved = submissions.map((sub) => {
    const st = initialMatches.get(sub.playerId);
    if (!st || (!st.matched && !st.pendingNorm)) {
      return { playerId: sub.playerId, rawAnswer: st?.raw || '', canonicalText: st?.raw || '', isValid: false, baseTierId: MISS_TIER.id, source: 'empty' };
    }
    if (st.matched) {
      return { playerId: sub.playerId, rawAnswer: st.raw, canonicalText: st.canonicalText, isValid: true, baseTierId: st.baseTierId, source: st.source };
    }
    const ai = aiVerdicts.get(st.pendingNorm);
    if (ai?.isValid) {
      return { playerId: sub.playerId, rawAnswer: st.raw, canonicalText: ai.canonicalText, isValid: true, baseTierId: ai.tier, source: 'ai' };
    }
    return { playerId: sub.playerId, rawAnswer: st.raw, canonicalText: st.raw, isValid: false, baseTierId: MISS_TIER.id, source: ai ? 'ai_reject' : 'miss' };
  });

  const canonicalCounts = new Map();
  for (const item of resolved) {
    if (item.isValid) {
      const key = normalizeText(item.canonicalText);
      canonicalCounts.set(key, (canonicalCounts.get(key) || 0) + 1);
    }
  }

  const results = resolved.map((item) => {
    if (!item.isValid) {
      return { ...item, baseTier: MISS_TIER, finalTier: MISS_TIER, points: 0, depthMeters: 0, matchCount: 0, isCrowdDowngraded: false };
    }
    const matchCount = canonicalCounts.get(normalizeText(item.canonicalText)) || 1;
    const baseTier = getTierById(item.baseTierId);
    const { finalTier, isCrowdDowngraded } = applyCrowdPenalty(item.baseTierId, matchCount, totalPlayers);
    const depthMeters = finalTier.points * DEPTH_PER_POINT;
    return { ...item, baseTier, finalTier, points: finalTier.points, depthMeters, matchCount, isCrowdDowngraded };
  });

  return { results, updatedBank: workingBank };
}
