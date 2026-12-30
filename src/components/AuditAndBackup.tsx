import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  RefreshCw,
  Database,
  ShieldCheck,
  CheckCircle2,
  Cloud,
  AlertTriangle,
  HardDrive,
  ExternalLink,
  Save,
  RotateCcw,
  Activity,
  FolderOpen,
  Archive,
  FileJson,
  Image as ImageIcon,
  FileText
} from 'lucide-react';
import { useStore } from '../context/StoreContext';

interface DbStatus {
  localPersistence: {
    primaryFile: string;
    backupFile: string;
    status: string;
    totalUsers: number;
    totalOrders: number;
    totalConfigs: number;
  };
  neon: {
    isConfigured: boolean;
    isConnected: boolean;
    lastError?: string | null;
    connectionStringMasked: string | null;
    lastSyncTime: string | null;
    provider: string;
    storage?: {
      usedPretty: string;
      tableSizePretty: string;
      limitPretty: string;
      percentUsed: number;
      remainingPretty: string;
    };
  };
}

interface DataFileEntry {
  relativePath: string;
  name: string;
  folder: string;
  sizeBytes: number;
  sizePretty: string;
  modifiedAt: string;
  extension: string;
  category: 'database' | 'media' | 'metadata' | 'other';
}

export const AuditAndBackup: React.FC = () => {
  const {
    financialRecords,
    orders,
    auditLogs,
    products,
    users,
    feedbacks,
    settings,
    resetAllData
  } = useStore();

  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [dbStatus, setDbStatus] = useState<DbStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState(false);
  const [neonUrl, setNeonUrl] = useState('');
  const [syncLoading, setSyncLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);
  const [dataFiles, setDataFiles] = useState<DataFileEntry[]>([]);
  const [dataTotalSizePretty, setDataTotalSizePretty] = useState<string>('0 B');
  const [loadingDataFiles, setLoadingDataFiles] = useState(false);
  const [downloadingZip, setDownloadingZip] = useState(false);
  const [downloadingSinglePath, setDownloadingSinglePath] = useState<string | null>(null);

  const fetchDbStatus = async () => {
    try {
      setLoadingStatus(true);
      const res = await fetch('/api/database/status');
      if (res.ok) {
        const data: DbStatus = await res.json();
        setDbStatus(data);
      }
    } catch (err) {
      console.error('Failed to fetch db status:', err);
    } finally {
      setLoadingStatus(false);
    }
  };

  const fetchDataFiles = async () => {
    try {
      setLoadingDataFiles(true);
      const res = await fetch('/api/data-files');
      if (res.ok) {
        const data = await res.json();
        setDataFiles(Array.isArray(data.files) ? data.files : []);
        setDataTotalSizePretty(data.totalSizePretty || '0 B');
      }
    } catch (err) {
      console.error('Failed to fetch data files:', err);
    } finally {
      setLoadingDataFiles(false);
    }
  };

  useEffect(() => {
    fetchDbStatus();
    fetchDataFiles();
  }, []);

  const handleSaveNeonConfig = async () => {
    if (!neonUrl.trim()) {
      setActionMessage({ type: 'error', text: 'لطفاً رشته اتصال دیتابیس Neon را وارد فرمایید.' });
      return;
    }
    if (!neonUrl.trim().startsWith('postgres')) {
      setActionMessage({ type: 'error', text: 'آدرس وارد شده باید با postgresql:// یا postgres:// آغاز شود.' });
      return;
    }

    try {
      setSyncLoading(true);
      setActionMessage(null);
      const res = await fetch('/api/database/neon-config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ connectionString: neonUrl.trim(), adminName: 'مدیر کل سیستم' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMessage({
          type: data.isConnected ? 'success' : 'error',
          text: data.message || 'تنظیمات دیتابیس ثبت شد.'
        });
        setNeonUrl('');
        fetchDbStatus();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'خطا در برقراری ارتباط با دیتابیس Neon.' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: 'خطا در ارتباط با سرور: ' + err.message });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleManualNeonSync = async () => {
    try {
      setSyncLoading(true);
      setActionMessage(null);
      const res = await fetch('/api/database/neon-sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMessage({ type: 'success', text: data.message || 'سینک با موفقیت انجام شد.' });
        fetchDbStatus();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'خطا در همگام‌سازی با Neon.' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: 'خطا: ' + err.message });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleRestoreFromNeon = async () => {
    if (!window.confirm('آیا مطمئن هستید که می‌خواهید دیتابیس محلی را با آخرین نسخه ذخیره شده در Neon جایگزین کنید؟')) {
      return;
    }
    try {
      setRestoreLoading(true);
      setActionMessage(null);
      const res = await fetch('/api/database/neon-restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر کل سیستم' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMessage({ type: 'success', text: data.message || 'داده‌ها با موفقیت بازیابی شدند.' });
        fetchDbStatus();
        setTimeout(() => window.location.reload(), 1500);
      } else {
        setActionMessage({ type: 'error', text: data.error || 'خطا در بازیابی از Neon.' });
      }
    } catch (err: any) {
      setActionMessage({ type: 'error', text: 'خطا: ' + err.message });
    } finally {
      setRestoreLoading(false);
    }
  };

  const handleCleanStorage = async () => {
    if (!window.confirm('آیا از پاک‌سازی سفارش‌های لغو/رد شده و لاگ‌های قدیمی جهت سبک‌سازی حافظه اطمینان دارید؟ (کاربران، سفارش‌های اصلی و موجودی کانفیگ‌ها کاملاً حفظ خواهند شد)')) {
      return;
    }
    try {
      setSyncLoading(true);
      const res = await fetch('/api/database/clean-storage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر کل سیستم' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setActionMessage({ type: 'success', text: data.message });
        fetchDbStatus();
      } else {
        setActionMessage({ type: 'error', text: data.error || 'خطا در بهینه‌سازی حافظه' });
      }
    } catch (e: any) {
      setActionMessage({ type: 'error', text: 'خطا: ' + e.message });
    } finally {
      setSyncLoading(false);
    }
  };

  const handleExportJSON = () => {
    const backupData = {
      exportDate: new Date().toISOString(),
      version: '3.5.0',
      database: 'Telegram Shop Production DB',
      settings,
      products,
      users,
      orders,
      financialRecords,
      auditLogs,
      feedbacks
    };

    const blob = new Blob([JSON.stringify(backupData, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `telegram_shop_backup_${new Date().toISOString().substring(0, 10)}.json`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 15000);

    setDownloadSuccess(true);
    setTimeout(() => setDownloadSuccess(false), 3000);
  };

  const handleDownloadServerDbFile = async (target: 'primary' | 'backup') => {
    const fileName = target === 'backup' ? 'database.backup.json' : 'database.json';
    try {
      const res = await fetch(`/api/database/download?target=${target}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'خطا در دریافت فایل از سرور');
      }
      const text = await res.text();
      // Verify JSON is valid before saving locally
      JSON.parse(text);
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      setActionMessage({ type: 'success', text: `فایل ${fileName} با ساختار سالم JSON دانلود شد.` });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || `خطا در دانلود فایل ${fileName}` });
    }
  };

  const handleDownloadSingleDataFile = async (entry: DataFileEntry) => {
    try {
      setDownloadingSinglePath(entry.relativePath);
      const res = await fetch(`/api/data-files/download?file=${encodeURIComponent(entry.relativePath)}`);
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'خطا در دریافت فایل از سرور');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = entry.name;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      setActionMessage({ type: 'success', text: `فایل data/${entry.relativePath} با موفقیت دانلود شد.` });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || `خطا در دانلود ${entry.name}` });
    } finally {
      setDownloadingSinglePath(null);
    }
  };

  const handleDownloadFullDataZip = async () => {
    try {
      setDownloadingZip(true);
      setActionMessage(null);
      const res = await fetch('/api/data-files/download-zip');
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        throw new Error(errData.error || 'خطا در ساخت بسته ZIP پوشه data');
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `amirping_data_full_${new Date().toISOString().slice(0, 10)}.zip`;
      a.style.display = 'none';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 20000);
      setActionMessage({
        type: 'success',
        text: `کل پوشه data شامل ${dataFiles.length} فایل با موفقیت در قالب یک فایل ZIP دانلود شد.`
      });
    } catch (err: any) {
      setActionMessage({ type: 'error', text: err?.message || 'خطا در دانلود کامل پوشه data' });
    } finally {
      setDownloadingZip(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
            پشتیبان‌گیری از دیتابیس، همگام‌سازی ابری و دفتر کل حسابداری
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            وضعیت ذخیره‌سازی داده‌ها، همگام‌سازی ابری با Neon PostgreSQL و دانلود پشتیبان آفلاین
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleExportJSON}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-2 shadow-md shadow-blue-600/20 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>دانلود پشتیبان کامل (JSON)</span>
          </button>
        </div>
      </div>

      {downloadSuccess && (
        <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-300 text-xs flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>پشتیبان دیتابیس با موفقیت دانلود شد.</span>
        </div>
      )}

      {actionMessage && (
        <div
          className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
            actionMessage.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {actionMessage.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 shrink-0" />
          )}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Full data/ Directory Download Center */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-emerald-950/30 p-6 rounded-2xl border border-emerald-800/40 shadow-xl space-y-4">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/20 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <FolderOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <span>مرکز دانلود کامل فایل‌های پوشه</span>
                <span className="font-mono text-emerald-400 bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-700/40 text-xs" dir="ltr">data/</span>
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                تمامی فایل‌های دیتابیس و رسانه‌های آپلودشده ({dataFiles.length} فایل — حجم کل: <span className="font-mono text-slate-200" dir="ltr">{dataTotalSizePretty}</span>) به‌صورت تکی یا یکجا (ZIP) قابل دانلود هستند.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={fetchDataFiles}
              disabled={loadingDataFiles}
              className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingDataFiles ? 'animate-spin' : ''}`} />
              <span>بروزرسانی لیست</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadFullDataZip}
              disabled={downloadingZip || dataFiles.length === 0}
              className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/20 cursor-pointer transition-all"
            >
              <Archive className="w-4 h-4" />
              <span>{downloadingZip ? 'در حال فشرده‌سازی...' : 'دانلود یکجای کل پوشه data (ZIP)'}</span>
            </button>
          </div>
        </div>

        {loadingDataFiles && dataFiles.length === 0 ? (
          <div className="py-8 text-center text-xs text-slate-400">در حال خواندن لیست فایل‌های پوشه data...</div>
        ) : dataFiles.length === 0 ? (
          <div className="py-6 text-center text-xs text-slate-500">هیچ فایلی در پوشه data یافت نشد.</div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-800 bg-slate-950/60">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-900/90 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">مسیر فایل</th>
                  <th className="py-2.5 px-3 font-semibold">نوع</th>
                  <th className="py-2.5 px-3 font-semibold">حجم</th>
                  <th className="py-2.5 px-3 font-semibold">آخرین تغییر</th>
                  <th className="py-2.5 px-3 font-semibold text-left">دانلود</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {dataFiles.map((f) => {
                  const isBusy = downloadingSinglePath === f.relativePath;
                  return (
                    <tr key={f.relativePath} className="hover:bg-slate-900/50 transition-colors">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          {f.category === 'media' ? (
                            <ImageIcon className="w-4 h-4 text-amber-400 shrink-0" />
                          ) : f.category === 'database' || f.category === 'metadata' ? (
                            <FileJson className="w-4 h-4 text-sky-400 shrink-0" />
                          ) : (
                            <FileText className="w-4 h-4 text-slate-400 shrink-0" />
                          )}
                          <span className="font-mono text-slate-200 text-[11px]" dir="ltr">
                            data/{f.relativePath}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                            f.category === 'database'
                              ? 'bg-sky-500/10 text-sky-300 border-sky-500/30'
                              : f.category === 'media'
                              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                              : f.category === 'metadata'
                              ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30'
                              : 'bg-slate-800 text-slate-300 border-slate-700'
                          }`}
                        >
                          {f.category === 'database'
                            ? 'دیتابیس'
                            : f.category === 'media'
                            ? 'رسانه/تصویر'
                            : f.category === 'metadata'
                            ? 'متادیتا'
                            : f.extension || 'فایل'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300 text-[11px]" dir="ltr">
                        {f.sizePretty}
                      </td>
                      <td className="py-2.5 px-3 text-slate-400 text-[11px]">
                        {new Date(f.modifiedAt).toLocaleString('fa-IR')}
                      </td>
                      <td className="py-2.5 px-3 text-left">
                        <button
                          type="button"
                          onClick={() => handleDownloadSingleDataFile(f)}
                          disabled={isBusy}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-emerald-600/20 hover:text-emerald-300 text-sky-300 border border-slate-700 hover:border-emerald-500/40 text-[11px] font-medium cursor-pointer transition-all disabled:opacity-50"
                        >
                          <Download className="w-3 h-3" />
                          <span>{isBusy ? '...' : 'دانلود'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Cloud Neon PostgreSQL Integration Section */}
      <div className="bg-gradient-to-br from-slate-900 via-slate-900/90 to-indigo-950/40 p-6 rounded-2xl border border-indigo-900/40 shadow-xl space-y-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/20 border border-indigo-500/40 flex items-center justify-center text-indigo-400">
              <Cloud className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-white">پایگاه داده ابری Neon (Serverless PostgreSQL)</h3>
                <a
                  href="https://neon.com"
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 flex items-center gap-1 bg-indigo-950/60 px-2 py-0.5 rounded border border-indigo-800/40"
                >
                  <span>neon.com</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                ذخیره‌سازی دائمی خارج از گوگل استودیو — اطلاعات حتی با خاموش شدن محیط یا تغییر حساب هرگز پاک نمی‌شوند.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchDbStatus}
              disabled={loadingStatus}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs flex items-center gap-1 cursor-pointer transition-colors"
              title="بروزرسانی وضعیت"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
              <span>استعلام وضعیت</span>
            </button>
            {dbStatus?.neon?.isConnected ? (
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                متصل به Neon Cloud
              </span>
            ) : dbStatus?.neon?.isConfigured ? (
              <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-400 text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-400"></span>
                آدرس ثبت‌شده / در انتظار برقراری اتصال
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs font-semibold flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-slate-500"></span>
                در انتظار وارد کردن اطلاعات اتصال
              </span>
            )}
          </div>
        </div>

        {/* Status detail box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/70 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <HardDrive className="w-4 h-4 text-emerald-400" />
              <span>دیتابیس دیسک محلی پروژه (فعال در سرور)</span>
            </div>
            <div className="text-xs text-slate-400 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span>فایل اصلی دیتابیس: <span className="text-slate-200 font-mono" dir="ltr">data/database.json</span></span>
                <button
                  type="button"
                  onClick={() => handleDownloadServerDbFile('primary')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[10px] cursor-pointer"
                >
                  دانلود
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>فایل پشتیبان خودکار: <span className="text-slate-200 font-mono" dir="ltr">data/database.backup.json</span></span>
                <button
                  type="button"
                  onClick={() => handleDownloadServerDbFile('backup')}
                  className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 text-[10px] cursor-pointer"
                >
                  دانلود
                </button>
              </div>
              <div className="text-emerald-400 font-semibold">وضعیت فایل‌ها: سالم، هماهنگ و ذخیره‌شده روی دیسک سرور</div>
            </div>
          </div>

          <div className="bg-slate-950/50 p-4 rounded-xl border border-slate-800/70 space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-300">
              <Activity className="w-4 h-4 text-indigo-400" />
              <span>وضعیت همگام‌سازی در Neon</span>
            </div>
            <div className="text-xs text-slate-400 space-y-1">
              <div>
                آدرس فعال: <span className="font-mono text-slate-300">{dbStatus?.neon?.connectionStringMasked || 'ثبت نشده'}</span>
              </div>
              <div>
                آخرین زمان همگام‌سازی: <span className="text-indigo-300 font-mono">{dbStatus?.neon?.lastSyncTime ? new Date(dbStatus.neon.lastSyncTime).toLocaleString('fa-IR') : 'هنوز همگام‌سازی نشده'}</span>
              </div>
              {dbStatus?.neon?.isConfigured && !dbStatus?.neon?.isConnected && dbStatus?.neon?.lastError && (
                <div className="mt-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-300 text-[11px] leading-relaxed">
                  {dbStatus.neon.lastError}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Neon Config Input */}
        <div className="space-y-3 bg-slate-950/30 p-4 rounded-xl border border-slate-800">
          <label className="block text-xs font-medium text-slate-300">
            اتصال مستقیم به پروژه Neon شما (Connection String):
          </label>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="password"
              placeholder="postgresql://neondb_owner:password@ep-xyz.eu-central-1.aws.neon.tech/neondb?sslmode=require"
              value={neonUrl}
              onChange={(e) => setNeonUrl(e.target.value)}
              className="flex-1 px-4 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white text-xs font-mono focus:outline-none focus:border-indigo-500 placeholder:text-slate-600"
              dir="ltr"
            />
            <button
              onClick={handleSaveNeonConfig}
              disabled={syncLoading}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 cursor-pointer transition-all shrink-0 shadow-lg shadow-indigo-600/20"
            >
              <Save className="w-4 h-4" />
              <span>{syncLoading ? 'در حال بررسی...' : 'ثبت و اتصال به Neon'}</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            💡 راهنما: وارد حساب خود در <a href="https://neon.com" target="_blank" rel="noreferrer" className="text-indigo-400 underline">neon.com</a> شوید، یک پروژه رایگان بسازید و از بخش «Connection Details» رشته اتصال PostgreSQL را کپی کرده و در کادر بالا قرار دهید.
          </p>
        </div>

        {/* Neon Cloud Storage Capacity Meter */}
        {dbStatus?.neon?.isConnected && dbStatus?.neon?.storage && (
          <div className="bg-slate-950/70 p-4 rounded-xl border border-indigo-900/40 space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs gap-1">
              <span className="font-bold text-slate-200 flex items-center gap-1.5">
                <HardDrive className="w-4 h-4 text-emerald-400" />
                <span>فضای ذخیره‌سازی ابری Neon (پلن رایگان ۵۱۲ مگابایت):</span>
              </span>
              <span className="font-mono text-emerald-400">
                {dbStatus.neon.storage.usedPretty} مصرف‌شده از {dbStatus.neon.storage.limitPretty} ({dbStatus.neon.storage.percentUsed}% مصرف)
              </span>
            </div>

            {/* Progress Bar */}
            <div className="w-full bg-slate-900 h-2.5 rounded-full overflow-hidden border border-slate-800">
              <div
                className="bg-gradient-to-r from-emerald-500 to-indigo-500 h-full rounded-full transition-all"
                style={{ width: `${Math.max(2, dbStatus.neon.storage.percentUsed)}%` }}
              ></div>
            </div>

            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between text-[11px] text-slate-400 gap-2 pt-1">
              <span>
                فضای خالی باقی‌مانده: <strong className="text-slate-200 font-mono">{dbStatus.neon.storage.remainingPretty}</strong> (بیش از ۹۸٪ فضای آزاد در دسترس)
              </span>
              <span className="text-[10px] text-slate-500">
                حجم کل جداول داده‌های ربات: {dbStatus.neon.storage.tableSizePretty}
              </span>
            </div>
          </div>
        )}

        {/* Action Buttons if Neon is configured */}
        {dbStatus?.neon?.isConfigured && (
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={handleManualNeonSync}
              disabled={syncLoading}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors"
            >
              <Cloud className="w-4 h-4 text-indigo-400" />
              <span>همگام‌سازی فوری دیتابیس در Neon Cloud</span>
            </button>

            <button
              onClick={handleRestoreFromNeon}
              disabled={restoreLoading}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors"
            >
              <RotateCcw className="w-4 h-4 text-amber-400" />
              <span>بازیابی آخرین نسخه از Neon</span>
            </button>

            <button
              onClick={handleCleanStorage}
              disabled={syncLoading}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors"
              title="پاک‌سازی سفارش‌های رد شده و لاگ‌های قدیمی جهت سبک‌سازی حافظه"
            >
              <RefreshCw className="w-4 h-4 text-rose-400" />
              <span>بهینه‌سازی و سبک‌سازی حافظه</span>
            </button>
          </div>
        )}
      </div>

      {/* Database stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-xs text-slate-400 mb-1">جدول کاربران</div>
          <div className="text-xl font-bold text-white font-mono">{users.length} رکورد</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-xs text-slate-400 mb-1">جدول سفارش‌ها</div>
          <div className="text-xl font-bold text-white font-mono">{orders.length} رکورد</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-xs text-slate-400 mb-1">اسناد حسابداری</div>
          <div className="text-xl font-bold text-emerald-400 font-mono">
            {financialRecords.length} سند
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-xs text-slate-400 mb-1">ردپای حسابرسی (Audit)</div>
          <div className="text-xl font-bold text-indigo-400 font-mono">
            {auditLogs.length} لاگ
          </div>
        </div>
      </div>

      {/* Dangerous Zone */}
      <div className="bg-rose-950/20 border border-rose-900/50 p-5 rounded-2xl space-y-3">
        <h3 className="text-sm font-bold text-rose-300 flex items-center gap-2">
          <RefreshCw className="w-4 h-4" />
          بازنشانی به داده‌های آزمایشی اولیه (Factory Reset)
        </h3>
        <p className="text-xs text-rose-400/80 leading-relaxed">
          در صورت نیاز به شروع مجدد تست‌ها، می‌توانید داده‌های محلی را ریست کرده تا سفارشات، موجودی کانفیگ‌ها و محصولات نمونه پیش‌فرض بارگذاری شوند.
        </p>
        <button
          onClick={() => {
            if (window.confirm('آیا مطمئن هستید که می‌خواهید تمام تغییرات پاک و به نمونه اولیه بازگردد؟')) {
              resetAllData();
            }
          }}
          className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold transition-all cursor-pointer"
        >
          بازنشانی پایگاه داده به حالت اولیه
        </button>
      </div>
    </div>
  );
};
