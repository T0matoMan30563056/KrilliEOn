import { Globe } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export default function LanguageToggle({ className = '' }) {
  const { lang, toggleLang, t } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLang}
      aria-label="Toggle language"
      className={`pixel-btn pixel-btn-slate inline-flex items-center gap-1.5 px-3 py-1.5 font-pixel text-[10px] ${className}`}
    >
      <Globe className="w-3.5 h-3.5 text-[#00f5d4]" />
      <span className={lang === 'no' ? 'text-[#ff6b4a]' : 'text-slate-400'}>{t('lang_no')}</span>
      <span className="text-slate-500">/</span>
      <span className={lang === 'en' ? 'text-[#00f5d4]' : 'text-slate-400'}>{t('lang_en')}</span>
    </button>
  );
}
