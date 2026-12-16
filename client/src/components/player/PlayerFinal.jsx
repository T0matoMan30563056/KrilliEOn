import { Award } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import RarityBadge from '../common/RarityBadge';
import PixelKrill from '../PixelKrill';

export default function PlayerFinal({ podiumData }) {
  const { t } = useLanguage();
  if (!podiumData?.player) return null;

  const { rank, totalPlayers, player } = podiumData;

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-6 max-w-md mx-auto text-center">
      <div className="w-full pixel-panel-coral p-6 space-y-5">
        <div className="inline-flex items-center gap-2 bg-[#ff6b4a] border-2 border-[#020813] px-4 py-1.5 font-pixel text-xs text-white">
          <Award className="w-4 h-4" />
          #{rank} / {totalPlayers}
        </div>

        <div className="flex justify-center">
          <PixelKrill colorId={player.colorId} accessoryId={player.accessoryId} size={126} />
        </div>

        <div>
          <h2 className="font-bold text-xl text-white">{player.nickname}</h2>
          <p className="mt-2 font-pixel text-2xl text-[#00f5d4]">
            {player.totalDepth}
            {t('meters_unit')}
          </p>
          <p className="text-xs font-bold text-slate-400 mt-1.5">{t('total_depth_label')}</p>
        </div>

        {player.rarestAnswer && (
          <div className="bg-[#020813] border-2 border-[#38bdf8] p-4 space-y-2.5">
            <div className="text-xs font-bold text-slate-400">{t('rarest_catch_label')}</div>
            <div className="font-vt text-2xl font-bold text-white">{player.rarestAnswer.text}</div>
            <div className="flex justify-center">
              <RarityBadge tierId={player.rarestAnswer.tierId} size="sm" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
