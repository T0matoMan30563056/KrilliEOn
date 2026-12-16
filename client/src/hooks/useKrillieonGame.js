import { useEffect, useState } from 'react';
import { GAME_PHASES } from '../../../shared/gameConfig.js';
import { useSocketEvents } from './useSocket';

const INITIAL_QUERY_PIN = new URLSearchParams(window.location.search).get('pin') || '';
const SESSION_KEY = 'krillieon_player_session';

function readStoredSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStoredSession(data) {
  try {
    if (data) sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
    else sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore storage quota errors
  }
}

export function useKrillieonGame() {
  const stored = readStoredSession();
  const [screen, setScreen] = useState(() => (stored?.playerId && stored?.pin ? 'player_lobby' : 'player_landing'));
  const [pendingPin, setPendingPin] = useState({ pin: INITIAL_QUERY_PIN || stored?.pin || '', quizTitle: '' });
  const [playerInfo, setPlayerInfo] = useState(() => stored?.player || null);
  const [lobby, setLobby] = useState(() => (stored?.pin ? { pin: stored.pin, quizTitle: '', players: [] } : null));
  const [promptState, setPromptState] = useState(null);
  const [lockProgress, setLockProgress] = useState(null);
  const [isGrading, setIsGrading] = useState(false);
  const [hostReveal, setHostReveal] = useState(null);
  const [playerReveal, setPlayerReveal] = useState(null);
  const [podiumData, setPodiumData] = useState(null);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [landingError, setLandingError] = useState('');

  const socket = useSocketEvents({
    connect: () => {
      const saved = readStoredSession();
      if (saved?.pin && saved?.playerId) {
        socket.emit('player:reconnect', { pin: saved.pin, playerId: saved.playerId }, (res) => {
          if (res?.ok && res.player) {
            setPlayerInfo(res.player);
            setLobby((prev) => prev || { pin: res.pin, quizTitle: '', players: [] });
            if (res.phase === GAME_PHASES.LOBBY) setScreen('player_lobby');
          } else {
            writeStoredSession(null);
            setPlayerInfo(null);
            setScreen((curr) => (curr.startsWith('host') ? curr : 'player_landing'));
          }
        });
      }
    },
    'room:lobby_update': (payload) => {
      setLobby(payload);
      if (payload.phase === GAME_PHASES.LOBBY) {
        setIsGrading(false);
        setHostReveal(null);
        setPlayerReveal(null);
        setPodiumData(null);
        setScreen((curr) => (curr.startsWith('host') ? 'host_lobby' : 'player_lobby'));
      }
    },
    'game:prompt': (payload) => {
      setPromptState(payload);
      setLockProgress({ lockedInCount: payload.lockedInCount || 0, totalPlayers: payload.totalPlayers });
      setIsGrading(false);
      setHostReveal(null);
      setPlayerReveal(null);
      setScreen((curr) => (curr.startsWith('host') ? 'host_prompt' : 'player_prompt'));
    },
    'game:lock_progress': setLockProgress,
    'game:grading': () => setIsGrading(true),
    'game:reveal': (payload) => {
      setIsGrading(false);
      setHostReveal(payload);
      setScreen('host_reveal');
    },
    'game:player_reveal': (payload) => {
      setIsGrading(false);
      setPlayerReveal(payload);
      setScreen('player_reveal');
    },
    'game:podium': (payload) => {
      setIsGrading(false);
      setPodiumData(payload);
      setScreen((curr) => (curr.startsWith('host') ? 'host_podium' : 'player_podium'));
    },
    'player:kicked': () => {
      writeStoredSession(null);
      setPlayerInfo(null);
      setLandingError('kicked');
      setScreen('player_landing');
    },
    'room:host_disconnected': () => {
      writeStoredSession(null);
      setPlayerInfo(null);
      setLandingError('host_disconnected');
      setScreen('player_landing');
    },
  });

  useEffect(() => {
    const saved = readStoredSession();
    if (socket.connected && saved?.pin && saved?.playerId) {
      socket.emit('player:reconnect', { pin: saved.pin, playerId: saved.playerId });
    }
  }, [socket]);

  const validatePin = (pin) =>
    new Promise((resolve) => {
      setLandingError('');
      socket.emit('player:validate_pin', { pin }, (res) => {
        if (res?.ok) {
          setPendingPin({ pin: res.pin, quizTitle: res.quizTitle });
          setScreen('player_setup');
        }
        resolve(res || { ok: false, error: 'room_not_found' });
      });
    });

  const joinRoom = ({ pin, nickname, colorId, accessoryId }) =>
    new Promise((resolve) => {
      const saved = readStoredSession();
      const existingPlayerId = saved?.pin === pin ? saved.playerId : undefined;
      socket.emit('player:join_room', { pin, nickname, colorId, accessoryId, playerId: existingPlayerId }, (res) => {
        if (res?.ok) {
          writeStoredSession({ pin: res.pin, playerId: res.player.id, player: res.player });
          setPlayerInfo(res.player);
          setLobby((prev) => prev || { pin: res.pin, quizTitle: res.quizTitle, players: [] });
          setScreen('player_lobby');
        }
        resolve(res || { ok: false, error: 'room_not_found' });
      });
    });

  const submitAnswer = (answer) =>
    new Promise((resolve) => {
      const activePin = lobby?.pin || pendingPin.pin || readStoredSession()?.pin;
      const activePlayerId = playerInfo?.id || readStoredSession()?.playerId;
      let settled = false;
      const timeout = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve({ ok: false, error: 'connection_lost' });
        }
      }, 6000);

      socket.emit('player:submit_answer', { pin: activePin, playerId: activePlayerId, answer }, (res) => {
        if (!settled) {
          settled = true;
          clearTimeout(timeout);
          resolve(res || { ok: false, error: 'connection_lost' });
        }
      });
    });

  const suggestAnswer = (answer) =>
    new Promise((resolve) => {
      const activePin = lobby?.pin || pendingPin.pin || readStoredSession()?.pin;
      if (!activePin || !socket.connected) {
        resolve({ ok: false, suggestions: [] });
        return;
      }
      socket.emit('player:suggest_answer', { pin: activePin, answer }, (res) => {
        resolve(res || { ok: false, suggestions: [] });
      });
    });

  const startHostRoom = (quizId) => {
    writeStoredSession(null);
    socket.emit('host:create_room', { quizId }, (res) => {
      if (res?.ok) setScreen('host_lobby');
    });
  };

  return {
    socket, screen, setScreen, pendingPin, playerInfo, lobby, promptState,
    lockProgress, isGrading, hostReveal, playerReveal, podiumData,
    editingQuiz, setEditingQuiz, landingError, validatePin, joinRoom, submitAnswer, suggestAnswer, startHostRoom,
  };
}
