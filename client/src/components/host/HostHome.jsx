import { useEffect, useState } from 'react';
import { ArrowLeft, Edit3, Play, Plus, Settings, Trash2 } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';
import BrandLogo from '../common/BrandLogo';
import LanguageToggle from '../common/LanguageToggle';
import SettingsModal from '../common/SettingsModal';

export default function HostHome({ onStartRoom, onCreateQuiz, onEditQuiz, onBackPlayer }) {
  const { t } = useLanguage();
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const loadQuizzes = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/quizzes');
      const data = await res.json();
      setQuizzes(data.quizzes || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadQuizzes();
  }, []);

  const handleDelete = async (id) => {
    if (!window.confirm(t('confirm_delete_quiz'))) return;
    await fetch(`/api/quizzes/${encodeURIComponent(id)}`, { method: 'DELETE' });
    loadQuizzes();
  };

  return (
    <div className="relative z-10 host-viewport-lock flex flex-col px-[clamp(1rem,2vw,2rem)] py-[clamp(0.75rem,2vh,1.5rem)] max-w-6xl mx-auto">
      <header className="shrink-0 flex flex-wrap items-center justify-between gap-3 pb-[clamp(0.75rem,1.8vh,1.25rem)] border-b-4 border-[#0b3556]">
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={onBackPlayer}
            className="pixel-btn pixel-btn-slate inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold"
          >
            <ArrowLeft className="w-4 h-4" />
            {t('back_to_player_entry')}
          </button>
          <BrandLogo size="sm" />
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <LanguageToggle />
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="pixel-btn pixel-btn-slate inline-flex items-center gap-2 px-4 py-2 text-xs font-bold"
          >
            <Settings className="w-4 h-4 text-[#00f5d4]" />
            {t('ai_settings_btn')}
          </button>
          <button
            type="button"
            onClick={onCreateQuiz}
            className="pixel-btn pixel-btn-coral inline-flex items-center gap-2 px-5 py-2.5 font-pixel text-[11px]"
          >
            <Plus className="w-4 h-4" />
            {t('create_new_quiz')}
          </button>
        </div>
      </header>

      <section className="flex-1 min-h-0 flex flex-col mt-[clamp(0.75rem,2vh,1.5rem)]">
        <div className="shrink-0 mb-[clamp(0.75rem,1.8vh,1.25rem)]">
          <h1 className="font-pixel text-[clamp(1.1rem,2.4vh,1.5rem)] text-white" style={{ textShadow: '3px 3px 0px #020813' }}>
            {t('host_library_title')}
          </h1>
          <p className="mt-1.5 text-xs sm:text-sm text-slate-300">{t('host_library_subtitle')}</p>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center text-slate-400 font-pixel text-xs">{t('loading')}</div>
        ) : (
          <div className="flex-1 min-h-0 overflow-y-auto pr-1 grid gap-4 md:grid-cols-2 lg:grid-cols-3 auto-rows-max content-start">
            {quizzes.map((quiz) => (
              <div key={quiz.id} className="pixel-panel p-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2.5">
                    <span className="bg-[#020813] border-2 border-[#00f5d4] px-2.5 py-0.5 font-pixel text-[10px] text-[#00f5d4] uppercase">
                      {quiz.language || 'no'}
                    </span>
                    <span className="font-pixel text-[10px] text-slate-400">
                      {quiz.questions?.length || 0} {t('questions_count')}
                    </span>
                  </div>

                  <h2 className="text-base sm:text-lg font-bold text-white leading-snug">{quiz.title}</h2>
                  {quiz.description && (
                    <p className="mt-1.5 text-xs text-slate-300 line-clamp-2">{quiz.description}</p>
                  )}
                </div>

                <div className="mt-4 flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => onStartRoom(quiz.id)}
                    className="pixel-btn pixel-btn-cyan flex-1 inline-flex items-center justify-center gap-2 py-2.5 font-pixel text-[11px]"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {t('start_live_game')}
                  </button>
                  <button
                    type="button"
                    onClick={() => onEditQuiz(quiz)}
                    title={t('edit')}
                    className="pixel-btn pixel-btn-slate p-2.5"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(quiz.id)}
                    title={t('delete')}
                    className="pixel-btn pixel-btn-slate p-2.5 text-[#ff6b4a]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <SettingsModal isOpen={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
