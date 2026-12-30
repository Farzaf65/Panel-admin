import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import {
  parseRawConfigBlocks,
  OpenVpnSubEntry,
  extractOpenVpnSubAndPassword,
  formatOpenVpnSubBlock,
  validateHttpSubUrl
} from '../utils/configParser';
import {
  Product,
  User,
  Order,
  OrderStatus,
  FinancialRecord,
  FinancialAuditLog,
  CustomerFeedback,
  FeedbackStatus,
  DiscountCode,
  SupportTicket,
  SystemSettings,
  ConfigItem,
  Currency,
  ServiceStatus,
  PanelSection,
  PanelSwitch,
  PanelStructureAuditLog,
  ServerItem,
  BotStatusInfo,
  BotSwitchItem,
  BotWorkflow,
  BotWorkflowVersion,
  BotFormSubmission,
  BotExecutionLog,
  WorkflowValidationIssue,
  AbuseProtectionSettings,
  SupportSettings,
  SatisfactionSettings,
  AccountingSummaryResponse,
  ZipConfigPackage,
  OrderChatThread,
  OrderChatEligibleCustomer,
  BotGuideTextEntry,
  FreeTestServiceKey,
  FreeTestServicesConfig,
  WalletTransaction,
  WalletTopupRequest,
  ReferralSettings,
  ReferralEligibleServiceInfo,
  ReferralPointTransaction,
  ReferralValidPair,
  ReferralGiftOrderSummary,
  SalesReportResponse
} from '../types';
import {
  initialSettings,
  initialProducts,
  initialUsers,
  initialOrders,
  initialFinancialRecords,
  initialAuditLogs,
  initialFeedbacks,
  initialDiscounts,
  initialSupportTickets,
  initialConfigs,
  initialPanelSections,
  initialPanelSwitches,
  initialPanelAuditLogs,
  initialServers,
  initialBotSwitches,
  initialWorkflows
} from '../data/mockData';
import { convertToToman } from '../utils/currency';

const mapBackendUserToUser = (u: any): User => ({
  id: Number(u.telegramId || u.id),
  firstName: u.displayName || u.firstName || 'کاربر',
  lastName: u.lastName || '',
  username: u.username || '',
  phoneNumber: u.phone || u.phoneNumber || undefined,
  isRegistered: true,
  hasStartedBot: Boolean(u.hasStartedBot || u.firstStartedAt),
  firstStartedAt: u.firstStartedAt || undefined,
  hasUsedFreeTestWg: Boolean(u.hasUsedFreeTestWg ?? u.hasReceivedFreeTestWg),
  hasUsedFreeTestDns: Boolean(u.hasUsedFreeTestDns ?? u.hasReceivedFreeTestDns),
  hasUsedFreeTestOvpn: Boolean(u.hasUsedFreeTestOvpn ?? u.hasReceivedFreeTestOvpn),
  hasReceivedFreeTestEver: Boolean(u.hasReceivedFreeTestEver),
  freeTestWgResetAt: u.freeTestWgResetAt,
  freeTestDnsResetAt: u.freeTestDnsResetAt,
  freeTestOvpnResetAt: u.freeTestOvpnResetAt,
  subscriptions: Array.isArray(u.subscriptions) ? u.subscriptions : [],
  referredBy: u.referredBy ? Number(u.referredBy) : undefined,
  referralPoints: Number(u.referralPoints ?? 0),
  referralCount: Number(u.referralCount ?? 0),
  purchasePointsCount: Number(u.purchasePointsCount ?? 0),
  referredPurchaseCount: Number(u.referredPurchaseCount ?? 0),
  spentPointsCount: Number(u.spentPointsCount ?? 0),
  referralGiftsCount: Number(u.referralGiftsCount ?? 0),
  referralPointTransactions: Array.isArray(u.referralPointTransactions) ? u.referralPointTransactions : [],
  walletBalanceToman: u.walletBalance ?? u.walletBalanceToman ?? 0,
  isBlocked: u.status === 'banned',
  hasBlockedBot: Boolean(u.hasBlockedBot),
  botBlockedAt: u.botBlockedAt,
  status: u.status || 'active',
  restrictedUntil: u.restrictedUntil,
  restrictionReason: u.restrictionReason,
  abuseWarningSent: Boolean(u.abuseWarningSent),
  abuseWarningAt: u.abuseWarningAt,
  isChannelMemberVerified: Boolean(u.isChannelMemberVerified),
  totalOrdersCount: u.totalOrdersCount || 0,
  successfulOrdersCount: typeof u.successfulOrdersCount === 'number' ? u.successfulOrdersCount : 0,
  totalSpentToman: u.totalSpentToman || 0,
  registeredAt: u.createdAt || u.registeredAt || new Date().toISOString(),
  lastActiveAt: u.lastActivityAt || u.lastActiveAt || new Date().toISOString()
});

interface StoreContextType {
  settings: SystemSettings;
  updateSettings: (newSettings: Partial<SystemSettings>) => void;
  products: Product[];
  addProduct: (product: Omit<Product, 'id' | 'createdAt' | 'availableConfigsCount'>) => void;
  updateProduct: (id: string, updates: Partial<Product> & { buttonText?: string }) => void;
  deleteProduct: (id: string) => void;
  setProductStatus: (id: string, status: ServiceStatus, message?: string) => Promise<boolean>;
  adjustServicePrices: (payload: {
    serviceIds?: string[] | 'all';
    mode: 'decrease' | 'increase';
    percent: number;
    adminName?: string;
  }) => Promise<{ success: boolean; affectedServicesCount?: number; affectedPlansCount?: number; error?: string }>;
  restoreServicePrices: (payload?: {
    serviceIds?: string[] | 'all';
    adminName?: string;
  }) => Promise<{ success: boolean; restoredServicesCount?: number; restoredPlansCount?: number; error?: string }>;
  toggleProductView: () => Promise<void>;
  toggleStoreOpen: () => Promise<void>;
  togglePremiumPromoEnabled: (nextState?: boolean) => Promise<boolean>;
  toggleAutoReplenishOnZero: (nextState?: boolean) => Promise<{
    success: boolean;
    enabled: boolean;
    addedCount: number;
    fulfilledCount: number;
    replenishedPools?: string[];
  }>;
  runAutoReplenishEmptyPools: () => Promise<{
    success: boolean;
    addedCount: number;
    fulfilledCount: number;
    replenishedPools?: string[];
  }>;
  updateChannelSettings: (payload: {
    isForcedChannelJoinEnabled?: boolean;
    forcedChannelUsername?: string;
    forcedChannelId?: string;
    forcedChannelInviteLink?: string;
    forcedChannelTitle?: string;
    forcedChannelMessage?: string;
    supportUsername?: string;
    brandName?: string;
    adminName?: string;
  }) => Promise<{ success: boolean; settings?: SystemSettings; channelSwitch?: BotSwitchItem; channelJoinUrl?: string; error?: string }>;
  testChannelConnection: (payload?: {
    forcedChannelUsername?: string;
    forcedChannelId?: string;
    forcedChannelInviteLink?: string;
  }) => Promise<{ ok: boolean; isAdmin?: boolean; botRole?: string; chatTitle?: string; chatUsername?: string; chatId?: string; inviteLink?: string; message?: string; error?: string }>;
  updateFreeTestOpenVpnConfig: (payload: { trafficTotalMB?: number; trafficGB?: number; isUnlimited?: boolean; durationDays?: number; durationHours?: number; adminName?: string }) => Promise<{ success: boolean; config?: any; error?: string }>;
  getOpenVpnSubscriptions: () => Promise<Array<{ userId: string; telegramId: number; customerName: string; customerUsername?: string; customerPhone?: string; isFreeTest?: boolean; isPremiumGift?: boolean; subscription: any }>>;
  refreshServices: () => Promise<void>;
  refreshBotSwitches: () => Promise<void>;
  markConfigEditingActive: () => void;
  users: User[];
  walletTransactions: WalletTransaction[];
  walletTopupRequests: WalletTopupRequest[];
  refreshWalletData: () => Promise<void>;
  adjustUserWallet: (params: {
    userId: number;
    action: 'credit' | 'debit';
    amountToman: number;
    description: string;
    referenceKey?: string;
    adminName?: string;
    notifyUser?: boolean;
  }) => Promise<{
    success: boolean;
    walletBalance?: number;
    transaction?: WalletTransaction;
    error?: string;
    duplicate?: boolean;
  }>;
  reviewWalletTopup: (params: {
    requestId: string;
    action: 'approve' | 'reject';
    approvedAmountToman?: number;
    rejectionReason?: string;
    adminName?: string;
  }) => Promise<{
    success: boolean;
    topupRequest?: WalletTopupRequest;
    walletBalance?: number;
    error?: string;
    duplicate?: boolean;
  }>;
  registerUser: (userData: Partial<User>) => void;
  updateUserWallet: (userId: number, deltaToman: number, description?: string) => void;
  toggleUserBlock: (userId: number) => void;
  updateUserStatus: (userId: number, status: 'active' | 'restricted' | 'banned', reason?: string) => Promise<void>;
  batchUpdateUsersStatus: (userIds: number[], status: 'active' | 'restricted' | 'banned', reason?: string) => Promise<void>;
  deleteUserAccount: (userId: number) => Promise<boolean>;
  batchDeleteUserAccounts: (userIds: number[]) => Promise<number>;
  purgeTestUsers: () => Promise<number>;
  sendUserWarning: (userId: number, message: string) => Promise<void>;
  abuseSettings: AbuseProtectionSettings | null;
  updateAbuseSettings: (settings: Partial<AbuseProtectionSettings>) => Promise<void>;
  supportSettings: SupportSettings;
  updateSupportSettings: (updates: Partial<SupportSettings>) => Promise<boolean>;
  purgeAllSupportChats: (adminName?: string) => Promise<{
    success: boolean;
    ticketsCleared?: number;
    orderChatsCleared?: number;
    notifiedUsers?: number;
    error?: string;
  }>;
  satisfactionSettings: SatisfactionSettings;
  updateSatisfactionSettings: (updates: Partial<SatisfactionSettings>) => Promise<boolean>;
  orders: Order[];
  createOrderFromUser: (order: Partial<Order>) => string;
  approveOrder: (
    orderId: string,
    options?: { depositedAmountToman?: number }
  ) => Promise<{
    success: boolean;
    waitingForInventory?: boolean;
    surplusCreditedToman?: number;
    userWalletBalance?: number;
    message?: string;
    error?: string;
  } | void>;
  rejectOrder: (orderId: string, reason?: string) => Promise<{ success: boolean; error?: string }>;
  modifyOrderAmount: (orderId: string, newAmountToman: number, reason: string, adminName?: string) => void;
  softDeleteOrder: (orderId: string, reason: string, adminName?: string) => Promise<void>;
  deleteOrder: (orderId: string, reason: string, permanent?: boolean, adminName?: string) => Promise<void>;
  bulkDeleteOrders: (orderIds: string[], reason: string, permanent?: boolean, adminName?: string) => Promise<void>;
  deleteOrderReceipts: (
    orderIds: string[],
    adminName?: string,
    options?: { removeFromQueue?: boolean }
  ) => Promise<{ success: boolean; clearedCount?: number; removedOrderCount?: number; error?: string }>;
  updateOrder: (orderId: string, updates: Partial<Order>, adminName?: string) => void;
  configs: ConfigItem[];
  addConfigsBulk: (
    productId: string,
    configsText: string,
    serverId?: string,
    planId?: string,
    options?: {
      isPremium?: boolean;
      isFreeTest?: boolean;
      testType?: 'wg' | 'dns' | 'ovpn' | 'both';
      configsList?: string[];
      zipPackages?: ZipConfigPackage[];
      openVpnSubEntries?: OpenVpnSubEntry[];
    }
  ) => number;
  generateBulkConfigsAndCharge: (params: {
    targetCategory?: 'subscription' | 'free_test' | 'premium';
    targetServiceId?: string;
    planId?: string;
    isFreeTest?: boolean;
    isPremium?: boolean;
    testType?: 'wg' | 'dns' | 'both';
    mode: 'WIREGUARD_ONLY' | 'DNS_ONLY' | 'DUAL_SERVICE';
    serverId: string;
    quantity: number;
    distribution?: 'per_server' | 'total_distributed';
    showIranIps?: boolean;
    showForeignIpDns?: boolean;
    useExactIp?: boolean;
    operator?: string;
    mtu?: number | 'random';
    customName?: string;
    namingStyle?: 'underscore' | 'joined';
    useCustomDns?: boolean;
    customDns?: string;
    configsPerZip?: 5 | 6;
    adminName?: string;
    autoChargeInventory?: boolean;
  }) => Promise<{
    success: boolean;
    totalGenerated: number;
    wireguardCount: number;
    dnsCount: number;
    chargedToInventory: number;
    serversCount: number;
    customDnsApplied?: string | null;
    items: Array<any>;
    error?: string;
  }>;
  toggleConfig: (id: string) => void;
  deleteConfig: (id: string) => void;
  deleteConfigsBatch: (ids: string[]) => Promise<void>;
  clearAllConfigs: (category?: 'all' | 'free_test' | 'paid' | 'premium', serviceId?: string) => Promise<void>;
  fixConfigFiltering: (id: string) => Promise<{ success: boolean; message?: string }>;
  batchFixFiltering: () => Promise<{ success: boolean; fixedCount: number; message?: string }>;
  updateConfigItem: (id: string, updates: Partial<ConfigItem>) => Promise<boolean>;
  refreshConfigs: () => Promise<void>;
  inspectZipPackage: (zipPackages: Array<{ fileName: string; base64Data: string; sizeBytes?: number }>) => Promise<{
    success: boolean;
    results?: Array<{
      valid: boolean;
      error?: string;
      zipFilename: string;
      zipSizeBytes: number;
      innerConfigsCount: number;
      usableConfigsCount: number;
      duplicateConfigsCount: number;
      innerEntryNames: string[];
      usableEntryNames: string[];
      duplicateEntryNames: string[];
    }>;
    error?: string;
  }>;
  extractZipConfig: (configId: string) => Promise<{
    success: boolean;
    extractedCount?: number;
    skippedDuplicatesCount?: number;
    error?: string;
  }>;
  financialRecords: FinancialRecord[];
  accountingData: AccountingSummaryResponse | null;
  fetchAccounting: () => Promise<AccountingSummaryResponse | null>;
  fetchSalesReport: (filters?: {
    serviceId?: string;
    planId?: string;
    period?: string;
    startDate?: string;
    endDate?: string;
  }) => Promise<SalesReportResponse | null>;
  updateRevenueCalculationPercent: (percent: number, adminName?: string) => Promise<{ success: boolean; error?: string }>;
  closeAccountingMonth: (note?: string, adminName?: string) => Promise<{ success: boolean; error?: string }>;
  updateOrderPaymentAmount: (
    orderId: string,
    amount: number,
    currency: 'AUTO' | 'TOMAN' | 'RIAL',
    reason: string,
    adminName?: string
  ) => Promise<{ success: boolean; detected?: string; error?: string }>;
  addManualRevenue: (amount: number, currency: Currency, description: string, adminName?: string) => void;
  deleteManualRevenue: (id: string, adminName?: string) => void;
  clearAllManualRevenues: (adminName?: string) => void;
  resetAllRevenue: (payload: { todayRevenueToman?: number; note?: string; adminName?: string }) => Promise<{ success: boolean; error?: string }>;
  setManualRevenueTarget: (targetToman: number, reason: string, adminName?: string) => void;
  updateBotToken: (newToken: string, botUsername?: string) => void;
  auditLogs: FinancialAuditLog[];
  feedbacks: CustomerFeedback[];
  addFeedback: (fb: Omit<CustomerFeedback, 'id' | 'createdAt' | 'status'>) => void;
  updateFeedbackStatus: (id: string, status: FeedbackStatus, rejectionReason?: string, adminName?: string) => Promise<void>;
  deleteFeedback: (id: string) => Promise<void>;
  discounts: DiscountCode[];
  refreshDiscounts: () => Promise<void>;
  createDiscount: (payload: {
    code?: string;
    percent: number;
    maxUsageCount?: number;
    usageMode?: 'global_total' | 'once_per_user';
    assignedToUserId?: number;
    allowedServiceIds?: string[];
    allowedPlanIds?: string[];
    note?: string;
    sendToTelegram?: boolean;
    broadcastToAllUsers?: boolean;
    isActive?: boolean;
    maxDiscountToman?: number;
    minOrderToman?: number;
    expiresAt?: string;
    adminName?: string;
  }) => Promise<{
    success: boolean;
    discount?: DiscountCode;
    telegramSent?: boolean;
    telegramError?: string;
    broadcastSentCount?: number;
    broadcastFailedCount?: number;
    error?: string;
  }>;
  toggleDiscountActive: (id: string, isActive: boolean) => Promise<{ success: boolean; error?: string }>;
  sendDiscountToTelegram: (id: string, telegramId?: number) => Promise<{ success: boolean; error?: string }>;
  broadcastDiscountToTelegram: (id: string) => Promise<{
    success: boolean;
    sentCount?: number;
    failedCount?: number;
    totalTargets?: number;
    error?: string;
  }>;
  resendDiscountMissed: (id: string) => Promise<{
    success: boolean;
    resentCount?: number;
    failedCount?: number;
    targetCount?: number;
    message?: string;
    error?: string;
  }>;
  addDiscount: (discount: Omit<DiscountCode, 'id' | 'createdAt' | 'usedCount'>) => Promise<void>;
  deleteDiscount: (id: string) => Promise<void>;
  referralSettings: ReferralSettings | null;
  referralEligibleServices: ReferralEligibleServiceInfo[];
  referralTransactions: ReferralPointTransaction[];
  referralValidPairs: ReferralValidPair[];
  referralGiftOrders: ReferralGiftOrderSummary[];
  refreshReferrals: () => Promise<void>;
  updateReferralSettings: (nextSettings: Partial<ReferralSettings>) => Promise<{ success: boolean; error?: string }>;
  adjustUserReferralPoints: (params: {
    telegramId: number;
    deltaPoints: number;
    description: string;
    adminName?: string;
  }) => Promise<{ success: boolean; referralPoints?: number; error?: string }>;
  supportTickets: SupportTicket[];
  replySupportTicket: (ticketId: string, text: string, adminName?: string) => Promise<void>;
  orderChats: OrderChatThread[];
  orderChatCustomers: OrderChatEligibleCustomer[];
  sendOrderChatMessage: (
    userId: number,
    text: string,
    adminName?: string
  ) => Promise<{ success: boolean; telegramDelivered?: boolean; error?: string; thread?: OrderChatThread }>;
  markOrderChatRead: (userId: number) => Promise<void>;
  deleteOrderChatThread: (userId: number) => Promise<void>;
  refreshOrderChats: () => Promise<void>;
  botGuideTexts: BotGuideTextEntry[];
  refreshBotGuideTexts: () => Promise<void>;
  updateBotGuideText: (
    id: string,
    text: string,
    adminName?: string
  ) => Promise<{ success: boolean; item?: BotGuideTextEntry; error?: string }>;
  resetBotGuideText: (
    id: string,
    adminName?: string
  ) => Promise<{ success: boolean; item?: BotGuideTextEntry; error?: string }>;
  currencyDisplay: Currency;
  setCurrencyDisplay: (curr: Currency) => void;
  resetAllData: () => void;

  // Servers & Reference Data
  servers: ServerItem[];
  addServer: (serverData: any) => Promise<void>;
  updateServer: (id: string, updates: any) => Promise<void>;
  toggleServer: (id: string) => Promise<void>;
  deleteServer: (id: string) => Promise<void>;

  // Bot Lifecycle & Token (getMe, Start, Stop, Restart)
  botStatus: BotStatusInfo;
  testBotToken: (token: string) => Promise<{ ok: boolean; bot?: any; error?: string }>;
  saveBotToken: (token: string) => Promise<{ ok: boolean; bot?: any; error?: string; message?: string }>;
  startBot: () => Promise<void>;
  stopBot: () => Promise<void>;
  restartBot: () => Promise<void>;
  refreshBotStatus: () => Promise<void>;
  switchBotMode: (mode: 'polling' | 'webhook', publicUrl?: string) => Promise<{ ok: boolean; error?: string; message?: string; webhookUrl?: string }>;

  // Dynamic Panel Builder
  panelSections: PanelSection[];
  panelSwitches: PanelSwitch[];
  panelAuditLogs: PanelStructureAuditLog[];
  addSection: (section: Omit<PanelSection, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateSection: (id: string, updates: Partial<PanelSection>, reason?: string) => void;
  deleteSection: (id: string, reason?: string) => { success: boolean; message?: string };
  reorderSections: (orderedIds: string[], parentId?: string | null) => void;
  moveSection: (id: string, newParentId: string | null, newOrder?: number) => void;
  toggleSectionVisibility: (id: string) => void;
  toggleSectionEnabled: (id: string) => void;
  addSwitch: (switchData: Omit<PanelSwitch, 'id' | 'createdAt' | 'updatedAt'>) => string;
  updateSwitch: (id: string, updates: Partial<PanelSwitch>, reason?: string) => void;
  deleteSwitch: (id: string, reason?: string) => void;
  toggleSwitchValue: (keyOrId: string, directValue?: any, adminName?: string) => void;
  getSwitchValue: (key: string, defaultVal?: any) => any;
  resetPanelStructure: (preset?: 'DEFAULT' | 'FINANCE_FOCUSED' | 'MINIMAL') => void;
  importPanelStructure: (sections: PanelSection[], switches: PanelSwitch[]) => void;

  // Bot Switches Builder (Dedicated Telegram bot buttons & switches)
  botSwitches: BotSwitchItem[];
  addBotSwitch: (switchData: Partial<BotSwitchItem>) => Promise<void>;
  updateBotSwitch: (
    id: string,
    updates: Partial<BotSwitchItem> & {
      servicePriceToman?: number;
      servicePlans?: any[];
      syncServiceName?: boolean;
    }
  ) => Promise<void>;
  deleteBotSwitch: (id: string, cascade?: boolean) => Promise<boolean>;
  toggleBotSwitch: (id: string, isActive?: boolean, disabledMessage?: string) => Promise<boolean>;
  batchToggleBotSwitches: (params: {
    switchIds?: string[];
    parentId?: string;
    isActive: boolean;
  }) => Promise<{ success: boolean; updatedCount: number }>;
  duplicateBotSwitch: (id: string) => Promise<void>;
  moveBotSwitch: (switchId: string, newParentId: string | null) => Promise<void>;
  reorderBotSwitches: (switchIds: string[]) => Promise<void>;
  publishBotSwitches: () => Promise<{ success: boolean; message: string }>;
  clearAllBotSwitches: () => Promise<void>;
  resetBotSwitches: () => Promise<void>;

  // Quick Inventory Recharge
  quickRechargeInventory: (data: {
    serviceId: string;
    planId?: string;
    serverId?: string;
    mode: 'bulk' | 'manual';
    quantity?: number;
    rawConfigs?: string;
    configsList?: string[];
    zipPackages?: ZipConfigPackage[];
    openVpnSubEntries?: OpenVpnSubEntry[];
    adminName?: string;
    isFreeTest?: boolean;
    isPremium?: boolean;
    testType?: 'wg' | 'dns' | 'ovpn' | 'both';
    useCustomDns?: boolean;
    customDns?: string;
    configsPerZip?: 5 | 6;
  }) => Promise<{ success: boolean; addedCount: number; customDnsApplied?: string | null; error?: string }>;

  // Orders Purge
  purgeOrders: (
    filterType?: 'test_or_rejected' | 'test_only' | 'delivered_only' | 'rejected_only' | 'all'
  ) => Promise<{ success: boolean; purgedCount: number; message?: string }>;

  // Free Test Reset
  resetUsersFreeTestLimit: (params: {
    targetMode: 'single' | 'selected' | 'all';
    userIds?: number[];
    services: 'wg' | 'dns' | 'ovpn' | 'both' | 'all' | Array<'wg' | 'dns' | 'ovpn'>;
  }) => Promise<{ success: boolean; resetCount: number; wgResetCount: number; dnsResetCount: number; ovpnResetCount?: number; error?: string }>;
  syncUserSubscription: (
    userId: number,
    subId: string
  ) => Promise<{ success: boolean; subscription?: any; error?: string }>;
  rechargeUserSubscription: (
    userId: number,
    subId: string,
    payload: {
      planId?: string;
      trafficGB?: number;
      trafficTotalMB?: number;
      isUnlimited?: boolean;
      durationDays?: number;
      resetUsage?: boolean;
      adminName?: string;
    }
  ) => Promise<{ success: boolean; subscription?: any; error?: string }>;
  updateFreeTestControls: (payload: {
    toggles?: Partial<Record<FreeTestServiceKey, boolean>>;
    orderedKeys?: FreeTestServiceKey[];
    adminName?: string;
  }) => Promise<{ success: boolean; freeTestServices?: FreeTestServicesConfig; error?: string }>;

  // Visual Bot Builder & Workflow Engine
  workflows: BotWorkflow[];
  activeWorkflow: BotWorkflow | null;
  setActiveWorkflow: (wf: BotWorkflow | null) => void;
  createWorkflow: (data: Partial<BotWorkflow>) => Promise<BotWorkflow>;
  saveWorkflow: (id: string, updates: Partial<BotWorkflow>) => Promise<void>;
  deleteWorkflow: (id: string) => Promise<{ success: boolean; message?: string }>;
  duplicateWorkflow: (id: string) => Promise<BotWorkflow>;
  deployWorkflow: (id: string, changelog?: string) => Promise<{ success: boolean; issues: WorkflowValidationIssue[]; version?: BotWorkflowVersion }>;
  rollbackWorkflow: (id: string, versionId: string) => Promise<void>;
  validateWorkflow: (wf: BotWorkflow) => Promise<{ isValid: boolean; issues: WorkflowValidationIssue[] }>;
  fetchWorkflowVersions: (wfId: string) => Promise<BotWorkflowVersion[]>;
  exportWorkflow: (wfId: string) => void;
  importWorkflow: (jsonData: any) => Promise<BotWorkflow>;
  workflowLogs: BotExecutionLog[];
  refreshWorkflowLogs: () => Promise<void>;
  simulateWorkflowStep: (params: {
    workflowId: string;
    currentNodeId?: string;
    targetNodeId?: string;
    buttonId?: string;
    formData?: Record<string, any>;
    userContext?: any;
  }) => Promise<any>;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const ordersPollSeqRef = useRef(0);
  const usersPollSeqRef = useRef(0);
  const discountsPollSeqRef = useRef(0);
  const lastOrdersMutationAtRef = useRef(0);
  const lastUsersMutationAtRef = useRef(0);
  const lastConfigMutationAtRef = useRef(0);
  const lastDiscountsMutationAtRef = useRef(0);
  const storeToggleInFlightRef = useRef(false);
  const productViewToggleInFlightRef = useRef(false);

  // Ensure removal of mock orders/users/transactions and soft-deleted orders from previous sessions
  if (typeof window !== 'undefined') {
    const isCleaned = localStorage.getItem('tg_shop_db_clean_v7');
    if (!isCleaned) {
      localStorage.removeItem('tg_shop_orders');
      localStorage.setItem('tg_shop_db_clean_v7', 'true');
    }
  }

  const [settings, setSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem('tg_shop_settings');
    return saved ? JSON.parse(saved) : initialSettings;
  });

  const [products, setProducts] = useState<Product[]>(() => {
    const saved = localStorage.getItem('tg_shop_products');
    return saved ? JSON.parse(saved) : initialProducts;
  });

  const [configs, setConfigs] = useState<ConfigItem[]>(() => {
    const saved = localStorage.getItem('tg_shop_configs');
    return saved ? JSON.parse(saved) : initialConfigs;
  });

  const [users, setUsers] = useState<User[]>(() => {
    const saved = localStorage.getItem('tg_shop_users');
    return saved ? JSON.parse(saved) : initialUsers;
  });

  const [orders, setOrders] = useState<Order[]>(() => {
    const saved = localStorage.getItem('tg_shop_orders');
    if (saved) {
      try {
        const parsed: Order[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter((o) => o.status !== 'SOFT_DELETED' && (o as any).status !== 'deleted');
        }
      } catch {}
    }
    return initialOrders;
  });

  const [financialRecords, setFinancialRecords] = useState<FinancialRecord[]>(() => {
    if (typeof window !== 'undefined' && !localStorage.getItem('tg_shop_manual_finances_clean_v1')) {
      localStorage.setItem('tg_shop_manual_finances_clean_v1', 'true');
      localStorage.removeItem('tg_shop_finances');
      return initialFinancialRecords;
    }
    const saved = localStorage.getItem('tg_shop_finances');
    return saved ? JSON.parse(saved) : initialFinancialRecords;
  });

  const [auditLogs, setAuditLogs] = useState<FinancialAuditLog[]>(() => {
    const saved = localStorage.getItem('tg_shop_audit_logs');
    return saved ? JSON.parse(saved) : initialAuditLogs;
  });

  const [feedbacks, setFeedbacks] = useState<CustomerFeedback[]>(() => {
    const saved = localStorage.getItem('tg_shop_feedbacks');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.map((f: any) =>
            String(f?.type || '').toUpperCase() === 'VIDEO'
              ? { ...f, type: 'TEXT', videoDurationSec: undefined }
              : f
          );
        }
      } catch {}
    }
    return initialFeedbacks;
  });

  const [abuseSettings, setAbuseSettings] = useState<AbuseProtectionSettings | null>(null);
  const [supportSettings, setSupportSettings] = useState<SupportSettings>({
    ticketsEnabled: true,
    orderChatEnabled: true
  });
  const [satisfactionSettings, setSatisfactionSettings] = useState<SatisfactionSettings>({
    allowTextWithPhoto: true
  });

  const [discounts, setDiscounts] = useState<DiscountCode[]>(() => {
    const saved = localStorage.getItem('tg_shop_discounts');
    return saved ? JSON.parse(saved) : initialDiscounts;
  });

  const [supportTickets, setSupportTickets] = useState<SupportTicket[]>(() => {
    const saved = localStorage.getItem('tg_shop_support');
    return saved ? JSON.parse(saved) : initialSupportTickets;
  });

  const [currencyDisplay, setCurrencyDisplay] = useState<Currency>(() => {
    const saved = localStorage.getItem('tg_shop_currency');
    return (saved as Currency) || 'TOMAN';
  });

  const sanitizePanelSections = (list: PanelSection[]): PanelSection[] => {
    const removedIds = new Set(['tutorials', 'community_group', 'vip', 'vip_management']);
    return list
      .filter((s) => !removedIds.has(s.id) && !removedIds.has(s.componentKey || ''))
      .map((s) => {
        if (s.id === 'satisfaction') {
          return {
            ...s,
            title: 'رضایت مشتری (عکس و متن)',
            description: 'بازبینی تصاویر و نظرات متنی ارسال‌شده از ربات',
            parentId: null,
            order: 4
          };
        }
        if (s.id === 'broadcast') {
          return {
            ...s,
            description: 'ارسال اعلان متنی یا تصویر به کل کاربران یا خریداران فعال',
            parentId: null,
            order: 4.5
          };
        }
        return s;
      });
  };

  // Dynamic Panel Builder States (auto-merge any new built-in sections & sanitize deprecated ones)
  const [panelSections, setPanelSections] = useState<PanelSection[]>(() => {
    const saved = localStorage.getItem('tg_shop_panel_sections');
    if (saved) {
      try {
        const parsed: PanelSection[] = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const cleaned = sanitizePanelSections(parsed);
          const existingKeys = new Set(
            cleaned.flatMap((s) => [s.id, s.componentKey].filter(Boolean) as string[])
          );
          const missingBuiltIns = initialPanelSections.filter(
            (builtIn) =>
              builtIn.isBuiltIn &&
              !existingKeys.has(builtIn.id) &&
              (!builtIn.componentKey || !existingKeys.has(builtIn.componentKey))
          );
          if (missingBuiltIns.length > 0) {
            return [...cleaned, ...missingBuiltIns];
          }
          return cleaned;
        }
      } catch {}
    }
    return initialPanelSections;
  });

  const [panelSwitches, setPanelSwitches] = useState<PanelSwitch[]>(() => {
    const saved = localStorage.getItem('tg_shop_panel_switches');
    if (saved) {
      try {
        const parsed: PanelSwitch[] = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          return parsed.filter(
            (sw) =>
              sw.id !== 'sw-referral-system' &&
              sw.functionalBinding !== ('REFERRAL_SYSTEM_ACTIVE' as any)
          );
        }
      } catch {}
    }
    return initialPanelSwitches;
  });

  const [panelAuditLogs, setPanelAuditLogs] = useState<PanelStructureAuditLog[]>(() => {
    const saved = localStorage.getItem('tg_shop_panel_audit_logs');
    return saved ? JSON.parse(saved) : initialPanelAuditLogs;
  });

  const [servers, setServers] = useState<ServerItem[]>(() => {
    const saved = localStorage.getItem('tg_shop_servers');
    return saved ? JSON.parse(saved) : initialServers;
  });

  const [orderChats, setOrderChats] = useState<OrderChatThread[]>([]);
  const [orderChatCustomers, setOrderChatCustomers] = useState<OrderChatEligibleCustomer[]>([]);
  const [botGuideTexts, setBotGuideTexts] = useState<BotGuideTextEntry[]>([]);
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>([]);
  const [walletTopupRequests, setWalletTopupRequests] = useState<WalletTopupRequest[]>([]);
  const [referralSettings, setReferralSettings] = useState<ReferralSettings | null>(null);
  const [referralEligibleServices, setReferralEligibleServices] = useState<ReferralEligibleServiceInfo[]>([]);
  const [referralTransactions, setReferralTransactions] = useState<ReferralPointTransaction[]>([]);
  const [referralValidPairs, setReferralValidPairs] = useState<ReferralValidPair[]>([]);
  const [referralGiftOrders, setReferralGiftOrders] = useState<ReferralGiftOrderSummary[]>([]);

  const refreshReferrals = async () => {
    try {
      const res = await fetch('/api/referrals');
      const data = await res.json();
      if (data && data.success) {
        if (data.settings) setReferralSettings(data.settings);
        if (Array.isArray(data.eligibleServices)) setReferralEligibleServices(data.eligibleServices);
        if (Array.isArray(data.transactions)) setReferralTransactions(data.transactions);
        if (Array.isArray(data.validReferrals)) setReferralValidPairs(data.validReferrals);
        if (Array.isArray(data.giftOrders)) setReferralGiftOrders(data.giftOrders);
      }
    } catch {}
  };

  const refreshWalletData = async () => {
    try {
      const res = await fetch('/api/wallet/overview');
      const data = await res.json();
      if (data && data.success) {
        if (Array.isArray(data.transactions)) setWalletTransactions(data.transactions);
        if (Array.isArray(data.topupRequests)) setWalletTopupRequests(data.topupRequests);
        if (Array.isArray(data.users) && data.users.length > 0) {
          setUsers(prev =>
            prev.map(u => {
              const found = data.users.find((wu: any) => Number(wu.telegramId) === Number(u.id));
              return found ? { ...u, walletBalanceToman: Number(found.walletBalance ?? u.walletBalanceToman) } : u;
            })
          );
        }
      }
    } catch {}
  };

  const refreshBotGuideTexts = async () => {
    try {
      const res = await fetch('/api/bot-guide-texts');
      const data = await res.json();
      if (data && data.success && Array.isArray(data.items)) {
        setBotGuideTexts(data.items);
      }
    } catch {}
  };

  const updateBotGuideText = async (
    id: string,
    text: string,
    adminName = 'مدیریت سیستم'
  ): Promise<{ success: boolean; item?: BotGuideTextEntry; error?: string }> => {
    try {
      const res = await fetch(`/api/bot-guide-texts/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, adminName })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ذخیره متن راهنما' };
      }
      if (Array.isArray(data.items)) {
        setBotGuideTexts(data.items);
      } else {
        await refreshBotGuideTexts();
      }
      if (id.startsWith('custom_sw:')) {
        await refreshBotSwitches();
      }
      return { success: true, item: data.item };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const resetBotGuideText = async (
    id: string,
    adminName = 'مدیریت سیستم'
  ): Promise<{ success: boolean; item?: BotGuideTextEntry; error?: string }> => {
    try {
      const res = await fetch(`/api/bot-guide-texts/${encodeURIComponent(id)}/reset`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در بازگردانی متن پیش‌فرض' };
      }
      if (Array.isArray(data.items)) {
        setBotGuideTexts(data.items);
      } else {
        await refreshBotGuideTexts();
      }
      if (id.startsWith('custom_sw:')) {
        await refreshBotSwitches();
      }
      return { success: true, item: data.item };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const mapBackendServiceToProduct = (srv: any): Product => {
    const isWb = Boolean(srv.isWebBrowsing) || String(srv.id || '').startsWith('srv_web_');
    return {
      id: srv.id,
      name: srv.name,
      category: isWb ? 'وب‌گردی مستقل' : 'کاهش پینگ گیمینگ',
      type: srv.type,
      description: srv.description,
      priceToman: srv.priceToman,
      ...(srv.originalPriceToman !== undefined ? { originalPriceToman: srv.originalPriceToman } : {}),
      ...(srv.priceAdjustmentPercent !== undefined ? { priceAdjustmentPercent: srv.priceAdjustmentPercent } : {}),
      ...(srv.appliedPricePercent !== undefined ? { appliedPricePercent: srv.appliedPricePercent } : {}),
      ...(srv.priceAdjustedAt ? { priceAdjustedAt: srv.priceAdjustedAt } : {}),
      ...(srv.plansUpdatedAt ? { plansUpdatedAt: srv.plansUpdatedAt } : {}),
      ...(srv.stateUpdatedAt ? { stateUpdatedAt: srv.stateUpdatedAt } : {}),
      ...(srv.updatedAt ? { updatedAt: srv.updatedAt } : {}),
      ...(isWb ? { isWebBrowsing: true } : {}),
      ...(srv.forceSupportMode !== undefined ? { forceSupportMode: Boolean(srv.forceSupportMode) } : {}),
      ...(srv.forceSupportModeUpdatedAt ? { forceSupportModeUpdatedAt: srv.forceSupportModeUpdatedAt } : {}),
      durationDays: srv.durationDays || 30,
      trafficGb: srv.trafficGB || 0,
      status: (srv.state === 'disabled' ? 'LOCKED' : srv.state === 'updating' ? 'UPDATING' : 'ACTIVE') as ServiceStatus,
      statusMessage: srv.disabledMessage || srv.updatingMessage || '',
      availableConfigsCount: srv.totalStock ?? 0,
      createdAt: srv.createdAt || '2026-10-30T00:00:00Z',
      plans: srv.plans || []
    };
  };

  const ONE_TO_ONE_PAID_SERVICE_IDS = ['srv_wireguard', 'srv_premium', 'srv_wireguard_volume', 'srv_wg_dns', 'srv_openvpn', 'srv_dns', 'srv_amneziawg'];

  const DEPRECATED_BOT_SWITCH_IDS = new Set([
    'btn_sw_sat_video',
    'btn_root_tutorials',
    'btn_sw_tut_android',
    'btn_sw_tut_ios',
    'btn_sw_tut_windows',
    'btn_root_vip'
  ]);

  const deduplicateSwitches = (switches: BotSwitchItem[]): BotSwitchItem[] => {
    if (!Array.isArray(switches)) return [];
    const seen = new Set<string>();
    return switches.filter((s) => {
      if (!s || !s.id || seen.has(s.id) || DEPRECATED_BOT_SWITCH_IDS.has(s.id)) return false;
      seen.add(s.id);
      return true;
    });
  };

  const [botSwitches, setBotSwitches] = useState<BotSwitchItem[]>(() => {
    const saved = localStorage.getItem('tg_shop_bot_switches');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return deduplicateSwitches(parsed);
      } catch {}
    }
    return deduplicateSwitches(initialBotSwitches);
  });

  const [workflows, setWorkflows] = useState<BotWorkflow[]>(() => {
    const saved = localStorage.getItem('tg_shop_workflows');
    return saved ? JSON.parse(saved) : initialWorkflows;
  });

  const [activeWorkflow, setActiveWorkflow] = useState<BotWorkflow | null>(() => {
    return workflows[0] || initialWorkflows[0] || null;
  });

  const [workflowLogs, setWorkflowLogs] = useState<BotExecutionLog[]>([]);

  const [botStatus, setBotStatus] = useState<BotStatusInfo>({
    status: 'ACTIVE',
    lastChecked: new Date().toISOString(),
    isPollingActive: true,
    username: '@LastCircleKingBot'
  });

  const [accountingData, setAccountingData] = useState<AccountingSummaryResponse | null>(null);

  const fetchAccounting = async (): Promise<AccountingSummaryResponse | null> => {
    try {
      const res = await fetch('/api/accounting');
      const data = await res.json();
      if (data && data.success) {
        setAccountingData(data);
        return data as AccountingSummaryResponse;
      }
    } catch {}
    return null;
  };

  const fetchSalesReport = async (filters?: {
    serviceId?: string;
    planId?: string;
    period?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<SalesReportResponse | null> => {
    try {
      const params = new URLSearchParams();
      if (filters?.serviceId && filters.serviceId !== 'all') params.set('serviceId', filters.serviceId);
      if (filters?.planId && filters.planId !== 'all') params.set('planId', filters.planId);
      if (filters?.period && filters.period !== 'all') params.set('period', filters.period);
      if (filters?.startDate) params.set('startDate', filters.startDate);
      if (filters?.endDate) params.set('endDate', filters.endDate);
      const qs = params.toString();
      const res = await fetch(`/api/sales-report${qs ? `?${qs}` : ''}`);
      const data = await res.json();
      if (res.ok && data && data.success) {
        return data as SalesReportResponse;
      }
    } catch {}
    return null;
  };

  // Sync with backend API
  useEffect(() => {
    const mountConfigStartedAt = Date.now();

    // Sync persistent settings from server database
    fetch('/api/settings')
      .then((res) => res.json())
      .then((data) => {
        if (lastConfigMutationAtRef.current > mountConfigStartedAt) return;
        if (data && typeof data === 'object') {
          setSettings((prev) => ({
            ...prev,
            ...data,
            isPhoneVerificationRequired: false,
            botToken: data.botToken || prev.botToken
          }));
          setPanelSwitches((prev) => {
            let changed = false;
            const next = prev.map((sw) => {
              if (
                sw.functionalBinding === 'STORE_SALES_ACTIVE' &&
                data.isStoreOpen !== undefined &&
                Boolean(sw.currentValue) !== Boolean(data.isStoreOpen)
              ) {
                changed = true;
                return { ...sw, currentValue: Boolean(data.isStoreOpen) };
              }
              if (
                sw.functionalBinding === 'PRODUCTS_VIEW_ENABLED' &&
                data.isProductViewEnabled !== undefined &&
                Boolean(sw.currentValue) !== Boolean(data.isProductViewEnabled)
              ) {
                changed = true;
                return { ...sw, currentValue: Boolean(data.isProductViewEnabled) };
              }
              return sw;
            });
            return changed ? next : prev;
          });
          localStorage.setItem('tg_shop_settings', JSON.stringify(data));
        }
      })
      .catch(() => {});

    // Sync persistent services from server database
    fetch('/api/services')
      .then((res) => res.json())
      .then((data) => {
        if (lastConfigMutationAtRef.current > mountConfigStartedAt) return;
        if (Array.isArray(data) && data.length > 0) {
          const mappedProducts: Product[] = data.map(mapBackendServiceToProduct);
          setProducts(mappedProducts);
          localStorage.setItem('tg_shop_products', JSON.stringify(mappedProducts));
        }
      })
      .catch(() => {});

    fetch('/api/servers')
      .then((res) => res.json())
      .then((data) => {
        if (lastConfigMutationAtRef.current > mountConfigStartedAt) return;
        if (Array.isArray(data) && data.length > 0) setServers(data);
      })
      .catch(() => {});

    fetch('/api/bot/switches')
      .then((res) => res.json())
      .then((data) => {
        if (lastConfigMutationAtRef.current > mountConfigStartedAt) return;
        if (Array.isArray(data)) {
          const unique = deduplicateSwitches(data);
          setBotSwitches(unique);
          localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
        }
      })
      .catch(() => {});

    fetch('/api/workflow/workflows')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setWorkflows(data);
          setActiveWorkflow((curr) => {
            if (!curr) return data[0];
            const found = data.find((w: BotWorkflow) => w.id === curr.id);
            return found || data[0];
          });
        }
      })
      .catch(() => {});

    fetch('/api/workflow/logs')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setWorkflowLogs(data);
      })
      .catch(() => {});

    fetch('/api/abuse-settings')
      .then((res) => res.json())
      .then((data) => {
        if (data) setAbuseSettings(data);
      })
      .catch(() => {});

    fetch('/api/bot/status')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.status) {
          setBotStatus({
            status: data.status.status || (data.isPollingActive ? 'ACTIVE' : 'STOPPED'),
            botId: data.status.botInfo?.id ? String(data.status.botInfo.id) : undefined,
            botName: data.status.botInfo?.first_name,
            username: data.status.botInfo?.username ? `@${data.status.botInfo.username}` : undefined,
            lastChecked: data.status.lastChecked || new Date().toISOString(),
            isPollingActive: data.isPollingActive,
            lastError: data.status.lastError,
            botMode: data.botMode || data.status.botMode || 'polling',
            webhookUrl: data.webhookInfo?.url || data.status.webhookUrl || '',
            webhookBaseUrl: data.webhookBaseUrl || '',
            suggestedPublicUrl: data.suggestedPublicUrl || '',
            pendingUpdateCount: Number(data.webhookInfo?.pending_update_count || data.status.pendingUpdateCount || 0),
            lastWebhookError: data.webhookInfo?.last_error_message || data.status.lastWebhookError
          });
        }
      })
      .catch(() => {});

    fetch('/api/configs')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setConfigs(data);
      })
      .catch(() => {});

    fetch('/api/feedbacks')
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setFeedbacks(
            data.map((f: any) =>
              String(f?.type || '').toUpperCase() === 'VIDEO'
                ? { ...f, type: 'TEXT', videoDurationSec: undefined }
                : f
            )
          );
        }
      })
      .catch(() => {});

    fetch('/api/support/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.success && data.settings) {
          setSupportSettings({
            ticketsEnabled: data.settings.ticketsEnabled !== false,
            orderChatEnabled: data.settings.orderChatEnabled !== false
          });
        }
      })
      .catch(() => {});

    fetch('/api/satisfaction/settings')
      .then((res) => res.json())
      .then((data) => {
        if (data && data.success && data.settings) {
          setSatisfactionSettings({
            allowTextWithPhoto: data.settings.allowTextWithPhoto !== false
          });
        }
      })
      .catch(() => {});

    // Sync persistent orders automatically from backend so all bot orders immediately show up in admin panel
    const syncOrdersFromBackend = () => {
      if (Date.now() - lastOrdersMutationAtRef.current < 2500) return;
      const seq = ++ordersPollSeqRef.current;
      const startedAt = Date.now();
      fetch('/api/orders')
        .then((res) => res.json())
        .then((data) => {
          if (seq !== ordersPollSeqRef.current) return;
          if (lastOrdersMutationAtRef.current > startedAt) return;
          if (Date.now() - lastOrdersMutationAtRef.current < 2500) return;
          if (Array.isArray(data)) {
            let deletedIds: string[] = [];
            try {
              const raw = localStorage.getItem('tg_shop_deleted_order_ids');
              if (raw) deletedIds = JSON.parse(raw);
            } catch {}

            const dedupOrderMap = new Map<string, any>();
            const dedupOrderNumMap = new Map<string, string>();
            for (const bo of data) {
              if (!bo) continue;
              if (bo.status === 'deleted' || bo.status === 'SOFT_DELETED') continue;
              if (deletedIds.includes(String(bo.id)) || deletedIds.includes(String(bo.orderNumber))) continue;
              const oid = String(bo.id || '').trim();
              const onum = String(bo.orderNumber || '').trim();
              const key = oid || onum;
              if (!key) continue;
              const existingKey = dedupOrderMap.has(key)
                ? key
                : (onum && dedupOrderNumMap.has(onum) ? dedupOrderNumMap.get(onum)! : undefined);
              if (existingKey && dedupOrderMap.has(existingKey)) {
                const prev = dedupOrderMap.get(existingKey);
                const prevFinal = prev.status === 'approved' || prev.status === 'rejected' || prev.paymentStatus === 'paid';
                const curFinal = bo.status === 'approved' || bo.status === 'rejected' || bo.paymentStatus === 'paid';
                const prevMs = Date.parse(prev.reviewedAt || prev.updatedAt || prev.createdAt || '') || 0;
                const curMs = Date.parse(bo.reviewedAt || bo.updatedAt || bo.createdAt || '') || 0;
                if ((curFinal && !prevFinal) || (curFinal === prevFinal && curMs >= prevMs)) {
                  dedupOrderMap.set(existingKey, { ...prev, ...bo });
                }
              } else {
                dedupOrderMap.set(key, bo);
                if (onum) dedupOrderNumMap.set(onum, key);
              }
            }

            const mappedOrders: Order[] = Array.from(dedupOrderMap.values())
              .map((bo: any) => {
                let mappedStatus: OrderStatus = 'PENDING_APPROVAL';
                if (bo.status === 'approved' || bo.paymentStatus === 'paid' || bo.status === 'completed') mappedStatus = 'PAID_COMPLETED';
                else if (bo.status === 'rejected' || bo.paymentStatus === 'rejected') mappedStatus = 'REJECTED';
                else if (bo.status === 'pending_payment' || bo.paymentStatus === 'pending_payment') mappedStatus = 'PENDING_PAYMENT';
                else if (bo.status === 'cancelled') mappedStatus = 'CANCELLED';
                else if (bo.status === 'failed' || bo.paymentStatus === 'failed') mappedStatus = 'FAILED';

                const isPremiumOrder = Boolean(bo.isPremiumOrder);
                const isFreeTest = !isPremiumOrder && Boolean(
                  bo.isFreeTest ||
                  bo.serviceId === 'srv_free_test' ||
                  String(bo.orderNumber || '').startsWith('TEST-') ||
                  String(bo.id || '').startsWith('ord_test_') ||
                  bo.serviceType === 'free_test'
                );

                const resolvedAmountToman = Number(bo.amountToman || 0);
                const resolvedOriginalAmountToman = Number(
                  bo.originalAmountToman !== undefined ? bo.originalAmountToman : resolvedAmountToman
                );
                const resolvedDiscountToman = Number(
                  bo.discountToman !== undefined
                    ? bo.discountToman
                    : Math.max(0, resolvedOriginalAmountToman - resolvedAmountToman)
                );

                return {
                  id: bo.id,
                  orderNumber: bo.orderNumber || 1000,
                  userId: bo.telegramId || 1000,
                  userUsername: bo.customerUsername || undefined,
                  userFullName: bo.customerName + (bo.customerUsername ? ` (@${bo.customerUsername})` : ''),
                  userPhone: undefined,
                  productId: bo.serviceId || 'srv_wireguard',
                  productName: `${bo.serviceName || bo.serviceType || 'سرویس گیمینگ'}${bo.planName ? ` - ${bo.planName}` : ''}`,
                  serviceName: bo.serviceName,
                  serverName: bo.serverName,
                  planId: bo.planId,
                  planName: bo.planName,
                  trafficTotalGB: bo.trafficTotalGB,
                  trafficTotalMB: bo.trafficTotalMB,
                  isUnlimited: bo.isUnlimited,
                  durationDays: bo.durationDays,
                  gasslightUsername: bo.gasslightUsername,
                  source: bo.source,
                  deliverySource: bo.deliverySource || bo.source,
                  serviceType: bo.serviceType,
                  isFreeTest,
                  isPremiumOrder,
                  giftDnsData: bo.giftDnsData,
                  giftOpenVpnData: bo.giftOpenVpnData,
                  giftOpenVpnInfo: bo.giftOpenVpnInfo,
                  originalPriceToman: resolvedOriginalAmountToman,
                  originalAmountToman: resolvedOriginalAmountToman,
                  discountCode: bo.discountCode || undefined,
                  discountPercent: typeof bo.discountPercent === 'number' ? bo.discountPercent : undefined,
                  discountToman: resolvedDiscountToman,
                  finalPriceToman: resolvedAmountToman,
                  depositedAmountToman: typeof bo.depositedAmountToman === 'number' ? bo.depositedAmountToman : undefined,
                  surplusCreditedToman: typeof bo.surplusCreditedToman === 'number' ? bo.surplusCreditedToman : undefined,
                  status: mappedStatus,
                  paymentMethod: bo.paymentMethod || 'CARD_TO_CARD',
                  receiptImage: bo.receiptImage,
                  receiptImages: bo.receiptImages,
                  selectedLocations: bo.selectedLocations || (bo.serverName ? [bo.serverName] : []),
                  items: bo.items,
                  deliveredConfig: bo.deliveredConfig,
                  deliveredConfigs: bo.deliveredConfigs,
                  isDelivered: bo.isDelivered,
                  waitingForInventory: bo.waitingForInventory,
                  deliveredAt: bo.deliveredAt,
                  adminNote: bo.rejectionReason || bo.customerNote,
                  createdAt: bo.createdAt || new Date().toISOString(),
                  updatedAt: bo.reviewedAt || bo.createdAt || new Date().toISOString()
                };
              });
            setOrders(mappedOrders);
            localStorage.setItem('tg_shop_orders', JSON.stringify(mappedOrders));
          }
        })
        .catch(() => {});
    };

    const syncUsersFromBackend = () => {
      if (Date.now() - lastUsersMutationAtRef.current < 2500) return;
      const seq = ++usersPollSeqRef.current;
      const startedAt = Date.now();
      fetch('/api/users')
        .then((res) => res.json())
        .then((data) => {
          if (seq !== usersPollSeqRef.current) return;
          if (lastUsersMutationAtRef.current > startedAt) return;
          if (Date.now() - lastUsersMutationAtRef.current < 2500) return;
          if (Array.isArray(data)) {
            const mappedUsers = data.map(mapBackendUserToUser);
            setUsers(mappedUsers);
            localStorage.setItem('tg_shop_users', JSON.stringify(mappedUsers));
          }
        })
        .catch(() => {});
    };

    const syncConfigsFromBackend = () => {
      fetch('/api/configs')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setConfigs(data);
            localStorage.setItem('tg_shop_configs', JSON.stringify(data));
          }
        })
        .catch(() => {});
    };

    const syncTicketsFromBackend = () => {
      fetch('/api/tickets')
        .then((res) => res.json())
        .then((data) => {
          if (Array.isArray(data)) {
            setSupportTickets(data);
            localStorage.setItem('tg_shop_support', JSON.stringify(data));
          }
        })
        .catch(() => {});
    };

    const syncOrderChatsFromBackend = () => {
      fetch('/api/order-chats')
        .then((res) => res.json())
        .then((data) => {
          if (data && data.success) {
            if (Array.isArray(data.threads)) setOrderChats(data.threads);
            if (Array.isArray(data.eligibleCustomers)) setOrderChatCustomers(data.eligibleCustomers);
          }
        })
        .catch(() => {});
    };

    const syncDiscountsFromBackend = () => {
      if (Date.now() - lastDiscountsMutationAtRef.current < 2500) return;
      const seq = ++discountsPollSeqRef.current;
      const startedAt = Date.now();
      fetch('/api/discounts')
        .then((res) => res.json())
        .then((data) => {
          if (seq !== discountsPollSeqRef.current) return;
          if (lastDiscountsMutationAtRef.current > startedAt) return;
          if (Date.now() - lastDiscountsMutationAtRef.current < 2500) return;
          const list = Array.isArray(data) ? data : Array.isArray(data?.discounts) ? data.discounts : null;
          if (list) {
            setDiscounts(list);
            localStorage.setItem('tg_shop_discounts', JSON.stringify(list));
          }
        })
        .catch(() => {});
    };

    const syncConfigFromBackend = () => {
      if (Date.now() - lastConfigMutationAtRef.current < 12000) return;
      const startedAt = Date.now();
      fetch('/api/services')
        .then((res) => res.json())
        .then((data) => {
          if (lastConfigMutationAtRef.current > startedAt || Date.now() - lastConfigMutationAtRef.current < 12000) return;
          if (Array.isArray(data) && data.length > 0) {
            const mappedProducts: Product[] = data.map(mapBackendServiceToProduct);
            const sig = (list: Product[]) =>
              JSON.stringify(
                list.map((p) => ({
                  id: p.id,
                  name: p.name,
                  status: p.status,
                  priceToman: p.priceToman,
                  originalPriceToman: p.originalPriceToman,
                  priceAdjustmentPercent: p.priceAdjustmentPercent,
                  appliedPricePercent: p.appliedPricePercent,
                  plansUpdatedAt: p.plansUpdatedAt,
                  stateUpdatedAt: p.stateUpdatedAt,
                  isWebBrowsing: p.isWebBrowsing,
                  forceSupportMode: p.forceSupportMode,
                  availableConfigsCount: p.availableConfigsCount,
                  plans: p.plans
                }))
              );
            const nextSig = sig(mappedProducts);
            setProducts((prev) => (sig(prev) === nextSig ? prev : mappedProducts));
            localStorage.setItem('tg_shop_products', JSON.stringify(mappedProducts));
          }
        })
        .catch(() => {});
      fetch('/api/bot/switches')
        .then((res) => res.json())
        .then((data) => {
          if (lastConfigMutationAtRef.current > startedAt || Date.now() - lastConfigMutationAtRef.current < 12000) return;
          if (Array.isArray(data)) {
            const unique = deduplicateSwitches(data);
            const serialized = JSON.stringify(unique);
            setBotSwitches((prev) => (JSON.stringify(prev) === serialized ? prev : unique));
            localStorage.setItem('tg_shop_bot_switches', serialized);
          }
        })
        .catch(() => {});
      fetch('/api/settings')
        .then((res) => res.json())
        .then((data) => {
          if (lastConfigMutationAtRef.current > startedAt || Date.now() - lastConfigMutationAtRef.current < 12000) return;
          if (data && typeof data === 'object') {
            setSettings((prev) => ({
              ...prev,
              ...data,
              isPhoneVerificationRequired: false,
              botToken: data.botToken || prev.botToken
            }));
            setPanelSwitches((prev) => {
              let changed = false;
              const next = prev.map((sw) => {
                if (
                  sw.functionalBinding === 'STORE_SALES_ACTIVE' &&
                  data.isStoreOpen !== undefined &&
                  Boolean(sw.currentValue) !== Boolean(data.isStoreOpen)
                ) {
                  changed = true;
                  return { ...sw, currentValue: Boolean(data.isStoreOpen) };
                }
                if (
                  sw.functionalBinding === 'PRODUCTS_VIEW_ENABLED' &&
                  data.isProductViewEnabled !== undefined &&
                  Boolean(sw.currentValue) !== Boolean(data.isProductViewEnabled)
                ) {
                  changed = true;
                  return { ...sw, currentValue: Boolean(data.isProductViewEnabled) };
                }
                return sw;
              });
              return changed ? next : prev;
            });
            localStorage.setItem('tg_shop_settings', JSON.stringify(data));
          }
        })
        .catch(() => {});
    };

    syncOrdersFromBackend();
    syncUsersFromBackend();
    syncConfigsFromBackend();
    syncTicketsFromBackend();
    syncOrderChatsFromBackend();
    syncDiscountsFromBackend();
    refreshBotGuideTexts();
    refreshWalletData();
    refreshReferrals();
    fetchAccounting();

    let pollTick = 0;
    const orderPollInterval = setInterval(() => {
      pollTick++;
      syncOrdersFromBackend();
      syncUsersFromBackend();
      syncConfigsFromBackend();
      syncTicketsFromBackend();
      syncOrderChatsFromBackend();
      syncDiscountsFromBackend();
      refreshWalletData();
      fetchAccounting();
      if (pollTick % 3 === 0) {
        syncConfigFromBackend();
      }
    }, 3000);

    return () => {
      clearInterval(orderPollInterval);
    };
  }, []);

  // Sync to local storage
  useEffect(() => {
    localStorage.setItem('tg_shop_settings', JSON.stringify(settings));
  }, [settings]);

  useEffect(() => {
    localStorage.setItem('tg_shop_servers', JSON.stringify(servers));
  }, [servers]);

  useEffect(() => {
    localStorage.setItem('tg_shop_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('tg_shop_configs', JSON.stringify(configs));
  }, [configs]);

  useEffect(() => {
    localStorage.setItem('tg_shop_users', JSON.stringify(users));
  }, [users]);

  useEffect(() => {
    localStorage.setItem('tg_shop_orders', JSON.stringify(orders));
  }, [orders]);

  useEffect(() => {
    localStorage.setItem('tg_shop_finances', JSON.stringify(financialRecords));
  }, [financialRecords]);

  useEffect(() => {
    localStorage.setItem('tg_shop_audit_logs', JSON.stringify(auditLogs));
  }, [auditLogs]);

  useEffect(() => {
    localStorage.setItem('tg_shop_feedbacks', JSON.stringify(feedbacks));
  }, [feedbacks]);

  useEffect(() => {
    localStorage.setItem('tg_shop_discounts', JSON.stringify(discounts));
  }, [discounts]);

  useEffect(() => {
    localStorage.setItem('tg_shop_support', JSON.stringify(supportTickets));
  }, [supportTickets]);

  useEffect(() => {
    localStorage.setItem('tg_shop_currency', currencyDisplay);
  }, [currencyDisplay]);

  useEffect(() => {
    localStorage.setItem('tg_shop_panel_sections', JSON.stringify(panelSections));
  }, [panelSections]);

  useEffect(() => {
    localStorage.setItem('tg_shop_panel_switches', JSON.stringify(panelSwitches));
  }, [panelSwitches]);

  useEffect(() => {
    localStorage.setItem('tg_shop_panel_audit_logs', JSON.stringify(panelAuditLogs));
  }, [panelAuditLogs]);

  useEffect(() => {
    localStorage.setItem('tg_shop_bot_switches', JSON.stringify(botSwitches));
  }, [botSwitches]);

  // Methods
  const updateSettings = (newSettings: Partial<SystemSettings>) => {
    lastConfigMutationAtRef.current = Date.now();
    setSettings((prev) => ({ ...prev, ...newSettings }));
  };

  const toggleProductView = async () => {
    if (productViewToggleInFlightRef.current) return;
    productViewToggleInFlightRef.current = true;
    const prevVal = Boolean(settings.isProductViewEnabled);
    const nextVal = !prevVal;
    lastConfigMutationAtRef.current = Date.now();
    setSettings((prev) => ({
      ...prev,
      isProductViewEnabled: nextVal
    }));
    setPanelSwitches((prev) =>
      prev.map((sw) =>
        sw.functionalBinding === 'PRODUCTS_VIEW_ENABLED'
          ? { ...sw, currentValue: nextVal, updatedAt: new Date().toISOString() }
          : sw
      )
    );
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isProductViewEnabled: nextVal })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.settings) {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
          botToken: data.settings.botToken || prev.botToken
        }));
        if (Array.isArray(data.botSwitches)) {
          setBotSwitches(deduplicateSwitches(data.botSwitches));
        }
      } else if (!res.ok) {
        setSettings((prev) => ({ ...prev, isProductViewEnabled: prevVal }));
      }
    } catch {
      setSettings((prev) => ({ ...prev, isProductViewEnabled: prevVal }));
    } finally {
      lastConfigMutationAtRef.current = Date.now();
      productViewToggleInFlightRef.current = false;
    }
  };

  const toggleStoreOpen = async () => {
    if (storeToggleInFlightRef.current) return;
    storeToggleInFlightRef.current = true;
    const prevVal = Boolean(settings.isStoreOpen);
    const nextVal = !prevVal;
    lastConfigMutationAtRef.current = Date.now();
    setSettings((prev) => ({
      ...prev,
      isStoreOpen: nextVal
    }));
    setPanelSwitches((prev) =>
      prev.map((sw) =>
        sw.functionalBinding === 'STORE_SALES_ACTIVE'
          ? { ...sw, currentValue: nextVal, updatedAt: new Date().toISOString() }
          : sw
      )
    );
    try {
      const res = await fetch('/api/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isStoreOpen: nextVal })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.settings) {
        setSettings((prev) => ({
          ...prev,
          ...data.settings,
          botToken: data.settings.botToken || prev.botToken
        }));
        if (Array.isArray(data.botSwitches)) {
          setBotSwitches(deduplicateSwitches(data.botSwitches));
        }
      } else if (!res.ok) {
        setSettings((prev) => ({ ...prev, isStoreOpen: prevVal }));
      }
    } catch {
      setSettings((prev) => ({ ...prev, isStoreOpen: prevVal }));
    } finally {
      lastConfigMutationAtRef.current = Date.now();
      storeToggleInFlightRef.current = false;
    }
  };

  const refreshServices = async () => {
    try {
      const res = await fetch('/api/services');
      const data = await res.json();
      if (Array.isArray(data) && data.length > 0) {
        const mappedProducts: Product[] = data.map(mapBackendServiceToProduct);
        setProducts(mappedProducts);
        localStorage.setItem('tg_shop_products', JSON.stringify(mappedProducts));
      }
    } catch {}
  };

  const markConfigEditingActive = () => {
    lastConfigMutationAtRef.current = Date.now();
  };

  const refreshBotSwitches = async () => {
    try {
      const res = await fetch('/api/bot/switches');
      const data = await res.json();
      if (Array.isArray(data)) {
        const unique = deduplicateSwitches(data);
        setBotSwitches(unique);
        localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
      }
    } catch {}
  };

  const togglePremiumPromoEnabled = async (nextState?: boolean): Promise<boolean> => {
    const targetVal = nextState === undefined ? !Boolean(settings.isPremiumPromoEnabled) : Boolean(nextState);
    lastConfigMutationAtRef.current = Date.now();
    setSettings((prev) => {
      const updated = { ...prev, isPremiumPromoEnabled: targetVal };
      localStorage.setItem('tg_shop_settings', JSON.stringify(updated));
      return updated;
    });
    setBotSwitches((prev) =>
      prev.map((sw) =>
        sw.id === 'btn_sw_premium' || sw.callbackData === 'premium_promo:buy'
          ? { ...sw, isActive: targetVal, updatedAt: new Date().toISOString() }
          : sw
      )
    );
    setProducts((prev) =>
      prev.map((p) =>
        p.id === 'srv_premium'
          ? { ...p, status: (targetVal ? 'ACTIVE' : 'LOCKED') as ServiceStatus }
          : p
      )
    );
    try {
      const res = await fetch('/api/settings/premium-promo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: targetVal, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (data && data.settings) {
        const finalVal = Boolean(data.isPremiumPromoEnabled);
        setSettings((prev) => {
          const synced = { ...prev, ...data.settings };
          localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
          return synced;
        });
        setBotSwitches((prev) =>
          prev.map((sw) =>
            sw.id === 'btn_sw_premium' || sw.callbackData === 'premium_promo:buy'
              ? { ...sw, isActive: finalVal }
              : sw
          )
        );
        setProducts((prev) =>
          prev.map((p) =>
            p.id === 'srv_premium'
              ? { ...p, status: (finalVal ? 'ACTIVE' : 'LOCKED') as ServiceStatus }
              : p
          )
        );
        return finalVal;
      }
    } catch {}
    return targetVal;
  };

  const toggleAutoReplenishOnZero = async (nextState?: boolean) => {
    const currentEnabled = settings.autoReplenishOnZeroEnabled !== false;
    const targetVal = nextState === undefined ? !currentEnabled : Boolean(nextState);
    lastConfigMutationAtRef.current = Date.now();
    setSettings((prev) => {
      const updated = { ...prev, autoReplenishOnZeroEnabled: targetVal };
      localStorage.setItem('tg_shop_settings', JSON.stringify(updated));
      return updated;
    });

    try {
      const res = await fetch('/api/settings/auto-replenish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: targetVal,
          replenishEmptyPools: targetVal,
          adminName: 'مدیر سیستم'
        })
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (data?.settings) {
        setSettings((prev) => {
          const synced = { ...prev, ...data.settings };
          localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
          return synced;
        });
      }
      if (Array.isArray(data?.configs)) {
        setConfigs(data.configs);
        localStorage.setItem('tg_shop_configs', JSON.stringify(data.configs));
      }
      if (Array.isArray(data?.services)) {
        const mappedProducts = data.services.map(mapBackendServiceToProduct);
        setProducts(mappedProducts);
        localStorage.setItem('tg_shop_products', JSON.stringify(mappedProducts));
      }
      if (Number(data?.fulfilledCount || 0) > 0) {
        try {
          const ordRes = await fetch('/api/orders');
          const ordJson = await ordRes.json();
          if (Array.isArray(ordJson)) {
            const byId = new Map<string, any>(ordJson.map((bo: any) => [bo.id, bo]));
            setOrders((prev) =>
              prev.map((o) => {
                const bo = byId.get(o.id);
                if (!bo) return o;
                return {
                  ...o,
                  waitingForInventory: Boolean(bo.waitingForInventory),
                  deliveredConfig: bo.deliveredConfig ?? o.deliveredConfig,
                  deliveredAt: bo.deliveredAt ?? o.deliveredAt,
                  status: bo.status === 'approved' || bo.paymentStatus === 'paid' ? 'PAID_COMPLETED' : o.status
                };
              })
            );
          }
        } catch {}
      }
      return {
        success: Boolean(data?.success ?? res.ok),
        enabled: data?.autoReplenishOnZeroEnabled !== undefined ? Boolean(data.autoReplenishOnZeroEnabled) : targetVal,
        addedCount: Number(data?.addedCount || 0),
        fulfilledCount: Number(data?.fulfilledCount || 0),
        replenishedPools: Array.isArray(data?.replenishedPools) ? data.replenishedPools : []
      };
    } catch {
      return {
        success: false,
        enabled: targetVal,
        addedCount: 0,
        fulfilledCount: 0,
        replenishedPools: []
      };
    }
  };

  const runAutoReplenishEmptyPools = async () => {
    lastConfigMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/configs/auto-replenish-empty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (Array.isArray(data?.configs)) {
        setConfigs(data.configs);
        localStorage.setItem('tg_shop_configs', JSON.stringify(data.configs));
      }
      if (Array.isArray(data?.services)) {
        const mappedProducts = data.services.map(mapBackendServiceToProduct);
        setProducts(mappedProducts);
        localStorage.setItem('tg_shop_products', JSON.stringify(mappedProducts));
      }
      if (Number(data?.fulfilledCount || 0) > 0) {
        try {
          const ordRes = await fetch('/api/orders');
          const ordJson = await ordRes.json();
          if (Array.isArray(ordJson)) {
            const byId = new Map<string, any>(ordJson.map((bo: any) => [bo.id, bo]));
            setOrders((prev) =>
              prev.map((o) => {
                const bo = byId.get(o.id);
                if (!bo) return o;
                return {
                  ...o,
                  waitingForInventory: Boolean(bo.waitingForInventory),
                  deliveredConfig: bo.deliveredConfig ?? o.deliveredConfig,
                  deliveredAt: bo.deliveredAt ?? o.deliveredAt,
                  status: bo.status === 'approved' || bo.paymentStatus === 'paid' ? 'PAID_COMPLETED' : o.status
                };
              })
            );
          }
        } catch {}
      }
      return {
        success: Boolean(data?.success ?? res.ok),
        addedCount: Number(data?.addedCount || 0),
        fulfilledCount: Number(data?.fulfilledCount || 0),
        replenishedPools: Array.isArray(data?.replenishedPools) ? data.replenishedPools : []
      };
    } catch {
      return {
        success: false,
        addedCount: 0,
        fulfilledCount: 0,
        replenishedPools: []
      };
    }
  };

  const updateChannelSettings = async (payload: {
    isForcedChannelJoinEnabled?: boolean;
    forcedChannelUsername?: string;
    forcedChannelId?: string;
    forcedChannelInviteLink?: string;
    forcedChannelTitle?: string;
    forcedChannelMessage?: string;
    supportUsername?: string;
    brandName?: string;
    adminName?: string;
  }) => {
    lastConfigMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/bot/channel-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, adminName: payload.adminName || 'مدیر سیستم' })
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        if (data.settings) {
          setSettings((prev) => {
            const synced = {
              ...prev,
              ...data.settings,
              isPhoneVerificationRequired: false,
              botToken: data.settings.botToken || prev.botToken
            };
            localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
            return synced;
          });
        }
        if (Array.isArray(data.botSwitches)) {
          const unique = deduplicateSwitches(data.botSwitches);
          setBotSwitches(unique);
          localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
        }
        return {
          success: true,
          settings: data.settings,
          channelSwitch: data.channelSwitch,
          channelJoinUrl: data.channelJoinUrl
        };
      }
      return { success: false, error: data?.error || 'خطا در ذخیره تنظیمات کانال' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const testChannelConnection = async (payload?: {
    forcedChannelUsername?: string;
    forcedChannelId?: string;
    forcedChannelInviteLink?: string;
  }) => {
    try {
      const res = await fetch('/api/bot/channel-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {})
      });
      const data = await res.json();
      if (data?.chatTitle || data?.chatUsername || data?.chatId || data?.inviteLink) {
        setSettings((prev) => {
          const synced = {
            ...prev,
            forcedChannelTitle: prev.forcedChannelTitle || data.chatTitle || prev.forcedChannelTitle,
            forcedChannelUsername: prev.forcedChannelUsername || data.chatUsername || prev.forcedChannelUsername,
            forcedChannelId: prev.forcedChannelId || data.chatId || prev.forcedChannelId,
            forcedChannelInviteLink: prev.forcedChannelInviteLink || data.inviteLink || prev.forcedChannelInviteLink,
            forcedChannelLastError: data.ok ? '' : (data.error || prev.forcedChannelLastError)
          };
          localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
          return synced;
        });
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const updateFreeTestOpenVpnConfig = async (payload: {
    trafficTotalMB?: number;
    trafficGB?: number;
    isUnlimited?: boolean;
    durationDays?: number;
    durationHours?: number;
    adminName?: string;
  }) => {
    lastConfigMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/services/free-test-openvpn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, adminName: payload.adminName || 'مدیر سیستم' })
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        setSettings((prev) => {
          const synced = { ...prev, ...(data.settings || {}), freeTestOpenVpnConfig: data.config };
          localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
          return synced;
        });
        return { success: true, config: data.config };
      }
      return { success: false, error: data?.error || 'خطا در ذخیره تنظیمات تست رایگان OpenVPN' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const getOpenVpnSubscriptions = async () => {
    try {
      const res = await fetch('/api/subscriptions/openvpn');
      const data = await res.json();
      if (res.ok && data?.success && Array.isArray(data.subscriptions)) {
        return data.subscriptions;
      }
    } catch {}
    return [];
  };

  const updateFreeTestControls = async (payload: {
    toggles?: Partial<Record<FreeTestServiceKey, boolean>>;
    orderedKeys?: FreeTestServiceKey[];
    adminName?: string;
  }) => {
    lastConfigMutationAtRef.current = Date.now();
    const prevFreeTest = settings.freeTestServices;
    const defaultKeys: FreeTestServiceKey[] = ['wg', 'dns', 'ovpn'];
    const baseItems = defaultKeys.map((key, idx) => {
      const found = prevFreeTest?.items?.find((i) => i.key === key);
      return {
        key,
        enabled: found ? Boolean(found.enabled) : true,
        order: found && Number(found.order) > 0 ? Number(found.order) : idx + 1
      };
    });
    if (payload.toggles) {
      for (const [k, v] of Object.entries(payload.toggles)) {
        const target = baseItems.find((i) => i.key === k);
        if (target && typeof v === 'boolean') target.enabled = v;
      }
    }
    if (payload.orderedKeys && payload.orderedKeys.length > 0) {
      payload.orderedKeys.forEach((k, idx) => {
        const target = baseItems.find((i) => i.key === k);
        if (target) target.order = idx + 1;
      });
    }
    baseItems.sort((a, b) => a.order - b.order);
    const optimisticFreeTest = {
      items: baseItems.map((item, idx) => ({ ...item, order: idx + 1 }))
    };
    setSettings((prev) => {
      const next = { ...prev, freeTestServices: optimisticFreeTest };
      localStorage.setItem('tg_shop_settings', JSON.stringify(next));
      return next;
    });

    try {
      const res = await fetch('/api/services/free-test-controls', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, adminName: payload.adminName || 'مدیر سیستم' })
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        setSettings((prev) => {
          const synced = {
            ...prev,
            ...(data.settings || {}),
            freeTestServices: data.freeTestServices
          };
          localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
          return synced;
        });
        return { success: true, freeTestServices: data.freeTestServices };
      }
      setSettings((prev) => ({ ...prev, freeTestServices: prevFreeTest }));
      return { success: false, error: data?.error || 'خطا در ذخیره تنظیمات سرویس‌های تست رایگان' };
    } catch (err: any) {
      setSettings((prev) => ({ ...prev, freeTestServices: prevFreeTest }));
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const addProduct = (prodData: Omit<Product, 'id' | 'createdAt' | 'availableConfigsCount'>) => {
    lastConfigMutationAtRef.current = Date.now();
    const prevProductsSnapshot = products;
    const tempId = `prod-${Date.now()}`;
    const newProd: Product = {
      ...prodData,
      id: tempId,
      availableConfigsCount: 0,
      createdAt: new Date().toISOString()
    };
    setProducts((prev) => [newProd, ...prev]);

    const stateVal = prodData.status === 'LOCKED' ? 'disabled' : prodData.status === 'UPDATING' ? 'updating' : 'active';
    fetch('/api/services', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: prodData.name,
        title: prodData.name,
        type: prodData.type || prodData.category,
        description: prodData.description,
        priceToman: prodData.priceToman,
        durationDays: prodData.durationDays,
        trafficGB: prodData.trafficGb,
        state: stateVal,
        disabledMessage: prodData.status === 'LOCKED' ? prodData.statusMessage : undefined,
        updatingMessage: prodData.status === 'UPDATING' ? prodData.statusMessage : undefined,
        plans: prodData.plans
      })
    })
      .then(async (res) => {
        const data = await res.json().catch(() => null);
        lastConfigMutationAtRef.current = Date.now();
        if (res.ok && data?.success && data?.service) {
          const persisted = mapBackendServiceToProduct(data.service);
          setProducts((prev) => {
            const next = prev.map((p) => (p.id === tempId ? persisted : p));
            localStorage.setItem('tg_shop_products', JSON.stringify(next));
            return next;
          });
        } else {
          setProducts(prevProductsSnapshot);
        }
      })
      .catch(() => {
        setProducts(prevProductsSnapshot);
      });
  };

  const updateProduct = (id: string, updates: Partial<Product> & { buttonText?: string }) => {
    lastConfigMutationAtRef.current = Date.now();
    const prevProductsSnapshot = products;
    const prevSwitchesSnapshot = botSwitches;
    const { buttonText, ...productUpdates } = updates;
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...productUpdates } : p))
    );
    if (buttonText !== undefined || productUpdates.name !== undefined) {
      setBotSwitches((prev) =>
        prev.map((sw) => {
          if (sw.targetServiceId !== id || (sw.parentId && sw.parentId !== 'btn_root_buy' && sw.parentId !== 'btn_sw_wg_group')) {
            return sw;
          }
          const cleanName = productUpdates.name !== undefined ? String(productUpdates.name).trim() : sw.name;
          const cleanBtn = buttonText !== undefined ? String(buttonText).trim() : '';
          return {
            ...sw,
            ...(cleanName ? { name: cleanName } : {}),
            ...(cleanBtn ? { buttonText: cleanBtn } : {})
          };
        })
      );
    }
    const stockPayload: any = {};
    if (productUpdates.name !== undefined) {
      stockPayload.name = productUpdates.name;
      stockPayload.title = productUpdates.name;
    }
    if (buttonText !== undefined) stockPayload.buttonText = buttonText;
    if (productUpdates.type !== undefined) stockPayload.type = productUpdates.type;
    if (productUpdates.description !== undefined) stockPayload.description = productUpdates.description;
    if (productUpdates.priceToman !== undefined) stockPayload.priceToman = productUpdates.priceToman;
    if (productUpdates.durationDays !== undefined) stockPayload.durationDays = productUpdates.durationDays;
    if (productUpdates.trafficGb !== undefined) stockPayload.trafficGB = productUpdates.trafficGb;
    if (productUpdates.availableConfigsCount !== undefined) stockPayload.totalStock = productUpdates.availableConfigsCount;
    if (productUpdates.plans !== undefined) stockPayload.plans = productUpdates.plans;

    if (Object.keys(stockPayload).length > 0) {
      fetch(`/api/services/${id}/stock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(stockPayload)
      })
        .then(async (res) => {
          const data = await res.json().catch(() => null);
          lastConfigMutationAtRef.current = Date.now();
          if (res.ok && data?.service) {
            setProducts((prev) => {
              const next = prev.map((p) => (p.id === id ? mapBackendServiceToProduct(data.service) : p));
              localStorage.setItem('tg_shop_products', JSON.stringify(next));
              return next;
            });
            if (Array.isArray(data?.botSwitches)) {
              const unique = deduplicateSwitches(data.botSwitches);
              setBotSwitches(unique);
              localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
            }
          } else if (!res.ok) {
            setProducts(prevProductsSnapshot);
            setBotSwitches(prevSwitchesSnapshot);
          }
        })
        .catch(() => {
          setProducts(prevProductsSnapshot);
          setBotSwitches(prevSwitchesSnapshot);
        });
    }

    if (updates.status !== undefined) {
      const stateVal = updates.status === 'LOCKED' ? 'disabled' : updates.status === 'UPDATING' ? 'updating' : 'active';
      fetch(`/api/services/${id}/switch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ state: stateVal, disabledMessage: updates.statusMessage })
      })
        .then((res) => res.json())
        .then((data) => {
          lastConfigMutationAtRef.current = Date.now();
          if (Array.isArray(data?.botSwitches)) {
            const unique = deduplicateSwitches(data.botSwitches);
            setBotSwitches(unique);
            localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
          }
        })
        .catch(() => {});
      if (ONE_TO_ONE_PAID_SERVICE_IDS.includes(id)) {
        setBotSwitches((prev) =>
          prev.map((sw) =>
            sw.targetServiceId === id && (sw.parentId === 'btn_root_buy' || sw.parentId === 'btn_sw_wg_group')
              ? { ...sw, isActive: stateVal !== 'disabled' }
              : sw
          )
        );
      }
      if (id === 'srv_free_test') {
        setBotSwitches((prev) =>
          prev.map((sw) =>
            sw.id === 'btn_root_free_test' || sw.targetServiceId === 'srv_free_test'
              ? { ...sw, isActive: stateVal !== 'disabled' }
              : sw
          )
        );
      }
    }
  };

  const deleteProduct = (id: string) => {
    if (id === 'srv_free_test') {
      return;
    }
    lastConfigMutationAtRef.current = Date.now();
    const prevProducts = products;
    setProducts((prev) => prev.filter((p) => p.id !== id));
    fetch(`/api/services/${encodeURIComponent(id)}`, {
      method: 'DELETE'
    })
      .then((res) => {
        lastConfigMutationAtRef.current = Date.now();
        if (!res.ok) {
          setProducts(prevProducts);
          return;
        }
        setProducts((prev) => {
          const next = prev.filter((p) => p.id !== id);
          localStorage.setItem('tg_shop_products', JSON.stringify(next));
          return next;
        });
      })
      .catch(() => {
        lastConfigMutationAtRef.current = Date.now();
        setProducts(prevProducts);
      });
  };

  const setProductStatus = async (id: string, status: ServiceStatus, message?: string): Promise<boolean> => {
    lastConfigMutationAtRef.current = Date.now();
    const prevProducts = products;
    const prevBotSwitches = botSwitches;
    const prevPremiumEnabled = settings.isPremiumPromoEnabled;

    setProducts((prev) =>
      prev.map((p) =>
        p.id === id
          ? {
              ...p,
              status,
              statusMessage: message !== undefined ? message : p.statusMessage
            }
          : p
      )
    );
    const stateVal = status === 'LOCKED' ? 'disabled' : status === 'UPDATING' ? 'updating' : 'active';
    if (ONE_TO_ONE_PAID_SERVICE_IDS.includes(id)) {
      setBotSwitches((prev) =>
        prev.map((sw) =>
          sw.targetServiceId === id && (sw.parentId === 'btn_root_buy' || sw.parentId === 'btn_sw_wg_group')
            ? { ...sw, isActive: stateVal !== 'disabled' }
            : sw
        )
      );
    }
    if (id === 'srv_premium') {
      setSettings((prev) => ({ ...prev, isPremiumPromoEnabled: stateVal !== 'disabled' }));
    }
    if (id === 'srv_free_test') {
      setBotSwitches((prev) =>
        prev.map((sw) =>
          sw.id === 'btn_root_free_test' || sw.targetServiceId === 'srv_free_test'
            ? { ...sw, isActive: stateVal !== 'disabled', isPublished: true, isDraft: false }
            : sw
        )
      );
    }

    const payload: any = { state: stateVal };
    if (message !== undefined) {
      if (stateVal === 'disabled') payload.disabledMessage = message;
      else if (stateVal === 'updating') payload.updatingMessage = message;
    }
    try {
      const res = await fetch(`/api/services/${id}/switch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        setProducts(prevProducts);
        setBotSwitches(prevBotSwitches);
        setSettings((prev) => ({ ...prev, isPremiumPromoEnabled: prevPremiumEnabled }));
        return false;
      }
      if (data?.service) {
        setProducts((prev) =>
          prev.map((p) => (p.id === id ? mapBackendServiceToProduct(data.service) : p))
        );
      }
      if (Array.isArray(data?.botSwitches)) {
        const unique = deduplicateSwitches(data.botSwitches);
        setBotSwitches(unique);
        localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
      }
      if (data?.settings && typeof data.settings === 'object') {
        setSettings((prev) => ({ ...prev, ...data.settings, botToken: data.settings.botToken || prev.botToken }));
      }
      return true;
    } catch {
      setProducts(prevProducts);
      setBotSwitches(prevBotSwitches);
      setSettings((prev) => ({ ...prev, isPremiumPromoEnabled: prevPremiumEnabled }));
      return false;
    }
  };

  const addConfigsBulk = (
    productId: string,
    configsText: string,
    serverId?: string,
    planId?: string,
    options?: {
      isPremium?: boolean;
      isFreeTest?: boolean;
      testType?: 'wg' | 'dns' | 'ovpn' | 'both';
      configsList?: string[];
      zipPackages?: ZipConfigPackage[];
      openVpnSubEntries?: OpenVpnSubEntry[];
    }
  ) => {
    const blocks = parseRawConfigBlocks(configsText, options?.configsList);
    const validZips = (options?.zipPackages || []).filter((z) => z && z.base64Data);
    const validSubEntries = (options?.openVpnSubEntries || [])
      .map((e) => ({
        subscriptionUrl: validateHttpSubUrl(e.subscriptionUrl) || '',
        subscriptionPassword: String(e.subscriptionPassword || '').trim()
      }))
      .filter((e) => Boolean(e.subscriptionUrl));

    if (blocks.length === 0 && validZips.length === 0 && validSubEntries.length === 0) return 0;

    const isPremiumPool = Boolean(options?.isPremium) || productId === 'srv_premium';
    const isFreePool = !isPremiumPool && (Boolean(options?.isFreeTest) || productId === 'srv_free_test');
    const targetId = isPremiumPool ? 'srv_premium' : isFreePool ? 'srv_free_test' : productId;
    const isWgPoolTarget =
      isPremiumPool ||
      targetId === 'srv_wireguard' ||
      targetId === 'srv_wireguard_volume' ||
      targetId === 'srv_wg_dns' ||
      targetId === 'srv_amneziawg' ||
      (isFreePool && options?.testType === 'wg');
    if (isWgPoolTarget && validZips.length === 0 && blocks.length > 0) {
      return 0;
    }
    const isStdVol = planId === 'wgv_standard' || String(planId || '').toLowerCase().startsWith('wgv_std');
    const isOvpnFreeTest = isFreePool && options?.testType === 'ovpn';
    const resolvedPlanId = isFreePool
      ? (isOvpnFreeTest ? 'free_test_ovpn' : 'free_test_3d')
      : isPremiumPool
        ? (planId === 'prem_standard' || planId === 'wg_unlimited_standard' ? 'prem_standard' : 'prem_dedicated')
        : targetId === 'srv_wireguard'
          ? (planId === 'wg_unlimited_standard' ? 'wg_unlimited_standard' : 'wg_unlimited')
          : targetId === 'srv_wireguard_volume'
            ? (isStdVol ? 'wgv_standard' : 'wgv_dedicated')
            : (planId && planId !== 'all' ? planId : undefined);

    const nowIso = new Date().toISOString();
    const newZipConfigs: ConfigItem[] = validZips.map((z, idx) => ({
      id: `cfg-zip-${Date.now()}-${idx}`,
      productId: targetId,
      serviceId: targetId,
      serverId,
      planId: resolvedPlanId,
      configData: `[ZIP_PACKAGE] ${z.fileName}`,
      isUsed: false,
      isActive: true,
      isFreeTest: isFreePool,
      isPremium: isPremiumPool,
      testType: isFreePool ? (options?.testType === 'ovpn' ? 'ovpn' : options?.testType === 'dns' ? 'dns' : 'wg') : undefined,
      serviceType: isOvpnFreeTest || targetId === 'srv_openvpn' ? 'OpenVPN' : targetId === 'srv_amneziawg' ? 'AmneziaWG' : targetId === 'srv_wg_dns' ? 'WireGuard_DNS' : 'WireGuard',
      isZipPackage: true,
      zipFilename: z.fileName,
      zipBase64: z.base64Data,
      zipSizeBytes: z.sizeBytes,
      createdAt: nowIso
    }));

    const newSubConfigs: ConfigItem[] = validSubEntries.map((s, idx) => ({
      id: `cfg-ovpn-sub-${Date.now()}-${idx}`,
      productId: targetId,
      serviceId: targetId,
      serverId,
      planId: resolvedPlanId,
      configData: formatOpenVpnSubBlock(s.subscriptionUrl, s.subscriptionPassword),
      subscriptionUrl: s.subscriptionUrl,
      ...(s.subscriptionPassword ? { subscriptionPassword: s.subscriptionPassword } : {}),
      isUsed: false,
      isActive: true,
      isFreeTest: isFreePool,
      isPremium: isPremiumPool,
      testType: isFreePool ? 'ovpn' : undefined,
      serviceType: 'OpenVPN',
      createdAt: nowIso
    }));

    const newConfigs: ConfigItem[] = blocks.map((block, idx) => {
      const extractedSub = extractOpenVpnSubAndPassword(block);
      const formattedBlock = extractedSub.subscriptionUrl
        ? formatOpenVpnSubBlock(extractedSub.subscriptionUrl, extractedSub.subscriptionPassword)
        : block;
      const isWgBlock = /^\s*\[Interface\]/mi.test(formattedBlock);
      const isDnsBlock = /IPv4\s+Primary\s*:/i.test(formattedBlock);
      const isOvpnBlock = Boolean(extractedSub.subscriptionUrl) || /\bclient\b/i.test(formattedBlock) && /\bremote\b/i.test(formattedBlock);
      const freeTestType = isFreePool
        ? (isOvpnBlock || options?.testType === 'ovpn'
          ? 'ovpn'
          : isWgBlock
            ? 'wg'
            : isDnsBlock
              ? 'dns'
              : options?.testType === 'dns'
                ? 'dns'
                : 'wg')
        : undefined;
      return {
        id: `cfg-${Date.now()}-${idx}`,
        productId: targetId,
        serviceId: targetId,
        serverId,
        planId: resolvedPlanId,
        configData: formattedBlock,
        ...(extractedSub.subscriptionUrl ? { subscriptionUrl: extractedSub.subscriptionUrl } : {}),
        ...(extractedSub.subscriptionPassword ? { subscriptionPassword: extractedSub.subscriptionPassword } : {}),
        isUsed: false,
        isActive: true,
        isFreeTest: isFreePool,
        isPremium: isPremiumPool,
        testType: freeTestType,
        serviceType: extractedSub.subscriptionUrl || freeTestType === 'ovpn' || targetId === 'srv_openvpn'
          ? 'OpenVPN'
          : isPremiumPool || targetId === 'srv_wireguard' || targetId === 'srv_wireguard_volume' || targetId === 'srv_amneziawg' || isWgBlock
          ? (targetId === 'srv_amneziawg' ? 'AmneziaWG' : targetId === 'srv_wg_dns' ? 'WireGuard_DNS' : 'WireGuard')
          : isFreePool
            ? (freeTestType === 'wg' ? 'WireGuard' : 'StandaloneDNS')
            : undefined,
        createdAt: nowIso
      };
    });

    const combinedNewConfigs = [...newSubConfigs, ...newZipConfigs, ...newConfigs];
    setConfigs((prev) => [...combinedNewConfigs, ...prev]);

    // Also sync to server API and refresh full list
    fetch('/api/configs/bulk', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        serviceId: targetId,
        serverId,
        planId: resolvedPlanId,
        rawData: configsText,
        configsList: blocks,
        zipPackages: validZips,
        openVpnSubEntries: validSubEntries,
        isPremium: isPremiumPool,
        isFreeTest: isFreePool,
        testType: options?.testType,
        adminName: 'پنل مدیریت'
      })
    })
      .then(() => fetch('/api/configs'))
      .then((r) => r.json())
      .then((cfgs) => {
        if (Array.isArray(cfgs)) setConfigs(cfgs);
      })
      .then(() => refreshServices())
      .catch(() => {});

    // Update product available count for paid/premium pools
    if (!isFreePool) {
      setProducts((prev) =>
        prev.map((p) =>
          p.id === targetId
            ? { ...p, availableConfigsCount: p.availableConfigsCount + combinedNewConfigs.length }
            : p
        )
      );
    }

    return combinedNewConfigs.length;
  };

  const inspectZipPackage = async (
    zipPackages: Array<{ fileName: string; base64Data: string; sizeBytes?: number }>
  ) => {
    try {
      const res = await fetch('/api/configs/inspect-zip', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zipPackages })
      });
      const data = await res.json();
      return {
        success: Boolean(data?.success),
        results: Array.isArray(data?.results) ? data.results : undefined,
        error: data?.error
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'خطا در بررسی فایل ZIP'
      };
    }
  };

  const extractZipConfig = async (configId: string) => {
    try {
      const res = await fetch(`/api/configs/${encodeURIComponent(configId)}/extract-zip`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'خطا در استخراج فایل ZIP'
        };
      }
      const cfgsRes = await fetch('/api/configs');
      if (cfgsRes.ok) {
        const cfgs = await cfgsRes.json();
        if (Array.isArray(cfgs)) setConfigs(cfgs);
      }
      await refreshServices();
      return {
        success: true,
        extractedCount: Number(data?.extractedCount || 0),
        skippedDuplicatesCount: Number(data?.skippedDuplicatesCount || 0)
      };
    } catch (err: any) {
      return {
        success: false,
        error: err?.message || 'خطا در برقراری ارتباط با سرور'
      };
    }
  };

  const generateBulkConfigsAndCharge = async (params: {
    targetCategory?: 'subscription' | 'free_test' | 'premium';
    targetServiceId?: string;
    planId?: string;
    isFreeTest?: boolean;
    isPremium?: boolean;
    testType?: 'wg' | 'dns' | 'both';
    mode: 'WIREGUARD_ONLY' | 'DNS_ONLY' | 'DUAL_SERVICE';
    serverId: string;
    quantity: number;
    distribution?: 'per_server' | 'total_distributed';
    showIranIps?: boolean;
    showForeignIpDns?: boolean;
    useExactIp?: boolean;
    operator?: string;
    mtu?: number | 'random';
    customName?: string;
    namingStyle?: 'underscore' | 'joined';
    useCustomDns?: boolean;
    customDns?: string;
    configsPerZip?: 5 | 6;
    adminName?: string;
    autoChargeInventory?: boolean;
  }) => {
    try {
      const resp = await fetch('/api/generator/bulk-generate-and-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const data = await resp.json();
      if (data.success) {
        if (params.useCustomDns !== undefined) {
          setSettings(prev => ({
            ...prev,
            useCustomWireguardDns: Boolean(params.useCustomDns),
            ...(data.customDnsApplied ? { customWireguardDns: data.customDnsApplied } : {})
          }));
        }
        // Refresh configs from server
        try {
          const cfgsResp = await fetch('/api/configs');
          const cfgsData = await cfgsResp.json();
          if (Array.isArray(cfgsData)) {
            setConfigs(cfgsData);
          }
        } catch {}

        const isIsolatedPool = Boolean(params.isPremium || params.targetCategory === 'premium' || params.isFreeTest || params.targetCategory === 'free_test');
        if (!isIsolatedPool && params.autoChargeInventory !== false) {
          const wgTargetSrv = params.targetServiceId && params.targetServiceId !== 'srv_dns' ? params.targetServiceId : 'srv_wireguard';
          setProducts((prev) =>
            prev.map((p) => {
              if (p.id === wgTargetSrv && data.wireguardCount) {
                return { ...p, availableConfigsCount: p.availableConfigsCount + data.wireguardCount };
              }
              if (p.id === 'srv_dns' && data.dnsCount) {
                return { ...p, availableConfigsCount: p.availableConfigsCount + data.dnsCount };
              }
              return p;
            })
          );
        }
      }
      return data;
    } catch (err: any) {
      return {
        success: false,
        totalGenerated: 0,
        wireguardCount: 0,
        dnsCount: 0,
        chargedToInventory: 0,
        serversCount: 0,
        items: [],
        error: err.message || 'خطا در برقراری ارتباط با سرور'
      };
    }
  };

  const toggleConfig = (id: string) => {
    setConfigs((prev) =>
      prev.map((c) => (c.id === id ? { ...c, isActive: !c.isActive } : c))
    );
    fetch(`/api/configs/${id}/toggle`, { method: 'POST' }).catch(() => {});
  };

  const deleteConfig = (id: string) => {
    setConfigs((prev) => prev.filter((c) => c.id !== id));
    fetch(`/api/configs/${id}`, { method: 'DELETE' }).catch(() => {});
  };

  // Server management
  const addServer = async (serverData: any) => {
    try {
      const res = await fetch('/api/servers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(serverData)
      });
      const data = await res.json();
      if (data.server) {
        setServers((prev) => [...prev, data.server]);
      }
    } catch {
      const localSrv: ServerItem = {
        id: 'srv_loc_' + Date.now().toString(36),
        code: serverData.code || serverData.name.toLowerCase().replace(/\s+/g, '_'),
        name: serverData.name,
        flag: serverData.flag || '🌐',
        ipRange: serverData.ipRange,
        portWireguard: serverData.portWireguard || 51820,
        portOpenvpn: serverData.portOpenvpn || 1194,
        mtuList: serverData.mtuList || [1280, 1380, 1420],
        supportedProtocols: serverData.supportedProtocols || ['WireGuard', 'AmneziaWG', 'OpenVPN', 'StandaloneDNS'],
        isActive: true
      };
      setServers((prev) => [...prev, localSrv]);
    }
  };

  const updateServer = async (id: string, updates: any) => {
    setServers((prev) => prev.map((s) => (s.id === id ? { ...s, ...updates } : s)));
    try {
      await fetch(`/api/servers/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
    } catch {}
  };

  const toggleServer = async (id: string) => {
    setServers((prev) => prev.map((s) => (s.id === id ? { ...s, isActive: !s.isActive } : s)));
    try {
      await fetch(`/api/servers/${id}/toggle`, { method: 'POST' });
    } catch {}
  };

  const deleteServer = async (id: string) => {
    setServers((prev) => prev.filter((s) => s.id !== id));
    try {
      await fetch(`/api/servers/${id}`, { method: 'DELETE' });
    } catch {}
  };

  // Bot lifecycle management
  const testBotToken = async (token: string) => {
    try {
      const res = await fetch('/api/bot/test-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      return await res.json();
    } catch (err: any) {
      return { ok: false, error: err.message };
    }
  };

  const saveBotToken = async (token: string) => {
    try {
      const res = await fetch('/api/bot/save-token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      });
      const data = await res.json();
      if (data.ok) {
        setSettings((prev) => ({
          ...prev,
          botToken: token,
          botUsername: data.bot?.username ? `@${data.bot.username}` : prev.botUsername,
          isBotTokenValid: true,
          botTokenLastChecked: new Date().toISOString()
        }));
        setBotStatus((prev) => ({
          ...prev,
          status: 'ACTIVE',
          botId: data.bot?.id ? String(data.bot.id) : prev.botId,
          botName: data.bot?.first_name || prev.botName,
          username: data.bot?.username ? `@${data.bot.username}` : prev.username,
          isPollingActive: true
        }));
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err.message };
    }
  };

  const startBot = async () => {
    try {
      const res = await fetch('/api/bot/start', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      setBotStatus((prev) => ({ ...prev, status: 'ACTIVE', isPollingActive: true }));
      return data;
    } catch (err: any) {
      return { error: err.message };
    }
  };

  const stopBot = async () => {
    try {
      const res = await fetch('/api/bot/stop', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      setBotStatus((prev) => ({ ...prev, status: 'STOPPED', isPollingActive: false }));
      return data;
    } catch (err: any) {
      return { error: err.message };
    }
  };

  const restartBot = async () => {
    try {
      const res = await fetch('/api/bot/restart', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      setBotStatus((prev) => ({ ...prev, status: 'ACTIVE', isPollingActive: true }));
      return data;
    } catch (err: any) {
      return { error: err.message };
    }
  };

  const refreshBotStatus = async () => {
    try {
      const res = await fetch('/api/bot/status');
      const data = await res.json();
      if (data && data.status) {
        setBotStatus({
          status: data.status.status || (data.isPollingActive ? 'ACTIVE' : 'STOPPED'),
          botId: data.status.botInfo?.id ? String(data.status.botInfo.id) : undefined,
          botName: data.status.botInfo?.first_name,
          username: data.status.botInfo?.username ? `@${data.status.botInfo.username}` : undefined,
          lastChecked: data.status.lastChecked || new Date().toISOString(),
          isPollingActive: data.isPollingActive,
          lastError: data.status.lastError,
          botMode: data.botMode || data.status.botMode || 'polling',
          webhookUrl: data.webhookInfo?.url || data.status.webhookUrl || '',
          webhookBaseUrl: data.webhookBaseUrl || '',
          suggestedPublicUrl: data.suggestedPublicUrl || '',
          pendingUpdateCount: Number(data.webhookInfo?.pending_update_count || data.status.pendingUpdateCount || 0),
          lastWebhookError: data.webhookInfo?.last_error_message || data.status.lastWebhookError
        });
      }
    } catch {}
  };

  const switchBotMode = async (mode: 'polling' | 'webhook', publicUrl?: string) => {
    try {
      const res = await fetch('/api/bot/mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, publicUrl })
      });
      const data = await res.json();
      if (data.ok) {
        await refreshBotStatus();
      }
      return data;
    } catch (err: any) {
      return { ok: false, error: err.message };
    }
  };

  const adjustUserWallet = async (params: {
    userId: number;
    action: 'credit' | 'debit';
    amountToman: number;
    description: string;
    referenceKey?: string;
    adminName?: string;
    notifyUser?: boolean;
  }) => {
    try {
      const res = await fetch(`/api/users/${encodeURIComponent(String(params.userId))}/wallet`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: params.action,
          amountToman: Math.round(Number(params.amountToman || 0)),
          description: params.description,
          referenceKey: params.referenceKey,
          adminName: params.adminName || 'مدیریت سیستم',
          notifyUser: params.notifyUser !== false
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'خطا در تغییر موجودی کیف پول',
          duplicate: Boolean(data?.duplicate)
        };
      }
      if (typeof data.walletBalance === 'number') {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === params.userId ? { ...u, walletBalanceToman: data.walletBalance } : u
          )
        );
      }
      if (data.transaction) {
        setWalletTransactions((prev) => {
          const exists = prev.some((t) => t.id === data.transaction.id);
          return exists ? prev : [data.transaction, ...prev];
        });
      }
      await refreshWalletData();
      return {
        success: true,
        walletBalance: data.walletBalance,
        transaction: data.transaction
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const reviewWalletTopup = async (params: {
    requestId: string;
    action: 'approve' | 'reject';
    approvedAmountToman?: number;
    rejectionReason?: string;
    adminName?: string;
  }) => {
    try {
      const res = await fetch(`/api/wallet/topups/${encodeURIComponent(params.requestId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: params.action,
          approvedAmountToman: params.approvedAmountToman,
          rejectionReason: params.rejectionReason,
          adminName: params.adminName || 'مدیریت سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return {
          success: false,
          error: data?.error || 'خطا در بررسی درخواست شارژ کیف پول',
          duplicate: Boolean(data?.duplicate)
        };
      }
      if (data.topupRequest) {
        setWalletTopupRequests((prev) =>
          prev.map((r) => (r.id === data.topupRequest.id ? data.topupRequest : r))
        );
      }
      if (typeof data.walletBalance === 'number' && data.topupRequest?.telegramId) {
        const targetTid = Number(data.topupRequest.telegramId);
        setUsers((prev) =>
          prev.map((u) => (u.id === targetTid ? { ...u, walletBalanceToman: data.walletBalance } : u))
        );
      }
      if (data.transaction) {
        setWalletTransactions((prev) => {
          const exists = prev.some((t) => t.id === data.transaction.id);
          return exists ? prev : [data.transaction, ...prev];
        });
      }
      await refreshWalletData();
      return {
        success: true,
        topupRequest: data.topupRequest,
        walletBalance: data.walletBalance
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const updateUserWallet = (userId: number, deltaToman: number, description?: string) => {
    const absAmount = Math.abs(Math.round(deltaToman));
    if (absAmount <= 0) return;
    const action = deltaToman >= 0 ? 'credit' : 'debit';
    adjustUserWallet({
      userId,
      action,
      amountToman: absAmount,
      description:
        description?.trim() ||
        (action === 'credit' ? 'افزایش دستی موجودی کیف پول توسط مدیر' : 'کاهش دستی موجودی کیف پول توسط مدیر')
    }).catch(() => {});
  };

  const toggleUserBlock = (userId: number) => {
    const target = users.find((u) => u.id === userId);
    if (!target) return;
    const nextStatus: 'active' | 'banned' = target.isBlocked ? 'active' : 'banned';
    updateUserStatus(
      userId,
      nextStatus,
      nextStatus === 'banned' ? 'مسدودسازی از پنل مدیریت' : 'رفع مسدودیت از پنل مدیریت'
    ).catch(() => {});
  };

  const registerUser = (userData: Partial<User>) => {
    const userId = userData.id || Date.now();
    setUsers((prev) => {
      const existing = prev.find((u) => u.id === userId);
      if (existing) {
        return prev.map((u) =>
          u.id === userId
            ? { ...u, ...userData, lastActiveAt: new Date().toISOString() }
            : u
        );
      }
      const newUser: User = {
        id: userId,
        firstName: userData.firstName || 'کاربر جدید',
        lastName: userData.lastName || '',
        username: userData.username || '',
        isRegistered: true,
        hasStartedBot: userData.hasStartedBot,
        firstStartedAt: userData.firstStartedAt,
        referredBy: userData.referredBy,
        walletBalanceToman: userData.walletBalanceToman || 0,
        isBlocked: false,
        totalOrdersCount: 0,
        successfulOrdersCount: 0,
        totalSpentToman: 0,
        registeredAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString()
      };
      return [newUser, ...prev];
    });
  };

  const createOrderFromUser = (orderData: Partial<Order>): string => {
    const newId = `ord-${Date.now()}`;
    const nextOrderNum = (typeof orders[0]?.orderNumber === 'number' ? orders[0].orderNumber : 1000) + 1;
    const finalPrice = (orderData.originalPriceToman || 0) - (orderData.discountToman || 0);

    const newOrder: Order = {
      id: newId,
      orderNumber: nextOrderNum,
      userId: orderData.userId || 102938471,
      userFullName: orderData.userFullName || 'کاربر مهمان',
      productId: orderData.productId || 'prod-1',
      productName: orderData.productName || 'سرویس ۱ ماهه',
      originalPriceToman: orderData.originalPriceToman || 85000,
      discountToman: orderData.discountToman || 0,
      finalPriceToman: Math.max(0, finalPrice),
      status: 'PENDING_APPROVAL',
      paymentMethod: orderData.paymentMethod || 'CARD_TO_CARD',
      receiptImage: orderData.receiptImage,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setOrders((prev) => [newOrder, ...prev]);
    return newId;
  };

  const approveOrder = async (
    orderId: string,
    options?: { depositedAmountToman?: number }
  ): Promise<{
    success: boolean;
    waitingForInventory?: boolean;
    surplusCreditedToman?: number;
    userWalletBalance?: number;
    message?: string;
    error?: string;
  } | void> => {
    const order = orders.find((o) => o.id === orderId);
    if (!order || order.status === 'PAID_COMPLETED') {
      return { success: false, error: 'سفارش قبلاً تأیید شده یا یافت نشد.' };
    }

    const isPremiumOrd = Boolean(order.isPremiumOrder);

    lastOrdersMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'approve',
          depositedAmountToman: options?.depositedAmountToman
        })
      });
      const resData = await res.json();
      lastOrdersMutationAtRef.current = Date.now();
      if (!res.ok || !resData?.success) {
        return { success: false, error: resData?.error || 'خطا در تأیید سفارش' };
      }

      if (resData?.order) {
        setOrders((prev) =>
          prev.map((o) =>
            o.id === orderId
              ? {
                  ...o,
                  status: 'PAID_COMPLETED',
                  deliveredConfig: resData.order.deliveredConfig || o.deliveredConfig,
                  deliveredConfigs: resData.order.deliveredConfigs || o.deliveredConfigs,
                  giftDnsData: resData.order.giftDnsData || o.giftDnsData,
                  waitingForInventory: Boolean(resData.order.waitingForInventory),
                  isDelivered: Boolean(resData.order.isDelivered),
                  depositedAmountToman: resData.order.depositedAmountToman,
                  surplusCreditedToman: resData.order.surplusCreditedToman,
                  updatedAt: new Date().toISOString()
                }
              : o
          )
        );
      }

      if (typeof resData?.userWalletBalance === 'number') {
        setUsers((prev) =>
          prev.map((u) =>
            u.id === order.userId
              ? {
                  ...u,
                  walletBalanceToman: resData.userWalletBalance,
                  successfulOrdersCount: u.successfulOrdersCount + 1,
                  totalSpentToman: u.totalSpentToman + order.finalPriceToman
                }
              : u
          )
        );
      }

      Promise.all([
        fetch('/api/configs').then((r) => r.json()).then((cfgs) => {
          if (Array.isArray(cfgs)) setConfigs(cfgs);
        }).catch(() => {}),
        fetchAccounting(),
        refreshWalletData()
      ]).catch(() => {});

      return {
        success: true,
        waitingForInventory: Boolean(resData.waitingForInventory),
        surplusCreditedToman: Number(resData.surplusCreditedToman || 0),
        userWalletBalance: resData.userWalletBalance,
        message: resData.message
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }

    // Server review endpoint handles atomic inventory deduction, wallet surplus, and accounting.
    void isPremiumOrd;
  };

  const rejectOrder = async (orderId: string, reason?: string): Promise<{ success: boolean; error?: string }> => {
    lastOrdersMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject', rejectionReason: reason })
      });
      const resData = await res.json().catch(() => null);
      lastOrdersMutationAtRef.current = Date.now();
      if (!res.ok || !resData?.success) {
        return { success: false, error: resData?.error || 'خطا در رد کردن سفارش' };
      }

      setOrders((prev) => {
        const next = prev.map((o) =>
          o.id === orderId
            ? {
                ...o,
                status: 'REJECTED' as OrderStatus,
                deletionReason: reason,
                adminNote: reason || o.adminNote,
                updatedAt: new Date().toISOString()
              }
            : o
        );
        localStorage.setItem('tg_shop_orders', JSON.stringify(next));
        return next;
      });
      fetchAccounting().catch(() => {});
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  // 6. اصلاح دستی درآمد و سفارش‌ها
  const modifyOrderAmount = (
    orderId: string,
    newAmountToman: number,
    reason: string,
    adminName = 'مدیر مالی'
  ) => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return;

    const oldAmount = order.finalPriceToman;
    const diff = newAmountToman - oldAmount;

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              finalPriceToman: newAmountToman,
              updatedAt: new Date().toISOString()
            }
          : o
      )
    );

    // Update or add financial difference record
    const finDiffRecord: FinancialRecord = {
      id: `fin-diff-${Date.now()}`,
      type: 'ORDER_MODIFICATION_DIFF',
      amountToman: diff,
      currencyEntered: 'TOMAN',
      originalAmountEntered: diff,
      orderId: order.id,
      productId: order.productId,
      description: `اصلاح مبلغ سفارش #${order.orderNumber}: ${reason}`,
      registeredByAdmin: adminName,
      createdAt: new Date().toISOString()
    };
    setFinancialRecords((prev) => [finDiffRecord, ...prev]);

    // Audit log
    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'ORDER_MODIFIED',
      targetId: order.id,
      oldValue: `${oldAmount.toLocaleString('fa-IR')} تومان`,
      newValue: `${newAmountToman.toLocaleString('fa-IR')} تومان`,
      reason: reason || 'اصلاح مالی توسط مدیر',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const softDeleteOrder = async (orderId: string, reason: string, adminName = 'مدیر ارشد') => {
    await deleteOrder(orderId, reason, true, adminName);
  };

  const deleteOrder = async (
    orderId: string,
    reason: string,
    permanent: boolean = true,
    adminName = 'مدیر سیستم'
  ) => {
    lastOrdersMutationAtRef.current = Date.now();
    const order = orders.find((o) => o.id === orderId || String(o.orderNumber) === String(orderId));
    const targetId = order?.id || orderId;
    const targetNum = order?.orderNumber ? String(order.orderNumber) : String(orderId);

    // Save to permanent deleted IDs list in localStorage so background polling never brings it back
    try {
      const raw = localStorage.getItem('tg_shop_deleted_order_ids');
      const list: string[] = raw ? JSON.parse(raw) : [];
      if (!list.includes(targetId)) list.push(targetId);
      if (!list.includes(targetNum)) list.push(targetNum);
      localStorage.setItem('tg_shop_deleted_order_ids', JSON.stringify(list.slice(-500)));
    } catch {}

    // Permanently remove from local state and localStorage immediately (keep financialRecords & wallets 100% intact)
    setOrders((prev) => {
      const next = prev.filter((o) => o.id !== targetId && String(o.orderNumber) !== targetNum && o.id !== orderId);
      localStorage.setItem('tg_shop_orders', JSON.stringify(next));
      return next;
    });

    // Audit log
    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'ORDER_DELETED',
      targetId: targetId,
      oldValue: order ? `سفارش #${order.orderNumber} (${order.productName}) - مبلغ: ${order.finalPriceToman.toLocaleString('fa-IR')} تومان` : `سفارش ${orderId}`,
      newValue: 'حذف از فهرست سفارش‌ها (حسابداری و کیف پول بدون تغییر)',
      reason: reason || 'حذف با دستور مدیر',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);

    // Call server to permanently delete from database (accounting ledger & wallets preserved)
    try {
      await fetch(`/api/orders/${encodeURIComponent(targetId)}`, { method: 'DELETE' });
      lastOrdersMutationAtRef.current = Date.now();
      fetchAccounting().catch(() => {});
      refreshWalletData().catch(() => {});
    } catch {}
  };

  const bulkDeleteOrders = async (
    orderIds: string[],
    reason: string,
    permanent: boolean = true,
    adminName = 'مدیر سیستم'
  ) => {
    if (!orderIds || orderIds.length === 0) return;
    lastOrdersMutationAtRef.current = Date.now();

    // Track all deleted IDs and their orderNumbers
    try {
      const raw = localStorage.getItem('tg_shop_deleted_order_ids');
      const list: string[] = raw ? JSON.parse(raw) : [];
      orderIds.forEach(id => {
        const ord = orders.find(o => o.id === id || String(o.orderNumber) === String(id));
        if (!list.includes(id)) list.push(id);
        if (ord && !list.includes(String(ord.orderNumber))) list.push(String(ord.orderNumber));
      });
      localStorage.setItem('tg_shop_deleted_order_ids', JSON.stringify(list.slice(-500)));
    } catch {}

    // Permanently remove from local state and localStorage immediately (keep financialRecords & wallets 100% intact)
    setOrders((prev) => {
      const next = prev.filter((o) => !orderIds.includes(o.id) && !orderIds.includes(String(o.orderNumber)));
      localStorage.setItem('tg_shop_orders', JSON.stringify(next));
      return next;
    });

    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'BATCH_ORDERS_DELETED',
      targetId: orderIds.join(','),
      oldValue: `${orderIds.length} سفارش انتخاب شده`,
      newValue: 'حذف گروهی سفارش‌ها (حسابداری و کیف پول بدون تغییر)',
      reason: reason || 'حذف چندتایی با تأیید مدیر',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);

    // Call server bulk-delete (accounting ledger & wallets preserved)
    try {
      await fetch('/api/orders/bulk-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds, adminName })
      });
      lastOrdersMutationAtRef.current = Date.now();
      fetchAccounting().catch(() => {});
      refreshWalletData().catch(() => {});
    } catch {}
  };

  const deleteOrderReceipts = async (
    orderIds: string[],
    adminName = 'مدیر سیستم',
    options?: { removeFromQueue?: boolean }
  ) => {
    if (!orderIds || orderIds.length === 0) {
      return { success: false, clearedCount: 0, removedOrderCount: 0, error: 'هیچ سفارشی انتخاب نشده است' };
    }
    const removeFromQueue = Boolean(options?.removeFromQueue);
    lastOrdersMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/orders/delete-receipts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds, removeFromQueue, deleteOrders: removeFromQueue, adminName })
      });
      const data = await res.json();
      lastOrdersMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        return { success: false, clearedCount: 0, removedOrderCount: 0, error: data?.error || 'خطا در حذف فیش‌ها' };
      }
      const idSet = new Set(orderIds.map((x) => String(x).trim()));
      setOrders((prev) => {
        const next = removeFromQueue
          ? prev.filter((o) => !idSet.has(String(o.id).trim()) && !idSet.has(String(o.orderNumber).trim()))
          : prev.map((o) =>
              idSet.has(String(o.id).trim()) || idSet.has(String(o.orderNumber).trim())
                ? { ...o, receiptImage: undefined, receiptImages: undefined }
                : o
            );
        localStorage.setItem('tg_shop_orders', JSON.stringify(next));
        return next;
      });
      fetchAccounting();
      refreshWalletData();
      return {
        success: true,
        clearedCount: Number(data.clearedCount || 0),
        removedOrderCount: Number(data.removedOrderCount || 0)
      };
    } catch (err: any) {
      return { success: false, clearedCount: 0, removedOrderCount: 0, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const updateOrder = (
    orderId: string,
    updates: Partial<Order>,
    adminName = 'مدیر سیستم'
  ) => {
    const existing = orders.find((o) => o.id === orderId);
    if (!existing) return;

    const updatedOrder: Order = {
      ...existing,
      ...updates,
      updatedAt: new Date().toISOString()
    };

    setOrders((prev) => prev.map((o) => (o.id === orderId ? updatedOrder : o)));

    // Synchronize with financial records
    if (updatedOrder.status === 'PAID_COMPLETED') {
      const existingFin = financialRecords.find((f) => f.orderId === orderId);
      if (existingFin) {
        setFinancialRecords((prev) =>
          prev.map((f) =>
            f.orderId === orderId
              ? {
                  ...f,
                  amountToman: updatedOrder.finalPriceToman,
                  originalAmountEntered: updatedOrder.finalPriceToman
                }
              : f
          )
        );
      } else {
        const newFin: FinancialRecord = {
          id: `fin-${Date.now()}`,
          type: 'ORDER_SALE',
          amountToman: updatedOrder.finalPriceToman,
          currencyEntered: 'TOMAN',
          originalAmountEntered: updatedOrder.finalPriceToman,
          orderId: updatedOrder.id,
          productId: updatedOrder.productId,
          description: `فروش سفارش #${updatedOrder.orderNumber} (${updatedOrder.productName})`,
          registeredByAdmin: adminName,
          createdAt: new Date().toISOString()
        };
        setFinancialRecords((prev) => [newFin, ...prev]);
      }
    } else {
      // If status is changed away from completed (e.g. FAILED, REJECTED, CANCELLED, PENDING), remove financial record
      setFinancialRecords((prev) => prev.filter((f) => f.orderId !== orderId));
    }

    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'ORDER_MODIFIED',
      targetId: orderId,
      oldValue: `وضعیت: ${existing.status}، مبلغ: ${existing.finalPriceToman.toLocaleString('fa-IR')} تومان`,
      newValue: `وضعیت: ${updatedOrder.status}، مبلغ: ${updatedOrder.finalPriceToman.toLocaleString('fa-IR')} تومان`,
      reason: updates.adminNote || 'ویرایش مشخصات سفارش توسط مدیر',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const addManualRevenue = (
    amount: number,
    currency: Currency,
    description: string,
    adminName = 'مدیر سیستم'
  ) => {
    const amountInToman = convertToToman(amount, currency);
    const finId = `fin-manual-${Date.now()}`;

    const newRecord: FinancialRecord = {
      id: finId,
      type: 'MANUAL_REVENUE',
      amountToman: amountInToman,
      currencyEntered: currency,
      originalAmountEntered: amount,
      description,
      registeredByAdmin: adminName,
      createdAt: new Date().toISOString()
    };
    setFinancialRecords((prev) => [newRecord, ...prev]);

    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'MANUAL_REVENUE_ADDED',
      targetId: finId,
      newValue: `${amountInToman.toLocaleString('fa-IR')} تومان (ورودی: ${amount.toLocaleString('fa-IR')} ${currency === 'TOMAN' ? 'تومان' : 'ریال'})`,
      reason: description,
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const deleteManualRevenue = (id: string, adminName = 'مدیر مالی') => {
    const target = financialRecords.find((f) => f.id === id);
    setFinancialRecords((prev) => {
      const next = prev.filter((f) => f.id !== id);
      localStorage.setItem('tg_shop_finances', JSON.stringify(next));
      return next;
    });
    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'ORDER_DELETED',
      targetId: id,
      oldValue: target ? `${target.amountToman.toLocaleString('fa-IR')} تومان` : undefined,
      newValue: 'حذف سند درآمد دستی',
      reason: target?.description ? `حذف سند دستی: ${target.description}` : 'حذف درآمد دستی توسط مدیر',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const clearAllManualRevenues = (adminName = 'مدیر مالی') => {
    const count = financialRecords.filter((f) => f.type === 'MANUAL_REVENUE').length;
    setFinancialRecords((prev) => {
      const next = prev.filter((f) => f.type !== 'MANUAL_REVENUE');
      localStorage.setItem('tg_shop_finances', JSON.stringify(next));
      return next;
    });
    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'BATCH_ORDERS_DELETED',
      oldValue: `${count} سند درآمد دستی`,
      newValue: 'پاکسازی کامل درآمدهای دستی',
      reason: 'خالی کردن بخش درآمدهای دستی و اتکای کامل به درآمد واقعی سفارش‌ها',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const setManualRevenueTarget = (
    targetToman: number,
    reason: string,
    adminName = 'مدیر مالی'
  ) => {
    updateSettings({ manualRevenueTargetToman: targetToman });

    const finId = `fin-target-${Date.now()}`;
    const newRecord: FinancialRecord = {
      id: finId,
      type: 'MANUAL_REVENUE',
      amountToman: targetToman,
      currencyEntered: 'TOMAN',
      originalAmountEntered: targetToman,
      description: `تنظیم دستی درآمد کل: ${reason}`,
      registeredByAdmin: adminName,
      createdAt: new Date().toISOString()
    };
    setFinancialRecords((prev) => [newRecord, ...prev]);

    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'MANUAL_REVENUE_TOTAL_SET',
      targetId: finId,
      newValue: `${targetToman.toLocaleString('fa-IR')} تومان`,
      reason: reason || 'تنظیم دستی سقف درآمد کل',
      performedBy: adminName,
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const updateRevenueCalculationPercent = async (
    percent: number,
    adminName = 'مدیر مالی'
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/accounting/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revenueCalculationPercent: percent, adminName })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data?.error || 'خطا در ذخیره درصد محاسبه' };
      }
      if (data && data.success) {
        setAccountingData(data);
        const audit: FinancialAuditLog = {
          id: `audit-${Date.now()}`,
          action: 'MANUAL_REVENUE_TOTAL_SET',
          newValue: `${data.revenueCalculationPercent}% (${data.grandTotal?.calculatedRevenueToman?.toLocaleString('fa-IR') || 0} تومان)`,
          reason: 'به‌روزرسانی درصد محاسبه خودکار درآمد',
          performedBy: adminName,
          createdAt: new Date().toISOString()
        };
        setAuditLogs((prev) => [audit, ...prev]);
        return { success: true };
      }
      return { success: false, error: data?.error || 'پاسخ نامعتبر از سرور' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const closeAccountingMonth = async (
    note?: string,
    adminName = 'مدیر مالی سیستم'
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/accounting/close-month', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note, adminName })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data?.error || 'خطا در بایگانی ماه جاری' };
      }
      if (data && data.success) {
        setAccountingData(data);
        const audit: FinancialAuditLog = {
          id: `audit-${Date.now()}`,
          action: 'MANUAL_REVENUE_TOTAL_SET',
          newValue: `شروع ماه جدید: ${data.activeMonthLabel}`,
          reason: note || 'بایگانی قطعی درآمد ماه و صفر شدن شمارنده ماه جدید',
          performedBy: adminName,
          createdAt: new Date().toISOString()
        };
        setAuditLogs((prev) => [audit, ...prev]);
        return { success: true };
      }
      return { success: false, error: data?.error || 'خطا در بایگانی ماه' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const resetAllRevenue = async (payload: {
    todayRevenueToman?: number;
    note?: string;
    adminName?: string;
  }): Promise<{ success: boolean; error?: string }> => {
    try {
      const res = await fetch('/api/accounting/reset-all-revenue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data?.error || 'خطا در پاک‌سازی درآمدهای قبلی' };
      }
      if (data && data.success) {
        setAccountingData(data);
        setFinancialRecords((prev) => prev.filter((r) => r.type !== 'MANUAL_REVENUE'));
        const audit: FinancialAuditLog = {
          id: `audit-${Date.now()}`,
          action: 'MANUAL_REVENUE_TOTAL_SET',
          newValue: `درآمد امروز: ${Number(payload.todayRevenueToman || 0).toLocaleString('fa-IR')} تومان`,
          reason: payload.note || 'پاک‌سازی کامل درآمدهای قبلی و ثبت دستی درآمد امروز بدون حذف سفارش‌ها و کاربران',
          performedBy: payload.adminName || 'مدیر مالی',
          createdAt: new Date().toISOString()
        };
        setAuditLogs((prev) => [audit, ...prev]);
        return { success: true };
      }
      return { success: false, error: data?.error || 'پاسخ نامعتبر از سرور' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const updateOrderPaymentAmount = async (
    orderId: string,
    amount: number,
    currency: 'AUTO' | 'TOMAN' | 'RIAL',
    reason: string,
    adminName = 'مدیر مالی'
  ): Promise<{ success: boolean; detected?: string; error?: string }> => {
    try {
      const res = await fetch('/api/accounting/update-order-amount', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderId, amount, currency, reason, adminName })
      });
      const data = await res.json();
      if (!res.ok) {
        return { success: false, error: data?.error || 'خطا در اصلاح مبلغ سفارش' };
      }
      if (data && data.success) {
        setAccountingData(data);
        if (data.normalized?.amountToman !== undefined) {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId || String(o.orderNumber) === String(orderId)
                ? { ...o, finalPriceToman: data.normalized.amountToman, originalPriceToman: data.normalized.amountToman }
                : o
            )
          );
        }
        const audit: FinancialAuditLog = {
          id: `audit-${Date.now()}`,
          action: 'ORDER_MODIFIED',
          targetId: orderId,
          newValue: data.normalized
            ? `${data.normalized.amountToman.toLocaleString('fa-IR')} تومان (${data.normalized.amountRial.toLocaleString('fa-IR')} ریال)`
            : `${amount}`,
          reason: reason || 'اصلاح مبلغ پرداخت مشتری',
          performedBy: adminName,
          createdAt: new Date().toISOString()
        };
        setAuditLogs((prev) => [audit, ...prev]);
        return { success: true, detected: data.normalized?.detected };
      }
      return { success: false, error: data?.error || 'خطا در اصلاح مبلغ' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const updateBotToken = (newToken: string, botUsername?: string) => {
    const masked = newToken.length > 10 ? `${newToken.substring(0, 8)}...${newToken.substring(newToken.length - 4)}` : '***';
    updateSettings({
      botToken: newToken,
      botUsername: botUsername || settings.botUsername || '@LastCircleKingBot',
      isBotTokenValid: true,
      botTokenLastChecked: new Date().toISOString()
    });

    const audit: FinancialAuditLog = {
      id: `audit-${Date.now()}`,
      action: 'BOT_TOKEN_UPDATED',
      targetId: 'bot_settings',
      oldValue: settings.botToken ? `${settings.botToken.substring(0, 6)}...` : 'تنظیم نشده',
      newValue: masked,
      reason: 'به‌روزرسانی امن توکن ربات از تنظیمات پنل',
      performedBy: 'مدیر ارشد',
      createdAt: new Date().toISOString()
    };
    setAuditLogs((prev) => [audit, ...prev]);
  };

  const addFeedback = (fb: Omit<CustomerFeedback, 'id' | 'createdAt' | 'status'>) => {
    const newFb: CustomerFeedback = {
      ...fb,
      id: `fb-${Date.now()}`,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };
    setFeedbacks((prev) => [newFb, ...prev]);
  };

  const updateFeedbackStatus = async (
    id: string,
    status: FeedbackStatus,
    rejectionReason?: string,
    adminName = 'مدیر سیستم'
  ) => {
    try {
      const res = await fetch(`/api/feedbacks/${id}/status`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, adminName, rejectionReason })
      });
      const data = await res.json();
      if (data && data.success && data.feedback) {
        setFeedbacks((prev) =>
          prev.map((f) => (f.id === id ? data.feedback : f))
        );
        return;
      }
    } catch {}

    setFeedbacks((prev) =>
      prev.map((f) =>
        f.id === id
          ? {
              ...f,
              status,
              rejectionReason: status === 'REJECTED' ? rejectionReason : f.rejectionReason,
              reviewedByAdmin: adminName,
              reviewedAt: new Date().toISOString(),
              publishedAt: status === 'PUBLISHED' ? new Date().toISOString() : f.publishedAt
            }
          : f
      )
    );
  };

  const deleteFeedback = async (id: string) => {
    try {
      await fetch(`/api/feedbacks/${id}`, { method: 'DELETE' });
    } catch {}
    setFeedbacks((prev) => prev.filter((f) => f.id !== id));
  };

  const refreshDiscounts = async () => {
    try {
      const res = await fetch('/api/discounts');
      const data = await res.json();
      const list = Array.isArray(data) ? data : Array.isArray(data?.discounts) ? data.discounts : null;
      if (list) {
        setDiscounts(list);
        localStorage.setItem('tg_shop_discounts', JSON.stringify(list));
      }
    } catch {}
  };

  const createDiscount = async (payload: {
    code?: string;
    percent: number;
    maxUsageCount?: number;
    usageMode?: 'global_total' | 'once_per_user';
    assignedToUserId?: number;
    allowedServiceIds?: string[];
    allowedPlanIds?: string[];
    note?: string;
    sendToTelegram?: boolean;
    broadcastToAllUsers?: boolean;
    isActive?: boolean;
    maxDiscountToman?: number;
    minOrderToman?: number;
    expiresAt?: string;
    adminName?: string;
  }) => {
    lastDiscountsMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...payload,
          adminName: payload.adminName || 'مدیر سیستم'
        })
      });
      const data = await res.json();
      lastDiscountsMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ثبت کد تخفیف' };
      }
      if (data.discount) {
        setDiscounts((prev) => {
          const filtered = prev.filter((d) => d.id !== data.discount.id);
          const next = [data.discount, ...filtered];
          localStorage.setItem('tg_shop_discounts', JSON.stringify(next));
          return next;
        });
      } else {
        await refreshDiscounts();
      }
      return {
        success: true,
        discount: data.discount,
        telegramSent: Boolean(data.telegramSent),
        telegramError: data.telegramError,
        broadcastSentCount: data.broadcastSentCount,
        broadcastFailedCount: data.broadcastFailedCount
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const toggleDiscountActive = async (id: string, isActive: boolean) => {
    lastDiscountsMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/discounts/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastDiscountsMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در تغییر وضعیت کد تخفیف' };
      }
      setDiscounts((prev) => {
        const next = prev.map((d) => (d.id === id ? (data.discount || { ...d, isActive }) : d));
        localStorage.setItem('tg_shop_discounts', JSON.stringify(next));
        return next;
      });
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const sendDiscountToTelegram = async (id: string, telegramId?: number) => {
    lastDiscountsMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/discounts/${encodeURIComponent(id)}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ telegramId, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastDiscountsMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ارسال کد تخفیف به تلگرام' };
      }
      if (data.discount) {
        setDiscounts((prev) => {
          const next = prev.map((d) => (d.id === id ? data.discount : d));
          localStorage.setItem('tg_shop_discounts', JSON.stringify(next));
          return next;
        });
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const broadcastDiscountToTelegram = async (id: string) => {
    lastDiscountsMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/discounts/${encodeURIComponent(id)}/broadcast`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastDiscountsMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ارسال همگانی کد تخفیف' };
      }
      if (data.discount) {
        setDiscounts((prev) => {
          const next = prev.map((d) => (d.id === id ? data.discount : d));
          localStorage.setItem('tg_shop_discounts', JSON.stringify(next));
          return next;
        });
      }
      return {
        success: true,
        sentCount: Number(data.sentCount || 0),
        failedCount: Number(data.failedCount || 0),
        totalTargets: Number(data.totalTargets || 0)
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const adjustServicePrices = async (payload: {
    serviceIds?: string[] | 'all';
    mode: 'decrease' | 'increase';
    percent: number;
    adminName?: string;
  }) => {
    try {
      const res = await fetch('/api/services/adjust-prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در اعمال تغییر قیمت درصدی' };
      }
      await refreshServices();
      return {
        success: true,
        affectedServicesCount: Number(data.affectedServicesCount || 0),
        affectedPlansCount: Number(data.affectedPlansCount || 0)
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const restoreServicePrices = async (payload?: {
    serviceIds?: string[] | 'all';
    adminName?: string;
  }) => {
    try {
      const res = await fetch('/api/services/restore-prices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || { serviceIds: 'all', adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در بازگرداندن قیمت‌های اصلی' };
      }
      await refreshServices();
      return {
        success: true,
        restoredServicesCount: Number(data.restoredServicesCount || 0),
        restoredPlansCount: Number(data.restoredPlansCount || 0)
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const resendDiscountMissed = async (id: string) => {
    lastDiscountsMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/discounts/${encodeURIComponent(id)}/resend-missed`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastDiscountsMutationAtRef.current = Date.now();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ارسال مجدد به جامانده‌ها' };
      }
      if (data.discount) {
        setDiscounts((prev) => {
          const next = prev.map((d) => (d.id === id ? data.discount : d));
          localStorage.setItem('tg_shop_discounts', JSON.stringify(next));
          return next;
        });
      }
      return {
        success: true,
        resentCount: Number(data.resentCount || 0),
        failedCount: Number(data.failedCount || 0),
        targetCount: Number(data.targetCount || 0),
        message: data.message
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const updateReferralSettings = async (nextSettings: Partial<ReferralSettings>) => {
    try {
      const res = await fetch('/api/referrals/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings: nextSettings, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ذخیره تنظیمات معرفی دوستان' };
      }
      if (data.settings) setReferralSettings(data.settings);
      if (Array.isArray(data.eligibleServices)) setReferralEligibleServices(data.eligibleServices);
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const adjustUserReferralPoints = async (params: {
    telegramId: number;
    deltaPoints: number;
    description: string;
    adminName?: string;
  }) => {
    try {
      const res = await fetch('/api/referrals/adjust-points', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: params.telegramId,
          deltaPoints: params.deltaPoints,
          description: params.description,
          adminName: params.adminName || 'مدیر سیستم'
        })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در تعدیل امتیاز کاربر' };
      }
      if (data.user) {
        setUsers((prev) => prev.map((u) => (Number(u.id) === Number(params.telegramId) ? mapBackendUserToUser(data.user) : u)));
      }
      await refreshReferrals();
      return { success: true, referralPoints: Number(data.referralPoints ?? 0) };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const addDiscount = async (disc: Omit<DiscountCode, 'id' | 'createdAt' | 'usedCount'>) => {
    await createDiscount(disc);
  };

  const deleteDiscount = async (id: string) => {
    lastDiscountsMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/discounts/${encodeURIComponent(id)}`, { method: 'DELETE' });
      lastDiscountsMutationAtRef.current = Date.now();
      if (res.ok) {
        setDiscounts((prev) => {
          const next = prev.filter((d) => d.id !== id);
          localStorage.setItem('tg_shop_discounts', JSON.stringify(next));
          return next;
        });
      }
    } catch {}
  };

  const replySupportTicket = async (ticketId: string, text: string, adminName = 'پشتیبانی فنی') => {
    const res = await fetch(`/api/tickets/${encodeURIComponent(ticketId)}/reply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text, adminName })
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.ticket) {
      throw new Error(data?.error || 'خطا در ذخیره پاسخ تیکت در سرور');
    }
    setSupportTickets((prev) => {
      const next = prev.map((t) => (t.id === ticketId || t.ticketCode === ticketId ? data.ticket : t));
      localStorage.setItem('tg_shop_support', JSON.stringify(next));
      return next;
    });
  };

  const refreshOrderChats = async () => {
    try {
      const res = await fetch('/api/order-chats');
      const data = await res.json();
      if (data && data.success) {
        if (Array.isArray(data.threads)) setOrderChats(data.threads);
        if (Array.isArray(data.eligibleCustomers)) setOrderChatCustomers(data.eligibleCustomers);
      }
    } catch {}
  };

  const sendOrderChatMessage = async (
    userId: number,
    text: string,
    adminName = 'مدیریت سفارش‌ها'
  ): Promise<{ success: boolean; telegramDelivered?: boolean; error?: string; thread?: OrderChatThread }> => {
    try {
      const res = await fetch(`/api/order-chats/${encodeURIComponent(String(userId))}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, adminName })
      });
      const data = await res.json();
      if (!res.ok || !data?.success) {
        return { success: false, error: data?.error || 'خطا در ارسال پیام چت سفارشها' };
      }
      if (data.thread) {
        setOrderChats((prev) => {
          const exists = prev.some((t) => Number(t.userId) === Number(userId));
          if (exists) {
            return prev.map((t) => (Number(t.userId) === Number(userId) ? data.thread : t));
          }
          return [data.thread, ...prev];
        });
      }
      await refreshOrderChats();
      return {
        success: true,
        telegramDelivered: data.telegramDelivered,
        error: data.telegramError,
        thread: data.thread
      };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در برقراری ارتباط با سرور' };
    }
  };

  const markOrderChatRead = async (userId: number) => {
    setOrderChats((prev) =>
      prev.map((t) => (Number(t.userId) === Number(userId) ? { ...t, unreadByAdmin: 0 } : t))
    );
    setOrderChatCustomers((prev) =>
      prev.map((c) => (Number(c.userId) === Number(userId) ? { ...c, unreadByAdmin: 0 } : c))
    );
    try {
      await fetch(`/api/order-chats/${encodeURIComponent(String(userId))}/read`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
    } catch {}
  };

  const deleteOrderChatThread = async (userId: number) => {
    setOrderChats((prev) => prev.filter((t) => Number(t.userId) !== Number(userId)));
    try {
      await fetch(`/api/order-chats/${encodeURIComponent(String(userId))}`, {
        method: 'DELETE'
      });
      await refreshOrderChats();
    } catch {}
  };

  // Dynamic Panel Structure Audit Logger
  const logPanelAudit = (
    action: PanelStructureAuditLog['action'],
    targetType: PanelStructureAuditLog['targetType'],
    targetId: string,
    targetName?: string,
    oldValue?: string,
    newValue?: string,
    reason?: string,
    performedBy = 'مدیر ارشد'
  ) => {
    const newLog: PanelStructureAuditLog = {
      id: `paudit-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
      action,
      targetType,
      targetId,
      targetName,
      oldValue,
      newValue,
      performedBy,
      reason,
      createdAt: new Date().toISOString()
    };
    setPanelAuditLogs((prev) => [newLog, ...prev]);
  };

  const addSection = (sectionData: Omit<PanelSection, 'id' | 'createdAt' | 'updatedAt'>): string => {
    const id = `sec-${Date.now()}`;
    const newSection: PanelSection = {
      ...sectionData,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setPanelSections((prev) => [...prev, newSection]);
    logPanelAudit(
      'SECTION_CREATED',
      'SECTION',
      id,
      sectionData.title,
      undefined,
      `ایجاد بخش ${sectionData.title} (والد: ${sectionData.parentId || 'منوی اصلی'})`,
      'افزودن بخش جدید توسط مدیر'
    );
    return id;
  };

  const updateSection = (id: string, updates: Partial<PanelSection>, reason?: string) => {
    setPanelSections((prev) =>
      prev.map((sec) => {
        if (sec.id === id) {
          const updated = { ...sec, ...updates, updatedAt: new Date().toISOString() };
          logPanelAudit(
            'SECTION_UPDATED',
            'SECTION',
            id,
            sec.title,
            JSON.stringify({ title: sec.title, isVisible: sec.isVisible, parentId: sec.parentId, order: sec.order }),
            JSON.stringify({ title: updated.title, isVisible: updated.isVisible, parentId: updated.parentId, order: updated.order }),
            reason || 'ویرایش مشخصات یا چیدمان بخش'
          );
          return updated;
        }
        return sec;
      })
    );
  };

  const deleteSection = (id: string, reason?: string): { success: boolean; message?: string } => {
    const target = panelSections.find((s) => s.id === id);
    if (!target) return { success: false, message: 'بخش مورد نظر یافت نشد.' };

    if (target.isBuiltIn) {
      return {
        success: false,
        message: 'بخش‌های اصلی و سیستمی به دلیل ارتباط با پایگاه داده و داده‌های فعال، قابل حذف فیزیکی نیستند؛ اما می‌توانید آنها را مخفی (Hidden) یا غیرفعال فرمایید.'
      };
    }

    // Move child submenus to root to avoid orphan menus
    setPanelSections((prev) =>
      prev
        .filter((s) => s.id !== id)
        .map((s) => (s.parentId === id ? { ...s, parentId: null } : s))
    );

    logPanelAudit(
      'SECTION_DELETED',
      'SECTION',
      id,
      target.title,
      target.title,
      'حذف بخش سفارشی',
      reason || 'حذف بخش توسط مدیر'
    );
    return { success: true };
  };

  const reorderSections = (orderedIds: string[], parentId: string | null = null) => {
    setPanelSections((prev) => {
      const updated = [...prev];
      orderedIds.forEach((id, index) => {
        const item = updated.find((s) => s.id === id);
        if (item) {
          item.order = index + 1;
          item.updatedAt = new Date().toISOString();
        }
      });
      return updated.sort((a, b) => a.order - b.order);
    });
    logPanelAudit(
      'SECTION_REORDERED',
      'SECTION',
      parentId || 'root',
      'تغییر ترتیب آیتم‌های منو',
      undefined,
      orderedIds.join(','),
      'مرتب‌سازی بخش‌ها'
    );
  };

  const moveSection = (id: string, newParentId: string | null, newOrder?: number) => {
    setPanelSections((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          return {
            ...s,
            parentId: newParentId,
            order: newOrder !== undefined ? newOrder : s.order,
            updatedAt: new Date().toISOString()
          };
        }
        return s;
      })
    );
    logPanelAudit(
      'SECTION_MOVED',
      'SECTION',
      id,
      undefined,
      undefined,
      `انتقال به والد: ${newParentId || 'ریشه منو'}`,
      'جابجایی ساختار درختی بخش'
    );
  };

  const toggleSectionVisibility = (id: string) => {
    setPanelSections((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const next = !s.isVisible;
          logPanelAudit(
            'SECTION_UPDATED',
            'SECTION',
            id,
            s.title,
            s.isVisible ? 'نمایش' : 'مخفی',
            next ? 'نمایش' : 'مخفی',
            'تغییر وضعیت نمایش بخش'
          );
          return { ...s, isVisible: next, updatedAt: new Date().toISOString() };
        }
        return s;
      })
    );
  };

  const toggleSectionEnabled = (id: string) => {
    setPanelSections((prev) =>
      prev.map((s) => {
        if (s.id === id) {
          const next = !s.isEnabled;
          logPanelAudit(
            'SECTION_UPDATED',
            'SECTION',
            id,
            s.title,
            s.isEnabled ? 'فعال' : 'غیرفعال',
            next ? 'فعال' : 'غیرفعال',
            'تغییر فعال بودن بخش'
          );
          return { ...s, isEnabled: next, updatedAt: new Date().toISOString() };
        }
        return s;
      })
    );
  };

  const addSwitch = (switchData: Omit<PanelSwitch, 'id' | 'createdAt' | 'updatedAt'>): string => {
    const id = `sw-${Date.now()}`;
    const newSwitch: PanelSwitch = {
      ...switchData,
      id,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    setPanelSwitches((prev) => [...prev, newSwitch]);
    logPanelAudit(
      'SWITCH_CREATED',
      'SWITCH',
      id,
      switchData.title,
      undefined,
      `کلید: ${switchData.key} | مقدار: ${String(switchData.currentValue)}`,
      'ایجاد سوئیچ جدید'
    );
    return id;
  };

  const updateSwitch = (id: string, updates: Partial<PanelSwitch>, reason?: string) => {
    setPanelSwitches((prev) =>
      prev.map((sw) => {
        if (sw.id === id) {
          const updated = { ...sw, ...updates, updatedAt: new Date().toISOString() };
          logPanelAudit(
            'SWITCH_UPDATED',
            'SWITCH',
            id,
            sw.title,
            JSON.stringify(sw),
            JSON.stringify(updated),
            reason || 'ویرایش مشخصات سوئیچ'
          );
          return updated;
        }
        return sw;
      })
    );
  };

  const deleteSwitch = (id: string, reason?: string) => {
    const sw = panelSwitches.find((s) => s.id === id);
    if (!sw) return;
    setPanelSwitches((prev) => prev.filter((s) => s.id !== id));
    logPanelAudit(
      'SWITCH_DELETED',
      'SWITCH',
      id,
      sw.title,
      sw.key,
      'حذف سوئیچ',
      reason || 'حذف سوئیچ توسط مدیر'
    );
  };

  const toggleSwitchValue = (keyOrId: string, directValue?: any, adminName = 'مدیر ارشد') => {
    setPanelSwitches((prev) =>
      prev.map((sw) => {
        if (sw.id === keyOrId || sw.key === keyOrId) {
          const nextVal =
            directValue !== undefined
              ? directValue
              : sw.type === 'BOOLEAN'
              ? !sw.currentValue
              : sw.type === 'THREE_STATE'
              ? sw.currentValue === 'ACTIVE'
                ? 'UPDATING'
                : sw.currentValue === 'UPDATING'
                ? 'LOCKED'
                : 'ACTIVE'
              : directValue;

          // Sync with core functional bindings
          if (sw.functionalBinding === 'STORE_SALES_ACTIVE') {
            const storeOpenVal = Boolean(nextVal);
            lastConfigMutationAtRef.current = Date.now();
            setSettings((s) => ({ ...s, isStoreOpen: storeOpenVal }));
            fetch('/api/settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ isStoreOpen: storeOpenVal, adminName })
            })
              .then(() => {
                lastConfigMutationAtRef.current = Date.now();
              })
              .catch(() => {});
          } else if (sw.functionalBinding === 'PRODUCTS_VIEW_ENABLED') {
            const prodViewVal = Boolean(nextVal);
            lastConfigMutationAtRef.current = Date.now();
            setSettings((s) => ({ ...s, isProductViewEnabled: prodViewVal }));
            fetch('/api/settings', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ isProductViewEnabled: prodViewVal, adminName })
            })
              .then(() => {
                lastConfigMutationAtRef.current = Date.now();
              })
              .catch(() => {});
          }

          logPanelAudit(
            'SWITCH_TOGGLED',
            'SWITCH',
            sw.id,
            sw.title,
            String(sw.currentValue),
            String(nextVal),
            `تغییر وضعیت سوئیچ ${sw.title}`,
            adminName
          );

          return { ...sw, currentValue: nextVal, updatedAt: new Date().toISOString() };
        }
        return sw;
      })
    );
  };

  const getSwitchValue = (key: string, defaultVal: any = false) => {
    const sw = panelSwitches.find((s) => s.key === key || s.id === key);
    return sw !== undefined ? sw.currentValue : defaultVal;
  };

  const resetPanelStructure = (preset: 'DEFAULT' | 'FINANCE_FOCUSED' | 'MINIMAL' = 'DEFAULT') => {
    let newSections = [...initialPanelSections];
    let newSwitches = [...initialPanelSwitches];

    if (preset === 'FINANCE_FOCUSED') {
      newSections = newSections.map((s) => {
        if (s.id === 'finance_group') return { ...s, order: 1 };
        if (s.id === 'dashboard') return { ...s, order: 2 };
        return s;
      });
    }

    setPanelSections(newSections);
    setPanelSwitches(newSwitches);
    logPanelAudit(
      'PRESET_APPLIED',
      'STRUCTURE',
      preset,
      `الگوی ${preset}`,
      undefined,
      'بازنشانی ساختار پنل بر اساس الگوی انتخابی',
      'بازنشانی چیدمان منوها'
    );
  };

  const importPanelStructure = (sections: PanelSection[], switches: PanelSwitch[]) => {
    if (Array.isArray(sections) && sections.length > 0) {
      setPanelSections(sections);
    }
    if (Array.isArray(switches) && switches.length > 0) {
      setPanelSwitches(switches);
    }
    logPanelAudit(
      'PRESET_APPLIED',
      'STRUCTURE',
      'imported_json',
      'ورود فایل پیکربندی ساختار',
      undefined,
      'پیکربندی جدید با موفقیت اعمال شد',
      'ایمپورت ساختار پنل از فایل خارجی'
    );
  };

  const resetAllData = () => {
    localStorage.clear();
    localStorage.setItem('tg_shop_db_clean_v5', 'true');
    setSettings(initialSettings);
    setProducts(initialProducts);
    setConfigs(initialConfigs);
    setUsers([]);
    setOrders([]);
    setFinancialRecords([]);
    setAuditLogs([]);
    setFeedbacks([]);
    setDiscounts([]);
    setSupportTickets([]);
    setCurrencyDisplay('TOMAN');
    setPanelSections(initialPanelSections);
    setPanelSwitches(initialPanelSwitches);
    setPanelAuditLogs(initialPanelAuditLogs);
  };

  // Bot Switches Builder Methods
  const addBotSwitch = async (switchData: Partial<BotSwitchItem>) => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch('/api/bot/switches', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(switchData)
    });
    const data = await res.json().catch(() => null);
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok || !data?.botSwitch) {
      throw new Error(data?.error || 'خطا در ایجاد سوییچ در سرور');
    }
    setBotSwitches((prev) => {
      const next = deduplicateSwitches([...prev, data.botSwitch]);
      localStorage.setItem('tg_shop_bot_switches', JSON.stringify(next));
      return next;
    });
    if (data.service) {
      const mapped = mapBackendServiceToProduct(data.service);
      setProducts((prev) => {
        const exists = prev.some((p) => p.id === mapped.id);
        const next = exists ? prev.map((p) => (p.id === mapped.id ? mapped : p)) : [...prev, mapped];
        localStorage.setItem('tg_shop_products', JSON.stringify(next));
        return next;
      });
    }
  };

  const updateBotSwitch = async (
    id: string,
    updates: Partial<BotSwitchItem> & {
      servicePriceToman?: number;
      servicePlans?: any[];
      syncServiceName?: boolean;
    }
  ) => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch(`/api/bot/switches/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const data = await res.json().catch(() => null);
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok || !data?.botSwitch) {
      throw new Error(data?.error || 'خطا در ذخیره تغییرات سوییچ در سرور');
    }
    setBotSwitches((prev) => {
      const next = prev.map((s) => (s.id === id ? data.botSwitch : s));
      localStorage.setItem('tg_shop_bot_switches', JSON.stringify(next));
      return next;
    });
    if (data.service) {
      const mapped = mapBackendServiceToProduct(data.service);
      setProducts((prev) => {
        const next = prev.map((p) => (p.id === mapped.id ? mapped : p));
        localStorage.setItem('tg_shop_products', JSON.stringify(next));
        return next;
      });
    }
  };

  const toggleBotSwitch = async (id: string, isActive?: boolean, disabledMessage?: string): Promise<boolean> => {
    lastConfigMutationAtRef.current = Date.now();
    const prevSwitches = botSwitches;
    const prevProducts = products;
    const prevPremiumEnabled = settings.isPremiumPromoEnabled;
    const prevForcedJoin = settings.isForcedChannelJoinEnabled;

    const targetSw = botSwitches.find(s => s.id === id);
    const nextActive = isActive !== undefined ? Boolean(isActive) : !(targetSw?.isActive ?? false);

    // Immediate optimistic UI update
    if (targetSw) {
      setBotSwitches(prev => prev.map(s => s.id === id ? { ...s, isActive: nextActive, updatedAt: new Date().toISOString() } : s));
      if (id === 'btn_sw_premium' || targetSw.callbackData === 'premium_promo:buy') {
        setSettings(prev => ({ ...prev, isPremiumPromoEnabled: nextActive }));
        setProducts(prev => prev.map(p => p.id === 'srv_premium' ? { ...p, status: nextActive ? 'ACTIVE' : 'LOCKED', ...(disabledMessage !== undefined ? { statusMessage: disabledMessage } : {}) } : p));
      }
      if (id === 'btn_root_channel' || targetSw.targetAction === 'telegram_channel') {
        setSettings(prev => ({ ...prev, isForcedChannelJoinEnabled: !nextActive }));
      }
      const tSrvId = targetSw.targetServiceId;
      const isRootBuyChild = targetSw.parentId === 'btn_root_buy' || targetSw.parentId === 'btn_sw_wg_group';
      if (tSrvId && isRootBuyChild && ONE_TO_ONE_PAID_SERVICE_IDS.includes(tSrvId)) {
        setProducts(prev => prev.map(p => p.id === tSrvId ? { ...p, status: nextActive ? 'ACTIVE' : 'LOCKED', ...(disabledMessage !== undefined ? { statusMessage: disabledMessage } : {}) } : p));
      }
      if (id === 'btn_root_free_test' || tSrvId === 'srv_free_test') {
        setProducts(prev => prev.map(p => p.id === 'srv_free_test' ? { ...p, status: nextActive ? 'ACTIVE' : 'LOCKED', ...(disabledMessage !== undefined ? { statusMessage: disabledMessage } : {}) } : p));
      }
    }

    try {
      const bodyPayload: Record<string, any> = {};
      if (isActive !== undefined) bodyPayload.isActive = isActive;
      if (disabledMessage !== undefined) bodyPayload.disabledMessage = disabledMessage;
      const res = await fetch(`/api/bot/switches/${id}/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyPayload)
      });
      const data = await res.json();
      lastConfigMutationAtRef.current = Date.now();
      if (res.ok && data && data.botSwitch) {
        setBotSwitches(prev => prev.map(s => s.id === id ? data.botSwitch : s));
        if (id === 'btn_sw_premium' || data.botSwitch.callbackData === 'premium_promo:buy') {
          setSettings(prev => ({ ...prev, isPremiumPromoEnabled: Boolean(data.botSwitch.isActive) }));
        }
        if (id === 'btn_root_channel' || data.botSwitch.targetAction === 'telegram_channel') {
          setSettings(prev => ({ ...prev, isForcedChannelJoinEnabled: !Boolean(data.botSwitch.isActive) }));
        }
        if (Array.isArray(data.services)) {
          setProducts(data.services.map(mapBackendServiceToProduct));
        }
        return true;
      }
    } catch {}
    // Rollback on failure
    setBotSwitches(prevSwitches);
    setProducts(prevProducts);
    setSettings(prev => ({
      ...prev,
      isPremiumPromoEnabled: prevPremiumEnabled,
      isForcedChannelJoinEnabled: prevForcedJoin
    }));
    return false;
  };

  const batchToggleBotSwitches = async (params: {
    switchIds?: string[];
    parentId?: string;
    isActive: boolean;
  }): Promise<{ success: boolean; updatedCount: number }> => {
    lastConfigMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/bot/switches/batch-toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      const data = await res.json().catch(() => null);
      lastConfigMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        if (Array.isArray(data.botSwitches)) {
          const unique = deduplicateSwitches(data.botSwitches);
          setBotSwitches(unique);
          localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
        }
        if (Array.isArray(data.services)) {
          const mapped = data.services.map(mapBackendServiceToProduct);
          setProducts(mapped);
          localStorage.setItem('tg_shop_products', JSON.stringify(mapped));
        }
        return { success: true, updatedCount: data.updatedCount || 0 };
      }
    } catch {}
    lastConfigMutationAtRef.current = Date.now();
    return { success: false, updatedCount: 0 };
  };

  const deleteBotSwitch = async (id: string, cascade = true): Promise<boolean> => {
    lastConfigMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/bot/switches/${id}?cascade=${cascade}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      lastConfigMutationAtRef.current = Date.now();
      if (!res.ok) {
        return false;
      }
      if (data?.hasChildren && !cascade) {
        return false;
      }
    } catch {
      lastConfigMutationAtRef.current = Date.now();
      return false;
    }

    setBotSwitches((prev) => {
      const idsToRemove = new Set<string>([id]);
      if (cascade) {
        const findDescendants = (parentId: string) => {
          prev.filter((s) => s.parentId === parentId).forEach((child) => {
            idsToRemove.add(child.id);
            findDescendants(child.id);
          });
        };
        findDescendants(id);
      }
      const next = prev.filter((s) => !idsToRemove.has(s.id));
      localStorage.setItem('tg_shop_bot_switches', JSON.stringify(next));
      return next;
    });
    return true;
  };

  const duplicateBotSwitch = async (id: string) => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch(`/api/bot/switches/${id}/duplicate`, { method: 'POST' });
    const data = await res.json().catch(() => null);
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok || !data?.botSwitch) {
      throw new Error(data?.error || 'خطا در کپی سوییچ در سرور');
    }
    setBotSwitches((prev) => {
      const next = deduplicateSwitches([...prev, data.botSwitch]);
      localStorage.setItem('tg_shop_bot_switches', JSON.stringify(next));
      return next;
    });
  };

  const moveBotSwitch = async (switchId: string, newParentId: string | null) => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch('/api/bot/switches/move', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ switchId, newParentId })
    });
    const data = await res.json().catch(() => null);
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok || !data?.botSwitch) {
      throw new Error(data?.error || 'خطا در جابه‌جایی سوییچ در سرور');
    }
    setBotSwitches((prev) => {
      const next = prev.map((s) => (s.id === switchId ? data.botSwitch : s));
      localStorage.setItem('tg_shop_bot_switches', JSON.stringify(next));
      return next;
    });
  };

  const reorderBotSwitches = async (switchIds: string[]) => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch('/api/bot/switches/reorder', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ switchIds })
    });
    const data = await res.json().catch(() => null);
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok || !Array.isArray(data?.botSwitches)) {
      throw new Error(data?.error || 'خطا در ذخیره ترتیب سوییچ‌ها در سرور');
    }
    const unique = deduplicateSwitches(data.botSwitches);
    setBotSwitches(unique);
    localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
    if (data.settings) {
      setSettings((prev) => {
        const synced = { ...prev, ...data.settings };
        localStorage.setItem('tg_shop_settings', JSON.stringify(synced));
        return synced;
      });
    }
  };

  const publishBotSwitches = async (): Promise<{ success: boolean; message: string }> => {
    lastConfigMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/bot/switches/publish', { method: 'POST' });
      const data = await res.json().catch(() => null);
      lastConfigMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        setBotSwitches((prev) => {
          const next = prev.map((s) => ({ ...s, isPublished: true, isDraft: false }));
          localStorage.setItem('tg_shop_bot_switches', JSON.stringify(next));
          return next;
        });
        return { success: true, message: data.message || 'ساختار منوها در ربات منتشر گردید.' };
      }
      return { success: false, message: data?.error || 'خطا در انتشار منوها در سرور' };
    } catch {
      lastConfigMutationAtRef.current = Date.now();
      return { success: false, message: 'خطا در ارتباط با سرور هنگام انتشار منوها' };
    }
  };

  const clearAllBotSwitches = async () => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch('/api/bot/switches/clear-all', { method: 'POST' });
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok) {
      throw new Error('خطا در پاکسازی سوییچ‌ها در سرور');
    }
    setBotSwitches([]);
    localStorage.setItem('tg_shop_bot_switches', JSON.stringify([]));
  };

  const resetBotSwitches = async () => {
    lastConfigMutationAtRef.current = Date.now();
    const res = await fetch('/api/bot/switches/reset', { method: 'POST' });
    const data = await res.json().catch(() => null);
    lastConfigMutationAtRef.current = Date.now();
    if (!res.ok || !Array.isArray(data?.botSwitches)) {
      throw new Error(data?.error || 'خطا در بازگردانی سوییچ‌ها در سرور');
    }
    const unique = deduplicateSwitches(data.botSwitches);
    setBotSwitches(unique);
    localStorage.setItem('tg_shop_bot_switches', JSON.stringify(unique));
  };

  const quickRechargeInventory = async (data: {
    serviceId: string;
    planId?: string;
    serverId?: string;
    mode: 'bulk' | 'manual';
    quantity?: number;
    rawConfigs?: string;
    configsList?: string[];
    zipPackages?: ZipConfigPackage[];
    openVpnSubEntries?: OpenVpnSubEntry[];
    adminName?: string;
    isFreeTest?: boolean;
    isPremium?: boolean;
    testType?: 'wg' | 'dns' | 'ovpn' | 'both';
    useCustomDns?: boolean;
    customDns?: string;
    configsPerZip?: 5 | 6;
  }) => {
    try {
      const res = await fetch('/api/inventory/quick-recharge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await res.json();
      if (result.success) {
        if (data.useCustomDns !== undefined) {
          setSettings(prev => ({
            ...prev,
            useCustomWireguardDns: Boolean(data.useCustomDns),
            ...(result.customDnsApplied ? { customWireguardDns: result.customDnsApplied } : {})
          }));
        }
        // Refresh configs from server
        const cfgRes = await fetch('/api/configs');
        const cfgs = await cfgRes.json();
        if (Array.isArray(cfgs)) setConfigs(cfgs);
        return { success: true, addedCount: result.addedCount, customDnsApplied: result.customDnsApplied };
      }
      return { success: false, addedCount: 0, error: result.error };
    } catch (err: any) {
      return { success: false, addedCount: 0, error: err.message || 'خطا در ارتباط با سرور' };
    }
  };

  const purgeOrders = async (
    filterType: 'test_or_rejected' | 'test_only' | 'delivered_only' | 'rejected_only' | 'all' = 'test_or_rejected'
  ) => {
    lastOrdersMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/orders/purge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ filterType, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastOrdersMutationAtRef.current = Date.now();
      if (data && data.success) {
        setOrders(prev => {
          const next = prev.filter(o => {
            const isTest = o.id.startsWith('ord_test_') || String(o.orderNumber).startsWith('TEST-') || (o as any).serviceId === 'srv_free_test' || (o.productName && o.productName.includes('تست'));
            const isRejected = o.status === 'REJECTED' || (o as any).status === 'rejected' || o.status === 'FAILED' || o.status === 'CANCELLED' || o.status === 'SOFT_DELETED' || (o as any).status === 'deleted';
            const isDelivered = o.status === 'PAID_COMPLETED' && !o.waitingForInventory;
            if (filterType === 'all') return false;
            if (filterType === 'test_only') return !isTest;
            if (filterType === 'delivered_only') return !isDelivered;
            if (filterType === 'rejected_only') return !isRejected;
            return !isTest && !isRejected;
          });
          localStorage.setItem('tg_shop_orders', JSON.stringify(next));
          return next;
        });
        fetchAccounting();
        refreshWalletData();
        return { success: true, purgedCount: data.purgedCount || 0, message: data.message };
      }
      return { success: false, purgedCount: 0, message: data?.error || 'خطا در پاکسازی سفارشات' };
    } catch (err: any) {
      return { success: false, purgedCount: 0, message: err?.message || 'خطا در اتصال به سرور' };
    }
  };


  const resetUsersFreeTestLimit = async (params: {
    targetMode: 'single' | 'selected' | 'all';
    userIds?: number[];
    services: 'wg' | 'dns' | 'ovpn' | 'both' | 'all' | Array<'wg' | 'dns' | 'ovpn'>;
  }) => {
    try {
      const res = await fetch('/api/users/reset-free-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...params, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (res.ok && data && data.success) {
        if (Array.isArray(data.users)) {
          const mapped = data.users.map(mapBackendUserToUser);
          setUsers(mapped);
          localStorage.setItem('tg_shop_users', JSON.stringify(mapped));
        }
        return {
          success: true,
          resetCount: data.resetCount || 0,
          wgResetCount: data.wgResetCount || 0,
          dnsResetCount: data.dnsResetCount || 0,
          ovpnResetCount: data.ovpnResetCount || 0
        };
      }
      return {
        success: false,
        resetCount: 0,
        wgResetCount: 0,
        dnsResetCount: 0,
        ovpnResetCount: 0,
        error: data?.error || 'خطا در رفع محدودیت تست رایگان'
      };
    } catch (err: any) {
      return {
        success: false,
        resetCount: 0,
        wgResetCount: 0,
        dnsResetCount: 0,
        ovpnResetCount: 0,
        error: err?.message || 'خطا در ارتباط با سرور'
      };
    }
  };

  const syncUserSubscription = async (userId: number, subId: string) => {
    try {
      const res = await fetch(`/api/subscriptions/${encodeURIComponent(String(userId))}/${encodeURIComponent(subId)}/sync`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        if (data.user) {
          const mappedUser = mapBackendUserToUser(data.user);
          setUsers((prev) => {
            const next = prev.map((u) => (u.id === mappedUser.id ? mappedUser : u));
            localStorage.setItem('tg_shop_users', JSON.stringify(next));
            return next;
          });
        }
        return { success: true, subscription: data.subscription };
      }
      return { success: false, error: data?.error || 'خطا در همگام‌سازی اشتراک با پنل OpenVPN' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const rechargeUserSubscription = async (
    userId: number,
    subId: string,
    payload: {
      planId?: string;
      trafficGB?: number;
      trafficTotalMB?: number;
      isUnlimited?: boolean;
      durationDays?: number;
      resetUsage?: boolean;
      adminName?: string;
    }
  ) => {
    try {
      const res = await fetch(`/api/subscriptions/${encodeURIComponent(String(userId))}/${encodeURIComponent(subId)}/recharge`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, adminName: payload.adminName || 'مدیر سیستم' })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        if (data.user) {
          const mappedUser = mapBackendUserToUser(data.user);
          setUsers((prev) => {
            const next = prev.map((u) => (u.id === mappedUser.id ? mappedUser : u));
            localStorage.setItem('tg_shop_users', JSON.stringify(next));
            return next;
          });
        }
        return { success: true, subscription: data.subscription };
      }
      return { success: false, error: data?.error || 'خطا در شارژ مجدد اشتراک OpenVPN' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const updateAbuseSettings = async (updates: Partial<AbuseProtectionSettings>) => {
    try {
      const res = await fetch('/api/abuse-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...updates, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (data?.abuseSettings) setAbuseSettings(data.abuseSettings);
    } catch {}
  };

  const updateSupportSettings = async (updates: Partial<SupportSettings>): Promise<boolean> => {
    const next = { ...supportSettings, ...updates };
    setSupportSettings(next);
    try {
      const res = await fetch('/api/support/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...next, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (res.ok && data?.success && data.settings) {
        setSupportSettings({
          ticketsEnabled: data.settings.ticketsEnabled !== false,
          orderChatEnabled: data.settings.orderChatEnabled !== false
        });
        return true;
      }
    } catch {}
    return false;
  };

  const purgeAllSupportChats = async (adminName = 'مدیر سیستم') => {
    try {
      const res = await fetch('/api/support/purge-all-chats', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName })
      });
      const data = await res.json();
      if (res.ok && data?.success) {
        setSupportTickets([]);
        setOrderChats([]);
        localStorage.setItem('tg_shop_support', JSON.stringify([]));
        await refreshOrderChats();
        return {
          success: true,
          ticketsCleared: Number(data.ticketsCleared || 0),
          orderChatsCleared: Number(data.orderChatsCleared || 0),
          notifiedUsers: Number(data.notifiedUsers || 0)
        };
      }
      return { success: false, error: data?.error || 'خطا در پاکسازی چت‌های کاربران' };
    } catch (err: any) {
      return { success: false, error: err?.message || 'خطا در ارتباط با سرور' };
    }
  };

  const updateSatisfactionSettings = async (updates: Partial<SatisfactionSettings>): Promise<boolean> => {
    const next = { ...satisfactionSettings, ...updates };
    setSatisfactionSettings(next);
    try {
      const res = await fetch('/api/satisfaction/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...next, adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      if (res.ok && data?.success && data.settings) {
        setSatisfactionSettings({
          allowTextWithPhoto: data.settings.allowTextWithPhoto !== false
        });
        return true;
      }
    } catch {}
    return false;
  };

  const updateUserStatus = async (userId: number, status: 'active' | 'restricted' | 'banned', reason?: string) => {
    lastUsersMutationAtRef.current = Date.now();
    const res = await fetch(`/api/users/${userId}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status, reason, adminName: 'مدیر سیستم' })
    });
    const data = await res.json().catch(() => null);
    lastUsersMutationAtRef.current = Date.now();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'خطا در تغییر وضعیت کاربر در سرور');
    }
    setUsers((prev) => {
      const next = prev.map((u) => (u.id === userId ? { ...u, status, isBlocked: status === 'banned' } : u));
      localStorage.setItem('tg_shop_users', JSON.stringify(next));
      return next;
    });
  };

  const batchUpdateUsersStatus = async (userIds: number[], status: 'active' | 'restricted' | 'banned', reason?: string) => {
    lastUsersMutationAtRef.current = Date.now();
    const res = await fetch('/api/users/batch-status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userIds, status, reason, adminName: 'مدیر سیستم' })
    });
    const data = await res.json().catch(() => null);
    lastUsersMutationAtRef.current = Date.now();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'خطا در تغییر گروهی وضعیت کاربران در سرور');
    }
    setUsers((prev) => {
      const next = prev.map((u) => (userIds.includes(u.id) ? { ...u, status, isBlocked: status === 'banned' } : u));
      localStorage.setItem('tg_shop_users', JSON.stringify(next));
      return next;
    });
  };

  const sendUserWarning = async (userId: number, message: string) => {
    lastUsersMutationAtRef.current = Date.now();
    const res = await fetch(`/api/users/${userId}/warn`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, adminName: 'مدیر سیستم' })
    });
    const data = await res.json().catch(() => null);
    lastUsersMutationAtRef.current = Date.now();
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'خطا در ارسال هشدار به کاربر');
    }
    setUsers((prev) => {
      const next = prev.map((u) =>
        u.id === userId ? { ...u, abuseWarningSent: true, abuseWarningAt: new Date().toISOString() } : u
      );
      localStorage.setItem('tg_shop_users', JSON.stringify(next));
      return next;
    });
  };

  const deleteUserAccount = async (userId: number): Promise<boolean> => {
    lastUsersMutationAtRef.current = Date.now();
    try {
      const res = await fetch(`/api/users/${userId}?adminName=مدیر+سیستم`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      lastUsersMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        setUsers((prev) => {
          const next = prev.filter((u) => u.id !== userId);
          localStorage.setItem('tg_shop_users', JSON.stringify(next));
          return next;
        });
        return true;
      }
      return false;
    } catch (e) {
      console.warn('Error deleting user account:', e);
      return false;
    }
  };

  const batchDeleteUserAccounts = async (userIds: number[]): Promise<number> => {
    lastUsersMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/users/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userIds, adminName: 'مدیر سیستم' })
      });
      const data = await res.json().catch(() => null);
      lastUsersMutationAtRef.current = Date.now();
      if (res.ok && data?.success) {
        setUsers((prev) => {
          const next = prev.filter((u) => !userIds.includes(u.id));
          localStorage.setItem('tg_shop_users', JSON.stringify(next));
          return next;
        });
        return data.count || userIds.length;
      }
      return 0;
    } catch (e) {
      console.warn('Error batch deleting users:', e);
      return 0;
    }
  };

  const purgeTestUsers = async (): Promise<number> => {
    lastUsersMutationAtRef.current = Date.now();
    try {
      const res = await fetch('/api/users/purge-test-users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'مدیر سیستم' })
      });
      const data = await res.json();
      lastUsersMutationAtRef.current = Date.now();
      if (data.success) {
        const testIds = new Set([1234567, 987654321, 998877661, 776655441]);
        setUsers(prev => prev.filter(u => !testIds.has(u.id) && !u.username?.toLowerCase().includes('test') && !u.firstName?.includes('آزمایشی')));
        return data.count || 0;
      }
    } catch (e) {
      console.warn('Error purging test users:', e);
    }
    return 0;
  };

  const deleteConfigsBatch = async (ids: string[]) => {
    try {
      await fetch('/api/configs/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids, adminName: 'مدیر سیستم' })
      });
    } catch {}
    setConfigs(prev => prev.filter(c => !ids.includes(c.id)));
  };

  const clearAllConfigs = async (category: 'all' | 'free_test' | 'paid' | 'premium' = 'all', serviceId?: string) => {
    try {
      await fetch('/api/configs/clear-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ category, serviceId, adminName: 'مدیر سیستم' })
      });
    } catch {}
    setConfigs(prev => prev.filter(c => {
      if (serviceId && serviceId !== 'all' && (c.serviceId === serviceId || c.productId === serviceId)) return false;
      if (!serviceId || serviceId === 'all') {
        if (category === 'all') return false;
        if (category === 'premium' && Boolean(c.isPremium)) return false;
        if (category === 'free_test' && c.isFreeTest && !c.isPremium) return false;
        if (category === 'paid' && !c.isFreeTest && !c.isPremium) return false;
      }
      return true;
    }));
  };

  const refreshConfigs = async () => {
    try {
      const res = await fetch('/api/configs');
      const data = await res.json();
      if (Array.isArray(data)) {
        setConfigs(data);
      }
    } catch {}
  };

  const fixConfigFiltering = async (id: string): Promise<{ success: boolean; message?: string }> => {
    try {
      const res = await fetch(`/api/configs/${id}/fix-filtering`, { method: 'POST' });
      const data = await res.json();
      if (data && data.success) {
        if (data.config) {
          setConfigs(prev => prev.map(c => c.id === id ? { ...c, ...data.config } : c));
        }
        return { success: true, message: data.message };
      }
      return { success: false, message: data?.error || 'خطا در رفع فیلترینگ کانفیگ' };
    } catch (err: any) {
      return { success: false, message: err.message };
    }
  };

  const batchFixFiltering = async (): Promise<{ success: boolean; fixedCount: number; message?: string }> => {
    try {
      const res = await fetch('/api/configs/batch-fix-filtering', { method: 'POST' });
      const data = await res.json();
      if (data && data.success) {
        await refreshConfigs();
        return { success: true, fixedCount: data.fixedCount || 0, message: data.message };
      }
      return { success: false, fixedCount: 0, message: data?.error || 'خطا در رفع فیلترینگ گروهی' };
    } catch (err: any) {
      return { success: false, fixedCount: 0, message: err.message };
    }
  };

  const updateConfigItem = async (id: string, updates: Partial<ConfigItem>): Promise<boolean> => {
    try {
      const res = await fetch(`/api/configs/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      const data = await res.json();
      if (data && data.success) {
        setConfigs(prev => prev.map(c => c.id === id ? { ...c, ...updates, ...(data.config || {}) } : c));
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  // Visual Bot Builder & Workflow Engine functions
  const createWorkflow = async (data: Partial<BotWorkflow>): Promise<BotWorkflow> => {
    const res = await fetch('/api/workflow/workflows', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const resData = await res.json().catch(() => null);
    if (!res.ok || !resData?.success || !resData?.workflow) {
      throw new Error(resData?.error || 'خطا در ایجاد گردش کار در سرور');
    }
    setWorkflows((prev) => {
      const next = [resData.workflow, ...prev];
      localStorage.setItem('tg_shop_workflows', JSON.stringify(next));
      return next;
    });
    setActiveWorkflow(resData.workflow);
    return resData.workflow;
  };

  const saveWorkflow = async (id: string, updates: Partial<BotWorkflow>) => {
    const res = await fetch(`/api/workflow/workflows/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates)
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || data?.success === false) {
      throw new Error(data?.error || 'خطا در ذخیره گردش کار در سرور');
    }
    const nextUpdated = data?.workflow || null;
    setWorkflows((prev) => {
      const next = prev.map((w) =>
        w.id === id ? (nextUpdated || { ...w, ...updates, updatedAt: new Date().toISOString() }) : w
      );
      localStorage.setItem('tg_shop_workflows', JSON.stringify(next));
      return next;
    });
    if (activeWorkflow?.id === id) {
      setActiveWorkflow((prev) =>
        prev ? (nextUpdated || { ...prev, ...updates, updatedAt: new Date().toISOString() }) : null
      );
    }
  };

  const deleteWorkflow = async (id: string) => {
    try {
      const res = await fetch(`/api/workflow/workflows/${encodeURIComponent(id)}`, { method: 'DELETE' });
      const data = await res.json().catch(() => null);
      if (!res.ok || data?.success === false) {
        return { success: false, message: data?.error || 'خطا در حذف گردش کار در سرور' };
      }
    } catch (err: any) {
      return { success: false, message: err?.message || 'خطا در ارتباط با سرور' };
    }
    setWorkflows((prev) => {
      const next = prev.filter((w) => w.id !== id);
      localStorage.setItem('tg_shop_workflows', JSON.stringify(next));
      if (activeWorkflow?.id === id) {
        setActiveWorkflow(next[0] || null);
      }
      return next;
    });
    return { success: true };
  };

  const duplicateWorkflow = async (id: string): Promise<BotWorkflow> => {
    const res = await fetch(`/api/workflow/workflows/${encodeURIComponent(id)}/duplicate`, { method: 'POST' });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.workflow) {
      throw new Error(data?.error || 'خطا در کپی گردش کار');
    }
    setWorkflows((prev) => {
      const next = [data.workflow, ...prev];
      localStorage.setItem('tg_shop_workflows', JSON.stringify(next));
      return next;
    });
    setActiveWorkflow(data.workflow);
    return data.workflow;
  };

  const deployWorkflow = async (id: string, changelog?: string) => {
    try {
      const res = await fetch(`/api/workflow/workflows/${encodeURIComponent(id)}/deploy`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ changelog })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.success && data?.workflow) {
        setWorkflows((prev) => {
          const next = prev.map((w) => (w.id === id ? data.workflow : w));
          localStorage.setItem('tg_shop_workflows', JSON.stringify(next));
          return next;
        });
        if (activeWorkflow?.id === id) setActiveWorkflow(data.workflow);
        return { success: true, issues: data.issues || [], version: data.version };
      }
      return { success: false, issues: data?.issues || [{ type: 'error', message: data?.error || 'خطا در انتشار گردش کار' }] };
    } catch (err: any) {
      return { success: false, issues: [{ type: 'error', message: err.message || 'خطا در ارتباط' }] };
    }
  };

  const rollbackWorkflow = async (id: string, versionId: string) => {
    const res = await fetch(`/api/workflow/workflows/${encodeURIComponent(id)}/rollback/${encodeURIComponent(versionId)}`, {
      method: 'POST'
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.success || !data?.workflow) {
      throw new Error(data?.error || 'خطا در بازگردانی نسخه گردش کار');
    }
    setWorkflows((prev) => {
      const next = prev.map((w) => (w.id === id ? data.workflow : w));
      localStorage.setItem('tg_shop_workflows', JSON.stringify(next));
      return next;
    });
    if (activeWorkflow?.id === id) setActiveWorkflow(data.workflow);
  };

  const validateWorkflow = async (wf: BotWorkflow) => {
    try {
      const res = await fetch('/api/workflow/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workflow: wf })
      });
      return await res.json();
    } catch {
      return { isValid: true, issues: [] };
    }
  };

  const fetchWorkflowVersions = async (wfId: string): Promise<BotWorkflowVersion[]> => {
    try {
      const res = await fetch(`/api/workflow/versions/${wfId}`);
      const data = await res.json();
      if (Array.isArray(data)) return data;
    } catch {}
    return [];
  };

  const exportWorkflow = (wfId: string) => {
    const wf = workflows.find(w => w.id === wfId);
    if (!wf) return;
    const blob = new Blob([JSON.stringify(wf, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `workflow_${wf.id}.json`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  const importWorkflow = async (jsonData: any): Promise<BotWorkflow> => {
    try {
      const res = await fetch('/api/workflow/import', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ importedData: jsonData })
      });
      const data = await res.json();
      if (data.success && data.workflow) {
        setWorkflows(prev => [data.workflow, ...prev]);
        setActiveWorkflow(data.workflow);
        return data.workflow;
      }
    } catch {}
    throw new Error('خطا در وارد کردن فایل');
  };

  const refreshWorkflowLogs = async () => {
    try {
      const res = await fetch('/api/workflow/logs');
      const data = await res.json();
      if (Array.isArray(data)) setWorkflowLogs(data);
    } catch {}
  };

  const simulateWorkflowStep = async (params: {
    workflowId: string;
    currentNodeId?: string;
    targetNodeId?: string;
    buttonId?: string;
    formData?: Record<string, any>;
    userContext?: any;
  }) => {
    try {
      const res = await fetch('/api/workflow/simulate-step', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(params)
      });
      return await res.json();
    } catch (err: any) {
      return { error: err.message };
    }
  };

  useEffect(() => {
    localStorage.setItem('tg_shop_bot_switches', JSON.stringify(botSwitches));
  }, [botSwitches]);

  useEffect(() => {
    localStorage.setItem('tg_shop_workflows', JSON.stringify(workflows));
  }, [workflows]);

  return (
    <StoreContext.Provider
      value={{
        settings,
        updateSettings,
        products,
        addProduct,
        updateProduct,
        deleteProduct,
        setProductStatus,
        adjustServicePrices,
        restoreServicePrices,
        toggleProductView,
        toggleStoreOpen,
        togglePremiumPromoEnabled,
        toggleAutoReplenishOnZero,
        runAutoReplenishEmptyPools,
        refreshServices,
        refreshBotSwitches,
        markConfigEditingActive,
        users,
        walletTransactions,
        walletTopupRequests,
        refreshWalletData,
        adjustUserWallet,
        reviewWalletTopup,
        registerUser,
        updateUserWallet,
        toggleUserBlock,
        updateUserStatus,
        batchUpdateUsersStatus,
        deleteUserAccount,
        batchDeleteUserAccounts,
        purgeTestUsers,
        sendUserWarning,
        abuseSettings,
        updateAbuseSettings,
        supportSettings,
        updateSupportSettings,
        purgeAllSupportChats,
        satisfactionSettings,
        updateSatisfactionSettings,
        orders,
        createOrderFromUser,
        approveOrder,
        rejectOrder,
        modifyOrderAmount,
        softDeleteOrder,
        deleteOrder,
        bulkDeleteOrders,
        deleteOrderReceipts,
        updateOrder,
        configs,
        addConfigsBulk,
        generateBulkConfigsAndCharge,
        toggleConfig,
        deleteConfig,
        deleteConfigsBatch,
        clearAllConfigs,
        fixConfigFiltering,
        batchFixFiltering,
        updateConfigItem,
        refreshConfigs,
        inspectZipPackage,
        extractZipConfig,
        financialRecords,
        accountingData,
        fetchAccounting,
        fetchSalesReport,
        updateRevenueCalculationPercent,
        closeAccountingMonth,
        updateOrderPaymentAmount,
        addManualRevenue,
        deleteManualRevenue,
        clearAllManualRevenues,
        resetAllRevenue,
        setManualRevenueTarget,
        updateBotToken,
        auditLogs,
        feedbacks,
        addFeedback,
        updateFeedbackStatus,
        deleteFeedback,
        discounts,
        refreshDiscounts,
        createDiscount,
        toggleDiscountActive,
        sendDiscountToTelegram,
        broadcastDiscountToTelegram,
        resendDiscountMissed,
        addDiscount,
        deleteDiscount,
        referralSettings,
        referralEligibleServices,
        referralTransactions,
        referralValidPairs,
        referralGiftOrders,
        refreshReferrals,
        updateReferralSettings,
        adjustUserReferralPoints,
        supportTickets,
        replySupportTicket,
        orderChats,
        orderChatCustomers,
        sendOrderChatMessage,
        markOrderChatRead,
        deleteOrderChatThread,
        refreshOrderChats,
        botGuideTexts,
        refreshBotGuideTexts,
        updateBotGuideText,
        resetBotGuideText,
        currencyDisplay,
        setCurrencyDisplay,
        resetAllData,

        // Servers & Bot Operations
        servers,
        addServer,
        updateServer,
        toggleServer,
        deleteServer,
        botStatus,
        testBotToken,
        saveBotToken,
        startBot,
        stopBot,
        restartBot,
        refreshBotStatus,
        switchBotMode,

        // Panel Builder exports
        panelSections,
        panelSwitches,
        panelAuditLogs,
        addSection,
        updateSection,
        deleteSection,
        reorderSections,
        moveSection,
        toggleSectionVisibility,
        toggleSectionEnabled,
        addSwitch,
        updateSwitch,
        deleteSwitch,
        toggleSwitchValue,
        getSwitchValue,
        resetPanelStructure,
        importPanelStructure,

        // Bot Switches Builder
        botSwitches,
        addBotSwitch,
        updateBotSwitch,
        deleteBotSwitch,
        toggleBotSwitch,
        batchToggleBotSwitches,
        duplicateBotSwitch,
        moveBotSwitch,
        reorderBotSwitches,
        publishBotSwitches,
        clearAllBotSwitches,
        resetBotSwitches,

        // Quick Inventory Recharge & Operations
        quickRechargeInventory,
        purgeOrders,
        resetUsersFreeTestLimit,
        syncUserSubscription,
        rechargeUserSubscription,
        updateFreeTestOpenVpnConfig,
        getOpenVpnSubscriptions,
        updateFreeTestControls,
        updateChannelSettings,
        testChannelConnection,

        // Visual Bot Builder & Workflow Engine
        workflows,
        activeWorkflow,
        setActiveWorkflow,
        createWorkflow,
        saveWorkflow,
        deleteWorkflow,
        duplicateWorkflow,
        deployWorkflow,
        rollbackWorkflow,
        validateWorkflow,
        fetchWorkflowVersions,
        exportWorkflow,
        importWorkflow,
        workflowLogs,
        refreshWorkflowLogs,
        simulateWorkflowStep
      }}
    >
      {children}
    </StoreContext.Provider>
  );
};

export const useStore = () => {
  const context = useContext(StoreContext);
  if (!context) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
};
