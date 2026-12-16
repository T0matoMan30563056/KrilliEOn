import { useEffect, useState } from 'react';
import { AlertTriangle, ArrowRight, Sparkles, Table2, Waves } from 'lucide-react';
import { REVEAL_DIVE_DELAY_MS, getTierById } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import BrandLogo from '../common/BrandLogo';
import RarityBadge from '../common/RarityBadge';
import OceanDiveCanvas from './OceanDiveCanvas';

export default function HostReveal({ reveal, onNextStep }) {
  const { t } = useLanguage();
  const [viewMode, setViewMode] = useState('table');

  useEffect(() => {
    setViewMode('table');
    const timer = setTimeout(() => {
      setViewMode((curr) => (curr === 'table' ? 'dive' : curr));
    }, REVEAL_DIVE_DELAY_MS * 3);
    return () => clearTimeout(timer);
  }, [reveal?.questionIndex]);

  if (!reveal) return null;

  const isLastQuestion = reveal.questionIndex + 1 >= reveal.totalQuestions;
  const useCompactGrid = reveal.results.length > 8;

  return (
    <div className="relative z-10 host-viewport-lock flex flex-col px-[clamp(1rem,2vw,2rem)] py-[clamp(0.6rem,1.8vh,1.25rem)] max-w-7xl mx-auto gap-[clamp(0.6rem,1.6vh,1.1rem)]">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-4 min-w-0 flex-1">
          <BrandLogo size="sm" />
          <div className="min-w-0">
            <div className="font-pixel text-[10px] text-[#00f5d4]">
              {t('question_progress')} {reveal.questionIndex + 1} / {reveal.totalQuestions}
            </div>
            <h1 className="font-vt text-[clamp(1.35rem,3.4vh,2.25rem)] font-bold text-white leading-tight truncate">
              {reveal.prompt}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex gap-2">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold ${
                viewMode === 'table' ? 'pixel-btn-cyan' : 'pixel-btn-slate'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" />
              {t('reveal_table_tab')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('dive')}
              className={`pixel-btn inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold ${
                viewMode === 'dive' ? 'pixel-btn-coral' : 'pixel-btn-slate'
              }`}
            >
              <Waves className="w-3.5 h-3.5" />
              {t('reveal_dive_tab')}
            </button>
          </div>

          <button
            type="button"
            onClick={onNextStep}
            className="pixel-btn pixel-btn-coral inline-flex items-center gap-2 px-5 py-2 font-pixel text-xs"
          >
            {isLastQuestion ? t('final_podium_btn') : t('next_question_btn')}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col">
        {viewMode === 'table' ? (
          useCompactGrid ? (
            <div className="pixel-panel flex-1 min-h-0 overflow-y-auto p-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 auto-rows-max content-start">
              {reveal.results.map((res) => {
                const baseTier = getTierById(res.baseTierId);
                return (
                  <div
                    key={res.playerId}
                    className="bg-[#041122] border-2 border-[#103761] px-3.5 py-2.5 flex flex-col justify-between gap-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-sm text-white truncate">{res.nickname}</span>
                      <div className="shrink-0 text-right">
                        <span className="font-pixel text-[11px] text-[#00f5d4]">
                          +{res.depthMeters}
                          {t('meters_unit')}
                        </span>
                        <span className="ml-1.5 font-pixel text-[9px] text-slate-400">
                          ({res.totalDepth}
                          {t('meters_unit')})
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 min-w-0">
                      <span
                        className={`font-vt text-xl font-bold truncate ${
                          res.isValid ? 'text-white' : 'text-slate-500 line-through'
                        }`}
                      >
                        {res.canonicalText || res.rawAnswer || '—'}
                      </span>
                      {res.source === 'ai' && (
                        <Sparkles className="w-3.5 h-3.5 text-[#00f5d4] shrink-0" title={t('ai_validated_tag')} />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <RarityBadge tierId={res.finalTierId} size="sm" />
                      {res.isCrowdDowngraded && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#fde68a]">
                          <AlertTriangle className="w-3 h-3 text-[#fbbf24]" />
                          {t(baseTier.shortLabelKey)}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="pixel-panel flex-1 min-h-0 overflow-y-auto">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 z-10">
                    <tr className="border-b-4 border-[#38bdf8] bg-[#020813] font-pixel text-[10px] text-[#7dd3fc]">
                      <th className="px-5 py-3">{t('col_player')}</th>
                      <th className="px-5 py-3">{t('col_answer')}</th>
                      <th className="px-5 py-3">{t('col_rarity')}</th>
                      <th className="px-5 py-3 text-right">{t('col_depth')}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y-2 divide-[#103761]">
                    {reveal.results.map((res) => {
                      const baseTier = getTierById(res.baseTierId);
                      return (
                        <tr key={res.playerId} className="hover:bg-[#0b2442]">
                          <td className="px-5 py-2.5 font-bold text-white">{res.nickname}</td>
                          <td className="px-5 py-2.5">
                            <div className="flex items-center gap-2">
                              <span
                                className={`font-vt text-2xl font-bold ${
                                  res.isValid ? 'text-white' : 'text-slate-500 line-through'
                                }`}
                              >
                                {res.canonicalText || res.rawAnswer || '—'}
                              </span>
                              {res.source === 'ai' && (
                                <span className="inline-flex items-center gap-1 bg-[#020813] border border-[#00f5d4] px-2 py-0.5 text-[10px] font-bold text-[#00f5d4]">
                                  <Sparkles className="w-3 h-3" />
                                  {t('ai_validated_tag')}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <RarityBadge tierId={res.finalTierId} size="sm" />
                              {res.isCrowdDowngraded && (
                                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#fde68a]">
                                  <AlertTriangle className="w-3.5 h-3.5 text-[#fbbf24]" />
                                  {t('original_tier_was')} {t(baseTier.shortLabelKey)}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-2.5 text-right">
                            <span className="font-pixel text-xs text-[#00f5d4]">
                              +{res.depthMeters}
                              {t('meters_unit')}
                            </span>
                            <span className="ml-2 font-pixel text-[10px] text-slate-400">
                              ({res.totalDepth}
                              {t('meters_unit')})
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        ) : (
          <div className="flex-1 min-h-0 flex flex-col">
            <OceanDiveCanvas results={reveal.results} />
          </div>
        )}
      </main>
    </div>
  );
}
