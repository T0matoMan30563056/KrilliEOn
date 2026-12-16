import { useState } from 'react';
import { PIN_LENGTH } from '../../../../shared/gameConfig.js';
import BrandLogo from '../common/BrandLogo';
import LanguageToggle from '../common/LanguageToggle';
import { useLanguage } from '../../i18n/LanguageContext';

export default function PlayerLanding({ initialPin = '', onValidatePin, onGoHost, externalError }) {
  const { t } = useLanguage();
  const [pin, setPin] = useState(initialPin);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned) return;
    setError('');
    setLoading(true);
    const res = await onValidatePin(cleaned);
    setLoading(false);
    if (!res.ok) {
      setError(t(`error_${res.error}`) || t('error_room_not_found'));
    }
  };

  const displayError = error || (externalError ? t(`error_${externalError}`) : '');

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col justify-between px-5 py-6">
      <div className="flex justify-end">
        <LanguageToggle />
      </div>

      <main className="mx-auto w-full max-w-sm flex flex-col items-center">
        <div className="mb-8">
          <BrandLogo size="lg" />
        </div>

        <form onSubmit={handleSubmit} className="w-full pixel-panel p-5 space-y-4">
          <input
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
            placeholder={t('enter_pin_placeholder')}
            className="pixel-input w-full px-4 py-4 text-center font-pixel text-xl tracking-[0.18em] placeholder:font-sans placeholder:text-sm placeholder:tracking-normal placeholder:text-slate-400"
          />

          {displayError && (
            <p className="text-center text-xs font-bold text-[#ff6b4a] bg-[#020813] border-2 border-[#ff6b4a] py-2 px-3">
              {displayError}
            </p>
          )}

          <button
            type="submit"
            disabled={loading || pin.trim().length === 0}
            className="pixel-btn pixel-btn-coral w-full py-4 font-pixel text-sm"
          >
            {loading ? t('loading') : t('join_button')}
          </button>
        </form>
      </main>

      <footer className="flex justify-center pb-2">
        <button
          type="button"
          onClick={onGoHost}
          className="text-xs font-bold text-slate-300 hover:text-[#00f5d4] underline underline-offset-4"
        >
          {t('host_a_game_link')}
        </button>
      </footer>
    </div>
  );
}
