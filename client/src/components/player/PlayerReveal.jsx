import { AlertTriangle, Anchor, Sparkles } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import RarityBadge from '../common/RarityBadge';
import PixelKrill from '../PixelKrill';

export default function PlayerReveal({ reveal, player }) {
  const { t } = useLanguage();
  if (!reveal) return null;

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col items-center justify-center px-5 py-6 max-w-md mx-auto">
      <div className="w-full pixel-panel-bright p-6 text-center space-y-5">
        <div className="flex justify-center">
          <PixelKrill colorId={player.colorId} accessoryId={player.accessoryId} size={102} />
        </div>

        <div>
          <span
            className={`inline-block font-pixel text-[10px] px-3 py-1 border-2 ${
              reveal.isValid
                ? 'bg-[#08382c] border-[#10b981] text-[#6ee7b7]'
                : 'bg-[#1a2436] border-[#64748b] text-[#94a3b8]'
            }`}
          >
            {reveal.isValid ? t('valid_answer') : t('miss_answer')}
          </span>
          <h2 className="mt-3 font-vt text-3xl font-bold text-white break-words">
            {reveal.canonicalText || reveal.rawAnswer || '—'}
          </h2>
          {reveal.source === 'ai' && (
            <span className="mt-1 inline-flex items-center gap-1 text-xs font-bold text-[#00f5d4]">
              <Sparkles className="w-3.5 h-3.5" />
              {t('ai_validated_tag')}
            </span>
          )}
        </div>

        <div className="flex justify-center">
          <RarityBadge tierId={reveal.finalTierId} showPoints />
        </div>

        {reveal.isCrowdDowngraded && (
          <div className="bg-[#422506] border-2 border-[#fbbf24] px-3.5 py-2.5 text-xs font-bold text-[#fde68a] flex items-center justify-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#fbbf24] shrink-0" />
            <span>{t('crowd_downgrade_alert')}</span>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div className="bg-[#020813] border-2 border-[#38bdf8] p-3.5">
            <div className="text-[11px] font-bold text-slate-400">{t('round_depth_gain')}</div>
            <div className="mt-2 font-pixel text-base text-[#00f5d4]">
              +{reveal.depthMeters}
              {t('meters_unit')}
            </div>
          </div>
          <div className="bg-[#020813] border-2 border-[#ff6b4a] p-3.5">
            <div className="text-[11px] font-bold text-slate-400 flex items-center justify-center gap-1">
              <Anchor className="w-3.5 h-3.5 text-[#ff6b4a]" />
              {t('total_depth_label')}
            </div>
            <div className="mt-2 font-pixel text-base text-white">
              {reveal.totalDepth}
              {t('meters_unit')}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
