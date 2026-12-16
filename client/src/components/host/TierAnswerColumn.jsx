import { Trash2 } from 'lucide-react';
import { RARITY_TIERS } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import PixelRarityIcon from '../common/PixelRarityIcon';

export default function TierAnswerColumn({ tier, answers, onUpdateAnswer, onRemoveAnswer }) {
  const { t } = useLanguage();
  const tierItems = answers
    .map((ans, idx) => ({ ans, idx }))
    .filter(({ ans }) => ans.tier === tier.id);

  return (
    <div
      style={{ boxShadow: tier.glowShadow }}
      className={`border-2 p-3 flex flex-col gap-2 bg-[#020813] ${tier.borderClass}`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className={`inline-flex items-center gap-1.5 ${tier.textClass}`}>
          <PixelRarityIcon tierId={tier.id} size={14} />
          {t(tier.labelKey)}
        </span>
        <span className="font-pixel text-[9px] text-slate-400">
          {tier.depthMeters}
          {t('meters_unit')}
        </span>
      </div>

      {tierItems.length === 0 ? (
        <p className="text-[11px] text-slate-500 py-2">{t('no_answers_in_tier')}</p>
      ) : (
        tierItems.map(({ ans, idx }) => (
          <div
            key={`${ans.text}-${idx}`}
            className="bg-[#071930] border-2 border-slate-700 p-2 space-y-1.5 text-xs"
          >
            <div className="flex items-start justify-between gap-1">
              <span className="font-bold text-white break-words">{ans.text}</span>
              <button
                type="button"
                onClick={() => onRemoveAnswer(idx)}
                className="text-slate-400 hover:text-[#ff6b4a] shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
            <input
              type="text"
              value={(ans.aliases || []).join(', ')}
              onChange={(e) =>
                onUpdateAnswer(idx, {
                  aliases: e.target.value
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                })
              }
              placeholder={t('aliases_placeholder')}
              className="pixel-input w-full px-2 py-1 text-[11px] text-slate-300"
            />
            <select
              value={ans.tier}
              onChange={(e) => onUpdateAnswer(idx, { tier: e.target.value })}
              className="pixel-input w-full px-1.5 py-1 text-[11px] text-sky-200"
            >
              {RARITY_TIERS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {t(opt.labelKey)}
                </option>
              ))}
            </select>
          </div>
        ))
      )}
    </div>
  );
}
