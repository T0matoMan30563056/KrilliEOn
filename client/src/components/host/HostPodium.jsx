import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Crown, RotateCcw, Users } from 'lucide-react';
import {
  OCEAN_CANVAS_CONFIG,
  OCEAN_ZONES,
  PODIUM_TIMINGS_MS,
} from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import BrandLogo from '../common/BrandLogo';
import { PixelAnglerSilhouette, PixelJellyfish, PixelSeaweed } from '../common/PixelOceanDecor';
import RarityBadge from '../common/RarityBadge';
import PixelKrill from '../PixelKrill';

export default function HostPodium({ podiumData, onPlayAgain, onBackToLobby }) {
  const { t } = useLanguage();
  const [stage, setStage] = useState(0);
  const [measuredHeight, setMeasuredHeight] = useState(OCEAN_CANVAS_CONFIG.podiumViewportHeightPx);
  const viewportRef = useRef(null);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const updateHeight = () => {
      if (el.clientHeight > 0) setMeasuredHeight(el.clientHeight);
    };
    updateHeight();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateHeight) : null;
    ro?.observe(el);
    window.addEventListener('resize', updateHeight);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateHeight);
    };
  }, []);

  useEffect(() => {
    setStage(0);
    const timers = [
      setTimeout(() => setStage(1), PODIUM_TIMINGS_MS.revealThirdMs),
      setTimeout(() => setStage(2), PODIUM_TIMINGS_MS.revealSecondMs),
      setTimeout(() => setStage(3), PODIUM_TIMINGS_MS.revealFirstMs),
    ];
    return () => timers.forEach(clearTimeout);
  }, [podiumData]);

  const standings = podiumData?.standings || [];
  const maxDepth = Math.max(
    OCEAN_CANVAS_CONFIG.minScaleDepth,
    standings[0]?.totalDepth || OCEAN_CANVAS_CONFIG.minScaleDepth
  );
  const top3 = standings.slice(0, 3);
  const targetDepth =
    stage === 0
      ? 0
      : stage === 1
      ? top3[2]?.totalDepth ?? top3[top3.length - 1]?.totalDepth ?? maxDepth * 0.5
      : stage === 2
      ? top3[1]?.totalDepth ?? top3[0]?.totalDepth ?? maxDepth * 0.8
      : top3[0]?.totalDepth ?? maxDepth;

  const worldHeight = OCEAN_CANVAS_CONFIG.podiumWorldHeightPx;
  const viewportHeight = measuredHeight || OCEAN_CANVAS_CONFIG.podiumViewportHeightPx;
  const targetY = Math.min(
    Math.max(0, worldHeight - viewportHeight),
    Math.max(0, (targetDepth / maxDepth) * (worldHeight - 280) - viewportHeight * 0.42)
  );
  const cameraScale = stage === 3 ? 1.06 : stage >= 1 ? 1.02 : 1;

  return (
    <div className="relative z-10 host-viewport-lock flex flex-col px-[clamp(1rem,2vw,2rem)] py-[clamp(0.6rem,1.8vh,1.25rem)] max-w-7xl mx-auto gap-[clamp(0.6rem,1.5vh,1rem)]">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0">
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <h1 className="font-pixel text-[clamp(0.95rem,2.4vh,1.25rem)] text-white truncate" style={{ textShadow: '3px 3px 0px #020813' }}>
              {t('podium_title')}
            </h1>
            <p className="mt-0.5 text-xs sm:text-sm text-[#7dd3fc] truncate">{t('podium_subtitle')}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onBackToLobby}
            className="pixel-btn pixel-btn-slate inline-flex items-center gap-2 px-4 py-2 text-xs font-bold"
          >
            <Users className="w-4 h-4" />
            {t('back_to_lobby_btn')}
          </button>
          <button
            type="button"
            onClick={onPlayAgain}
            className="pixel-btn pixel-btn-coral inline-flex items-center gap-2 px-5 py-2 font-pixel text-xs"
          >
            <RotateCcw className="w-4 h-4" />
            {t('play_again_btn')}
          </button>
        </div>
      </header>

      <div
        ref={viewportRef}
        style={{ boxShadow: '6px 6px 0px #020813' }}
        className="relative flex-1 min-h-0 w-full overflow-hidden border-4 border-[#00f5d4] bg-[#020813]"
      >
        <motion.div
          animate={{ y: -targetY, scale: cameraScale }}
          transition={{ duration: 1.3, ease: [0.22, 1, 0.36, 1] }}
          style={{ height: worldHeight, transformOrigin: '50% 80%' }}
          className="relative w-full pixel-ocean-shaft"
        >
          {OCEAN_ZONES.map((zone) => {
            const topPx = Math.min(worldHeight - 80, (zone.minDepth / maxDepth) * (worldHeight - 280) + 60);
            return (
              <div
                key={zone.id}
                style={{ top: topPx }}
                className="absolute inset-x-0 border-t-2 border-dashed border-[#38bdf8]/30 px-5 py-1.5 flex items-center gap-3 pointer-events-none"
              >
                <span className="font-pixel text-[10px] text-[#00f5d4]">
                  {zone.minDepth}
                  {t('meters_unit')}
                </span>
                <span className="text-xs font-bold text-slate-300">{t(zone.labelKey)}</span>
              </div>
            );
          })}

          <PixelJellyfish className="absolute left-10 top-[35%]" />
          <PixelAnglerSilhouette className="absolute right-12 top-[68%]" />
          <div className="absolute bottom-0 inset-x-0 flex justify-around pointer-events-none opacity-80">
            <PixelSeaweed height={64} />
            <PixelSeaweed height={84} />
            <PixelSeaweed height={58} />
          </div>

          {standings.map((p, idx) => {
            const topPx = (p.totalDepth / maxDepth) * (worldHeight - 300) + 80;
            const leftPct = idx === 0 ? 50 : idx === 1 ? 28 : idx === 2 ? 72 : 14 + ((idx * 19) % 72);
            const isSpotlight =
              (stage >= 1 && idx === 2) || (stage >= 2 && idx === 1) || (stage >= 3 && idx === 0);

            return (
              <div
                key={p.id}
                style={{ top: topPx, left: `${leftPct}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${
                  isSpotlight ? 'z-30 scale-105' : 'z-10 opacity-75'
                }`}
              >
                {isSpotlight && (
                  <div className="mb-2 bg-[#ff6b4a] border-2 border-[#020813] px-3 py-1 font-pixel text-[10px] text-white flex items-center gap-1.5" style={{ boxShadow: '3px 3px 0px #020813' }}>
                    {idx === 0 && <Crown className="w-3.5 h-3.5" />}
                    {idx === 0
                      ? t('apex_krill_badge')
                      : idx === 1
                      ? t('second_deepest')
                      : t('third_deepest')}
                  </div>
                )}

                <PixelKrill
                  colorId={p.colorId}
                  accessoryId={p.accessoryId}
                  size={idx === 0 ? 116 : idx < 3 ? 92 : 66}
                />

                <div
                  className={`mt-2 px-4 py-2.5 text-center min-w-[160px] ${
                    idx === 0 && isSpotlight
                      ? 'pixel-panel-coral'
                      : isSpotlight
                      ? 'pixel-panel-bright'
                      : 'pixel-panel'
                  }`}
                >
                  <div className="text-sm font-bold text-white">{p.nickname}</div>
                  <div className="mt-1 font-pixel text-sm text-[#00f5d4]">
                    {p.totalDepth}
                    {t('meters_unit')}
                  </div>
                  {isSpotlight && p.rarestAnswer && (
                    <div className="mt-2 flex flex-col items-center gap-1.5 border-t-2 border-[#103761] pt-2">
                      <span className="text-xs font-bold text-slate-300 truncate max-w-[175px]">
                        “{p.rarestAnswer.text}”
                      </span>
                      <RarityBadge tierId={p.rarestAnswer.tierId} size="sm" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </motion.div>
      </div>
    </div>
  );
}
