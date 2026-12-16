import { createContext, useContext, useState } from 'react';
import { TRANSLATIONS } from './translations';

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(() => localStorage.getItem('krillieon_lang') || 'no');

  const toggleLang = () => {
    setLang((prev) => {
      const next = prev === 'no' ? 'en' : 'no';
      localStorage.setItem('krillieon_lang', next);
      return next;
    });
  };

  const t = (key) => TRANSLATIONS[lang]?.[key] ?? TRANSLATIONS.no[key] ?? key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
