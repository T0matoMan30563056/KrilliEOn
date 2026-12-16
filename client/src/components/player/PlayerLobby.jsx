import { useLanguage } from '../../i18n/LanguageContext';
import BrandLogo from '../common/BrandLogo';
import PixelKrill from '../PixelKrill';

export default function PlayerLobby({ player, pin }) {
  const { t } = useLanguage();

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-between px-5 py-6 text-center">
      <div className="flex w-full max-w-sm items-center justify-between">
        <BrandLogo size="sm" />
        <span className="font-pixel text-[10px] text-[#00f5d4] bg-[#020813] border-2 border-[#00f5d4] px-3 py-1.5">
          PIN {pin}
        </span>
      </div>

      <div className="pixel-panel-bright px-6 py-8 max-w-sm w-full flex flex-col items-center">
        <PixelKrill colorId={player.colorId} accessoryId={player.accessoryId} size={132} />

        <div className="mt-4 bg-[#020813] border-2 border-[#38bdf8] px-4 py-1.5 font-pixel text-xs text-white">
          {player.nickname}
        </div>

        <h1 className="mt-5 font-pixel text-sm leading-relaxed text-[#00f5d4]">
          {t('player_lobby_ready')}
        </h1>
        <p className="mt-3 text-xs text-slate-300">{t('waiting_for_host')}</p>
      </div>

      <div className="h-4" />
    </div>
  );
}
