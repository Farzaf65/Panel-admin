import React, { useMemo, useState } from 'react';
import {
  Users,
  Shield,
  ShieldAlert,
  Search,
  CheckCircle2,
  AlertCircle,
  Filter,
  Sparkles,
  RotateCcw,
  CheckSquare,
  Trash2,
  Ban,
  AlertTriangle,
  Bell,
  Lock,
  Unlock,
  UserCheck,
  Gift,
  Zap,
  Globe,
  X,
  RefreshCw,
  Link2,
  Wallet,
  History,
  Award,
  Tag,
  Download,
  FileText,
  Phone,
  Copy
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/currency';
import { User, AbuseProtectionSettings, UserSubscription } from '../types';
import { SendDiscountModal } from './SendDiscountModal';
import {
  countUniqueStartedUsers,
  getPaidPurchaseCountByUser,
  getUserAssignedDiscounts,
  getUserPurchaseMilestone
} from '../utils/purchaseMilestones';

export const UserManagement: React.FC = () => {
  const {
    users,
    orders,
    discounts,
    products,
    updateUserStatus,
    batchUpdateUsersStatus,
    deleteUserAccount,
    batchDeleteUserAccounts,
    purgeTestUsers,
    sendUserWarning,
    abuseSettings,
    updateAbuseSettings,
    adjustUserWallet,
    walletTransactions,
    refreshWalletData,
    currencyDisplay,
    resetUsersFreeTestLimit,
    syncUserSubscription,
    rechargeUserSubscription
  } = useStore();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMode, setFilterMode] = useState<
    | 'all'
    | 'started'
    | 'milestone_buyers'
    | 'active'
    | 'restricted'
    | 'banned'
    | 'free_test_used'
    | 'bot_blocked'
  >('all');
  const [walletModalUser, setWalletModalUser] = useState<User | null>(null);
  const [walletAmount, setWalletAmount] = useState<number | ''>('');
  const [walletDescription, setWalletDescription] = useState<string>('');
  const [walletSubmitting, setWalletSubmitting] = useState<boolean>(false);
  const [walletError, setWalletError] = useState<string | null>(null);
  const [walletNotice, setWalletNotice] = useState<string | null>(null);
  const [isDeposit, setIsDeposit] = useState(true);

  // Multi-selection state
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);

  // Notice & processing state
  const [exportNotice, setExportNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Discount dispatch modal state
  const [discountModalTarget, setDiscountModalTarget] = useState<{
    user: User;
    milestone: 1 | 2 | null;
  } | null>(null);

  // Free Test Switch (WireGuard, DNS & OpenVPN) state
  const [resetWgSwitch, setResetWgSwitch] = useState(true);
  const [resetDnsSwitch, setResetDnsSwitch] = useState(true);
  const [resetOvpnSwitch, setResetOvpnSwitch] = useState(true);
  const [isConfirmResetAllFreeTestOpen, setIsConfirmResetAllFreeTestOpen] = useState(false);

  // OpenVPN Subscription Sync & Recharge Modal state
  const [subModalUserId, setSubModalUserId] = useState<number | null>(null);
  const [syncingSubId, setSyncingSubId] = useState<string | null>(null);
  const [rechargeTargetSub, setRechargeTargetSub] = useState<UserSubscription | null>(null);
  const [rechargePlanId, setRechargePlanId] = useState<string>('ovpn_42gb');
  const [rechargeMode, setRechargeMode] = useState<'plan' | 'custom'>('plan');
  const [rechargeCustomGb, setRechargeCustomGb] = useState<string>('42');
  const [rechargeCustomDays, setRechargeCustomDays] = useState<string>('30');
  const [rechargeUnlimited, setRechargeUnlimited] = useState<boolean>(false);
  const [rechargeResetUsage, setRechargeResetUsage] = useState<boolean>(true);
  const [rechargingSubId, setRechargingSubId] = useState<string | null>(null);
  const [subModalNotice, setSubModalNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Batch status action confirmation modal
  const [pendingBatchConfirm, setPendingBatchConfirm] = useState<
    null | { type: 'status'; status: 'active' | 'restricted' | 'banned' }
  >(null);

  // Complete user account deletion state
  const [deletingAccountUser, setDeletingAccountUser] = useState<User | null>(null);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState(false);
  const [isPurgeTestUsersModalOpen, setIsPurgeTestUsersModalOpen] = useState(false);

  // Anti-Abuse Settings Modal state
  const [isAbuseModalOpen, setIsAbuseModalOpen] = useState(false);
  const [abuseForm, setAbuseForm] = useState<AbuseProtectionSettings>({
    isEnabled: true,
    timeWindowMinutes: 10,
    maxOrderAbandons: 3,
    maxUnfinishedRequests: 4,
    actionOnAbuse: 'restrict',
    warningMessage: '⚠️ **اخطار سیستم امنیت ربات:**\n\nفعالیت تکراری و غیرعادی در حساب شما ثبت شده است (مانند لغو پی‌درپی فرآیند خرید یا شروع مکرر سفارش‌های ناتمام).\nلطفاً از تکرار درخواست‌های غیرضروری خودداری فرمایید. در صورت تکرار، حساب شما به‌صورت خودکار محدود خواهد شد.',
    restrictedMessage: 'حساب شما به دلیل استفاده غیرعادی و تکرار درخواست‌های غیرضروری محدود شده است. برای بررسی و رفع محدودیت، با پشتیبانی در ارتباط باشید.'
  });

  // Warn User Modal state
  const [warnModalUser, setWarnModalUser] = useState<User | null>(null);
  const [warnText, setWarnText] = useState('');

  const [copiedFeedbackKey, setCopiedFeedbackKey] = useState<string | null>(null);

  const showNotice = (text: string, type: 'success' | 'error' = 'success', duration = 5000) => {
    setExportNotice({ type, text });
    setTimeout(() => setExportNotice(null), duration);
  };

  const triggerCopiedBadge = (key: string) => {
    setCopiedFeedbackKey(key);
    setTimeout(() => {
      setCopiedFeedbackKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const copyTextSafely = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch {
      // Fallback below
    }
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  };

  // Deduplicated numeric /start users & paid milestone calculations
  const uniqueStartedUsersCount = useMemo(() => countUniqueStartedUsers(users), [users]);
  const milestoneBuyersCount = useMemo(
    () =>
      users.filter((u) => getUserPurchaseMilestone(orders, u) !== null)
        .length,
    [users, orders]
  );

  const wgRestrictedUsers = users.filter((u) => Boolean(u.hasUsedFreeTestWg));
  const dnsRestrictedUsers = users.filter((u) => Boolean(u.hasUsedFreeTestDns));
  const ovpnRestrictedUsers = users.filter((u) => Boolean(u.hasUsedFreeTestOvpn));
  const freeTestLimitedUsers = users.filter((u) => Boolean(u.hasUsedFreeTestWg || u.hasUsedFreeTestDns || u.hasUsedFreeTestOvpn));
  const botBlockedUsers = users.filter((u) => Boolean(u.hasBlockedBot));
  const ovpnServicePlans = products.find((p) => p.id === 'srv_openvpn')?.plans || [];
  const subModalUser = subModalUserId !== null ? users.find((u) => u.id === subModalUserId) || null : null;

  const getSelectedFreeTestServices = (): Array<'wg' | 'dns' | 'ovpn'> => {
    const list: Array<'wg' | 'dns' | 'ovpn'> = [];
    if (resetWgSwitch) list.push('wg');
    if (resetDnsSwitch) list.push('dns');
    if (resetOvpnSwitch) list.push('ovpn');
    return list;
  };

  const filteredUsers = users.filter((u) => {
    const uStatus = u.status || (u.isBlocked ? 'banned' : 'active');
    const isStarted = Boolean(u.hasStartedBot || u.firstStartedAt || u.registeredAt);
    const milestone = getUserPurchaseMilestone(orders, u);

    if (filterMode === 'started' && !isStarted) return false;
    if (filterMode === 'milestone_buyers' && milestone === null) return false;
    if (filterMode === 'active' && uStatus !== 'active') return false;
    if (filterMode === 'restricted' && uStatus !== 'restricted') return false;
    if (filterMode === 'banned' && uStatus !== 'banned') return false;
    if (filterMode === 'free_test_used' && !u.hasUsedFreeTestWg && !u.hasUsedFreeTestDns && !u.hasUsedFreeTestOvpn) return false;
    if (filterMode === 'bot_blocked' && !u.hasBlockedBot) return false;

    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      u.firstName.toLowerCase().includes(q) ||
      (u.lastName && u.lastName.toLowerCase().includes(q)) ||
      (u.username && u.username.toLowerCase().includes(q)) ||
      String(u.id).includes(q)
    );
  });

  // Multi-select handlers
  const handleToggleSelectAll = () => {
    if (filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length) {
      setSelectedUserIds([]);
    } else {
      setSelectedUserIds(filteredUsers.map((u) => u.id));
    }
  };

  const handleToggleSelectUser = (id: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(id) ? prev.filter((uid) => uid !== id) : [...prev, id]
    );
  };

  // Batch actions
  const executeBatchConfirm = async () => {
    if (!pendingBatchConfirm || selectedUserIds.length === 0) return;
    setIsProcessing(true);
    const count = selectedUserIds.length;
    const status = pendingBatchConfirm.status;
    await batchUpdateUsersStatus(selectedUserIds, status, `تغییر وضعیت گروهی به ${status}`);
    setSelectedUserIds([]);
    showNotice(`وضعیت ${count} کاربر با موفقیت به «${status === 'active' ? 'فعال' : status === 'restricted' ? 'محدود' : 'مسدود'}» تغییر یافت.`);
    setPendingBatchConfirm(null);
    setIsProcessing(false);
  };

  // Free test limit reset handlers (single, selected, all)
  const formatResetServiceNames = (services: Array<'wg' | 'dns' | 'ovpn'>) =>
    services.map((s) => (s === 'wg' ? 'WireGuard' : s === 'dns' ? 'DNS' : 'OpenVPN')).join('، ');

  const handleResetFreeTestSingle = async (user: User, service: 'wg' | 'dns' | 'ovpn' | 'both' | 'all') => {
    setIsProcessing(true);
    const res = await resetUsersFreeTestLimit({
      targetMode: 'single',
      userIds: [user.id],
      services: service
    });
    setIsProcessing(false);
    if (res.success) {
      const lbl =
        service === 'all'
          ? 'WireGuard، DNS و OpenVPN'
          : service === 'both'
            ? 'WireGuard و DNS'
            : service === 'wg'
              ? 'WireGuard'
              : service === 'ovpn'
                ? 'OpenVPN'
                : 'DNS';
      showNotice(`✅ محدودیت تست رایگان ${lbl} برای کاربر ${user.firstName} برداشته شد و مجدداً امکان دریافت تست دارد.`);
    } else {
      showNotice(res.error || 'خطا در رفع محدودیت تست رایگان', 'error');
    }
  };

  const handleResetFreeTestSelected = async () => {
    const services = getSelectedFreeTestServices();
    if (services.length === 0) {
      showNotice('لطفاً حداقل یکی از سوئیچ‌های WireGuard، DNS یا OpenVPN را روشن کنید.', 'error');
      return;
    }
    if (selectedUserIds.length === 0) {
      showNotice('لطفاً ابتدا یک یا چند کاربر را از جدول زیر انتخاب (تیک) کنید.', 'error');
      return;
    }
    setIsProcessing(true);
    const res = await resetUsersFreeTestLimit({
      targetMode: 'selected',
      userIds: selectedUserIds,
      services
    });
    setIsProcessing(false);
    if (res.success) {
      const lbl = formatResetServiceNames(services);
      showNotice(`✅ محدودیت تست رایگان (${lbl}) برای ${res.resetCount} کاربر انتخاب‌شده با موفقیت برداشته شد.`);
    } else {
      showNotice(res.error || 'خطا در رفع محدودیت تست رایگان', 'error');
    }
  };

  const handleConfirmResetFreeTestAll = async () => {
    const services = getSelectedFreeTestServices();
    if (services.length === 0) {
      showNotice('لطفاً حداقل یکی از سوئیچ‌های WireGuard، DNS یا OpenVPN را روشن کنید.', 'error');
      setIsConfirmResetAllFreeTestOpen(false);
      return;
    }
    setIsProcessing(true);
    const res = await resetUsersFreeTestLimit({
      targetMode: 'all',
      services
    });
    setIsConfirmResetAllFreeTestOpen(false);
    setIsProcessing(false);
    if (res.success) {
      const lbl = formatResetServiceNames(services);
      showNotice(`✅ محدودیت تست رایگان (${lbl}) برای ${res.resetCount} کاربر به‌صورت همزمان برداشته شد.`);
    } else {
      showNotice(res.error || 'خطا در رفع محدودیت همگانی تست رایگان', 'error');
    }
  };

  const handleSyncSingleSubscription = async (userId: number, subId: string) => {
    setSyncingSubId(subId);
    setSubModalNotice(null);
    const res = await syncUserSubscription(userId, subId);
    setSyncingSubId(null);
    if (res.success) {
      setSubModalNotice({ type: 'success', text: '✅ اطلاعات اشتراک با پنل زنده OpenVPN (GassLight) همگام‌سازی شد.' });
    } else {
      setSubModalNotice({ type: 'error', text: res.error || 'خطا در همگام‌سازی اشتراک با پنل OpenVPN' });
    }
  };

  const handleOpenRechargeSub = (sub: UserSubscription) => {
    setRechargeTargetSub(sub);
    const matchedPlan = ovpnServicePlans.find((p) => p.id === sub.planId);
    if (matchedPlan) {
      setRechargePlanId(matchedPlan.id);
      setRechargeMode('plan');
    } else if (ovpnServicePlans[0]) {
      setRechargePlanId(ovpnServicePlans[0].id);
      setRechargeMode('plan');
    } else {
      setRechargeMode('custom');
    }
    setRechargeUnlimited(Boolean(sub.isUnlimited));
    setRechargeCustomGb(sub.trafficTotalGB ? String(sub.trafficTotalGB) : '42');
    setRechargeCustomDays(sub.durationDays ? String(sub.durationDays) : '30');
    setRechargeResetUsage(true);
    setSubModalNotice(null);
  };

  const handleConfirmRechargeSub = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subModalUser || !rechargeTargetSub) return;
    setRechargingSubId(rechargeTargetSub.id);
    setSubModalNotice(null);

    const payload =
      rechargeMode === 'plan'
        ? { planId: rechargePlanId, resetUsage: rechargeResetUsage }
        : {
            isUnlimited: rechargeUnlimited,
            trafficGB: rechargeUnlimited ? 0 : Math.max(0.1, Number(rechargeCustomGb) || 0),
            durationDays: Math.max(1, Number(rechargeCustomDays) || 30),
            resetUsage: rechargeResetUsage
          };

    const res = await rechargeUserSubscription(subModalUser.id, rechargeTargetSub.id, payload);
    setRechargingSubId(null);
    if (res.success) {
      setRechargeTargetSub(null);
      setSubModalNotice({
        type: 'success',
        text: '✅ شارژ مجدد و تنظیم دقیق حجم/اعتبار در دیتابیس و سرور OpenVPN با موفقیت اعمال شد.'
      });
    } else {
      setSubModalNotice({ type: 'error', text: res.error || 'خطا در شارژ مجدد اشتراک' });
    }
  };


  // Complete User Account Deletion Handler
  const handleConfirmDeleteUserAccount = async () => {
    if (!deletingAccountUser) return;
    setIsProcessing(true);
    await deleteUserAccount(deletingAccountUser.id);
    setDeletingAccountUser(null);
    setIsProcessing(false);
    showNotice('حساب کاربری با موفقیت به‌طور کامل و دائم حذف شد.');
  };

  // Batch Delete Accounts Handler
  const handleConfirmBatchDeleteAccounts = async () => {
    if (selectedUserIds.length === 0) return;
    setIsProcessing(true);
    const count = await batchDeleteUserAccounts(selectedUserIds);
    setSelectedUserIds([]);
    setIsBatchDeleteModalOpen(false);
    setIsProcessing(false);
    showNotice(`تعداد ${count} حساب کاربری انتخاب‌شده به‌طور دائم حذف گردید.`);
  };

  // Master Purge Test Users Handler
  const handleConfirmPurgeTestUsers = async () => {
    setIsProcessing(true);
    const count = await purgeTestUsers();
    setIsPurgeTestUsersModalOpen(false);
    setIsProcessing(false);
    showNotice(`تعداد ${count} حساب آزمایشی و تستی با موفقیت پاک‌سازی شدند.`);
  };

  // Send Warning Submit
  const handleSendWarningSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warnModalUser || !warnText.trim()) return;
    setIsProcessing(true);
    await sendUserWarning(warnModalUser.id, warnText.trim());
    setIsProcessing(false);
    setWarnModalUser(null);
    setWarnText('');
    showNotice(`اخطار امنیتی به تلگرام کاربر ${warnModalUser.firstName} ارسال گردید.`);
  };

  const openWarnModal = (user: User) => {
    setWarnModalUser(user);
    setWarnText(
      `⚠️ **اخطار مدیریت سیستم:**\n\nکاربر گرامی ${user.firstName}، فعالیت نامتعارف یا استفاده تکراری در حساب شما ثبت شده است.\nلطفاً نسبت به رعایت قوانین استفاده از خدمات دقت فرمایید؛ در صورت تکرار، حساب شما مسدود یا محدود خواهد شد.`
    );
  };

  // Open Abuse Settings Modal
  const openAbuseModal = () => {
    if (abuseSettings) {
      setAbuseForm(abuseSettings);
    }
    setIsAbuseModalOpen(true);
  };

  const handleSaveAbuseSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    await updateAbuseSettings(abuseForm);
    setIsProcessing(false);
    setIsAbuseModalOpen(false);
    showNotice('تنظیمات هوشمند مقابله با رفتارهای تکراری و سوءاستفاده با موفقیت ذخیره شد.');
  };

  const handleWalletSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletModalUser || !walletAmount) return;
    const numericAmount = Math.round(Number(walletAmount));
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setWalletError('مبلغ تراکنش باید عددی بزرگتر از صفر باشد.');
      return;
    }

    const liveUser = users.find((u) => u.id === walletModalUser.id) || walletModalUser;
    if (!isDeposit && numericAmount > (liveUser.walletBalanceToman || 0)) {
      setWalletError(
        `موجودی فعلی کاربر (${Number(liveUser.walletBalanceToman || 0).toLocaleString('fa-IR')} تومان) برای کسر این مبلغ کافی نیست.`
      );
      return;
    }

    setWalletError(null);
    setWalletNotice(null);
    setWalletSubmitting(true);

    const desc =
      walletDescription.trim() ||
      (isDeposit ? 'افزایش دستی موجودی کیف پول توسط مدیر' : 'کاهش دستی موجودی کیف پول توسط مدیر');

    const res = await adjustUserWallet({
      userId: walletModalUser.id,
      action: isDeposit ? 'credit' : 'debit',
      amountToman: numericAmount,
      description: desc,
      adminName: 'مدیر سیستم',
      notifyUser: true
    });

    setWalletSubmitting(false);

    if (!res.success) {
      setWalletError(res.error || 'خطا در ثبت تراکنش کیف پول');
      return;
    }

    setWalletAmount('');
    setWalletDescription('');
    setWalletNotice(
      isDeposit
        ? `مبلغ ${numericAmount.toLocaleString('fa-IR')} تومان به کیف پول اضافه شد.`
        : `مبلغ ${numericAmount.toLocaleString('fa-IR')} تومان از کیف پول کسر شد.`
    );
    showNotice(
      `موجودی کیف پول ${liveUser.firstName} با موفقیت به‌روزرسانی شد (${Number(res.walletBalance || 0).toLocaleString('fa-IR')} تومان).`
    );
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Users className="w-5 h-5 text-blue-400" />
            مدیریت هوشمند کاربران، محدودیت‌ها و تخفیف‌ها (<span className="font-mono tabular-nums">{uniqueStartedUsersCount}</span> استارت یکتا)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            شمارش دقیق کاربران استارت‌زده بدون تکرار، مدیریت خریداران اول و دوم و ارسال کد تخفیف مستقیم در تلگرام
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Anti-Abuse System Settings Button */}
          <button
            onClick={openAbuseModal}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-xs font-bold transition-all cursor-pointer shadow-sm"
            title="تنظیم حساسیت و قوانین هوشمند جلوگیری از استفاده مکرر و بیهوده از ربات"
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>تنظیمات هوشمند امنیت و ضدسوءاستفاده</span>
          </button>

          {/* Master Purge Mock / Test Users Button */}
          <button
            onClick={() => setIsPurgeTestUsersModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-purple-500/10 hover:bg-purple-500/20 text-purple-300 border border-purple-500/30 text-xs font-semibold transition-all cursor-pointer shadow-sm"
            title="پاک‌سازی کامل کاربران آزمایشی و تستی"
          >
            <Trash2 className="w-3.5 h-3.5 text-purple-400" />
            <span>پاک‌سازی کاربران آزمایشی</span>
          </button>
        </div>
      </div>

      {/* Phone Separation (Iranian vs Non-Iranian), 60-Chunk HTML/PDF Export & Bot-Blocker Export Toolkit */}
      {(() => {
        const isIranPhone = (raw?: string) => {
          if (!raw) return false;
          const d = String(raw).replace(/[^\d+]/g, '');
          return d.startsWith('+98') || d.startsWith('0098') || d.startsWith('989') || d.startsWith('09') || (d.length === 10 && d.startsWith('9'));
        };
        const escapeHtml = (s: string) =>
          String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        const cleanPhoneDisplay = (raw: string) => String(raw).trim();
        const usersWithPhone = users.filter((u) => Boolean(u.phoneNumber && String(u.phoneNumber).trim()));
        const iranianPhones = Array.from(new Set(usersWithPhone.filter((u) => isIranPhone(u.phoneNumber)).map((u) => cleanPhoneDisplay(u.phoneNumber!))));
        const nonIranianPhones = Array.from(new Set(usersWithPhone.filter((u) => !isIranPhone(u.phoneNumber)).map((u) => cleanPhoneDisplay(u.phoneNumber!))));
        const botBlockedPhones = Array.from(
          new Set(
            usersWithPhone
              .filter((u) => Boolean(u.hasBlockedBot))
              .map((u) => cleanPhoneDisplay(u.phoneNumber!))
          )
        );

        const chunkInto60 = (items: string[]) => {
          const chunks: string[][] = [];
          for (let i = 0; i < items.length; i += 60) chunks.push(items.slice(i, i + 60));
          return chunks;
        };

        const buildChunkedHtmlDoc = (title: string, phones: string[]) => {
          const safeTitle = escapeHtml(title);
          const chunks = chunkInto60(phones);
          const sectionsHtml = chunks
            .map(
              (chunk, idx) => `
              <div class="chunk">
                <div class="chunk-header">
                  <h3>دسته ${idx + 1} (${chunk.length} شماره)</h3>
                  <button onclick="navigator.clipboard.writeText(document.getElementById('c${idx}').innerText).then(()=>this.innerText='کپی شد ✓')">کپی کل این ۶۰ شماره</button>
                </div>
                <pre id="c${idx}">${chunk.map(escapeHtml).join('\n')}</pre>
              </div>`
            )
            .join('');
          return `<!DOCTYPE html><html lang="fa" dir="rtl"><head><meta charset="utf-8"/><title>${safeTitle}</title>
            <style>
              body{font-family:tahoma,sans-serif;background:#0f172a;color:#e2e8f0;padding:24px;line-height:1.6}
              h1{font-size:18px;margin:0 0 6px} .meta{color:#94a3b8;font-size:12px;margin-bottom:20px}
              .chunk{background:#1e293b;border:1px solid #334155;border-radius:12px;padding:16px;margin-bottom:16px;page-break-inside:avoid}
              .chunk-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
              .chunk-header h3{margin:0;font-size:14px;color:#38bdf8}
              button{background:#0284c7;color:#fff;border:0;border-radius:8px;padding:6px 12px;cursor:pointer;font-size:12px}
              pre{direction:ltr;text-align:left;font-family:monospace;background:#020617;padding:12px;border-radius:8px;margin:0;font-size:12px;white-space:pre-wrap}
              @media print{body{background:#fff;color:#000}.chunk{background:#fff;border:1px solid #ccc}pre{background:#f8fafc;color:#000}button{display:none}}
            </style></head><body>
            <h1>${safeTitle}</h1>
            <div class="meta">تعداد کل: ${phones.length} شماره • دسته‌بندی ۶۰تایی برای کپی آسان • تاریخ خروجی: ${new Date().toLocaleString('fa-IR')}</div>
            ${sectionsHtml || '<p>شماره‌ای یافت نشد.</p>'}
            </body></html>`;
        };

        const downloadHtmlFile = (filename: string, title: string, phones: string[]) => {
          if (phones.length === 0) {
            showNotice('هیچ شماره تماسی در این دسته برای خروجی یافت نشد.', 'error');
            return;
          }
          const html = buildChunkedHtmlDoc(title, phones);
          const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = filename;
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
          showNotice(`✅ فایل HTML (${phones.length} شماره در دسته‌های ۶۰تایی) دانلود شد.`);
        };

        const printPdfExport = (title: string, phones: string[]) => {
          if (phones.length === 0) {
            showNotice('هیچ شماره تماسی در این دسته برای خروجی PDF یافت نشد.', 'error');
            return;
          }
          const html = buildChunkedHtmlDoc(title, phones);
          const iframe = document.createElement('iframe');
          iframe.style.position = 'fixed';
          iframe.style.right = '0';
          iframe.style.bottom = '0';
          iframe.style.width = '0';
          iframe.style.height = '0';
          iframe.style.border = '0';
          document.body.appendChild(iframe);
          iframe.onload = () => {
            setTimeout(() => {
              iframe.contentWindow?.focus();
              iframe.contentWindow?.print();
              setTimeout(() => iframe.remove(), 2000);
            }, 150);
          };
          iframe.srcdoc = html;
          showNotice(`✅ نسخه چاپی / PDF (${phones.length} شماره در دسته‌های ۶۰تایی) آماده شد.`);
        };

        const copyNumbersList = (label: string, phones: string[]) => {
          if (phones.length === 0) {
            showNotice('شماره‌ای برای کپی وجود ندارد.', 'error');
            return;
          }
          navigator.clipboard?.writeText(phones.join('\n')).catch(() => {});
          showNotice(`✅ ${phones.length} شماره (${label}) در کلیپ‌بورد کپی شد.`);
        };

        const handleDeletePhonesAction = async (allPhones: boolean) => {
          if (!allPhones && selectedUserIds.length === 0) {
            showNotice('ابتدا حداقل یک کاربر را از جدول انتخاب کنید.', 'error');
            return;
          }
          setIsProcessing(true);
          try {
            const res = await fetch('/api/users/delete-phones', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                all: allPhones,
                userIds: allPhones ? undefined : selectedUserIds,
                adminName: 'مدیر سیستم'
              })
            });
            const data = await res.json();
            if (res.ok && data?.success) {
              showNotice(`✅ ${data.count || 0} شماره تماس بدون حذف حساب یا سفارش‌ها پاک شد.`);
            } else {
              showNotice(data?.error || 'خطا در حذف شماره‌ها', 'error');
            }
          } catch (err: any) {
            showNotice(err?.message || 'خطا در ارتباط با سرور', 'error');
          } finally {
            setIsProcessing(false);
          }
        };

        return (
          <div className="bg-slate-900/90 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-cyan-400" />
                <span className="font-bold text-white">مدیریت و خروجی شماره‌های تماس (دسته‌بندی ۶۰تایی HTML / PDF)</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono tabular-nums">
                <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  ایرانی: {iranianPhones.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                  غیرایرانی: {nonIranianPhones.length}
                </span>
                <span className="px-2 py-0.5 rounded bg-rose-500/15 text-rose-300 border border-rose-500/30">
                  بلاک‌کنندگان ربات: {botBlockedPhones.length}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => downloadHtmlFile('iranian-phones-60chunk.html', 'شماره‌های ایرانی (دسته‌بندی ۶۰تایی)', iranianPhones)}
                className="px-3 py-1.5 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-200 border border-emerald-500/35 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>HTML ایرانی ({iranianPhones.length})</span>
              </button>
              <button
                type="button"
                onClick={() => printPdfExport('شماره‌های ایرانی (دسته‌بندی ۶۰تایی)', iranianPhones)}
                className="px-3 py-1.5 rounded-xl bg-emerald-950/60 hover:bg-emerald-900/60 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF ایرانی</span>
              </button>
              <button
                type="button"
                onClick={() => downloadHtmlFile('foreign-phones-60chunk.html', 'شماره‌های غیرایرانی (دسته‌بندی ۶۰تایی)', nonIranianPhones)}
                className="px-3 py-1.5 rounded-xl bg-indigo-600/20 hover:bg-indigo-600/35 text-indigo-200 border border-indigo-500/35 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>HTML غیرایرانی ({nonIranianPhones.length})</span>
              </button>
              <button
                type="button"
                onClick={() => printPdfExport('شماره‌های غیرایرانی (دسته‌بندی ۶۰تایی)', nonIranianPhones)}
                className="px-3 py-1.5 rounded-xl bg-indigo-950/60 hover:bg-indigo-900/60 text-indigo-300 border border-indigo-500/30 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>PDF غیرایرانی</span>
              </button>
              <button
                type="button"
                onClick={() => downloadHtmlFile('bot-blocked-phones.html', 'شماره تماس بلاک‌کنندگان ربات', botBlockedPhones)}
                className="px-3 py-1.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/35 text-rose-200 border border-rose-500/35 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>خروجی بلاک‌کنندگان ({botBlockedPhones.length})</span>
              </button>
              <button
                type="button"
                onClick={() => copyNumbersList('بلاک‌کنندگان ربات', botBlockedPhones)}
                className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>کپی بلاک‌کنندگان</span>
              </button>
              <button
                type="button"
                disabled={isProcessing || selectedUserIds.length === 0}
                onClick={() => handleDeletePhonesAction(false)}
                className="px-3 py-1.5 rounded-xl bg-amber-600/15 hover:bg-amber-600/30 disabled:opacity-40 text-amber-200 border border-amber-500/30 font-semibold flex items-center gap-1.5 cursor-pointer mr-auto"
                title="حذف فقط شماره تماس کاربران انتخاب‌شده بدون حذف حساب یا سفارش"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف شماره انتخاب‌شده‌ها ({selectedUserIds.length})</span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Stats Counter Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
        <div
          onClick={() => setFilterMode('started')}
          className="p-3.5 rounded-xl bg-slate-900 border border-cyan-500/30 hover:border-cyan-400/60 flex items-center justify-between cursor-pointer transition-colors"
          title="تعداد کاربران یکتا که ربات را استارت زده‌اند (استارت تکراری شمارش نمی‌شود)"
        >
          <div>
            <span className="text-cyan-300 block text-[11px]">کاربران استارت‌زده (یکتا)</span>
            <span className="text-base font-bold text-white font-mono tabular-nums mt-0.5 block">
              {uniqueStartedUsersCount} نفر
            </span>
          </div>
          <Users className="w-5 h-5 text-cyan-400" />
        </div>

        <div
          onClick={() => setFilterMode('milestone_buyers')}
          className="p-3.5 rounded-xl bg-slate-900 border border-amber-500/30 hover:border-amber-400/60 flex items-center justify-between cursor-pointer transition-colors"
          title="خریداران بار اول و بار دوم واجد شرایط دریافت کد تخفیف"
        >
          <div>
            <span className="text-amber-300 block text-[11px]">خریدار اول و دوم</span>
            <span className="text-base font-bold text-amber-400 font-mono tabular-nums mt-0.5 block">
              {milestoneBuyersCount} نفر
            </span>
          </div>
          <Award className="w-5 h-5 text-amber-400" />
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block text-[11px]">کاربران فعال</span>
            <span className="text-base font-bold text-emerald-400 font-mono tabular-nums mt-0.5 block">
              {users.filter(u => (!u.status || u.status === 'active') && !u.isBlocked).length}
            </span>
          </div>
          <UserCheck className="w-5 h-5 text-emerald-400" />
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block text-[11px]">کاربران محدود شده</span>
            <span className="text-base font-bold text-amber-400 font-mono tabular-nums mt-0.5 block">
              {users.filter(u => u.status === 'restricted').length}
            </span>
          </div>
          <Lock className="w-5 h-5 text-amber-400" />
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-slate-400 block text-[11px]">کاربران مسدود شده</span>
            <span className="text-base font-bold text-rose-400 font-mono tabular-nums mt-0.5 block">
              {users.filter(u => u.status === 'banned' || u.isBlocked).length}
            </span>
          </div>
          <Ban className="w-5 h-5 text-rose-400" />
        </div>

        <div
          onClick={() => setFilterMode('free_test_used')}
          className="p-3.5 rounded-xl bg-slate-900 border border-slate-800 hover:border-purple-500/40 flex items-center justify-between cursor-pointer transition-colors"
        >
          <div>
            <span className="text-slate-400 block text-[11px]">مصرف تست رایگان</span>
            <span className="text-base font-bold text-purple-300 font-mono tabular-nums mt-0.5 block">
              {freeTestLimitedUsers.length}
            </span>
          </div>
          <Gift className="w-5 h-5 text-purple-400" />
        </div>
      </div>

      {/* Free Test Restriction Unlock Switch Panel (WireGuard, DNS & OpenVPN) */}
      <div className="bg-slate-900/95 border border-purple-500/30 rounded-2xl p-4 sm:p-5 space-y-4 shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Gift className="w-4 h-4 text-purple-400" />
              سوئیچ رفع محدودیت تست رایگان (WireGuard، DNS و OpenVPN)
            </h3>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              کاربرانی که قبلاً سهمیه تست رایگان را دریافت کرده‌اند با حفظ سوابق سفارش در دیتابیس، برای تک کاربر، چند کاربر انتخاب‌شده یا همگی به‌صورت همزمان آزاد شوند.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            {/* Switch: WireGuard */}
            <button
              type="button"
              onClick={() => setResetWgSwitch((v) => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                resetWgSwitch
                  ? 'bg-sky-500/15 border-sky-400/50 text-sky-200 font-bold'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400'
              }`}
            >
              <Zap className={`w-3.5 h-3.5 ${resetWgSwitch ? 'text-sky-400' : 'text-slate-500'}`} />
              <span>تست WireGuard ({wgRestrictedUsers.length} محدود)</span>
              <span
                className={`w-8 h-4 rounded-full relative transition-colors ${
                  resetWgSwitch ? 'bg-sky-500' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${
                    resetWgSwitch ? 'left-0.5' : 'right-0.5'
                  }`}
                />
              </span>
            </button>

            {/* Switch: DNS */}
            <button
              type="button"
              onClick={() => setResetDnsSwitch((v) => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                resetDnsSwitch
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200 font-bold'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400'
              }`}
            >
              <Globe className={`w-3.5 h-3.5 ${resetDnsSwitch ? 'text-emerald-400' : 'text-slate-500'}`} />
              <span>تست DNS ({dnsRestrictedUsers.length} محدود)</span>
              <span
                className={`w-8 h-4 rounded-full relative transition-colors ${
                  resetDnsSwitch ? 'bg-emerald-500' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${
                    resetDnsSwitch ? 'left-0.5' : 'right-0.5'
                  }`}
                />
              </span>
            </button>

            {/* Switch: OpenVPN */}
            <button
              type="button"
              onClick={() => setResetOvpnSwitch((v) => !v)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl border transition-all cursor-pointer ${
                resetOvpnSwitch
                  ? 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200 font-bold'
                  : 'bg-slate-800/70 border-slate-700 text-slate-400'
              }`}
            >
              <Lock className={`w-3.5 h-3.5 ${resetOvpnSwitch ? 'text-cyan-400' : 'text-slate-500'}`} />
              <span>تست OpenVPN ({ovpnRestrictedUsers.length} محدود)</span>
              <span
                className={`w-8 h-4 rounded-full relative transition-colors ${
                  resetOvpnSwitch ? 'bg-cyan-500' : 'bg-slate-600'
                }`}
              >
                <span
                  className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${
                    resetOvpnSwitch ? 'left-0.5' : 'right-0.5'
                  }`}
                />
              </span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs">
          <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
            <span>کاربران دارای محدودیت تست: <strong className="text-purple-300 font-mono">{freeTestLimitedUsers.length}</strong> نفر</span>
            <span>•</span>
            <span>انتخاب‌شده از جدول: <strong className="text-indigo-300 font-mono">{selectedUserIds.length}</strong> نفر</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleResetFreeTestSelected}
              disabled={isProcessing || selectedUserIds.length === 0 || (!resetWgSwitch && !resetDnsSwitch && !resetOvpnSwitch)}
              className="px-3.5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 disabled:opacity-45 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
            >
              <CheckSquare className="w-3.5 h-3.5" />
              <span>رفع محدودیت انتخاب‌شده‌ها ({selectedUserIds.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setIsConfirmResetAllFreeTestOpen(true)}
              disabled={isProcessing || freeTestLimitedUsers.length === 0 || (!resetWgSwitch && !resetDnsSwitch && !resetOvpnSwitch)}
              className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 disabled:opacity-45 text-white font-bold flex items-center gap-1.5 cursor-pointer transition-all shadow-sm"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>رفع محدودیت همزمان همه کاربران ({freeTestLimitedUsers.length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Export notification */}
      {exportNotice && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 animate-fadeIn ${
            exportNotice.type === 'error'
              ? 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              : 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
          }`}
        >
          {exportNotice.type === 'error' ? (
            <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          )}
          <span>{exportNotice.text}</span>
        </div>
      )}

      {/* Floating / Sticky Bulk Action Bar (when rows are selected) */}
      {selectedUserIds.length > 0 && (
        <div className="bg-indigo-950/80 border border-indigo-500/40 p-4 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs shadow-xl animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-white font-mono text-sm">{selectedUserIds.length}</span>
            <span className="text-indigo-200">کاربر انتخاب شده است. عملیات همزمان:</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* Batch Free Test Unlock */}
            <button
              onClick={handleResetFreeTestSelected}
              disabled={isProcessing || (!resetWgSwitch && !resetDnsSwitch && !resetOvpnSwitch)}
              className="px-3 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm disabled:opacity-50"
              title="رفع محدودیت دریافت تست رایگان برای انتخاب‌شده‌ها مطابق سوئیچ‌های بالا"
            >
              <Gift className="w-3.5 h-3.5" />
              <span>رفع محدودیت تست رایگان ({selectedUserIds.length})</span>
            </button>

            {/* Batch Restrict */}
            <button
              onClick={() => setPendingBatchConfirm({ type: 'status', status: 'restricted' })}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="محدودسازی دسترسی به منوها برای تمامی انتخاب‌شده‌ها"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>محدودسازی ({selectedUserIds.length})</span>
            </button>

            {/* Batch Ban */}
            <button
              onClick={() => setPendingBatchConfirm({ type: 'status', status: 'banned' })}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="مسدودسازی کامل برای تمامی انتخاب‌شده‌ها"
            >
              <Ban className="w-3.5 h-3.5" />
              <span>مسدودسازی ({selectedUserIds.length})</span>
            </button>

            {/* Batch Unrestrict / Unban */}
            <button
              onClick={() => setPendingBatchConfirm({ type: 'status', status: 'active' })}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="فعال‌سازی مجدد و رفع محدودیت"
            >
              <Unlock className="w-3.5 h-3.5" />
              <span>رفع محدودیت ({selectedUserIds.length})</span>
            </button>

            {/* Batch Complete Account Deletion */}
            <button
              onClick={() => setIsBatchDeleteModalOpen(true)}
              disabled={isProcessing}
              className="px-3 py-1.5 rounded-xl bg-rose-700/90 hover:bg-rose-600 text-white font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
              title="حذف کامل و دائمی حساب‌های کاربری انتخاب‌شده"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف حساب‌ها ({selectedUserIds.length})</span>
            </button>

            {/* Deselect All */}
            <button
              onClick={() => setSelectedUserIds([])}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
            >
              لغو انتخاب
            </button>
          </div>
        </div>
      )}

      {/* Filters & Search Toolbar */}
      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-slate-400 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" /> فیلتر:
          </span>
          <button
            onClick={() => setFilterMode('all')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterMode === 'all'
                ? 'bg-blue-600 text-white font-bold'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            همه کاربران ({users.length})
          </button>
          <button
            onClick={() => setFilterMode('active')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterMode === 'active'
                ? 'bg-emerald-600 text-white font-bold'
                : 'bg-slate-800 text-emerald-400 hover:bg-slate-700 border border-emerald-500/20'
            }`}
          >
            فعال
          </button>
          <button
            onClick={() => setFilterMode('restricted')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterMode === 'restricted'
                ? 'bg-amber-600 text-white font-bold'
                : 'bg-slate-800 text-amber-400 hover:bg-slate-700 border border-amber-500/20'
            }`}
          >
            محدود شده
          </button>
          <button
            onClick={() => setFilterMode('banned')}
            className={`px-3 py-1.5 rounded-lg transition-all ${
              filterMode === 'banned'
                ? 'bg-rose-600 text-white font-bold'
                : 'bg-slate-800 text-rose-400 hover:bg-slate-700 border border-rose-500/20'
            }`}
          >
            مسدود شده
          </button>
          <button
            onClick={() => setFilterMode('started')}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer font-mono tabular-nums ${
              filterMode === 'started'
                ? 'bg-cyan-600 text-white font-bold'
                : 'bg-slate-800 text-cyan-300 hover:bg-slate-700 border border-cyan-500/25'
            }`}
          >
            استارت‌زده‌ها ({uniqueStartedUsersCount})
          </button>
          <button
            onClick={() => setFilterMode('milestone_buyers')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              filterMode === 'milestone_buyers'
                ? 'bg-amber-600 text-white font-bold'
                : 'bg-slate-800 text-amber-300 hover:bg-slate-700 border border-amber-500/30'
            }`}
          >
            <Award className="w-3 h-3" />
            <span>خریداران بار اول و دوم ({milestoneBuyersCount})</span>
          </button>
          <button
            onClick={() => setFilterMode('free_test_used')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              filterMode === 'free_test_used'
                ? 'bg-purple-600 text-white font-bold'
                : 'bg-slate-800 text-purple-300 hover:bg-slate-700 border border-purple-500/30'
            }`}
          >
            <Gift className="w-3 h-3" />
            <span>مصرف‌کنندگان تست رایگان ({freeTestLimitedUsers.length})</span>
          </button>
          <button
            onClick={() => setFilterMode('bot_blocked')}
            className={`px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer ${
              filterMode === 'bot_blocked'
                ? 'bg-rose-600 text-white font-bold'
                : 'bg-slate-800 text-rose-300 hover:bg-slate-700 border border-rose-500/30'
            }`}
          >
            <Ban className="w-3 h-3" />
            <span>بلاک‌کنندگان ربات ({botBlockedUsers.length})</span>
          </button>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
          <input
            type="text"
            placeholder="جستجو نام، یوزرنیم، شناسه تلگرام..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pr-8 pl-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={filteredUsers.length > 0 && selectedUserIds.length === filteredUsers.length}
                    onChange={handleToggleSelectAll}
                    className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer"
                  />
                </th>
                <th className="p-3">شناسه تلگرام</th>
                <th className="p-3">نام و مشخصات</th>
                <th className="p-3">وضعیت حساب</th>
                <th className="p-3">سهمیه تست (WG / DNS / OVPN)</th>
                <th className="p-3">موجودی کیف پول</th>
                <th className="p-3">خریدهای پولی / تخفیف</th>
                <th className="p-3">تاریخ ثبت‌نام</th>
                <th className="p-3 text-center">مدیریت و عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-12 text-center text-slate-500">
                    <Users className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-400" />
                    <p className="text-sm font-semibold text-slate-400">
                      کاربری مطابق فیلتر جاری یافت نشد.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isSelected = selectedUserIds.includes(user.id);
                  const uStatus: 'active' | 'restricted' | 'banned' =
                    user.status || (user.isBlocked ? 'banned' : 'active');
                  const milestone = getUserPurchaseMilestone(orders, user);
                  const paidCount = getPaidPurchaseCountByUser(orders, user.id, user);
                  const assignedDiscounts = getUserAssignedDiscounts(discounts, user.id);

                  return (
                    <tr
                      key={user.id}
                      className={`hover:bg-slate-800/20 transition-colors ${
                        isSelected ? 'bg-indigo-950/20' : ''
                      } ${uStatus === 'banned' ? 'bg-rose-950/10' : uStatus === 'restricted' ? 'bg-amber-950/10' : ''}`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectUser(user.id)}
                          className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer"
                        />
                      </td>

                      <td className="p-3 font-mono font-bold text-white tabular-nums">{user.id}</td>

                      <td className="p-3">
                        <div className="font-semibold text-slate-200">
                          {user.firstName} {user.lastName || ''}
                        </div>
                        {user.username && (
                          <div className="text-[10px] text-blue-400 font-mono">@{user.username}</div>
                        )}
                        {user.abuseWarningSent && (
                          <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-amber-500/10 text-amber-400 text-[9px] border border-amber-500/20">
                            ⚠️ اخطار امنیتی ارسال شده
                          </span>
                        )}
                      </td>

                      {/* User Status Badge */}
                      <td className="p-3">
                        {uStatus === 'banned' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[10px] font-bold">
                            <Ban className="w-3 h-3 text-rose-400" />
                            مسدود شده
                          </span>
                        ) : uStatus === 'restricted' ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                            <Lock className="w-3 h-3 text-amber-400" />
                            محدود شده
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                            فعال
                          </span>
                        )}
                        {user.hasBlockedBot && (
                          <div className="mt-1">
                            <span
                              title="این کاربر ربات را در تلگرام خود مسدود/استاپ کرده است"
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold"
                            >
                              <Ban className="w-2.5 h-2.5 text-rose-400" />
                              بلاک‌کننده ربات
                            </span>
                          </div>
                        )}
                      </td>

                      {/* Free Test Quota (WG / DNS / OpenVPN) + Single User Unlock Buttons */}
                      <td className="p-3">
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-1 flex-wrap">
                            {user.hasUsedFreeTestWg ? (
                              <button
                                type="button"
                                onClick={() => handleResetFreeTestSingle(user, 'wg')}
                                disabled={isProcessing}
                                title="کاربر تست WireGuard را مصرف کرده؛ برای رفع محدودیت کلیک کنید"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-500/15 hover:bg-sky-500/30 text-sky-300 border border-sky-500/40 text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                <Zap className="w-2.5 h-2.5 text-sky-400" />
                                <span>WG: مصرف‌شده (آزادسازی)</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-700/70 text-[10px]">
                                <Zap className="w-2.5 h-2.5 text-slate-500" />
                                <span>WG: آزاد</span>
                              </span>
                            )}

                            {user.hasUsedFreeTestDns ? (
                              <button
                                type="button"
                                onClick={() => handleResetFreeTestSingle(user, 'dns')}
                                disabled={isProcessing}
                                title="کاربر تست DNS را مصرف کرده؛ برای رفع محدودیت کلیک کنید"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                <Globe className="w-2.5 h-2.5 text-emerald-400" />
                                <span>DNS: مصرف‌شده (آزادسازی)</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-700/70 text-[10px]">
                                <Globe className="w-2.5 h-2.5 text-slate-500" />
                                <span>DNS: آزاد</span>
                              </span>
                            )}

                            {user.hasUsedFreeTestOvpn ? (
                              <button
                                type="button"
                                onClick={() => handleResetFreeTestSingle(user, 'ovpn')}
                                disabled={isProcessing}
                                title="کاربر تست OpenVPN را مصرف کرده؛ برای رفع محدودیت کلیک کنید"
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 text-[10px] font-bold cursor-pointer transition-colors"
                              >
                                <Lock className="w-2.5 h-2.5 text-cyan-400" />
                                <span>OVPN: مصرف‌شده (آزادسازی)</span>
                              </button>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-800/80 text-slate-400 border border-slate-700/70 text-[10px]">
                                <Lock className="w-2.5 h-2.5 text-slate-500" />
                                <span>OVPN: آزاد</span>
                              </span>
                            )}
                          </div>

                          {[user.hasUsedFreeTestWg, user.hasUsedFreeTestDns, user.hasUsedFreeTestOvpn].filter(Boolean).length >= 2 && (
                            <button
                              type="button"
                              onClick={() => handleResetFreeTestSingle(user, 'all')}
                              disabled={isProcessing}
                              className="self-start px-2 py-0.5 rounded-md bg-purple-600/20 hover:bg-purple-600/35 text-purple-300 border border-purple-500/40 text-[10px] font-bold cursor-pointer transition-colors"
                            >
                              🔓 آزادسازی همزمان همه تست‌ها
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="p-3 font-mono font-bold text-white tabular-nums">
                        {formatCurrency(user.walletBalanceToman, currencyDisplay)}
                      </td>

                      <td className="p-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-mono tabular-nums text-slate-200">
                              {paidCount} خرید پولی
                            </span>
                            {milestone && (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                                {milestone === 1 ? 'خرید اول' : 'خرید دوم'}
                              </span>
                            )}
                          </div>
                          {assignedDiscounts.length > 0 && (
                            <div className="text-[10px] text-emerald-300 font-mono">
                              کد: {assignedDiscounts[0].code} ({assignedDiscounts[0].percent}%)
                            </div>
                          )}
                        </div>
                      </td>

                      <td className="p-3 text-slate-400 font-mono text-[11px]">
                        {user.registeredAt ? user.registeredAt.substring(0, 10) : '—'}
                      </td>

                      {/* Operations: Restrict, Ban, Unrestrict, Warn, Wallet */}
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5 flex-wrap">
                          {/* Status toggle actions */}
                          {uStatus === 'active' ? (
                            <>
                              <button
                                onClick={() => updateUserStatus(user.id, 'restricted', 'محدودسازی دستی توسط مدیر')}
                                title="محدود کردن کاربر (فقط دسترسی به پشتیبانی)"
                                className="px-2 py-1 rounded-lg bg-amber-500/10 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Lock className="w-3 h-3" />
                                <span>محدود</span>
                              </button>
                              <button
                                onClick={() => updateUserStatus(user.id, 'banned', 'مسدودسازی دستی توسط مدیر')}
                                title="مسدودسازی کاربر"
                                className="px-2 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-300 border border-rose-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" />
                                <span>مسدود</span>
                              </button>
                            </>
                          ) : uStatus === 'restricted' ? (
                            <>
                              <button
                                onClick={() => updateUserStatus(user.id, 'active', 'رفع محدودیت توسط مدیر')}
                                title="رفع محدودیت و آزادسازی حساب"
                                className="px-2 py-1 rounded-lg bg-emerald-500/10 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                              >
                                <Unlock className="w-3 h-3" />
                                <span>رفع محدودیت</span>
                              </button>
                              <button
                                onClick={() => updateUserStatus(user.id, 'banned', 'مسدودسازی کاربر محدودشده')}
                                title="مسدودسازی کامل"
                                className="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/25 text-rose-400 border border-rose-500/30 cursor-pointer"
                              >
                                <Ban className="w-3 h-3" />
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => updateUserStatus(user.id, 'active', 'رفع مسدودی توسط مدیر')}
                              title="رفع مسدودی و فعال‌سازی کامل"
                              className="px-2.5 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Shield className="w-3 h-3" />
                              <span>آزادسازی حساب</span>
                            </button>
                          )}

                          {/* Send Warning Button */}
                          <button
                            onClick={() => openWarnModal(user)}
                            title="ارسال اخطار امنیتی به تلگرام این کاربر"
                            className="p-1 rounded-lg bg-slate-800 hover:bg-amber-950/40 text-amber-400 border border-slate-700 cursor-pointer"
                          >
                            <Bell className="w-3 h-3" />
                          </button>

                          {/* Send Discount Code Button */}
                          <button
                            type="button"
                            onClick={() =>
                              setDiscountModalTarget({
                                user,
                                milestone
                              })
                            }
                            title="تعریف و ارسال کد تخفیف یکبار مصرف در تلگرام"
                            className="px-2 py-1 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-300 border border-teal-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Tag className="w-3 h-3" />
                            <span>کد تخفیف</span>
                          </button>

                          {/* Wallet Button */}
                          <button
                            onClick={() => setWalletModalUser(user)}
                            title="شارژ یا کسر کیف پول"
                            className="px-2 py-1 rounded-lg bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 text-[10px] font-semibold cursor-pointer"
                          >
                            کیف پول
                          </button>

                          {/* OpenVPN Subscriptions Sync & Recharge */}
                          {(user.subscriptions || []).length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setSubModalUserId(user.id);
                                setRechargeTargetSub(null);
                                setSubModalNotice(null);
                              }}
                              title="مدیریت، همگام‌سازی و شارژ اشتراک‌های OpenVPN کاربر"
                              className="px-2 py-1 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                            >
                              <Link2 className="w-3 h-3" />
                              <span>اشتراک ({(user.subscriptions || []).length})</span>
                            </button>
                          )}

                          {/* Complete User Account Deletion Button */}
                          <button
                            onClick={() => setDeletingAccountUser(user)}
                            title="حذف کامل و دائمی حساب کاربری"
                            className="p-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/30 text-rose-400 border border-rose-500/30 cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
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

      {/* Modal: Anti-Abuse Settings (Requirement 2) */}
      {isAbuseModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" />
                تنظیمات هوشمند امنیت و جلوگیری از استفاده بی‌مورد ربات
              </h3>
              <button
                type="button"
                onClick={() => setIsAbuseModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveAbuseSettings} className="space-y-4 text-xs">
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-white block">فعال‌سازی سیستم هوشمند ضد سوءاستفاده</span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    تشخیص رفتارهای تکراری (لغو پی‌درپی، درخواست‌های ناتمام یا اسپم ویدیوها) و اخطار خودکار
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={abuseForm.isEnabled}
                  onChange={(e) => setAbuseForm({ ...abuseForm, isEnabled: e.target.checked })}
                  className="w-5 h-5 rounded text-amber-500 bg-slate-800 border-slate-700 cursor-pointer"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <label className="block text-slate-300 font-semibold mb-1">
                    بازه زمانی بررسی رفتارهای تکراری (دقیقه):
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={abuseForm.timeWindowMinutes}
                    onChange={(e) => setAbuseForm({ ...abuseForm, timeWindowMinutes: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-1.5 rounded-lg font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">پیش‌فرض: ۱۰ دقیقه</span>
                </div>

                <div className="p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <label className="block text-slate-300 font-semibold mb-1">
                    شدت اقدام در صورت تکرار پس از اخطار:
                  </label>
                  <select
                    value={abuseForm.actionOnAbuse}
                    onChange={(e) => setAbuseForm({ ...abuseForm, actionOnAbuse: e.target.value as 'restrict' | 'ban' })}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-1.5 rounded-lg"
                  >
                    <option value="restrict">محدودسازی حساب (فقط دسترسی به پشتیبانی)</option>
                    <option value="ban">مسدودسازی کامل حساب کاربری</option>
                  </select>
                  <span className="text-[10px] text-slate-400 block mt-1">پیش‌فرض: محدودسازی</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <label className="block text-slate-300 font-semibold mb-1">
                    حداکثر لغو مکرر پرداخت:
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={abuseForm.maxOrderAbandons}
                    onChange={(e) => setAbuseForm({ ...abuseForm, maxOrderAbandons: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-1.5 rounded-lg font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">آستانه اخطار (پیش‌فرض ۳ بار)</span>
                </div>

                <div className="p-3 bg-slate-800/30 rounded-xl border border-slate-800">
                  <label className="block text-slate-300 font-semibold mb-1">
                    حداکثر شروع سرویس ناتمام:
                  </label>
                  <input
                    type="number"
                    min={2}
                    max={10}
                    value={abuseForm.maxUnfinishedRequests}
                    onChange={(e) => setAbuseForm({ ...abuseForm, maxUnfinishedRequests: Number(e.target.value) })}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-1.5 rounded-lg font-mono"
                  />
                  <span className="text-[10px] text-slate-400 block mt-1">پیش‌فرض: ۴ بار</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  متن اخطار خودکار ارسالی به کاربر در تلگرام:
                </label>
                <textarea
                  rows={3}
                  value={abuseForm.warningMessage}
                  onChange={(e) => setAbuseForm({ ...abuseForm, warningMessage: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  متن پیام نمایش داده شده برای کاربران محدودشده (فقط با دکمه ارتباط با پشتیبانی):
                </label>
                <textarea
                  rows={2}
                  value={abuseForm.restrictedMessage}
                  onChange={(e) => setAbuseForm({ ...abuseForm, restrictedMessage: e.target.value })}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsAbuseModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  ذخیره تنظیمات امنیت
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Send Warning to User */}
      {warnModalUser && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Bell className="w-4 h-4 text-amber-400" />
                ارسال اخطار مستقیم به تلگرام کاربر {warnModalUser.firstName}
              </h3>
              <button
                type="button"
                onClick={() => setWarnModalUser(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendWarningSubmit} className="space-y-3 text-xs">
              <p className="text-slate-400 text-[11px]">
                این پیام مستقیماً از طریق ربات تلگرام برای شناسه <code>{warnModalUser.id}</code> ارسال می‌شود و برچسب اخطار در پروفایل کاربر ثبت می‌گردد.
              </p>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">متن پیام اخطار:</label>
                <textarea
                  rows={4}
                  value={warnText}
                  onChange={(e) => setWarnText(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl text-xs"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setWarnModalUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  disabled={isProcessing}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  ارسال اخطار به تلگرام
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Wallet Modal with Balance Control, Description & Transaction History */}
      {walletModalUser && (() => {
        const liveWalletUser = users.find((u) => u.id === walletModalUser.id) || walletModalUser;
        const userWalletHistory = walletTransactions
          .filter((tx) => Number(tx.telegramId) === Number(liveWalletUser.id))
          .slice(0, 50);

        const getTxTypeLabel = (type: string) => {
          switch (type) {
            case 'ADMIN_CREDIT':
              return 'شارژ دستی مدیر';
            case 'ADMIN_DEBIT':
              return 'کسر دستی مدیر';
            case 'TOPUP_APPROVED':
              return 'تأیید فیش شارژ کیف پول';
            case 'OVERPAYMENT_CREDIT':
              return 'مازاد واریزی سفارش';
            case 'ORDER_PURCHASE':
              return 'پرداخت سفارش از کیف پول';
            case 'REFUND_CREDIT':
              return 'بازگشت وجه به کیف پول';
            default:
              return type;
          }
        };

        return (
          <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-900/95">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                    <Wallet className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">
                      مدیریت کیف پول کاربر {liveWalletUser.firstName} {liveWalletUser.lastName || ''}
                    </h3>
                    <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                      شناسه: {liveWalletUser.id} | موجودی فعلی:{' '}
                      <span className="text-emerald-400 font-bold">
                        {formatCurrency(liveWalletUser.walletBalanceToman, currencyDisplay)}
                      </span>
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setWalletModalUser(null);
                    setWalletError(null);
                    setWalletNotice(null);
                  }}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto">
                {walletError && (
                  <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{walletError}</span>
                  </div>
                )}

                {walletNotice && (
                  <div className="p-3 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>{walletNotice}</span>
                  </div>
                )}

                <form onSubmit={handleWalletSubmit} className="space-y-3.5 text-xs bg-slate-950/60 border border-slate-800 rounded-xl p-4">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeposit(true);
                        setWalletError(null);
                      }}
                      className={`flex-1 py-2.5 rounded-xl font-bold transition cursor-pointer ${
                        isDeposit
                          ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/20'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      ➕ افزایش موجودی (شارژ)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsDeposit(false);
                        setWalletError(null);
                      }}
                      className={`flex-1 py-2.5 rounded-xl font-bold transition cursor-pointer ${
                        !isDeposit
                          ? 'bg-rose-600 text-white shadow-md shadow-rose-600/20'
                          : 'bg-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      ➖ کاهش موجودی (کسر)
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">مبلغ (تومان):</label>
                      <input
                        type="number"
                        min={1}
                        step={1}
                        placeholder="مثلاً: 150000"
                        value={walletAmount}
                        onChange={(e) => setWalletAmount(e.target.value ? Number(e.target.value) : '')}
                        className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl font-mono text-sm focus:outline-none focus:border-blue-500"
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">توضیحات تراکنش:</label>
                      <input
                        type="text"
                        placeholder={isDeposit ? 'مثال: شارژ هدیه یا واریز مستقیم' : 'مثال: اصلاح خطای واریزی'}
                        value={walletDescription}
                        onChange={(e) => setWalletDescription(e.target.value)}
                        className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => refreshWalletData()}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>بروزرسانی تاریخچه</span>
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setWalletModalUser(null);
                          setWalletError(null);
                          setWalletNotice(null);
                        }}
                        className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                      >
                        بستن
                      </button>
                      <button
                        type="submit"
                        disabled={walletSubmitting}
                        className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-bold cursor-pointer"
                      >
                        {walletSubmitting ? 'در حال ثبت...' : 'ثبت در کیف پول'}
                      </button>
                    </div>
                  </div>
                </form>

                {/* Wallet Transaction History */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                      <History className="w-4 h-4 text-cyan-400" />
                      <span>تاریخچه شارژها و برداشت‌های کیف پول ({userWalletHistory.length})</span>
                    </h4>
                  </div>

                  {userWalletHistory.length === 0 ? (
                    <div className="p-6 text-center bg-slate-950/50 border border-slate-800 rounded-xl text-xs text-slate-500">
                      هنوز هیچ تراکنشی در کیف پول این کاربر ثبت نشده است.
                    </div>
                  ) : (
                    <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                      {userWalletHistory.map((tx) => {
                        const isCredit = tx.direction === 'CREDIT';
                        const dateStr = new Date(tx.createdAt).toLocaleString('fa-IR', {
                          timeZone: 'Asia/Tehran',
                          year: 'numeric',
                          month: '2-digit',
                          day: '2-digit',
                          hour: '2-digit',
                          minute: '2-digit'
                        });
                        return (
                          <div
                            key={tx.id}
                            className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col gap-1.5 text-[11px]"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    isCredit
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                  }`}
                                >
                                  {getTxTypeLabel(tx.type)}
                                </span>
                                <span className="text-slate-400 font-mono text-[10px]">{dateStr}</span>
                              </div>
                              <span
                                className={`font-mono font-black text-xs ${
                                  isCredit ? 'text-emerald-400' : 'text-rose-400'
                                }`}
                              >
                                {isCredit ? '+' : '-'}
                                {Number(tx.amountToman || 0).toLocaleString('fa-IR')} تومان
                              </span>
                            </div>

                            <div className="text-slate-200">{tx.description}</div>

                            {(tx.depositedAmountToman !== undefined || tx.orderAmountToman !== undefined) && (
                              <div className="flex flex-wrap items-center gap-2 text-[10px] text-cyan-300 bg-cyan-950/25 border border-cyan-500/20 rounded-lg px-2 py-1">
                                {tx.depositedAmountToman !== undefined && (
                                  <span>واریزی: {Number(tx.depositedAmountToman).toLocaleString('fa-IR')} ت</span>
                                )}
                                {tx.orderAmountToman !== undefined && (
                                  <span>• مبلغ سفارش: {Number(tx.orderAmountToman).toLocaleString('fa-IR')} ت</span>
                                )}
                                {tx.remainingSurplusToman !== undefined && (
                                  <span>• باقی‌مانده: {Number(tx.remainingSurplusToman).toLocaleString('fa-IR')} ت</span>
                                )}
                              </div>
                            )}

                            <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-800/70">
                              <span>ثبت‌شده توسط: {tx.performedBy}</span>
                              <span className="font-mono">
                                {Number(tx.balanceBeforeToman || 0).toLocaleString('fa-IR')} ⬅{' '}
                                {Number(tx.balanceAfterToman || 0).toLocaleString('fa-IR')} ت
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Modal: Confirm Delete Single User Account */}
      {deletingAccountUser && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">حذف کامل و دائمی حساب کاربری</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">اقدام غیرقابل بازگشت</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              آیا از حذف کامل حساب کاربری <strong className="text-white">{deletingAccountUser.firstName} {deletingAccountUser.lastName || ''}</strong> با شناسه عددی <code className="text-blue-400 font-mono font-bold">{deletingAccountUser.id}</code> اطمینان دارید؟ تمامی اطلاعات، تاریخچه و مشخصات این کاربر از دیتابیس پاک خواهند شد.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingAccountUser(null)}
                disabled={isProcessing}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUserAccount}
                disabled={isProcessing}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer shadow-lg shadow-rose-600/30"
              >
                {isProcessing ? 'در حال حذف...' : 'حذف قطعی حساب'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Batch Delete User Accounts */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <Trash2 className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">حذف گروهی حساب‌های کاربری</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">حذف دائم {selectedUserIds.length} کاربر</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              شما در حال حذف کامل و دائمی <strong className="text-rose-400 font-mono font-bold">{selectedUserIds.length}</strong> حساب کاربری انتخاب‌شده هستید. این اقدام قابل بازگشت نیست.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsBatchDeleteModalOpen(false)}
                disabled={isProcessing}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchDeleteAccounts}
                disabled={isProcessing}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer shadow-lg shadow-rose-600/30"
              >
                {isProcessing ? 'در حال حذف...' : `حذف قطعی ${selectedUserIds.length} حساب`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Purge Test Users */}
      {isPurgeTestUsersModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-purple-500/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-purple-400">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <Sparkles className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">پاک‌سازی خودکار کاربران آزمایشی</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">حذف داده‌های تستی و شبیه‌سازی</p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              تمامی حساب‌های تستی، آزمایشی و ساختگی اولیه سیستم پاک‌سازی شده و تنها کاربران واقعی که از طریق ربات تلگرام عضو شده‌اند باقی می‌مانند.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsPurgeTestUsersModalOpen(false)}
                disabled={isProcessing}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmPurgeTestUsers}
                disabled={isProcessing}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer shadow-lg shadow-purple-600/30"
              >
                {isProcessing ? 'در حال پاک‌سازی...' : 'شروع پاک‌سازی'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Reset Free Test Limit for ALL Users */}
      {isConfirmResetAllFreeTestOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-purple-500/40 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-purple-400">
              <div className="p-2.5 rounded-xl bg-purple-500/10 border border-purple-500/20">
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">رفع محدودیت همگانی تست رایگان</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  سرویس انتخابی: {formatResetServiceNames(getSelectedFreeTestServices()) || 'انتخاب نشده'}
                </p>
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/60 p-3 rounded-xl border border-slate-800">
              با تایید این عملیات، محدودیت دریافت مجدد تست رایگان برای تمامی کاربرانی که قبلاً از{' '}
              <strong className="text-purple-300">
                {formatResetServiceNames(getSelectedFreeTestServices()) || 'سرویس‌های انتخاب‌شده'}
              </strong>{' '}
              استفاده کرده‌اند برداشته می‌شود و می‌توانند یک‌بار دیگر از ربات تست رایگان بگیرند. سوابق سفارش‌های قبلی بدون تغییر حفظ می‌شوند.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsConfirmResetAllFreeTestOpen(false)}
                disabled={isProcessing}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmResetFreeTestAll}
                disabled={isProcessing}
                className="px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold cursor-pointer shadow-lg shadow-purple-600/30"
              >
                {isProcessing ? 'در حال اعمال...' : 'تایید و رفع محدودیت همگانی'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirm Batch Status */}
      {pendingBatchConfirm && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-indigo-500/30 rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-indigo-400">
              <AlertTriangle className="w-6 h-6 shrink-0" />
              <h3 className="text-sm font-bold text-white">تایید عملیات گروهی</h3>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              {`آیا از ${pendingBatchConfirm.status === 'active' ? 'فعال‌سازی' : pendingBatchConfirm.status === 'restricted' ? 'محدودسازی' : 'مسدودسازی'} همزمان ${selectedUserIds.length} کاربر انتخاب‌شده اطمینان دارید؟`}
            </p>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setPendingBatchConfirm(null)}
                disabled={isProcessing}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={executeBatchConfirm}
                disabled={isProcessing}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold cursor-pointer"
              >
                {isProcessing ? 'در حال اجرا...' : 'تایید و اجرا'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: OpenVPN User Subscriptions Live Sync & Recharge */}
      {subModalUser && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-slate-900 border border-cyan-500/40 rounded-2xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            <div className="flex items-center justify-between p-5 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <span className="p-2 rounded-xl bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  <Link2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-sm font-bold text-white">
                    اشتراک‌های OpenVPN کاربر {subModalUser.firstName} ({subModalUser.id})
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    همگام‌سازی لحظه‌ای حجم/اعتبار با پنل GassLight و شارژ مجدد اشتراک
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSubModalUserId(null);
                  setRechargeTargetSub(null);
                }}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {subModalNotice && (
                <div
                  className={`p-3 rounded-xl border flex items-center gap-2 ${
                    subModalNotice.type === 'error'
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-300'
                      : 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                  }`}
                >
                  {subModalNotice.type === 'error' ? (
                    <AlertCircle className="w-4 h-4 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                  )}
                  <span>{subModalNotice.text}</span>
                </div>
              )}

              {(subModalUser.subscriptions || []).length === 0 ? (
                <div className="p-8 text-center text-slate-400 bg-slate-950/60 rounded-xl border border-slate-800">
                  هیچ اشتراک ثبت‌شده‌ای برای این کاربر وجود ندارد.
                </div>
              ) : (
                (subModalUser.subscriptions || []).map((sub) => {
                  const quotaLabel = sub.isUnlimited
                    ? 'نامحدود ∞'
                    : sub.trafficTotalMB
                      ? `${sub.trafficTotalMB} مگابایت`
                      : sub.trafficTotalGB !== undefined && sub.trafficTotalGB > 0
                        ? `${sub.trafficTotalGB} گیگابایت`
                        : 'نامشخص';
                  const isSyncing = syncingSubId === sub.id;
                  const isRecharging = rechargingSubId === sub.id;

                  return (
                    <div
                      key={sub.id}
                      className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-white text-sm">{sub.serviceName || 'OpenVPN'}</span>
                            {sub.planName && (
                              <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-300 border border-cyan-500/30 text-[10px]">
                                {sub.planName}
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                sub.status === 'active'
                                  ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  : sub.status === 'exhausted' || sub.status === 'expired'
                                    ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                    : 'bg-slate-800 text-slate-300 border-slate-700'
                              }`}
                            >
                              {sub.status === 'active'
                                ? 'فعال'
                                : sub.status === 'exhausted'
                                  ? 'اتمام حجم'
                                  : sub.status === 'expired'
                                    ? 'منقضی شده'
                                    : sub.status || 'نامشخص'}
                            </span>
                          </div>
                          {sub.gasslightUsername && (
                            <div className="text-[11px] text-slate-400 font-mono" dir="ltr">
                              Username: <span className="text-sky-300">{sub.gasslightUsername}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={isSyncing}
                            onClick={() => handleSyncSingleSubscription(subModalUser.id, sub.id)}
                            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                          >
                            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
                            <span>همگام‌سازی</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenRechargeSub(sub)}
                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            <span>شارژ مجدد / تغییر حجم</span>
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] p-2.5 rounded-lg bg-slate-900 border border-slate-800/80">
                        <div>
                          <span className="text-slate-500 block">حجم کل:</span>
                          <span className="font-bold text-white">{quotaLabel}</span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">مصرف / باقیمانده:</span>
                          <span className="font-mono text-slate-200">
                            {sub.trafficUsedGB !== undefined ? `${sub.trafficUsedGB} GB` : '۰'} /{' '}
                            {sub.isUnlimited
                              ? '∞'
                              : sub.trafficRemainingGB !== undefined
                                ? `${sub.trafficRemainingGB} GB`
                                : quotaLabel}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">مدت / انقضا:</span>
                          <span className="font-mono text-slate-300">
                            {sub.expiresAt ? sub.expiresAt.substring(0, 10) : sub.durationDays ? `${sub.durationDays} روز` : '—'}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">منبع صدور:</span>
                          <span className="font-semibold text-cyan-300">
                            {sub.source === 'gasslight' ? 'پنل زنده GassLight' : sub.source === 'outbound_api' ? 'API خارجی' : 'انبار / دستی'}
                          </span>
                        </div>
                      </div>

                      {(sub.subscriptionUrl || sub.subscriptionPassword) && (
                        <div className="p-2.5 rounded-lg bg-slate-900/90 border border-cyan-500/20 space-y-1.5 text-[11px]">
                          {sub.subscriptionUrl && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-cyan-200 truncate" dir="ltr">
                                {sub.subscriptionUrl}
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await copyTextSafely(sub.subscriptionUrl!);
                                  if (ok) triggerCopiedBadge(`sub_url_${sub.id}`);
                                }}
                                className="px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                              >
                                {copiedFeedbackKey === `sub_url_${sub.id}` ? 'کپی شد ✓' : 'کپی ساب'}
                              </button>
                            </div>
                          )}
                          {sub.subscriptionPassword && (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                              <span className="text-slate-400">
                                رمز اتصال: <code className="font-mono text-amber-300" dir="ltr">{sub.subscriptionPassword}</code>
                              </span>
                              <button
                                type="button"
                                onClick={async () => {
                                  const ok = await copyTextSafely(sub.subscriptionPassword!);
                                  if (ok) triggerCopiedBadge(`sub_pass_${sub.id}`);
                                }}
                                className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                              >
                                {copiedFeedbackKey === `sub_pass_${sub.id}` ? 'کپی شد ✓' : 'کپی رمز'}
                              </button>
                            </div>
                          )}
                        </div>
                      )}

                      {rechargeTargetSub?.id === sub.id && (
                        <form
                          onSubmit={handleConfirmRechargeSub}
                          className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/40 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-emerald-300">⚡ شارژ مجدد و اعمال حجم واقعی روی سرور</span>
                            <div className="flex gap-1.5 text-[11px]">
                              <button
                                type="button"
                                onClick={() => setRechargeMode('plan')}
                                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                                  rechargeMode === 'plan'
                                    ? 'bg-emerald-600 text-white border-emerald-500 font-bold'
                                    : 'bg-slate-800 text-slate-400 border-slate-700'
                                }`}
                              >
                                بر اساس تعرفه
                              </button>
                              <button
                                type="button"
                                onClick={() => setRechargeMode('custom')}
                                className={`px-2.5 py-1 rounded-lg border cursor-pointer ${
                                  rechargeMode === 'custom'
                                    ? 'bg-emerald-600 text-white border-emerald-500 font-bold'
                                    : 'bg-slate-800 text-slate-400 border-slate-700'
                                }`}
                              >
                                حجم/روز دلخواه
                              </button>
                            </div>
                          </div>

                          {rechargeMode === 'plan' ? (
                            <select
                              value={rechargePlanId}
                              onChange={(e) => setRechargePlanId(e.target.value)}
                              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white"
                            >
                              {ovpnServicePlans.map((pl) => (
                                <option key={pl.id} value={pl.id}>
                                  {pl.name} ({pl.priceToman.toLocaleString('fa-IR')} تومان)
                                </option>
                              ))}
                            </select>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 cursor-pointer">
                                <input
                                  type="checkbox"
                                  checked={rechargeUnlimited}
                                  onChange={(e) => setRechargeUnlimited(e.target.checked)}
                                  className="w-4 h-4 rounded text-emerald-500"
                                />
                                <span className="text-slate-200">حجم نامحدود</span>
                              </label>
                              <input
                                type="number"
                                step="0.1"
                                min="0.1"
                                disabled={rechargeUnlimited}
                                value={rechargeCustomGb}
                                onChange={(e) => setRechargeCustomGb(e.target.value)}
                                placeholder="حجم (GB)"
                                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono disabled:opacity-45"
                              />
                              <input
                                type="number"
                                min="1"
                                value={rechargeCustomDays}
                                onChange={(e) => setRechargeCustomDays(e.target.value)}
                                placeholder="اعتبار (روز)"
                                className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono"
                              />
                            </div>
                          )}

                          <label className="flex items-center gap-2 text-[11px] text-slate-300 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={rechargeResetUsage}
                              onChange={(e) => setRechargeResetUsage(e.target.checked)}
                              className="w-4 h-4 rounded text-emerald-500"
                            />
                            <span>صفرکردن حجم مصرفی قبلی (Reset Usage روی GassLight)</span>
                          </label>

                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setRechargeTargetSub(null)}
                              className="px-3 py-1.5 rounded-lg bg-slate-800 text-slate-300 cursor-pointer"
                            >
                              انصراف
                            </button>
                            <button
                              type="submit"
                              disabled={isRecharging}
                              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer disabled:opacity-50"
                            >
                              {isRecharging ? 'در حال اعمال روی سرور...' : 'تایید و شارژ فوری'}
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
      {discountModalTarget && (
        <SendDiscountModal
          isOpen={true}
          onClose={() => setDiscountModalTarget(null)}
          preselectedUser={discountModalTarget.user}
          suggestedMilestone={discountModalTarget.milestone}
          onSent={(msg) => showNotice(msg)}
        />
      )}
    </div>
  );
};
