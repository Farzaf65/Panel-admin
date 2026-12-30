import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  CreditCard,
  PlusCircle,
  Edit3,
  Trash2,
  Calendar,
  Filter,
  History,
  ShieldCheck,
  AlertCircle,
  DollarSign,
  Search,
  Percent,
  Archive,
  CheckCircle2,
  RefreshCw,
  Users,
  ShieldBan,
  Lock
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency, formatNumber, convertToToman, convertFromToman } from '../utils/currency';
import { Currency, SalesReportResponse } from '../types';

export const RevenueManagement: React.FC = () => {
  const {
    financialRecords,
    accountingData,
    fetchAccounting,
    fetchSalesReport,
    updateRevenueCalculationPercent,
    closeAccountingMonth,
    updateOrderPaymentAmount,
    orders,
    products,
    auditLogs,
    addManualRevenue,
    deleteManualRevenue,
    clearAllManualRevenues,
    resetAllRevenue,
    setManualRevenueTarget,
    modifyOrderAmount,
    softDeleteOrder,
    currencyDisplay,
    setCurrencyDisplay
  } = useStore();

  const [confirmClearManual, setConfirmClearManual] = useState(false);
  const [isResetRevenueModalOpen, setIsResetRevenueModalOpen] = useState(false);
  const [resetTodayAmount, setResetTodayAmount] = useState<string>('');
  const [resetRevenueNote, setResetRevenueNote] = useState<string>('');
  const [resetRevenueLoading, setResetRevenueLoading] = useState(false);
  const [resetRevenueFeedback, setResetRevenueFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Sub-tabs: customer_ledger | sales_report | monthly_archive | overview | orders_ledger | manual_revenues | audit_history
  const [activeSubTab, setActiveSubTab] = useState<
    'customer_ledger' | 'sales_report' | 'monthly_archive' | 'overview' | 'orders_ledger' | 'manual_revenues' | 'audit_history'
  >('customer_ledger');

  // Percentage calculation settings state
  const [percentInput, setPercentInput] = useState<string>('100');
  const [isSavingPercent, setIsSavingPercent] = useState(false);
  const [percentFeedback, setPercentFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Close month inline confirmation state
  const [isCloseMonthConfirmOpen, setIsCloseMonthConfirmOpen] = useState(false);
  const [closeMonthNote, setCloseMonthNote] = useState('');
  const [isClosingMonth, setIsClosingMonth] = useState(false);
  const [closeMonthFeedback, setCloseMonthFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Customer ledger filters
  const [ledgerSearch, setLedgerSearch] = useState('');
  const [ledgerMonthFilter, setLedgerMonthFilter] = useState<string>('ALL');

  // 2028 calendar schedule view mode
  const [scheduleFilter, setScheduleFilter] = useState<'active_only' | 'all_2028'>('all_2028');

  // Orders ledger filters
  const [dateFilter, setDateFilter] = useState<'ALL' | 'TODAY' | 'WEEK' | 'MONTH' | 'CUSTOM'>('ALL');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Manual Revenue Modals
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualAmount, setManualAmount] = useState<number | ''>('');
  const [manualCurrency, setManualCurrency] = useState<Currency>('TOMAN');
  const [manualDesc, setManualDesc] = useState('');
  const [manualAdminName, setManualAdminName] = useState('مدیر مالی');

  // Total Revenue Override Modal
  const [isSetTotalModalOpen, setIsSetTotalModalOpen] = useState(false);
  const [totalOverrideAmount, setTotalOverrideAmount] = useState<number | ''>('');
  const [totalOverrideCurrency, setTotalOverrideCurrency] = useState<Currency>('TOMAN');
  const [totalOverrideReason, setTotalOverrideReason] = useState('');

  // Smart Order Amount Modification Modal (supports AUTO Toman/Rial detection)
  const [isModifyModalOpen, setIsModifyModalOpen] = useState(false);
  const [selectedOrderToModify, setSelectedOrderToModify] = useState<{
    id: string;
    orderNumber: string | number;
    amountToman: number;
    customerName?: string;
  } | null>(null);
  const [modifyAmount, setModifyAmount] = useState<number | ''>('');
  const [modifyCurrencyMode, setModifyCurrencyMode] = useState<'AUTO' | 'TOMAN' | 'RIAL'>('AUTO');
  const [modifyReason, setModifyReason] = useState('');
  const [modifyError, setModifyError] = useState('');

  // Delete Order Modal
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedOrderToDelete, setSelectedOrderToDelete] = useState<any>(null);
  const [deleteReason, setDeleteReason] = useState('');

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Unified Sales Report state & filters
  const [salesReport, setSalesReport] = useState<SalesReportResponse | null>(null);
  const [salesReportLoading, setSalesReportLoading] = useState(false);
  const [reportServiceId, setReportServiceId] = useState<string>('all');
  const [reportPlanId, setReportPlanId] = useState<string>('all');
  const [reportPeriod, setReportPeriod] = useState<'all' | 'today' | 'week' | 'month' | 'custom'>('all');
  const [reportStartDate, setReportStartDate] = useState<string>('');
  const [reportEndDate, setReportEndDate] = useState<string>('');

  const loadSalesReport = async () => {
    setSalesReportLoading(true);
    const res = await fetchSalesReport({
      serviceId: reportServiceId,
      planId: reportPlanId,
      period: reportPeriod,
      startDate: reportPeriod === 'custom' ? reportStartDate : undefined,
      endDate: reportPeriod === 'custom' ? reportEndDate : undefined
    });
    if (res) setSalesReport(res);
    setSalesReportLoading(false);
  };

  useEffect(() => {
    fetchAccounting();
  }, []);

  useEffect(() => {
    if (activeSubTab === 'sales_report') {
      loadSalesReport();
    }
  }, [activeSubTab, reportServiceId, reportPlanId, reportPeriod, reportStartDate, reportEndDate]);

  useEffect(() => {
    if (accountingData && typeof accountingData.revenueCalculationPercent === 'number') {
      setPercentInput(String(accountingData.revenueCalculationPercent));
    }
  }, [accountingData?.revenueCalculationPercent]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await fetchAccounting();
    if (activeSubTab === 'sales_report') {
      await loadSalesReport();
    }
    setIsRefreshing(false);
  };

  const handleSavePercent = async (e?: React.FormEvent, customPct?: number) => {
    if (e) e.preventDefault();
    const targetPct = customPct !== undefined ? customPct : Number(percentInput);
    if (Number.isNaN(targetPct) || targetPct < 0 || targetPct > 200) {
      setPercentFeedback({ type: 'error', text: 'درصد محاسبه باید عددی بین ۰ تا ۲۰۰ باشد.' });
      return;
    }
    setIsSavingPercent(true);
    setPercentFeedback(null);
    const res = await updateRevenueCalculationPercent(targetPct, 'مدیر مالی');
    setIsSavingPercent(false);
    if (res.success) {
      setPercentInput(String(targetPct));
      setPercentFeedback({
        type: 'success',
        text: `درصد محاسبه خودکار روی ${targetPct}% ذخیره شد و درآمد اصلی به‌روز گردید.`
      });
    } else {
      setPercentFeedback({ type: 'error', text: res.error || 'خطا در ذخیره درصد محاسبه' });
    }
  };

  const handleConfirmCloseMonth = async () => {
    setIsClosingMonth(true);
    setCloseMonthFeedback(null);
    const res = await closeAccountingMonth(closeMonthNote.trim() || undefined, 'مدیر مالی سیستم');
    setIsClosingMonth(false);
    if (res.success) {
      setIsCloseMonthConfirmOpen(false);
      setCloseMonthNote('');
      setCloseMonthFeedback({
        type: 'success',
        text: 'درآمد ماه با موفقیت بایگانی شد و شمارنده درآمد ماه جدید از صفر آغاز گردید.'
      });
    } else {
      setCloseMonthFeedback({ type: 'error', text: res.error || 'خطا در بستن و بایگانی ماه' });
    }
  };

  // Fallback derived stats if accountingData hasn't resolved yet
  const successfulOrders = orders.filter((o) => o.status === 'PAID_COMPLETED' && !o.isFreeTest && o.finalPriceToman > 0);
  const activePct = accountingData?.revenueCalculationPercent ?? 100;

  const currentMonthCalcToman = accountingData?.currentMonth?.calculatedRevenueToman ?? 0;
  const currentMonthCalcRial = accountingData?.currentMonth?.calculatedRevenueRial ?? 0;
  const currentMonthGrossToman = accountingData?.currentMonth?.grossRevenueToman ?? 0;
  const currentMonthOrdersCount = accountingData?.currentMonth?.successfulOrdersCount ?? 0;

  const prevMonthsCalcToman = accountingData?.previousMonthsTotal?.calculatedRevenueToman ?? 0;
  const prevMonthsCalcRial = accountingData?.previousMonthsTotal?.calculatedRevenueRial ?? 0;
  const prevMonthsCount = accountingData?.previousMonthsTotal?.archivedMonthsCount ?? 0;
  const prevMonthsOrdersCount = accountingData?.previousMonthsTotal?.successfulOrdersCount ?? 0;

  const grandGrossToman =
    accountingData?.grandTotal?.grossRevenueToman ??
    successfulOrders.reduce((s, o) => s + o.finalPriceToman, 0);
  const grandCalcToman =
    accountingData?.grandTotal?.calculatedRevenueToman ??
    Math.round((grandGrossToman * activePct) / 100);
  const grandCalcRial = accountingData?.grandTotal?.calculatedRevenueRial ?? grandCalcToman * 10;
  const grandSuccessCount = accountingData?.grandTotal?.successfulOrdersCount ?? successfulOrders.length;

  // Date helpers for legacy subtabs
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfWeek = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).getTime();
  const startOfMonth = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).getTime();

  const manualRevenuesOnly = financialRecords
    .filter((f) => f.type === 'MANUAL_REVENUE')
    .reduce((s, f) => s + f.amountToman, 0);

  // Revenue per product
  const productRevenueMap = products.map((prod) => {
    const prodOrders = successfulOrders.filter((o) => o.productId === prod.id);
    const revenue = prodOrders.reduce((sum, o) => sum + o.finalPriceToman, 0);
    return {
      product: prod,
      ordersCount: prodOrders.length,
      revenueToman: revenue
    };
  });

  // Ledger entries from authoritative backend accounting engine
  const allLedgerEntries = accountingData?.ledgerEntries || [];
  const availableMonthsInLedger = Array.from(new Set(allLedgerEntries.map((e) => e.monthKey))).sort().reverse();

  const filteredLedgerEntries = allLedgerEntries.filter((entry) => {
    if (ledgerMonthFilter !== 'ALL' && entry.monthKey !== ledgerMonthFilter) return false;
    if (ledgerSearch.trim()) {
      const q = ledgerSearch.trim().toLowerCase();
      const matchName = (entry.customerName || '').toLowerCase().includes(q);
      const matchUser = (entry.customerUsername || '').toLowerCase().includes(q);
      const matchTg = String(entry.telegramId).includes(q);
      const matchOrd = String(entry.orderNumber).toLowerCase().includes(q);
      const matchSrv = (entry.serviceName || '').toLowerCase().includes(q);
      if (!matchName && !matchUser && !matchTg && !matchOrd && !matchSrv) return false;
    }
    return true;
  });

  const filteredLedgerSumToman = filteredLedgerEntries.reduce((s, e) => s + e.amountToman, 0);
  const filteredLedgerSumRial = filteredLedgerSumToman * 10;

  // Schedule through end of 2028
  const schedule2028 = (accountingData?.calendar2028Schedule || []).filter((m) =>
    scheduleFilter === 'active_only' ? m.status !== 'upcoming' || m.successfulOrdersCount > 0 : true
  );

  // Filtered orders for orders_ledger subtab
  const filteredOrders = orders.filter((o) => {
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchName = o.userFullName.toLowerCase().includes(q);
      const matchNum = String(o.orderNumber).includes(q);
      const matchProd = o.productName.toLowerCase().includes(q);
      if (!matchName && !matchNum && !matchProd) return false;
    }

    const orderTime = new Date(o.createdAt).getTime();
    if (dateFilter === 'TODAY') return orderTime >= startOfToday;
    if (dateFilter === 'WEEK') return orderTime >= startOfWeek;
    if (dateFilter === 'MONTH') return orderTime >= startOfMonth;
    if (dateFilter === 'CUSTOM' && customStartDate && customEndDate) {
      const start = new Date(customStartDate).getTime();
      const end = new Date(customEndDate).getTime() + 24 * 60 * 60 * 1000;
      return orderTime >= start && orderTime <= end;
    }
    return true;
  });

  // Preview detected Toman/Rial inside modify modal
  const previewNormalizedModify = (() => {
    const val = Number(modifyAmount) || 0;
    if (modifyAmount === '' || val <= 0) return null;
    if (modifyCurrencyMode === 'RIAL') {
      const toman = Math.round(val / 10);
      return { detected: 'ریال', toman, rial: toman * 10 };
    }
    if (modifyCurrencyMode === 'TOMAN') {
      const toman = Math.round(val);
      return { detected: 'تومان', toman, rial: toman * 10 };
    }
    const isRial = val >= 5000000 && val % 10 === 0;
    const toman = isRial ? Math.round(val / 10) : Math.round(val);
    return { detected: isRial ? 'تشخیص خودکار: ریال' : 'تشخیص خودکار: تومان', toman, rial: toman * 10 };
  })();

  // Handle manual revenue submit
  const handleAddManualRevenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualAmount || Number(manualAmount) <= 0) return;
    addManualRevenue(Number(manualAmount), manualCurrency, manualDesc || 'ثبت دستی درآمد', manualAdminName);
    setIsManualModalOpen(false);
    setManualAmount('');
    setManualDesc('');
  };

  // Handle total revenue override submit
  const handleSetTotalRevenue = (e: React.FormEvent) => {
    e.preventDefault();
    if (totalOverrideAmount === '' || Number(totalOverrideAmount) < 0) return;
    const amountInToman = convertToToman(Number(totalOverrideAmount), totalOverrideCurrency);
    setManualRevenueTarget(
      amountInToman,
      totalOverrideReason || 'تعیین و تنظیم دستی درآمد کل توسط مدیر',
      'مدیر مالی ارشد'
    );
    setIsSetTotalModalOpen(false);
    setTotalOverrideAmount('');
    setTotalOverrideReason('');
  };

  // Open modify modal from ledger or orders table
  const openModifyModal = (target: {
    id: string;
    orderNumber: string | number;
    amountToman: number;
    customerName?: string;
  }) => {
    setSelectedOrderToModify(target);
    const converted = convertFromToman(target.amountToman, currencyDisplay);
    setModifyAmount(converted);
    setModifyCurrencyMode(currencyDisplay === 'RIAL' ? 'RIAL' : 'TOMAN');
    setModifyReason('');
    setModifyError('');
    setIsModifyModalOpen(true);
  };

  // Submit modify via backend /api/accounting/update-order-amount (plus local StoreContext sync)
  const handleSaveModify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderToModify || modifyAmount === '' || !modifyReason.trim()) {
      setModifyError('لطفاً مبلغ جدید و دلیل اصلاح را وارد کنید.');
      return;
    }
    const res = await updateOrderPaymentAmount(
      selectedOrderToModify.id,
      Number(modifyAmount),
      modifyCurrencyMode,
      modifyReason.trim(),
      'مدیر مالی ارشد'
    );
    if (res.success) {
      const tomanVal =
        modifyCurrencyMode === 'RIAL'
          ? Math.round(Number(modifyAmount) / 10)
          : modifyCurrencyMode === 'TOMAN'
          ? Math.round(Number(modifyAmount))
          : Number(modifyAmount) >= 5000000 && Number(modifyAmount) % 10 === 0
          ? Math.round(Number(modifyAmount) / 10)
          : Math.round(Number(modifyAmount));
      modifyOrderAmount(selectedOrderToModify.id, tomanVal, modifyReason.trim(), 'مدیر مالی ارشد');
      setIsModifyModalOpen(false);
    } else {
      setModifyError(res.error || 'خطا در به‌روزرسانی مبلغ سفارش');
    }
  };

  const openDeleteModal = (order: any) => {
    setSelectedOrderToDelete(order);
    setDeleteReason('');
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedOrderToDelete || !deleteReason.trim()) return;
    softDeleteOrder(selectedOrderToDelete.id, deleteReason, 'مدیر سیستم');
    setIsDeleteModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header with Currency & Manual Revenue Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-slate-900/90 p-5 rounded-2xl border border-slate-800">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            مدیریت درآمد و حسابداری ماهانه
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            محاسبه خودکار درآمد با ضریب درصد، بایگانی دائمی ماهانه تا پایان ۲۰۲۸ و دفتر کل پرداخت مشتریان
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
          <button
            onClick={handleRefresh}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold transition-all cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
            <span>به‌روزرسانی</span>
          </button>

          {/* Currency Toggle */}
          <div className="flex items-center bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
            <button
              onClick={() => setCurrencyDisplay('TOMAN')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                currencyDisplay === 'TOMAN'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              واحد: تومان
            </button>
            <button
              onClick={() => setCurrencyDisplay('RIAL')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all cursor-pointer ${
                currencyDisplay === 'RIAL'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              واحد: ریال
            </button>
          </div>

          <button
            onClick={() => setIsSetTotalModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-blue-400 border border-blue-500/30 text-xs font-bold transition-all cursor-pointer"
          >
            <DollarSign className="w-4 h-4" />
            <span>تنظیم دستی کل درآمد</span>
          </button>

          <button
            onClick={() => {
              setResetRevenueFeedback(null);
              setResetTodayAmount('');
              setResetRevenueNote('');
              setIsResetRevenueModalOpen(true);
            }}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-rose-950/70 hover:bg-rose-900/80 text-rose-300 border border-rose-500/40 text-xs font-bold transition-all cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            <span>پاک‌سازی درآمد قبلی / ثبت درآمد امروز</span>
          </button>

          <button
            onClick={() => setIsManualModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت درآمد دستی</span>
          </button>
        </div>
      </div>

      {resetRevenueFeedback && (
        <div
          className={`px-4 py-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
            resetRevenueFeedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          <span>{resetRevenueFeedback.text}</span>
          <button
            type="button"
            onClick={() => setResetRevenueFeedback(null)}
            className="text-slate-400 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      {/* KPI Cards: Current Month vs Previous Months Cumulative vs Grand Total (Toman & Rial) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Card 1: Current Active Month */}
        <div className="bg-gradient-to-br from-emerald-950/35 to-slate-900 p-4 rounded-xl border border-emerald-700/40 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-emerald-300 font-bold">درآمد ماه جاری</span>
            <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 text-[10px] font-mono">
              {accountingData?.currentMonth?.jalaliLabel || accountingData?.activeMonthKey || 'ماه فعال'}
            </span>
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {currentMonthCalcToman.toLocaleString('fa-IR')} تومان
          </div>
          <div className="text-xs text-emerald-300/90 font-mono">
            {currentMonthCalcRial.toLocaleString('fa-IR')} ریال
          </div>
          <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80 flex items-center justify-between">
            <span>{formatNumber(currentMonthOrdersCount)} سفارش موفق</span>
            <span>خام: {currentMonthGrossToman.toLocaleString('fa-IR')} ت</span>
          </div>
        </div>

        {/* Card 2: Previous Archived Months Cumulative */}
        <div className="bg-gradient-to-br from-indigo-950/35 to-slate-900 p-4 rounded-xl border border-indigo-700/40 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-indigo-300 font-bold">تجمیعی ماه‌های گذشته</span>
            <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 text-[10px] font-mono">
              {formatNumber(prevMonthsCount)} ماه بایگانی‌شده
            </span>
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {prevMonthsCalcToman.toLocaleString('fa-IR')} تومان
          </div>
          <div className="text-xs text-indigo-300/90 font-mono">
            {prevMonthsCalcRial.toLocaleString('fa-IR')} ریال
          </div>
          <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80 flex items-center justify-between">
            <span>{formatNumber(prevMonthsOrdersCount)} سفارش بایگانی‌شده</span>
            <span>محفوظ و غیرقابل حذف</span>
          </div>
        </div>

        {/* Card 3: Grand Total (Both Toman & Rial prominently) */}
        <div className="bg-gradient-to-br from-blue-950/45 to-slate-900 p-4 rounded-xl border border-blue-700/50 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-blue-300 font-bold">جمع کل درآمد واقعی</span>
            <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 text-[10px] font-mono">
              تومان + ریال
            </span>
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {grandCalcToman.toLocaleString('fa-IR')} تومان
          </div>
          <div className="text-xs text-blue-300 font-mono">
            {grandCalcRial.toLocaleString('fa-IR')} ریال
          </div>
          <div className="text-[10px] text-slate-400 pt-1 border-t border-slate-800/80 flex items-center justify-between">
            <span>جمع سفارش موفق: {formatNumber(grandSuccessCount)}</span>
            <span>خام: {grandGrossToman.toLocaleString('fa-IR')} ت</span>
          </div>
        </div>

        {/* Card 4: Active Calculation Percent & Strict Paid Validation */}
        <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-amber-300 font-bold">ضریب و اعتبارسنجی</span>
            <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 text-[10px] font-mono">
              {activePct}% فعال
            </span>
          </div>
          <div className="text-lg font-bold text-white font-mono">
            {formatNumber(grandSuccessCount)} پرداخت تأییدشده
          </div>
          <div className="text-xs text-slate-400">
            سفارش‌های ناموفق، لغوشده، ردشده و تست رایگان محاسبه نمی‌شوند.
          </div>
          <div className="text-[10px] text-emerald-400 pt-1 border-t border-slate-800/80 flex items-center justify-between">
            <span>جلوگیری از ثبت تکراری: فعال</span>
            <span>ذخیره دائمی</span>
          </div>
        </div>
      </div>

      {/* Automatic Revenue Percentage Adjustment Card */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Percent className="w-4 h-4 text-amber-400" />
              تنظیم درصد محاسبه خودکار درآمد
            </h3>
            <p className="text-xs text-slate-400">
              درآمد اصلی به‌صورت خودکار بر اساس درصد تنظیم‌شده از مجموع پرداخت‌های واقعی محاسبه می‌شود و نیازی به افزودن دستی مبالغ نیست.
            </p>
          </div>

          <form onSubmit={(e) => handleSavePercent(e)} className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700">
              {[100, 90, 80, 70, 50].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleSavePercent(undefined, preset)}
                  disabled={isSavingPercent}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                    Number(percentInput) === preset
                      ? 'bg-amber-500 text-slate-950 font-bold'
                      : 'text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {preset}%
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={200}
                  step="0.5"
                  value={percentInput}
                  onChange={(e) => setPercentInput(e.target.value)}
                  className="w-24 bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs font-mono text-center focus:outline-none focus:border-amber-500"
                />
                <span className="absolute left-2.5 top-2 text-xs text-slate-400">%</span>
              </div>
              <button
                type="submit"
                disabled={isSavingPercent}
                className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold transition-all cursor-pointer disabled:opacity-60"
              >
                {isSavingPercent ? 'در حال ذخیره...' : 'ذخیره درصد محاسبه'}
              </button>
            </div>
          </form>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-800/80">
          <div className="bg-slate-800/50 p-3 rounded-xl flex items-center justify-between">
            <span className="text-slate-400">درآمد واقعی خام (بدون ضریب):</span>
            <span className="font-mono font-bold text-slate-200">{grandGrossToman.toLocaleString('fa-IR')} تومان</span>
          </div>
          <div className="bg-slate-800/50 p-3 rounded-xl flex items-center justify-between">
            <span className="text-slate-400">درصد محاسبه فعال:</span>
            <span className="font-mono font-bold text-amber-400">{activePct}%</span>
          </div>
          <div className="bg-emerald-950/30 border border-emerald-800/40 p-3 rounded-xl flex items-center justify-between">
            <span className="text-emerald-300">درآمد اصلی خودکار (تومان / ریال):</span>
            <span className="font-mono font-bold text-emerald-400">
              {grandCalcToman.toLocaleString('fa-IR')} ت ({grandCalcRial.toLocaleString('fa-IR')} ر)
            </span>
          </div>
        </div>

        {percentFeedback && (
          <div
            className={`text-xs px-3 py-2 rounded-xl border ${
              percentFeedback.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            {percentFeedback.text}
          </div>
        )}
      </div>

      {/* Sub-tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto">
        <button
          onClick={() => setActiveSubTab('customer_ledger')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'customer_ledger'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          🧾 جدول حسابداری مشتریان ({formatNumber(allLedgerEntries.length)})
        </button>
        <button
          onClick={() => setActiveSubTab('sales_report')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'sales_report'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          📊 آمار جامع فروش و گزارش‌ها
        </button>
        <button
          onClick={() => setActiveSubTab('monthly_archive')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'monthly_archive'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          📅 بایگانی ماهانه (تا پایان ۲۰۲۸)
        </button>
        <button
          onClick={() => setActiveSubTab('overview')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'overview'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          📊 خلاصه محصولات و IPهای ایرانی
        </button>
        <button
          onClick={() => setActiveSubTab('orders_ledger')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'orders_ledger'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          📋 مدیریت سفارش‌ها و اصلاح مبالغ
        </button>
        <button
          onClick={() => setActiveSubTab('manual_revenues')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'manual_revenues'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          💵 درآمدهای دستی جداگانه
        </button>
        <button
          onClick={() => setActiveSubTab('audit_history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
            activeSubTab === 'audit_history'
              ? 'bg-blue-600 text-white'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          📜 سوابق اصلاحات مالی
        </button>
      </div>

      {/* SUBTAB 1: Automatic Customer Accounting Ledger */}
      {activeSubTab === 'customer_ledger' && (
        <div className="space-y-4">
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-300 font-bold flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-400" />
                دفتر کل خودکار واریزی مشتریان
              </span>
              <span className="text-slate-400">| فیلتر ماه:</span>
              <select
                value={ledgerMonthFilter}
                onChange={(e) => setLedgerMonthFilter(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-200 px-3 py-1.5 rounded-lg text-xs"
              >
                <option value="ALL">همه ماه‌ها ({formatNumber(allLedgerEntries.length)} پرداخت)</option>
                {availableMonthsInLedger.map((mk) => (
                  <option key={mk} value={mk}>
                    ماه {mk}
                  </option>
                ))}
              </select>
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو نام، @آیدی، شناسه عددی، سفارش..."
                value={ledgerSearch}
                onChange={(e) => setLedgerSearch(e.target.value)}
                className="pr-8 pl-3 py-1.5 w-64 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-800/70 text-slate-300 border-b border-slate-800">
                  <tr>
                    <th className="p-3 text-center">ردیف پرداخت</th>
                    <th className="p-3">نام / آیدی تلگرام مشتری</th>
                    <th className="p-3">شناسه عددی تلگرام</th>
                    <th className="p-3">مبلغ واریزی (تومان و ریال)</th>
                    <th className="p-3 text-center">تعداد سفارش‌های موفق مشتری</th>
                    <th className="p-3">سرویس / کد سفارش</th>
                    <th className="p-3">ماه / تاریخ پرداخت</th>
                    <th className="p-3 text-center">اصلاح</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredLedgerEntries.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="p-8 text-center text-slate-500">
                        هنوز پرداخت تأییدشده‌ای مطابق فیلتر انتخاب‌شده در جدول حسابداری ثبت نشده است.
                      </td>
                    </tr>
                  ) : (
                    filteredLedgerEntries.map((entry) => (
                      <tr key={entry.id} className="hover:bg-slate-800/35 transition-colors">
                        <td className="p-3 text-center">
                          <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-500/15 text-blue-300 font-mono font-bold">
                            {formatNumber(entry.rowNumber)}
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="font-semibold text-white">{entry.customerName}</div>
                          {entry.customerUsername ? (
                            <div className="text-[11px] text-sky-400 font-mono">@{entry.customerUsername}</div>
                          ) : (
                            <div className="text-[10px] text-slate-500">بدون یوزرنیم</div>
                          )}
                        </td>
                        <td className="p-3 font-mono text-slate-200 select-all">
                          {entry.telegramId}
                        </td>
                        <td className="p-3">
                          <div className="font-mono font-bold text-emerald-400">
                            {entry.amountToman.toLocaleString('fa-IR')} تومان
                          </div>
                          <div className="font-mono text-[10px] text-slate-400">
                            {entry.amountRial.toLocaleString('fa-IR')} ریال
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-mono font-bold">
                            {formatNumber(entry.customerSuccessfulOrdersCount)} سفارش
                          </span>
                        </td>
                        <td className="p-3">
                          <div className="text-slate-200">{entry.serviceName}</div>
                          <div className="text-[10px] text-slate-400 font-mono">{entry.orderNumber}</div>
                        </td>
                        <td className="p-3">
                          <div className="font-mono text-slate-300">{entry.monthKey}</div>
                          <div className="text-[10px] text-slate-400 font-mono">
                            {new Date(entry.paymentDate).toLocaleString('fa-IR')}
                          </div>
                        </td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() =>
                              openModifyModal({
                                id: entry.orderId,
                                orderNumber: entry.orderNumber,
                                amountToman: entry.amountToman,
                                customerName: entry.customerName
                              })
                            }
                            title="اصلاح مبلغ (تومان / ریال خودکار)"
                            className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
                {filteredLedgerEntries.length > 0 && (
                  <tfoot className="bg-slate-800/80 border-t border-slate-700 font-bold text-xs">
                    <tr>
                      <td colSpan={3} className="p-3 text-slate-200">
                        جمع ردیف‌های نمایش‌داده‌شده ({formatNumber(filteredLedgerEntries.length)} پرداخت موفق)
                      </td>
                      <td className="p-3 font-mono">
                        <div className="text-emerald-400">
                          {filteredLedgerSumToman.toLocaleString('fa-IR')} تومان
                        </div>
                        <div className="text-[10px] text-blue-300">
                          {filteredLedgerSumRial.toLocaleString('fa-IR')} ریال
                        </div>
                      </td>
                      <td colSpan={4} className="p-3 text-[11px] text-slate-400">
                        با ضریب فعال {activePct}%:{' '}
                        <span className="text-white font-mono">
                          {Math.round((filteredLedgerSumToman * activePct) / 100).toLocaleString('fa-IR')} تومان
                        </span>
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 2: Monthly Revenue Archive Through End of 2028 */}
      {activeSubTab === 'monthly_archive' && (
        <div className="space-y-4">
          {/* Active Month Closing & Rollover Card */}
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Archive className="w-4 h-4 text-indigo-400" />
                  بایگانی پایان ماه و آغاز شمارنده ماه جدید (پشتیبانی تا پایان ۲۰۲۸)
                </h3>
                <p className="text-xs text-slate-400">
                  ماه جاری فعال:{' '}
                  <strong className="text-emerald-400">
                    {accountingData?.currentMonth?.jalaliLabel || accountingData?.activeMonthKey}
                  </strong>{' '}
                  — با پایان یافتن ماه (به‌صورت خودکار در شروع ماه بعد یا به‌صورت دستی با دکمه زیر)، مجموع درآمد این ماه در بایگانی دائمی ثبت می‌شود و شمارنده ماه جدید از صفر آغاز می‌گردد.
                </p>
              </div>

              {!isCloseMonthConfirmOpen && (
                <button
                  onClick={() => {
                    setCloseMonthFeedback(null);
                    setIsCloseMonthConfirmOpen(true);
                  }}
                  className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0"
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>پایان ماه و بایگانی درآمد ماه جاری</span>
                </button>
              )}
            </div>

            {isCloseMonthConfirmOpen && (
              <div className="p-4 rounded-xl bg-indigo-950/30 border border-indigo-700/50 space-y-3 text-xs">
                <div className="font-bold text-indigo-200">
                  تأیید بایگانی قطعی ماه «{accountingData?.currentMonth?.jalaliLabel || accountingData?.activeMonthKey}»:
                </div>
                <p className="text-slate-300 leading-relaxed">
                  درآمد فعلی این ماه ({currentMonthCalcToman.toLocaleString('fa-IR')} تومان /{' '}
                  {currentMonthCalcRial.toLocaleString('fa-IR')} ریال) به‌صورت دائمی در بایگانی ذخیره شده و هرگز حذف یا بازنویسی نمی‌شود. بلافاصله شمارنده ماه جدید از صفر آغاز خواهد شد.
                </p>
                <input
                  type="text"
                  placeholder="یادداشت اختیاری برای این دوره ماهانه..."
                  value={closeMonthNote}
                  onChange={(e) => setCloseMonthNote(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCloseMonthConfirmOpen(false)}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                  >
                    انصراف
                  </button>
                  <button
                    type="button"
                    disabled={isClosingMonth}
                    onClick={handleConfirmCloseMonth}
                    className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {isClosingMonth ? 'در حال بایگانی...' : 'تأیید بایگانی و شروع ماه جدید از صفر'}
                  </button>
                </div>
              </div>
            )}

            {closeMonthFeedback && (
              <div
                className={`text-xs px-3 py-2 rounded-xl border ${
                  closeMonthFeedback.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {closeMonthFeedback.text}
              </div>
            )}
          </div>

          {/* Schedule Filter */}
          <div className="flex items-center justify-between bg-slate-900 p-3.5 rounded-xl border border-slate-800 text-xs">
            <span className="text-slate-300 font-semibold flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-blue-400" />
              جدول گزارش‌ها و تقویم بایگانی ماهانه تا دسامبر ۲۰۲۸ ({formatNumber(schedule2028.length)} ماه)
            </span>
            <div className="flex items-center gap-1.5 bg-slate-800 p-1 rounded-lg">
              <button
                onClick={() => setScheduleFilter('all_2028')}
                className={`px-3 py-1 rounded-md cursor-pointer ${
                  scheduleFilter === 'all_2028' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                کل تقویم تا پایان ۲۰۲۸
              </button>
              <button
                onClick={() => setScheduleFilter('active_only')}
                className={`px-3 py-1 rounded-md cursor-pointer ${
                  scheduleFilter === 'active_only' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                فقط ماه‌های ثبت‌شده و جاری
              </button>
            </div>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-800/70 text-slate-300 border-b border-slate-800">
                  <tr>
                    <th className="p-3">کد ماه</th>
                    <th className="p-3">ماه شمسی و میلادی</th>
                    <th className="p-3">وضعیت بایگانی</th>
                    <th className="p-3 text-center">سفارش موفق</th>
                    <th className="p-3 text-center">ضریب</th>
                    <th className="p-3">درآمد خام</th>
                    <th className="p-3">درآمد نهایی (تومان)</th>
                    <th className="p-3">درآمد نهایی (ریال)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {schedule2028.map((m) => (
                    <tr
                      key={m.monthKey}
                      className={`hover:bg-slate-800/30 ${
                        m.status === 'open' ? 'bg-emerald-950/20' : m.status === 'archived' ? 'bg-indigo-950/15' : ''
                      }`}
                    >
                      <td className="p-3 font-mono font-bold text-slate-200">{m.monthKey}</td>
                      <td className="p-3">
                        <div className="font-semibold text-white">{m.jalaliLabel}</div>
                        <div className="text-[10px] text-slate-400">{m.gregorianLabel}</div>
                      </td>
                      <td className="p-3">
                        {m.status === 'archived' ? (
                          <span className="px-2 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 text-[10px] font-semibold">
                            ✓ بایگانی قطعی
                          </span>
                        ) : m.status === 'open' ? (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold">
                            ● ماه جاری فعال
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[10px]">
                            پیش‌رو (آماده ثبت از ۰)
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center font-mono text-slate-200">
                        {formatNumber(m.successfulOrdersCount)}
                      </td>
                      <td className="p-3 text-center font-mono text-amber-400">
                        {m.calculationPercentApplied}%
                      </td>
                      <td className="p-3 font-mono text-slate-300">
                        {m.grossRevenueToman.toLocaleString('fa-IR')} ت
                      </td>
                      <td className="p-3 font-mono font-bold text-emerald-400">
                        {m.calculatedRevenueToman.toLocaleString('fa-IR')} تومان
                      </td>
                      <td className="p-3 font-mono text-blue-300">
                        {m.calculatedRevenueRial.toLocaleString('fa-IR')} ریال
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 3: Overview, Product Breakdown & Iranian IPs Status */}
      {activeSubTab === 'overview' && (
        <div className="space-y-6">
          <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800">
            <h3 className="text-sm font-bold text-white mb-4">
              درآمد تفکیک‌شده به ازای هر محصول
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              {productRevenueMap.map(({ product, ordersCount, revenueToman }) => (
                <div
                  key={product.id}
                  className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/60"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                      {product.category}
                    </span>
                    <span className="text-xs text-slate-400">
                      {formatNumber(ordersCount)} سفارش
                    </span>
                  </div>
                  <h4 className="text-xs font-bold text-white mb-2 line-clamp-1">
                    {product.name}
                  </h4>
                  <div className="text-base font-bold text-emerald-400 font-mono">
                    {formatCurrency(revenueToman, currencyDisplay)}
                  </div>
                  <div className="text-[10px] text-slate-400 mt-1">
                    قیمت واحد: {formatCurrency(product.priceToman, currencyDisplay)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Credit & Paid Validation Summary */}
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                وضعیت IPهای ایرانی مجاز و مسدودشده
              </h3>
              <div className="space-y-2 text-xs">
                <div className="p-3 rounded-xl bg-emerald-950/25 border border-emerald-800/40">
                  <div className="text-emerald-300 font-semibold mb-1.5 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    آدرس‌های IP ایرانی فعال سیستم:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(accountingData?.iranianDnsIps || ['78.157.42.100', '78.157.42.101']).map((ip) => (
                      <span
                        key={ip}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-emerald-500/30 text-emerald-300 font-mono"
                      >
                        {ip}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-rose-950/25 border border-rose-800/40">
                  <div className="text-rose-300 font-semibold mb-1.5 flex items-center gap-1.5">
                    <ShieldBan className="w-3.5 h-3.5" />
                    آدرس‌های حذف و مسدودشده دائمی:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {(accountingData?.blockedIranianIps || ['10.202.10.10', '10.202.10.11']).map((ip) => (
                      <span
                        key={ip}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-rose-500/30 text-rose-300 font-mono line-through"
                      >
                        {ip}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-amber-400" />
                قوانین حسابداری و ذخیره دائمی
              </h3>
              <ul className="text-xs text-slate-400 space-y-2 leading-relaxed">
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400">✓</span>
                  تبدیل دقیق (۱ تومان = ۱۰ ریال) با تشخیص خودکار واحد پولی در اصلاح مبالغ.
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400">✓</span>
                  سفارش‌های ناموفق، ردشده، حذف‌شده یا تست رایگان هرگز در درآمد واقعی حساب نمی‌شوند.
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400">✓</span>
                  جلوگیری از تأیید مضاعف و ثبت تکراری درآمد یک سفارش در دیتابیس و دفتر کل.
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-emerald-400">✓</span>
                  تمام بایگانی‌های ماهانه و جدول مشتریان در فایل‌های دیتابیس و پشتیبان ذخیره دائمی می‌شوند.
                </li>
              </ul>
            </div>
          </div>

          <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 text-slate-300">
              <CreditCard className="w-4 h-4 text-indigo-400" />
              <span>درآمدهای ثبت‌شده دستی جداگانه (مرتبط با دفترچه دستی):</span>
            </div>
            <span className="font-mono font-bold text-indigo-300">
              {formatCurrency(manualRevenuesOnly, currencyDisplay)}
            </span>
          </div>
        </div>
      )}

      {/* SUBTAB 4: Orders Ledger & Manual Adjustments */}
      {activeSubTab === 'orders_ledger' && (
        <div className="space-y-4">
          <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-slate-400 font-medium flex items-center gap-1">
                <Filter className="w-3.5 h-3.5" /> فیلتر بازه زمانی:
              </span>
              {(['ALL', 'TODAY', 'WEEK', 'MONTH', 'CUSTOM'] as const).map((df) => (
                <button
                  key={df}
                  onClick={() => setDateFilter(df)}
                  className={`px-2.5 py-1 rounded-lg cursor-pointer ${
                    dateFilter === df
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {df === 'ALL'
                    ? 'کل تاریخچه'
                    : df === 'TODAY'
                    ? 'امروز'
                    : df === 'WEEK'
                    ? 'این هفته'
                    : df === 'MONTH'
                    ? 'این ماه'
                    : 'بازه دلخواه'}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="جستجو با شماره سفارش یا خریدار..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pr-8 pl-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          {dateFilter === 'CUSTOM' && (
            <div className="bg-slate-900/60 p-3 rounded-xl border border-slate-800 flex items-center gap-3 text-xs">
              <span className="text-slate-400">از تاریخ:</span>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-200 px-2 py-1 rounded-lg"
              />
              <span className="text-slate-400">تا تاریخ:</span>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-slate-200 px-2 py-1 rounded-lg"
              />
            </div>
          )}

          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="p-3">شماره سفارش</th>
                    <th className="p-3">مشتری</th>
                    <th className="p-3">سرویس</th>
                    <th className="p-3">مبلغ ثبت‌شده</th>
                    <th className="p-3">وضعیت حسابداری</th>
                    <th className="p-3">تاریخ ثبت</th>
                    <th className="p-3 text-center">عملیات مالی مدیر</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {filteredOrders.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-500">
                        سفارشی با این شرایط یافت نشد.
                      </td>
                    </tr>
                  ) : (
                    filteredOrders.map((order) => {
                      const isDeleted = order.status === 'SOFT_DELETED';
                      return (
                        <tr
                          key={order.id}
                          className={`hover:bg-slate-800/30 transition-colors ${
                            isDeleted ? 'opacity-50 bg-rose-950/10' : ''
                          }`}
                        >
                          <td className="p-3 font-mono font-semibold text-white">#{order.orderNumber}</td>
                          <td className="p-3">
                            <div className="font-semibold text-slate-200">{order.userFullName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              ID: {order.userId}
                            </div>
                          </td>
                          <td className="p-3 text-slate-300">{order.productName}</td>
                          <td className="p-3 font-mono font-bold text-white">
                            {formatCurrency(order.finalPriceToman, currencyDisplay)}
                          </td>
                          <td className="p-3">
                            {isDeleted ? (
                              <span className="px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px]">
                                🗑 حذف شده (نامحسوب)
                              </span>
                            ) : order.status === 'PAID_COMPLETED' && !order.isFreeTest && order.finalPriceToman > 0 ? (
                              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px]">
                                ✓ فروش موفق (ثبت در درآمد)
                              </span>
                            ) : order.isFreeTest ? (
                              <span className="px-2 py-0.5 rounded-full bg-slate-700/60 text-slate-300 border border-slate-600/40 text-[10px]">
                                تست رایگان (نامحسوب)
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px]">
                                {order.status} (نامحسوب)
                              </span>
                            )}
                          </td>
                          <td className="p-3 text-slate-400 text-[11px] font-mono">
                            {order.createdAt.substring(0, 10)}
                          </td>
                          <td className="p-3">
                            <div className="flex items-center justify-center gap-2">
                              {!isDeleted && (
                                <>
                                  <button
                                    onClick={() =>
                                      openModifyModal({
                                        id: order.id,
                                        orderNumber: order.orderNumber,
                                        amountToman: order.finalPriceToman,
                                        customerName: order.userFullName
                                      })
                                    }
                                    title="اصلاح دستی مبلغ سفارش"
                                    className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 transition-all cursor-pointer"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    onClick={() => openDeleteModal(order)}
                                    title="حذف سفارش و کسر از درآمد"
                                    className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 transition-all cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SUBTAB 5: Manual Revenues Only */}
      {activeSubTab === 'manual_revenues' && (() => {
        const manualList = financialRecords.filter((f) => f.type === 'MANUAL_REVENUE');
        return (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-white">فهرست درآمدهای ثبت‌شده دستی توسط مدیران</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  درآمد اصلی سیستم به‌صورت خودکار فقط از خریدهای واقعی مشتریان ({grandCalcToman.toLocaleString('fa-IR')} تومان) محاسبه می‌شود و درآمد دستی تأثیری روی آن ندارد.
                </p>
              </div>
              <div className="flex items-center gap-2">
                {manualList.length > 0 && !confirmClearManual && (
                  <button
                    onClick={() => setConfirmClearManual(true)}
                    className="px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> پاکسازی همه درآمدهای دستی
                  </button>
                )}
                {confirmClearManual && (
                  <div className="flex items-center gap-1.5 bg-rose-950/50 border border-rose-700/50 px-2.5 py-1 rounded-lg text-xs">
                    <span className="text-rose-200">همه پاک شوند؟</span>
                    <button
                      onClick={() => {
                        clearAllManualRevenues('مدیر مالی');
                        setConfirmClearManual(false);
                      }}
                      className="px-2 py-0.5 rounded bg-rose-600 text-white font-bold cursor-pointer"
                    >
                      بله، پاک کن
                    </button>
                    <button
                      onClick={() => setConfirmClearManual(false)}
                      className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 cursor-pointer"
                    >
                      خیر
                    </button>
                  </div>
                )}
                <button
                  onClick={() => setIsManualModalOpen(true)}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <PlusCircle className="w-3.5 h-3.5" /> ثبت درآمد جدید
                </button>
              </div>
            </div>

            {manualList.length === 0 ? (
              <div className="bg-slate-900 p-8 rounded-2xl border border-slate-800 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto opacity-80" />
                <div className="text-sm font-bold text-white">بخش درآمدهای دستی کاملاً خالی است</div>
                <p className="text-xs text-slate-400">
                  درآمد اصلی نمایش‌داده‌شده در سیستم ({grandCalcToman.toLocaleString('fa-IR')} تومان / {grandCalcRial.toLocaleString('fa-IR')} ریال) به‌صورت خالص از خریدهای تأییدشده مشتریان در ربات محاسبه می‌شود.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {manualList.map((rec) => (
                  <div
                    key={rec.id}
                    className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between text-slate-400">
                      <span className="text-[11px] font-mono">{rec.createdAt.substring(0, 10)}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px]">
                          ثبت دستی
                        </span>
                        <button
                          onClick={() => deleteManualRevenue(rec.id, 'مدیر مالی')}
                          title="حذف این درآمد دستی"
                          className="p-1 rounded-md bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="text-lg font-bold text-white font-mono">
                      {formatCurrency(rec.amountToman, currencyDisplay)}
                    </div>
                    <p className="text-slate-300 leading-relaxed">{rec.description}</p>
                    <div className="text-[10px] text-slate-400 border-t border-slate-800 pt-2 flex items-center justify-between">
                      <span>ثبت‌کننده: {rec.registeredByAdmin}</span>
                      <span className="font-mono">
                        ورودی: {rec.originalAmountEntered.toLocaleString('fa-IR')} {rec.currencyEntered}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })()}

      {/* SUBTAB 6: Audit Logs */}
      {activeSubTab === 'audit_history' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-800">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-blue-400" />
              دفتر کل سوابق و لاگ‌های اصلاح مالی
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              تمامی تغییرات درصد محاسبه، بایگانی ماهانه، اصلاح مبالغ و حذف سفارش‌ها در این بخش ثبت می‌شوند.
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">نوع عملیات</th>
                  <th className="p-3">مقدار قبلی</th>
                  <th className="p-3">مقدار جدید / تغییر</th>
                  <th className="p-3">دلیل و توضیحات مدیر</th>
                  <th className="p-3">اقدام‌کننده</th>
                  <th className="p-3">تاریخ و زمان</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {auditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/20">
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-slate-800 text-slate-200">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 text-slate-400 font-mono">{log.oldValue || '—'}</td>
                    <td className="p-3 text-emerald-400 font-mono font-semibold">{log.newValue || '—'}</td>
                    <td className="p-3 text-slate-300 max-w-xs">{log.reason}</td>
                    <td className="p-3 text-slate-400">{log.performedBy}</td>
                    <td className="p-3 text-slate-400 font-mono text-[11px]">
                      {new Date(log.createdAt).toLocaleString('fa-IR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBTAB: Comprehensive Sales Report */}
      {activeSubTab === 'sales_report' && (
        <div className="space-y-6">
          {/* Filter Bar */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Filter className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white">فیلتر گزارش جامع فروش و عملکرد سرویس‌ها</h3>
              </div>
              <button
                onClick={loadSalesReport}
                disabled={salesReportLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${salesReportLoading ? 'animate-spin' : ''}`} />
                به‌روزرسانی گزارش
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">فیلتر سرویس</label>
                <select
                  value={reportServiceId}
                  onChange={(e) => {
                    setReportServiceId(e.target.value);
                    setReportPlanId('all');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="all">همه سرویس‌ها</option>
                  {products
                    .filter((p) => p.id !== 'srv_free_test')
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">فیلتر تعرفه</label>
                <select
                  value={reportPlanId}
                  onChange={(e) => setReportPlanId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="all">همه تعرفه‌ها</option>
                  {products
                    .filter((p) => p.id !== 'srv_free_test' && (reportServiceId === 'all' || p.id === reportServiceId))
                    .flatMap((p) =>
                      (p.plans || []).map((pl) => (
                        <option key={pl.id} value={pl.id}>
                          {reportServiceId === 'all' ? `${p.name} — ${pl.name}` : pl.name}
                        </option>
                      ))
                    )}
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">بازه زمانی</label>
                <select
                  value={reportPeriod}
                  onChange={(e) => setReportPeriod(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl focus:outline-none focus:border-blue-500"
                >
                  <option value="all">کل زمان</option>
                  <option value="today">امروز</option>
                  <option value="week">۷ روز اخیر</option>
                  <option value="month">۳۰ روز اخیر</option>
                  <option value="custom">بازه دلخواه</option>
                </select>
              </div>

              {reportPeriod === 'custom' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-400 mb-1">از تاریخ</label>
                    <input
                      type="date"
                      value={reportStartDate}
                      onChange={(e) => setReportStartDate(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-2.5 py-2 rounded-xl font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-400 mb-1">تا تاریخ</label>
                    <input
                      type="date"
                      value={reportEndDate}
                      onChange={(e) => setReportEndDate(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-2.5 py-2 rounded-xl font-mono focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}
            </div>
          </div>

          {salesReport ? (
            <>
              {/* KPI Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">کل سفارش‌های ثبت‌شده</div>
                  <div className="text-2xl font-bold text-white mt-1 tabular-nums">
                    {formatNumber(salesReport.summary.totalOrdersCount)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    تست رایگان: {formatNumber(salesReport.summary.freeTestOrdersCount)} | هدیه معرفی: {formatNumber(salesReport.summary.referralGiftOrdersCount)}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">خریدهای موفق و تاییدشده</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                    {formatNumber(salesReport.summary.successfulPurchasesCount)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    از {formatNumber(salesReport.summary.uniqueBuyingCustomersCount)} خریدار یکتا
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">در انتظار پرداخت / تایید فیش</div>
                  <div className="text-2xl font-bold text-amber-400 mt-1 tabular-nums">
                    {formatNumber(salesReport.summary.pendingPaymentCount + salesReport.summary.pendingApprovalCount)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    منتظر پرداخت: {formatNumber(salesReport.summary.pendingPaymentCount)} | بررسی فیش: {formatNumber(salesReport.summary.pendingApprovalCount)}
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
                  <div className="text-xs text-slate-400">لغوشده / ردشده / ناموفق</div>
                  <div className="text-2xl font-bold text-rose-400 mt-1 tabular-nums">
                    {formatNumber(salesReport.summary.cancelledOrFailedCount)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1 tabular-nums">
                    مجموع تخفیف‌های اعمال‌شده: {formatNumber(salesReport.summary.totalDiscountToman)} ت
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:col-span-2">
                  <div className="text-xs text-slate-400">مجموع درآمد خالص در بازه انتخابی</div>
                  <div className="text-2xl font-bold text-emerald-400 mt-1 tabular-nums">
                    {formatNumber(salesReport.summary.totalRevenueToman)} تومان
                  </div>
                  <div className="text-xs text-slate-400 mt-1 font-mono tabular-nums">
                    معادل {formatNumber(salesReport.summary.totalRevenueRial)} ریال
                  </div>
                </div>

                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 md:col-span-2">
                  <div className="text-xs text-slate-400">وضعیت کاربران ربات و استارت‌های یکتا</div>
                  <div className="grid grid-cols-3 gap-3 mt-2">
                    <div>
                      <div className="text-[11px] text-slate-500">استارت یکتا</div>
                      <div className="text-lg font-bold text-cyan-400 tabular-nums">
                        {formatNumber(salesReport.usersSummary.uniqueStartedUsersCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">کاربران فعال</div>
                      <div className="text-lg font-bold text-white tabular-nums">
                        {formatNumber(salesReport.usersSummary.activeUsersCount)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[11px] text-slate-500">محدود / مسدود</div>
                      <div className="text-lg font-bold text-rose-400 tabular-nums">
                        {formatNumber(salesReport.usersSummary.restrictedUsersCount + salesReport.usersSummary.bannedUsersCount)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Per-Service & Per-Plan Breakdown */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">آمار فروش به تفکیک سرویس و تعرفه</h4>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {formatNumber(salesReport.serviceBreakdown.length)} سرویس
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-800/50 text-slate-400">
                      <tr>
                        <th className="p-3 font-medium">سرویس و تعرفه‌ها</th>
                        <th className="p-3 font-medium">کل سفارش‌ها</th>
                        <th className="p-3 font-medium">خرید موفق</th>
                        <th className="p-3 font-medium">در انتظار</th>
                        <th className="p-3 font-medium">لغو / ناموفق</th>
                        <th className="p-3 font-medium">تخفیف کل</th>
                        <th className="p-3 font-medium">درآمد خالص</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {salesReport.serviceBreakdown.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-slate-500">
                            سفارشی مطابق فیلتر انتخابی یافت نشد.
                          </td>
                        </tr>
                      ) : (
                        salesReport.serviceBreakdown.map((srv) => (
                          <tr key={srv.serviceId} className="hover:bg-slate-800/20 align-top">
                            <td className="p-3">
                              <div className="font-bold text-white">{srv.serviceName}</div>
                              {srv.plans.length > 0 && (
                                <div className="mt-2 space-y-1 border-r border-slate-800 pr-2.5">
                                  {srv.plans.map((pl) => (
                                    <div key={pl.planId} className="flex items-center justify-between gap-4 text-[11px] text-slate-400">
                                      <span>{pl.planName}</span>
                                      <span className="font-mono tabular-nums text-slate-300">
                                        {formatNumber(pl.successfulPurchasesCount)}/{formatNumber(pl.totalOrdersCount)} خرید · {formatNumber(pl.revenueToman)} ت
                                      </span>
                                    </div>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="p-3 font-mono tabular-nums text-slate-300">{formatNumber(srv.totalOrdersCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-emerald-400 font-bold">{formatNumber(srv.successfulPurchasesCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-amber-400">{formatNumber(srv.pendingPaymentCount + srv.pendingApprovalCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-rose-400">{formatNumber(srv.cancelledOrFailedCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-slate-400">{formatNumber(srv.discountToman)} ت</td>
                            <td className="p-3 font-mono tabular-nums">
                              <div className="text-emerald-400 font-bold">{formatNumber(srv.revenueToman)} تومان</div>
                              <div className="text-[11px] text-slate-500">{formatNumber(srv.revenueRial)} ریال</div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Customer Purchase Stats */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden">
                <div className="p-4 border-b border-slate-800 flex items-center justify-between">
                  <h4 className="text-sm font-bold text-white">آمار خرید و سفارش به تفکیک مشتری</h4>
                  <span className="text-xs text-slate-400 tabular-nums">
                    {formatNumber(salesReport.customerStats.length)} مشتری
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-800/50 text-slate-400">
                      <tr>
                        <th className="p-3 font-medium">مشتری</th>
                        <th className="p-3 font-medium">شناسه تلگرام</th>
                        <th className="p-3 font-medium">کل سفارش‌ها</th>
                        <th className="p-3 font-medium">خرید موفق</th>
                        <th className="p-3 font-medium">لغو / ناموفق</th>
                        <th className="p-3 font-medium">مجموع پرداختی</th>
                        <th className="p-3 font-medium">آخرین سفارش</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800">
                      {salesReport.customerStats.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="p-6 text-center text-slate-500">
                            رکوردی برای نمایش وجود ندارد.
                          </td>
                        </tr>
                      ) : (
                        salesReport.customerStats.map((c) => (
                          <tr key={c.telegramId} className="hover:bg-slate-800/20">
                            <td className="p-3">
                              <div className="font-bold text-white">{c.displayName}</div>
                              {c.username && <div className="text-[11px] text-slate-400 font-mono">@{c.username}</div>}
                            </td>
                            <td className="p-3 font-mono tabular-nums text-slate-400">{c.telegramId}</td>
                            <td className="p-3 font-mono tabular-nums text-slate-300">{formatNumber(c.totalOrdersCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-emerald-400 font-bold">{formatNumber(c.successfulPurchasesCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-rose-400">{formatNumber(c.cancelledOrFailedCount)}</td>
                            <td className="p-3 font-mono tabular-nums text-emerald-400 font-bold">
                              {formatNumber(c.totalSpentToman)} تومان
                            </td>
                            <td className="p-3 font-mono text-[11px] text-slate-400">
                              {c.lastOrderAt ? new Date(c.lastOrderAt).toLocaleString('fa-IR') : '—'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          ) : (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-400">
              {salesReportLoading ? 'در حال بارگذاری گزارش فروش...' : 'گزارش فروش آماده است.'}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: Add Manual Revenue */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <PlusCircle className="w-5 h-5 text-emerald-400" />
              ثبت درآمد دستی بدون نیاز به سفارش
            </h3>
            <form onSubmit={handleAddManualRevenue} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">مبلغ و واحد پولی:</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="مبلغ را وارد کنید..."
                    value={manualAmount}
                    onChange={(e) => setManualAmount(e.target.value ? Number(e.target.value) : '')}
                    className="flex-1 bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500"
                    required
                  />
                  <select
                    value={manualCurrency}
                    onChange={(e) => setManualCurrency(e.target.value as Currency)}
                    className="bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="TOMAN">تومان</option>
                    <option value="RIAL">ریال</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">شرح و بابت درآمد:</label>
                <textarea
                  rows={3}
                  placeholder="مثال: فروش سرور خارج از تلگرام، تسویه حساب..."
                  value={manualDesc}
                  onChange={(e) => setManualDesc(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">نام مدیر اقدام‌کننده:</label>
                <input
                  type="text"
                  value={manualAdminName}
                  onChange={(e) => setManualAdminName(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
                >
                  ثبت قطعی در حسابداری
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Modify Order Amount with Smart AUTO/TOMAN/RIAL Detection */}
      {isModifyModalOpen && selectedOrderToModify && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Edit3 className="w-5 h-5 text-blue-400" />
              اصلاح مبلغ سفارش #{selectedOrderToModify.orderNumber}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              {selectedOrderToModify.customerName && (
                <span className="block text-slate-300 mb-1">مشتری: {selectedOrderToModify.customerName}</span>
              )}
              مبلغ فعلی:{' '}
              <b>{selectedOrderToModify.amountToman.toLocaleString('fa-IR')} تومان</b> (
              {(selectedOrderToModify.amountToman * 10).toLocaleString('fa-IR')} ریال)
            </p>

            <form onSubmit={handleSaveModify} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">مبلغ جدید و تشخیص واحد (تومان / ریال):</label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    value={modifyAmount}
                    onChange={(e) => setModifyAmount(e.target.value ? Number(e.target.value) : '')}
                    className="flex-1 bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500"
                    required
                  />
                  <select
                    value={modifyCurrencyMode}
                    onChange={(e) => setModifyCurrencyMode(e.target.value as 'AUTO' | 'TOMAN' | 'RIAL')}
                    className="bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="AUTO">تشخیص خودکار</option>
                    <option value="TOMAN">تومان</option>
                    <option value="RIAL">ریال</option>
                  </select>
                </div>
                {previewNormalizedModify && (
                  <div className="mt-1.5 text-[11px] text-emerald-400 font-mono">
                    {previewNormalizedModify.detected} ← {previewNormalizedModify.toman.toLocaleString('fa-IR')} تومان (
                    {previewNormalizedModify.rial.toLocaleString('fa-IR')} ریال)
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-400 mb-1">دلیل اصلاح:</label>
                <textarea
                  rows={2}
                  placeholder="مثال: ثبت واریزی به ریال، اعمال تخفیف یا کارمزد بانکی..."
                  value={modifyReason}
                  onChange={(e) => setModifyReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              {modifyError && (
                <div className="text-rose-300 bg-rose-500/10 border border-rose-500/30 p-2 rounded-lg">
                  {modifyError}
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModifyModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer"
                >
                  ثبت اصلاحیه و بروزرسانی حسابداری
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: Soft Delete Order */}
      {isDeleteModalOpen && selectedOrderToDelete && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-900/60 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <h3 className="text-base font-bold text-white mb-2 flex items-center gap-2">
              <Trash2 className="w-5 h-5 text-rose-400" />
              حذف سفارش #{selectedOrderToDelete.orderNumber} با حفظ ردپای مالی
            </h3>
            <p className="text-xs text-rose-300 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20 mb-4 leading-relaxed">
              ⚠️ سفارش از فهرست فروش‌های معتبر و جدول حسابداری مشتریان کسر می‌شود تا درآمد تکراری یا نامعتبر باقی نماند.
            </p>

            <form onSubmit={handleConfirmDelete} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">دلیل حذف سفارش (الزامی):</label>
                <textarea
                  rows={2}
                  placeholder="مثال: تراکنش جعلی، برگشت پول به خریدار..."
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-rose-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                >
                  حذف سفارش و کسر از درآمد
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: Set/Override Total Revenue Target */}
      {isSetTotalModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-blue-900/60 rounded-2xl w-full max-w-md p-6 shadow-2xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 mb-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <DollarSign className="w-4 h-4 text-blue-400" />
                تعیین و تنظیم دستی کل درآمد سیستم
              </h3>
              <button
                type="button"
                onClick={() => setIsSetTotalModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSetTotalRevenue} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  مبلغ مورد نظر و انتخاب واحد پول:
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    placeholder="مبلغ را وارد کنید..."
                    value={totalOverrideAmount}
                    onChange={(e) =>
                      setTotalOverrideAmount(e.target.value ? Number(e.target.value) : '')
                    }
                    className="flex-1 bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-sm font-mono focus:outline-none focus:border-blue-500"
                    required
                  />
                  <select
                    value={totalOverrideCurrency}
                    onChange={(e) => setTotalOverrideCurrency(e.target.value as Currency)}
                    className="bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs font-semibold cursor-pointer"
                  >
                    <option value="TOMAN">تومان</option>
                    <option value="RIAL">ریال</option>
                  </select>
                </div>
                {totalOverrideAmount !== '' && (
                  <div className="mt-1 text-[11px] text-blue-400 font-mono">
                    معادل:{' '}
                    {totalOverrideCurrency === 'RIAL'
                      ? `${(Number(totalOverrideAmount) / 10).toLocaleString('fa-IR')} تومان`
                      : `${(Number(totalOverrideAmount) * 10).toLocaleString('fa-IR')} ریال`}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  شرح و دلیل تنظیم دستی (جهت حسابرسی):
                </label>
                <input
                  type="text"
                  placeholder="مثال: تنظیم درآمد پایه فروشگاه، اصلاح حساب دوره‌ای..."
                  value={totalOverrideReason}
                  onChange={(e) => setTotalOverrideReason(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSetTotalModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer"
                >
                  اعمال و ثبت در درآمد کل
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Clear ALL previous revenues (current & archived) & set today's revenue */}
      {isResetRevenueModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/40 rounded-2xl p-5 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Trash2 className="w-4 h-4 text-rose-400" />
                پاک‌سازی درآمدهای قبلی و ثبت درآمد امروز
              </h3>
              <button
                type="button"
                onClick={() => setIsResetRevenueModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-200 leading-relaxed">
              تمامی درآمدهای قبلی (جاری و بایگانی) بدون حذف هیچ سفارش یا کاربری پاک می‌شوند و این ریست پس از اجرا با ری‌استارت‌های بعدی سرور دوباره تکرار نخواهد شد.
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const rawVal = resetTodayAmount.trim();
                const amt = rawVal === '' ? 0 : Math.round(Number(rawVal));
                if (!Number.isFinite(amt) || amt < 0) {
                  setResetRevenueFeedback({ type: 'error', text: 'مبلغ درآمد امروز باید عدد صحیح و غیرمنفی باشد.' });
                  return;
                }
                setResetRevenueLoading(true);
                const res = await resetAllRevenue({
                  todayRevenueToman: amt,
                  note: resetRevenueNote.trim() || undefined,
                  adminName: 'مدیر مالی'
                });
                setResetRevenueLoading(false);
                if (res.success) {
                  setIsResetRevenueModalOpen(false);
                  setResetRevenueFeedback({
                    type: 'success',
                    text:
                      amt > 0
                        ? `تمام درآمدهای قبلی پاک شدند و مبلغ ${amt.toLocaleString('fa-IR')} تومان فقط به‌عنوان درآمد امروز ثبت گردید.`
                        : 'تمام درآمدهای قبلی (جاری و بایگانی) با موفقیت پاک شدند و سفارش‌ها و کاربران کاملاً محفوظ ماندند.'
                  });
                } else {
                  setResetRevenueFeedback({ type: 'error', text: res.error || 'خطا در پاک‌سازی درآمدها' });
                }
              }}
              className="space-y-3"
            >
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  مبلغ دلخواه برای درآمد امروز (تومان — اختیاری، خالی = صفر):
                </label>
                <input
                  type="number"
                  min={0}
                  step={1}
                  placeholder="مثلاً: 1500000"
                  value={resetTodayAmount}
                  onChange={(e) => setResetTodayAmount(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-sm font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  توضیح (اختیاری):
                </label>
                <input
                  type="text"
                  placeholder="مثال: شروع حسابداری جدید از امروز"
                  value={resetRevenueNote}
                  onChange={(e) => setResetRevenueNote(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsResetRevenueModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={resetRevenueLoading}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-50 text-white font-bold cursor-pointer"
                >
                  {resetRevenueLoading ? 'در حال اجرا...' : 'تأیید پاک‌سازی و ثبت'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
