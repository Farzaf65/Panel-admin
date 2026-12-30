import { DiscountCode, Order, User } from '../types';

export const isRealPaidCompletedOrder = (o: Order): boolean => {
  if (!o) return false;
  if (o.status !== 'PAID_COMPLETED') return false;
  if (o.isFreeTest && !o.isPremiumOrder) return false;
  if (o.productId === 'srv_free_test' && !o.isPremiumOrder) return false;
  if (o.serviceType === 'free_test' && !o.isPremiumOrder) return false;
  if (String(o.orderNumber || '').startsWith('TEST-')) return false;
  if (String(o.id || '').startsWith('ord_test_')) return false;
  return true;
};

export const getPaidPurchaseCountByUser = (
  orders: Order[],
  userId: number,
  fallbackUser?: User
): number => {
  const numericId = Number(userId);
  const matching = orders.filter((o) => Number(o.userId) === numericId && isRealPaidCompletedOrder(o));
  if (matching.length > 0) return matching.length;
  return Math.max(0, Math.round(Number(fallbackUser?.successfulOrdersCount || 0)));
};

export const countUniqueStartedUsers = (users: User[]): number => {
  const uniqueIds = new Set<number>();
  for (const u of users) {
    const id = Number(u.id);
    if (!Number.isFinite(id) || id <= 0) continue;
    if (u.hasStartedBot || u.firstStartedAt) {
      uniqueIds.add(id);
    }
  }
  return uniqueIds.size;
};

export const getUserPurchaseMilestone = (
  orders: Order[],
  user: User
): 1 | 2 | null => {
  const count = getPaidPurchaseCountByUser(orders, user.id, user);
  if (count === 1 || count === 2) return count;
  return null;
};

export const getUserAssignedDiscounts = (
  discounts: DiscountCode[],
  userId: number
): DiscountCode[] => {
  const numericId = Number(userId);
  return discounts.filter((d) => Number(d.assignedToUserId) === numericId);
};

export const buildDiscountTelegramMessagePreview = (params: {
  code: string;
  percent: number;
  maxUsageCount?: number;
  usageMode?: 'global_total' | 'once_per_user';
  isGlobal?: boolean;
  serviceNames?: string[];
  planNames?: string[];
  note?: string;
}): string => {
  const cleanCode = String(params.code || '').trim() || 'LC-XXXXXX';
  const pct = Math.max(1, Math.min(100, Math.round(Number(params.percent) || 0)));
  const maxUsage = Number(params.maxUsageCount ?? 1);
  const usageLabel =
    params.usageMode === 'once_per_user'
      ? maxUsage > 0
        ? `همگانی (هر کاربر ۱ بار · تا ${maxUsage.toLocaleString('fa-IR')} نفر)`
        : 'همگانی (هر کاربر ۱ بار قابل استفاده)'
      : maxUsage === 1
      ? 'یک‌بار مصرف (اختصاصی)'
      : `${maxUsage.toLocaleString('fa-IR')} بار مصرف`;

  const lines: string[] = [
    params.isGlobal ? '🎁 تخفیف ویژه همگانی برای شما' : '🎁 هدیه ویژه کد تخفیف برای شما',
    '',
    `🎟️ کد تخفیف: ${cleanCode}`,
    `💸 درصد تخفیف: ${pct.toLocaleString('fa-IR')}٪`,
    `🔒 نوع کد: ${usageLabel}`
  ];

  const cleanServices = (params.serviceNames || []).map((s) => String(s || '').trim()).filter(Boolean);
  const cleanPlans = (params.planNames || []).map((p) => String(p || '').trim()).filter(Boolean);

  if (cleanServices.length > 0) {
    lines.push(`🛡️ سرویس مجاز: ${cleanServices.join('، ')}`);
  }
  if (cleanPlans.length > 0) {
    lines.push(`📦 تعرفه مجاز: ${cleanPlans.join('، ')}`);
  }

  const cleanNote = String(params.note || '').trim();
  if (cleanNote) {
    lines.push(`📝 توضیح: ${cleanNote}`);
  }

  lines.push(
    '',
    '📌 هنگام خرید در ربات، در مرحله پیش‌فاکتور دکمه «🎟️ ثبت کد تخفیف» را بزنید و این کد را ارسال نمایید.'
  );

  return lines.join('\n');
};
