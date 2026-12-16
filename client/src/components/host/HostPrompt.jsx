import { useEffect, useState } from 'react';
import { Clock, FastForward, Loader2, Users } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import BrandLogo from '../common/BrandLogo';

export default function HostPrompt({ promptState, lockProgress, isGrading, onEndPrompt }) {
  const { t } = useLanguage();
  const [remainingMs, setRemainingMs] = useState(0);

  useEffect(() => {
    if (!promptState?.endsAt) return;
    const tick = () => setRemainingMs(Math.max(0, promptState.endsAt - Date.now()));
    tick();
    const id = setInterval(tick, 100);
    return () => clearInterval(id);
  }, [promptState?.endsAt]);

  const totalMs = (promptState?.timeLimit || 25) * 1000;
  const pct = Math.max(0, Math.min(100, (remainingMs / totalMs) * 100));
  const secondsLeft = Math.ceil(remainingMs / 1000);
  const locked = lockProgress?.lockedInCount ?? 0;
  const total = lockProgress?.totalPlayers ?? promptState?.totalPlayers ?? 0;

  return (
    <div className="relative z-10 host-viewport-lock flex flex-col justify-between px-[clamp(1rem,2.5vw,2.5rem)] py-[clamp(0.75rem,2vh,1.5rem)] max-w-6xl mx-auto gap-[clamp(0.75rem,2vh,1.5rem)]">
      <header className="shrink-0 flex items-center justify-between gap-4">
        <BrandLogo size="sm" />
        <div className="pixel-panel px-4 py-1.5 font-pixel text-xs text-[#7dd3fc]">
          {t('question_progress')} {(promptState?.questionIndex ?? 0) + 1} /{' '}
          {promptState?.totalQuestions ?? 1}
        </div>
      </header>

      <main className="flex-1 min-h-0 flex flex-col items-center justify-center text-center gap-[clamp(1rem,3vh,2rem)]">
        {isGrading ? (
          <div className="pixel-panel-bright px-[clamp(1.5rem,4vw,3rem)] py-[clamp(1.5rem,4vh,3rem)] flex flex-col items-center gap-4">
            <Loader2 className="w-12 h-12 sm:w-14 sm:h-14 text-[#00f5d4] animate-spin" />
            <p className="font-pixel text-sm sm:text-lg text-white leading-relaxed">
              {t('grading_in_progress')}
            </p>
          </div>
        ) : (
          <>
            <div className="pixel-panel-bright px-[clamp(1.25rem,3vw,2.5rem)] py-[clamp(1rem,4vh,3rem)] w-full max-h-[55vh] flex items-center justify-center overflow-hidden">
              <h1
                className="font-vt text-[clamp(2rem,6vh,4.5rem)] font-bold text-white leading-tight"
                style={{ textShadow: '3px 3px 0px #020813' }}
              >
                {promptState?.prompt}
              </h1>
            </div>

            <div className="shrink-0 w-full max-w-3xl space-y-3">
              <div className="flex items-center justify-between gap-4">
                <div className="inline-flex items-center gap-2.5 text-white">
                  <Users className="w-5 h-5 sm:w-6 sm:h-6 text-[#00f5d4]" />
                  <span className="font-pixel text-base sm:text-lg text-[#00f5d4]">
                    {locked}/{total}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-slate-300">
                    {t('locked_in_counter')}
                  </span>
                </div>

                <div
                  className={`inline-flex items-center gap-2 font-pixel text-lg sm:text-xl ${
                    secondsLeft <= 5 ? 'text-[#ff6b4a]' : 'text-[#00f5d4]'
                  }`}
                >
                  <Clock className="w-5 h-5 sm:w-6 sm:h-6" />
                  {secondsLeft}s
                </div>
              </div>

              <div className="h-5 sm:h-6 w-full bg-[#020813] border-3 border-[#38bdf8] p-1">
                <div
                  className="h-full"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: secondsLeft <= 5 ? '#ff6b4a' : '#00f5d4',
                  }}
                />
              </div>
            </div>
          </>
        )}
      </main>

      <footer className="shrink-0 flex justify-end">
        {!isGrading && (
          <button
            type="button"
            onClick={onEndPrompt}
            className="pixel-btn pixel-btn-slate inline-flex items-center gap-2 px-5 py-2.5 text-xs font-bold"
          >
            <FastForward className="w-4 h-4 text-[#ff6b4a]" />
            {t('end_round_now')}
          </button>
        )}
      </footer>
    </div>
  );
}
