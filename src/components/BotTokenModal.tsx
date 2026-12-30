import React, { useEffect, useState } from 'react';
import {
  Key,
  ShieldCheck,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Server,
  Play,
  Square,
  RotateCcw,
  Globe
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface BotTokenModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const BotTokenModal: React.FC<BotTokenModalProps> = ({ isOpen, onClose }) => {
  const {
    settings,
    botStatus,
    testBotToken,
    saveBotToken,
    startBot,
    stopBot,
    restartBot,
    switchBotMode
  } = useStore();

  const currentToken = settings.botToken || '';
  const [newTokenInput, setNewTokenInput] = useState('');
  const [showFullToken, setShowFullToken] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [actionFeedback, setActionFeedback] = useState<string>('');
  const [webhookUrlInput, setWebhookUrlInput] = useState('');
  const [modeError, setModeError] = useState('');
  const [testResult, setTestResult] = useState<{
    status: 'IDLE' | 'SUCCESS' | 'ERROR';
    message: string;
    details?: {
      botId?: string;
      botName?: string;
      username?: string;
    };
  }>({ status: 'IDLE', message: '' });

  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    if (isOpen) {
      const initial =
        botStatus.webhookBaseUrl ||
        botStatus.suggestedPublicUrl ||
        (typeof window !== 'undefined' && window.location.origin.startsWith('https://')
          ? window.location.origin
          : '');
      setWebhookUrlInput(initial);
      setModeError('');
    }
  }, [isOpen, botStatus.webhookBaseUrl, botStatus.suggestedPublicUrl]);

  if (!isOpen) return null;

  const currentMode = botStatus.botMode || 'polling';

  const getMaskedToken = (token: string) => {
    if (!token) return 'تنظیم نشده است';
    const parts = token.split(':');
    if (parts.length === 2) {
      const id = parts[0];
      const hash = parts[1];
      const maskedHash = hash.substring(0, 4) + '•'.repeat(20) + hash.substring(hash.length - 4);
      return `${id}:${maskedHash}`;
    }
    return token.substring(0, 4) + '•'.repeat(16) + token.substring(token.length - 4);
  };

  const handleTestToken = async (tokenToTest: string) => {
    const cleanToken = tokenToTest.trim();
    if (!cleanToken) {
      setTestResult({
        status: 'ERROR',
        message: 'لطفاً ابتدا توکن ربات را وارد نمایید.'
      });
      return;
    }

    setIsTesting(true);
    setTestResult({ status: 'IDLE', message: '' });

    const res = await testBotToken(cleanToken);
    setIsTesting(false);

    if (res.ok && res.bot) {
      setTestResult({
        status: 'SUCCESS',
        message: 'توکن توسط سرورهای تلگرام تأیید شد و اطلاعات ربات دریافت گردید.',
        details: {
          botId: String(res.bot.id),
          botName: res.bot.first_name,
          username: res.bot.username ? `@${res.bot.username}` : undefined
        }
      });
    } else {
      setTestResult({
        status: 'ERROR',
        message: res.error || 'خطا در ارتباط با سرورهای تلگرام یا نامعتبر بودن توکن.'
      });
    }
  };

  const handleSaveToken = async (e: React.FormEvent) => {
    e.preventDefault();
    const tokenToSave = newTokenInput.trim();

    if (!tokenToSave) {
      setTestResult({
        status: 'ERROR',
        message: 'توکن نمی‌تواند خالی باشد.'
      });
      return;
    }

    setIsTesting(true);
    const saveRes = await saveBotToken(tokenToSave);
    setIsTesting(false);

    if (saveRes.ok) {
      setSaveSuccess(true);
      setNewTokenInput('');
      setTestResult({
        status: 'SUCCESS',
        message: saveRes.message || 'توکن ذخیره و ربات متصل شد.',
        details: {
          botId: String(saveRes.bot?.id),
          botName: saveRes.bot?.first_name,
          username: saveRes.bot?.username ? `@${saveRes.bot.username}` : undefined
        }
      });
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3000);
    } else {
      setTestResult({
        status: 'ERROR',
        message: saveRes.error || 'خطا در ذخیره توکن.'
      });
    }
  };

  const handleStartBot = async () => {
    setIsActionLoading(true);
    setActionFeedback('در حال راه‌اندازی ربات...');
    await startBot();
    setIsActionLoading(false);
    setActionFeedback('ربات با موفقیت فعال شد.');
    setTimeout(() => setActionFeedback(''), 3000);
  };

  const handleStopBot = async () => {
    setIsActionLoading(true);
    setActionFeedback('در حال متوقف کردن ربات...');
    await stopBot();
    setIsActionLoading(false);
    setActionFeedback('ربات متوقف شد.');
    setTimeout(() => setActionFeedback(''), 3000);
  };

  const handleRestartBot = async () => {
    setIsActionLoading(true);
    setActionFeedback('در حال همگام‌سازی و راه‌اندازی مجدد...');
    await restartBot();
    setIsActionLoading(false);
    setActionFeedback('ربات با موفقیت ریستارت شد.');
    setTimeout(() => setActionFeedback(''), 3000);
  };

  const handleSwitchMode = async (targetMode: 'polling' | 'webhook') => {
    setIsActionLoading(true);
    setModeError('');
    setActionFeedback(
      targetMode === 'webhook'
        ? 'در حال ثبت Webhook روی سرویس Cloud Run...'
        : 'در حال بازگشت به حالت Polling...'
    );
    const res = await switchBotMode(
      targetMode,
      targetMode === 'webhook' ? webhookUrlInput.trim() : undefined
    );
    setIsActionLoading(false);
    if (res.ok) {
      setActionFeedback(res.message || 'حالت ربات با موفقیت تغییر کرد.');
      setTimeout(() => setActionFeedback(''), 3500);
    } else {
      setActionFeedback('');
      setModeError(res.error || 'خطا در تغییر حالت اجرای ربات');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="max-w-lg w-full max-h-[92vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl p-6 space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <Key className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                مدیریت ربات تلگرام و اجرای ۲۴ ساعته
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono">
                  {currentMode === 'webhook' ? 'Webhook 24/7' : 'Polling'}
                </span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                تنظیم توکن، حالت Polling / Cloud Run Webhook و اتصال زنده
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white text-lg p-1 rounded-lg cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Status Card */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white">وضعیت فعلی ربات در سیستم:</span>
            {botStatus.status === 'ACTIVE' && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                فعال (Active)
              </span>
            )}
            {botStatus.status === 'STOPPED' && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 text-rose-400 border border-rose-500/40 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-rose-400"></span>
                متوقف (Stopped)
              </span>
            )}
            {botStatus.status === 'ERROR' && (
              <span className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/40 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                نیاز به بررسی / خطا
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-300 pt-1">
            <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">نام کاربری ربات:</span>
              <span className="font-mono text-emerald-300 font-bold dir-ltr block truncate">
                {botStatus.username || settings.botUsername || '@تنظیم_نشده'}
              </span>
            </div>
            <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
              <span className="text-slate-500 block">شناسه عددی ربات:</span>
              <span className="font-mono text-blue-300 font-bold block truncate">
                {botStatus.botId || 'استعلام نشده'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-2">
            {botStatus.status === 'ACTIVE' ? (
              <button
                type="button"
                disabled={isActionLoading}
                onClick={handleStopBot}
                className="flex-1 py-2 px-3 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                <span>متوقف کردن ربات</span>
              </button>
            ) : (
              <button
                type="button"
                disabled={isActionLoading}
                onClick={handleStartBot}
                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>شروع کار ربات</span>
              </button>
            )}

            <button
              type="button"
              disabled={isActionLoading}
              onClick={handleRestartBot}
              className="py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-300 border border-slate-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className={`w-3.5 h-3.5 ${isActionLoading ? 'animate-spin' : ''}`} />
              <span>راه‌اندازی مجدد</span>
            </button>
          </div>

          {actionFeedback && (
            <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-300 text-[11px] text-center">
              {actionFeedback}
            </div>
          )}
        </div>

        {/* Cloud Run Permanent Execution Mode (Polling vs Webhook) */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-white flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-cyan-400" />
              حالت دریافت پیام تلگرام (Cloud Run)
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              {currentMode === 'webhook' ? 'Webhook Active' : 'Long Polling'}
            </span>
          </div>

          <div className="space-y-2 text-xs">
            <label className="block text-[11px] text-slate-400">
              آدرس عمومی سرویس Cloud Run (HTTPS):
            </label>
            <input
              type="url"
              dir="ltr"
              placeholder="https://your-service-name.run.app"
              value={webhookUrlInput}
              onChange={(e) => setWebhookUrlInput(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-500"
            />
          </div>

          {botStatus.webhookUrl && (
            <div className="text-[11px] text-emerald-300/90 bg-emerald-500/10 border border-emerald-500/20 rounded-xl p-2 font-mono dir-ltr break-all">
              Active Webhook: {botStatus.webhookUrl}
            </div>
          )}

          {modeError && (
            <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/20 rounded-xl p-2">
              {modeError}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={isActionLoading}
              onClick={() => handleSwitchMode('webhook')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                currentMode === 'webhook'
                  ? 'bg-cyan-600/25 text-cyan-300 border-cyan-500/50'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
            >
              فعال‌سازی Webhook (۲۴ ساعته)
            </button>
            <button
              type="button"
              disabled={isActionLoading}
              onClick={() => handleSwitchMode('polling')}
              className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all cursor-pointer disabled:opacity-50 ${
                currentMode === 'polling'
                  ? 'bg-blue-600/25 text-blue-300 border-blue-500/50'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border-slate-700'
              }`}
            >
              حالت Polling (توسعه)
            </button>
          </div>
        </div>

        {/* Current Active Token Box */}
        <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-400 flex items-center gap-1.5 font-semibold">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
              توکن فعال سیستم (محرمانه):
            </span>
            <button
              type="button"
              onClick={() => setShowFullToken(!showFullToken)}
              className="text-slate-400 hover:text-white flex items-center gap-1 text-[11px] cursor-pointer"
            >
              {showFullToken ? (
                <>
                  <EyeOff className="w-3.5 h-3.5" /> مخفی‌سازی
                </>
              ) : (
                <>
                  <Eye className="w-3.5 h-3.5" /> نمایش کامل
                </>
              )}
            </button>
          </div>

          <div className="font-mono text-xs bg-slate-900 p-2.5 rounded-xl border border-slate-800/80 text-emerald-300 break-all select-all flex items-center justify-between">
            <span>{showFullToken ? currentToken : getMaskedToken(currentToken)}</span>
          </div>

          <div className="flex items-center justify-end text-[11px] text-slate-400 pt-1">
            <button
              type="button"
              disabled={isTesting}
              onClick={() => handleTestToken(currentToken)}
              className="text-blue-400 hover:underline flex items-center gap-1 font-semibold cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3 h-3 ${isTesting ? 'animate-spin' : ''}`} />
              تست اتصال توکن فعلی
            </button>
          </div>
        </div>

        {/* Change Token Form */}
        <form onSubmit={handleSaveToken} className="space-y-4 text-xs">
          <div>
            <label className="block text-slate-300 font-semibold mb-1">
              توکن جدید ربات تلگرام (از @BotFather):
            </label>
            <input
              type="text"
              dir="ltr"
              placeholder="1234567890:ABCdefGHIjklMNOpqrSTUvwxYZ"
              value={newTokenInput}
              onChange={(e) => setNewTokenInput(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-blue-500 placeholder:text-slate-600"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={isTesting || !newTokenInput.trim()}
              onClick={() => handleTestToken(newTokenInput)}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-500/30 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isTesting ? 'animate-spin' : ''}`} />
              <span>{isTesting ? 'در حال استعلام از تلگرام...' : 'استعلام آنلاین توکن جدید'}</span>
            </button>
          </div>

          {testResult.status === 'SUCCESS' && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 space-y-1.5 animate-fadeIn">
              <div className="flex items-center gap-2 font-bold text-xs">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>{testResult.message}</span>
              </div>
              {testResult.details && (
                <div className="text-[11px] text-emerald-400/90 font-mono space-y-0.5 pt-1 border-t border-emerald-500/20">
                  <div>شناسه عددی ربات: {testResult.details.botId}</div>
                  <div>نام ربات: {testResult.details.botName}</div>
                  <div>نام کاربری: {testResult.details.username}</div>
                </div>
              )}
            </div>
          )}

          {testResult.status === 'ERROR' && (
            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-300 flex items-start gap-2 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span className="text-xs">{testResult.message}</span>
            </div>
          )}

          {saveSuccess && (
            <div className="p-3.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 flex items-center gap-2 animate-fadeIn">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="text-xs font-bold">
                توکن جدید با موفقیت در دیتابیس ثبت و ربات راه‌اندازی شد.
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
            >
              بستن
            </button>
            <button
              type="submit"
              disabled={!newTokenInput.trim() || isTesting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer disabled:opacity-50"
            >
              ذخیره و فعال‌سازی توکن
            </button>
          </div>
        </form>

        <div className="text-[11px] text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800 flex items-center justify-between">
          <span className="flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5 text-blue-400" />
            در Cloud Run از Webhook برای بیداری خودکار و اجرای ۲۴ ساعته بدون افت مصرف استفاده می‌شود.
          </span>
        </div>
      </div>
    </div>
  );
};
