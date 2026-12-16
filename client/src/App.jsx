import PixelOceanDecor from './components/common/PixelOceanDecor';
import HostHome from './components/host/HostHome';
import HostLobby from './components/host/HostLobby';
import HostPodium from './components/host/HostPodium';
import HostPrompt from './components/host/HostPrompt';
import HostReveal from './components/host/HostReveal';
import QuizBuilder from './components/host/QuizBuilder';
import PlayerFinal from './components/player/PlayerFinal';
import PlayerJoinSetup from './components/player/PlayerJoinSetup';
import PlayerLanding from './components/player/PlayerLanding';
import PlayerLobby from './components/player/PlayerLobby';
import PlayerPrompt from './components/player/PlayerPrompt';
import PlayerReveal from './components/player/PlayerReveal';
import { useKrillieonGame } from './hooks/useKrillieonGame';
import { LanguageProvider } from './i18n/LanguageContext';

function AppContent() {
  const game = useKrillieonGame();
  const isHostMode = game.screen.startsWith('host');

  return (
    <div
      className={`pixel-ocean-backdrop relative overflow-x-hidden ${
        isHostMode ? 'host-viewport-lock' : 'min-h-[100dvh]'
      }`}
    >
      <PixelOceanDecor />

      {game.screen === 'player_landing' && (
        <PlayerLanding
          initialPin={game.pendingPin.pin}
          externalError={game.landingError}
          onValidatePin={game.validatePin}
          onGoHost={() => game.setScreen('host_home')}
        />
      )}

      {game.screen === 'player_setup' && (
        <PlayerJoinSetup
          pin={game.pendingPin.pin}
          quizTitle={game.pendingPin.quizTitle}
          onJoin={game.joinRoom}
          onBack={() => game.setScreen('player_landing')}
        />
      )}

      {game.screen === 'player_lobby' && game.playerInfo && (
        <PlayerLobby player={game.playerInfo} pin={game.pendingPin.pin || game.lobby?.pin} />
      )}

      {game.screen === 'player_prompt' && game.playerInfo && (
        <PlayerPrompt
          promptState={game.promptState}
          player={game.playerInfo}
          isGrading={game.isGrading}
          onSubmitAnswer={game.submitAnswer}
          onSuggestAnswer={game.suggestAnswer}
        />
      )}

      {game.screen === 'player_reveal' && game.playerInfo && (
        <PlayerReveal reveal={game.playerReveal} player={game.playerInfo} />
      )}

      {game.screen === 'player_podium' && <PlayerFinal podiumData={game.podiumData} />}

      {game.screen === 'host_home' && (
        <HostHome
          onStartRoom={game.startHostRoom}
          onCreateQuiz={() => {
            game.setEditingQuiz(null);
            game.setScreen('host_builder');
          }}
          onEditQuiz={(quiz) => {
            game.setEditingQuiz(quiz);
            game.setScreen('host_builder');
          }}
          onBackPlayer={() => game.setScreen('player_landing')}
        />
      )}

      {game.screen === 'host_builder' && (
        <QuizBuilder
          initialQuiz={game.editingQuiz}
          onSaved={() => game.setScreen('host_home')}
          onCancel={() => game.setScreen('host_home')}
        />
      )}

      {game.screen === 'host_lobby' && game.lobby && isHostMode && (
        <HostLobby
          lobby={game.lobby}
          onStartGame={() => game.socket.emit('host:start_game', { pin: game.lobby.pin })}
          onKickPlayer={(playerId) =>
            game.socket.emit('host:kick_player', { pin: game.lobby.pin, playerId })
          }
        />
      )}

      {game.screen === 'host_prompt' && game.lobby && (
        <HostPrompt
          promptState={game.promptState}
          lockProgress={game.lockProgress}
          isGrading={game.isGrading}
          onEndPrompt={() => game.socket.emit('host:end_prompt', { pin: game.lobby.pin })}
        />
      )}

      {game.screen === 'host_reveal' && game.lobby && (
        <HostReveal
          reveal={game.hostReveal}
          onNextStep={() => game.socket.emit('host:next_step', { pin: game.lobby.pin })}
        />
      )}

      {game.screen === 'host_podium' && game.lobby && (
        <HostPodium
          podiumData={game.podiumData}
          onPlayAgain={() => game.socket.emit('host:play_again', { pin: game.lobby.pin })}
          onBackToLobby={() => game.socket.emit('host:back_to_lobby', { pin: game.lobby.pin })}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  );
}
