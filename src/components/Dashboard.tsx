import React from 'react';
import {
  TrendingUp,
  CreditCard,
  ShoppingBag,
  Users,
  Eye,
  EyeOff,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowUpRight,
  ShieldCheck,
  Server,
  Smartphone,
  Award,
  Send
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency, formatNumber } from '../utils/currency';
import { User } from '../types';
import { SendDiscountModal } from './SendDiscountModal';
import {
  countUniqueStartedUsers,
  getUserAssignedDiscounts,
  getUserPurchaseMilestone
} from '../utils/purchaseMilestones';

interface DashboardProps {
  onNavigate: (tab: any) => void;
  onOpenSimulator: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate, onOpenSimulator }) => {
  const {
    products,
    orders,
    walletTopupRequests,
    users,
    discounts,
    financialRecords,
    accountingData,
    settings,
    toggleProductView,
    toggleStoreOpen,
    currencyDisplay
  } = useStore();

  const [discountModalTarget, setDiscountModalTarget] = React.useState<{
    user: User;
    milestone: 1 | 2 | null;
  } | null>(null);
  const [discountNotice, setDiscountNotice] = React.useState<string | null>(null);

  // Financial calculations driven by real paid orders & accounting engine
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();

  // Exclude SOFT_DELETED and free-test orders from valid paid sales
  const validCompletedOrders = orders.filter(
    (o) => o.status === 'PAID_COMPLETED' && !o.isFreeTest && o.finalPriceToman > 0
  );
  const pendingOrders = orders.filter((o) => o.status === 'PENDING_APPROVAL');
  const pendingTopups = walletTopupRequests.filter((r) => r.status === 'PENDING');
  const totalPendingReviewsCount = pendingOrders.length + pendingTopups.length;

  const ledger = accountingData?.ledgerEntries || [];
  const pct = accountingData?.revenueCalculationPercent ?? 100;

  const todayRevenue = ledger.length > 0
    ? Math.round(
        (ledger
          .filter((e) => new Date(e.paymentDate).getTime() >= startOfToday)
          .reduce((sum, e) => sum + e.amountToman, 0) * pct) / 100
      )
    : validCompletedOrders
        .filter((o) => new Date(o.createdAt).getTime() >= startOfToday)
        .reduce((sum, o) => sum + o.finalPriceToman, 0);

  const weekRevenue = ledger.length > 0
    ? Math.round(
        (ledger
          .filter((e) => new Date(e.paymentDate).getTime() >= startOfWeek)
          .reduce((sum, e) => sum + e.amountToman, 0) * pct) / 100
      )
    : validCompletedOrders
        .filter((o) => new Date(o.createdAt).getTime() >= startOfWeek)
        .reduce((sum, o) => sum + o.finalPriceToman, 0);

  const monthRevenue =
    accountingData?.currentMonth?.calculatedRevenueToman ??
    validCompletedOrders.reduce((sum, o) => sum + o.finalPriceToman, 0);

  const totalRevenue =
    accountingData?.grandTotal?.calculatedRevenueToman ??
    validCompletedOrders.reduce((sum, o) => sum + o.finalPriceToman, 0);

  const successfulOrdersCount =
    accountingData?.grandTotal?.successfulOrdersCount ?? validCompletedOrders.length;

  const activeServicesCount = products.filter((p) => p.status === 'ACTIVE').length;
  const updatingServicesCount = products.filter((p) => p.status === 'UPDATING').length;
  const lockedServicesCount = products.filter((p) => p.status === 'LOCKED').length;

  // Unique /start users (deduplicated strictly by telegramId) & 1st/2nd purchase buyers
  const uniqueStartedUsersCount = React.useMemo(() => countUniqueStartedUsers(users), [users]);
  const milestoneBuyers = React.useMemo(() => {
    return users
      .map((u) => {
        const milestone = getUserPurchaseMilestone(orders, u);
        if (!milestone) return null;
        return {
          user: u,
          milestone,
          assignedDiscounts: getUserAssignedDiscounts(discounts, u.id)
        };
      })
      .filter((x): x is { user: User; milestone: 1 | 2; assignedDiscounts: typeof discounts } => Boolean(x))
      .sort((a, b) => {
        if (b.milestone !== a.milestone) return b.milestone - a.milestone;
        return new Date(b.user.lastActiveAt || 0).getTime() - new Date(a.user.lastActiveAt || 0).getTime();
      });
  }, [users, orders, discounts]);

  return (
    <div className="space-y-6">
      {discountNotice && (
        <div className="p-3.5 rounded-xl bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-xs flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{discountNotice}</span>
          </div>
          <button
            type="button"
            onClick={() => setDiscountNotice(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}
      {/* Top Banner / Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* VPS & Bot Status */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800/80 p-5 rounded-2xl border border-slate-700/60 shadow-sm flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 mb-1">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              اجرای ۲۴ ساعته روی VPS
            </div>
            <h3 className="text-base font-bold text-white">سرویس تلگرام پایدار</h3>
            <p className="text-xs text-slate-400 mt-1">
              موتور aiogram 3 در پس‌زمینه بدون وقفه فعال است
            </p>
          </div>
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <Server className="w-6 h-6" />
          </div>
        </div>

        {/* Product View Switch Quick Card */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800/80 p-5 rounded-2xl border border-slate-700/60 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1">
              سوئیچ مستقل مشاهده محصولات
            </div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              {settings.isProductViewEnabled ? (
                <span className="text-emerald-400 flex items-center gap-1">
                  <Eye className="w-4 h-4" /> فعال (قابل رویت)
                </span>
              ) : (
                <span className="text-rose-400 flex items-center gap-1">
                  <EyeOff className="w-4 h-4" /> مسدود (مخفی)
                </span>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-1">مستقل از باز یا بسته بودن ثبت سفارش</p>
          </div>
          <button
            onClick={toggleProductView}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              settings.isProductViewEnabled
                ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30 hover:bg-rose-500/30'
                : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 hover:bg-emerald-500/30'
            }`}
          >
            {settings.isProductViewEnabled ? 'غیرفعال‌سازی' : 'فعال‌سازی'}
          </button>
        </div>

        {/* Global Store Switch */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800/80 p-5 rounded-2xl border border-slate-700/60 shadow-sm flex items-center justify-between">
          <div>
            <div className="text-xs font-semibold text-slate-400 mb-1">
              وضعیت کلی فروشگاه
            </div>
            <h3 className="text-base font-bold text-white">
              {settings.isStoreOpen ? (
                <span className="text-cyan-400">فروشگاه باز 🟢</span>
              ) : (
                <span className="text-amber-400">فروشگاه بسته 🔒</span>
              )}
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              {settings.isStoreOpen ? 'ثبت سفارش برای کاربران فعال است' : 'ثبت سفارش موقتاً مسدود است'}
            </p>
          </div>
          <button
            onClick={toggleStoreOpen}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              settings.isStoreOpen
                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30 hover:bg-amber-500/30'
                : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 hover:bg-cyan-500/30'
            }`}
          >
            {settings.isStoreOpen ? 'بستن فروشگاه' : 'بازگشایی فروشگاه'}
          </button>
        </div>
      </div>

      {/* Clean Real-Data Info Notice */}
      {orders.length === 0 && financialRecords.length === 0 && totalRevenue === 0 && (
        <div className="p-4 rounded-2xl bg-blue-950/30 border border-blue-900/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-blue-300 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>
              پایگاه داده پاکسازی شد: تمام سفارش‌ها و درآمدهای آزمایشی حذف شدند. آمار داشبورد به صورت ۱۰۰٪ زنده از داده‌های واقعی محاسبه می‌شود.
            </span>
          </div>
          <button
            onClick={onOpenSimulator}
            className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shrink-0 cursor-pointer"
          >
            تست در شبیه‌ساز تلگرام 📱
          </button>
        </div>
      )}

      {/* Financial & User KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Unique /start Users */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>کاربران استارت‌زده (یکتا)</span>
            <Users className="w-4 h-4 text-cyan-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {formatNumber(uniqueStartedUsersCount)} نفر
          </div>
          <div className="text-[11px] text-cyan-300/80 mt-2 flex items-center justify-between">
            <span>استارت مجدد شمارش نمی‌شود</span>
            <button
              type="button"
              onClick={() => onNavigate('users')}
              className="hover:underline text-xs text-cyan-300 cursor-pointer"
            >
              کاربران ←
            </button>
          </div>
        </div>

        {/* Today */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>درآمد امروز</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {formatCurrency(todayRevenue, currencyDisplay)}
          </div>
          <div className="text-[11px] text-emerald-400 mt-2 flex items-center gap-1">
            <ArrowUpRight className="w-3.5 h-3.5" />
            <span>به‌روزرسانی لحظه‌ای</span>
          </div>
        </div>

        {/* Week */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>درآمد این هفته</span>
            <TrendingUp className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {formatCurrency(weekRevenue, currencyDisplay)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            طی ۷ روز اخیر
          </div>
        </div>

        {/* Month */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-slate-400 text-xs mb-2">
            <span>درآمد این ماه</span>
            <CreditCard className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {formatCurrency(monthRevenue, currencyDisplay)}
          </div>
          <div className="text-[11px] text-slate-400 mt-2">
            طی ۳۰ روز اخیر
          </div>
        </div>

        {/* Total */}
        <div className="bg-gradient-to-br from-blue-950/40 to-slate-900 p-5 rounded-2xl border border-blue-800/40 shadow-sm">
          <div className="flex items-center justify-between text-blue-300 text-xs mb-2">
            <span>درآمد کل سیستم</span>
            <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <div className="text-xl font-bold text-white font-mono tabular-nums">
            {formatCurrency(totalRevenue, currencyDisplay)}
          </div>
          <div className="text-[11px] text-blue-400/80 mt-2 flex items-center justify-between gap-2">
            <span>موفق: {formatNumber(successfulOrdersCount)} خرید</span>
            <button
              type="button"
              onClick={() => onNavigate('revenue')}
              className="hover:underline text-xs text-blue-300 cursor-pointer"
            >
              آمار و درآمد ←
            </button>
          </div>
        </div>
      </div>

      {/* 1st & 2nd Purchase Milestone Alerts + Direct Discount Dispatch */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="text-sm font-bold text-white">
                هشدار خریداران بار اول و بار دوم (ارسال کد تخفیف یکبار مصرف)
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                کاربرانی که ۱ یا ۲ خرید پولی موفق داشته‌اند — می‌توانید همینجا کد تخفیف اختصاصی ساخته و مستقیم در تلگرام برایشان بفرستید.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono tabular-nums text-amber-300 font-bold">
              {formatNumber(milestoneBuyers.length)} کاربر واجد شرایط
            </span>
            <button
              type="button"
              onClick={() => onNavigate('discounts')}
              className="text-xs text-teal-400 hover:text-teal-300 cursor-pointer"
            >
              مدیریت تخفیف‌ها ←
            </button>
          </div>
        </div>

        {milestoneBuyers.length === 0 ? (
          <div className="p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-400">
            هنوز خریداری با ۱ یا ۲ خرید پولی تاییدشده ثبت نشده است.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {milestoneBuyers.slice(0, 6).map(({ user, milestone, assignedDiscounts }) => {
              const displayName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'کاربر';
              const activeAssigned = assignedDiscounts.find(
                (d) => d.isActive && Number(d.usedCount || 0) < Number(d.maxUsageCount || 1)
              );
              return (
                <div
                  key={user.id}
                  className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-white truncate">{displayName}</span>
                      <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        {milestone === 1 ? 'خرید اول' : 'خرید دوم'}
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 font-mono truncate">
                      ID: {user.id}
                      {user.username ? ` · @${user.username.replace(/^@/, '')}` : ''}
                    </div>
                    {activeAssigned && (
                      <div className="text-[10px] text-emerald-300 font-mono">
                        کد فعال ارسال‌شده: {activeAssigned.code} ({activeAssigned.percent}%)
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDiscountModalTarget({ user, milestone })}
                    className="px-2.5 py-1.5 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    <Send className="w-3 h-3" />
                    <span>ارسال کد تخفیف</span>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Service Status & Quick Action Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Service 3-Color Status Card */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">وضعیت سرویس‌ها (🟢🟡🔴)</h3>
            <button
              onClick={() => onNavigate('products')}
              className="text-xs text-blue-400 hover:text-blue-300"
            >
              مدیریت سرویس‌ها
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <div className="text-lg font-bold text-emerald-400 font-mono">
                {formatNumber(activeServicesCount)}
              </div>
              <div className="text-xs text-emerald-300 mt-1">🟢 فعال</div>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-center">
              <div className="text-lg font-bold text-amber-400 font-mono">
                {formatNumber(updatingServicesCount)}
              </div>
              <div className="text-xs text-amber-300 mt-1">🟡 به‌روزرسانی</div>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-center">
              <div className="text-lg font-bold text-rose-400 font-mono">
                {formatNumber(lockedServicesCount)}
              </div>
              <div className="text-xs text-rose-300 mt-1">🔴 قفل/غیرفعال</div>
            </div>
          </div>

          <div className="text-xs text-slate-400 bg-slate-800/40 p-3 rounded-xl border border-slate-700/40 leading-relaxed">
            💡 هنگام قفل بودن سرویس (🔴)، ربات به‌صورت خودکار از ثبت سفارش جلوگیری کرده و پیام توضیح به کاربر نمایش می‌دهد.
          </div>
        </div>

        {/* Pending Orders & Approvals (Priority 1: Service Orders/Receipts, Priority 2: Wallet Top-Ups) */}
        <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">سفارش‌ها و شارژهای در انتظار بررسی</h3>
            <button
              onClick={() => onNavigate('orders')}
              className="text-xs text-blue-400 hover:text-blue-300 font-mono tabular-nums cursor-pointer"
            >
              مشاهده همه ({totalPendingReviewsCount})
            </button>
          </div>

          {totalPendingReviewsCount === 0 ? (
            <div className="p-8 text-center text-slate-400 text-xs">
              <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
              تمامی فیش‌ها و درخواست‌های شارژ بررسی و تأیید شده‌اند.
            </div>
          ) : (
            <div className="space-y-2">
              {pendingOrders.slice(0, 3).map((order) => (
                <div
                  key={`ord_${order.id}`}
                  className="p-3 rounded-xl bg-slate-800/60 border border-slate-700/60 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">
                      اولویت ۱ · سفارش #{order.orderNumber} - {order.userFullName}
                    </div>
                    <div className="text-slate-400 text-[11px] mt-0.5 tabular-nums">
                      {order.productName} | {formatCurrency(order.finalPriceToman, currencyDisplay)}
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('orders')}
                    className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium text-[11px] shrink-0 cursor-pointer"
                  >
                    بررسی فیش
                  </button>
                </div>
              ))}
              {pendingTopups.slice(0, Math.max(1, 4 - Math.min(3, pendingOrders.length))).map((topup) => (
                <div
                  key={`topup_${topup.id}`}
                  className="p-3 rounded-xl bg-slate-800/60 border border-amber-500/30 flex items-center justify-between text-xs"
                >
                  <div>
                    <div className="font-semibold text-white">
                      اولویت ۲ · شارژ کیف پول #{topup.requestNumber} - {topup.customerName}
                    </div>
                    <div className="text-amber-300/90 text-[11px] mt-0.5 tabular-nums">
                      درخواست افزایش موجودی | {formatCurrency(topup.requestedAmountToman, currencyDisplay)}
                    </div>
                  </div>
                  <button
                    onClick={() => onNavigate('orders')}
                    className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-medium text-[11px] shrink-0 cursor-pointer"
                  >
                    بررسی شارژ
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Live Simulator Quick Box */}
        <div className="bg-gradient-to-br from-indigo-950/40 to-slate-900 p-5 rounded-2xl border border-indigo-800/40 flex flex-col justify-between">
          <div>
            <div className="text-xs font-bold text-indigo-400 flex items-center gap-1.5 mb-1">
              <Smartphone className="w-4 h-4" />
              تست زنده سناریوهای ربات
            </div>
            <h3 className="text-sm font-bold text-white">شبیه‌ساز تعاملی تلگرام</h3>
            <p className="text-xs text-slate-400 mt-2 leading-relaxed">
              تمامی فرآیندهای خرید، اعمال کد تخفیف، سوئیچ مشاهده محصولات و ثبت رضایت مشتری را همینجا بدون نیاز به ساخت بات تلگرام تست کنید!
            </p>
          </div>
          <button
            onClick={onOpenSimulator}
            className="w-full mt-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/20 transition-all cursor-pointer text-center"
          >
            اجرای شبیه‌ساز زنده ربات 📱
          </button>
        </div>
      </div>

      {discountModalTarget && (
        <SendDiscountModal
          isOpen={true}
          onClose={() => setDiscountModalTarget(null)}
          preselectedUser={discountModalTarget.user}
          suggestedMilestone={discountModalTarget.milestone}
          onSent={(msg) => {
            setDiscountNotice(msg);
            setTimeout(() => setDiscountNotice(null), 6000);
          }}
        />
      )}
    </div>
  );
};
