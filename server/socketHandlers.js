import { GAME_PHASES } from '../shared/gameConfig.js';
import { getQuizById } from './quizStore.js';

export function registerSocketHandlers(io, roomManager) {
  io.on('connection', (socket) => {
    socket.on('host:create_room', async ({ quizId }, callback) => {
      try {
        const quiz = await getQuizById(quizId);
        const room = roomManager.createRoom(quiz, socket.id);
        socket.join(`host:${room.pin}`);
        roomManager.emitLobbyState(room);
        callback?.({ ok: true, pin: room.pin, quizTitle: quiz.title });
      } catch {
        callback?.({ ok: false, error: 'quiz_not_found' });
      }
    });

    socket.on('player:validate_pin', ({ pin }, callback) => {
      const room = roomManager.getRoom(pin);
      if (!room) return callback?.({ ok: false, error: 'room_not_found' });
      if (room.phase !== GAME_PHASES.LOBBY) return callback?.({ ok: false, error: 'game_already_started' });
      callback?.({ ok: true, pin: room.pin, quizTitle: room.quiz.title });
    });

    socket.on('player:join_room', (payload, callback) => {
      const result = roomManager.joinRoom(payload?.pin, socket, {
        nickname: payload?.nickname,
        colorId: payload?.colorId,
        accessoryId: payload?.accessoryId,
        playerId: payload?.playerId,
      });

      if (result.error) return callback?.({ ok: false, error: result.error });

      callback?.({
        ok: true,
        pin: result.room.pin,
        quizTitle: result.room.quiz.title,
        player: {
          id: result.player.id,
          nickname: result.player.nickname,
          colorId: result.player.colorId,
          accessoryId: result.player.accessoryId,
          totalDepth: result.player.totalDepth,
        },
        phase: result.room.phase,
      });
    });

    socket.on('player:reconnect', ({ pin, playerId }, callback) => {
      callback?.(roomManager.reconnectPlayer(pin, socket, playerId));
    });

    socket.on('player:suggest_answer', ({ pin, answer }, callback) => {
      callback?.(roomManager.suggestAnswer(pin, answer));
    });

    const handleAnswerSubmit = ({ pin, playerId, answer }, callback) => {
      callback?.(roomManager.submitAnswer(pin, socket, answer, playerId));
    };

    socket.on('player:submit_answer', handleAnswerSubmit);
    socket.on('submit_answer', handleAnswerSubmit);

    socket.on('host:kick_player', ({ pin, playerId }) => roomManager.kickPlayer(pin, socket.id, playerId));
    socket.on('host:start_game', ({ pin }) => roomManager.startGame(pin, socket.id));
    socket.on('host:end_prompt', ({ pin }) => roomManager.finishPromptAndGrade(pin, socket.id));
    socket.on('host:next_step', ({ pin }) => roomManager.nextStep(pin, socket.id));
    socket.on('host:play_again', ({ pin }) => roomManager.playAgain(pin, socket.id));
    socket.on('host:back_to_lobby', ({ pin }) => roomManager.backToLobby(pin, socket.id));

    socket.on('disconnect', () => roomManager.handleDisconnect(socket.id));
  });
}
