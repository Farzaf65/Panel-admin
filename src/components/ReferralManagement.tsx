import React, { useEffect, useMemo, useState } from 'react';
import {
  Gift,
  Save,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  Plus,
  Minus,
  Award,
  Users,
  ShoppingBag,
  ArrowDownUp,
  Search,
  Sliders,
  Power
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ReferralEligibleServiceInfo, ReferralRewardTier, ReferralSettings, User } from '../types';
import { formatNumber } from '../utils/currency';

const FALLBACK_REFERRAL_SERVICES: Array<{ serviceId: string; title: string; category: ReferralRewardTier['serviceCategory'] }> = [
  { serviceId: 'srv_wireguard', title: 'WireGuard (نامحدود)', category: 'wireguard' },
  { serviceId: 'srv_wireguard_volume', title: 'WireGuard (حجمی)', category: 'wireguard' },
  { serviceId: 'srv_wg_dns', title: 'WireGuard معمولی (WG + DNS)', category: 'wireguard' },
  { serviceId: 'srv_amneziawg', title: 'AmneziaWG', category: 'wireguard' },
  { serviceId: 'srv_openvpn', title: 'OpenVPN', category: 'openvpn' },
  { serviceId: 'srv_dns', title: 'DNS گیمینگ', category: 'dns' }
];

const CATEGORY_LABELS: Record<ReferralRewardTier['serviceCategory'], string> = {
  openvpn: 'OpenVPN',
  wireguard: 'سرویس‌های WireGuard فعال (نامحدود / حجمی / WG+DNS / AmneziaWG)',
  dns: 'DNS گیمینگ'
};

export const ReferralManagement: React.FC = () => {
  const {
    users,
    orders,
    referralSettings,
    referralEligibleServices,
    referralTransactions,
    referralValidPairs,
    referralGiftOrders,
    refreshReferrals,
    updateReferralSettings,
    adjustUserReferralPoints
  } = useStore();

  const [draft, setDraft] = useState<ReferralSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [switchSavingId, setSwitchSavingId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [userSearch, setUserSearch] = useState('');

  const [adjustModalUser, setAdjustModalUser] = useState<User | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(1);
  const [adjustReason, setAdjustReason] = useState<string>('');
  const [adjustSaving, setAdjustSaving] = useState(false);

  useEffect(() => {
    refreshReferrals();
  }, []);

  useEffect(() => {
    if (referralSettings) {
      setDraft({
        ...referralSettings,
        independentMode: referralSettings.independentMode !== false,
        serviceSwitches: { ...(referralSettings.serviceSwitches || {}) },
        tiers: (referralSettings.tiers || []).map((t) => ({ ...t }))
      });
    }
  }, [referralSettings]);

  const showNotice = (type: 'success' | 'error', text: string) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await refreshReferrals();
    setRefreshing(false);
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    setSaving(true);
    const res = await updateReferralSettings(draft);
    setSaving(false);
    if (res.success) {
      showNotice('success', 'تنظیمات معرفی دوستان، امتیاز خرید و تعرفه‌های هدیه با موفقیت ذخیره شد.');
    } else {
      showNotice('error', res.error || 'خطا در ذخیره تنظیمات');
    }
  };

  const updateTier = (tierId: string, patch: Partial<ReferralRewardTier>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        tiers: prev.tiers.map((t) => (t.id === tierId ? { ...t, ...patch } : t))
      };
    });
  };

  const serviceSwitchItems: ReferralEligibleServiceInfo[] = useMemo(() => {
    const baseList =
      referralEligibleServices.length > 0
        ? referralEligibleServices
        : FALLBACK_REFERRAL_SERVICES.map((s) => ({
            ...s,
            shopEnabled: true,
            referralEnabled: true
          }));
    const map = draft?.serviceSwitches || {};
    return baseList.map((item) => ({
      ...item,
      referralEnabled: map[item.serviceId] !== undefined ? Boolean(map[item.serviceId]) : item.referralEnabled
    }));
  }, [referralEligibleServices, draft?.serviceSwitches]);

  const handleToggleIndependentMode = async (enabled: boolean) => {
    if (!draft || switchSavingId) return;
    const nextDraft: ReferralSettings = {
      ...draft,
      independentMode: enabled
    };
    setDraft(nextDraft);
    setSwitchSavingId('__independent__');
    const res = await updateReferralSettings(nextDraft);
    setSwitchSavingId(null);
    if (res.success) {
      showNotice(
        'success',
        enabled
          ? 'معرفی دوستان در حالت کاملاً مستقل فعال شد (مستقل از سوئیچ‌های فروشگاه).'
          : 'معرفی دوستان به سوئیچ‌های اصلی فروشگاه متصل شد.'
      );
    } else {
      showNotice('error', res.error || 'خطا در تغییر حالت استقلال معرفی دوستان');
    }
  };

  const handleToggleReferralService = async (serviceId: string, title: string, nextVal: boolean) => {
    if (!draft || switchSavingId) return;
    const nextSwitches = {
      ...(draft.serviceSwitches || {}),
      [serviceId]: nextVal
    };
    const nextDraft: ReferralSettings = {
      ...draft,
      serviceSwitches: nextSwitches
    };
    setDraft(nextDraft);
    setSwitchSavingId(serviceId);
    const res = await updateReferralSettings(nextDraft);
    setSwitchSavingId(null);
    if (res.success) {
      showNotice(
        'success',
        `سرویس «${title}» در بخش معرفی دوستان ${nextVal ? 'فعال' : 'غیرفعال'} شد.`
      );
    } else {
      showNotice('error', res.error || 'خطا در تغییر وضعیت سرویس');
    }
  };

  const stats = useMemo(() => {
    const totalInvites = users.reduce((sum, u) => sum + Math.max(0, Number(u.referralCount || 0)), 0);
    const totalCurrentPoints = users.reduce((sum, u) => sum + Math.max(0, Number(u.referralPoints || 0)), 0);
    const totalPurchasePoints = users.reduce((sum, u) => sum + Math.max(0, Number(u.purchasePointsCount || 0)), 0);
    const totalReferredPurchases = referralValidPairs.reduce((sum, p) => sum + Math.max(0, Number(p.successfulOrdersCount || 0)), 0);
    const totalGiftOrders = Math.max(
      referralGiftOrders.length,
      orders.filter((o) => Boolean(o.isReferralGift) || String(o.orderNumber || '').startsWith('REF-')).length
    );
    return { totalInvites, totalCurrentPoints, totalPurchasePoints, totalReferredPurchases, totalGiftOrders };
  }, [users, orders, referralValidPairs, referralGiftOrders]);

  const sortedUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    return [...users]
      .filter((u) => {
        if (!q) return true;
        return (
          `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes(q) ||
          (u.username || '').toLowerCase().includes(q) ||
          String(u.id).includes(q)
        );
      })
      .sort((a, b) => {
        const ptsDiff = Number(b.referralPoints || 0) - Number(a.referralPoints || 0);
        if (ptsDiff !== 0) return ptsDiff;
        return Number(b.referralCount || 0) - Number(a.referralCount || 0);
      })
      .slice(0, 60);
  }, [users, userSearch]);

  const handleConfirmAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalUser || !adjustDelta) return;
    setAdjustSaving(true);
    const res = await adjustUserReferralPoints({
      telegramId: Number(adjustModalUser.id),
      deltaPoints: Math.round(Number(adjustDelta)),
      description:
        adjustReason.trim() ||
        (adjustDelta > 0 ? `افزایش ${adjustDelta} امتیاز توسط مدیر` : `کسر ${Math.abs(adjustDelta)} امتیاز توسط مدیر`)
    });
    setAdjustSaving(false);
    if (res.success) {
      showNotice(
        'success',
        `امتیاز ${adjustModalUser.firstName} به ${formatNumber(res.referralPoints ?? 0)} امتیاز به‌روزرسانی شد.`
      );
      setAdjustModalUser(null);
      setAdjustReason('');
      setAdjustDelta(1);
    } else {
      showNotice('error', res.error || 'خطا در تغییر امتیاز کاربر');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Gift className="w-5 h-5 text-amber-400" />
            <span>مدیریت معرفی دوستان، امتیاز خرید و سرویس‌های هدیه</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            تنظیم امتیاز هر زیرمجموعه و هر خرید سرویس، کسر سیستمی امتیاز هنگام دریافت هدیه و مدیریت امتیاز کاربران
          </p>
        </div>

        <button
          type="button"
          onClick={handleRefresh}
          disabled={refreshing}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          <span>بروزرسانی آمار</span>
        </button>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            notice.type === 'error'
              ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
              : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
          }`}
        >
          <div className="flex items-center gap-2">
            {notice.type === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
            ) : (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span>{notice.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 text-xs">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-cyan-400" />
            <span>کل زیرمجموعه‌های ثبت‌شده</span>
          </div>
          <div className="text-lg font-bold text-white font-mono tabular-nums mt-1">
            {formatNumber(stats.totalInvites)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-teal-400" />
            <span>خریدهای موفق زیرمجموعه‌ها</span>
          </div>
          <div className="text-lg font-bold text-teal-400 font-mono tabular-nums mt-1">
            {formatNumber(stats.totalReferredPurchases)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-amber-400" />
            <span>جمع امتیاز فعلی کاربران</span>
          </div>
          <div className="text-lg font-bold text-amber-400 font-mono tabular-nums mt-1">
            {formatNumber(stats.totalCurrentPoints)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <ShoppingBag className="w-3.5 h-3.5 text-emerald-400" />
            <span>امتیاز خریدهای موفق</span>
          </div>
          <div className="text-lg font-bold text-emerald-400 font-mono tabular-nums mt-1">
            {formatNumber(stats.totalPurchasePoints)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px] flex items-center gap-1.5">
            <Gift className="w-3.5 h-3.5 text-indigo-400" />
            <span>سرویس‌های هدیه تحویل‌شده</span>
          </div>
          <div className="text-lg font-bold text-indigo-400 font-mono tabular-nums mt-1">
            {formatNumber(stats.totalGiftOrders)}
          </div>
        </div>
      </div>

      {/* Rules + Reward Tiers Editor */}
      {draft && (
        <form onSubmit={handleSaveSettings} className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-5 text-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-white">قوانین امتیازدهی و تعرفه‌های هدیه در ربات</h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                امتیاز پس از دریافت سرویس هدیه به‌صورت خودکار و سیستمی کسر می‌شود (بده‌بستان دقیق بدون امکان دریافت تکراری با امتیاز قبلی)
              </p>
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={draft.isEnabled}
                onChange={(e) => setDraft({ ...draft, isEnabled: e.target.checked })}
                className="w-4 h-4 rounded text-teal-500 bg-slate-800 border-slate-700 cursor-pointer"
              />
              <span className="font-bold text-white">
                {draft.isEnabled ? 'سیستم زیرمجموعه‌گیری فعال' : 'سیستم زیرمجموعه‌گیری غیرفعال'}
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                امتیاز هر دعوت کاربر جدید (زیرمجموعه):
              </label>
              <input
                type="number"
                min={0}
                value={draft.pointsPerReferral}
                onChange={(e) =>
                  setDraft({ ...draft, pointsPerReferral: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                امتیاز به ازای هر خرید موفق زیرمجموعه (به معرف):
              </label>
              <input
                type="number"
                min={0}
                value={draft.pointsPerPurchase}
                onChange={(e) =>
                  setDraft({ ...draft, pointsPerPurchase: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono tabular-nums focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">
                متن توضیح بالای منوی معرفی دوستان (اختیاری):
              </label>
              <input
                type="text"
                value={draft.descriptionText || ''}
                onChange={(e) => setDraft({ ...draft, descriptionText: e.target.value })}
                placeholder="مثلاً: دوستانت را دعوت کن و سرویس گیمینگ رایگان بگیر!"
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* Independent Referral Service Switches */}
          <div className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
              <div>
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-teal-400" />
                  <span>سوئیچ‌های مستقل سرویس‌های معرفی دوستان</span>
                </h4>
                <p className="text-[11px] text-slate-400 mt-1">
                  هر سرویس را به صورت جداگانه برای دریافت هدیه در معرفی دوستان فعال یا غیرفعال کنید (بدون تأثیر روی بخش خرید فروشگاه).
                </p>
              </div>
              <button
                type="button"
                disabled={switchSavingId === '__independent__'}
                onClick={() => handleToggleIndependentMode(draft.independentMode === false)}
                className={`px-3.5 py-2 rounded-xl border text-[11px] font-bold flex items-center gap-2 cursor-pointer shrink-0 transition-colors ${
                  draft.independentMode !== false
                    ? 'bg-teal-600/20 border-teal-500/50 text-teal-300 hover:bg-teal-600/30'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                <span>
                  {draft.independentMode !== false
                    ? 'عملکرد مستقل از فروشگاه: روشن'
                    : 'عملکرد مستقل از فروشگاه: خاموش'}
                </span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {serviceSwitchItems.map((srv) => {
                const isOn = srv.referralEnabled;
                const isBusy = switchSavingId === srv.serviceId;
                return (
                  <div
                    key={srv.serviceId}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      isOn
                        ? 'bg-slate-900 border-teal-500/35'
                        : 'bg-slate-900/50 border-slate-800 opacity-85'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-white truncate">{srv.title}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        {isOn ? 'فعال در معرفی دوستان' : 'غیرفعال در معرفی دوستان'}
                        {' · '}
                        {srv.shopEnabled ? 'فروشگاه: فعال' : 'فروشگاه: غیرفعال'}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={Boolean(switchSavingId)}
                      onClick={() => handleToggleReferralService(srv.serviceId, srv.title, !isOn)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer shrink-0 transition-colors disabled:opacity-50 ${
                        isOn
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                      }`}
                    >
                      {isBusy ? '...' : isOn ? 'فعال' : 'غیرفعال'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Tiers per category */}
          <div className="space-y-4">
            {(['openvpn', 'wireguard', 'dns'] as const).map((cat) => {
              const catTiers = draft.tiers.filter((t) => t.serviceCategory === cat);
              return (
                <div key={cat} className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 space-y-3">
                  <div className="text-xs font-bold text-cyan-300">{CATEGORY_LABELS[cat]}</div>
                  <div className="space-y-2">
                    {catTiers.map((tier) => (
                      <div
                        key={tier.id}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-slate-900 p-2.5 rounded-xl border border-slate-800"
                      >
                        <label className="md:col-span-4 flex items-center gap-2 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={tier.enabled !== false}
                            onChange={(e) => updateTier(tier.id, { enabled: e.target.checked })}
                            className="w-4 h-4 rounded text-teal-500 bg-slate-800 border-slate-700 cursor-pointer"
                          />
                          <input
                            type="text"
                            value={tier.title}
                            onChange={(e) => updateTier(tier.id, { title: e.target.value })}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white text-[11px]"
                          />
                        </label>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-0.5">امتیاز موردنیاز</label>
                          <input
                            type="number"
                            min={1}
                            value={tier.pointsCost}
                            onChange={(e) =>
                              updateTier(tier.id, { pointsCost: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-amber-300 font-mono tabular-nums text-[11px]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-0.5">مدت (روز)</label>
                          <input
                            type="number"
                            min={1}
                            value={tier.durationDays}
                            onChange={(e) =>
                              updateTier(tier.id, { durationDays: Math.max(1, Number(e.target.value) || 1) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums text-[11px]"
                          />
                        </div>

                        <div className="md:col-span-2">
                          <label className="block text-[10px] text-slate-400 mb-0.5">حجم (GB)</label>
                          <input
                            type="number"
                            min={0}
                            disabled={tier.isUnlimited}
                            value={tier.isUnlimited ? 0 : tier.trafficGB}
                            onChange={(e) =>
                              updateTier(tier.id, { trafficGB: Math.max(0, Number(e.target.value) || 0) })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-white font-mono tabular-nums text-[11px] disabled:opacity-50"
                          />
                        </div>

                        <label className="md:col-span-2 flex items-center gap-1.5 cursor-pointer pt-3 md:pt-0">
                          <input
                            type="checkbox"
                            checked={tier.isUnlimited}
                            onChange={(e) =>
                              updateTier(tier.id, {
                                isUnlimited: e.target.checked,
                                trafficGB: e.target.checked ? 0 : tier.trafficGB || 2
                              })
                            }
                            className="w-3.5 h-3.5 rounded text-indigo-500 bg-slate-800 border-slate-700 cursor-pointer"
                          />
                          <span className="text-[11px] text-slate-300">حجم نامحدود</span>
                        </label>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold flex items-center gap-2 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'در حال ذخیره...' : 'ذخیره قوانین و تعرفه‌های هدیه'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Users Points + Recent Ledger */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Users Table */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Award className="w-4 h-4 text-amber-400" />
              <span>امتیاز و زیرمجموعه‌های کاربران</span>
            </h3>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                placeholder="جستجوی کاربر یا آیدی..."
                className="pr-8 pl-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-white focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="overflow-x-auto max-h-96 overflow-y-auto">
            <table className="w-full text-right text-xs">
              <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 font-medium">کاربر</th>
                  <th className="py-2 font-medium">امتیاز فعلی</th>
                  <th className="py-2 font-medium">دعوت</th>
                  <th className="py-2 font-medium">خرید زیرمجموعه</th>
                  <th className="py-2 font-medium">امتیاز خرید</th>
                  <th className="py-2 font-medium">خرج‌شده</th>
                  <th className="py-2 font-medium text-left">تعدیل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {sortedUsers.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-800/30">
                    <td className="py-2.5">
                      <div className="font-semibold text-white">
                        {u.firstName} {u.lastName || ''}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                        {u.id}
                        {u.username ? ` · @${u.username.replace(/^@/, '')}` : ''}
                      </div>
                    </td>
                    <td className="py-2.5 font-mono tabular-nums font-bold text-amber-400">
                      {formatNumber(u.referralPoints || 0)}
                    </td>
                    <td className="py-2.5 font-mono tabular-nums text-cyan-300">
                      {formatNumber(u.referralCount || 0)}
                    </td>
                    <td className="py-2.5 font-mono tabular-nums text-teal-300">
                      {formatNumber(u.referredPurchaseCount || 0)}
                    </td>
                    <td className="py-2.5 font-mono tabular-nums text-emerald-300">
                      {formatNumber(u.purchasePointsCount || 0)}
                    </td>
                    <td className="py-2.5 font-mono tabular-nums text-slate-400">
                      {formatNumber(u.spentPointsCount || 0)}
                    </td>
                    <td className="py-2.5 text-left">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustModalUser(u);
                          setAdjustDelta(1);
                          setAdjustReason('');
                        }}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] cursor-pointer"
                      >
                        +/- امتیاز
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Point Transactions Ledger */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <ArrowDownUp className="w-4 h-4 text-teal-400" />
            <span>دفتر کل تراکنش‌های امتیاز (بده‌بستان سیستمی)</span>
          </h3>

          {referralTransactions.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              هنوز تراکنش امتیازی ثبت نشده است.
            </div>
          ) : (
            <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
              {referralTransactions.slice(0, 80).map((tx) => {
                const isPlus = tx.deltaPoints > 0;
                return (
                  <div
                    key={tx.id}
                    className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex items-start justify-between gap-3 text-xs"
                  >
                    <div className="space-y-0.5 min-w-0">
                      <div className="font-semibold text-white truncate">
                        {tx.customerName || `کاربر ${tx.telegramId}`}
                      </div>
                      <div className="text-[11px] text-slate-400">{tx.description}</div>
                      <div className="text-[10px] text-slate-500 font-mono tabular-nums">
                        {new Date(tx.createdAt).toLocaleString('fa-IR')} · مانده: {formatNumber(tx.balanceAfter)}
                      </div>
                    </div>
                    <span
                      className={`font-mono tabular-nums font-bold shrink-0 ${
                        isPlus ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                      dir="ltr"
                    >
                      {isPlus ? `+${tx.deltaPoints}` : tx.deltaPoints}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Valid Referrals + Claimed Gift Services History */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Valid Referrals List */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-400" />
              <span>فهرست دعوت‌های معتبر و خرید زیرمجموعه‌ها</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {formatNumber(referralValidPairs.length)} دعوت ثبت‌شده
            </span>
          </div>

          {referralValidPairs.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              هنوز زیرمجموعه معتبری ثبت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-right text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 font-medium">کاربر دعوت‌شده</th>
                    <th className="py-2 font-medium">معرف</th>
                    <th className="py-2 font-medium">خرید موفق</th>
                    <th className="py-2 font-medium">امتیاز خرید معرف</th>
                    <th className="py-2 font-medium">تاریخ عضویت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {referralValidPairs.slice(0, 100).map((pair) => (
                    <tr key={`${pair.referrerId}_${pair.inviteeId}`} className="hover:bg-slate-800/30">
                      <td className="py-2.5">
                        <div className="font-semibold text-white">{pair.inviteeName}</div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                          {pair.inviteeId}
                          {pair.inviteeUsername ? ` · @${pair.inviteeUsername.replace(/^@/, '')}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5">
                        <div className="text-slate-200">{pair.referrerName}</div>
                        <div className="text-[10px] text-slate-500 font-mono tabular-nums">{pair.referrerId}</div>
                      </td>
                      <td className="py-2.5 font-mono tabular-nums text-emerald-300 font-bold">
                        {formatNumber(pair.successfulOrdersCount)}
                      </td>
                      <td className="py-2.5 font-mono tabular-nums text-amber-300">
                        +{formatNumber(pair.bonusPointsAwardedToReferrer)}
                      </td>
                      <td className="py-2.5 text-[10px] text-slate-400 font-mono tabular-nums">
                        {pair.joinedAt ? new Date(pair.joinedAt).toLocaleDateString('fa-IR') : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Claimed Gift Services History */}
        <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Gift className="w-4 h-4 text-indigo-400" />
              <span>تاریخچه سرویس‌های هدیه دریافت‌شده</span>
            </h3>
            <span className="text-[11px] text-slate-400 font-mono tabular-nums">
              {formatNumber(referralGiftOrders.length)} سرویس هدیه
            </span>
          </div>

          {referralGiftOrders.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-400">
              هنوز سرویس هدیه‌ای با امتیاز زیرمجموعه دریافت نشده است.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-96 overflow-y-auto">
              <table className="w-full text-right text-xs">
                <thead className="text-[11px] text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-2 font-medium">کد سفارش / کاربر</th>
                    <th className="py-2 font-medium">سرویس و تعرفه</th>
                    <th className="py-2 font-medium">امتیاز کسرشده</th>
                    <th className="py-2 font-medium">تاریخ دریافت</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {referralGiftOrders.slice(0, 100).map((gift) => (
                    <tr key={gift.id} className="hover:bg-slate-800/30">
                      <td className="py-2.5">
                        <div className="font-semibold text-white">{gift.customerName}</div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                          {gift.orderNumber} · {gift.telegramId}
                        </div>
                      </td>
                      <td className="py-2.5">
                        <div className="text-slate-200">{gift.serviceName}</div>
                        <div className="text-[10px] text-slate-400">
                          {gift.planName || 'هدیه'} {gift.serverName ? `· ${gift.serverName}` : ''}
                        </div>
                      </td>
                      <td className="py-2.5 font-mono tabular-nums font-bold text-rose-400" dir="ltr">
                        -{formatNumber(gift.referralPointsSpent)}
                      </td>
                      <td className="py-2.5 text-[10px] text-slate-400 font-mono tabular-nums">
                        {new Date(gift.createdAt).toLocaleString('fa-IR')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Adjust User Points Modal */}
      {adjustModalUser && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmAdjust}
            className="bg-slate-900 border border-slate-700 rounded-2xl w-full max-w-md p-5 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-sm font-bold text-white">
                تنظیم دستی امتیاز — {adjustModalUser.firstName} {adjustModalUser.lastName || ''}
              </h3>
              <span className="font-mono text-amber-400 tabular-nums">
                فعلی: {formatNumber(adjustModalUser.referralPoints || 0)}
              </span>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 font-semibold">مقدار تغییر امتیاز (مثبت یا منفی):</label>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setAdjustDelta((v) => v - 1)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <input
                  type="number"
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Number(e.target.value) || 0)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono tabular-nums text-center"
                  dir="ltr"
                  required
                />
                <button
                  type="button"
                  onClick={() => setAdjustDelta((v) => v + 1)}
                  className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-emerald-400 border border-slate-700 cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-slate-300 font-semibold">توضیح یا علت تغییر (اختیاری):</label>
              <input
                type="text"
                value={adjustReason}
                onChange={(e) => setAdjustReason(e.target.value)}
                placeholder="مثلاً: امتیاز تشویقی دستی"
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setAdjustModalUser(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="submit"
                disabled={adjustSaving || adjustDelta === 0}
                className="px-5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white font-bold cursor-pointer"
              >
                {adjustSaving ? 'در حال ثبت...' : 'اعمال تغییر امتیاز'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
