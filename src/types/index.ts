/**
 * Core Data Models for Telegram Shop Bot and Web Admin Panel
 */

export type Currency = 'TOMAN' | 'RIAL';

export type ServiceStatus = 'ACTIVE' | 'UPDATING' | 'LOCKED'; // 🟢 سبز, 🟡 زرد, 🔴 قرمز

export type ServiceType = 'WireGuard' | 'WireGuard_DNS' | 'AmneziaWG' | 'OpenVPN' | 'StandaloneDNS';

export interface ProductPlan {
  id: string;
  name: string;
  priceToman: number;
  originalPriceToman?: number;
  priceAdjustmentPercent?: number;
  durationDays: number;
  trafficGB: number;
  isUnlimited?: boolean;
}

export interface ServerItem {
  id: string;
  code: string;
  name: string;
  flag: string;
  ipRange: string;
  endpointIp?: string;
  portWireguard: number;
  portOpenvpn: number;
  mtuList: number[];
  supportedProtocols: ServiceType[];
  isActive: boolean;
}

export interface Product {
  id: string;
  name: string;
  category: string;
  type?: ServiceType;
  priceToman: number;
  originalPriceToman?: number;
  priceAdjustmentPercent?: number;
  appliedPricePercent?: number;
  priceAdjustedAt?: string;
  plansUpdatedAt?: string;
  stateUpdatedAt?: string;
  isWebBrowsing?: boolean;
  forceSupportMode?: boolean;
  forceSupportModeUpdatedAt?: string;
  durationDays: number;
  trafficGb: number;
  status: ServiceStatus;
  statusMessage?: string; // Custom message when updating or locked
  description: string;
  availableConfigsCount: number;
  plans?: ProductPlan[];
  serverIds?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface ConfigItem {
  id: string;
  serviceId: string;
  productId?: string;
  serverId?: string;
  planId?: string;
  configData: string;
  isUsed: boolean;
  isActive: boolean;
  isFreeTest?: boolean;
  isPremium?: boolean;
  testType?: 'wg' | 'dns' | 'ovpn';
  serviceType?: string;
  assignedToUserId?: number;
  assignedAt?: string;
  orderId?: string;
  createdAt: string;
  hasPersistentKeepalive?: boolean;
  hasWideAllowedIps?: boolean;
  filteringStatus?: 'clean' | 'filter_risk';
  diagnostics?: any;
  isZipPackage?: boolean;
  zipFilename?: string;
  zipBase64?: string;
  zipSizeBytes?: number;
  innerConfigsCount?: number;
  usableConfigsCount?: number;
  duplicateConfigsCount?: number;
  innerEntryNames?: string[];
  subscriptionUrl?: string;
  subscriptionPassword?: string;
  trafficTotalGB?: number;
  trafficTotalMB?: number;
  isUnlimited?: boolean;
  gasslightUsername?: string;
  source?: 'gasslight' | 'outbound_api' | 'stock';
}

export interface ZipConfigPackage {
  fileName: string;
  base64Data: string;
  sizeBytes: number;
}

export interface ZipInspectResult {
  fileName: string;
  sizeBytes: number;
  isValidZip: boolean;
  totalEntries: number;
  innerConfigsCount: number;
  usableConfigsCount: number;
  duplicateConfigsCount: number;
  innerEntryNames: string[];
  duplicateEntryNames: string[];
  error?: string;
}

export interface BotStatusInfo {
  status: 'ACTIVE' | 'STOPPED' | 'ERROR';
  botId?: string;
  botName?: string;
  username?: string;
  lastChecked: string;
  isPollingActive: boolean;
  lastError?: string;
  botMode?: 'polling' | 'webhook';
  webhookUrl?: string;
  webhookBaseUrl?: string;
  suggestedPublicUrl?: string;
  pendingUpdateCount?: number;
  lastWebhookError?: string;
}

export interface UserSubscription {
  id: string;
  orderId?: string;
  serviceId: string;
  serviceName: string;
  serviceType?: string;
  planId?: string;
  planName?: string;
  gasslightUsername?: string;
  subscriptionUrl?: string;
  subscriptionPassword?: string;
  configData?: string;
  confFilename?: string;
  trafficTotalGB?: number;
  trafficTotalMB?: number;
  trafficUsedGB?: number;
  trafficRemainingGB?: number;
  isUnlimited?: boolean;
  durationDays?: number;
  durationHours?: number;
  isFreeTest?: boolean;
  deliveredAt?: string;
  status?: 'active' | 'expired' | 'exhausted' | 'disabled' | 'inactive' | string;
  createdAt: string;
  expiresAt?: string;
  lastSyncedAt?: string;
  lastRechargedAt?: string;
  source?: 'gasslight' | 'outbound_api' | 'stock';
}

export interface User {
  id: number; // Telegram user_id
  firstName: string;
  lastName?: string;
  username?: string;
  phoneNumber?: string;
  isRegistered: boolean;
  phoneDownloaded?: boolean;
  phoneDownloadedAt?: string;
  hasUsedFreeTestWg?: boolean;
  hasUsedFreeTestDns?: boolean;
  hasUsedFreeTestOvpn?: boolean;
  hasReceivedFreeTestEver?: boolean;
  freeTestWgResetAt?: string;
  freeTestDnsResetAt?: string;
  freeTestOvpnResetAt?: string;
  subscriptions?: UserSubscription[];
  referredBy?: number; // Telegram user_id of referrer
  referralPoints?: number;
  referralCount?: number;
  purchasePointsCount?: number;
  referredPurchaseCount?: number;
  referralGiftsCount?: number;
  spentPointsCount?: number;
  referralPointTransactions?: ReferralPointTransaction[];
  walletBalanceToman: number;
  isBlocked: boolean;
  hasBlockedBot?: boolean;
  botBlockedAt?: string;
  totalOrdersCount: number;
  successfulOrdersCount: number;
  totalSpentToman: number;
  status?: 'active' | 'restricted' | 'banned';
  restrictedUntil?: string;
  restrictionReason?: string;
  abuseWarningSent?: boolean;
  abuseWarningAt?: string;
  isChannelMemberVerified?: boolean;
  hasStartedBot?: boolean;
  firstStartedAt?: string;
  registeredAt?: string;
  lastActiveAt?: string;
}

export interface AbuseProtectionSettings {
  isEnabled: boolean;
  timeWindowMinutes: number;
  maxOrderAbandons: number;
  maxUnfinishedRequests: number;
  actionOnAbuse: 'restrict' | 'ban';
  warningMessage: string;
  restrictedMessage: string;
}

export interface SupportSettings {
  ticketsEnabled: boolean;
  orderChatEnabled: boolean;
}

export interface SatisfactionSettings {
  allowTextWithPhoto: boolean;
}

export type OrderStatus =
  | 'PENDING_PAYMENT'
  | 'PENDING_APPROVAL'
  | 'PAID_COMPLETED'
  | 'WAITING_INVENTORY'
  | 'FAILED'
  | 'CANCELLED'
  | 'REJECTED'
  | 'NOT_DELIVERED'
  | 'SOFT_DELETED'
  | 'approved'
  | 'pending'
  | 'rejected'
  | 'deleted';

export interface OrderItem {
  id: string;
  serverId?: string;
  serverName?: string;
  serviceId?: string;
  serviceName?: string;
  serviceType?: string;
  planId?: string;
  planName?: string;
  trafficTotalGB?: number;
  trafficTotalMB?: number;
  isUnlimited?: boolean;
  durationDays?: number;
  priceToman?: number;
  config?: string;
  confFilename?: string;
  isDelivered?: boolean;
  deliveredAt?: string;
}

export interface Order {
  id: string;
  orderNumber: number | string;
  userId: number;
  userPhone?: string;
  userUsername?: string;
  userFullName: string;
  productId: string;
  productName: string;
  serviceName?: string;
  serverName?: string;
  planId?: string;
  planName?: string;
  trafficTotalGB?: number;
  trafficTotalMB?: number;
  isUnlimited?: boolean;
  durationDays?: number;
  gasslightUsername?: string;
  source?: 'gasslight' | 'outbound_api' | 'stock';
  deliverySource?: 'gasslight' | 'outbound_api' | 'stock';
  originalPriceToman: number;
  originalAmountToman?: number;
  discountCode?: string;
  discountPercent?: number;
  discountToman: number;
  finalPriceToman: number;
  depositedAmountToman?: number;
  surplusCreditedToman?: number;
  status: OrderStatus;
  paymentMethod: 'CARD_TO_CARD' | 'WALLET' | 'DIRECT';
  receiptImage?: string; // Data URL or URL
  receiptImages?: string[]; // Multiple receipt images
  selectedLocations?: string[];
  selectedServerIds?: string[];
  items?: OrderItem[];
  deliveredConfig?: string;
  deliveredConfigs?: Array<{
    serverId?: string;
    serverName?: string;
    configData: string;
    confFilename?: string;
    isZipPackage?: boolean;
    zipFilename?: string;
    zipBase64?: string;
    subscriptionUrl?: string;
    subscriptionPassword?: string;
    gasslightUsername?: string;
    trafficTotalGB?: number;
    trafficTotalMB?: number;
    isUnlimited?: boolean;
    durationDays?: number;
    source?: 'gasslight' | 'outbound_api' | 'stock';
  }>;
  isDelivered?: boolean;
  waitingForInventory?: boolean;
  deliveredAt?: string;
  isFreeTest?: boolean;
  isPremiumOrder?: boolean;
  isReferralGift?: boolean;
  referralPointsSpent?: number;
  purchasePointAwarded?: boolean;
  giftDnsData?: string;
  giftOpenVpnData?: string;
  giftOpenVpnInfo?: {
    subscriptionUrl?: string;
    subscriptionPassword?: string;
    configData?: string;
    confFilename?: string;
    isZipPackage?: boolean;
    zipFilename?: string;
    zipBase64?: string;
    gasslightUsername?: string;
    trafficTotalGB?: number;
    trafficTotalMB?: number;
    isUnlimited?: boolean;
    durationDays?: number;
    source?: string;
  };
  serviceType?: string;
  adminNote?: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
  deletionReason?: string;
}

export interface FinancialRecord {
  id: string;
  type: 'ORDER_SALE' | 'MANUAL_REVENUE' | 'WALLET_DEPOSIT' | 'ORDER_MODIFICATION_DIFF';
  amountToman: number;
  currencyEntered: Currency;
  originalAmountEntered: number;
  orderId?: string;
  productId?: string;
  description: string;
  registeredByAdmin: string;
  createdAt: string;
}

export interface FinancialAuditLog {
  id: string;
  action:
    | 'MANUAL_REVENUE_ADDED'
    | 'MANUAL_REVENUE_TOTAL_SET'
    | 'ORDER_MODIFIED'
    | 'ORDER_DELETED'
    | 'BATCH_ORDERS_DELETED'
    | 'ORDER_SOFT_DELETED'
    | 'DISCOUNT_REWARD_RULE_CHANGED'
    | 'BOT_TOKEN_UPDATED';
  targetId?: string;
  oldValue?: string;
  newValue?: string;
  reason: string;
  performedBy: string;
  createdAt: string;
}

export type FeedbackType = 'PHOTO' | 'TEXT';
export type FeedbackStatus = 'PENDING' | 'APPROVED' | 'PUBLISHED' | 'REJECTED' | 'ARCHIVED';

export interface CustomerFeedback {
  id: string;
  userId: number;
  userFullName: string;
  username?: string;
  type: FeedbackType;
  mediaUrl?: string; // photo data url
  reviewText: string;
  status: FeedbackStatus;
  rejectionReason?: string;
  adminNote?: string;
  createdAt: string;
  reviewedAt?: string;
  publishedAt?: string;
  reviewedByAdmin?: string;
}

export interface DiscountDeliveryFailure {
  telegramId: number;
  name?: string;
  error?: string;
  errorCode?: number;
}

export interface DiscountDeliveryReport {
  targetTotal: number;
  sentUserIds: number[];
  failedRecipients: DiscountDeliveryFailure[];
  missedUserIds: number[];
  lastAttemptAt: string;
}

export interface DiscountCode {
  id: string;
  code: string;
  percent: number;
  maxDiscountToman?: number;
  minOrderToman?: number;
  maxUsageCount: number;
  usageMode?: 'global_total' | 'once_per_user';
  usedCount: number;
  expiresAt?: string;
  expiredCleanedAt?: string;
  isActive: boolean;
  assignedToUserId?: number;
  allowedServiceIds?: string[];
  allowedServiceNames?: string[];
  allowedPlanIds?: string[];
  allowedPlanNames?: string[];
  note?: string;
  lastSentToTelegramAt?: string;
  lastBroadcastAt?: string;
  broadcastSentCount?: number;
  deliveryReport?: DiscountDeliveryReport;
  usedByUserIds?: number[];
  usedOrderIds?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface BroadcastExclusionEntry {
  id: string;
  telegramId?: number;
  phone?: string;
  normalizedPhone?: string;
  displayName?: string;
  username?: string;
  identifierInput: string;
  note?: string;
  createdAt: string;
  addedByAdmin?: string;
}

export interface FraudBlacklistEntry {
  id: string;
  telegramId: number;
  displayName?: string;
  username?: string;
  phone?: string;
  reason: string;
  status: 'banned' | 'unbanned';
  telegramNoticeSent?: boolean;
  telegramNoticeError?: string;
  sentMessagesSnapshot?: Array<{ text: string; source: string; timestamp?: string }>;
  ordersSummary?: Array<{ orderNumber: string; serviceName: string; amountToman: number; status: string; createdAt: string }>;
  bannedAt: string;
  bannedByAdmin?: string;
  unbannedAt?: string;
  unbanNote?: string;
  unbannedByAdmin?: string;
  updatedAt?: string;
}

export interface ReferralRewardTier {
  id: string;
  serviceCategory: 'openvpn' | 'wireguard' | 'dns';
  serviceId?: string;
  title: string;
  pointsCost: number;
  durationDays: number;
  trafficGB: number;
  isUnlimited: boolean;
  enabled: boolean;
}

export interface ReferralEligibleServiceInfo {
  serviceId: string;
  title: string;
  category: 'openvpn' | 'wireguard' | 'dns';
  shopEnabled: boolean;
  referralEnabled: boolean;
}

export interface ReferralSettings {
  isEnabled: boolean;
  independentMode?: boolean;
  serviceSwitches?: Record<string, boolean>;
  pointsPerReferral: number;
  pointsPerPurchase: number;
  descriptionText?: string;
  tiers: ReferralRewardTier[];
}

export interface ReferralPointTransaction {
  id: string;
  telegramId: number;
  customerName?: string;
  customerUsername?: string;
  type: 'REFERRAL_JOIN' | 'PURCHASE_BONUS' | 'REWARD_REDEEM' | 'ADMIN_ADJUST';
  deltaPoints: number;
  balanceBefore: number;
  balanceAfter: number;
  description: string;
  relatedUserId?: number;
  relatedOrderId?: string;
  relatedTierId?: string;
  performedBy?: string;
  createdAt: string;
}

export interface ReferralValidPair {
  inviteeId: number;
  inviteeName: string;
  inviteeUsername?: string;
  referrerId: number;
  referrerName: string;
  referrerUsername?: string;
  joinedAt: string;
  pointCredited: boolean;
  successfulOrdersCount: number;
  totalSpentToman: number;
  bonusPointsAwardedToReferrer: number;
}

export interface ReferralGiftOrderSummary {
  id: string;
  orderNumber: string;
  telegramId: number;
  customerName: string;
  customerUsername?: string;
  serviceId: string;
  serviceName: string;
  planName?: string;
  serverName?: string;
  referralPointsSpent: number;
  status: string;
  isDelivered: boolean;
  deliveredAt?: string;
  createdAt: string;
}

export interface SalesReportResponse {
  success: boolean;
  filters: {
    serviceId: string;
    planId: string;
    period: string;
    startDate: string | null;
    endDate: string | null;
  };
  summary: {
    totalOrdersCount: number;
    successfulPurchasesCount: number;
    pendingPaymentCount: number;
    pendingApprovalCount: number;
    cancelledOrFailedCount: number;
    freeTestOrdersCount: number;
    referralGiftOrdersCount: number;
    totalRevenueToman: number;
    totalRevenueRial: number;
    totalDiscountToman: number;
    uniqueBuyingCustomersCount: number;
  };
  usersSummary: {
    totalUsersCount: number;
    activeUsersCount: number;
    restrictedUsersCount: number;
    bannedUsersCount: number;
    uniqueStartedUsersCount: number;
  };
  serviceBreakdown: Array<{
    serviceId: string;
    serviceName: string;
    totalOrdersCount: number;
    successfulPurchasesCount: number;
    pendingPaymentCount: number;
    pendingApprovalCount: number;
    cancelledOrFailedCount: number;
    revenueToman: number;
    revenueRial: number;
    discountToman: number;
    plans: Array<{
      planId: string;
      planName: string;
      totalOrdersCount: number;
      successfulPurchasesCount: number;
      revenueToman: number;
      revenueRial: number;
    }>;
  }>;
  customerStats: Array<{
    telegramId: number;
    displayName: string;
    username?: string;
    totalOrdersCount: number;
    successfulPurchasesCount: number;
    cancelledOrFailedCount: number;
    totalSpentToman: number;
    totalSpentRial: number;
    lastOrderAt?: string;
  }>;
}

export interface SupportTicket {
  id: string;
  ticketCode?: string;
  userId: number;
  userFullName: string;
  username?: string;
  subject: string;
  messages: {
    sender: 'USER' | 'ADMIN';
    text: string;
    mediaUrl?: string;
    mediaType?: 'photo' | 'video';
    timestamp: string;
  }[];
  status: 'OPEN' | 'ANSWERED' | 'CLOSED';
  createdAt: string;
  updatedAt: string;
}

export interface OrderChatMessage {
  id: string;
  sender: 'USER' | 'ADMIN';
  text: string;
  timestamp: string;
  adminName?: string;
  orderNumber?: string;
  mediaUrl?: string;
  mediaType?: 'photo' | 'video';
}

export interface OrderChatThread {
  id: string;
  userId: number;
  userFullName: string;
  username?: string;
  userPhone?: string;
  latestOrderId?: string;
  latestOrderNumber?: string;
  latestOrderStatus?: OrderStatus | string;
  ordersCount: number;
  unreadByAdmin: number;
  messages: OrderChatMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface OrderChatEligibleCustomer {
  userId: number;
  userFullName: string;
  username?: string;
  userPhone?: string;
  ordersCount: number;
  latestOrderId: string;
  latestOrderNumber: string;
  latestOrderStatus: string;
  latestOrderServiceName: string;
  latestOrderDate: string;
  hasOrders?: boolean;
  hasWalletActivity?: boolean;
  walletBalanceToman?: number;
  topupsCount?: number;
  pendingTopupsCount?: number;
  latestTopupNumber?: string;
  latestTopupStatus?: string;
  hasThread: boolean;
  unreadByAdmin: number;
  lastMessageText?: string;
  lastMessageAt?: string;
}

export interface SystemSettings {
  isStoreOpen: boolean; // سوئیچ کلی فروش
  isProductViewEnabled: boolean; // سوئیچ مشاهده محصولات (مستقل)
  productViewDisabledMessage: string;
  storeClosedMessage: string;
  cardHolderName: string;
  cardNumber: string;
  bankName: string;
  supportUsername: string;
  channelUsername: string;
  welcomeMessage: string;
  defaultCurrencyDisplay: Currency;
  botToken?: string;
  botUsername?: string;
  isBotTokenValid?: boolean;
  botTokenLastChecked?: string;
  manualRevenueTargetToman?: number;
  allowMultiServiceCart?: boolean;
  paymentCardNumber?: string;
  paymentCardOwner?: string;
  isPremiumPromoEnabled?: boolean;
  autoReplenishOnZeroEnabled?: boolean;
  useCustomWireguardDns?: boolean;
  customWireguardDns?: string;
  supportText?: string;
  freeTestOpenVpnConfig?: FreeTestOpenVpnConfig;
  freeTestServices?: FreeTestServicesConfig;
  isBuyMenuOrderCustomized?: boolean;
  supportSettings?: SupportSettings;
  satisfactionSettings?: SatisfactionSettings;
  brandName?: string;
  isPhoneVerificationRequired?: boolean;
  isForcedChannelJoinEnabled?: boolean;
  forcedChannelUsername?: string;
  forcedChannelId?: string;
  forcedChannelInviteLink?: string;
  forcedChannelTitle?: string;
  forcedChannelMessage?: string;
  forcedChannelLastError?: string;
  webBrowsingSupport?: WebBrowsingSupportSettings;
}

export interface CryptoWalletConfig {
  id: string;
  name: string;
  symbol: string;
  network: string;
  address: string;
  iconUrl?: string;
  warning?: string;
  isActive: boolean;
  order: number;
}

export interface WebBrowsingSupportSettings {
  enabled: boolean;
  supportCardNumber: string;
  supportCardOwner: string;
  minRewardAmountToman: number;
  includeGamingWireguardReward: boolean;
  rewardSpeedText: string;
  introText: string;
  rewardTemplate: string;
  wallets: CryptoWalletConfig[];
  updatedAt?: string;
}

export type SupporterDonationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';
export type SupporterPaymentMethod = 'CRYPTO' | 'CARD' | 'OTHER';

export interface SupporterDonation {
  id: string;
  telegramId: number;
  customerName: string;
  username?: string;
  method: SupporterPaymentMethod;
  walletId?: string;
  walletSymbol?: string;
  network?: string;
  amountToman: number;
  txRef?: string;
  receiptImage?: string;
  serviceId?: string;
  serviceName?: string;
  status: SupporterDonationStatus;
  note?: string;
  verifiedAt?: string;
  verifiedByAdmin?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface SupporterRewardDelivery {
  id: string;
  telegramId: number;
  serviceId?: string;
  serviceName: string;
  includesGamingWireguard: boolean;
  totalVerifiedTomanAtSend: number;
  messagePreview?: string;
  deliveredViaTelegram: boolean;
  telegramError?: string;
  sentByAdmin: string;
  sentAt: string;
}

export interface SupporterSummaryEntry {
  telegramId: number;
  customerName: string;
  username?: string;
  totalVerifiedToman: number;
  totalPendingToman: number;
  verifiedDonationsCount: number;
  pendingDonationsCount: number;
  tier: 'ELIGIBLE' | 'BELOW_THRESHOLD' | 'PENDING_ONLY';
  upgradedFromBelowThreshold: boolean;
  preferredServiceId?: string;
  preferredServiceName?: string;
  lastDonationAt?: string;
  lastMethod?: SupporterPaymentMethod;
  rewardSent: boolean;
  rewardSentAt?: string;
  rewardDeliveriesCount: number;
  lastRewardServicesLabel?: string;
  donations: SupporterDonation[];
}

export interface FreeTestOpenVpnConfig {
  trafficTotalMB: number;
  trafficGB: number;
  durationDays: number;
  durationHours?: number;
  isUnlimited: boolean;
}

export type FreeTestServiceKey = 'wg' | 'dns' | 'ovpn';

export interface FreeTestServiceSetting {
  key: FreeTestServiceKey;
  enabled: boolean;
  order: number;
}

export interface FreeTestServicesConfig {
  items: FreeTestServiceSetting[];
}

export interface BotSwitchItem {
  id: string;
  name: string;               // e.g. "خرید اشتراک کاهش پینگ"
  buttonText: string;         // e.g. "🎮 خرید اشتراک کاهش پینگ"
  callbackData: string;       // e.g. "menu_buy" or "menu_sw:..."
  menuType: 'reply' | 'inline';
  menuStage: 'main' | 'buy_services' | 'wg_services' | 'wgv_panels' | 'service_detail' | 'plan_select' | 'location_select' | 'payment' | 'custom';
  parentId?: string | null;   // null or undefined for root items, string ID for children
  switchType?: 'menu' | 'message' | 'workflow' | 'action' | 'service' | 'input' | 'support' | 'orders';
  inputType?: 'receipt' | 'feedback' | 'text' | 'phone';
  targetWorkflowId?: string;  // ID of linked workflow in Workflow Engine (Part 2)
  commandCode?: string;       // Optional telegram command e.g. "/start", "/buy", "/vip"
  description?: string;
  targetServiceId?: string;   // 'srv_wireguard' | 'srv_amneziawg' | 'srv_openvpn' | 'srv_dns'
  targetAction?: string;      // 'open_service' | 'my_services' | 'support' | 'orders' | 'tutorial' | 'cart'
  actionType?: string;        // 'NAVIGATE' | 'OPEN_SERVICE' | 'OPEN_CART'
  replyText?: string;
  row: number;
  col: number;
  order: number;
  isActive: boolean;
  isDraft?: boolean;
  isPublished?: boolean;
  isSupportSwitch?: boolean;
  linkedServiceId?: string;
  createdAt: string;
  updatedAt: string;
}

export type SwitchType = 'BOOLEAN' | 'THREE_STATE' | 'CHOICE' | 'NUMBER' | 'TEXT';

export type SwitchDisplayLocation = 'HEADER' | 'SIDEBAR' | 'SECTION' | 'DASHBOARD';

export type FunctionalBinding =
  | 'STORE_SALES_ACTIVE'
  | 'PRODUCTS_VIEW_ENABLED'
  | 'CUSTOMER_REVIEWS_ACTIVE'
  | 'WALLET_PAYMENT_ACTIVE'
  | 'CARD_TO_CARD_ACTIVE'
  | 'DISCOUNT_CODES_ACTIVE'
  | 'MAINTENANCE_BANNER'
  | 'CUSTOM_FLAG';

export interface PanelSwitch {
  id: string;
  key: string;
  title: string;
  description: string;
  type: SwitchType;
  currentValue: any;
  defaultValue: any;
  sectionId?: string;
  displayLocation: SwitchDisplayLocation;
  colorScheme?: {
    activeColor?: string;
    inactiveColor?: string;
    updatingColor?: string;
  };
  stateLabels?: {
    onLabel?: string;
    offLabel?: string;
    updatingLabel?: string;
  };
  stateMessages?: {
    onMessage?: string;
    offMessage?: string;
    updatingMessage?: string;
  };
  functionalBinding?: FunctionalBinding;
  order: number;
  isEnabled: boolean;
  isVisible: boolean;
  requiredRole?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PanelSection {
  id: string;
  title: string;
  icon: string;
  description?: string;
  color?: string;
  parentId?: string | null;
  order: number;
  isVisible: boolean;
  isEnabled: boolean;
  isBuiltIn: boolean;
  componentKey?: string;
  customContent?: {
    type: 'CARDS' | 'TEXT' | 'SWITCHES' | 'KEY_VALUES';
    content: string;
    metadata?: Record<string, any>;
  };
  requiredRole?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PanelStructureAuditLog {
  id: string;
  action:
    | 'SECTION_CREATED'
    | 'SECTION_UPDATED'
    | 'SECTION_DELETED'
    | 'SECTION_REORDERED'
    | 'SECTION_MOVED'
    | 'SWITCH_CREATED'
    | 'SWITCH_UPDATED'
    | 'SWITCH_DELETED'
    | 'SWITCH_TOGGLED'
    | 'STRUCTURE_RESET'
    | 'PRESET_APPLIED';
  targetType: 'SECTION' | 'SWITCH' | 'STRUCTURE';
  targetId: string;
  targetName?: string;
  oldValue?: string;
  newValue?: string;
  performedBy: string;
  reason?: string;
  createdAt: string;
}

export interface AccountingLedgerEntry {
  id: string;
  rowNumber: number;
  orderId: string;
  orderNumber: string;
  telegramId: number;
  customerName: string;
  customerUsername?: string;
  customerSuccessfulOrdersCount: number;
  amountToman: number;
  amountRial: number;
  currencyDetected: Currency;
  serviceName: string;
  monthKey: string;
  paymentDate: string;
  createdAt: string;
}

export interface MonthlyRevenueArchive {
  monthKey: string;
  year: number;
  month: number;
  jalaliLabel: string;
  gregorianLabel: string;
  grossRevenueToman: number;
  calculatedRevenueToman: number;
  calculatedRevenueRial: number;
  calculationPercentApplied: number;
  successfulOrdersCount: number;
  uniqueCustomersCount: number;
  status: 'open' | 'archived';
  closedAt?: string;
  closedBy?: string;
  note?: string;
}

export interface AccountingCalendarMonth {
  monthKey: string;
  year: number;
  month: number;
  jalaliLabel: string;
  gregorianLabel: string;
  status: 'open' | 'archived' | 'upcoming';
  grossRevenueToman: number;
  calculatedRevenueToman: number;
  calculatedRevenueRial: number;
  calculationPercentApplied: number;
  successfulOrdersCount: number;
  uniqueCustomersCount: number;
  closedAt?: string;
  closedBy?: string;
}

export interface AccountingSummaryResponse {
  success: boolean;
  activeMonthKey: string;
  activeMonthLabel: string;
  revenueCalculationPercent: number;
  revenueResetAt?: string;
  manualTodayRevenueToman?: number;
  manualTodayRevenueDate?: string;
  manualTodayRevenueNote?: string;
  currentMonth: {
    monthKey: string;
    jalaliLabel: string;
    gregorianLabel: string;
    grossRevenueToman: number;
    grossRevenueRial: number;
    calculatedRevenueToman: number;
    calculatedRevenueRial: number;
    successfulOrdersCount: number;
    uniqueCustomersCount: number;
  };
  previousMonthsTotal: {
    grossRevenueToman: number;
    grossRevenueRial: number;
    calculatedRevenueToman: number;
    calculatedRevenueRial: number;
    successfulOrdersCount: number;
    archivedMonthsCount: number;
  };
  grandTotal: {
    grossRevenueToman: number;
    grossRevenueRial: number;
    calculatedRevenueToman: number;
    calculatedRevenueRial: number;
    successfulOrdersCount: number;
  };
  monthlyArchives: MonthlyRevenueArchive[];
  calendar2028Schedule: AccountingCalendarMonth[];
  ledgerEntries: AccountingLedgerEntry[];
  iranianDnsIps: string[];
  blockedIranianIps: string[];
  lastSyncedAt?: string;
}

export type BroadcastTargetGroup = 'all' | 'buyers' | 'free_test_only' | 'test_user';
export type BroadcastMediaType = 'none' | 'photo';

export interface BroadcastErrorSample {
  telegramId: number;
  displayName?: string;
  errorCode?: number;
  description: string;
}

export interface BroadcastJobState {
  id: string;
  targetGroup: BroadcastTargetGroup;
  targetGroupLabel: string;
  textPreview: string;
  mediaType: BroadcastMediaType;
  mediaFilename?: string;
  status: 'running' | 'completed' | 'cancelled' | 'failed';
  totalCount: number;
  processedCount: number;
  successCount: number;
  failedCount: number;
  errorBreakdown: {
    blockedByUser: number;
    chatNotFound: number;
    rateLimited: number;
    other: number;
  };
  sampleErrors: BroadcastErrorSample[];
  startedAt: string;
  finishedAt?: string;
  adminName?: string;
  stageLabel?: string;
}

export interface BroadcastBlockedUser {
  telegramId: number;
  displayName: string;
  username?: string;
  phone?: string;
  botBlockedAt?: string;
}

export interface StagedTelegramBroadcastMedia {
  mediaType: 'photo';
  fileId: string;
  fileName?: string;
  fileSize?: number;
  mimeType?: string;
  caption?: string;
  receivedAt: string;
}

export interface BroadcastAudienceStatsResponse {
  success: boolean;
  botConfigured: boolean;
  botUsername?: string;
  totalUsers: number;
  buyersCount: number;
  freeTestOnlyCount: number;
  neitherCount: number;
  bothFreeTestAndBuyerCount: number;
  blockedBotUsersCount: number;
  blockedBotUsers: BroadcastBlockedUser[];
  stagedTelegramMedia?: StagedTelegramBroadcastMedia | null;
  adminCandidate?: {
    telegramId: number;
    displayName: string;
    username?: string;
  } | null;
  activeJob?: BroadcastJobState | null;
  history: BroadcastJobState[];
}

export type BotGuideCategory =
  | 'main_menu'
  | 'buy_menu'
  | 'service_plans'
  | 'location_and_checkout'
  | 'free_test'
  | 'satisfaction'
  | 'support'
  | 'order_chat'
  | 'custom_switch';

export interface BotGuidePlaceholder {
  token: string;
  label: string;
  sampleValue: string;
}

export interface BotGuideButtonPreview {
  text: string;
  type: 'callback' | 'url' | 'copy_text';
  targetDescription?: string;
}

export interface BotGuideTextEntry {
  id: string;
  title: string;
  category: BotGuideCategory;
  categoryLabel: string;
  menuName: string;
  switchName: string;
  switchId?: string;
  serviceId?: string;
  serviceName: string;
  stageLabel: string;
  triggerLabel: string;
  locationInBot: string;
  defaultText: string;
  customText: string | null;
  effectiveText: string;
  isCustomized: boolean;
  isActiveInBot: boolean;
  inlineButtonsRows: BotGuideButtonPreview[][];
  placeholders: BotGuidePlaceholder[];
  updatedAt?: string;
  updatedByAdmin?: string;
}

export type WalletTransactionType =
  | 'ADMIN_CREDIT'
  | 'ADMIN_DEBIT'
  | 'TOPUP_APPROVED'
  | 'OVERPAYMENT_CREDIT'
  | 'ORDER_PURCHASE'
  | 'REFUND_CREDIT';

export interface WalletTransaction {
  id: string;
  telegramId: number;
  userId?: string;
  customerName?: string;
  customerUsername?: string;
  customerPhone?: string;
  type: WalletTransactionType;
  direction: 'CREDIT' | 'DEBIT';
  amountToman: number;
  balanceBeforeToman: number;
  balanceAfterToman: number;
  depositedAmountToman?: number;
  orderAmountToman?: number;
  remainingSurplusToman?: number;
  description: string;
  referenceKey?: string;
  orderId?: string;
  orderNumber?: string;
  topupRequestId?: string;
  performedBy: string;
  createdAt: string;
}

export type WalletTopupStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export interface WalletTopupRequest {
  id: string;
  requestNumber: string;
  telegramId: number;
  customerName: string;
  customerUsername?: string;
  customerPhone?: string;
  requestedAmountToman: number;
  approvedAmountToman?: number;
  receiptImage?: string;
  receiptImages?: string[];
  customerNote?: string;
  status: WalletTopupStatus;
  rejectionReason?: string;
  reviewedByAdmin?: string;
  reviewedAt?: string;
  walletTransactionId?: string;
  createdAt: string;
}

export * from './workflow';

