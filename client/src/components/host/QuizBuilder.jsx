import { useState } from 'react';
import { ArrowLeft, Plus, Save } from 'lucide-react';
import { DEFAULT_ROUND_SECONDS } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import QuizQuestionEditor from './QuizQuestionEditor';

function emptyQuestion(idx) {
  return {
    id: `q${idx}-${Date.now()}`,
    prompt: '',
    timeLimit: DEFAULT_ROUND_SECONDS,
    answers: [],
  };
}

export default function QuizBuilder({ initialQuiz, onSaved, onCancel }) {
  const { t, lang } = useLanguage();
  const [title, setTitle] = useState(initialQuiz?.title || '');
  const [description, setDescription] = useState(initialQuiz?.description || '');
  const [quizLang, setQuizLang] = useState(initialQuiz?.language || lang || 'no');
  const [questions, setQuestions] = useState(
    initialQuiz?.questions?.length ? initialQuiz.questions : [emptyQuestion(1)]
  );
  const [activeIdx, setActiveIdx] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setError('');
    setSaving(true);
    try {
      const payload = {
        id: initialQuiz?.id,
        createdAt: initialQuiz?.createdAt,
        title,
        description,
        language: quizLang,
        questions,
      };
      const res = await fetch('/api/quizzes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || t('save_quiz_failed'));
        return;
      }
      onSaved(data.quiz);
    } finally {
      setSaving(false);
    }
  };

  const currentQuestion = questions[activeIdx] || questions[0];

  return (
    <div className="relative z-10 host-viewport-lock flex flex-col px-[clamp(1rem,2vw,2rem)] py-[clamp(0.6rem,1.8vh,1.25rem)] max-w-7xl mx-auto gap-4">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-4 pb-3 border-b-4 border-[#0b3556]">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="pixel-btn pixel-btn-slate inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('back')}
          </button>
          <h1 className="font-pixel text-base sm:text-lg text-white">{t('builder_title')}</h1>
        </div>

        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="pixel-btn pixel-btn-coral inline-flex items-center gap-2 px-6 py-2.5 font-pixel text-xs"
        >
          <Save className="w-4 h-4" />
          {saving ? t('loading') : t('save_quiz_btn')}
        </button>
      </header>

      <div className="flex-1 min-h-0 overflow-y-auto pr-1 space-y-4">
      {error && (
        <div className="bg-[#45102b] border-3 border-[#ff6b4a] px-4 py-3 text-xs font-bold text-[#ff6b4a]">
          {error}
        </div>
      )}

      <div className="pixel-panel p-5 grid gap-4 md:grid-cols-[1.5fr_1.5fr_0.8fr]">
        <div>
          <label className="block text-xs font-bold text-[#7dd3fc] mb-1.5">
            {t('quiz_title_label')}
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={t('quiz_title_placeholder')}
            className="pixel-input w-full px-4 py-2.5 text-base font-bold"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#7dd3fc] mb-1.5">
            {t('quiz_desc_label')}
          </label>
          <input
            type="text"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={t('quiz_desc_placeholder')}
            className="pixel-input w-full px-4 py-2.5 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#7dd3fc] mb-1.5">
            {t('quiz_lang_label')}
          </label>
          <select
            value={quizLang}
            onChange={(e) => setQuizLang(e.target.value)}
            className="pixel-input w-full px-4 py-2.5 text-sm font-bold"
          >
            <option value="no">{t('lang_option_no')}</option>
            <option value="en">{t('lang_option_en')}</option>
          </select>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        {questions.map((q, idx) => (
          <button
            key={q.id || idx}
            type="button"
            onClick={() => setActiveIdx(idx)}
            className={`pixel-btn px-4 py-2 text-xs font-bold ${
              idx === activeIdx ? 'pixel-btn-cyan' : 'pixel-btn-slate'
            }`}
          >
            #{idx + 1} {q.prompt ? `· ${q.prompt.slice(0, 20)}` : ''}
          </button>
        ))}

        <button
          type="button"
          onClick={() => {
            const next = [...questions, emptyQuestion(questions.length + 1)];
            setQuestions(next);
            setActiveIdx(next.length - 1);
          }}
          className="pixel-btn pixel-btn-slate inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#00f5d4]"
        >
          <Plus className="w-4 h-4" />
          {t('add_question_btn')}
        </button>
      </div>

      {currentQuestion && (
        <QuizQuestionEditor
          question={currentQuestion}
          quizLanguage={quizLang}
          canRemove={questions.length > 1}
          onChange={(updated) =>
            setQuestions((prev) => prev.map((q, i) => (i === activeIdx ? updated : q)))
          }
          onRemove={() => {
            const next = questions.filter((_, i) => i !== activeIdx);
            setQuestions(next);
            setActiveIdx(Math.max(0, activeIdx - 1));
          }}
        />
      )}
      </div>
    </div>
  );
}
