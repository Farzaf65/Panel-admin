import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  TicketPercent,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  UserCheck,
  Megaphone,
  Users
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { User } from '../types';
import { formatNumber } from '../utils/currency';
import {
  buildDiscountTelegramMessagePreview,
  getPaidPurchaseCountByUser
} from '../utils/purchaseMilestones';

interface SendDiscountModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedUser?: User | null;
  suggestedMilestone?: 1 | 2 | null;
  initialMode?: 'targeted' | 'global';
  onSent?: (msg: string) => void;
}

const generateLocalCode = () => {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `LC-${suffix}`;
};

export const SendDiscountModal: React.FC<SendDiscountModalProps> = ({
  isOpen,
  onClose,
  preselectedUser,
  suggestedMilestone,
  initialMode,
  onSent
}) => {
  const { users, orders, products, createDiscount } = useStore();

  const [discountMode, setDiscountMode] = useState<'targeted' | 'global'>('targeted');
  const [targetUserId, setTargetUserId] = useState<string>('');
  const [userSearch, setUserSearch] = useState<string>('');
  const [code, setCode] = useState<string>(() => generateLocalCode());
  const [percent, setPercent] = useState<number>(20);
  const [usageMode, setUsageMode] = useState<'global_total' | 'once_per_user'>('global_total');
  const [maxUsageCount, setMaxUsageCount] = useState<number>(1);
  const [selectedServiceIds, setSelectedServiceIds] = useState<string[]>([]);
  const [selectedPlanIds, setSelectedPlanIds] = useState<string[]>([]);
  const [note, setNote] = useState<string>('');
  const [expiryPreset, setExpiryPreset] = useState<'none' | '6h' | '12h' | '24h' | '72h' | '168h' | 'custom'>('none');
  const [customExpiresAt, setCustomExpiresAt] = useState<string>('');
  const [sendToTelegram, setSendToTelegram] = useState<boolean>(true);
  const [broadcastToAllUsers, setBroadcastToAllUsers] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const resolvedMode: 'targeted' | 'global' = preselectedUser
      ? 'targeted'
      : initialMode || 'targeted';
    setDiscountMode(resolvedMode);
    setTargetUserId(preselectedUser ? String(preselectedUser.id) : '');
    setUserSearch('');
    setCode(resolvedMode === 'global' ? '' : generateLocalCode());
    setPercent(20);
    setUsageMode(resolvedMode === 'global' ? 'once_per_user' : 'global_total');
    setMaxUsageCount(resolvedMode === 'global' ? 0 : 1);
    setSelectedServiceIds([]);
    setSelectedPlanIds([]);
    setNote('');
    setExpiryPreset('none');
    setCustomExpiresAt('');
    setSendToTelegram(Boolean(preselectedUser));
    setBroadcastToAllUsers(false);
    setErrorMsg(null);
  }, [isOpen, preselectedUser, initialMode]);

  const paidProducts = useMemo(
    () => products.filter((p) => p.id !== 'srv_free_test' && !p.isWebBrowsing && !p.id.startsWith('srv_web_')),
    [products]
  );

  const availablePlans = useMemo(() => {
    const sourceServices =
      selectedServiceIds.length > 0
        ? paidProducts.filter((p) => selectedServiceIds.includes(p.id))
        : paidProducts;
    const seen = new Set<string>();
    const list: Array<{
      id: string;
      name: string;
      priceToman: number;
      serviceName: string;
      serviceId: string;
    }> = [];
    for (const srv of sourceServices) {
      for (const pl of srv.plans || []) {
        const priceToman = Math.round(Number(pl.priceToman || 0));
        if (priceToman < 200000) continue;
        if (!seen.has(pl.id)) {
          seen.add(pl.id);
          list.push({
            id: pl.id,
            name: pl.name,
            priceToman,
            serviceName: srv.name,
            serviceId: srv.id
          });
        }
      }
    }
    return list;
  }, [paidProducts, selectedServiceIds]);

  const selectedServiceNames = useMemo(
    () => paidProducts.filter((p) => selectedServiceIds.includes(p.id)).map((p) => p.name),
    [paidProducts, selectedServiceIds]
  );

  const selectedPlanNames = useMemo(
    () => availablePlans.filter((pl) => selectedPlanIds.includes(pl.id)).map((pl) => pl.name),
    [availablePlans, selectedPlanIds]
  );

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return users
      .filter((u) => {
        if (!q) return true;
        return (
          `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          String(u.id).includes(q)
        );
      })
      .slice(0, 80);
  }, [users, userSearch]);

  const selectedUserObj = useMemo(
    () => users.find((u) => String(u.id) === String(targetUserId)) || preselectedUser || null,
    [users, targetUserId, preselectedUser]
  );

  const resolvedMilestone = useMemo(() => {
    if (suggestedMilestone === 1 || suggestedMilestone === 2) return suggestedMilestone;
    if (!selectedUserObj) return null;
    const paidCnt = getPaidPurchaseCountByUser(orders, selectedUserObj.id, selectedUserObj);
    return paidCnt === 1 || paidCnt === 2 ? paidCnt : null;
  }, [suggestedMilestone, selectedUserObj, orders]);

  const previewText = useMemo(
    () =>
      buildDiscountTelegramMessagePreview({
        code: code.trim() || 'LC-XXXXXX',
        percent,
        maxUsageCount,
        usageMode,
        isGlobal: discountMode === 'global',
        serviceNames: selectedServiceNames,
        planNames: selectedPlanNames,
        note
      }),
    [code, percent, maxUsageCount, usageMode, discountMode, selectedServiceNames, selectedPlanNames, note]
  );

  if (!isOpen) return null;

  const switchMode = (nextMode: 'targeted' | 'global') => {
    setDiscountMode(nextMode);
    setErrorMsg(null);
    if (nextMode === 'global') {
      setTargetUserId('');
      setSendToTelegram(false);
      setUsageMode('once_per_user');
      setMaxUsageCount(0);
    } else {
      setBroadcastToAllUsers(false);
      setUsageMode('global_total');
      setMaxUsageCount(1);
      if (!code.trim()) setCode(generateLocalCode());
    }
  };

  const toggleService = (serviceId: string) => {
    setSelectedServiceIds((prev) => {
      const next = prev.includes(serviceId)
        ? prev.filter((id) => id !== serviceId)
        : [...prev, serviceId];
      if (next.length > 0) {
        const validPlanSet = new Set<string>();
        paidProducts
          .filter((p) => next.includes(p.id))
          .forEach((p) => (p.plans || []).forEach((pl) => validPlanSet.add(pl.id)));
        setSelectedPlanIds((curr) => curr.filter((pid) => validPlanSet.has(pid)));
      }
      return next;
    });
  };

  const togglePlan = (planId: string) => {
    setSelectedPlanIds((prev) =>
      prev.includes(planId) ? prev.filter((id) => id !== planId) : [...prev, planId]
    );
  };

  const selectAllEligiblePlans = () => {
    setSelectedPlanIds(availablePlans.map((pl) => pl.id));
  };

  const selectTopTwoPlans = () => {
    const topTwo = [...availablePlans]
      .sort((a, b) => b.priceToman - a.priceToman)
      .slice(0, 2)
      .map((pl) => pl.id);
    setSelectedPlanIds(topTwo);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanCode = code.trim();
    const numPercent = Math.round(Number(percent));

    if (!Number.isFinite(numPercent) || numPercent < 1 || numPercent > 100) {
      setErrorMsg('درصد تخفیف باید عددی بین ۱ تا ۱۰۰ باشد.');
      return;
    }

    const parsedUid =
      discountMode === 'targeted' && targetUserId.trim()
        ? Number(targetUserId.trim())
        : undefined;

    if (discountMode === 'targeted' && sendToTelegram && !parsedUid) {
      setErrorMsg('برای ارسال مستقیم به تلگرام کاربر، ابتدا کاربر مقصد را انتخاب نمایید.');
      return;
    }

    const effectiveUsageMode: 'global_total' | 'once_per_user' =
      discountMode === 'global' ? 'once_per_user' : usageMode;
    const effectiveMaxUsage =
      effectiveUsageMode === 'once_per_user'
        ? Math.max(0, Math.round(Number(maxUsageCount) || 0))
        : Math.max(1, Math.round(Number(maxUsageCount) || 1));

    let resolvedExpiresAt: string | undefined;
    if (expiryPreset === 'custom' && customExpiresAt.trim()) {
      const d = new Date(customExpiresAt);
      if (Number.isFinite(d.getTime())) resolvedExpiresAt = d.toISOString();
    } else if (expiryPreset !== 'none' && expiryPreset !== 'custom') {
      const hours = Number(expiryPreset.replace('h', ''));
      if (Number.isFinite(hours) && hours > 0) {
        resolvedExpiresAt = new Date(Date.now() + hours * 3600 * 1000).toISOString();
      }
    }

    setSubmitting(true);
    const res = await createDiscount({
      code: cleanCode || undefined,
      percent: numPercent,
      maxUsageCount: effectiveMaxUsage,
      usageMode: effectiveUsageMode,
      assignedToUserId: parsedUid,
      allowedServiceIds: selectedServiceIds.length > 0 ? selectedServiceIds : undefined,
      allowedPlanIds: selectedPlanIds.length > 0 ? selectedPlanIds : undefined,
      note: note.trim() || undefined,
      expiresAt: resolvedExpiresAt,
      sendToTelegram: Boolean(discountMode === 'targeted' && sendToTelegram && parsedUid),
      broadcastToAllUsers: Boolean(discountMode === 'global' && broadcastToAllUsers),
      isActive: true
    });
    setSubmitting(false);

    if (!res.success) {
      setErrorMsg(res.error || 'خطا در ایجاد یا ارسال کد تخفیف');
      return;
    }

    const resultCode = res.discount?.code || cleanCode;
    let summaryMsg = '';
    if (discountMode === 'global' && broadcastToAllUsers) {
      summaryMsg = res.telegramError
        ? `⚠️ کد همگانی «${resultCode}» ذخیره شد ولی ارسال همگانی انجام نشد: ${res.telegramError}`
        : `✅ کد تخفیف همگانی «${resultCode}» (${numPercent}٪) ثبت شد و برای ${res.broadcastSentCount || 0} کاربر فعال در تلگرام ارسال گردید.`;
    } else if (res.telegramSent) {
      summaryMsg = `✅ کد تخفیف «${resultCode}» (${numPercent}٪) ایجاد شد و مستقیم به تلگرام ${selectedUserObj?.firstName || parsedUid} ارسال گردید.`;
    } else if (res.telegramError) {
      summaryMsg = `⚠️ کد تخفیف «${resultCode}» ذخیره شد ولی ارسال تلگرام انجام نشد: ${res.telegramError}`;
    } else {
      summaryMsg = `✅ کد تخفیف ${discountMode === 'global' ? 'همگانی ' : ''}«${resultCode}» (${numPercent}٪) با موفقیت ثبت شد.`;
    }

    onSent?.(summaryMsg);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-2xl max-h-[92vh] flex flex-col shadow-2xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <TicketPercent className="w-5 h-5 text-teal-400 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-white">
                {discountMode === 'global'
                  ? 'تعریف تخفیف کلی و همگانی برای کاربران'
                  : 'ساخت و ارسال کد تخفیف دوستانه / اختصاصی'}
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                ثبت کد با متن دلخواه (فارسی یا انگلیسی)، درصد تخفیف و انتخاب دقیق سرویس‌ها و تعرفه‌های مجاز
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-xs">
          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Mode Toggle */}
          {!preselectedUser && (
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-950 border border-slate-800">
              <button
                type="button"
                onClick={() => switchMode('targeted')}
                className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  discountMode === 'targeted'
                    ? 'bg-teal-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>اختصاصی برای کاربر / خریدار</span>
              </button>
              <button
                type="button"
                onClick={() => switchMode('global')}
                className={`py-2 px-3 rounded-lg font-bold flex items-center justify-center gap-1.5 transition cursor-pointer ${
                  discountMode === 'global'
                    ? 'bg-indigo-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <Megaphone className="w-3.5 h-3.5" />
                <span>تخفیف کلی / همگانی برای همه</span>
              </button>
            </div>
          )}

          {selectedUserObj && resolvedMilestone && (
            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserCheck className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  این کاربر خرید{' '}
                  <strong>{resolvedMilestone === 1 ? 'اول' : 'دوم'}</strong>{' '}
                  موفق خود را انجام داده و واجد شرایط دریافت تخفیف دوستانه است.
                </span>
              </div>
              <span className="font-mono text-[11px] text-amber-300 tabular-nums shrink-0">
                ID: {selectedUserObj.id}
              </span>
            </div>
          )}

          {/* Target user selector (only in targeted mode) */}
          {discountMode === 'targeted' && (
            <div className="space-y-1.5">
              <label className="block text-slate-300 font-semibold">
                کاربر یا خریدار مقصد (اختیاری — برای ارسال مستقیم در تلگرام):
              </label>
              {preselectedUser ? (
                <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between">
                  <span className="font-bold text-white">
                    {preselectedUser.firstName} {preselectedUser.lastName || ''}
                    {preselectedUser.username ? ` · @${preselectedUser.username}` : ''}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums" dir="ltr">
                    {preselectedUser.id}
                  </span>
                </div>
              ) : (
                <div className="space-y-2">
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="جستجوی نام، یوزرنیم یا شناسه عددی کاربر / خریدار..."
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-teal-500"
                  />
                  <select
                    value={targetUserId}
                    onChange={(e) => {
                      setTargetUserId(e.target.value);
                      if (e.target.value) setSendToTelegram(true);
                    }}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="">انتخاب کاربر برای تخفیف دوستانه (یا بدون انتخاب)</option>
                    {filteredUsers.map((u) => {
                      const cnt = getPaidPurchaseCountByUser(orders, u.id, u);
                      const tag = cnt > 0 ? ` [${cnt} خرید موفق]` : '';
                      return (
                        <option key={u.id} value={String(u.id)}>
                          {u.firstName} {u.lastName || ''} ({u.id}){tag}
                        </option>
                      );
                    })}
                  </select>
                </div>
              )}
            </div>
          )}

          {/* Code + Percent + Usage Policy */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                متن یا کد تخفیف (آزاد):
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="مثلاً: تخفیف گیم یا LC-20"
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-medium focus:outline-none focus:border-teal-500"
                />
                <button
                  type="button"
                  onClick={() => setCode(generateLocalCode())}
                  title="ساخت کد تصادفی"
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 cursor-pointer shrink-0"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
              <p className="text-[10px] text-slate-500 mt-1">
                هر نوشته‌ای (فارسی، انگلیسی، عدد یا فاصله) مجاز است.
              </p>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">درصد تخفیف (۱ تا ۱۰۰):</label>
              <input
                type="number"
                min={1}
                max={100}
                value={percent}
                onChange={(e) => setPercent(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-teal-500"
                required
              />
              <div className="flex items-center gap-1 mt-1">
                {[10, 20, 30, 50, 100].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPercent(p)}
                    className={`px-2 py-0.5 rounded text-[10px] font-mono tabular-nums cursor-pointer ${
                      percent === p
                        ? 'bg-teal-600 text-white font-bold'
                        : 'bg-slate-800 text-slate-400 hover:text-white'
                    }`}
                  >
                    {p}%
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                {discountMode === 'global' ? 'سقف کل استفاده (۰ = نامحدود):' : 'تعداد مجاز مصرف:'}
              </label>
              <input
                type="number"
                min={discountMode === 'global' ? 0 : 1}
                value={maxUsageCount}
                onChange={(e) =>
                  setMaxUsageCount(
                    Math.max(
                      discountMode === 'global' ? 0 : 1,
                      Number(e.target.value) || 0
                    )
                  )
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-teal-500"
                required
              />
              {discountMode === 'global' ? (
                <button
                  type="button"
                  onClick={() => setMaxUsageCount(0)}
                  className={`mt-1 px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                    maxUsageCount === 0
                      ? 'bg-indigo-600/25 text-indigo-300 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  هر کاربر ۱ بار (نامحدود)
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setMaxUsageCount(1)}
                  className={`mt-1 px-2 py-0.5 rounded text-[10px] cursor-pointer ${
                    maxUsageCount === 1
                      ? 'bg-emerald-600/20 text-emerald-300 font-bold'
                      : 'bg-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  یک‌بار مصرف (۱)
                </button>
              )}
            </div>
          </div>

          {/* Service & Plan scopes with Quick Price Presets */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <span className="font-semibold text-slate-200">انتخاب سرویس مجاز (اختیاری):</span>
                {selectedServiceIds.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedServiceIds([]);
                      setSelectedPlanIds([]);
                    }}
                    className="text-[11px] text-amber-400 hover:text-amber-300 cursor-pointer"
                  >
                    حذف محدودیت (برای همه سرویس‌ها)
                  </button>
                ) : (
                  <span className="text-[11px] text-slate-400">
                    انتخاب نشده · قابل استفاده برای همه سرویس‌ها
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {paidProducts.map((srv) => {
                  const active = selectedServiceIds.includes(srv.id);
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => toggleService(srv.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-teal-600 text-white border-teal-500 font-bold'
                          : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-600'
                      }`}
                    >
                      {srv.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-2 border-t border-slate-800 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-slate-200">انتخاب تعرفه‌های مجاز (فقط ≥ ۲۰۰٬۰۰۰ تومان):</span>
                  <span className="text-[10px] text-slate-400 mr-2">تعرفه‌های زیر ۲۰۰ هزار تومان نمایش داده نمی‌شوند.</span>
                </div>
                {availablePlans.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={selectAllEligiblePlans}
                      className="px-2 py-0.5 rounded bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-[10px] font-semibold cursor-pointer"
                    >
                      انتخاب همه (≥ ۲۰۰٬۰۰۰ ت)
                    </button>
                    <button
                      type="button"
                      onClick={selectTopTwoPlans}
                      className="px-2 py-0.5 rounded bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[10px] font-semibold cursor-pointer"
                    >
                      ۲ تعرفه گران‌تر
                    </button>
                    {selectedPlanIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedPlanIds([])}
                        className="text-[11px] text-amber-400 hover:text-amber-300 cursor-pointer"
                      >
                        حذف محدودیت تعرفه
                      </button>
                    )}
                  </div>
                )}
              </div>
              {availablePlans.length === 0 ? (
                <div className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 text-[11px] text-slate-400">
                  در سرویس(های) انتخاب‌شده تعرفه‌ای با مبلغ ۲۰۰٬۰۰۰ تومان یا بالاتر وجود ندارد.
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {availablePlans.map((pl) => {
                    const active = selectedPlanIds.includes(pl.id);
                    return (
                      <button
                        key={pl.id}
                        type="button"
                        onClick={() => togglePlan(pl.id)}
                        className={`px-2.5 py-1 rounded-lg border text-[11px] transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                          active
                            ? 'bg-indigo-600 text-white border-indigo-500 font-bold'
                            : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        <span>
                          {pl.name} · {pl.serviceName}
                        </span>
                        {pl.priceToman > 0 && (
                          <span className="font-mono text-[10px] opacity-85 tabular-nums">
                            ({formatNumber(pl.priceToman)} ت)
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Expiry Selector */}
          <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 space-y-2">
            <label className="block text-slate-200 font-semibold text-xs">زمان انقضای خودکار کد تخفیف (اختیاری):</label>
            <div className="flex flex-wrap gap-1.5">
              {([
                { id: 'none', label: 'بدون انقضا' },
                { id: '6h', label: '۶ ساعت' },
                { id: '12h', label: '۱۲ ساعت' },
                { id: '24h', label: '۱ روز' },
                { id: '72h', label: '۳ روز' },
                { id: '168h', label: '۷ روز' },
                { id: 'custom', label: 'تاریخ دلخواه' }
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setExpiryPreset(opt.id)}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] cursor-pointer transition-colors ${
                    expiryPreset === opt.id
                      ? 'bg-amber-600/90 text-white border-amber-500 font-bold'
                      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
            {expiryPreset === 'custom' && (
              <input
                type="datetime-local"
                value={customExpiresAt}
                onChange={(e) => setCustomExpiresAt(e.target.value)}
                className="w-full sm:w-auto px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white text-xs font-mono"
                dir="ltr"
              />
            )}
          </div>

          {/* Live Discounted Price Preview */}
          {(() => {
            const previewPlans =
              selectedPlanIds.length > 0
                ? availablePlans.filter((pl) => selectedPlanIds.includes(pl.id))
                : availablePlans;
            const validPct = Math.min(100, Math.max(0, Number(percent) || 0));
            if (previewPlans.length === 0 || validPct <= 0) return null;
            return (
              <div className="p-3.5 rounded-xl bg-teal-950/20 border border-teal-500/30 space-y-2">
                <div className="text-[11px] font-bold text-teal-300 flex items-center justify-between gap-2">
                  <span>پیش‌نمایش قیمت سرویس‌ها با اعمال تخفیف ({validPct}٪):</span>
                  <span className="font-mono text-[10px] text-slate-400">{previewPlans.length} تعرفه مشمول (≥ ۲۰۰٬۰۰۰ تومان)</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-36 overflow-y-auto text-[11px]">
                  {previewPlans.map((pl) => {
                    const discounted = Math.max(0, Math.round(pl.priceToman * (1 - validPct / 100)));
                    return (
                      <div
                        key={pl.id}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-950/80 border border-slate-800 flex items-center justify-between gap-2"
                      >
                        <span className="text-slate-300 truncate">{pl.serviceName} · {pl.name}</span>
                        <span className="font-mono tabular-nums shrink-0 flex items-center gap-1.5">
                          <span className="text-slate-500 line-through">{formatNumber(pl.priceToman)}</span>
                          <span className="text-emerald-300 font-bold">{formatNumber(discounted)} ت</span>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {/* Note */}
          <div>
            <label className="block text-slate-300 font-semibold mb-1">پیام دوستانه یا توضیح ارسالی (اختیاری):</label>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="مثلاً: تخفیف ویژه خرید بعدی به پاس اعتماد شما ❤️"
              className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Live Telegram PM Preview */}
          <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>پیش‌نمایش دقیق پیام ارسالی در ربات تلگرام:</span>
              <span>
                {selectedServiceNames.length === 0 && selectedPlanNames.length === 0
                  ? 'بدون نمایش نام سرویس و تعرفه'
                  : 'همراه با سرویس/تعرفه انتخاب‌شده'}
              </span>
            </div>
            <pre className="whitespace-pre-wrap font-sans text-xs text-slate-200 leading-relaxed bg-slate-900/70 p-3 rounded-lg border border-slate-800">
              {previewText}
            </pre>
          </div>

          {/* Telegram Delivery Toggle */}
          {discountMode === 'global' ? (
            <label className="flex items-center justify-between p-3 rounded-xl bg-indigo-500/10 border border-indigo-500/30 cursor-pointer">
              <span className="text-indigo-200 font-semibold flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-indigo-400" />
                <span>ارسال همگانی فوری به تمام کاربران فعال ربات بلافاصله پس از ثبت</span>
              </span>
              <input
                type="checkbox"
                checked={broadcastToAllUsers}
                onChange={(e) => setBroadcastToAllUsers(e.target.checked)}
                className="w-4 h-4 rounded text-indigo-500 bg-slate-800 border-slate-700 cursor-pointer"
              />
            </label>
          ) : (
            Boolean(targetUserId.trim()) && (
              <label className="flex items-center justify-between p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 cursor-pointer">
                <span className="text-emerald-200 font-semibold flex items-center gap-2">
                  <Send className="w-4 h-4 text-emerald-400" />
                  <span>ارسال خودکار کد تخفیف به ربات تلگرام کاربر بلافاصله پس از ثبت</span>
                </span>
                <input
                  type="checkbox"
                  checked={sendToTelegram}
                  onChange={(e) => setSendToTelegram(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 bg-slate-800 border-slate-700 cursor-pointer"
                />
              </label>
            )
          )}

          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {submitting
                  ? 'در حال ثبت...'
                  : discountMode === 'global' && broadcastToAllUsers
                    ? 'ثبت و ارسال همگانی در تلگرام'
                    : discountMode === 'targeted' && sendToTelegram && targetUserId.trim()
                      ? 'ساخت و ارسال به تلگرام'
                      : 'ثبت کد تخفیف'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
