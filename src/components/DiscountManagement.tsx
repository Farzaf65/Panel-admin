import React, { useMemo, useState } from 'react';
import {
  Tag,
  Plus,
  Trash2,
  Send,
  Power,
  CheckCircle2,
  AlertTriangle,
  User as UserIcon,
  Layers,
  Copy,
  Megaphone,
  RotateCcw,
  Clock
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatNumber } from '../utils/currency';
import { SendDiscountModal } from './SendDiscountModal';

export const DiscountManagement: React.FC = () => {
  const {
    discounts,
    users,
    toggleDiscountActive,
    sendDiscountToTelegram,
    broadcastDiscountToTelegram,
    resendDiscountMissed,
    deleteDiscount
  } = useStore();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalInitialMode, setModalInitialMode] = useState<'targeted' | 'global'>('targeted');
  const [filterTab, setFilterTab] = useState<'ALL' | 'ACTIVE' | 'GLOBAL' | 'TARGETED' | 'USED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const showNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 6000);
  };

  const userNameMap = useMemo(() => {
    const map = new Map<number, string>();
    users.forEach((u) => {
      const full = `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'کاربر';
      map.set(Number(u.id), u.username ? `${full} (@${u.username.replace(/^@/, '')})` : full);
    });
    return map;
  }, [users]);

  const isDiscountExhausted = (d: (typeof discounts)[number]) => {
    const isOncePerUser = d.usageMode === 'once_per_user';
    const maxU = Number(d.maxUsageCount ?? (isOncePerUser ? 0 : 1));
    if (isOncePerUser && maxU === 0) return false;
    return maxU > 0 && Number(d.usedCount || 0) >= maxU;
  };

  const filteredDiscounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return discounts.filter((d) => {
      const isExhausted = isDiscountExhausted(d);
      const isEffectiveActive = Boolean(d.isActive) && !isExhausted;
      const isGlobal = !d.assignedToUserId;
      if (filterTab === 'ACTIVE' && !isEffectiveActive) return false;
      if (filterTab === 'USED' && !isExhausted && d.isActive) return false;
      if (filterTab === 'TARGETED' && isGlobal) return false;
      if (filterTab === 'GLOBAL' && !isGlobal) return false;

      if (q) {
        const hitCode = (d.code || '').toLowerCase().includes(q);
        const hitUid = String(d.assignedToUserId || '').includes(q);
        const hitUserName = (d.assignedToUserId ? userNameMap.get(Number(d.assignedToUserId)) || '' : '')
          .toLowerCase()
          .includes(q);
        const hitSvc = (d.allowedServiceNames || []).join(' ').toLowerCase().includes(q);
        const hitPlan = (d.allowedPlanNames || []).join(' ').toLowerCase().includes(q);
        if (!hitCode && !hitUid && !hitUserName && !hitSvc && !hitPlan) return false;
      }
      return true;
    });
  }, [discounts, filterTab, searchQuery, userNameMap]);

  const activeCount = discounts.filter((d) => Boolean(d.isActive) && !isDiscountExhausted(d)).length;
  const globalCount = discounts.filter((d) => !d.assignedToUserId).length;
  const targetedCount = discounts.filter((d) => Boolean(d.assignedToUserId)).length;

  const handleCopyCode = (id: string, code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const openCreateModal = (mode: 'targeted' | 'global') => {
    setModalInitialMode(mode);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Tag className="w-5 h-5 text-teal-400" />
            <span>مدیریت کدهای تخفیف همگانی و اختصاصی</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            تعریف تخفیف کلی با متن دلخواه و تعرفه‌های انتخابی یا کد تخفیف دوستانه برای خریداران
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => openCreateModal('global')}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Megaphone className="w-4 h-4" />
            <span>تعریف تخفیف همگانی</span>
          </button>
          <button
            type="button"
            onClick={() => openCreateModal('targeted')}
            className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>کد اختصاصی کاربر</span>
          </button>
        </div>
      </div>

      {/* Notice */}
      {notice && (() => {
        const isErr = notice.trim().startsWith('⚠️');
        return (
          <div
            className={`p-3.5 rounded-xl border text-xs flex items-center justify-between gap-2 ${
              isErr
                ? 'bg-rose-950/60 border-rose-500/40 text-rose-200'
                : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {isErr ? (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-slate-400 hover:text-white cursor-pointer"
            >
              ✕
            </button>
          </div>
        );
      })()}

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">کل کدهای تخفیف</div>
          <div className="text-lg font-bold text-white font-mono tabular-nums mt-1">
            {formatNumber(discounts.length)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">کدهای فعال</div>
          <div className="text-lg font-bold text-emerald-400 font-mono tabular-nums mt-1">
            {formatNumber(activeCount)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">تخفیف‌های کلی / همگانی</div>
          <div className="text-lg font-bold text-indigo-400 font-mono tabular-nums mt-1">
            {formatNumber(globalCount)}
          </div>
        </div>
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800">
          <div className="text-slate-400 text-[11px]">کدهای اختصاصی کاربر</div>
          <div className="text-lg font-bold text-cyan-400 font-mono tabular-nums mt-1">
            {formatNumber(targetedCount)}
          </div>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="bg-slate-900 p-3.5 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          {([
            { id: 'ALL', label: `همه (${discounts.length})` },
            { id: 'ACTIVE', label: `فعال (${activeCount})` },
            { id: 'GLOBAL', label: `همگانی (${globalCount})` },
            { id: 'TARGETED', label: `اختصاصی (${targetedCount})` },
            { id: 'USED', label: 'پایان‌یافته / غیرفعال' }
          ] as const).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id)}
              className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                filterTab === tab.id
                  ? 'bg-teal-600 text-white'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="جستجوی کد، آیدی کاربر یا نام سرویس..."
          className="w-full sm:w-64 px-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-teal-500"
        />
      </div>

      {/* Discounts Grid */}
      {filteredDiscounts.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
          کد تخفیفی مطابق فیلتر انتخاب‌شده یافت نشد. برای تعریف تخفیف همگانی یا کد اختصاصی از دکمه‌های بالا استفاده کنید.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredDiscounts.map((d) => {
            const isOncePerUser = d.usageMode === 'once_per_user';
            const maxU = Number(d.maxUsageCount ?? (isOncePerUser ? 0 : 1));
            const isSingleUse = !isOncePerUser && maxU === 1;
            const isExhausted = isDiscountExhausted(d);
            const hasServiceScope = Array.isArray(d.allowedServiceNames) && d.allowedServiceNames.length > 0;
            const hasPlanScope = Array.isArray(d.allowedPlanNames) && d.allowedPlanNames.length > 0;
            const targetUserName = d.assignedToUserId ? userNameMap.get(Number(d.assignedToUserId)) : undefined;

            return (
              <div
                key={d.id}
                className={`bg-slate-900 p-5 rounded-2xl border flex flex-col justify-between space-y-3 ${
                  isExhausted
                    ? 'border-slate-800/80 opacity-80'
                    : d.isActive
                    ? 'border-slate-800'
                    : 'border-rose-500/30'
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-base font-bold font-mono text-teal-400 truncate">
                        {d.code}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopyCode(d.id, d.code)}
                        title="کپی کد"
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer shrink-0"
                      >
                        {copiedId === d.id ? (
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/25 text-[11px] font-bold font-mono tabular-nums">
                        {d.percent}٪ تخفیف
                      </span>
                    </div>
                  </div>

                  <div className="text-xs text-slate-300 space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">نحوه و آمار مصرف:</span>
                      <span className="font-mono tabular-nums text-slate-200">
                        {isOncePerUser
                          ? maxU === 0
                            ? `هر کاربر ۱ بار · مصرف: ${formatNumber(d.usedCount || 0)}`
                            : `هر کاربر ۱ بار · ${formatNumber(d.usedCount || 0)} از ${formatNumber(maxU)}`
                          : isSingleUse
                            ? `یکبار مصرف · ${d.usedCount} از ۱`
                            : `${d.usedCount} از ${maxU}`}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-slate-400">وضعیت:</span>
                      <span
                        className={`font-bold ${
                          isExhausted
                            ? 'text-amber-300'
                            : d.isActive
                            ? 'text-emerald-400'
                            : 'text-rose-400'
                        }`}
                      >
                        {isExhausted ? 'مصرف کامل شد' : d.isActive ? 'فعال' : 'غیرفعال'}
                      </span>
                    </div>

                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1 text-[11px]">
                      <div className="flex items-center gap-1.5 text-cyan-300">
                        {d.assignedToUserId ? (
                          <>
                            <UserIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              مختص کاربر: <span className="font-bold text-white">{targetUserName || 'کاربر'}</span>{' '}
                              <span className="font-mono text-slate-400">(ID: {d.assignedToUserId})</span>
                            </span>
                          </>
                        ) : (
                          <>
                            <Megaphone className="w-3.5 h-3.5 shrink-0 text-indigo-400" />
                            <span className="text-indigo-200 font-semibold">
                              همگانی (هر کاربر ۱ بار)
                              {typeof d.broadcastSentCount === 'number' && d.broadcastSentCount > 0
                                ? ` · ارسال‌شده به ${formatNumber(d.broadcastSentCount)} نفر`
                                : ''}
                            </span>
                          </>
                        )}
                      </div>

                      <div className="flex items-start gap-1.5 text-slate-300">
                        <Layers className="w-3.5 h-3.5 shrink-0 mt-0.5 text-teal-400" />
                        {hasServiceScope || hasPlanScope ? (
                          <div className="space-y-0.5">
                            {hasServiceScope && (
                              <div>سرویس مجاز: {d.allowedServiceNames!.join('، ')}</div>
                            )}
                            {hasPlanScope && (
                              <div>تعرفه مجاز: {d.allowedPlanNames!.join('، ')}</div>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">محدوده: تمام سرویس‌ها و تعرفه‌ها</span>
                        )}
                      </div>
                    </div>

                    {d.expiresAt && (
                      <div className="flex items-center justify-between text-[10px] px-2.5 py-1.5 rounded-lg bg-amber-950/25 border border-amber-500/25 text-amber-200">
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3 text-amber-400" />
                          <span>{Date.parse(d.expiresAt) <= Date.now() ? 'منقضی و پاکسازی‌شده' : 'تاریخ انقضا:'}</span>
                        </span>
                        <span className="font-mono" dir="ltr">
                          {new Date(d.expiresAt).toLocaleString('fa-IR', { month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    )}

                    {!d.assignedToUserId && d.deliveryReport && (
                      <div className="p-2.5 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1.5 text-[10px]">
                        <div className="font-bold text-slate-300">گزارش ارسال کد تخفیف:</div>
                        <div className="grid grid-cols-4 gap-1 text-center font-mono tabular-nums">
                          <div className="p-1 rounded bg-slate-900 text-slate-300">
                            <div className="text-[9px] text-slate-500 font-sans">کل هدف</div>
                            <div className="font-bold">{formatNumber(d.deliveryReport.targetTotal || 0)}</div>
                          </div>
                          <div className="p-1 rounded bg-emerald-950/40 text-emerald-300">
                            <div className="text-[9px] text-emerald-400/80 font-sans">موفق</div>
                            <div className="font-bold">{formatNumber(d.deliveryReport.sentUserIds?.length || 0)}</div>
                          </div>
                          <div className="p-1 rounded bg-rose-950/40 text-rose-300">
                            <div className="text-[9px] text-rose-400/80 font-sans">خطا</div>
                            <div className="font-bold">{formatNumber(d.deliveryReport.failedRecipients?.length || 0)}</div>
                          </div>
                          <div className="p-1 rounded bg-amber-950/40 text-amber-300">
                            <div className="text-[9px] text-amber-400/80 font-sans">ارسال‌نشده</div>
                            <div className="font-bold">{formatNumber(d.deliveryReport.missedUserIds?.length || 0)}</div>
                          </div>
                        </div>
                      </div>
                    )}

                    {d.note && (
                      <div className="text-[11px] text-slate-400 leading-relaxed">
                        یادداشت: {d.note}
                      </div>
                    )}
                  </div>
                </div>

                <div className="border-t border-slate-800 pt-3 flex items-center justify-between gap-2 text-xs">
                  <span className="text-[10px] text-slate-500 font-mono">
                    {d.createdAt.substring(0, 10)}
                  </span>

                  <div className="flex items-center gap-1.5">
                    {d.assignedToUserId && !isExhausted ? (
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={async () => {
                          setBusyId(d.id);
                          const res = await sendDiscountToTelegram(d.id, d.assignedToUserId);
                          setBusyId(null);
                          if (res.success) {
                            showNotice(`✅ کد تخفیف «${d.code}» به تلگرام کاربر ${d.assignedToUserId} ارسال شد.`);
                          } else {
                            showNotice(`⚠️ ${res.error || 'خطا در ارسال به تلگرام'}`);
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg bg-cyan-600/20 hover:bg-cyan-600/35 text-cyan-300 border border-cyan-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                        title="ارسال / ارسال مجدد پیام کد تخفیف در تلگرام کاربر"
                      >
                        <Send className="w-3 h-3" />
                        <span>{d.lastSentToTelegramAt ? 'ارسال مجدد' : 'ارسال تلگرام'}</span>
                      </button>
                    ) : (
                      !d.assignedToUserId &&
                      !isExhausted &&
                      d.isActive && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {d.deliveryReport && ((d.deliveryReport.failedRecipients?.length || 0) > 0 || (d.deliveryReport.missedUserIds?.length || 0) > 0) && (
                            <button
                              type="button"
                              disabled={busyId === d.id}
                              onClick={async () => {
                                setBusyId(d.id);
                                const res = await resendDiscountMissed(d.id);
                                setBusyId(null);
                                if (res.success) {
                                  showNotice(
                                    res.message || `✅ ارسال مجدد به جامانده‌های «${d.code}» انجام شد (موفق: ${formatNumber(res.resentCount || 0)} | خطا: ${formatNumber(res.failedCount || 0)}).`
                                  );
                                } else {
                                  showNotice(`⚠️ ${res.error || 'خطا در ارسال مجدد به جامانده‌ها'}`);
                                }
                              }}
                              className="px-2.5 py-1 rounded-lg bg-amber-600/20 hover:bg-amber-600/35 text-amber-200 border border-amber-500/35 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                              title="ارسال مجدد فقط برای کاربران جامانده یا دارای خطا"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>ارسال مجدد به جامانده‌ها</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={busyId === d.id}
                            onClick={async () => {
                              setBusyId(d.id);
                              const res = await broadcastDiscountToTelegram(d.id);
                              setBusyId(null);
                              if (res.success) {
                                showNotice(
                                  `✅ کد همگانی «${d.code}» به ${formatNumber(res.sentCount || 0)} کاربر فعال در ربات ارسال شد.`
                                );
                              } else {
                                showNotice(`⚠️ ${res.error || 'خطا در ارسال همگانی'}`);
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-300 border border-indigo-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            title="ارسال این کد تخفیف به تمام کاربران فعال ربات تلگرام"
                          >
                            <Megaphone className="w-3 h-3" />
                            <span>{d.lastBroadcastAt ? 'ارسال همگانی مجدد' : 'ارسال همگانی به ربات'}</span>
                          </button>
                        </div>
                      )
                    )}

                    {!isExhausted && (
                      <button
                        type="button"
                        disabled={busyId === d.id}
                        onClick={async () => {
                          setBusyId(d.id);
                          const res = await toggleDiscountActive(d.id, !d.isActive);
                          setBusyId(null);
                          if (!res.success) {
                            showNotice(`⚠️ ${res.error || 'خطا در تغییر وضعیت کد'}`);
                          }
                        }}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          d.isActive
                            ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25 hover:bg-emerald-500/20'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                        title={d.isActive ? 'غیرفعال کردن کد' : 'فعال کردن کد'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => deleteDiscount(d.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      title="حذف کد"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <SendDiscountModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialMode={modalInitialMode}
        onSent={(msg) => showNotice(msg)}
      />
    </div>
  );
};
