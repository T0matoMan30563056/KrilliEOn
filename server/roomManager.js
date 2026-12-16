import crypto from 'node:crypto';
import { DEFAULT_ROUND_SECONDS, GAME_PHASES, MAX_ANSWER_LENGTH } from '../shared/gameConfig.js';
import {
  findDidYouMeanSuggestions,
  findExactBankMatch,
  gradeRoundSubmissions,
} from './gradingEngine.js';
import { getEffectiveGeminiKey } from './quizStore.js';
import {
  applyRoundResultsToPlayers,
  buildPromptPayload,
  generateUniquePin,
  normalizePin,
  resolvePlayerAvatar,
  sanitizeNickname,
  serializeRoomPlayers,
} from './roomHelpers.js';

export class RoomManager {
  constructor(io) {
    this.io = io;
    this.rooms = new Map();
  }

  createRoom(quiz, hostSocketId) {
    for (const [existingPin, room] of this.rooms.entries()) {
      if (room.hostSocketId === hostSocketId) {
        this.clearRoomTimer(room);
        this.rooms.delete(existingPin);
      }
    }

    const pin = generateUniquePin(this.rooms);
    const room = {
      pin,
      hostSocketId,
      quiz: structuredClone(quiz),
      phase: GAME_PHASES.LOBBY,
      questionIndex: 0,
      players: new Map(),
      socketToPlayer: new Map(),
      submissions: new Map(),
      lastRevealByPlayer: new Map(),
      lastStandings: [],
      timerHandle: null,
      roundEndsAt: null,
      gradingInProgress: false,
    };
    this.rooms.set(pin, room);
    return room;
  }

  getRoom(pin) {
    return this.rooms.get(normalizePin(pin));
  }

  clearRoomTimer(room) {
    if (room?.timerHandle) {
      clearTimeout(room.timerHandle);
      room.timerHandle = null;
    }
  }

  emitLobbyState(room, hostOnly = false) {
    const payload = {
      pin: room.pin,
      quizTitle: room.quiz.title,
      questionCount: room.quiz.questions.length,
      phase: room.phase,
      players: serializeRoomPlayers(room),
    };
    this.io.to(`host:${room.pin}`).emit('room:lobby_update', payload);
    if (!hostOnly) {
      this.io.to(`players:${room.pin}`).emit('room:lobby_update', payload);
    }
  }

  bindPlayerSocket(room, player, socket) {
    if (player.socketId && player.socketId !== socket.id) {
      room.socketToPlayer.delete(player.socketId);
    }
    player.socketId = socket.id;
    player.connected = true;
    room.socketToPlayer.set(socket.id, player.id);
    socket.join(`players:${room.pin}`);
  }

  joinRoom(pin, socket, { nickname, colorId, accessoryId, playerId }) {
    const room = this.getRoom(pin);
    if (!room) return { error: 'room_not_found' };

    if (playerId && room.players.has(playerId)) {
      const existing = room.players.get(playerId);
      const cleanName = sanitizeNickname(nickname || existing.nickname);
      const { validColor, validAccessory } = resolvePlayerAvatar(colorId || existing.colorId, accessoryId || existing.accessoryId, 0);
      Object.assign(existing, { nickname: cleanName, colorId: validColor, accessoryId: validAccessory });
      this.bindPlayerSocket(room, existing, socket);
      this.emitLobbyState(room, room.phase !== GAME_PHASES.LOBBY);
      return { room, player: existing };
    }

    const cleanName = sanitizeNickname(nickname);
    if (!cleanName) return { error: 'nickname_required' };
    if (room.phase !== GAME_PHASES.LOBBY) return { error: 'game_already_started' };

    const taken = Array.from(room.players.values()).some((p) => p.nickname.toLowerCase() === cleanName.toLowerCase());
    if (taken) return { error: 'nickname_taken' };

    const id = crypto.randomUUID();
    const { validColor, validAccessory } = resolvePlayerAvatar(colorId, accessoryId, room.players.size);
    const player = {
      id, socketId: socket.id, nickname: cleanName, colorId: validColor, accessoryId: validAccessory,
      totalPoints: 0, totalDepth: 0, currentAnswer: null, connected: true, rarestAnswer: null,
    };

    room.players.set(id, player);
    this.bindPlayerSocket(room, player, socket);
    this.emitLobbyState(room);
    return { room, player };
  }

  reconnectPlayer(pin, socket, playerId) {
    const room = this.getRoom(pin);
    if (!room || !playerId || !room.players.has(playerId)) return { ok: false, error: 'player_not_found' };
    const player = room.players.get(playerId);
    this.bindPlayerSocket(room, player, socket);
    this.emitLobbyState(room, room.phase !== GAME_PHASES.LOBBY);

    if (room.phase === GAME_PHASES.PROMPT) {
      const lockedAnswer = room.submissions.get(player.id)?.answer ?? player.currentAnswer;
      socket.emit('game:prompt', buildPromptPayload(room, { alreadyLockedIn: lockedAnswer !== null && lockedAnswer !== undefined, submittedAnswer: lockedAnswer || '' }));
    } else if (room.phase === GAME_PHASES.GRADING) {
      socket.emit('game:grading');
    } else if (room.phase === GAME_PHASES.REVEAL && room.lastRevealByPlayer.has(player.id)) {
      socket.emit('game:player_reveal', room.lastRevealByPlayer.get(player.id));
    } else if (room.phase === GAME_PHASES.PODIUM) {
      const rankIdx = room.lastStandings.findIndex((p) => p.id === player.id);
      if (rankIdx >= 0) {
        socket.emit('game:podium', { phase: GAME_PHASES.PODIUM, rank: rankIdx + 1, totalPlayers: room.lastStandings.length, player: room.lastStandings[rankIdx] });
      }
    }

    return { ok: true, pin: room.pin, phase: room.phase, player };
  }

  kickPlayer(pin, hostSocketId, playerId) {
    const room = this.getRoom(pin);
    if (!room || room.hostSocketId !== hostSocketId) return;
    const player = room.players.get(playerId);
    if (!player) return;

    if (player.socketId) {
      this.io.to(player.socketId).emit('player:kicked');
      room.socketToPlayer.delete(player.socketId);
    }
    room.players.delete(playerId);
    room.submissions.delete(playerId);
    this.emitLobbyState(room, room.phase !== GAME_PHASES.LOBBY);
  }

  handleDisconnect(socketId) {
    for (const room of this.rooms.values()) {
      if (room.hostSocketId === socketId) {
        this.clearRoomTimer(room);
        this.io.to(`players:${room.pin}`).emit('room:host_disconnected');
        this.rooms.delete(room.pin);
        return;
      }
      const playerId = room.socketToPlayer.get(socketId);
      if (playerId) {
        const player = room.players.get(playerId);
        if (player) {
          player.connected = false;
          room.socketToPlayer.delete(socketId);
          this.emitLobbyState(room, room.phase !== GAME_PHASES.LOBBY);
        }
        return;
      }
    }
  }

  startGame(pin, hostSocketId) {
    const room = this.getRoom(pin);
    if (!room || room.hostSocketId !== hostSocketId || room.players.size === 0) return;
    room.questionIndex = 0;
    this.beginPromptPhase(room);
  }

  beginPromptPhase(room) {
    this.clearRoomTimer(room);
    const question = room.quiz.questions[room.questionIndex];
    if (!question) return this.enterPodiumPhase(room);

    room.phase = GAME_PHASES.PROMPT;
    room.submissions.clear();
    room.lastRevealByPlayer.clear();
    room.gradingInProgress = false;
    for (const p of room.players.values()) p.currentAnswer = null;

    const durationSec = question.timeLimit || DEFAULT_ROUND_SECONDS;
    room.roundEndsAt = Date.now() + durationSec * 1000;
    const payload = buildPromptPayload(room);

    this.io.to(`host:${room.pin}`).emit('game:prompt', payload);
    this.io.to(`players:${room.pin}`).emit('game:prompt', payload);
    room.timerHandle = setTimeout(() => this.finishPromptAndGrade(room.pin), durationSec * 1000);
  }

  suggestAnswer(pin, answerText) {
    const room = this.getRoom(pin);
    if (!room || room.phase !== GAME_PHASES.PROMPT) return { ok: false, suggestions: [] };

    const cleanAnswer = String(answerText || '').trim().slice(0, MAX_ANSWER_LENGTH);
    if (!cleanAnswer) return { ok: true, suggestions: [] };

    const question = room.quiz.questions[room.questionIndex];
    const suggestions = findDidYouMeanSuggestions(cleanAnswer, question?.answers || []);
    return { ok: true, suggestions };
  }

  submitAnswer(pin, socket, answerText, clientPlayerId = null) {
    const room = this.getRoom(pin);
    if (!room || room.phase !== GAME_PHASES.PROMPT) return { ok: false, error: 'not_accepting_answers' };

    const socketPlayerId = room.socketToPlayer.get(socket.id);
    const playerId = socketPlayerId || (clientPlayerId && room.players.has(clientPlayerId) ? clientPlayerId : null);
    if (!playerId || !room.players.has(playerId)) return { ok: false, error: 'player_not_found' };

    const player = room.players.get(playerId);
    if (!socketPlayerId) this.bindPlayerSocket(room, player, socket);
    if (room.submissions.has(playerId) || player.currentAnswer !== null) {
      return { ok: true, answer: room.submissions.get(playerId)?.answer ?? player.currentAnswer, alreadySubmitted: true };
    }

    const cleanAnswer = String(answerText || '').trim().slice(0, MAX_ANSWER_LENGTH);
    if (!cleanAnswer) return { ok: false, error: 'empty_answer' };

    const question = room.quiz.questions[room.questionIndex];
    const answerBank = question?.answers || [];
    const exactMatch = findExactBankMatch(cleanAnswer, answerBank);
    if (!exactMatch) {
      const suggestions = findDidYouMeanSuggestions(cleanAnswer, answerBank);
      return { ok: false, error: 'wrong_answer', suggestions };
    }

    player.currentAnswer = cleanAnswer;
    room.submissions.set(playerId, { answer: cleanAnswer, submittedAt: Date.now() });

    const lockedInCount = room.submissions.size;
    const connectedCount = Array.from(room.players.values()).filter((p) => p.connected).length;
    this.io.to(`host:${room.pin}`).emit('game:lock_progress', { lockedInCount, totalPlayers: room.players.size });

    if (connectedCount > 0 && lockedInCount >= connectedCount) {
      setImmediate(() => this.finishPromptAndGrade(room.pin));
    }
    return { ok: true, answer: cleanAnswer };
  }

  async finishPromptAndGrade(pin, hostSocketId = null) {
    const room = this.getRoom(pin);
    if (!room || room.phase !== GAME_PHASES.PROMPT || room.gradingInProgress) return;
    if (hostSocketId && room.hostSocketId !== hostSocketId) return;

    room.gradingInProgress = true;
    this.clearRoomTimer(room);
    room.phase = GAME_PHASES.GRADING;
    this.io.to(`host:${room.pin}`).emit('game:grading');
    this.io.to(`players:${room.pin}`).emit('game:grading');

    const question = room.quiz.questions[room.questionIndex];
    const playersList = Array.from(room.players.values());
    const submissions = playersList.map((p) => ({
      playerId: p.id,
      answer: room.submissions.get(p.id)?.answer ?? p.currentAnswer ?? '',
    }));

    const { key: apiKey } = await getEffectiveGeminiKey();
    const { results, updatedBank } = await gradeRoundSubmissions({ prompt: question.prompt, answerBank: question.answers, submissions, totalPlayers: playersList.length, apiKey });

    question.answers = updatedBank;
    const enrichedResults = applyRoundResultsToPlayers(room, results);
    room.phase = GAME_PHASES.REVEAL;
    room.gradingInProgress = false;

    this.io.to(`host:${room.pin}`).emit('game:reveal', {
      phase: GAME_PHASES.REVEAL, questionIndex: room.questionIndex, totalQuestions: room.quiz.questions.length,
      prompt: question.prompt, results: enrichedResults, players: serializeRoomPlayers(room).sort((a, b) => b.totalDepth - a.totalDepth),
    });

    for (const res of enrichedResults) {
      const playerReveal = { phase: GAME_PHASES.REVEAL, questionIndex: room.questionIndex, totalQuestions: room.quiz.questions.length, ...res };
      room.lastRevealByPlayer.set(res.playerId, playerReveal);
      const player = room.players.get(res.playerId);
      if (player?.socketId) this.io.to(player.socketId).emit('game:player_reveal', playerReveal);
    }
  }

  nextStep(pin, hostSocketId) {
    const room = this.getRoom(pin);
    if (!room || room.hostSocketId !== hostSocketId || room.phase !== GAME_PHASES.REVEAL) return;
    if (room.questionIndex + 1 < room.quiz.questions.length) {
      room.questionIndex += 1;
      this.beginPromptPhase(room);
    } else {
      this.enterPodiumPhase(room);
    }
  }

  enterPodiumPhase(room) {
    this.clearRoomTimer(room);
    room.phase = GAME_PHASES.PODIUM;
    const standings = serializeRoomPlayers(room).sort((a, b) => b.totalDepth - a.totalDepth || b.totalPoints - a.totalPoints);
    room.lastStandings = standings;
    this.io.to(`host:${room.pin}`).emit('game:podium', { phase: GAME_PHASES.PODIUM, quizTitle: room.quiz.title, standings });
    standings.forEach((playerData, idx) => {
      const player = room.players.get(playerData.id);
      if (player?.socketId) this.io.to(player.socketId).emit('game:podium', { phase: GAME_PHASES.PODIUM, rank: idx + 1, totalPlayers: standings.length, player: playerData });
    });
  }

  playAgain(pin, hostSocketId) {
    const room = this.getRoom(pin);
    if (!room || room.hostSocketId !== hostSocketId) return;
    for (const p of room.players.values()) Object.assign(p, { totalPoints: 0, totalDepth: 0, currentAnswer: null, rarestAnswer: null });
    room.submissions.clear();
    room.questionIndex = 0;
    this.beginPromptPhase(room);
  }

  backToLobby(pin, hostSocketId) {
    const room = this.getRoom(pin);
    if (!room || room.hostSocketId !== hostSocketId) return;
    this.clearRoomTimer(room);
    for (const p of room.players.values()) Object.assign(p, { totalPoints: 0, totalDepth: 0, currentAnswer: null, rarestAnswer: null });
    room.submissions.clear();
    room.questionIndex = 0;
    room.phase = GAME_PHASES.LOBBY;
    this.emitLobbyState(room);
  }
}
