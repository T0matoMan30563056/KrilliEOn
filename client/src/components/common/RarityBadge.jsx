import { getTierById } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import PixelRarityIcon from './PixelRarityIcon';

export default function RarityBadge({ tierId, showPoints = false, size = 'md' }) {
  const { t } = useLanguage();
  const tier = getTierById(tierId);

  const sizeClass =
    size === 'sm' ? 'px-2.5 py-1 text-[10px]' : 'px-3.5 py-1.5 text-[11px] sm:text-xs';

  return (
    <span
      style={{ boxShadow: tier.glowShadow }}
      className={`inline-flex items-center gap-2 border-2 font-pixel tracking-tight ${tier.bgClass} ${tier.borderClass} ${tier.textClass} ${sizeClass}`}
    >
      <PixelRarityIcon tierId={tier.id} size={size === 'sm' ? 14 : 16} />
      <span>{t(tier.labelKey)}</span>
      {showPoints && tier.points > 0 && (
        <span className="text-white">
          +{tier.depthMeters}
          {t('meters_unit')}
        </span>
      )}
    </span>
  );
}
