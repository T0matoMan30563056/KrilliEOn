import { motion } from 'framer-motion';
import { OCEAN_CANVAS_CONFIG, OCEAN_ZONES } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import { PixelAnglerSilhouette, PixelJellyfish, PixelSeaweed } from '../common/PixelOceanDecor';
import PixelKrill from '../PixelKrill';

export default function OceanDiveCanvas({ results = [] }) {
  const { t } = useLanguage();
  const maxDepth = Math.max(
    OCEAN_CANVAS_CONFIG.minScaleDepth,
    ...results.map((r) => r.totalDepth || 0)
  );
  const scaleMax = Math.max(
    maxDepth * OCEAN_CANVAS_CONFIG.scaleHeadroomRatio,
    OCEAN_CANVAS_CONFIG.minDisplayScale
  );
  const visibleZones = OCEAN_ZONES.filter((z) => z.minDepth <= scaleMax * 1.05);
  const krillSize = results.length > 12 ? 44 : results.length > 7 ? 54 : 66;

  return (
    <div
      style={{ boxShadow: '6px 6px 0px #020813' }}
      className="relative w-full h-full flex-1 min-h-0 overflow-hidden border-4 border-[#38bdf8] pixel-ocean-shaft"
    >
      {/* Chunky Pixel Depth Ruler */}
      <div className="absolute inset-y-0 left-0 w-36 sm:w-48 border-r-4 border-[#38bdf8] bg-[#020813]/80 pointer-events-none z-10">
        {visibleZones.map((zone) => {
          const topPct = Math.min(92, (zone.minDepth / scaleMax) * 90 + 4);
          return (
            <div
              key={zone.id}
              style={{ top: `${topPct}%` }}
              className="absolute inset-x-0 flex items-center gap-2 px-2.5 sm:px-3 -translate-y-1/2"
            >
              <span className="inline-block w-2 h-2 bg-[#00f5d4] shrink-0" />
              <span className="font-pixel text-[10px] text-[#00f5d4]">
                {zone.minDepth}
                {t('meters_unit')}
              </span>
              <span className="text-[11px] font-bold text-slate-300 truncate">
                {t(zone.labelKey)}
              </span>
            </div>
          );
        })}
      </div>

      {/* Stepped Pixel Zone Divider Lines */}
      {visibleZones.map((zone) => {
        const topPct = Math.min(92, (zone.minDepth / scaleMax) * 90 + 4);
        return (
          <div
            key={`line-${zone.id}`}
            style={{ top: `${topPct}%` }}
            className="absolute left-36 sm:left-48 right-0 border-t-2 border-dashed border-[#38bdf8]/35 pointer-events-none"
          />
        );
      })}

      {/* Ambient Pixel Sea Creatures along the depths */}
      <PixelJellyfish className="absolute right-8 top-[32%]" />
      <PixelAnglerSilhouette className="absolute right-12 bottom-[14%]" />
      <div className="absolute bottom-0 left-36 sm:left-48 right-0 flex justify-around pointer-events-none opacity-80">
        <PixelSeaweed height={52} />
        <PixelSeaweed height={66} />
        <PixelSeaweed height={48} />
      </div>

      {/* Diving Pixel Krills */}
      <div className="absolute inset-y-0 left-36 sm:left-48 right-4">
        {results.map((res, idx) => {
          const startTopPct = ((res.previousDepth || 0) / scaleMax) * 80 + 8;
          const endTopPct = ((res.totalDepth || 0) / scaleMax) * 80 + 8;
          const leftPct =
            results.length === 1 ? 50 : 12 + (idx / Math.max(1, results.length - 1)) * 76;

          return (
            <motion.div
              key={res.playerId}
              initial={{ top: `${startTopPct}%` }}
              animate={{ top: `${endTopPct}%` }}
              transition={{ duration: 1.4, ease: 'linear', delay: idx * 0.08 }}
              style={{ left: `${leftPct}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center z-20"
            >
              <div className="mb-1 flex items-center gap-1.5 bg-[#020813] border-2 border-[#38bdf8] px-2 py-0.5 whitespace-nowrap">
                <span className="text-[11px] font-bold text-white">{res.nickname}</span>
                <span className="font-pixel text-[9px] text-[#00f5d4]">
                  {res.totalDepth}
                  {t('meters_unit')}
                </span>
              </div>
              <PixelKrill
                colorId={res.colorId}
                accessoryId={res.accessoryId}
                size={krillSize}
                flip={idx % 2 === 1}
              />
              {res.depthMeters > 0 && (
                <span className="mt-0.5 bg-[#020813] border border-[#ff6b4a] px-1.5 py-0.5 font-pixel text-[9px] text-[#ff6b4a]">
                  +{res.depthMeters}
                  {t('meters_unit')}
                </span>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
