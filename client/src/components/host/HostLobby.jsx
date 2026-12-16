import { useEffect, useState } from 'react';
import { Play, Users } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useLanguage } from '../../i18n/LanguageContext';
import BrandLogo from '../common/BrandLogo';
import LanguageToggle from '../common/LanguageToggle';
import { PixelSeaweed } from '../common/PixelOceanDecor';
import PixelKrill from '../PixelKrill';

function getLobbyGridLayout(count) {
  if (count <= 6) {
    return { colsClass: 'grid-cols-2 sm:grid-cols-3', krillSize: 76 };
  }
  if (count <= 12) {
    return { colsClass: 'grid-cols-3 sm:grid-cols-4', krillSize: 62 };
  }
  if (count <= 20) {
    return { colsClass: 'grid-cols-4 sm:grid-cols-5', krillSize: 50 };
  }
  return { colsClass: 'grid-cols-4 sm:grid-cols-6 lg:grid-cols-8', krillSize: 40 };
}

export default function HostLobby({ lobby, onStartGame, onKickPlayer }) {
  const { t } = useLanguage();
  const [lanUrl, setLanUrl] = useState(window.location.origin);

  useEffect(() => {
    fetch('/api/network-info')
      .then((r) => r.json())
      .then((d) => {
        if (d?.url && d?.ip && d.ip !== 'localhost') setLanUrl(d.url);
      })
      .catch(() => {});
  }, []);

  const joinUrlWithPin = `${lanUrl}/?pin=${lobby.pin}`;
  const players = lobby.players || [];
  const { colsClass, krillSize } = getLobbyGridLayout(players.length);

  return (
    <div className="relative z-10 host-viewport-lock flex flex-col px-[clamp(1rem,2vw,2rem)] py-[clamp(0.6rem,1.8vh,1.25rem)] max-w-7xl mx-auto gap-[clamp(0.6rem,1.6vh,1.1rem)]">
      <header className="shrink-0 pixel-panel-bright p-[clamp(0.75rem,1.6vh,1.25rem)] flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-3">
            <BrandLogo size="sm" />
            <LanguageToggle />
          </div>
          <p className="text-xs sm:text-sm font-bold text-[#7dd3fc] truncate">{lobby.quizTitle}</p>
          <div className="text-xs font-bold text-slate-300">
            {t('join_at_url')}{' '}
            <span className="font-pixel text-[11px] text-[#00f5d4] break-all">{lanUrl}</span>
          </div>
        </div>

        <div className="flex items-center gap-4 sm:gap-6">
          <div className="text-center">
            <div className="text-xs font-bold text-[#7dd3fc] mb-1">{t('game_pin_label')}</div>
            <div
              className="font-pixel text-[clamp(1.6rem,4.5vh,3rem)] tracking-[0.12em] text-white leading-none"
              style={{ textShadow: '4px 4px 0px #020813' }}
            >
              {lobby.pin}
            </div>
          </div>

          <div
            className="bg-white p-1.5 border-4 border-[#020813] w-[clamp(72px,11vh,104px)] h-[clamp(72px,11vh,104px)] shrink-0"
            style={{ boxShadow: '4px 4px 0px #020813' }}
          >
            <QRCodeSVG value={joinUrlWithPin} className="w-full h-full" level="M" />
          </div>
        </div>
      </header>

      <div className="relative flex-1 min-h-0 pixel-ocean-shaft border-4 border-[#38bdf8] overflow-hidden flex items-center justify-center" style={{ boxShadow: '6px 6px 0px #020813' }}>
        {/* Stepped Pixel Surface Waves */}
        <svg viewBox="0 0 64 4" preserveAspectRatio="none" shapeRendering="crispEdges" className="absolute inset-x-0 top-0 h-5 w-full pointer-events-none">
          <rect x="0" y="0" width="64" height="2" fill="#38bdf8" opacity="0.5" />
          <rect x="2" y="2" width="6" height="1" fill="#7dd3fc" opacity="0.6" />
          <rect x="14" y="2" width="8" height="1" fill="#00f5d4" opacity="0.5" />
          <rect x="28" y="2" width="6" height="1" fill="#7dd3fc" opacity="0.6" />
          <rect x="42" y="2" width="9" height="1" fill="#00f5d4" opacity="0.5" />
          <rect x="56" y="2" width="5" height="1" fill="#7dd3fc" opacity="0.6" />
        </svg>

        {/* Swaying Pixel Seaweed along seabed */}
        <div className="absolute bottom-0 inset-x-0 flex justify-around pointer-events-none opacity-85">
          <PixelSeaweed height={52} />
          <PixelSeaweed height={68} />
          <PixelSeaweed height={48} />
          <PixelSeaweed height={60} />
        </div>

        {players.length > 0 ? (
          <div className="relative z-20 w-full h-full overflow-y-auto px-[clamp(0.75rem,2vw,2rem)] py-[clamp(0.75rem,2vh,1.5rem)] flex items-center justify-center">
            <div className={`grid ${colsClass} gap-[clamp(0.5rem,1.4vh,1.1rem)] w-full max-w-6xl place-items-center my-auto`}>
              {players.map((player, idx) => (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => onKickPlayer(player.id)}
                  title={t('kick_hint')}
                  style={{ opacity: player.connected ? 1 : 0.45 }}
                  className={`flex flex-col items-center group cursor-pointer ${
                    idx % 2 === 1 ? 'translate-y-1.5' : ''
                  }`}
                >
                  <div className="pixel-swim flex flex-col items-center">
                    <span className="mb-1 bg-[#020813] border-2 border-[#38bdf8] px-2 py-0.5 font-pixel text-[10px] text-white group-hover:border-[#ff6b4a] group-hover:text-[#ff6b4a] max-w-[140px] truncate">
                      {player.nickname}
                    </span>
                    <PixelKrill
                      colorId={player.colorId}
                      accessoryId={player.accessoryId}
                      size={krillSize}
                      flip={idx % 2 === 1}
                    />
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="relative z-20 flex items-center justify-center text-[#7dd3fc] font-pixel text-xs sm:text-sm text-center px-6">
            {t('need_one_player')}
          </div>
        )}
      </div>

      <footer className="shrink-0 flex flex-wrap items-center justify-between gap-4">
        <div className="pixel-panel inline-flex items-center gap-3 px-4 py-2 text-xs sm:text-sm font-bold text-white">
          <Users className="w-4 h-4 sm:w-5 sm:h-5 text-[#00f5d4]" />
          <span className="font-pixel text-xs sm:text-sm text-[#00f5d4]">{players.length}</span>
          <span>{t('krills_in_ocean')}</span>
          <span className="text-xs text-slate-400 hidden sm:inline">({t('kick_hint')})</span>
        </div>

        <button
          type="button"
          disabled={players.length === 0}
          onClick={onStartGame}
          className="pixel-btn pixel-btn-coral inline-flex items-center gap-2.5 px-7 py-3 font-pixel text-xs sm:text-sm"
        >
          <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-current" />
          {t('start_game_btn')}
        </button>
      </footer>
    </div>
  );
}
