import React, { useState, useEffect } from 'react';
import {
  ClipboardList,
  CheckCircle,
  XCircle,
  Eye,
  Edit3,
  Trash2,
  Filter,
  Search,
  AlertTriangle,
  FileText,
  DollarSign,
  PlusCircle,
  ExternalLink,
  ShieldAlert,
  ArrowUpDown,
  RefreshCw,
  Package,
  CheckSquare,
  Square,
  KeyRound,
  Copy,
  Download,
  Bell,
  ZoomIn,
  ZoomOut,
  RotateCw,
  Clock,
  ChevronRight,
  ChevronLeft,
  Gift,
  CreditCard,
  Users,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  Layers,
  MessageSquare,
  Link2,
  Wallet,
  History,
  FileCheck,
  AtSign,
  Radio,
  MapPin,
  Tag
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency, formatNumber } from '../utils/currency';
import { OrderStatus, Order, WalletTopupRequest, User } from '../types';
import { resolveMediaUrl } from '../utils/media';
import { SendDiscountModal } from './SendDiscountModal';
import { getUserPurchaseMilestone, getUserAssignedDiscounts } from '../utils/purchaseMilestones';

interface OrderManagementProps {
  onOpenOrderChat?: (userId: number) => void;
  initialSubMenu?: 'ORDERS' | 'RECEIPTS' | 'WALLET_TOPUP';
}

export const OrderManagement: React.FC<OrderManagementProps> = ({ onOpenOrderChat, initialSubMenu }) => {
  const {
    settings,
    orders,
    users,
    discounts,
    walletTransactions,
    walletTopupRequests,
    approveOrder,
    rejectOrder,
    deleteOrder,
    bulkDeleteOrders,
    deleteOrderReceipts,
    updateOrder,
    createOrderFromUser,
    adjustUserWallet,
    reviewWalletTopup,
    refreshWalletData,
    currencyDisplay,
    products,
    purgeOrders,
    sendUserWarning
  } = useStore();

  // Sub-menu inside Orders & Receipts: Orders | Receipts | Wallet Top-Up
  const [activeOrderSubMenu, setActiveOrderSubMenu] = useState<'ORDERS' | 'RECEIPTS' | 'WALLET_TOPUP'>(initialSubMenu || 'ORDERS');
  useEffect(() => {
    if (initialSubMenu) {
      setActiveOrderSubMenu(initialSubMenu);
    }
  }, [initialSubMenu]);
  const pendingReceiptsCount = orders.filter(
    (o) =>
      o.status === 'PENDING_APPROVAL' &&
      !o.isFreeTest &&
      o.productId !== 'srv_free_test' &&
      !String(o.orderNumber || '').startsWith('TEST-')
  ).length;
  const pendingWalletTopupsCount = walletTopupRequests.filter((r) => r.status === 'PENDING').length;

  // Purge test / rejected orders state
  const [purgeLoading, setPurgeLoading] = useState(false);
  const [purgeNotice, setPurgeNotice] = useState<string | null>(null);
  const [confirmPurgeOpen, setConfirmPurgeOpen] = useState(false);

  // Free Test vs Paid Subscription Independent Switch & Filter
  const [isFreeTestSwitchIsolated, setIsFreeTestSwitchIsolated] = useState<boolean>(true);
  const [orderCategoryFilter, setOrderCategoryFilter] = useState<'PAID_ONLY' | 'FREE_TEST_ONLY' | 'ALL'>('PAID_ONLY');

  // Config Inspection & Abuse Warning states (Requirement 6)
  const [configModalOrder, setConfigModalOrder] = useState<Order | null>(null);
  const [copyConfigSuccess, setCopyConfigSuccess] = useState(false);
  const [warnOrderUser, setWarnOrderUser] = useState<Order | null>(null);
  const [orderWarnText, setOrderWarnText] = useState('');
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const handleDownloadOrderConfig = (order: Order) => {
    const zipDelivered = order.deliveredConfigs?.find((d) => d.isZipPackage && d.zipBase64);
    if (zipDelivered && zipDelivered.zipBase64) {
      const binStr = atob(zipDelivered.zipBase64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const zipBlob = new Blob([bytes], { type: 'application/zip' });
      const zipUrl = URL.createObjectURL(zipBlob);
      const zipLink = document.createElement('a');
      zipLink.href = zipUrl;
      zipLink.download = zipDelivered.zipFilename || `Order_${order.orderNumber}.zip`;
      zipLink.style.display = 'none';
      document.body.appendChild(zipLink);
      zipLink.click();
      document.body.removeChild(zipLink);
      setTimeout(() => URL.revokeObjectURL(zipUrl), 15000);
      return;
    }

    if (!order.deliveredConfig) return;
    const isWg = order.productName.toLowerCase().includes('wireguard') ||
                 order.productName.toLowerCase().includes('amnezia') ||
                 order.productId === 'srv_wireguard' ||
                 order.productId === 'srv_wireguard_volume' ||
                 order.productId === 'srv_wg_dns' ||
                 order.productId === 'srv_amneziawg' ||
                 order.deliveredConfig.includes('[Interface]');

    let fileName: string;
    if (isWg) {
      if (order.deliveredConfigs?.[0]?.confFilename) {
        fileName = order.deliveredConfigs[0].confFilename;
      } else {
        const brands = ['LastCircle', 'LastPing', 'CirclePing', 'CircleNet', 'LastPro', 'KingPing', 'SpeedCircle', 'TurboCircle', 'CircleGamer', 'FastCircle'];
        const brand = brands[Math.floor(Math.random() * brands.length)];
        const s = (((order as any).serverName as string) || order.productName || '').toLowerCase();
        let country = 'DE';
        if (s.includes('turkey') || s.includes('ترکیه') || s.includes('tr')) country = 'TR';
        else if (s.includes('india') || s.includes('هند') || s.includes('in')) country = 'IN';
        else if (s.includes('netherland') || s.includes('هلند') || s.includes('nl')) country = 'NL';
        else if (s.includes('finland') || s.includes('فنلاند') || s.includes('fi')) country = 'FI';
        else if (s.includes('france') || s.includes('فرانسه') || s.includes('fr')) country = 'FR';
        else if (s.includes('england') || s.includes('uk') || s.includes('انگلیس')) country = 'UK';
        else if (s.includes('usa') || s.includes('us') || s.includes('آمریکا')) country = 'US';
        else if (s.includes('uae') || s.includes('امارات')) country = 'AE';

        fileName = `${brand}_${country}_1.conf`;
      }
    } else if (order.productId === 'srv_openvpn' || order.productName.toLowerCase().includes('openvpn')) {
      const hasRawProfile = /^\s*(?:client\b|dev\s+tun\b)/mi.test(order.deliveredConfig) || /<ca>/i.test(order.deliveredConfig);
      const baseOvpnName = order.deliveredConfigs?.[0]?.gasslightUsername || order.gasslightUsername;
      fileName = order.deliveredConfigs?.[0]?.confFilename
        || (baseOvpnName ? `${baseOvpnName}.${hasRawProfile ? 'ovpn' : 'txt'}` : (hasRawProfile ? `OpenVPN_${order.orderNumber}.ovpn` : `OpenVPN_${order.orderNumber}.txt`));
    } else {
      fileName = `DNS_${order.orderNumber}.txt`;
    }

    const blob = new Blob([order.deliveredConfig], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = fileName;
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  const handleCopyOrderConfig = (configText: string) => {
    navigator.clipboard.writeText(configText);
    setCopyConfigSuccess(true);
    setTimeout(() => setCopyConfigSuccess(false), 2500);
  };

  const openOrderWarnModal = (order: Order) => {
    setWarnOrderUser(order);
    setOrderWarnText(
      `⚠️ **اخطار سوءاستفاده از سرویس:**\n\nمشترک گرامی ${order.userFullName}،\nدر خصوص اشتراک سفارش #${order.orderNumber} (${order.productName}) فعالیت نامتعارف یا نقض قوانین استفاده ثبت شده است.\nلطفاً نسبت به بررسی دستگاه و قطع اتصالات مشکوک اقدام فرمایید؛ در صورت تکرار، سرویس مسدود خواهد شد.`
    );
  };

  const handleSendOrderUserWarning = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!warnOrderUser || !orderWarnText.trim()) return;
    await sendUserWarning(warnOrderUser.userId, orderWarnText.trim());
    setWarnOrderUser(null);
    setOrderWarnText('');
    setStatusNotice(`پیام اخطار سوءاستفاده با موفقیت به تلگرام خریدار سفارش #${warnOrderUser.orderNumber} ارسال گردید.`);
    setTimeout(() => setStatusNotice(null), 4000);
  };

  const isFreeTestOrder = (o: Order): boolean => {
    if (o.isPremiumOrder) return false;
    return Boolean(
      o.isFreeTest ||
      o.productId === 'srv_free_test' ||
      (o as any).serviceId === 'srv_free_test' ||
      o.serviceType === 'free_test' ||
      o.id?.startsWith('ord_test_') ||
      String(o.orderNumber || '').startsWith('TEST-') ||
      (Number(o.finalPriceToman) === 0 && (o.productName?.includes('تست') || o.productName?.includes('رایگان')))
    );
  };

  const activeNonDeletedOrders = orders.filter((o) => o.status !== 'SOFT_DELETED');
  const paidOrders = activeNonDeletedOrders.filter((o) => !isFreeTestOrder(o));
  const freeTestOrders = activeNonDeletedOrders.filter((o) => isFreeTestOrder(o));

  const paidUserIdSet = new Set(
    paidOrders.filter((o) => o.status === 'PAID_COMPLETED' || o.status === 'PENDING_APPROVAL').map((o) => String(o.userId))
  );
  const paidBuyerOnlySet = new Set(
    paidOrders.filter((o) => o.status === 'PAID_COMPLETED').map((o) => String(o.userId))
  );
  const freeTestUserIdSet = new Set(freeTestOrders.map((o) => String(o.userId)));
  const convertedFreeTestUsersCount = Array.from(freeTestUserIdSet).filter((uid) => paidBuyerOnlySet.has(uid)).length;

  const categoryScopedOrders = orders.filter((o) => {
    if (o.status === 'SOFT_DELETED' && statusFilter !== 'SOFT_DELETED') return false;
    if (!isFreeTestSwitchIsolated || orderCategoryFilter === 'ALL') return true;
    const isFree = isFreeTestOrder(o);
    return orderCategoryFilter === 'FREE_TEST_ONLY' ? isFree : !isFree;
  });

  const testOrRejectedCount = orders.filter(
    (o) =>
      isFreeTestOrder(o) ||
      o.status === 'REJECTED' ||
      (o as any).status === 'rejected'
  ).length;

  const handlePurgeTestAndRejected = async () => {
    setConfirmPurgeOpen(false);
    setPurgeLoading(true);
    const res = await purgeOrders('test_or_rejected');
    setPurgeLoading(false);
    if (res.success) {
      setPurgeNotice(`🧹 تعداد ${res.purgedCount} سفارش تستی و رد شده با موفقیت از سیستم پاکسازی شدند.`);
    } else {
      setPurgeNotice(`⚠️ ${res.message || 'خطا در پاکسازی'}`);
    }
    setTimeout(() => setPurgeNotice(null), 5000);
  };

  // Filters & Search
  const [statusFilter, setStatusFilter] = useState<
    'ALL' | 'NEW_ORDERS' | 'APPROVED_ORDERS' | 'DELIVERED_ORDERS' | 'REJECTED_ORDERS' | OrderStatus
  >('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [receiptsTabFilter, setReceiptsTabFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');

  // Overpayment Approval & Reject Modals
  const [approvingOrder, setApprovingOrder] = useState<Order | null>(null);
  const [approvingDepositedAmount, setApprovingDepositedAmount] = useState<string>('');
  const [approvingLoading, setApprovingLoading] = useState(false);
  const [approvingError, setApprovingError] = useState<string | null>(null);
  const [rejectingOrder, setRejectingOrder] = useState<Order | null>(null);
  const [rejectOrderReason, setRejectOrderReason] = useState('فیش نامعتبر یا عدم احراز واریزی');
  const [discountModalTarget, setDiscountModalTarget] = useState<{
    user: User;
    milestone: 1 | 2 | null;
  } | null>(null);

  // Safe Cleanup Confirmation Modal
  const [cleanupActionModal, setCleanupActionModal] = useState<{
    mode: 'delivered_only' | 'rejected_only' | 'delete_receipts_only' | 'delete_receipts_and_orders';
    title: string;
    description: string;
    count: number;
    targetOrderIds?: string[];
  } | null>(null);
  const [cleanupLoading, setCleanupLoading] = useState(false);

  // Wallet Top-Up Review & Manual Charge States
  const [walletTopupFilter, setWalletTopupFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [walletSearchQuery, setWalletSearchQuery] = useState('');
  const [approvingTopup, setApprovingTopup] = useState<WalletTopupRequest | null>(null);
  const [topupApproveAmount, setTopupApproveAmount] = useState<string>('');
  const [topupProcessing, setTopupProcessing] = useState(false);
  const [rejectingTopup, setRejectingTopup] = useState<WalletTopupRequest | null>(null);
  const [topupRejectReason, setTopupRejectReason] = useState('فیش نامعتبر یا مغایرت در مبلغ واریزی');

  const [isManualWalletModalOpen, setIsManualWalletModalOpen] = useState(false);
  const [manualWalletUserId, setManualWalletUserId] = useState<string>('');
  const [manualWalletSearch, setManualWalletSearch] = useState<string>('');
  const [manualWalletAction, setManualWalletAction] = useState<'credit' | 'debit'>('credit');
  const [manualWalletAmount, setManualWalletAmount] = useState<string>('');
  const [manualWalletDesc, setManualWalletDesc] = useState<string>('');
  const [manualWalletError, setManualWalletError] = useState<string | null>(null);
  const [manualWalletLoading, setManualWalletLoading] = useState(false);

  // Bulk Selection State
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [isBulkDeleteModalOpen, setIsBulkDeleteModalOpen] = useState(false);
  const [bulkDeleteReason, setBulkDeleteReason] = useState('');
  const [bulkPermanentDelete, setBulkPermanentDelete] = useState(true);

  // Single Action Modals
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [receiptGallery, setReceiptGallery] = useState<{ images: string[]; activeIndex: number; orderNumber: string } | null>(null);
  const [receiptZoom, setReceiptZoom] = useState(1);
  const [receiptRotation, setReceiptRotation] = useState(0);
  const [viewingOrder, setViewingOrder] = useState<Order | null>(null);

  const openReceiptGallery = (order: Order) => {
    const list = order.receiptImages && order.receiptImages.length > 0
      ? order.receiptImages
      : order.receiptImage
      ? [order.receiptImage]
      : [];
    if (list.length === 0) return;
    setReceiptZoom(1);
    setReceiptRotation(0);
    setReceiptGallery({
      images: list,
      activeIndex: 0,
      orderNumber: String(order.orderNumber)
    });
  };

  // Edit Modal State
  const [editingOrder, setEditingOrder] = useState<Order | null>(null);
  const [editStatus, setEditStatus] = useState<OrderStatus>('PAID_COMPLETED');
  const [editFinalPrice, setEditFinalPrice] = useState<number>(0);
  const [editDiscount, setEditDiscount] = useState<number>(0);
  const [editConfig, setEditConfig] = useState<string>('');
  const [editAdminNote, setEditAdminNote] = useState<string>('');

  // Single Delete Modal State
  const [deletingOrder, setDeletingOrder] = useState<Order | null>(null);
  const [deleteReason, setDeleteReason] = useState('');
  const [permanentDelete, setPermanentDelete] = useState(true);

  // Create Manual Order Modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newOrderUserId, setNewOrderUserId] = useState<string>('');
  const [newOrderUserName, setNewOrderUserName] = useState<string>('');
  const [newOrderProductId, setNewOrderProductId] = useState<string>(products[0]?.id || '');
  const [newOrderStatus, setNewOrderStatus] = useState<OrderStatus>('PENDING_APPROVAL');
  const [newOrderPayment, setNewOrderPayment] = useState<'CARD_TO_CARD' | 'WALLET' | 'DIRECT'>('CARD_TO_CARD');

  const isOrderDelivered = (o: Order) => o.status === 'PAID_COMPLETED' && !o.waitingForInventory;
  const isOrderRejected = (o: Order) =>
    o.status === 'REJECTED' || o.status === 'FAILED' || o.status === 'CANCELLED';
  const isOrderNew = (o: Order) =>
    o.status === 'PENDING_PAYMENT' || o.status === 'PENDING_APPROVAL' || Boolean(o.waitingForInventory);
  const isOrderApproved = (o: Order) =>
    o.status === 'PAID_COMPLETED' || Boolean(o.waitingForInventory);

  // Filter orders (respects independent Free Test vs Paid switch + status filter + search)
  const filteredOrders = orders.filter((o) => {
    if (o.status === 'SOFT_DELETED' && statusFilter !== 'SOFT_DELETED') return false;
    if (isFreeTestSwitchIsolated && orderCategoryFilter !== 'ALL') {
      const isFree = isFreeTestOrder(o);
      if (orderCategoryFilter === 'FREE_TEST_ONLY' && !isFree) return false;
      if (orderCategoryFilter === 'PAID_ONLY' && isFree) return false;
    }
    if (statusFilter === 'NEW_ORDERS') {
      if (!isOrderNew(o)) return false;
    } else if (statusFilter === 'APPROVED_ORDERS') {
      if (!isOrderApproved(o)) return false;
    } else if (statusFilter === 'DELIVERED_ORDERS') {
      if (!isOrderDelivered(o)) return false;
    } else if (statusFilter === 'REJECTED_ORDERS') {
      if (!isOrderRejected(o)) return false;
    } else if (statusFilter === ('WAITING_INVENTORY' as any)) {
      if (!o.waitingForInventory && o.status !== ('WAITING_INVENTORY' as any)) return false;
    } else {
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase().trim();
      const matchName = (o.userFullName || (o as any).customerName || '').toLowerCase().includes(q);
      const matchNum = String(o.orderNumber).includes(q);
      const matchProd = (o.productName || (o as any).serviceName || '').toLowerCase().includes(q);
      const matchUserId = String(o.userId || (o as any).telegramId || '').includes(q);
      const matchUsername = (o.userUsername || (o as any).customerUsername || '').toLowerCase().includes(q);
      const matchDiscount = (o.discountCode || '').toLowerCase().includes(q);
      const matchConfig = (o.deliveredConfig || '').toLowerCase().includes(q);
      const matchServer = ((o as any).serverName || '').toLowerCase().includes(q);
      if (!matchName && !matchNum && !matchProd && !matchUserId && !matchUsername && !matchDiscount && !matchConfig && !matchServer) return false;
    }
    return true;
  });

  // Bulk selection handlers
  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedOrderIds(filteredOrders.map((o) => o.id));
    } else {
      setSelectedOrderIds([]);
    }
  };

  const handleToggleSelectOrder = (orderId: string) => {
    setSelectedOrderIds((prev) =>
      prev.includes(orderId) ? prev.filter((id) => id !== orderId) : [...prev, orderId]
    );
  };

  const isAllSelected =
    filteredOrders.length > 0 && selectedOrderIds.length === filteredOrders.length;
  const isPartiallySelected =
    selectedOrderIds.length > 0 && selectedOrderIds.length < filteredOrders.length;

  // Single Delete Submit
  const handleConfirmSingleDelete = () => {
    if (!deletingOrder) return;
    deleteOrder(deletingOrder.id, deleteReason || 'حذف با تأیید مدیر', true, 'مدیر سیستم');
    setSelectedOrderIds((prev) => prev.filter((id) => id !== deletingOrder.id));
    setDeletingOrder(null);
    setDeleteReason('');
  };

  // Bulk Delete Submit
  const handleConfirmBulkDelete = () => {
    if (selectedOrderIds.length === 0) return;
    bulkDeleteOrders(
      selectedOrderIds,
      bulkDeleteReason || `حذف گروهی ${selectedOrderIds.length} سفارش توسط مدیر`,
      true,
      'مدیر سیستم'
    );
    setSelectedOrderIds([]);
    setIsBulkDeleteModalOpen(false);
    setBulkDeleteReason('');
  };

  // Open Edit Modal
  const openEditModal = (order: Order) => {
    setEditingOrder(order);
    setEditStatus(order.status);
    setEditFinalPrice(order.finalPriceToman);
    setEditDiscount(order.discountToman);
    setEditConfig(order.deliveredConfig || '');
    setEditAdminNote(order.adminNote || '');
  };

  // Save Edit Order
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingOrder) return;

    updateOrder(
      editingOrder.id,
      {
        status: editStatus,
        finalPriceToman: Number(editFinalPrice),
        discountToman: Number(editDiscount),
        deliveredConfig: editConfig,
        adminNote: editAdminNote
      },
      'مدیر سیستم'
    );

    setEditingOrder(null);
  };

  // Create manual order submit
  const handleCreateOrder = (e: React.FormEvent) => {
    e.preventDefault();
    const product = products.find((p) => p.id === newOrderProductId) || products[0];
    if (!product) return;

    createOrderFromUser({
      userId: Number(newOrderUserId) || Math.floor(100000000 + Math.random() * 900000000),
      userFullName: newOrderUserName || 'مشتری مستقیم',
      productId: product.id,
      productName: product.name,
      originalPriceToman: product.priceToman,
      discountToman: 0,
      paymentMethod: newOrderPayment,
      status: newOrderStatus
    });

    setIsCreateModalOpen(false);
    setNewOrderUserId('');
    setNewOrderUserName('');
  };

  const getStatusBadge = (status: OrderStatus, order?: Order) => {
    if (order?.waitingForInventory || status === ('WAITING_INVENTORY' as any)) {
      return (
        <span className="px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[11px] font-semibold whitespace-nowrap flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-400" />
          <span>در انتظار شارژ مخزن</span>
        </span>
      );
    }
    switch (status) {
      case 'PENDING_APPROVAL':
        return (
          <span className="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[11px] font-semibold whitespace-nowrap">
            ⏳ بررسی فیش بانکی
          </span>
        );
      case 'PENDING_PAYMENT':
        return (
          <span className="px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[11px] font-semibold whitespace-nowrap">
            🕒 در انتظار پرداخت
          </span>
        );
      case 'PAID_COMPLETED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[11px] font-semibold whitespace-nowrap">
            ✓ پرداخت و تحویل شد
          </span>
        );
      case 'NOT_DELIVERED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-orange-500/10 text-orange-400 border border-orange-500/20 text-[11px] font-semibold whitespace-nowrap">
            ⚠️ پرداخت شده / عدم تحویل
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[11px] font-semibold whitespace-nowrap">
            ✕ رد شده
          </span>
        );
      case 'FAILED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-red-950 text-red-400 border border-red-800 text-[11px] font-semibold whitespace-nowrap">
            ⛔ ناموفق
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[11px] font-semibold whitespace-nowrap">
            🚫 لغو شده
          </span>
        );
      case 'SOFT_DELETED':
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-500 border border-slate-700 text-[11px] font-semibold whitespace-nowrap">
            🗑 بایگانی حسابداری
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 text-xs">
            {status}
          </span>
        );
    }
  };

  const getOrderCustomerMeta = (order: Order) => {
    const customerUser = users.find((u) => Number(u.id) === Number(order.userId));
    const rawUsername = String(
      order.userUsername || (order as any).customerUsername || customerUser?.username || ''
    )
      .trim()
      .replace(/^@/, '');
    const channelTitle = String(settings?.forcedChannelTitle || '').trim();
    const channelUsername = String(
      settings?.forcedChannelUsername || settings?.channelUsername || ''
    )
      .trim()
      .replace(/^@/, '');
    const channelLabel =
      channelTitle || (channelUsername ? `@${channelUsername}` : '') || 'تنظیم نشده';
    const deliveredLocations =
      order.selectedLocations && order.selectedLocations.length > 0
        ? order.selectedLocations.join('، ')
        : order.serverName ||
          (order.items && order.items.length > 0
            ? order.items
                .map((it) => it.serverName)
                .filter(Boolean)
                .join('، ')
            : '') ||
          (order.deliveredConfigs && order.deliveredConfigs.length > 0
            ? order.deliveredConfigs
                .map((dc) => dc.serverName)
                .filter(Boolean)
                .join('، ')
            : '');
    const hasDeliveredConfig = Boolean(
      order.deliveredConfig ||
        (order.deliveredConfigs && order.deliveredConfigs.length > 0) ||
        order.giftDnsData ||
        order.giftOpenVpnData ||
        order.giftOpenVpnInfo?.subscriptionUrl
    );
    const targetUser: User = customerUser || {
      id: Number(order.userId),
      firstName: order.userFullName || 'کاربر',
      username: rawUsername || undefined,
      isRegistered: true,
      walletBalanceToman: 0,
      isBlocked: false,
      totalOrdersCount: 1,
      successfulOrdersCount: 0,
      totalSpentToman: 0,
      registeredAt: order.createdAt || new Date().toISOString(),
      lastActiveAt: order.createdAt || new Date().toISOString()
    };
    const milestone = getUserPurchaseMilestone(orders, targetUser);
    const assignedDiscounts = getUserAssignedDiscounts(discounts, Number(order.userId));
    return {
      customerUser,
      targetUser,
      milestone,
      assignedDiscounts,
      rawUsername,
      channelTitle,
      channelUsername,
      channelLabel,
      isChannelVerified: Boolean(customerUser?.isChannelMemberVerified),
      deliveredLocations,
      hasDeliveredConfig
    };
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <ClipboardList className="w-5 h-5 text-blue-400" />
            مدیریت جامع سفارش‌ها ({orders.length} سفارش ثبت شده)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            مشاهده، جستجو، ویرایش وضعیت، حذف تکی و حذف چندگانه تمام سفارش‌ها (موفق، معلق، لغوشده و ناموفق) با رعایت موازین حسابداری
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Purge Test & Rejected Orders button */}
          {!confirmPurgeOpen ? (
            <button
              onClick={() => setConfirmPurgeOpen(true)}
              disabled={purgeLoading}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-rose-400 hover:text-rose-300 border border-rose-500/30 text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer"
              title="حذف کلیه سفارش‌های تستی، آزمایشی و سفارش‌های با وضعیت رد شده جهت خلوت شدن لیست"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>پاکسازی سفارشات تستی و رد شده {testOrRejectedCount > 0 ? `(${testOrRejectedCount})` : ''}</span>
            </button>
          ) : (
            <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 px-2.5 py-1 rounded-xl text-xs">
              <span className="text-rose-200 font-semibold">پاکسازی شود؟</span>
              <button
                onClick={handlePurgeTestAndRejected}
                className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                بله
              </button>
              <button
                onClick={() => setConfirmPurgeOpen(false)}
                className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              >
                لغو
              </button>
            </div>
          )}

          <button
            onClick={() => setIsCreateModalOpen(true)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-blue-600/20 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>ثبت سفارش دستی جدید</span>
          </button>
        </div>
      </div>

      {/* Purge Notification */}
      {purgeNotice && (
        <div className="p-3.5 rounded-xl bg-slate-900 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{purgeNotice}</span>
        </div>
      )}

      {/* Status Notice — fixed floating so errors & updates are always visible regardless of scroll */}
      {statusNotice && (() => {
        const isErr = statusNotice.trim().startsWith('⚠️') || statusNotice.trim().startsWith('⛔');
        return (
          <div
            className={`fixed bottom-5 left-5 z-[60] max-w-md p-3.5 rounded-xl border text-xs flex items-center justify-between gap-3 shadow-2xl animate-fadeIn ${
              isErr
                ? 'bg-rose-950/95 border-rose-500/60 text-rose-200'
                : 'bg-slate-900/95 border-emerald-500/50 text-emerald-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {isErr ? (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              ) : (
                <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
              )}
              <span>{statusNotice}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusNotice(null)}
              className="text-slate-400 hover:text-white shrink-0 cursor-pointer"
            >
              ✕
            </button>
          </div>
        );
      })()}

      {/* Priority Pending Notifications: Priority 1 = Service Order Receipts, Priority 2 = Wallet Top-Up */}
      {(pendingReceiptsCount > 0 || pendingWalletTopupsCount > 0) && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-3.5 space-y-2.5">
          {pendingReceiptsCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800 last:border-b-0 last:pb-0">
              <div className="flex items-center gap-2 text-xs">
                <Bell className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-bold text-amber-300">اولویت ۱ — سفارش‌ها و فیش‌های در انتظار بررسی:</span>
                <span className="font-mono font-bold text-white tabular-nums">{pendingReceiptsCount} مورد</span>
              </div>
              <button
                type="button"
                onClick={() => setActiveOrderSubMenu('RECEIPTS')}
                className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
              >
                بررسی فیش‌های سفارش
              </button>
            </div>
          )}

          {pendingWalletTopupsCount > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs">
                <Wallet className="w-4 h-4 text-rose-400 shrink-0" />
                <span className="font-bold text-rose-300">اولویت ۲ — درخواست‌های شارژ کیف پول در انتظار بررسی:</span>
                <span className="font-mono font-bold text-white tabular-nums">{pendingWalletTopupsCount} مورد</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setActiveOrderSubMenu('WALLET_TOPUP');
                  refreshWalletData();
                }}
                className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold cursor-pointer"
              >
                بررسی شارژ کیف پول
              </button>
            </div>
          )}
        </div>
      )}

      {/* Sub-Menu Tabs: 1. سفارش‌ها | 2. بررسی فیش‌ها | 3. شارژ کیف پول */}
      <div className="bg-slate-900/95 p-2 rounded-2xl border border-slate-800 flex flex-wrap items-center gap-2 shadow-sm">
        <button
          type="button"
          onClick={() => setActiveOrderSubMenu('ORDERS')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeOrderSubMenu === 'ORDERS'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <ClipboardList className="w-4 h-4" />
          <span>سفارش‌ها</span>
          <span className="px-1.5 py-0.5 rounded-full bg-slate-950/50 text-[10px] font-mono tabular-nums">
            {activeNonDeletedOrders.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveOrderSubMenu('RECEIPTS')}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeOrderSubMenu === 'RECEIPTS'
              ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/20'
              : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <FileCheck className="w-4 h-4" />
          <span>بررسی فیش‌ها</span>
          {pendingReceiptsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-amber-500 text-slate-950 text-[10px] font-bold tabular-nums">
              {pendingReceiptsCount}
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveOrderSubMenu('WALLET_TOPUP');
            refreshWalletData();
          }}
          className={`flex-1 sm:flex-none px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
            activeOrderSubMenu === 'WALLET_TOPUP'
              ? 'bg-amber-600 text-white shadow-md shadow-amber-600/20'
              : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Wallet className="w-4 h-4" />
          <span>شارژ کیف پول</span>
          {pendingWalletTopupsCount > 0 && (
            <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold tabular-nums">
              {pendingWalletTopupsCount}
            </span>
          )}
        </button>
      </div>

      {activeOrderSubMenu === 'RECEIPTS' ? (
        (() => {
          const receiptOrders = orders
            .filter((o) => {
              if (o.status === 'SOFT_DELETED') return false;
              const hasImgs = Boolean((o.receiptImages && o.receiptImages.length > 0) || o.receiptImage);
              if (!hasImgs && o.status !== 'PENDING_APPROVAL') return false;
              if (receiptsTabFilter === 'PENDING' && o.status !== 'PENDING_APPROVAL') return false;
              if (receiptsTabFilter === 'APPROVED' && o.status !== 'PAID_COMPLETED') return false;
              if (receiptsTabFilter === 'REJECTED' && o.status !== 'REJECTED') return false;
              if (searchQuery.trim()) {
                const q = searchQuery.toLowerCase().trim();
                const hit =
                  (o.userFullName || '').toLowerCase().includes(q) ||
                  String(o.orderNumber).includes(q) ||
                  String(o.userId).includes(q) ||
                  (o.productName || '').toLowerCase().includes(q);
                if (!hit) return false;
              }
              return true;
            })
            .sort((a, b) => {
              if (a.status === 'PENDING_APPROVAL' && b.status !== 'PENDING_APPROVAL') return -1;
              if (a.status !== 'PENDING_APPROVAL' && b.status === 'PENDING_APPROVAL') return 1;
              return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });

          return (
            <div className="space-y-4">
              <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-slate-400 font-semibold flex items-center gap-1">
                    <FileCheck className="w-4 h-4 text-indigo-400" /> صف بررسی فیش‌های سفارش:
                  </span>
                  {(['PENDING', 'ALL', 'APPROVED', 'REJECTED'] as const).map((tabKey) => {
                    const labelMap = {
                      PENDING: `در انتظار بررسی (${pendingReceiptsCount})`,
                      ALL: 'همه فیش‌ها',
                      APPROVED: 'تأییدشده',
                      REJECTED: 'ردشده'
                    };
                    return (
                      <button
                        key={tabKey}
                        type="button"
                        onClick={() => setReceiptsTabFilter(tabKey)}
                        className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                          receiptsTabFilter === tabKey
                            ? 'bg-indigo-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {labelMap[tabKey]}
                      </button>
                    );
                  })}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="جستجو در فیش‌ها..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pr-8 pl-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {selectedOrderIds.length > 0 && (
                <div className="bg-indigo-950/60 border border-indigo-700/60 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-200">
                  <div className="flex items-center gap-2">
                    <CheckSquare className="w-4 h-4 text-indigo-400" />
                    <span className="font-bold text-white font-mono">{selectedOrderIds.length}</span>
                    <span>فیش / سفارش انتخاب شده است</span>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => setSelectedOrderIds([])}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                    >
                      لغو انتخاب
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCleanupActionModal({
                          mode: 'delete_receipts_only',
                          title: `حذف تصویر ${selectedOrderIds.length} فیش انتخاب‌شده`,
                          description:
                            'فقط تصاویر فیش بانکی این سفارش‌ها حذف می‌شوند؛ سفارش‌ها، حسابداری و موجودی کیف پول دست‌نخورده باقی می‌مانند.',
                          count: selectedOrderIds.length
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                    >
                      حذف فقط فیش‌های انتخاب‌شده
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setCleanupActionModal({
                          mode: 'delete_receipts_and_orders',
                          title: `حذف همزمان فیش و ${selectedOrderIds.length} سفارش`,
                          description:
                            'فیش‌ها و سفارش‌های انتخاب‌شده از لیست پاک می‌شوند، اما گزارش‌های حسابداری، درآمد کل، موجودی کیف پول و تراکنش‌های کیف پول کاملاً حفظ خواهند شد.',
                          count: selectedOrderIds.length
                        })
                      }
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                    >
                      حذف همزمان فیش + سفارش‌ها
                    </button>
                  </div>
                </div>
              )}

              {receiptOrders.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-xs">
                  فیش بانکی مطابقی در این وضعیت یافت نشد.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {receiptOrders.map((order) => {
                    const imgs =
                      order.receiptImages && order.receiptImages.length > 0
                        ? order.receiptImages
                        : order.receiptImage
                        ? [order.receiptImage]
                        : [];
                    const isChecked = selectedOrderIds.includes(order.id);
                    const meta = getOrderCustomerMeta(order);
                    return (
                      <div
                        key={order.id}
                        className={`bg-slate-900 border rounded-2xl p-4 space-y-3 transition ${
                          isChecked ? 'border-indigo-500 ring-1 ring-indigo-500/40' : 'border-slate-800'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => handleToggleSelectOrder(order.id)}
                              className="w-4 h-4 rounded text-indigo-600 bg-slate-800 border-slate-700 cursor-pointer"
                            />
                            <div>
                              <div className="text-xs font-bold text-white font-mono">سفارش #{order.orderNumber}</div>
                              <div className="text-[11px] text-slate-200 font-semibold mt-0.5">{order.userFullName}</div>
                              <div className="text-[10px] text-slate-400 font-mono flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-0.5">
                                <span>ID: {order.userId}</span>
                                {meta.rawUsername && (
                                  <span className="text-blue-400" dir="ltr">@{meta.rawUsername}</span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                                  کیف پول: {Number(meta.customerUser?.walletBalanceToman || 0).toLocaleString('fa-IR')} ت
                                </span>
                                {meta.milestone && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                                    {meta.milestone === 1 ? 'خرید اول' : 'خرید دوم'}
                                  </span>
                                )}
                                {meta.assignedDiscounts.length > 0 && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-mono">
                                    کد: {meta.assignedDiscounts[0].code}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                          {getStatusBadge(order.status, order)}
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-400">سرویس سفارش‌شده:</span>
                            <span className="text-slate-200 font-semibold text-left">{order.productName}</span>
                          </div>
                          {meta.deliveredLocations && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-400">سرور / لوکیشن:</span>
                              <span className="text-cyan-300 font-mono text-[10px] text-left">{meta.deliveredLocations}</span>
                            </div>
                          )}
                          {(meta.channelTitle || meta.channelUsername) && (
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-slate-400">کانال:</span>
                              <span className="text-[10px] flex items-center gap-1">
                                <span className="text-slate-300">{meta.channelLabel}</span>
                                <span className={meta.isChannelVerified ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                                  {meta.isChannelVerified ? '(عضو تاییدشده ✓)' : '(تایید نشده)'}
                                </span>
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">مبلغ سفارش:</span>
                            <div className="text-left font-mono">
                              <span className="text-white font-bold tabular-nums">
                                {formatCurrency(order.finalPriceToman, currencyDisplay)}
                              </span>
                              {order.discountCode && (
                                <span className="mr-1.5 text-[10px] text-emerald-400">
                                  ({order.discountCode} - {order.discountPercent || 0}%)
                                </span>
                              )}
                            </div>
                          </div>
                          {meta.hasDeliveredConfig && (
                            <div className="flex items-center justify-between pt-1 border-t border-slate-800/80 text-emerald-300">
                              <span>وضعیت تحویل:</span>
                              <span className="font-bold text-[10px]">
                                ✓ کانفیگ تحویل شد{order.gasslightUsername ? ` (${order.gasslightUsername})` : ''}
                              </span>
                            </div>
                          )}
                          {(order.surplusCreditedToman || 0) > 0 && (
                            <div className="flex items-center justify-between text-emerald-300 font-semibold pt-1 border-t border-slate-800">
                              <span>مازاد منتقل‌شده به کیف پول:</span>
                              <span className="font-mono">
                                +{Number(order.surplusCreditedToman || 0).toLocaleString('fa-IR')} تومان
                              </span>
                            </div>
                          )}
                        </div>

                        {imgs.length > 0 ? (
                          <div
                            onClick={() => openReceiptGallery(order)}
                            className="relative h-36 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 cursor-pointer group"
                          >
                            <img
                              src={resolveMediaUrl(imgs[0])}
                              alt={`فیش سفارش ${order.orderNumber}`}
                              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-white">
                              🔍 بزرگ‌نمایی ({imgs.length} تصویر)
                            </div>
                          </div>
                        ) : (
                          <div className="h-24 rounded-xl bg-slate-950/50 border border-dashed border-slate-800 flex items-center justify-center text-[11px] text-slate-500">
                            بدون تصویر فیش
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-1.5 pt-1">
                          {order.status === 'PENDING_APPROVAL' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setApprovingError(null);
                                  setApprovingOrder(order);
                                  setApprovingDepositedAmount(String(order.finalPriceToman || 0));
                                }}
                                className="flex-1 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>تأیید و محاسبه مازاد</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingOrder(order);
                                  setRejectOrderReason('فیش نامعتبر یا عدم احراز واریزی');
                                }}
                                className="py-2 px-2.5 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 text-[11px] font-bold cursor-pointer"
                              >
                                رد فیش
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setViewingOrder(order)}
                            title="مشاهده جزئیات کامل (آیدی تلگرام، کانال، سرویس و کانفیگ)"
                            className="py-2 px-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-400" />
                            <span>مشخصات</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenOrderChat?.(Number(order.userId))}
                            title="چت آنلاین مستقیم با کاربر درباره این فیش/سفارش"
                            className="py-2 px-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>چت</span>
                          </button>
                          {meta.milestone && (
                            <button
                              type="button"
                              onClick={() =>
                                setDiscountModalTarget({ user: meta.targetUser, milestone: meta.milestone })
                              }
                              title="ثبت و ارسال کد تخفیف یکبار مصرف در تلگرام"
                              className="py-2 px-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                            >
                              <Tag className="w-3.5 h-3.5" />
                              <span>کد تخفیف</span>
                            </button>
                          )}
                          {meta.hasDeliveredConfig && (
                            <button
                              type="button"
                              onClick={() => setConfigModalOrder(order)}
                              title="مشاهده، کپی و دانلود کانفیگ تحویل‌شده"
                              className="p-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/30 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                          )}
                          {imgs.length > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCleanupActionModal({
                                  mode: 'delete_receipts_only',
                                  title: `حذف فیش سفارش #${order.orderNumber}`,
                                  description:
                                    'می‌توانید فقط تصویر فیش را حذف کنید یا فیش را همراه با کارت سفارش به‌طور کامل از صف انتظار خارج نمایید. حسابداری و کیف پول دست‌نخورده می‌مانند.',
                                  count: 1,
                                  targetOrderIds: [order.id]
                                });
                              }}
                              className="min-h-[36px] py-2 px-3 rounded-xl bg-slate-800 hover:bg-amber-950/60 active:bg-amber-900/50 text-amber-300 border border-amber-500/35 text-[11px] font-semibold cursor-pointer touch-manipulation"
                              title="حذف فیش یا حذف کامل فیش + کارت از صف"
                            >
                              حذف فیش
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeletingOrder(order)}
                            className="p-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 cursor-pointer"
                            title="حذف سفارش (بدون تغییر در حسابداری و کیف پول)"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })()
      ) : activeOrderSubMenu === 'WALLET_TOPUP' ? (
        (() => {
          const totalWalletBalanceAllUsers = users.reduce(
            (acc, u) => acc + Number(u.walletBalanceToman || 0),
            0
          );
          const filteredTopups = walletTopupRequests.filter((req) => {
            if (walletTopupFilter !== 'ALL' && req.status !== walletTopupFilter) return false;
            if (walletSearchQuery.trim()) {
              const q = walletSearchQuery.toLowerCase().trim();
              const hit =
                (req.customerName || '').toLowerCase().includes(q) ||
                String(req.telegramId).includes(q) ||
                String(req.requestNumber).includes(q);
              if (!hit) return false;
            }
            return true;
          });
          const filteredWalletTxs = walletTransactions.filter((tx) => {
            if (!walletSearchQuery.trim()) return true;
            const q = walletSearchQuery.toLowerCase().trim();
            return (
              String(tx.telegramId).includes(q) ||
              (tx.description || '').toLowerCase().includes(q) ||
              (tx.performedBy || '').toLowerCase().includes(q)
            );
          });

          const getTxLabel = (type: string) => {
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
            <div className="space-y-5">
              {/* Wallet Top-Up Header & Metrics */}
              <div className="bg-slate-900/95 border border-slate-800 rounded-2xl p-4 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-white flex items-center gap-2">
                      <Wallet className="w-5 h-5 text-amber-400" />
                      <span>بخش مستقل شارژ کیف پول کاربران</span>
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-1">
                      بررسی فیش‌های شارژ کیف پول کاملاً مستقل از صف سفارش‌ها است؛ تأیید فیش شارژ فقط موجودی کیف پول را افزایش می‌دهد و هیچ سفارش معلقی را تأیید نمی‌کند.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => refreshWalletData()}
                      className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs flex items-center gap-1.5 cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>بروزرسانی</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setManualWalletUserId(users[0] ? String(users[0].id) : '');
                        setManualWalletSearch('');
                        setManualWalletAction('credit');
                        setManualWalletAmount('');
                        setManualWalletDesc('');
                        setManualWalletError(null);
                        setIsManualWalletModalOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md shadow-amber-600/20"
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>افزایش / کاهش دستی کیف پول کاربر</span>
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-slate-400 text-[11px]">مجموع موجودی کیف پول کل کاربران</div>
                    <div className="text-base font-black text-emerald-400 font-mono mt-1">
                      {formatCurrency(totalWalletBalanceAllUsers, currencyDisplay)}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-slate-400 text-[11px]">درخواست‌های شارژ در انتظار بررسی</div>
                    <div className="text-base font-black text-amber-400 font-mono mt-1">
                      {pendingWalletTopupsCount} درخواست
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    <div className="text-slate-400 text-[11px]">کل تراکنش‌های ثبت‌شده کیف پول</div>
                    <div className="text-base font-black text-cyan-400 font-mono mt-1">
                      {walletTransactions.length} تراکنش
                    </div>
                  </div>
                </div>
              </div>

              {/* Filter & Search Bar */}
              <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2 flex-wrap">
                  {(['PENDING', 'ALL', 'APPROVED', 'REJECTED'] as const).map((st) => {
                    const labels = {
                      PENDING: `در انتظار تأیید (${pendingWalletTopupsCount})`,
                      ALL: `همه (${walletTopupRequests.length})`,
                      APPROVED: 'تأییدشده',
                      REJECTED: 'ردشده'
                    };
                    return (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setWalletTopupFilter(st)}
                        className={`px-3 py-1.5 rounded-lg font-bold transition cursor-pointer ${
                          walletTopupFilter === st
                            ? 'bg-amber-600 text-white'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        {labels[st]}
                      </button>
                    );
                  })}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="جستجو نام، شناسه تلگرام، شماره درخواست..."
                    value={walletSearchQuery}
                    onChange={(e) => setWalletSearchQuery(e.target.value)}
                    className="w-full pr-8 pl-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>
              </div>

              {/* Top-Up Requests List */}
              {filteredTopups.length === 0 ? (
                <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center text-xs text-slate-500">
                  درخواست شارژ کیف پولی در این بخش وجود ندارد.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {filteredTopups.map((req) => {
                    const targetUser = users.find((u) => Number(u.id) === Number(req.telegramId));
                    const createdFa = new Date(req.createdAt).toLocaleString('fa-IR', {
                      timeZone: 'Asia/Tehran',
                      year: 'numeric',
                      month: '2-digit',
                      day: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    });
                    return (
                      <div key={req.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <div className="font-mono font-bold text-amber-300">درخواست #{req.requestNumber}</div>
                            <div className="font-bold text-white mt-0.5">{req.customerName}</div>
                            <div className="text-[10px] text-slate-400 font-mono">
                              ID: {req.telegramId}
                            </div>
                          </div>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                              req.status === 'PENDING'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                : req.status === 'APPROVED'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                            }`}
                          >
                            {req.status === 'PENDING'
                              ? '⏳ در انتظار بررسی'
                              : req.status === 'APPROVED'
                              ? '✓ شارژ انجام شد'
                              : '✕ رد شده'}
                          </span>
                        </div>

                        <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1 text-[11px]">
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">مبلغ درخواستی شارژ:</span>
                            <span className="font-mono font-black text-white">
                              {Number(req.requestedAmountToman || 0).toLocaleString('fa-IR')} تومان
                            </span>
                          </div>
                          {req.approvedAmountToman !== undefined && (
                            <div className="flex items-center justify-between text-emerald-300">
                              <span>مبلغ واریزی تأییدشده:</span>
                              <span className="font-mono font-bold">
                                {Number(req.approvedAmountToman).toLocaleString('fa-IR')} تومان
                              </span>
                            </div>
                          )}
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">موجودی فعلی کاربر:</span>
                            <span className="font-mono text-cyan-300">
                              {Number(targetUser?.walletBalanceToman || 0).toLocaleString('fa-IR')} تومان
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-[10px] text-slate-500">
                            <span>زمان ثبت:</span>
                            <span className="font-mono">{createdFa}</span>
                          </div>
                          {req.rejectionReason && (
                            <div className="text-[10px] text-rose-300 pt-1 border-t border-slate-800">
                              علت رد: {req.rejectionReason}
                            </div>
                          )}
                        </div>

                        {req.receiptImage && (
                          <div
                            onClick={() => {
                              setReceiptZoom(1);
                              setReceiptRotation(0);
                              setReceiptGallery({
                                images: [req.receiptImage!],
                                activeIndex: 0,
                                orderNumber: req.requestNumber
                              });
                            }}
                            className="relative h-32 rounded-xl overflow-hidden bg-slate-950 border border-slate-800 cursor-pointer group"
                          >
                            <img
                              src={resolveMediaUrl(req.receiptImage)}
                              alt={`فیش شارژ ${req.requestNumber}`}
                              className="w-full h-full object-contain group-hover:scale-105 transition-transform"
                            />
                            <div className="absolute bottom-2 left-2 px-2 py-0.5 rounded bg-black/70 text-[10px] text-white">
                              🔍 مشاهده فیش
                            </div>
                          </div>
                        )}

                        <div className="flex items-center gap-2 pt-1 flex-wrap">
                          {req.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setApprovingTopup(req);
                                  setTopupApproveAmount(String(req.requestedAmountToman || 0));
                                }}
                                className="flex-1 py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                <span>تأیید و شارژ کیف پول</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingTopup(req);
                                  setTopupRejectReason('فیش نامعتبر یا مغایرت در مبلغ واریزی');
                                }}
                                className="py-2 px-3 rounded-xl bg-rose-950 hover:bg-rose-900 text-rose-300 border border-rose-800 font-bold text-[11px] cursor-pointer"
                              >
                                رد درخواست
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => onOpenOrderChat?.(Number(req.telegramId))}
                            title="چت آنلاین مستقیم با کاربر درباره این درخواست شارژ کیف پول"
                            className="py-2 px-3 rounded-xl bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 border border-blue-500/30 font-bold text-[11px] flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span>چت با کاربر</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Global Wallet Transactions Ledger */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
                <h4 className="text-xs font-bold text-white flex items-center gap-2">
                  <History className="w-4 h-4 text-cyan-400" />
                  <span>تاریخچه کامل تراکنش‌های کیف پول کاربران ({filteredWalletTxs.length})</span>
                </h4>
                {filteredWalletTxs.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-500">تراکنشی ثبت نشده است.</div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-right text-xs">
                      <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-800">
                        <tr>
                          <th className="p-2.5">کاربر (ID)</th>
                          <th className="p-2.5">نوع تراکنش</th>
                          <th className="p-2.5">مبلغ</th>
                          <th className="p-2.5">توضیحات / جزئیات واریزی و سفارش</th>
                          <th className="p-2.5">تغییر موجودی</th>
                          <th className="p-2.5">تاریخ و ساعت</th>
                          <th className="p-2.5">ثبت‌کننده</th>
                          <th className="p-2.5">چت</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60">
                        {filteredWalletTxs.slice(0, 80).map((tx) => {
                          const u = users.find((usr) => Number(usr.id) === Number(tx.telegramId));
                          const isCredit = tx.direction === 'CREDIT';
                          const dt = new Date(tx.createdAt).toLocaleString('fa-IR', {
                            timeZone: 'Asia/Tehran',
                            year: 'numeric',
                            month: '2-digit',
                            day: '2-digit',
                            hour: '2-digit',
                            minute: '2-digit'
                          });
                          return (
                            <tr key={tx.id} className="hover:bg-slate-800/30">
                              <td className="p-2.5">
                                <div className="font-semibold text-white">{u ? u.firstName : 'کاربر'}</div>
                                <div className="text-[10px] font-mono text-slate-400">{tx.telegramId}</div>
                              </td>
                              <td className="p-2.5">
                                <span
                                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                    isCredit
                                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                      : 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                  }`}
                                >
                                  {getTxLabel(tx.type)}
                                </span>
                              </td>
                              <td className={`p-2.5 font-mono font-bold ${isCredit ? 'text-emerald-400' : 'text-rose-400'}`}>
                                {isCredit ? '+' : '-'}
                                {Number(tx.amountToman || 0).toLocaleString('fa-IR')} ت
                              </td>
                              <td className="p-2.5 text-slate-200 max-w-xs">
                                <div>{tx.description}</div>
                                {(tx.depositedAmountToman !== undefined || tx.orderAmountToman !== undefined) && (
                                  <div className="text-[10px] text-cyan-300 font-mono mt-0.5">
                                    واریزی: {Number(tx.depositedAmountToman || 0).toLocaleString('fa-IR')} | سفارش:{' '}
                                    {Number(tx.orderAmountToman || 0).toLocaleString('fa-IR')} | باقی‌مانده:{' '}
                                    {Number(tx.remainingSurplusToman || 0).toLocaleString('fa-IR')}
                                  </div>
                                )}
                              </td>
                              <td className="p-2.5 font-mono text-[11px] text-slate-300">
                                {Number(tx.balanceBeforeToman || 0).toLocaleString('fa-IR')} ⬅{' '}
                                {Number(tx.balanceAfterToman || 0).toLocaleString('fa-IR')} ت
                              </td>
                              <td className="p-2.5 font-mono text-[11px] text-slate-400">{dt}</td>
                              <td className="p-2.5 text-[11px] text-slate-400">{tx.performedBy}</td>
                              <td className="p-2.5">
                                <button
                                  type="button"
                                  onClick={() => onOpenOrderChat?.(Number(tx.telegramId))}
                                  title="چت آنلاین با کاربر"
                                  className="px-2 py-1 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                >
                                  <MessageSquare className="w-3 h-3" />
                                  <span>چت</span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          );
        })()
      ) : (
        <>
      {/* Independent Free Test vs Paid Subscription Switch & Segregation Panel */}
      <div className="bg-slate-900/95 p-4 rounded-2xl border border-slate-800 space-y-3.5 shadow-sm">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center shrink-0">
              <Gift className="w-5 h-5 text-purple-400" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-sm font-bold text-white">سوئیچ مستقل تفکیک تست رایگان و اشتراک‌های پولی</h3>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                  isFreeTestSwitchIsolated
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {isFreeTestSwitchIsolated ? 'تفکیک فعال (بدون تداخل با فیش‌های پولی)' : 'نمای ترکیبی'}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 mt-0.5">
                جداکردن کاربران دریافت‌کننده تست رایگان از خریداران اشتراک پولی و بررسی فیش‌های بانکی
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              const next = !isFreeTestSwitchIsolated;
              setIsFreeTestSwitchIsolated(next);
              if (next && orderCategoryFilter === 'ALL') {
                setOrderCategoryFilter('PAID_ONLY');
              } else if (!next) {
                setOrderCategoryFilter('ALL');
              }
            }}
            className={`px-3.5 py-2 rounded-xl border text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shrink-0 ${
              isFreeTestSwitchIsolated
                ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/40'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {isFreeTestSwitchIsolated ? (
              <ToggleRight className="w-6 h-6 text-emerald-400" />
            ) : (
              <ToggleLeft className="w-6 h-6 text-slate-500" />
            )}
            <span>{isFreeTestSwitchIsolated ? 'سوئیچ تفکیک تست رایگان: روشن' : 'سوئیچ تفکیک تست رایگان: خاموش'}</span>
          </button>
        </div>

        {/* Metrics & Category Filter Tabs */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <button
            type="button"
            onClick={() => {
              setIsFreeTestSwitchIsolated(true);
              setOrderCategoryFilter('PAID_ONLY');
              setSelectedOrderIds([]);
            }}
            className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
              isFreeTestSwitchIsolated && orderCategoryFilter === 'PAID_ONLY'
                ? 'bg-blue-600/15 border-blue-500/60 shadow-md shadow-blue-950/30'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <CreditCard className="w-4 h-4 text-blue-400" />
                خریداران اشتراک پولی و فیش‌ها
              </span>
              <span className="font-mono text-sm font-black text-blue-300">{paidOrders.length}</span>
            </div>
            <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
              <span>{paidBuyerOnlySet.size} خریدار قطعی ({paidUserIdSet.size} کاربر پولی)</span>
              {paidOrders.filter((o) => o.status === 'PENDING_APPROVAL').length > 0 && (
                <span className="text-amber-300 font-bold">
                  ⏳ {paidOrders.filter((o) => o.status === 'PENDING_APPROVAL').length} فیش در انتظار
                </span>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setIsFreeTestSwitchIsolated(true);
              setOrderCategoryFilter('FREE_TEST_ONLY');
              setStatusFilter('ALL');
              setSelectedOrderIds([]);
            }}
            className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
              isFreeTestSwitchIsolated && orderCategoryFilter === 'FREE_TEST_ONLY'
                ? 'bg-purple-600/15 border-purple-500/60 shadow-md shadow-purple-950/30'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Gift className="w-4 h-4 text-purple-400" />
                کاربران تست رایگان
              </span>
              <span className="font-mono text-sm font-black text-purple-300">{freeTestOrders.length}</span>
            </div>
            <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
              <span>{freeTestUserIdSet.size} کاربر تست گرفته</span>
              <span className="text-emerald-400 font-semibold">
                {convertedFreeTestUsersCount} تبدیل به خرید پولی
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => {
              setOrderCategoryFilter('ALL');
              setSelectedOrderIds([]);
            }}
            className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
              !isFreeTestSwitchIsolated || orderCategoryFilter === 'ALL'
                ? 'bg-slate-800/90 border-slate-600'
                : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-slate-300" />
                مشاهده همه سفارش‌ها با هم
              </span>
              <span className="font-mono text-sm font-black text-slate-200">{activeNonDeletedOrders.length}</span>
            </div>
            <div className="flex items-center justify-between mt-1.5 text-[11px] text-slate-400">
              <span>پولی: {paidOrders.length} | تست رایگان: {freeTestOrders.length}</span>
            </div>
          </button>
        </div>
      </div>

      {/* Filters & Search Toolbar */}
      <div className="bg-slate-900 p-4 rounded-xl border border-slate-800 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-slate-400 flex items-center gap-1">
              <Filter className="w-3.5 h-3.5" /> دسته‌بندی وضعیت:
            </span>
            <button
              onClick={() => setStatusFilter('ALL')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'ALL'
                  ? 'bg-blue-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              همه ({categoryScopedOrders.length})
            </button>
            <button
              onClick={() => setStatusFilter('NEW_ORDERS')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'NEW_ORDERS'
                  ? 'bg-amber-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              سفارش‌های جدید ({categoryScopedOrders.filter(isOrderNew).length})
            </button>
            <button
              onClick={() => setStatusFilter('APPROVED_ORDERS')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'APPROVED_ORDERS'
                  ? 'bg-teal-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              سفارش‌های تأییدشده ({categoryScopedOrders.filter(isOrderApproved).length})
            </button>
            <button
              onClick={() => setStatusFilter('DELIVERED_ORDERS')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'DELIVERED_ORDERS'
                  ? 'bg-emerald-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              سفارش‌های تحویل‌داده‌شده ({categoryScopedOrders.filter(isOrderDelivered).length})
            </button>
            <button
              onClick={() => setStatusFilter('REJECTED_ORDERS')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'REJECTED_ORDERS'
                  ? 'bg-rose-700 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              سفارش‌های ردشده ({categoryScopedOrders.filter(isOrderRejected).length})
            </button>
            <button
              onClick={() => setStatusFilter('PENDING_APPROVAL')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'PENDING_APPROVAL'
                  ? 'bg-indigo-600 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              بررسی فیش ({categoryScopedOrders.filter((o) => o.status === 'PENDING_APPROVAL').length})
            </button>
            <button
              onClick={() => setStatusFilter('WAITING_INVENTORY' as any)}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === ('WAITING_INVENTORY' as any)
                  ? 'bg-amber-600 text-white font-bold shadow-md shadow-amber-600/30'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              ⏳ در انتظار شارژ مخزن ({categoryScopedOrders.filter((o) => o.waitingForInventory || o.status === 'WAITING_INVENTORY').length})
            </button>
            <button
              onClick={() => setStatusFilter('PENDING_PAYMENT')}
              className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
                statusFilter === 'PENDING_PAYMENT'
                  ? 'bg-blue-700 text-white font-bold'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
              }`}
            >
              در انتظار پرداخت ({categoryScopedOrders.filter((o) => o.status === 'PENDING_PAYMENT').length})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="جستجوی شماره سفارش، نام، آیدی تلگرام یا کد تخفیف..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pr-8 pl-3 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Safe Cleanup Actions Row (Accounting & Wallets 100% Preserved) */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-800/80">
          <span className="text-[11px] text-slate-400">
            پاکسازی سریع لیست سفارش‌ها (گزارش حسابداری و موجودی کیف پول بدون تغییر می‌مانند):
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const deliveredCount = orders.filter(isOrderDelivered).length;
                setCleanupActionModal({
                  mode: 'delivered_only',
                  title: 'حذف تمام سفارش‌های تحویل‌داده‌شده',
                  description: `تعداد ${deliveredCount} سفارش تحویل‌داده‌شده از فهرست مدیریت حذف می‌شوند. اطلاعات حسابداری، درآمد کل، موجودی کیف پول و تراکنش‌های کاربران هیچ تغییری نخواهند کرد.`,
                  count: deliveredCount
                });
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-emerald-950/50 text-emerald-300 border border-emerald-500/30 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف تمام سفارش‌های تحویل‌داده‌شده ({orders.filter(isOrderDelivered).length})</span>
            </button>
            <button
              type="button"
              onClick={() => {
                const rejCount = orders.filter(isOrderRejected).length;
                setCleanupActionModal({
                  mode: 'rejected_only',
                  title: 'حذف تمام سفارش‌های ردشده',
                  description: `تعداد ${rejCount} سفارش ردشده/لغوشده/ناموفق از فهرست مدیریت حذف می‌شوند. اطلاعات حسابداری و کیف پول کاربران دست‌نخورده باقی می‌مانند.`,
                  count: rejCount
                });
              }}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/50 text-rose-300 border border-rose-500/30 font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف تمام سفارش‌های ردشده ({orders.filter(isOrderRejected).length})</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bulk Action Bar (when rows are selected) */}
      {selectedOrderIds.length > 0 && (
        <div className="bg-indigo-950/60 border border-indigo-700/60 p-3.5 rounded-xl flex flex-wrap items-center justify-between gap-2 text-xs text-indigo-200 animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            <span className="font-bold text-white font-mono">{selectedOrderIds.length}</span>
            <span>سفارش انتخاب شده است</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setSelectedOrderIds([])}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
            >
              لغو انتخاب
            </button>
            <button
              type="button"
              onClick={() =>
                setCleanupActionModal({
                  mode: 'delete_receipts_only',
                  title: `حذف فقط فیش‌های ${selectedOrderIds.length} سفارش انتخاب‌شده`,
                  description:
                    'فقط تصاویر فیش پرداختی این سفارش‌ها پاک می‌شوند؛ خود سفارش‌ها، حسابداری و کیف پول کاربران حفظ می‌شوند.',
                  count: selectedOrderIds.length
                })
              }
              className="px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs cursor-pointer"
            >
              حذف فقط فیش‌های انتخاب‌شده
            </button>
            <button
              type="button"
              onClick={() =>
                setCleanupActionModal({
                  mode: 'delete_receipts_and_orders',
                  title: `حذف همزمان فیش‌ها و ${selectedOrderIds.length} سفارش انتخاب‌شده`,
                  description:
                    'فیش‌های بانکی و سفارش‌های انتخاب‌شده از فهرست پاک می‌شوند، بدون آنکه هیچ تأثیری بر گزارش حسابداری یا موجودی کیف پول‌ها بگذارد.',
                  count: selectedOrderIds.length
                })
              }
              className="px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs cursor-pointer"
            >
              حذف همزمان فیش + سفارش‌ها
            </button>
            <button
              onClick={() => setIsBulkDeleteModalOpen(true)}
              className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/20 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>حذف سفارش‌های انتخاب‌شده ({selectedOrderIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Orders Table */}
      <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="p-3 w-10 text-center">
                  <input
                    type="checkbox"
                    checked={isAllSelected}
                    ref={(el) => {
                      if (el) el.indeterminate = isPartiallySelected;
                    }}
                    onChange={handleSelectAll}
                    className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer"
                  />
                </th>
                <th className="p-3">شماره سفارش</th>
                <th className="p-3">مشتری</th>
                <th className="p-3">سرویس درخواستی</th>
                <th className="p-3">مبلغ پرداختی</th>
                <th className="p-3">روش پرداخت</th>
                <th className="p-3">فیش بانکی</th>
                <th className="p-3">وضعیت</th>
                <th className="p-3">تاریخ ثبت</th>
                <th className="p-3 text-center">عملیات مدیر</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={10} className="p-12 text-center text-slate-500">
                    <ClipboardList className="w-10 h-10 mx-auto mb-2 opacity-30 text-slate-400" />
                    <p className="text-sm font-semibold text-slate-400">سفارشی در سیستم موجود نیست.</p>
                    <p className="text-xs text-slate-500 mt-1">
                      تمامی سفارش‌های آزمایشی حذف شده‌اند؛ با ثبت اولین سفارش توسط کاربر در ربات یا شبیه‌ساز، رکوردهای واقعی اینجا نمایش داده می‌شوند.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map((order) => {
                  const isSelected = selectedOrderIds.includes(order.id);
                  const isFree = isFreeTestOrder(order);
                  const uidStr = String(order.userId);
                  const hasAlsoPaid = paidBuyerOnlySet.has(uidStr);
                  const hasAlsoFreeTest = freeTestUserIdSet.has(uidStr);
                  const meta = getOrderCustomerMeta(order);
                  return (
                    <tr
                      key={order.id}
                      className={`hover:bg-slate-800/30 transition-colors ${
                        isSelected ? 'bg-indigo-950/20' : ''
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectOrder(order.id)}
                          className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer"
                        />
                      </td>
                      <td className="p-3 font-mono font-bold text-white">
                        <div>#{order.orderNumber}</div>
                        <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-sans font-semibold border ${
                          order.isPremiumOrder
                            ? 'bg-amber-500/15 text-amber-300 border-amber-500/35'
                            : isFree
                            ? 'bg-purple-500/15 text-purple-300 border-purple-500/30'
                            : 'bg-blue-500/10 text-blue-300 border-blue-500/20'
                        }`}>
                          {order.isPremiumOrder
                            ? '💎 اشتراک پولی Premium + 🎁 DNS هدیه'
                            : isFree
                            ? '🎁 تست رایگان'
                            : '💳 اشتراک پولی'}
                        </span>
                      </td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-200">{order.userFullName}</div>
                        <div className="text-[10px] text-slate-400 font-mono flex flex-wrap items-center gap-x-2">
                          <span>شناسه: {order.userId}</span>
                          {meta.rawUsername && <span className="text-blue-400" dir="ltr">@{meta.rawUsername}</span>}
                        </div>
                        <div className="flex items-center gap-1 flex-wrap mt-1">
                          {meta.milestone && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[9px] font-bold">
                              {meta.milestone === 1 ? 'خرید اول' : 'خرید دوم'}
                            </span>
                          )}
                          {meta.assignedDiscounts.length > 0 && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9px] font-mono">
                              کد: {meta.assignedDiscounts[0].code}
                            </span>
                          )}
                          {isFree && hasAlsoPaid && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold">
                              ✨ خریدار اشتراک پولی
                            </span>
                          )}
                          {!isFree && hasAlsoFreeTest && (
                            <span className="px-1.5 py-0.5 rounded bg-purple-500/15 text-purple-300 border border-purple-500/25 text-[9px] font-bold">
                              🎁 دارای سابقه تست رایگان
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-3">
                        <div className="text-slate-300 font-medium">{order.productName || order.serviceName}</div>
                        <div className="flex items-center gap-1 flex-wrap mt-1">
                          {(order.isUnlimited || order.trafficTotalMB || (order.trafficTotalGB !== undefined && order.trafficTotalGB > 0)) && (
                            <span className="px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[9px] font-bold">
                              {order.isUnlimited
                                ? 'حجم: نامحدود ∞'
                                : order.trafficTotalMB
                                  ? `حجم: ${order.trafficTotalMB} MB`
                                  : `حجم: ${order.trafficTotalGB} GB`}
                              {order.durationDays ? ` (${order.durationDays} روز)` : ''}
                            </span>
                          )}
                          {(order.deliverySource || order.source) && (
                            <span className="px-1.5 py-0.5 rounded bg-cyan-500/10 text-cyan-300 border border-cyan-500/25 text-[9px] font-mono">
                              {(order.deliverySource || order.source) === 'gasslight'
                                ? 'پنل زنده OpenVPN'
                                : (order.deliverySource || order.source) === 'outbound_api'
                                  ? 'API خارجی'
                                  : 'انبار'}
                            </span>
                          )}
                          {meta.hasDeliveredConfig && (
                            <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[9px] font-bold">
                              ✓ کانفیگ تحویل‌شده
                            </span>
                          )}
                          {order.gasslightUsername && (
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700 text-[9px] font-mono" dir="ltr">
                              {order.gasslightUsername}
                            </span>
                          )}
                        </div>
                        {meta.deliveredLocations && (
                          <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                            سرور: {meta.deliveredLocations}
                          </div>
                        )}
                      </td>
                      <td className="p-3 font-mono font-bold text-white tabular-nums">
                        <div>{formatCurrency(order.finalPriceToman, currencyDisplay)}</div>
                        {order.discountCode && (
                          <div className="text-[10px] text-emerald-400 font-sans mt-0.5">
                            کد تخفیف {order.discountCode} ({order.discountPercent || 0}%)
                          </div>
                        )}
                        {(order.surplusCreditedToman || 0) > 0 && (
                          <div className="text-[10px] text-emerald-300 font-sans mt-0.5">
                            +{(order.surplusCreditedToman || 0).toLocaleString('fa-IR')} ت به کیف پول
                          </div>
                        )}
                      </td>
                      <td className="p-3">
                        <span className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                          {order.paymentMethod === 'CARD_TO_CARD'
                            ? '💳 کارت به کارت'
                            : order.paymentMethod === 'WALLET'
                            ? '💰 کیف پول'
                            : 'مستقیم'}
                        </span>
                      </td>
                      <td className="p-3">
                        {order.receiptImages && order.receiptImages.length > 0 ? (
                          <button
                            onClick={() => openReceiptGallery(order)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 text-[11px] font-bold cursor-pointer"
                          >
                            <Eye className="w-3 h-3" />
                            {order.receiptImages.length > 1
                              ? `📸 ${order.receiptImages.length} تصویر رسید`
                              : 'مشاهده فیش'}
                          </button>
                        ) : order.receiptImage ? (
                          <button
                            onClick={() => openReceiptGallery(order)}
                            className="flex items-center gap-1 px-2 py-1 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20 text-[11px] cursor-pointer"
                          >
                            <Eye className="w-3 h-3" /> مشاهده فیش
                          </button>
                        ) : (
                          <span className="text-slate-500 text-[10px]">ندارد</span>
                        )}
                      </td>
                      <td className="p-3">{getStatusBadge(order.status, order)}</td>
                      <td className="p-3 text-slate-400 font-mono text-[11px]">
                        {order.createdAt.substring(0, 10)}
                      </td>
                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {order.status === 'PENDING_APPROVAL' && (
                            <button
                              onClick={() => {
                                setApprovingError(null);
                                setApprovingOrder(order);
                                setApprovingDepositedAmount(String(order.finalPriceToman || 0));
                              }}
                              title="تأیید فیش، محاسبه مازاد واریزی و تحویل خودکار"
                              className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                            >
                              <CheckCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {order.status === 'PENDING_APPROVAL' && (
                            <button
                              onClick={() => {
                                setRejectingOrder(order);
                                setRejectOrderReason('فیش نامعتبر یا عدم احراز واریزی');
                              }}
                              title="رد فیش"
                              className="p-1.5 rounded-lg bg-rose-950 text-rose-300 hover:bg-rose-900 border border-rose-800 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {meta.milestone && (
                            <button
                              type="button"
                              onClick={() =>
                                setDiscountModalTarget({ user: meta.targetUser, milestone: meta.milestone })
                              }
                              title="ارسال کد تخفیف یکبار مصرف به این خریدار"
                              className="p-1.5 rounded-lg bg-amber-500/15 text-amber-300 hover:bg-amber-500/25 border border-amber-500/30 cursor-pointer"
                            >
                              <Tag className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* View details */}
                          <button
                            onClick={() => setViewingOrder(order)}
                            title="مشاهده جزئیات کامل سفارش، آیدی تلگرام، کانال و کانفیگ"
                            className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>

                          {/* Inspect & Manage Delivered Config (Requirement 6) */}
                          {meta.hasDeliveredConfig && (
                            <button
                              onClick={() => setConfigModalOrder(order)}
                              title="مشاهده، کپی و دانلود فایل کانفیگ مشتری"
                              className="p-1.5 rounded-lg bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/30 border border-emerald-500/30 font-semibold cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {/* Quick Order Online Chat button (routes to SupportManagement -> چت آنلاین سفارش‌ها) */}
                          <button
                            type="button"
                            onClick={() => onOpenOrderChat?.(Number(order.userId))}
                            title="چت آنلاین سفارش با این مشتری در بخش پشتیبانی"
                            className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 border border-emerald-500/20 cursor-pointer"
                          >
                            <MessageSquare className="w-3.5 h-3.5" />
                          </button>

                          {/* Edit order */}
                          <button
                            onClick={() => openEditModal(order)}
                            title="ویرایش وضعیت و مشخصات"
                            className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 border border-blue-500/20"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>

                          {/* Single Delete */}
                          <button
                            onClick={() => setDeletingOrder(order)}
                            title="حذف سفارش و کسر از درآمد"
                            className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/20"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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
        </>
      )}

      {/* 1. Modal: View Full Order Details */}
      {viewingOrder && (() => {
        const meta = getOrderCustomerMeta(viewingOrder);
        return (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={() => setViewingOrder(null)}
        >
          <div
            className="max-w-xl w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 shrink-0">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Eye className="w-4 h-4 text-blue-400" />
                مشاهده کامل جزئیات سفارش #{viewingOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="text-slate-400 hover:text-white text-base cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs overflow-y-auto py-3 pl-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-1.5">
                  <span className="text-slate-400 block text-[10px]">مشخصات خریدار و تلگرام:</span>
                  <div className="font-bold text-white text-sm">{viewingOrder.userFullName}</div>
                  <div className="flex items-center gap-1.5 text-blue-300 font-mono text-[11px]">
                    <AtSign className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span dir="ltr">{meta.rawUsername ? `@${meta.rawUsername}` : 'بدون یوزرنیم'}</span>
                    <span className="text-slate-500">|</span>
                    <span>ID: {viewingOrder.userId}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {meta.milestone && (
                      <span className="px-2 py-0.5 rounded bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
                        {meta.milestone === 1 ? 'خریدار بار اول' : 'خریدار بار دوم'}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setDiscountModalTarget({ user: meta.targetUser, milestone: meta.milestone });
                        setViewingOrder(null);
                      }}
                      className="px-2 py-0.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold cursor-pointer"
                    >
                      ارسال کد تخفیف
                    </button>
                  </div>
                  <div className="pt-1 border-t border-slate-700/50 flex items-center justify-between gap-1 text-[10px]">
                    <span className="text-slate-400 flex items-center gap-1">
                      <Radio className="w-3 h-3 text-cyan-400" />
                      <span>کانال:</span>
                    </span>
                    <span className="text-left">
                      <span className="text-slate-200 font-semibold">{meta.channelLabel}</span>{' '}
                      {(meta.channelTitle || meta.channelUsername) && (
                        <span className={meta.isChannelVerified ? 'text-emerald-400 font-bold' : 'text-amber-400'}>
                          {meta.isChannelVerified ? '(عضو تاییدشده ✓)' : '(تایید نشده)'}
                        </span>
                      )}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-1.5">
                  <span className="text-slate-400 block text-[10px]">سرویس سفارش‌داده‌شده و تحویلی:</span>
                  <div className="font-bold text-emerald-400">{viewingOrder.productName}</div>
                  {viewingOrder.planName && !viewingOrder.productName.includes(viewingOrder.planName) && (
                    <div className="text-slate-300 text-[11px]">پلن: {viewingOrder.planName}</div>
                  )}
                  {meta.deliveredLocations && (
                    <div className="flex items-center gap-1 text-cyan-300 text-[11px]">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                      <span>سرور / لوکیشن: <strong className="font-mono">{meta.deliveredLocations}</strong></span>
                    </div>
                  )}
                  <div className="text-slate-300">
                    قیمت نهایی:{' '}
                    <span className="font-mono font-bold text-white tabular-nums">
                      {formatCurrency(viewingOrder.finalPriceToman, currencyDisplay)}
                    </span>
                  </div>
                  {(viewingOrder.discountToman > 0 || viewingOrder.discountCode) && (
                    <span className="text-emerald-300 block text-[10px]">
                      تخفیف{viewingOrder.discountCode ? ` (${viewingOrder.discountCode} — ${viewingOrder.discountPercent || 0}%)` : ''}:{' '}
                      {formatCurrency(viewingOrder.discountToman || 0, currencyDisplay)}
                    </span>
                  )}
                  {(viewingOrder.isUnlimited || viewingOrder.trafficTotalMB || (viewingOrder.trafficTotalGB !== undefined && viewingOrder.trafficTotalGB > 0)) && (
                    <span className="inline-block mt-0.5 px-2 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-bold">
                      {viewingOrder.isUnlimited
                        ? 'حجم: نامحدود ∞'
                        : viewingOrder.trafficTotalMB
                          ? `حجم: ${viewingOrder.trafficTotalMB} مگابایت`
                          : `حجم: ${viewingOrder.trafficTotalGB} گیگابایت`}
                      {viewingOrder.durationDays ? ` — ${viewingOrder.durationDays} روز` : ''}
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">وضعیت سفارش:</span>
                  <span>{getStatusBadge(viewingOrder.status, viewingOrder)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">روش پرداخت:</span>
                  <span className="font-semibold text-slate-200">
                    {viewingOrder.paymentMethod === 'CARD_TO_CARD'
                      ? 'کارت به کارت'
                      : viewingOrder.paymentMethod === 'WALLET'
                        ? 'کیف پول'
                        : 'مستقیم'}
                  </span>
                </div>
                {(viewingOrder.deliverySource || viewingOrder.source) && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">منبع تحویل سرویس:</span>
                    <span className="font-semibold text-cyan-300">
                      {(viewingOrder.deliverySource || viewingOrder.source) === 'gasslight'
                        ? 'پنل زنده OpenVPN (GassLight)'
                        : (viewingOrder.deliverySource || viewingOrder.source) === 'outbound_api'
                          ? 'API خارجی'
                          : 'انبار محلی'}
                    </span>
                  </div>
                )}
                {viewingOrder.gasslightUsername && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">نام کاربری سرور:</span>
                    <span className="font-mono text-sky-300" dir="ltr">{viewingOrder.gasslightUsername}</span>
                  </div>
                )}
                <div className="flex items-center justify-between">
                  <span className="text-slate-400">تاریخ ثبت:</span>
                  <span className="font-mono text-slate-300" dir="ltr">{viewingOrder.createdAt}</span>
                </div>
                {viewingOrder.deliveredAt && (
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">زمان تحویل سرویس:</span>
                    <span className="font-mono text-emerald-300" dir="ltr">{viewingOrder.deliveredAt}</span>
                  </div>
                )}
                {viewingOrder.adminNote && (
                  <div className="pt-2 border-t border-slate-700/60 text-slate-300">
                    <span className="text-slate-400 font-semibold">یادداشت مدیر: </span>
                    {viewingOrder.adminNote}
                  </div>
                )}
              </div>

              {viewingOrder.deliveredConfigs && viewingOrder.deliveredConfigs.some((d) => d.subscriptionUrl) && (
                <div className="p-3.5 bg-cyan-950/20 rounded-xl border border-cyan-500/30 space-y-2.5">
                  <div className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                    <Link2 className="w-4 h-4" />
                    <span>لینک ساب و رمز اختصاصی OpenVPN تحویل‌شده به مشتری:</span>
                  </div>
                  <div className="space-y-2">
                    {viewingOrder.deliveredConfigs
                      .filter((d) => d.subscriptionUrl)
                      .map((d, idx) => (
                        <div key={idx} className="p-2.5 rounded-lg bg-slate-900/90 border border-slate-800 space-y-1.5 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-400">لینک ساب:</span>
                            <button
                              type="button"
                              onClick={() => handleCopyOrderConfig(d.subscriptionUrl!)}
                              className="px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold cursor-pointer"
                            >
                              کپی لینک
                            </button>
                          </div>
                          <div className="font-mono text-cyan-200 break-all" dir="ltr">{d.subscriptionUrl}</div>
                          {d.subscriptionPassword && (
                            <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-800">
                              <span className="text-slate-400">
                                رمز دانلود: <code className="font-mono text-amber-300" dir="ltr">{d.subscriptionPassword}</code>
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyOrderConfig(d.subscriptionPassword!)}
                                className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold cursor-pointer"
                              >
                                کپی رمز
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                  </div>
                </div>
              )}

              {viewingOrder.deliveredConfigs && viewingOrder.deliveredConfigs.length > 1 && (
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="text-[11px] font-bold text-emerald-300">
                    📦 جزئیات کانفیگ‌های تحویل‌شده به تفکیک سرور ({viewingOrder.deliveredConfigs.length} مورد):
                  </div>
                  <div className="space-y-2 max-h-44 overflow-y-auto">
                    {viewingOrder.deliveredConfigs.map((dc, idx) => (
                      <div key={idx} className="p-2.5 rounded-lg bg-slate-900 border border-slate-800 space-y-1">
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="font-bold text-cyan-300">
                            {idx + 1}. {dc.serverName || dc.confFilename || 'کانفیگ سرویس'}
                          </span>
                          {dc.configData && (
                            <button
                              type="button"
                              onClick={() => handleCopyOrderConfig(dc.configData)}
                              className="px-2 py-0.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-semibold cursor-pointer"
                            >
                              کپی
                            </button>
                          )}
                        </div>
                        {dc.configData && (
                          <div className="font-mono text-[10px] text-emerald-400 break-all" dir="ltr">
                            {dc.configData}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {viewingOrder.deliveredConfig ? (
                <div className="p-3.5 bg-slate-950 rounded-xl border border-slate-800 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-slate-300">کانفیگ اشتراک تحویل‌شده به مشتری:</span>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => handleCopyOrderConfig(viewingOrder.deliveredConfig!)}
                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>{copyConfigSuccess ? 'کپی شد ✓' : 'کپی متن'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDownloadOrderConfig(viewingOrder)}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3 h-3" />
                        <span>{viewingOrder.deliveredConfigs?.some((d) => d.isZipPackage) ? 'دانلود بسته ZIP' : 'دانلود فایل'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => openOrderWarnModal(viewingOrder)}
                        className="px-2 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                        title="ارسال اخطار سوءاستفاده به خریدار در تلگرام"
                      >
                        <AlertTriangle className="w-3 h-3" />
                        <span>اخطار به خریدار</span>
                      </button>
                    </div>
                  </div>
                  <div className="font-mono text-[11px] text-emerald-400 break-all select-all bg-slate-900 p-2.5 rounded-lg max-h-40 overflow-y-auto" dir="ltr">
                    {viewingOrder.deliveredConfig}
                  </div>
                </div>
              ) : !meta.hasDeliveredConfig ? (
                <div className="p-3 bg-slate-950/60 rounded-xl border border-dashed border-slate-800 text-[11px] text-slate-400 text-center">
                  هنوز کانفیگی برای این سفارش تحویل داده نشده است.
                </div>
              ) : null}

              {viewingOrder.giftDnsData && (
                <div className="p-3.5 bg-amber-950/20 rounded-xl border border-amber-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-amber-300">
                      🎁 سرویس DNS هدیه رایگان (ارسال‌شده پس از WireGuard):
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyOrderConfig(viewingOrder.giftDnsData!)}
                      className="px-2.5 py-1 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>کپی DNS هدیه</span>
                    </button>
                  </div>
                  <div className="font-mono text-[11px] text-amber-200 whitespace-pre-wrap break-all select-all bg-slate-950/80 p-2.5 rounded-lg" dir="ltr">
                    {viewingOrder.giftDnsData}
                  </div>
                </div>
              )}

              {viewingOrder.giftOpenVpnInfo?.subscriptionUrl && (
                <div className="p-3.5 bg-purple-950/20 rounded-xl border border-purple-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-purple-300">
                      🎁 سرویس OpenVPN هدیه همراه اشتراک:
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyOrderConfig(viewingOrder.giftOpenVpnInfo!.subscriptionUrl!)}
                      className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-500 text-white text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      <span>کپی لینک هدیه</span>
                    </button>
                  </div>
                  <div className="font-mono text-[11px] text-purple-200 break-all bg-slate-950/80 p-2 rounded-lg" dir="ltr">
                    {viewingOrder.giftOpenVpnInfo.subscriptionUrl}
                  </div>
                  {viewingOrder.giftOpenVpnInfo.subscriptionPassword && (
                    <div className="text-[11px] text-slate-300">
                      رمز دانلود: <code className="font-mono text-amber-300" dir="ltr">{viewingOrder.giftOpenVpnInfo.subscriptionPassword}</code>
                    </div>
                  )}
                </div>
              )}

              {(viewingOrder.receiptImages?.length || viewingOrder.receiptImage) && (
                <div className="p-3 bg-slate-800/50 rounded-xl border border-slate-700/50 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400 font-semibold text-xs">
                      تصاویر فیش واریزی ({viewingOrder.receiptImages?.length || 1} تصویر):
                    </span>
                    <button
                      type="button"
                      onClick={() => openReceiptGallery(viewingOrder)}
                      className="px-2.5 py-1 rounded bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 text-[10px] font-bold cursor-pointer"
                    >
                      بزرگ‌نمایی و مشاهده گالری
                    </button>
                  </div>
                  <div className="flex items-center gap-2 overflow-x-auto p-1">
                    {(viewingOrder.receiptImages && viewingOrder.receiptImages.length > 0
                      ? viewingOrder.receiptImages
                      : [viewingOrder.receiptImage!]
                    ).map((imgUrl, idx) => (
                      <img
                        key={idx}
                        src={resolveMediaUrl(imgUrl)}
                        alt={`رسید ${idx + 1}`}
                        onClick={() => openReceiptGallery(viewingOrder)}
                        className="h-28 w-auto rounded-lg object-contain bg-slate-950 border border-slate-800 cursor-pointer hover:opacity-90 transition-opacity"
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800 shrink-0">
              <button
                type="button"
                onClick={() => setViewingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold cursor-pointer"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
        );
      })()}

      {/* 2. Modal: Edit Order */}
      {editingOrder && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveEdit}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Edit3 className="w-4 h-4 text-blue-400" />
                ویرایش سفارش #{editingOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">تغییر وضعیت سفارش:</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as OrderStatus)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-blue-500"
                >
                  <option value="PAID_COMPLETED">✓ تکمیل شده و تحویل داده شد (محاسبه در درآمد)</option>
                  <option value="PENDING_APPROVAL">⏳ در انتظار تأیید فیش بانکی</option>
                  <option value="PENDING_PAYMENT">🕒 در انتظار پرداخت توسط مشتری</option>
                  <option value="NOT_DELIVERED">⚠️ پرداخت شده اما کانفیگ تحویل نشده</option>
                  <option value="REJECTED">✕ رد شده (فیش نامعتبر / عدم واریز)</option>
                  <option value="FAILED">⛔ تراکنش ناموفق</option>
                  <option value="CANCELLED">🚫 لغو شده توسط مشتری یا سیستم</option>
                  <option value="SOFT_DELETED">🗑 حذف شده / بایگانی حسابداری</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">مبلغ نهایی (تومان):</label>
                  <input
                    type="number"
                    value={editFinalPrice}
                    onChange={(e) => setEditFinalPrice(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">مبلغ تخفیف (تومان):</label>
                  <input
                    type="number"
                    value={editDiscount}
                    onChange={(e) => setEditDiscount(Number(e.target.value))}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">کانفیگ تحویل داده شده (اختیاری):</label>
                <textarea
                  rows={2}
                  value={editConfig}
                  onChange={(e) => setEditConfig(e.target.value)}
                  placeholder="vless://... یا متن اختصاصی سرویس"
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">یادداشت و علت تغییرات (جهت حسابرسی):</label>
                <input
                  type="text"
                  value={editAdminNote}
                  onChange={(e) => setEditAdminNote(e.target.value)}
                  placeholder="علت اصلاح سفارش توسط مدیر..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs"
                />
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setEditingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
              >
                ذخیره اصلاحات سفارش
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 3. Modal: Single Delete Confirmation */}
      {deletingOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-900/50 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">تأیید حذف سفارش #{deletingOrder.orderNumber}</h3>
                <p className="text-[11px] text-emerald-300">گزارش‌های حسابداری و کیف پول کاملاً حفظ می‌شوند</p>
              </div>
            </div>

            <div className="bg-rose-950/20 border border-rose-900/40 p-3 rounded-xl text-xs text-rose-300/90 leading-relaxed space-y-2">
              <p>
                آیا از حذف سفارش شماره <strong>#{deletingOrder.orderNumber}</strong> به مبلغ{' '}
                <strong>{formatCurrency(deletingOrder.finalPriceToman, currencyDisplay)}</strong> اطمینان دارید؟
              </p>
              <p className="text-[11px] text-emerald-300 font-semibold">
                ✅ حذف این سفارش فقط از فهرست مدیریت انجام می‌شود؛ درآمد کل حسابداری، گزارش‌های مالی، موجودی کیف پول و تراکنش‌های کاربر هیچ تغییری نخواهند کرد.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">دلیل حذف سفارش (الزامی برای حسابرسی):</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: لغو درخواست مشتری، واریز نامعتبر یا اصلاح خطا"
                  value={deleteReason}
                  onChange={(e) => setDeleteReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-800/40 border border-slate-700/40">
                <input
                  type="checkbox"
                  id="permDeleteSingle"
                  checked={permanentDelete}
                  onChange={(e) => setPermanentDelete(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 bg-slate-800 border-slate-700 cursor-pointer"
                />
                <label htmlFor="permDeleteSingle" className="text-slate-300 cursor-pointer">
                  حذف دائمی از لیست سفارش‌ها (در صورت برداشتن تیک، به حالت حذف نرم درمی‌آید)
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeletingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-rose-600/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>تأیید قطعی و حذف سفارش</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. Modal: Bulk Delete Confirmation */}
      {isBulkDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-900/50 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">
                  حذف همزمان {selectedOrderIds.length} سفارش انتخاب شده
                </h3>
                <p className="text-[11px] text-emerald-300">حذف از فهرست مدیریت با حفظ کامل حسابداری و کیف پول</p>
              </div>
            </div>

            <div className="bg-rose-950/20 border border-rose-900/40 p-3 rounded-xl text-xs text-rose-300/90 leading-relaxed space-y-2">
              <p>
                شما در حال حذف <strong>{selectedOrderIds.length} سفارش</strong> از لیست هستید.
              </p>
              <p className="text-[11px] text-emerald-300 font-semibold">
                ✅ گزارش‌های حسابداری، درآمد کل، موجودی کیف پول و تراکنش‌های کیف پول کاربران کاملاً دست‌نخورده باقی می‌مانند.
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">علت حذف گروهی سفارش‌ها:</label>
                <input
                  type="text"
                  placeholder="مثال: پاکسازی سفارش‌های ناموفق و لغوشده قدیمی"
                  value={bulkDeleteReason}
                  onChange={(e) => setBulkDeleteReason(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-rose-500"
                />
              </div>

              <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-800/40 border border-slate-700/40">
                <input
                  type="checkbox"
                  id="permDeleteBulk"
                  checked={bulkPermanentDelete}
                  onChange={(e) => setBulkPermanentDelete(e.target.checked)}
                  className="w-4 h-4 rounded text-rose-600 bg-slate-800 border-slate-700 cursor-pointer"
                />
                <label htmlFor="permDeleteBulk" className="text-slate-300 cursor-pointer">
                  حذف دائمی از لیست پایگاه داده
                </label>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsBulkDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-rose-600/20"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>حذف همزمان {selectedOrderIds.length} سفارش</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 5. Modal: Create Manual Order */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateOrder}
            className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <PlusCircle className="w-4 h-4 text-blue-400" />
                ثبت سفارش دستی جدید توسط مدیر
              </h3>
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-300 font-semibold mb-1">نام یا نام کاربری مشتری:</label>
                <input
                  type="text"
                  required
                  placeholder="مثال: علی صادقی"
                  value={newOrderUserName}
                  onChange={(e) => setNewOrderUserName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">شناسه تلگرام:</label>
                <input
                  type="number"
                  placeholder="12345678"
                  value={newOrderUserId}
                  onChange={(e) => setNewOrderUserId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">انتخاب سرویس:</label>
                <select
                  value={newOrderProductId}
                  onChange={(e) => setNewOrderProductId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs"
                >
                  {products.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} - {formatCurrency(p.priceToman, currencyDisplay)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">وضعیت اولیه:</label>
                  <select
                    value={newOrderStatus}
                    onChange={(e) => setNewOrderStatus(e.target.value as OrderStatus)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs"
                  >
                    <option value="PENDING_APPROVAL">در انتظار بررسی فیش</option>
                    <option value="PAID_COMPLETED">تأیید و تحویل شده</option>
                    <option value="PENDING_PAYMENT">در انتظار پرداخت</option>
                    <option value="NOT_DELIVERED">تحویل‌نشده</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">روش پرداخت:</label>
                  <select
                    value={newOrderPayment}
                    onChange={(e) => setNewOrderPayment(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 text-xs"
                  >
                    <option value="CARD_TO_CARD">کارت به کارت</option>
                    <option value="WALLET">کیف پول</option>
                    <option value="DIRECT">درگاه مستقیم</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsCreateModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                انصراف
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold"
              >
                ایجاد سفارش
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 6. Multi-Image Receipt Lightbox Gallery Modal with Zoom & Rotation */}
      {(receiptGallery || selectedReceipt) && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => {
            setReceiptGallery(null);
            setSelectedReceipt(null);
          }}
        >
          <div
            className="max-w-2xl w-full bg-slate-900 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl p-5 flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-blue-400" />
                <h3 className="text-sm font-bold text-white">
                  رسید واریزی سفارش {receiptGallery ? `#${receiptGallery.orderNumber}` : ''}
                </h3>
                {receiptGallery && receiptGallery.images.length > 1 && (
                  <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 text-[10px] font-mono font-bold">
                    تصویر {receiptGallery.activeIndex + 1} از {receiptGallery.images.length}
                  </span>
                )}
              </div>

              {/* Controls */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setReceiptZoom((z) => Math.min(3, z + 0.25))}
                  title="بزرگ‌نمایی"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptZoom((z) => Math.max(0.5, z - 0.25))}
                  title="کوچک‌نمایی"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setReceiptRotation((r) => (r + 90) % 360)}
                  title="چرخش ۹۰ درجه"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const activeUrl = resolveMediaUrl(
                      receiptGallery ? receiptGallery.images[receiptGallery.activeIndex] : selectedReceipt || ''
                    );
                    if (activeUrl) window.open(activeUrl, '_blank');
                  }}
                  title="باز کردن در تب جدید (اندازه کامل)"
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <ExternalLink className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReceiptGallery(null);
                    setSelectedReceipt(null);
                  }}
                  className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer ml-1"
                >
                  ✕
                </button>
              </div>
            </div>

            {/* Image Viewport */}
            <div className="relative mt-3 rounded-xl overflow-hidden bg-slate-950 flex items-center justify-center min-h-[50vh] max-h-[65vh] border border-slate-800">
              {receiptGallery && receiptGallery.images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setReceiptGallery((g) =>
                        g
                          ? {
                              ...g,
                              activeIndex:
                                (g.activeIndex - 1 + g.images.length) % g.images.length
                            }
                          : null
                      )
                    }
                    className="absolute left-3 z-10 p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white shadow-lg cursor-pointer border border-slate-700"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setReceiptGallery((g) =>
                        g
                          ? {
                              ...g,
                              activeIndex: (g.activeIndex + 1) % g.images.length
                            }
                          : null
                      )
                    }
                    className="absolute right-3 z-10 p-2 rounded-full bg-slate-900/80 hover:bg-slate-800 text-white shadow-lg cursor-pointer border border-slate-700"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </>
              )}

              <div className="overflow-auto max-h-[65vh] max-w-full flex items-center justify-center p-2">
                <img
                  src={resolveMediaUrl(
                    receiptGallery
                      ? receiptGallery.images[receiptGallery.activeIndex]
                      : selectedReceipt || ''
                  )}
                  alt="رسید واریز بانکی"
                  style={{
                    transform: `scale(${receiptZoom}) rotate(${receiptRotation}deg)`,
                    transition: 'transform 0.2s ease'
                  }}
                  className="max-h-[60vh] max-w-full object-contain select-none"
                />
              </div>
            </div>

            {/* Thumbnails row if multiple */}
            {receiptGallery && receiptGallery.images.length > 1 && (
              <div className="flex items-center gap-2 mt-3 pt-3 border-t border-slate-800 overflow-x-auto justify-center">
                {receiptGallery.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() =>
                      setReceiptGallery((g) => (g ? { ...g, activeIndex: i } : null))
                    }
                    className={`relative rounded-lg overflow-hidden border-2 transition-all shrink-0 cursor-pointer ${
                      i === receiptGallery.activeIndex
                        ? 'border-blue-500 scale-105'
                        : 'border-slate-800 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveMediaUrl(img)}
                      alt={`تصویر ${i + 1}`}
                      className="w-14 h-14 object-cover bg-slate-950"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. Dedicated Config Viewer & Export Modal (Requirement 6) */}
      {configModalOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-lg w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-emerald-400" />
                اطلاعات کانفیگ سفارش #{configModalOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setConfigModalOrder(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2 p-3 bg-slate-800/40 rounded-xl border border-slate-700/40">
                <div>
                  <span className="text-slate-400 block text-[10px]">خریدار:</span>
                  <span className="font-bold text-white">{configModalOrder.userFullName}</span>
                  <span className="text-slate-400 block text-[10px] font-mono mt-0.5">ID: {configModalOrder.userId}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">سرویس:</span>
                  <span className="font-bold text-emerald-400">{configModalOrder.productName}</span>
                  <span className="text-slate-400 block text-[10px] mt-0.5 font-mono">
                    {configModalOrder.selectedLocations?.join(', ') || 'سرور اختصاصی'}
                  </span>
                  {(configModalOrder.isUnlimited || configModalOrder.trafficTotalMB || (configModalOrder.trafficTotalGB !== undefined && configModalOrder.trafficTotalGB > 0)) && (
                    <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[10px] font-bold">
                      {configModalOrder.isUnlimited
                        ? 'نامحدود ∞'
                        : configModalOrder.trafficTotalMB
                          ? `${configModalOrder.trafficTotalMB} MB`
                          : `${configModalOrder.trafficTotalGB} GB`}
                      {configModalOrder.durationDays ? ` (${configModalOrder.durationDays} روز)` : ''}
                    </span>
                  )}
                  {configModalOrder.gasslightUsername && (
                    <span className="block text-[10px] font-mono text-cyan-300 mt-0.5" dir="ltr">
                      User: {configModalOrder.gasslightUsername}
                    </span>
                  )}
                </div>
              </div>

              {configModalOrder.deliveredConfigs && configModalOrder.deliveredConfigs.some((d) => d.subscriptionUrl) && (
                <div className="p-3 bg-cyan-950/20 rounded-xl border border-cyan-500/30 space-y-2 text-[11px]">
                  {configModalOrder.deliveredConfigs
                    .filter((d) => d.subscriptionUrl)
                    .map((d, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-cyan-200 truncate" dir="ltr">{d.subscriptionUrl}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyOrderConfig(d.subscriptionUrl!)}
                            className="px-2 py-0.5 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                          >
                            کپی لینک
                          </button>
                        </div>
                        {d.subscriptionPassword && (
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-300">
                              رمز: <code className="font-mono text-amber-300" dir="ltr">{d.subscriptionPassword}</code>
                            </span>
                            <button
                              type="button"
                              onClick={() => handleCopyOrderConfig(d.subscriptionPassword!)}
                              className="px-2 py-0.5 rounded bg-amber-600 hover:bg-amber-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
                            >
                              کپی رمز
                            </button>
                          </div>
                        )}
                      </div>
                    ))}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-slate-300 font-bold text-[11px]">متن کانفیگ تحویل داده شده:</label>
                  <span className="text-[10px] text-slate-500 font-mono">وضعیت: تحویل شده به تلگرام</span>
                </div>
                <textarea
                  readOnly
                  rows={7}
                  value={configModalOrder.deliveredConfig || 'کانفیگی ثبت نشده است.'}
                  className="w-full bg-slate-950 border border-slate-800 text-emerald-400 p-3 rounded-xl font-mono text-[11px] select-all focus:outline-none"
                  dir="ltr"
                />
              </div>

              {/* Action Buttons: Copy, Download, Warn */}
              <div className="grid grid-cols-3 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleCopyOrderConfig(configModalOrder.deliveredConfig!)}
                  className="py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-blue-600/20"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>{copyConfigSuccess ? 'کپی شد ✓' : 'کپی متن کانفیگ'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadOrderConfig(configModalOrder)}
                  className="py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md shadow-emerald-600/20"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{configModalOrder.deliveredConfigs?.some((d) => d.isZipPackage) ? 'دانلود فایل (.zip)' : 'دانلود فایل (.conf)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    openOrderWarnModal(configModalOrder);
                    setConfigModalOrder(null);
                  }}
                  className="py-2.5 px-3 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                  title="ارسال اخطار سوءاستفاده به خریدار"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>اخطار سوءاستفاده</span>
                </button>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setConfigModalOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs"
              >
                بستن
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 8. Warn User on Order Modal (Requirement 6) */}
      {warnOrderUser && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                ارسال اخطار سوءاستفاده به خریدار #{warnOrderUser.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setWarnOrderUser(null)}
                className="text-slate-400 hover:text-white"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSendOrderUserWarning} className="space-y-3 text-xs">
              <p className="text-slate-400 text-[11px] leading-relaxed">
                این اخطار مستقیماً از طریق ربات تلگرام به شناسه <code>{warnOrderUser.userId}</code> ({warnOrderUser.userFullName}) ارسال می‌شود و در سوابق او ثبت خواهد شد.
              </p>

              <div>
                <label className="block text-slate-300 font-semibold mb-1">متن اخطار ارسالی به مشتری:</label>
                <textarea
                  rows={4}
                  value={orderWarnText}
                  onChange={(e) => setOrderWarnText(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl text-xs"
                  required
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setWarnOrderUser(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold cursor-pointer"
                >
                  ارسال اخطار به تلگرام مشتری
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 9. Order Approval & Overpayment Calculation Modal */}
      {approvingOrder && (() => {
        const orderPrice = Number(approvingOrder.finalPriceToman || 0);
        const deposited = Math.max(0, Math.round(Number(approvingDepositedAmount || 0)));
        const surplus = Math.max(0, deposited - orderPrice);
        return (
          <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-400" />
                  تأیید سفارش #{approvingOrder.orderNumber} و محاسبه مازاد
                </h3>
                <button
                  type="button"
                  onClick={() => setApprovingOrder(null)}
                  className="text-slate-400 hover:text-white cursor-pointer"
                >
                  ✕
                </button>
              </div>

              <div className="space-y-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">مشتری:</span>
                    <span className="font-bold text-white">{approvingOrder.userFullName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">سرویس:</span>
                    <span className="text-emerald-300">{approvingOrder.productName}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">مبلغ سفارش:</span>
                    <span className="font-mono font-bold text-white">
                      {orderPrice.toLocaleString('fa-IR')} تومان
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    مبلغ واقعی واریزی طبق فیش (تومان):
                  </label>
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={approvingDepositedAmount}
                    onChange={(e) => setApprovingDepositedAmount(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-sm focus:outline-none focus:border-emerald-500"
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    در صورتی که مشتری مبلغی بیشتر از مبلغ سفارش واریز کرده باشد، مابه‌التفاوت به‌صورت خودکار به کیف پول او اضافه می‌شود.
                  </p>
                </div>

                {surplus > 0 && (
                  <div className="p-3 rounded-xl bg-emerald-950/40 border border-emerald-500/40 text-emerald-200 space-y-1">
                    <div className="font-bold text-emerald-300">✨ محاسبه خودکار مازاد واریزی:</div>
                    <div className="flex justify-between font-mono text-[11px]">
                      <span>مبلغ واریزی:</span>
                      <span>{deposited.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between font-mono text-[11px]">
                      <span>مبلغ سفارش:</span>
                      <span>{orderPrice.toLocaleString('fa-IR')} تومان</span>
                    </div>
                    <div className="flex justify-between font-mono text-xs font-black text-emerald-300 pt-1 border-t border-emerald-500/30">
                      <span>افزوده‌شده به کیف پول مشتری:</span>
                      <span>+{surplus.toLocaleString('fa-IR')} تومان</span>
                    </div>
                  </div>
                )}
              </div>

              {approvingError && (
                <div className="p-3 rounded-xl bg-rose-950/60 border border-rose-500/40 text-rose-200 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{approvingError}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => {
                    setApprovingError(null);
                    setApprovingOrder(null);
                  }}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  disabled={approvingLoading}
                  onClick={async () => {
                    setApprovingError(null);
                    setApprovingLoading(true);
                    const result = await approveOrder(approvingOrder.id, {
                      depositedAmountToman: deposited > 0 ? deposited : orderPrice
                    });
                    setApprovingLoading(false);
                    if (!result || !result.success) {
                      const errMsg = result?.error || 'خطا در تأیید سفارش';
                      setApprovingError(errMsg);
                      setStatusNotice(`⚠️ ${errMsg}`);
                      setTimeout(() => setStatusNotice(null), 7000);
                      return;
                    }
                    const orderNum = approvingOrder.orderNumber;
                    setApprovingOrder(null);
                    if ((result.surplusCreditedToman || 0) > 0) {
                      setStatusNotice(
                        `✅ سفارش #${orderNum} تأیید شد و مبلغ ${Number(
                          result.surplusCreditedToman
                        ).toLocaleString('fa-IR')} تومان مازاد واریزی به کیف پول مشتری اضافه گردید.`
                      );
                    } else {
                      setStatusNotice(`✅ سفارش #${orderNum} با موفقیت تأیید و پردازش شد.`);
                    }
                    setTimeout(() => setStatusNotice(null), 5000);
                  }}
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                >
                  {approvingLoading ? 'در حال ثبت و تحویل...' : 'تأیید نهایی سفارش'}
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 10. Reject Order Modal */}
      {rejectingOrder && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              رد کردن سفارش #{rejectingOrder.orderNumber}
            </h3>
            <div className="text-xs space-y-2">
              <label className="block text-slate-300 font-semibold">علت رد فیش (ارسال به مشتری در تلگرام):</label>
              <input
                type="text"
                value={rejectOrderReason}
                onChange={(e) => setRejectOrderReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setRejectingOrder(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={async () => {
                  const targetNum = rejectingOrder.orderNumber;
                  const res = await rejectOrder(
                    rejectingOrder.id,
                    rejectOrderReason.trim() || 'فیش نامعتبر یا عدم احراز واریزی'
                  );
                  if (!res.success) {
                    setStatusNotice(`⚠️ ${res.error || 'خطا در رد سفارش'}`);
                    setTimeout(() => setStatusNotice(null), 6000);
                    return;
                  }
                  setRejectingOrder(null);
                  setStatusNotice(`سفارش #${targetNum} رد شد.`);
                  setTimeout(() => setStatusNotice(null), 4000);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                تأیید رد سفارش
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 11. Final Confirmation Modal for Safe Cleanup Actions */}
      {cleanupActionModal && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center gap-3 text-amber-300">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">{cleanupActionModal.title}</h3>
                <p className="text-[11px] text-emerald-300">تأیید نهایی قبل از حذف</p>
              </div>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed bg-slate-950/70 border border-slate-800 rounded-xl p-3">
              {cleanupActionModal.description}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setCleanupActionModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer touch-manipulation"
              >
                انصراف
              </button>
              {cleanupActionModal.mode === 'delete_receipts_only' && (
                <button
                  type="button"
                  disabled={cleanupLoading}
                  onClick={async () => {
                    const ids =
                      cleanupActionModal.targetOrderIds && cleanupActionModal.targetOrderIds.length > 0
                        ? cleanupActionModal.targetOrderIds
                        : selectedOrderIds;
                    setCleanupLoading(true);
                    const res = await deleteOrderReceipts(ids, 'مدیر سیستم', { removeFromQueue: true });
                    setPurgeNotice(
                      res.success
                        ? `🧹 فیش ${res.clearedCount} سفارش پاک و ${res.removedOrderCount || ids.length} کارت از صف انتظار خارج شد (حسابداری و کیف پول محفوظ).`
                        : `⚠️ ${res.error || 'خطا در حذف فیش و کارت از صف'}`
                    );
                    setSelectedOrderIds((prev) => prev.filter((id) => !ids.includes(id)));
                    setCleanupLoading(false);
                    setCleanupActionModal(null);
                    setTimeout(() => setPurgeNotice(null), 5000);
                  }}
                  className="px-4 py-2 rounded-xl bg-rose-700 hover:bg-rose-600 disabled:opacity-50 text-white text-xs font-bold cursor-pointer touch-manipulation"
                >
                  {cleanupLoading ? 'در حال انجام...' : 'حذف کامل فیش + کارت از صف'}
                </button>
              )}
              <button
                type="button"
                disabled={cleanupLoading}
                onClick={async () => {
                  setCleanupLoading(true);
                  const mode = cleanupActionModal.mode;
                  const ids =
                    cleanupActionModal.targetOrderIds && cleanupActionModal.targetOrderIds.length > 0
                      ? cleanupActionModal.targetOrderIds
                      : selectedOrderIds;
                  if (mode === 'delivered_only' || mode === 'rejected_only') {
                    const res = await purgeOrders(mode);
                    setPurgeNotice(
                      res.success
                        ? `🧹 ${res.message || `${res.purgedCount} سفارش با موفقیت حذف شدند (حسابداری و کیف پول بدون تغییر).`}`
                        : `⚠️ ${res.message || 'خطا در پاکسازی'}`
                    );
                  } else if (mode === 'delete_receipts_only') {
                    const res = await deleteOrderReceipts(ids, 'مدیر سیستم', { removeFromQueue: false });
                    setPurgeNotice(
                      res.success
                        ? `🧹 تصویر فیش ${res.clearedCount} سفارش حذف شد (سفارش‌ها، حسابداری و کیف پول حفظ شدند).`
                        : `⚠️ ${res.error || 'خطا در حذف فیش‌ها'}`
                    );
                    setSelectedOrderIds((prev) => prev.filter((id) => !ids.includes(id)));
                  } else if (mode === 'delete_receipts_and_orders') {
                    const res = await deleteOrderReceipts(ids, 'مدیر سیستم', { removeFromQueue: true });
                    setPurgeNotice(
                      res.success
                        ? `🧹 فیش‌ها و ${res.removedOrderCount || ids.length} کارت سفارش به‌طور کامل از صف انتظار حذف شدند (حسابداری و کیف پول محفوظ).`
                        : `⚠️ ${res.error || 'خطا در حذف کامل فیش و کارت'}`
                    );
                    setSelectedOrderIds((prev) => prev.filter((id) => !ids.includes(id)));
                  }
                  setCleanupLoading(false);
                  setCleanupActionModal(null);
                  setTimeout(() => setPurgeNotice(null), 5000);
                }}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer touch-manipulation"
              >
                {cleanupLoading
                  ? 'در حال انجام...'
                  : cleanupActionModal.mode === 'delete_receipts_only'
                    ? 'فقط حذف تصویر فیش'
                    : 'تأیید نهایی و اجرا'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 12. Approve Wallet Top-Up Modal */}
      {approvingTopup && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-emerald-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <Wallet className="w-4 h-4 text-emerald-400" />
              تأیید شارژ کیف پول #{approvingTopup.requestNumber}
            </h3>
            <div className="p-3 rounded-xl bg-emerald-950/30 border border-emerald-500/30 text-[11px] text-emerald-200 leading-relaxed">
              تأیید این فیش <strong>فقط موجودی کیف پول مشتری را افزایش می‌دهد</strong> و به هیچ وجه هیچ سفارش معلقی را تأیید نمی‌کند.
            </div>
            <div className="text-xs space-y-2">
              <div className="flex justify-between text-slate-300">
                <span>کاربر:</span>
                <span className="font-bold text-white">{approvingTopup.customerName} ({approvingTopup.telegramId})</span>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">مبلغ واریزی تأییدشده (تومان):</label>
                <input
                  type="number"
                  min={1000}
                  step={1}
                  value={topupApproveAmount}
                  onChange={(e) => setTopupApproveAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-sm"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setApprovingTopup(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={topupProcessing}
                onClick={async () => {
                  setTopupProcessing(true);
                  const res = await reviewWalletTopup({
                    requestId: approvingTopup.id,
                    action: 'approve',
                    approvedAmountToman: Math.round(Number(topupApproveAmount || approvingTopup.requestedAmountToman || 0)),
                    adminName: 'مدیر سیستم'
                  });
                  setTopupProcessing(false);
                  setApprovingTopup(null);
                  setStatusNotice(
                    res.success
                      ? `✅ درخواست شارژ #${approvingTopup.requestNumber} تأیید شد. موجودی جدید: ${Number(
                          res.walletBalance || 0
                        ).toLocaleString('fa-IR')} تومان`
                      : `⚠️ ${res.error || 'خطا در تأیید شارژ کیف پول'}`
                  );
                  setTimeout(() => setStatusNotice(null), 5000);
                }}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {topupProcessing ? 'در حال شارژ...' : 'تأیید و افزایش موجودی کیف پول'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 13. Reject Wallet Top-Up Modal */}
      {rejectingTopup && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <XCircle className="w-4 h-4 text-rose-400" />
              رد درخواست شارژ کیف پول #{rejectingTopup.requestNumber}
            </h3>
            <div className="text-xs space-y-2">
              <label className="block text-slate-300 font-semibold">علت رد فیش شارژ کیف پول:</label>
              <input
                type="text"
                value={topupRejectReason}
                onChange={(e) => setTopupRejectReason(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs"
              />
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setRejectingTopup(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={topupProcessing}
                onClick={async () => {
                  setTopupProcessing(true);
                  const res = await reviewWalletTopup({
                    requestId: rejectingTopup.id,
                    action: 'reject',
                    rejectionReason: topupRejectReason.trim() || 'فیش نامعتبر یا مغایرت در مبلغ واریزی',
                    adminName: 'مدیر سیستم'
                  });
                  setTopupProcessing(false);
                  setRejectingTopup(null);
                  setStatusNotice(
                    res.success
                      ? `درخواست شارژ #${rejectingTopup.requestNumber} رد شد.`
                      : `⚠️ ${res.error || 'خطا در رد درخواست'}`
                  );
                  setTimeout(() => setStatusNotice(null), 4000);
                }}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                تأیید رد درخواست
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 14. Quick Manual Wallet Adjust Modal */}
      {isManualWalletModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-amber-500/30 rounded-2xl p-5 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Wallet className="w-4 h-4 text-amber-400" />
                تغییر دستی موجودی کیف پول کاربر
              </h3>
              <button
                type="button"
                onClick={() => setIsManualWalletModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                ✕
              </button>
            </div>
            {manualWalletError && (
              <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                {manualWalletError}
              </div>
            )}
            <div className="space-y-3 text-xs">
              {(() => {
                const q = manualWalletSearch.trim().toLowerCase();
                const matchedUsers = users.filter((u) => {
                  if (!q) return true;
                  const uidStr = String(u.id);
                  const nameHit = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes(q);
                  const unameHit = (u.username || '').toLowerCase().includes(q);
                  const idHit = uidStr.includes(q);
                  const phoneHit = (u.phoneNumber || '').toLowerCase().includes(q);
                  const orderHit = orders.some(
                    (o) => Number(o.userId) === Number(u.id) && String(o.orderNumber || '').toLowerCase().includes(q)
                  );
                  const topupHit = walletTopupRequests.some(
                    (r) => Number(r.telegramId) === Number(u.id) && String(r.requestNumber || '').toLowerCase().includes(q)
                  );
                  return nameHit || unameHit || idHit || phoneHit || orderHit || topupHit;
                });
                return (
                  <>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">
                        جستجوی کاربر (نام، یوزرنیم، آیدی عددی، شماره تماس، کد سفارش یا کد شارژ):
                      </label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 absolute right-3 top-2.5 text-slate-400" />
                        <input
                          type="text"
                          value={manualWalletSearch}
                          onChange={(e) => {
                            const nextQ = e.target.value;
                            setManualWalletSearch(nextQ);
                            const ql = nextQ.trim().toLowerCase();
                            if (ql) {
                              const first = users.find((u) => {
                                const nameHit = `${u.firstName || ''} ${u.lastName || ''}`.toLowerCase().includes(ql);
                                const unameHit = (u.username || '').toLowerCase().includes(ql);
                                const idHit = String(u.id).includes(ql);
                                const phoneHit = (u.phoneNumber || '').toLowerCase().includes(ql);
                                const orderHit = orders.some(
                                  (o) => Number(o.userId) === Number(u.id) && String(o.orderNumber || '').toLowerCase().includes(ql)
                                );
                                const topupHit = walletTopupRequests.some(
                                  (r) => Number(r.telegramId) === Number(u.id) && String(r.requestNumber || '').toLowerCase().includes(ql)
                                );
                                return nameHit || unameHit || idHit || phoneHit || orderHit || topupHit;
                              });
                              if (first) setManualWalletUserId(String(first.id));
                            }
                          }}
                          placeholder="مثلاً: نام، @username، آیدی، 0912...، شماره سفارش یا WTP-..."
                          className="w-full pr-8 pl-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs focus:outline-none focus:border-amber-500"
                        />
                      </div>
                      <div className="text-[10px] text-slate-500 mt-1">
                        {matchedUsers.length} کاربر مطابق یافت شد
                      </div>
                    </div>
                    <div>
                      <label className="block text-slate-300 font-semibold mb-1">انتخاب کاربر:</label>
                      <select
                        value={manualWalletUserId}
                        onChange={(e) => setManualWalletUserId(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs"
                      >
                        {matchedUsers.length === 0 ? (
                          <option value="">کاربری مطابق جستجو یافت نشد</option>
                        ) : (
                          matchedUsers.map((u) => (
                            <option key={u.id} value={String(u.id)}>
                              {u.firstName} {u.username ? `(@${u.username})` : ''} ({u.id}) — موجودی: {Number(u.walletBalanceToman || 0).toLocaleString('fa-IR')} تومان
                            </option>
                          ))
                        )}
                      </select>
                    </div>
                  </>
                );
              })()}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setManualWalletAction('credit')}
                  className={`flex-1 py-2 rounded-xl font-bold cursor-pointer ${
                    manualWalletAction === 'credit' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  ➕ افزایش موجودی
                </button>
                <button
                  type="button"
                  onClick={() => setManualWalletAction('debit')}
                  className={`flex-1 py-2 rounded-xl font-bold cursor-pointer ${
                    manualWalletAction === 'debit' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  ➖ کاهش موجودی
                </button>
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">مبلغ (تومان):</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  placeholder="مثلاً: 100000"
                  value={manualWalletAmount}
                  onChange={(e) => setManualWalletAmount(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white font-mono text-sm"
                />
              </div>
              <div>
                <label className="block text-slate-300 font-semibold mb-1">توضیحات تراکنش:</label>
                <input
                  type="text"
                  placeholder="علت افزایش یا کاهش موجودی..."
                  value={manualWalletDesc}
                  onChange={(e) => setManualWalletDesc(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white text-xs"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsManualWalletModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                disabled={manualWalletLoading}
                onClick={async () => {
                  const uid = Number(manualWalletUserId);
                  const amt = Math.round(Number(manualWalletAmount || 0));
                  if (!uid || !Number.isFinite(amt) || amt <= 0) {
                    setManualWalletError('مبلغ و کاربر معتبر را وارد کنید.');
                    return;
                  }
                  setManualWalletError(null);
                  setManualWalletLoading(true);
                  const res = await adjustUserWallet({
                    userId: uid,
                    action: manualWalletAction,
                    amountToman: amt,
                    description:
                      manualWalletDesc.trim() ||
                      (manualWalletAction === 'credit'
                        ? 'افزایش دستی موجودی کیف پول توسط مدیر'
                        : 'کاهش دستی موجودی کیف پول توسط مدیر'),
                    adminName: 'مدیر سیستم',
                    notifyUser: true
                  });
                  setManualWalletLoading(false);
                  if (!res.success) {
                    setManualWalletError(res.error || 'خطا در تغییر موجودی کیف پول');
                    return;
                  }
                  setIsManualWalletModalOpen(false);
                  setStatusNotice(
                    `✅ موجودی کیف پول کاربر ${uid} با موفقیت به‌روزرسانی شد (${Number(
                      res.walletBalance || 0
                    ).toLocaleString('fa-IR')} تومان).`
                  );
                  setTimeout(() => setStatusNotice(null), 5000);
                }}
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {manualWalletLoading ? 'در حال ثبت...' : 'ثبت تراکنش کیف پول'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* 13. Single-Use Scoped Discount & Direct Telegram Dispatch Modal */}
      {discountModalTarget && (
        <SendDiscountModal
          isOpen={true}
          onClose={() => setDiscountModalTarget(null)}
          preselectedUser={discountModalTarget.user}
          suggestedMilestone={discountModalTarget.milestone}
          onSent={(msg) => {
            setStatusNotice(msg);
            setTimeout(() => setStatusNotice(null), 6000);
          }}
        />
      )}
    </div>
  );
};
