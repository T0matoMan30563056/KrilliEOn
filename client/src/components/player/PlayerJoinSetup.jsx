import { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { KRILL_ACCESSORIES, KRILL_COLORS, MAX_NICKNAME_LENGTH } from '../../../../shared/gameConfig.js';
import { useLanguage } from '../../i18n/LanguageContext';
import PixelKrill from '../PixelKrill';

export default function PlayerJoinSetup({ pin, quizTitle, onJoin, onBack }) {
  const { t } = useLanguage();
  const [nickname, setNickname] = useState('');
  const [colorId, setColorId] = useState(KRILL_COLORS[0].id);
  const [accessoryId, setAccessoryId] = useState('none');
  const [error, setError] = useState('');
  const [joining, setJoining] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = nickname.trim();
    if (!trimmed) {
      setError(t('error_nickname_required'));
      return;
    }
    setError('');
    setJoining(true);
    const res = await onJoin({ pin, nickname: trimmed, colorId, accessoryId });
    setJoining(false);
    if (!res.ok) setError(t(`error_${res.error}`) || res.error);
  };

  return (
    <div className="relative z-10 flex min-h-[100dvh] flex-col px-4 py-5">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={onBack}
          className="pixel-btn pixel-btn-slate inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('back')}
        </button>
        <span className="font-pixel text-[11px] text-[#00f5d4] bg-[#020813] px-3 py-1.5 border-2 border-[#00f5d4]">
          PIN {pin}
        </span>
      </div>

      <div className="mx-auto my-auto w-full max-w-sm pixel-panel p-5 space-y-5">
        <div className="flex flex-col items-center text-center bg-[#020813] border-2 border-[#38bdf8] p-4">
          <PixelKrill colorId={colorId} accessoryId={accessoryId} size={108} />
          <p className="mt-2 text-xs font-bold text-[#7dd3fc] line-clamp-1">{quizTitle}</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-[#7dd3fc] mb-1.5">
              {t('choose_nickname')}
            </label>
            <input
              type="text"
              maxLength={MAX_NICKNAME_LENGTH}
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              placeholder={t('nickname_placeholder')}
              autoFocus
              className="pixel-input w-full px-4 py-3 text-base font-bold placeholder:text-slate-500"
            />
          </div>

          <div>
            <span className="block text-xs font-bold text-[#7dd3fc] mb-2">{t('pick_color')}</span>
            <div className="grid grid-cols-6 gap-2">
              {KRILL_COLORS.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setColorId(c.id)}
                  title={t(c.labelKey)}
                  className={`h-9 border-2 ${
                    colorId === c.id ? 'border-white scale-105' : 'border-[#020813] opacity-75'
                  }`}
                  style={{
                    backgroundColor: c.hex,
                    boxShadow: colorId === c.id ? '3px 3px 0px #020813' : 'none',
                  }}
                />
              ))}
            </div>
          </div>

          <div>
            <span className="block text-xs font-bold text-[#7dd3fc] mb-2">
              {t('pick_accessory')}
            </span>
            <div className="grid grid-cols-3 gap-2">
              {KRILL_ACCESSORIES.map((acc) => (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => setAccessoryId(acc.id)}
                  className={`pixel-btn px-2 py-2 text-[11px] font-bold ${
                    accessoryId === acc.id ? 'pixel-btn-cyan' : 'pixel-btn-slate'
                  }`}
                >
                  {t(acc.labelKey)}
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-center text-xs font-bold text-[#ff6b4a]">{error}</p>}

          <button
            type="submit"
            disabled={joining || !nickname.trim()}
            className="pixel-btn pixel-btn-cyan w-full py-3.5 font-pixel text-sm"
          >
            {joining ? t('loading') : t('dive_in_btn')}
          </button>
        </form>
      </div>
    </div>
  );
}
