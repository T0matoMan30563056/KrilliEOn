import { useEffect, useState } from 'react';
import { CheckCircle2, KeyRound, Wifi, X } from 'lucide-react';
import { useLanguage } from '../../i18n/LanguageContext';

export default function SettingsModal({ isOpen, onClose }) {
  const { t } = useLanguage();
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [status, setStatus] = useState({ hasGeminiKey: false, keySource: 'none' });
  const [lanInfo, setLanInfo] = useState({ url: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    fetch('/api/settings').then((r) => r.json()).then(setStatus).catch(() => {});
    fetch('/api/network-info')
      .then((r) => r.json())
      .then((d) => {
        if (d?.url && d?.ip && d.ip !== 'localhost') {
          setLanInfo(d);
        } else {
          setLanInfo({ url: window.location.origin });
        }
      })
      .catch(() => {});
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ geminiApiKey: apiKeyInput }),
      });
      setStatus(await res.json());
      setApiKeyInput('');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#020813]/85 p-4">
      <div className="pixel-panel-bright w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-pixel text-sm text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#ff6b4a]" />
            {t('settings_title')}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="pixel-btn pixel-btn-slate p-1.5 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {lanInfo.url && (
          <div className="mb-5 bg-[#020813] border-2 border-[#38bdf8] p-3.5">
            <div className="text-xs font-bold text-[#7dd3fc] flex items-center gap-1.5 mb-1">
              <Wifi className="w-4 h-4 text-[#00f5d4]" />
              {t('lan_url_label')}
            </div>
            <div className="font-pixel text-xs text-[#00f5d4] break-all">{lanInfo.url}</div>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-sky-100 mb-1.5">
              {t('gemini_key_label')}
            </label>
            <input
              type="password"
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder={t('gemini_key_placeholder')}
              className="pixel-input w-full px-3.5 py-2.5 text-sm placeholder-slate-500"
            />
          </div>

          <div className="bg-[#020813] border-2 border-slate-700 px-3.5 py-2.5 text-xs flex items-start gap-2">
            <CheckCircle2
              className={`w-4 h-4 mt-0.5 shrink-0 ${
                status.hasGeminiKey ? 'text-emerald-400' : 'text-amber-400'
              }`}
            />
            <span className="text-slate-300">
              {status.keySource === 'env'
                ? t('gemini_key_configured_env')
                : status.keySource === 'settings'
                ? t('gemini_key_configured_local')
                : t('gemini_key_missing')}
            </span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="pixel-btn pixel-btn-slate px-4 py-2 text-xs font-bold"
            >
              {t('close')}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="pixel-btn pixel-btn-coral px-5 py-2 text-xs font-bold"
            >
              {saving ? t('loading') : t('save')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
