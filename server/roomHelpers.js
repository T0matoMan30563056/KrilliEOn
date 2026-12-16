import crypto from 'node:crypto';
import {
  KRILL_ACCESSORIES,
  KRILL_COLORS,
  MAX_NICKNAME_LENGTH,
  PIN_LENGTH,
} from '../shared/gameConfig.js';

export function normalizePin(pin) {
  return String(pin || '').trim().toUpperCase();
}

export function generateUniquePin(roomsMap) {
  const min = 10 ** (PIN_LENGTH - 1);
  const max = 10 ** PIN_LENGTH - 1;
  let pin;
  do {
    pin = String(crypto.randomInt(min, max + 1));
  } while (roomsMap.has(pin));
  return pin;
}

export function serializeRoomPlayers(room) {
  return Array.from(room.players.values()).map((p) => ({
    id: p.id,
    nickname: p.nickname,
    colorId: p.colorId,
    accessoryId: p.accessoryId,
    totalPoints: p.totalPoints,
    totalDepth: p.totalDepth,
    connected: p.connected,
    rarestAnswer: p.rarestAnswer,
  }));
}

export function resolvePlayerAvatar(colorId, accessoryId, playerIndex) {
  const validColor = KRILL_COLORS.some((c) => c.id === colorId)
    ? colorId
    : KRILL_COLORS[playerIndex % KRILL_COLORS.length].id;
  const validAccessory = KRILL_ACCESSORIES.some((a) => a.id === accessoryId) ? accessoryId : 'none';
  return { validColor, validAccessory };
}

export function sanitizeNickname(nickname) {
  return String(nickname || '').trim().slice(0, MAX_NICKNAME_LENGTH);
}

export function buildPromptPayload(room, extra = {}) {
  const question = room.quiz.questions[room.questionIndex];
  return {
    phase: room.phase,
    questionIndex: room.questionIndex,
    totalQuestions: room.quiz.questions.length,
    prompt: question?.prompt || '',
    timeLimit: question?.timeLimit || 25,
    endsAt: room.roundEndsAt,
    totalPlayers: room.players.size,
    lockedInCount: room.submissions.size,
    ...extra,
  };
}

export function applyRoundResultsToPlayers(room, results) {
  const enriched = results.map((res) => {
    const player = room.players.get(res.playerId);
    const previousDepth = player.totalDepth;
    player.totalPoints += res.points;
    player.totalDepth += res.depthMeters;

    if (
      res.isValid &&
      (!player.rarestAnswer ||
        res.finalTier.order > player.rarestAnswer.tierOrder ||
        (res.finalTier.order === player.rarestAnswer.tierOrder &&
          res.depthMeters > player.rarestAnswer.depthMeters))
    ) {
      player.rarestAnswer = {
        text: res.canonicalText,
        tierId: res.finalTier.id,
        tierOrder: res.finalTier.order,
        depthMeters: res.depthMeters,
      };
    }

    return {
      playerId: player.id,
      nickname: player.nickname,
      colorId: player.colorId,
      accessoryId: player.accessoryId,
      rawAnswer: res.rawAnswer,
      canonicalText: res.canonicalText,
      isValid: res.isValid,
      source: res.source,
      baseTierId: res.baseTier.id,
      finalTierId: res.finalTier.id,
      points: res.points,
      depthMeters: res.depthMeters,
      previousDepth,
      totalDepth: player.totalDepth,
      matchCount: res.matchCount,
      isCrowdDowngraded: res.isCrowdDowngraded,
    };
  });

  enriched.sort((a, b) => b.depthMeters - a.depthMeters || b.totalDepth - a.totalDepth);
  return enriched;
}
