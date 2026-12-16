import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Send, Sparkles } from 'lucide-react';
import { MAX_ANSWER_LENGTH } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import PixelKrill from '../PixelKrill';

export default function PlayerPrompt({ promptState, player, isGrading, onSubmitAnswer, onSuggestAnswer }) {
  const { t } = useLanguage();
  const [answer, setAnswer] = useState(promptState?.submittedAnswer || '');
  const [lockedIn, setLockedIn] = useState(Boolean(promptState?.alreadyLockedIn));
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [wrongShake, setWrongShake] = useState(false);
  const [remainingMs, setRemainingMs] = useState(0);

  const inputRef = useRef(null);
  const suggestTimerRef = useRef(null);
  const suggestSeqRef = useRef(0);

  useEffect(() => {
    setAnswer(promptState?.submittedAnswer || '');
    setLockedIn(Boolean(promptState?.alreadyLockedIn));
    setSubmitting(false);
    setSubmitError('');
    setSuggestions([]);
    setWrongShake(false);
    if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
  }, [promptState?.questionIndex, promptState?.alreadyLockedIn, promptState?.submittedAnswer]);

  useEffect(() => {
    return () => {
      if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
    };
  }, []);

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

  const triggerShake = () => {
    setWrongShake(false);
    requestAnimationFrame(() => setWrongShake(true));
  };

  const handleInputChange = (e) => {
    const nextVal = e.target.value;
    setAnswer(nextVal);
    if (submitError && nextVal.trim()) {
      setSubmitError('');
    }

    if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
    const trimmed = nextVal.trim();
    if (trimmed.length < 3 || !onSuggestAnswer) {
      suggestSeqRef.current += 1;
      setSuggestions([]);
      return;
    }

    const seq = ++suggestSeqRef.current;
    suggestTimerRef.current = setTimeout(async () => {
      const res = await onSuggestAnswer(trimmed);
      if (seq === suggestSeqRef.current) {
        setSuggestions(Array.isArray(res?.suggestions) ? res.suggestions : []);
      }
    }, 180);
  };

  const submitValue = async (rawValue) => {
    const trimmed = String(rawValue || '').trim();
    if (lockedIn || submitting || isGrading || !trimmed) return;

    if (suggestTimerRef.current) clearTimeout(suggestTimerRef.current);
    suggestSeqRef.current += 1;
    setSubmitError('');
    setSubmitting(true);
    const res = await onSubmitAnswer(trimmed);
    setSubmitting(false);

    if (res?.ok) {
      setAnswer(res.answer || trimmed);
      setSuggestions([]);
      setLockedIn(true);
    } else if (res?.error === 'wrong_answer') {
      setAnswer('');
      setSubmitError(t('error_wrong_answer'));
      setSuggestions(Array.isArray(res.suggestions) ? res.suggestions : []);
      triggerShake();
      requestAnimationFrame(() => inputRef.current?.focus());
    } else {
      setSubmitError(t(`error_${res?.error}`) || t('error_connection_lost'));
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    submitValue(answer);
  };

  const handlePickSuggestion = (suggestion) => {
    submitValue(suggestion);
  };

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col justify-between px-4 py-4 max-w-md mx-auto">
      <div className="space-y-2.5">
        <div className="flex items-center justify-between text-xs font-bold text-[#7dd3fc]">
          <span>
            {t('question_progress')} {(promptState?.questionIndex ?? 0) + 1} /{' '}
            {promptState?.totalQuestions ?? 1}
          </span>
          <span className={`font-pixel text-xs ${secondsLeft <= 5 ? 'text-[#ff6b4a]' : 'text-[#00f5d4]'}`}>
            {secondsLeft}s
          </span>
        </div>
        <div className="h-4 w-full bg-[#020813] border-2 border-[#38bdf8] p-0.5">
          <div
            className="h-full"
            style={{
              width: `${pct}%`,
              backgroundColor: secondsLeft <= 5 ? '#ff6b4a' : '#00f5d4',
            }}
          />
        </div>
      </div>

      <div className="my-auto py-4 space-y-4">
        <div className="pixel-panel p-5 text-center">
          <h2 className="font-vt text-3xl sm:text-4xl font-bold text-white leading-tight">
            {promptState?.prompt}
          </h2>
        </div>

        {isGrading ? (
          <div className="pixel-panel-bright p-6 text-center space-y-3">
            <Loader2 className="w-9 h-9 text-[#00f5d4] animate-spin mx-auto" />
            <p className="font-pixel text-xs text-[#00f5d4] leading-relaxed">
              {t('grading_in_progress')}
            </p>
          </div>
        ) : lockedIn ? (
          <div className="pixel-panel-bright p-6 text-center space-y-3">
            <CheckCircle2 className="w-9 h-9 text-[#10b981] mx-auto" />
            <p className="font-pixel text-xs text-white">{t('answer_locked')}</p>
            <p className="text-base font-bold text-[#00f5d4] break-words">“{answer}”</p>
            <p className="text-xs text-slate-300">{t('waiting_other_krills')}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <input
              ref={inputRef}
              type="text"
              autoFocus
              maxLength={MAX_ANSWER_LENGTH}
              value={answer}
              onChange={handleInputChange}
              placeholder={t('answer_placeholder')}
              className={`pixel-input w-full px-4 py-4 text-lg font-bold placeholder:text-slate-500 ${
                submitError ? '!border-[#ff6b4a]' : ''
              } ${wrongShake ? 'pixel-wrong-shake' : ''}`}
            />
            {submitError && (
              <div
                onAnimationEnd={() => setWrongShake(false)}
                className={`flex items-center justify-center gap-2 text-center text-xs font-bold text-[#ff6b4a] bg-[#020813] border-2 border-[#ff6b4a] py-2.5 px-3 ${
                  wrongShake ? 'pixel-wrong-shake' : ''
                }`}
              >
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{submitError}</span>
              </div>
            )}
            {suggestions.length > 0 && (
              <div className="bg-[#06182e] border-2 border-[#00f5d4] px-3 py-2.5 space-y-2">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-[#00f5d4]">
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>{t('did_you_mean')}:</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      disabled={submitting}
                      onClick={() => handlePickSuggestion(suggestion)}
                      className="pixel-btn pixel-btn-cyan px-3 py-1.5 text-sm font-bold text-left"
                    >
                      {suggestion}?
                    </button>
                  ))}
                </div>
              </div>
            )}
            <button
              type="submit"
              disabled={submitting || !answer.trim()}
              className="pixel-btn pixel-btn-coral w-full flex items-center justify-center gap-2 py-4 font-pixel text-sm"
            >
              {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              {submitting ? t('loading') : t('submit_answer')}
            </button>
          </form>
        )}
      </div>

      <div className="flex items-center justify-center gap-2 pb-1">
        <PixelKrill colorId={player.colorId} accessoryId={player.accessoryId} size={40} animateSwim={false} showBubbles={false} />
        <span className="text-xs font-bold text-slate-300">{player.nickname}</span>
      </div>
    </div>
  );
}
