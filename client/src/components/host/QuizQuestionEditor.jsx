import { useState } from 'react';
import { Loader2, Plus, Sparkles, Trash2 } from 'lucide-react';
import { MAX_ROUND_SECONDS, MIN_ROUND_SECONDS, RARITY_TIERS } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import TierAnswerColumn from './TierAnswerColumn';

export default function QuizQuestionEditor({
  question,
  quizLanguage,
  onChange,
  onRemove,
  canRemove,
}) {
  const { t } = useLanguage();
  const [generating, setGenerating] = useState(false);
  const [aiError, setAiError] = useState('');
  const [manualText, setManualText] = useState('');
  const [manualAliases, setManualAliases] = useState('');
  const [manualTier, setManualTier] = useState(RARITY_TIERS[0].id);

  const handleGenerateAI = async () => {
    if (!question.prompt.trim()) return;
    setGenerating(true);
    setAiError('');
    try {
      const res = await fetch('/api/ai/generate-answers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: question.prompt, language: quizLanguage }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAiError(
          data.error === 'missing_gemini_key' ? t('ai_missing_key_hint') : data.error || t('ai_request_failed')
        );
        return;
      }
      const existingSet = new Set(question.answers.map((a) => a.text.toLowerCase()));
      const merged = [
        ...question.answers,
        ...(data.answers || []).filter((a) => !existingSet.has(a.text.toLowerCase())),
      ];
      onChange({ ...question, answers: merged });
    } catch {
      setAiError(t('ai_request_failed'));
    } finally {
      setGenerating(false);
    }
  };

  const handleAddManual = (e) => {
    e.preventDefault();
    const text = manualText.trim();
    if (!text) return;
    const aliases = manualAliases
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    onChange({
      ...question,
      answers: [...question.answers, { text, aliases, tier: manualTier }],
    });
    setManualText('');
    setManualAliases('');
  };

  return (
    <div className="pixel-panel p-5 space-y-5">
      <div className="flex flex-wrap items-start gap-4">
        <div className="flex-1 min-w-[240px]">
          <label className="block text-xs font-bold text-[#7dd3fc] mb-1.5">
            {t('prompt_label')}
          </label>
          <input
            type="text"
            value={question.prompt}
            onChange={(e) => onChange({ ...question, prompt: e.target.value })}
            placeholder={t('prompt_placeholder')}
            className="pixel-input w-full px-4 py-3 text-base font-bold"
          />
        </div>

        <div className="w-36">
          <label className="block text-xs font-bold text-[#7dd3fc] mb-1.5">
            {t('time_limit_label')}
          </label>
          <input
            type="number"
            min={MIN_ROUND_SECONDS}
            max={MAX_ROUND_SECONDS}
            value={question.timeLimit}
            onChange={(e) => onChange({ ...question, timeLimit: Number(e.target.value) })}
            className="pixel-input w-full px-3.5 py-3 font-pixel text-sm text-[#00f5d4]"
          />
        </div>

        {canRemove && (
          <button
            type="button"
            onClick={onRemove}
            className="mt-6 pixel-btn pixel-btn-slate p-3 text-[#ff6b4a]"
            title={t('delete')}
          >
            <Trash2 className="w-5 h-5" />
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#020813] border-2 border-[#00f5d4] p-3.5">
        <button
          type="button"
          disabled={generating || !question.prompt.trim()}
          onClick={handleGenerateAI}
          className="pixel-btn pixel-btn-cyan inline-flex items-center gap-2 px-4 py-2.5 font-pixel text-[11px]"
        >
          {generating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {generating ? t('generating_ai') : t('generate_ai_bank_btn')}
        </button>

        {aiError && <span className="text-xs font-bold text-[#ff6b4a]">{aiError}</span>}
      </div>

      <form onSubmit={handleAddManual} className="grid gap-2.5 sm:grid-cols-[1.2fr_1.2fr_1fr_auto]">
        <input
          type="text"
          value={manualText}
          onChange={(e) => setManualText(e.target.value)}
          placeholder={t('answer_text_placeholder')}
          className="pixel-input px-3 py-2 text-sm"
        />
        <input
          type="text"
          value={manualAliases}
          onChange={(e) => setManualAliases(e.target.value)}
          placeholder={t('aliases_placeholder')}
          className="pixel-input px-3 py-2 text-sm"
        />
        <select
          value={manualTier}
          onChange={(e) => setManualTier(e.target.value)}
          className="pixel-input px-3 py-2 text-xs font-bold text-sky-100"
        >
          {RARITY_TIERS.map((tier) => (
            <option key={tier.id} value={tier.id}>
              {t(tier.labelKey)} ({tier.depthMeters}
              {t('meters_unit')})
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="pixel-btn pixel-btn-coral inline-flex items-center justify-center gap-1 px-4 py-2 text-xs font-bold"
        >
          <Plus className="w-4 h-4" />
          {t('add_manual_answer')}
        </button>
      </form>

      <div className="grid gap-3 md:grid-cols-5">
        {RARITY_TIERS.map((tier) => (
          <TierAnswerColumn
            key={tier.id}
            tier={tier}
            answers={question.answers}
            onUpdateAnswer={(idx, patch) =>
              onChange({
                ...question,
                answers: question.answers.map((a, i) => (i === idx ? { ...a, ...patch } : a)),
              })
            }
            onRemoveAnswer={(idx) =>
              onChange({
                ...question,
                answers: question.answers.filter((_, i) => i !== idx),
              })
            }
          />
        ))}
      </div>
    </div>
  );
}
