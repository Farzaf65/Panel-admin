import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Globe,
  Coins,
  Users,
  Plus,
  Save,
  Upload,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Send,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  Copy,
  Check,
  CreditCard,
  Clock,
  ArrowUpCircle,
  Zap,
  ImageOff,
  X
} from 'lucide-react';
import {
  CryptoWalletConfig,
  SupporterDonation,
  SupporterSummaryEntry,
  WebBrowsingSupportSettings
} from '../types';
import { useStore } from '../context/StoreContext';
import { formatNumber } from '../utils/currency';

interface WebServiceRecord {
  id: string;
  name: string;
  description?: string;
  state?: 'active' | 'disabled' | 'updating';
  priceToman?: number;
  forceSupportMode?: boolean;
  isWebBrowsing?: boolean;
  plans?: Array<{
    id: string;
    name: string;
    priceToman: number;
    durationDays: number;
    trafficGB: number;
    isUnlimited?: boolean;
  }>;
}

interface WalletIconStatusItem {
  walletId: string;
  iconUrl: string;
  existsOnDisk: boolean;
}

interface SupportersSummaryPayload {
  minRewardAmountToman: number;
  includeGamingWireguardReward: boolean;
  eligible: SupporterSummaryEntry[];
  belowThreshold: SupporterSummaryEntry[];
  pendingOnly?: SupporterSummaryEntry[];
  donations: SupporterDonation[];
  deliveries?: any[];
  pendingCount: number;
  unrewardedEligibleCount: number;
  totalVerifiedToman: number;
}

const normalizeMinSpeedPreview = (raw?: string): string => {
  const cleaned = String(raw || '').trim().replace(/^(?:حداقل\s+)+/g, '').trim();
  return cleaned ? `حداقل ${cleaned}` : 'حداقل ۵۰ مگ بر ثانیه';
};

export const WebBrowsingSupportPanel: React.FC = () => {
  const { refreshServices, refreshBotSwitches } = useStore();

  const [activeSubTab, setActiveSubTab] = useState<'services' | 'wallets' | 'supporters'>('services');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error' | 'info'; text: string } | null>(null);

  const [wbSettings, setWbSettings] = useState<WebBrowsingSupportSettings | null>(null);
  const [webServices, setWebServices] = useState<WebServiceRecord[]>([]);
  const [walletIconStatus, setWalletIconStatus] = useState<WalletIconStatusItem[]>([]);
  const [supporters, setSupporters] = useState<SupportersSummaryPayload | null>(null);

  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [previewServiceId, setPreviewServiceId] = useState<string>('srv_web_browsing');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [uploadingWalletId, setUploadingWalletId] = useState<string | null>(null);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // New web browsing service form
  const [showAddService, setShowAddService] = useState(false);
  const [newSrvName, setNewSrvName] = useState('');
  const [newSrvBtnText, setNewSrvBtnText] = useState('');
  const [newSrvDesc, setNewSrvDesc] = useState('');
  const [newSrvForceSupport, setNewSrvForceSupport] = useState(true);
  const [newSrvWithPlan, setNewSrvWithPlan] = useState(false);
  const [newPlanName, setNewPlanName] = useState('');
  const [newPlanPrice, setNewPlanPrice] = useState('150000');
  const [newPlanDays, setNewPlanDays] = useState('30');
  const [newPlanGb, setNewPlanGb] = useState('0');

  // Supporters sub-filter & manual donation form
  const [supporterFilter, setSupporterFilter] = useState<'eligible' | 'below' | 'pending' | 'donations'>('eligible');
  const [showAddDonation, setShowAddDonation] = useState(false);
  const [donTgId, setDonTgId] = useState('');
  const [donName, setDonName] = useState('');
  const [donUsername, setDonUsername] = useState('');
  const [donMethod, setDonMethod] = useState<'CRYPTO' | 'CARD' | 'OTHER'>('CRYPTO');
  const [donWalletId, setDonWalletId] = useState('cw_usdt_trc20');
  const [donAmount, setDonAmount] = useState('150000');
  const [donTxRef, setDonTxRef] = useState('');
  const [donServiceId, setDonServiceId] = useState('srv_web_browsing');
  const [donNote, setDonNote] = useState('');
  const [donAutoVerify, setDonAutoVerify] = useState(true);
  const [customRewardNote, setCustomRewardNote] = useState('');
  const [sendingRewardKey, setSendingRewardKey] = useState<string | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' | 'info' = 'success') => {
    setNotice({ type, text });
    window.setTimeout(() => {
      setNotice((prev) => (prev?.text === text ? null : prev));
    }, 6000);
  }, []);

  const loadData = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await fetch('/api/web-browsing-support');
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در دریافت اطلاعات وب‌گردی و حامیان');
      }
      setWbSettings(data.settings || null);
      setWebServices(Array.isArray(data.webServices) ? data.webServices : []);
      setWalletIconStatus(Array.isArray(data.walletIconStatus) ? data.walletIconStatus : []);
      setSupporters(data.supporters || null);
      if (Array.isArray(data.webServices) && data.webServices.length > 0) {
        setPreviewServiceId((prev) =>
          data.webServices.some((s: WebServiceRecord) => s.id === prev) ? prev : data.webServices[0].id
        );
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در برقراری ارتباط با سرور', 'error');
    } finally {
      if (!silent) setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const iconStatusMap = useMemo(() => {
    const map = new Map<string, WalletIconStatusItem>();
    for (const item of walletIconStatus) map.set(item.walletId, item);
    return map;
  }, [walletIconStatus]);

  const uploadedIconsCount = useMemo(
    () => walletIconStatus.filter((i) => i.existsOnDisk).length,
    [walletIconStatus]
  );

  const activeWebServicesCount = useMemo(
    () => webServices.filter((s) => s.state !== 'disabled').length,
    [webServices]
  );

  const activeWalletsCount = useMemo(
    () => (wbSettings?.wallets || []).filter((w) => w.isActive).length,
    [wbSettings]
  );

  const previewServiceName = useMemo(() => {
    const found = webServices.find((s) => s.id === previewServiceId);
    return found?.name || 'v2rayNG';
  }, [webServices, previewServiceId]);

  const handleCopy = (key: string, text: string) => {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopiedKey(key);
    window.setTimeout(() => setCopiedKey(null), 1500);
  };

  const handleSaveSettings = async () => {
    if (!wbSettings) return;
    setSaving(true);
    try {
      const res = await fetch('/api/web-browsing-support/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...wbSettings,
          rewardSpeedText: normalizeMinSpeedPreview(wbSettings.rewardSpeedText),
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در ذخیره تنظیمات');
      }
      setWbSettings(data.settings);
      showToast('تنظیمات کارت حمایت، شرط حداقل مبلغ و کیف پول‌های کریپتو با موفقیت ذخیره شد.');
      await loadData(true);
    } catch (err: any) {
      showToast(err?.message || 'خطا در ذخیره تنظیمات', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleForceSupport = async (mode: 'all' | 'selective', enabled: boolean, serviceIds?: string[]) => {
    if (mode === 'selective' && (!serviceIds || serviceIds.length === 0)) {
      showToast('ابتدا حداقل یک سرویس وب‌گردی را انتخاب کنید.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/web-browsing-support/force-support-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, enabled, serviceIds: serviceIds || [], adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در تغییر حالت حمایتی');
      }
      if (Array.isArray(data.webServices)) setWebServices(data.webServices);
      await refreshServices();
      showToast(
        mode === 'all'
          ? `همه سرویس‌های وب‌گردی (${data.updatedCount} مورد) به حالت ${enabled ? 'حمایتی' : 'عادی'} منتقل شدند.`
          : `${data.updatedCount} سرویس انتخاب‌شده به حالت ${enabled ? 'حمایتی' : 'عادی'} منتقل شدند.`
      );
    } catch (err: any) {
      showToast(err?.message || 'خطا در تغییر حالت حمایتی', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateWebService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSrvName.trim()) {
      showToast('نام سرویس وب‌گردی الزامی است.', 'error');
      return;
    }
    setSaving(true);
    try {
      const plans =
        newSrvWithPlan && newPlanName.trim()
          ? [
              {
                name: newPlanName.trim(),
                priceToman: Math.max(0, Number(newPlanPrice) || 0),
                durationDays: Math.max(1, Number(newPlanDays) || 30),
                trafficGB: Math.max(0, Number(newPlanGb) || 0),
                isUnlimited: Number(newPlanGb) <= 0
              }
            ]
          : [];
      const res = await fetch('/api/web-browsing-support/services', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newSrvName.trim(),
          buttonText: newSrvBtnText.trim() || `🌐 ${newSrvName.trim()}`,
          description: newSrvDesc.trim(),
          forceSupportMode: newSrvForceSupport,
          plans,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در ایجاد سرویس وب‌گردی');
      }
      if (Array.isArray(data.webServices)) setWebServices(data.webServices);
      setNewSrvName('');
      setNewSrvBtnText('');
      setNewSrvDesc('');
      setNewSrvWithPlan(false);
      setNewPlanName('');
      setShowAddService(false);
      await Promise.all([refreshServices(), refreshBotSwitches()]);
      showToast(`سرویس مستقل «${data.service?.name}» ایجاد و در منوی وب‌گردی ربات منتشر شد.`);
    } catch (err: any) {
      showToast(err?.message || 'خطا در ایجاد سرویس وب‌گردی', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleWalletFieldChange = (walletId: string, field: keyof CryptoWalletConfig, value: any) => {
    setWbSettings((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        wallets: prev.wallets.map((w) => (w.id === walletId ? { ...w, [field]: value } : w))
      };
    });
  };

  const handleUploadWalletIcon = async (walletId: string, file: File | null) => {
    if (!file) return;
    setUploadingWalletId(walletId);
    try {
      const formData = new FormData();
      formData.append('walletId', walletId);
      formData.append('icon', file);
      formData.append('adminName', 'مدیر سیستم');
      const res = await fetch('/api/web-browsing-support/wallet-icon', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در آپلود آیکون کیف پول');
      }
      if (data.settings) setWbSettings(data.settings);
      setWalletIconStatus((prev) => {
        const next = prev.filter((i) => i.walletId !== walletId);
        next.push({ walletId, iconUrl: data.iconUrl, existsOnDisk: true });
        return next;
      });
      showToast('آیکون واقعی کیف پول با موفقیت آپلود و روی سرور ذخیره شد.');
    } catch (err: any) {
      showToast(err?.message || 'خطا در آپلود آیکون', 'error');
    } finally {
      setUploadingWalletId(null);
      const inp = fileInputRefs.current[walletId];
      if (inp) inp.value = '';
    }
  };

  const handleAddDonation = async (e: React.FormEvent) => {
    e.preventDefault();
    const tgId = Number(donTgId.trim());
    const amount = Number(donAmount);
    if (!Number.isFinite(tgId) || tgId <= 0) {
      showToast('لطفاً آیدی عددی تلگرام حامی را صحیح وارد کنید.', 'error');
      return;
    }
    if (!Number.isFinite(amount) || amount <= 0) {
      showToast('مبلغ حمایت باید بیشتر از صفر باشد.', 'error');
      return;
    }
    setSaving(true);
    try {
      const srv = webServices.find((s) => s.id === donServiceId);
      const res = await fetch('/api/supporters/donations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: tgId,
          customerName: donName.trim() || `کاربر ${tgId}`,
          username: donUsername.trim() || undefined,
          method: donMethod,
          walletId: donMethod === 'CRYPTO' ? donWalletId : undefined,
          amountToman: Math.round(amount),
          txRef: donTxRef.trim() || undefined,
          serviceId: donServiceId,
          serviceName: srv?.name || 'v2rayNG',
          note: donNote.trim() || undefined,
          autoVerify: donAutoVerify,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در ثبت حمایت');
      }
      setSupporters(data.supporters);
      setDonTgId('');
      setDonName('');
      setDonUsername('');
      setDonTxRef('');
      setDonNote('');
      setShowAddDonation(false);
      showToast(
        donAutoVerify
          ? 'حمایت مالی ثبت و تأیید شد. مجموع واریز کاربر به‌صورت خودکار محاسبه گردید.'
          : 'حمایت مالی در صف انتظار تأیید ثبت شد.'
      );
    } catch (err: any) {
      showToast(err?.message || 'خطا در ثبت حمایت', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyDonation = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    setSaving(true);
    try {
      const res = await fetch(`/api/supporters/donations/${encodeURIComponent(id)}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در تغییر وضعیت حمایت');
      }
      setSupporters(data.supporters);
      if (status === 'VERIFIED' && data.supporter?.upgradedFromBelowThreshold) {
        showToast(
          `🎉 حامی «${data.supporter.customerName}» با واریز تکمیلی به بالای ${formatNumber(
            data.supporters?.minRewardAmountToman || 150000
          )} تومان ارتقا یافت و آماده ارسال سرویس است!`
        );
      } else {
        showToast(status === 'VERIFIED' ? 'واریز حمایت تأیید شد.' : 'واریز حمایت رد شد.', 'info');
      }
    } catch (err: any) {
      showToast(err?.message || 'خطا در تغییر وضعیت حمایت', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteDonation = async (id: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/supporters/donations/${encodeURIComponent(id)}`, {
        method: 'DELETE'
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در حذف رکورد حمایت');
      }
      setSupporters(data.supporters);
      showToast('رکورد حمایت حذف شد.', 'info');
    } catch (err: any) {
      showToast(err?.message || 'خطا در حذف رکورد حمایت', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSendReward = async (entry: SupporterSummaryEntry) => {
    const key = String(entry.telegramId);
    setSendingRewardKey(key);
    try {
      const res = await fetch(`/api/supporters/${entry.telegramId}/send-reward`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: entry.preferredServiceId,
          customNote: customRewardNote.trim() || undefined,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'ارسال سرویس مجاز نیست یا با خطا مواجه شد.');
      }
      setSupporters(data.supporters);
      showToast(
        data.delivery?.deliveredViaTelegram
          ? `✅ سرویس (${data.delivery.messagePreview}) برای ${entry.customerName} در تلگرام ارسال شد.`
          : `⚠️ رکورد ارسال ثبت شد اما تلگرام خطا داد: ${data.delivery?.telegramError || 'نامشخص'}`,
        data.delivery?.deliveredViaTelegram ? 'success' : 'info'
      );
    } catch (err: any) {
      showToast(err?.message || 'خطا در ارسال سرویس', 'error');
    } finally {
      setSendingRewardKey(null);
    }
  };

  const handleSendRewardsBulk = async () => {
    setSendingRewardKey('bulk');
    try {
      const res = await fetch('/api/supporters/send-rewards-bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customNote: customRewardNote.trim() || undefined,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || 'خطا در ارسال گروهی سرویس به حامیان');
      }
      setSupporters(data.supporters);
      showToast(
        `ارسال گروهی انجام شد: ${data.sentCount} حامی واجد شرایط سرویس دریافت کردند (${data.skippedBelowThresholdCount} حامی زیر حد نصاب رد شدند).`
      );
    } catch (err: any) {
      showToast(err?.message || 'خطا در ارسال گروهی', 'error');
    } finally {
      setSendingRewardKey(null);
    }
  };

  if (loading && !wbSettings) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 flex flex-col items-center justify-center gap-3 text-slate-400 text-xs">
        <RefreshCw className="w-6 h-6 animate-spin text-indigo-400" />
        <span>در حال بارگذاری بخش وب‌گردی، ولت‌های کریپتو و فهرست حامیان...</span>
      </div>
    );
  }

  const minAmount = wbSettings?.minRewardAmountToman ?? 150000;
  const includeWg = wbSettings?.includeGamingWireguardReward !== false;
  const previewSpeed = normalizeMinSpeedPreview(wbSettings?.rewardSpeedText);
  const previewRewardTitle = includeWg
    ? `${previewServiceName} + سرویس گیمینگ WireGuard (کاهش پینگ)`
    : previewServiceName;

  const eligibleList = supporters?.eligible || [];
  const belowList = supporters?.belowThreshold || [];
  const allDonationsList = supporters?.donations || [];
  const pendingOnlyList: SupporterSummaryEntry[] = (() => {
    if (Array.isArray(supporters?.pendingOnly)) return supporters.pendingOnly;
    const knownTg = new Set([
      ...eligibleList.map((e) => Number(e.telegramId)),
      ...belowList.map((e) => Number(e.telegramId))
    ]);
    const grouped = new Map<number, SupporterSummaryEntry>();
    for (const d of allDonationsList) {
      if (d.status !== 'PENDING') continue;
      const tg = Number(d.telegramId);
      if (knownTg.has(tg)) continue;
      const existing = grouped.get(tg);
      if (existing) {
        existing.totalPendingToman += Number(d.amountToman || 0);
        existing.pendingDonationsCount += 1;
        existing.donations.push(d);
      } else {
        grouped.set(tg, {
          telegramId: tg,
          customerName: d.customerName || `کاربر ${tg}`,
          username: d.username,
          totalVerifiedToman: 0,
          totalPendingToman: Number(d.amountToman || 0),
          verifiedDonationsCount: 0,
          pendingDonationsCount: 1,
          tier: 'PENDING_ONLY',
          upgradedFromBelowThreshold: false,
          preferredServiceId: d.serviceId,
          preferredServiceName: d.serviceName,
          lastDonationAt: d.createdAt,
          lastMethod: d.method,
          rewardSent: false,
          rewardDeliveriesCount: 0,
          donations: [d]
        });
      }
    }
    return Array.from(grouped.values());
  })();
  const pendingRewardCount = supporters?.unrewardedEligibleCount ?? eligibleList.filter((s) => !s.rewardSent).length;
  const pendingDonationsCount = supporters?.pendingCount ?? allDonationsList.filter((d) => d.status === 'PENDING').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-2xl bg-indigo-500/15 border border-indigo-500/30 text-indigo-400 flex items-center justify-center shrink-0">
            <Globe className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2 flex-wrap">
              <span>وب‌گردی مستقل، پرداخت کریپتو و حامیان</span>
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                جدا از فروشگاه گیمینگ
              </span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              حداقل حمایت واجد شرایط دریافت سرویس: <strong className="text-white font-mono">{formatNumber(minAmount)}</strong> تومان (به‌صورت تجمعی)
              {includeWg ? ' — همراه با سرویس گیمینگ WireGuard (کاهش پینگ)' : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadData()}
            disabled={loading}
            className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>بروزرسانی</span>
          </button>
          <button
            type="button"
            onClick={handleSaveSettings}
            disabled={saving || !wbSettings}
            className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>ذخیره تنظیمات</span>
          </button>
        </div>
      </div>

      {/* Notice */}
      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            notice.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : notice.type === 'info'
              ? 'bg-sky-950/50 border-sky-500/40 text-sky-200'
              : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button type="button" onClick={() => setNotice(null)} className="text-slate-400 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 text-xs">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">سرویس‌های وب‌گردی فعال</div>
          <div className="text-lg font-bold text-cyan-400 font-mono mt-1">{formatNumber(activeWebServicesCount)}</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">ولت‌های کریپتو فعال</div>
          <div className="text-lg font-bold text-indigo-400 font-mono mt-1">{formatNumber(activeWalletsCount)}</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">آیکون‌های آپلودشده</div>
          <div
            className={`text-lg font-bold font-mono mt-1 ${
              uploadedIconsCount === (wbSettings?.wallets?.length || 5) ? 'text-emerald-400' : 'text-amber-400'
            }`}
          >
            {uploadedIconsCount}/{wbSettings?.wallets?.length || 5}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">حامیان واجد شرایط (≥۱۵۰ت)</div>
          <div className="text-lg font-bold text-emerald-400 font-mono mt-1">{formatNumber(eligibleList.length)}</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">زیر ۱۵۰ هزار (بدون ارسال)</div>
          <div className="text-lg font-bold text-amber-400 font-mono mt-1">{formatNumber(belowList.length)}</div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">در انتظار تأیید</div>
          <div className="text-lg font-bold text-sky-400 font-mono mt-1">
            {formatNumber(pendingDonationsCount)}
          </div>
        </div>
      </div>

      {/* Sub-tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveSubTab('services')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSubTab === 'services'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>سرویس‌های وب‌گردی و حالت حمایتی</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('wallets')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSubTab === 'wallets'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Coins className="w-4 h-4" />
          <span>کارت حمایت و ولت‌های کریپتو</span>
          {uploadedIconsCount < (wbSettings?.wallets?.length || 5) && (
            <span className="px-1.5 py-0.5 rounded-md bg-amber-500/20 text-amber-300 text-[10px]">
              آیکون ناقص
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('supporters')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition cursor-pointer ${
            activeSubTab === 'supporters'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-900 text-slate-300 border border-slate-800 hover:bg-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          <span>حامیان و ارسال سرویس</span>
          {pendingRewardCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/25 text-emerald-200 text-[10px]">
              {formatNumber(pendingRewardCount)}
            </span>
          )}
        </button>
      </div>

      {/* TAB 1: SERVICES & SUPPORT MODE */}
      {activeSubTab === 'services' && wbSettings && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <div className="xl:col-span-2 space-y-4">
            {/* Bulk Controls */}
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white">سرویس‌های مستقل بخش وب‌گردی ({webServices.length})</h3>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    کاملاً ایزوله از محصولات گیمینگ، کدهای تخفیف، سبد خرید و درآمد فروشگاه
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowAddService((v) => !v)}
                  className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>افزودن سرویس وب‌گردی</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleForceSupport('all', true)}
                  className="px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  سوئیچ همه به حالت حمایتی
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => handleToggleForceSupport('all', false)}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-bold cursor-pointer disabled:opacity-50"
                >
                  خروج همه از حالت حمایتی
                </button>
                {selectedServiceIds.length > 0 && (
                  <>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleForceSupport('selective', true, selectedServiceIds)}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 text-[11px] font-bold cursor-pointer"
                    >
                      حمایتی‌کردن انتخاب‌شده‌ها ({selectedServiceIds.length})
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleToggleForceSupport('selective', false, selectedServiceIds)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] cursor-pointer"
                    >
                      خروج انتخاب‌شده‌ها
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Add new web browsing service form */}
            {showAddService && (
              <form onSubmit={handleCreateWebService} className="bg-slate-900 p-5 rounded-2xl border border-teal-500/40 space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-teal-300">ایجاد سرویس وب‌گردی جدید (انتشار خودکار در ربات)</h4>
                  <button type="button" onClick={() => setShowAddService(false)} className="text-slate-400 hover:text-white cursor-pointer">
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1">نام سرویس (در متن هدیه و دکمه استفاده می‌شود):</label>
                    <input
                      type="text"
                      value={newSrvName}
                      onChange={(e) => setNewSrvName(e.target.value)}
                      placeholder="مثلاً: VLESS Reality"
                      required
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1">متن دکمه در تلگرام (اختیاری):</label>
                    <input
                      type="text"
                      value={newSrvBtnText}
                      onChange={(e) => setNewSrvBtnText(e.target.value)}
                      placeholder="مثلاً: 🌐 VLESS Reality"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">توضیحات سرویس:</label>
                  <input
                    type="text"
                    value={newSrvDesc}
                    onChange={(e) => setNewSrvDesc(e.target.value)}
                    placeholder="سرویس وب‌گردی مستقل از سرویس‌های گیمینگ"
                    className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-4">
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSrvForceSupport}
                      onChange={(e) => setNewSrvForceSupport(e.target.checked)}
                      className="rounded text-teal-500"
                    />
                    <span>شروع در حالت حمایتی (بدون تعرفه / هدیه حمایت)</span>
                  </label>
                  <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={newSrvWithPlan}
                      onChange={(e) => setNewSrvWithPlan(e.target.checked)}
                      className="rounded text-teal-500"
                    />
                    <span>افزودن یک تعرفه اولیه</span>
                  </label>
                </div>
                {newSrvWithPlan && (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-800">
                    <input
                      type="text"
                      value={newPlanName}
                      onChange={(e) => setNewPlanName(e.target.value)}
                      placeholder="نام تعرفه"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="number"
                      value={newPlanPrice}
                      onChange={(e) => setNewPlanPrice(e.target.value)}
                      placeholder="قیمت (تومان)"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                    <input
                      type="number"
                      value={newPlanDays}
                      onChange={(e) => setNewPlanDays(e.target.value)}
                      placeholder="مدت (روز)"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                    <input
                      type="number"
                      value={newPlanGb}
                      onChange={(e) => setNewPlanGb(e.target.value)}
                      placeholder="حجم GB (0=نامحدود)"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-mono"
                    />
                  </div>
                )}
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowAddService(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer disabled:opacity-50"
                  >
                    ایجاد و انتشار در ربات
                  </button>
                </div>
              </form>
            )}

            {/* List of web browsing services */}
            <div className="space-y-3">
              {webServices.map((srv) => {
                const isSelected = selectedServiceIds.includes(srv.id);
                const plansCount = Array.isArray(srv.plans) ? srv.plans.length : 0;
                const isSupportActive = Boolean(srv.forceSupportMode) || plansCount === 0;
                return (
                  <div
                    key={srv.id}
                    className={`bg-slate-900 p-4 rounded-2xl border transition flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                      isSelected ? 'border-indigo-500/60 bg-indigo-950/20' : 'border-slate-800'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() =>
                          setSelectedServiceIds((prev) =>
                            prev.includes(srv.id) ? prev.filter((x) => x !== srv.id) : [...prev, srv.id]
                          )
                        }
                        className="mt-1 rounded text-indigo-500 cursor-pointer"
                      />
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-bold text-white">{srv.name}</span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-400">
                            {srv.id}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isSupportActive
                                ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {srv.forceSupportMode ? 'حالت حمایتی اجباری' : plansCount === 0 ? 'بدون تعرفه (حمایتی)' : `${plansCount} تعرفه`}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400 mt-1">{srv.description || 'سرویس وب‌گردی مستقل'}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewServiceId(srv.id)}
                        className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                          previewServiceId === srv.id
                            ? 'bg-cyan-600/25 text-cyan-300 border border-cyan-500/40'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        پیش‌نمایش متن
                      </button>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleToggleForceSupport('selective', !srv.forceSupportMode, [srv.id])}
                        className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer disabled:opacity-50 ${
                          srv.forceSupportMode
                            ? 'bg-amber-600/25 text-amber-200 border border-amber-500/40 hover:bg-amber-600/35'
                            : 'bg-slate-800 text-slate-200 border border-slate-700 hover:bg-slate-700'
                        }`}
                      >
                        {srv.forceSupportMode ? 'خروج از حالت حمایتی' : 'تبدیل به حمایتی'}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Right column: Dynamic reward copy editor & live preview */}
          <div className="space-y-4">
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 text-xs">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>تنظیم متن هدیه و سرعت</span>
              </h3>
              <div>
                <label className="block text-slate-300 mb-1">سرعت دانلود و آپلود (بدون تکرار «حداقل»):</label>
                <input
                  type="text"
                  value={wbSettings.rewardSpeedText}
                  onChange={(e) => setWbSettings({ ...wbSettings, rewardSpeedText: e.target.value })}
                  placeholder="حداقل ۵۰ مگ بر ثانیه"
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">متن معرفی بالای پیام حمایتی:</label>
                <textarea
                  rows={3}
                  value={wbSettings.introText}
                  onChange={(e) => setWbSettings({ ...wbSettings, introText: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white leading-relaxed focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">
                  قالب باکس هدیه (متغیرها: <code>{'{serviceName}'}</code>، <code>{'{speed}'}</code>، <code>{'{minAmount}'}</code>):
                </label>
                <textarea
                  rows={4}
                  value={wbSettings.rewardTemplate}
                  onChange={(e) => setWbSettings({ ...wbSettings, rewardTemplate: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white leading-relaxed focus:outline-none focus:border-indigo-500"
                />
              </div>

              {/* Live Preview */}
              <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/30 space-y-2">
                <div className="text-[11px] font-bold text-cyan-300">
                  پیش‌نمایش زنده در تلگرام برای «{previewServiceName}»:
                </div>
                <div className="border-r-2 border-cyan-400 pr-3 text-[11px] text-slate-200 leading-relaxed whitespace-pre-line">
                  {`🎁 هدیه ویژه حمایت (${formatNumber(minAmount)} تومان به بالا):\n• ${previewRewardTitle}\n• سرعت دانلود: ${previewSpeed}\n• سرعت آپلود: ${previewSpeed}`}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SUPPORT CARD & CRYPTO WALLETS */}
      {activeSubTab === 'wallets' && wbSettings && (
        <div className="space-y-5">
          {/* Card & Threshold Settings */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4 text-xs">
            <div className="flex items-center gap-2 text-sm font-bold text-white">
              <CreditCard className="w-4 h-4 text-emerald-400" />
              <span>کارت اختصاصی حمایت و قانون هدیه سرویس</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-300 mb-1">شماره کارت حمایت (مجزا از کارت فروشگاه):</label>
                <input
                  type="text"
                  dir="ltr"
                  value={wbSettings.supportCardNumber}
                  onChange={(e) => setWbSettings({ ...wbSettings, supportCardNumber: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">نام صاحب کارت حمایت:</label>
                <input
                  type="text"
                  value={wbSettings.supportCardOwner}
                  onChange={(e) => setWbSettings({ ...wbSettings, supportCardOwner: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-slate-300 mb-1">حداقل حمایت تجمعی برای ارسال سرویس (تومان):</label>
                <input
                  type="number"
                  min={0}
                  value={wbSettings.minRewardAmountToman}
                  onChange={(e) =>
                    setWbSettings({ ...wbSettings, minRewardAmountToman: Math.max(0, Number(e.target.value) || 0) })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>
            <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={wbSettings.includeGamingWireguardReward}
                onChange={(e) =>
                  setWbSettings({ ...wbSettings, includeGamingWireguardReward: e.target.checked })
                }
                className="rounded text-indigo-500"
              />
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>همراه با سرویس وب‌گردی، سرویس گیمینگ WireGuard (کاهش پینگ) هم در متن و هدیه حامیان ثبت شود</span>
            </label>
          </div>

          {/* 5 Crypto Wallets Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {wbSettings.wallets.map((wallet) => {
              const iconStat = iconStatusMap.get(wallet.id);
              const existsOnDisk = Boolean(iconStat?.existsOnDisk);
              const isUploading = uploadingWalletId === wallet.id;

              return (
                <div
                  key={wallet.id}
                  className={`bg-slate-900 p-4 rounded-2xl border space-y-3 text-xs ${
                    wallet.isActive ? 'border-slate-800' : 'border-slate-800/50 opacity-75'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-16 h-12 rounded-xl bg-slate-950 border border-slate-700 flex items-center justify-center overflow-hidden shrink-0">
                        {existsOnDisk && wallet.iconUrl ? (
                          <img src={wallet.iconUrl} alt={wallet.name} className="w-full h-full object-contain" />
                        ) : (
                          <ImageOff className="w-5 h-5 text-amber-400" />
                        )}
                      </div>
                      <div>
                        <div className="font-bold text-white flex items-center gap-2 flex-wrap">
                          <span>{wallet.name}</span>
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-500/20 text-indigo-300">
                            {wallet.symbol}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">شبکه: {wallet.network}</div>
                        {!existsOnDisk && (
                          <div className="text-[10px] text-amber-300 mt-1 flex items-center gap-1">
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>آیکون روی دیسک موجود نیست — تصویر واقعی را آپلود کنید</span>
                          </div>
                        )}
                      </div>
                    </div>

                    <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={wallet.isActive}
                        onChange={(e) => handleWalletFieldChange(wallet.id, 'isActive', e.target.checked)}
                        className="rounded text-emerald-500"
                      />
                      <span>فعال</span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={wallet.name}
                      onChange={(e) => handleWalletFieldChange(wallet.id, 'name', e.target.value)}
                      placeholder="نام کیف پول"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                    <input
                      type="text"
                      value={wallet.network}
                      onChange={(e) => handleWalletFieldChange(wallet.id, 'network', e.target.value)}
                      placeholder="شبکه"
                      className="bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">آدرس کیف پول:</label>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="text"
                        dir="ltr"
                        value={wallet.address}
                        onChange={(e) => handleWalletFieldChange(wallet.id, 'address', e.target.value)}
                        className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-cyan-300 font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopy(wallet.id, wallet.address)}
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        title="کپی آدرس"
                      >
                        {copiedKey === wallet.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-slate-400 mb-1">هشدار شبکه (نمایش زیر آدرس در تلگرام):</label>
                    <input
                      type="text"
                      value={wallet.warning || ''}
                      onChange={(e) => handleWalletFieldChange(wallet.id, 'warning', e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-slate-200 text-[11px]"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-800">
                    <span className="text-[10px] text-slate-500 font-mono truncate max-w-[60%]" dir="ltr">
                      {wallet.iconUrl || 'بدون مسیر آیکون'}
                    </span>
                    <input
                      ref={(el) => {
                        fileInputRefs.current[wallet.id] = el;
                      }}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      className="hidden"
                      onChange={(e) => handleUploadWalletIcon(wallet.id, e.target.files?.[0] || null)}
                    />
                    <button
                      type="button"
                      disabled={isUploading}
                      onClick={() => fileInputRefs.current[wallet.id]?.click()}
                      className="px-3 py-1.5 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                    >
                      {isUploading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                      <span>{existsOnDisk ? 'تعویض تصویر' : 'آپلود تصویر واقعی'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: SUPPORTERS REGISTRY & REWARD DELIVERY */}
      {activeSubTab === 'supporters' && (
        <div className="space-y-4">
          {/* Action bar */}
          <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSupporterFilter('eligible')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    supporterFilter === 'eligible'
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  واجد شرایط ≥ {formatNumber(minAmount)} ({eligibleList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSupporterFilter('below')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    supporterFilter === 'below'
                      ? 'bg-amber-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  زیر {formatNumber(minAmount)} (بدون ارسال) ({belowList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSupporterFilter('pending')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    supporterFilter === 'pending'
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  فقط در انتظار تأیید ({pendingOnlyList.length})
                </button>
                <button
                  type="button"
                  onClick={() => setSupporterFilter('donations')}
                  className={`px-3 py-1.5 rounded-lg font-bold cursor-pointer ${
                    supporterFilter === 'donations'
                      ? 'bg-indigo-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  همه تراکنش‌ها ({allDonationsList.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddDonation((v) => !v)}
                  className="px-3 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>ثبت دستی حمایت</span>
                </button>
                <button
                  type="button"
                  disabled={sendingRewardKey === 'bulk' || pendingRewardCount === 0}
                  onClick={handleSendRewardsBulk}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  {sendingRewardKey === 'bulk' ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                  <span>ارسال خودکار به همه واجد شرایط ارسال‌نشده ({pendingRewardCount})</span>
                </button>
              </div>
            </div>

            {supporterFilter === 'eligible' && (
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-2 border-t border-slate-800">
                <span className="text-slate-400 shrink-0">یادداشت اختیاری همراه پیام ارسال سرویس:</span>
                <input
                  type="text"
                  value={customRewardNote}
                  onChange={(e) => setCustomRewardNote(e.target.value)}
                  placeholder="مثلاً: لطفاً جهت دریافت لینک اتصال به پشتیبانی پیام دهید."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-white"
                />
              </div>
            )}
          </div>

          {/* Manual Donation Form */}
          {showAddDonation && (
            <form onSubmit={handleAddDonation} className="bg-slate-900 p-5 rounded-2xl border border-teal-500/40 space-y-3 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-teal-300">ثبت دستی واریز حامی (محاسبه تجمعی خودکار)</h4>
                <button type="button" onClick={() => setShowAddDonation(false)} className="text-slate-400 hover:text-white cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <input
                  type="number"
                  value={donTgId}
                  onChange={(e) => setDonTgId(e.target.value)}
                  placeholder="آیدی عددی تلگرام *"
                  required
                  dir="ltr"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                />
                <input
                  type="text"
                  value={donName}
                  onChange={(e) => setDonName(e.target.value)}
                  placeholder="نام حامی"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                />
                <input
                  type="text"
                  value={donUsername}
                  onChange={(e) => setDonUsername(e.target.value)}
                  placeholder="یوزرنیم (بدون @)"
                  dir="ltr"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                />
                <input
                  type="number"
                  value={donAmount}
                  onChange={(e) => setDonAmount(e.target.value)}
                  placeholder="مبلغ معادل تومانی *"
                  required
                  dir="ltr"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                />
                <select
                  value={donMethod}
                  onChange={(e) => setDonMethod(e.target.value as any)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  <option value="CRYPTO">کریپتو (ارز دیجیتال)</option>
                  <option value="CARD">کارت‌به‌کارت حمایت</option>
                  <option value="OTHER">سایر</option>
                </select>
                {donMethod === 'CRYPTO' && (
                  <select
                    value={donWalletId}
                    onChange={(e) => setDonWalletId(e.target.value)}
                    className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                  >
                    {(wbSettings?.wallets || []).map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.name} ({w.symbol})
                      </option>
                    ))}
                  </select>
                )}
                <select
                  value={donServiceId}
                  onChange={(e) => setDonServiceId(e.target.value)}
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white"
                >
                  {webServices.map((s) => (
                    <option key={s.id} value={s.id}>
                      سرویس: {s.name}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={donTxRef}
                  onChange={(e) => setDonTxRef(e.target.value)}
                  placeholder="کد پیگیری / TX Hash"
                  dir="ltr"
                  className="bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono"
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <label className="flex items-center gap-2 text-slate-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={donAutoVerify}
                    onChange={(e) => setDonAutoVerify(e.target.checked)}
                    className="rounded text-emerald-500"
                  />
                  <span>بلافاصله تأیید شود (در محاسبه تجمعی ≥ {formatNumber(minAmount)} منظور گردد)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button type="button" onClick={() => setShowAddDonation(false)} className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer">
                    انصراف
                  </button>
                  <button type="submit" disabled={saving} className="px-4 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold cursor-pointer">
                    ثبت حمایت
                  </button>
                </div>
              </div>
            </form>
          )}

          {/* Eligible List */}
          {supporterFilter === 'eligible' && (
            <div className="space-y-2.5">
              {eligibleList.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  هنوز حامی تأییدشده‌ای با مجموع واریز حداقل {formatNumber(minAmount)} تومان ثبت نشده است.
                </div>
              ) : (
                eligibleList.map((entry) => (
                  <div key={entry.telegramId} className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <ShieldCheck className="w-4 h-4 text-emerald-400" />
                        <span className="font-bold text-white">{entry.customerName}</span>
                        {entry.username && <span className="text-slate-400 font-mono" dir="ltr">@{entry.username}</span>}
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{entry.telegramId}</span>
                        {entry.upgradedFromBelowThreshold && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/40 flex items-center gap-1">
                            <ArrowUpCircle className="w-3 h-3" />
                            ارتقایافته با واریز تکمیلی
                          </span>
                        )}
                        {entry.rewardSent && (
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                            سرویس ارسال شد ({entry.rewardDeliveriesCount})
                          </span>
                        )}
                      </div>
                      <div className="text-slate-300">
                        مجموع حمایت تأییدشده:{' '}
                        <strong className="text-emerald-400 font-mono">{formatNumber(entry.totalVerifiedToman)} تومان</strong>
                        {' • '}تعداد واریز: {formatNumber(entry.verifiedDonationsCount)}
                        {' • '}سرویس پیشنهادی:{' '}
                        <span className="text-cyan-300 font-semibold">
                          {entry.preferredServiceName || 'v2rayNG'}
                          {includeWg ? ' + WireGuard گیمینگ' : ''}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={sendingRewardKey === String(entry.telegramId)}
                        onClick={() => handleSendReward(entry)}
                        className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {sendingRewardKey === String(entry.telegramId) ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>{entry.rewardSent ? 'ارسال مجدد سرویس' : 'ارسال سرویس به این حامی'}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Below Threshold List (< 150k, NO send button!) */}
          {supporterFilter === 'below' && (
            <div className="space-y-2.5">
              {belowList.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  موردی زیر {formatNumber(minAmount)} تومان ثبت نشده است.
                </div>
              ) : (
                belowList.map((entry) => {
                  const remaining = Math.max(0, minAmount - entry.totalVerifiedToman);
                  return (
                    <div key={entry.telegramId} className="bg-slate-900 border border-amber-500/30 rounded-2xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-xs">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <ShieldAlert className="w-4 h-4 text-amber-400" />
                          <span className="font-bold text-white">{entry.customerName}</span>
                          {entry.username && <span className="text-slate-400 font-mono" dir="ltr">@{entry.username}</span>}
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{entry.telegramId}</span>
                        </div>
                        <div className="text-slate-300">
                          مجموع فعلی:{' '}
                          <strong className="text-amber-400 font-mono">{formatNumber(entry.totalVerifiedToman)} تومان</strong>
                          {' • '}باقی‌مانده تا واجد شرایط شدن:{' '}
                          <strong className="text-white font-mono">{formatNumber(remaining)} تومان</strong>
                        </div>
                      </div>

                      <span className="px-3 py-1.5 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-[11px] font-semibold shrink-0">
                        ثبت‌شده (بدون ارسال سرویس تا تکمیل {formatNumber(minAmount)} تومان)
                      </span>
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* Pending Only */}
          {supporterFilter === 'pending' && (
            <div className="space-y-2.5">
              {pendingOnlyList.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  کاربر در انتظار تأیید وجود ندارد.
                </div>
              ) : (
                pendingOnlyList.map((entry) => (
                  <div key={entry.telegramId} className="bg-slate-900 border border-sky-500/30 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Clock className="w-4 h-4 text-sky-400" />
                        <span className="font-bold text-white">{entry.customerName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{entry.telegramId}</span>
                      </div>
                      <div className="text-slate-300">
                        مبلغ در انتظار بررسی: <strong className="text-sky-300 font-mono">{formatNumber(entry.totalPendingToman)} تومان</strong>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSupporterFilter('donations')}
                      className="px-3 py-1.5 rounded-lg bg-sky-600/20 text-sky-300 border border-sky-500/30 text-[11px] font-bold cursor-pointer"
                    >
                      مشاهده و تأیید در تراکنش‌ها
                    </button>
                  </div>
                ))
              )}
            </div>
          )}

          {/* All Donations */}
          {supporterFilter === 'donations' && (
            <div className="space-y-2.5">
              {allDonationsList.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
                  هنوز تراکنش حمایتی ثبت نشده است.
                </div>
              ) : (
                allDonationsList.map((don) => (
                  <div key={don.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-white">{don.customerName}</span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 text-slate-300">{don.telegramId}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300">
                          {don.method === 'CRYPTO' ? `کریپتو ${don.walletSymbol || ''}` : don.method === 'CARD' ? 'کارت حمایت' : 'سایر'}
                        </span>
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                            don.status === 'VERIFIED'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : don.status === 'REJECTED'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-sky-500/20 text-sky-300'
                          }`}
                        >
                          {don.status === 'VERIFIED' ? 'تأییدشده' : don.status === 'REJECTED' ? 'ردشده' : 'در انتظار بررسی'}
                        </span>
                      </div>
                      <div className="text-slate-300 flex flex-wrap items-center gap-x-3 gap-y-1">
                        <span>مبلغ: <strong className="text-white font-mono">{formatNumber(don.amountToman)} تومان</strong></span>
                        <span>سرویس: <strong className="text-cyan-300">{don.serviceName || 'v2rayNG'}</strong></span>
                        {don.txRef && <span className="font-mono text-slate-400" dir="ltr">TX: {don.txRef}</span>}
                        {don.note && <span className="text-slate-400">({don.note})</span>}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {don.status !== 'VERIFIED' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleVerifyDonation(don.id, 'VERIFIED')}
                          className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                        >
                          تأیید
                        </button>
                      )}
                      {don.status === 'PENDING' && (
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleVerifyDonation(don.id, 'REJECTED')}
                          className="px-3 py-1.5 rounded-lg bg-amber-600/25 hover:bg-amber-600/40 text-amber-200 border border-amber-500/40 font-bold cursor-pointer"
                        >
                          رد
                        </button>
                      )}
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => handleDeleteDonation(don.id)}
                        className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                        title="حذف رکورد"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
