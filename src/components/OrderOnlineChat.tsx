import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MessageSquare,
  Send,
  Search,
  CheckCircle2,
  Clock,
  XCircle,
  User,
  Trash2,
  RefreshCw,
  ShoppingBag,
  AlertCircle,
  Hash,
  Wallet
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderChatEligibleCustomer, OrderChatThread } from '../types';
import { formatCurrency } from '../utils/currency';

interface OrderOnlineChatProps {
  initialSelectedUserId?: number | null;
}

export const OrderOnlineChat: React.FC<OrderOnlineChatProps> = ({ initialSelectedUserId }) => {
  const {
    orderChats,
    orderChatCustomers,
    orders,
    walletTopupRequests,
    walletTransactions,
    currencyDisplay,
    sendOrderChatMessage,
    markOrderChatRead,
    deleteOrderChatThread,
    refreshOrderChats
  } = useStore();

  const [selectedUserId, setSelectedUserId] = useState<number | null>(initialSelectedUserId || null);
  const [searchQuery, setSearchQuery] = useState('');
  const [listFilter, setListFilter] = useState<'ALL' | 'ACTIVE_CHATS' | 'UNREAD'>('ALL');
  const [messageText, setMessageText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendFeedback, setSendFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [confirmDeleteUserId, setConfirmDeleteUserId] = useState<number | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSelectedUserId && Number.isFinite(initialSelectedUserId)) {
      setSelectedUserId(Number(initialSelectedUserId));
    }
  }, [initialSelectedUserId]);

  const combinedCustomers = useMemo<OrderChatEligibleCustomer[]>(() => {
    const map = new Map<number, OrderChatEligibleCustomer>();

    for (const c of orderChatCustomers) {
      map.set(Number(c.userId), { ...c });
    }

    for (const t of orderChats) {
      const uid = Number(t.userId);
      const existing = map.get(uid);
      const lastMsg = t.messages?.[t.messages.length - 1];
      if (existing) {
        map.set(uid, {
          ...existing,
          hasThread: true,
          unreadByAdmin: t.unreadByAdmin || 0,
          lastMessageText: lastMsg?.text || existing.lastMessageText,
          lastMessageAt: t.updatedAt || lastMsg?.timestamp || existing.lastMessageAt
        });
      } else {
        map.set(uid, {
          userId: uid,
          userFullName: t.userFullName || `کاربر ${uid}`,
          username: t.username,
          userPhone: t.userPhone,
          ordersCount: t.ordersCount || 1,
          latestOrderId: t.latestOrderId || '',
          latestOrderNumber: t.latestOrderNumber || 'ثبت‌شده',
          latestOrderStatus: String(t.latestOrderStatus || 'pending'),
          latestOrderServiceName: 'سفارش ثبت‌شده',
          latestOrderDate: t.updatedAt,
          hasThread: true,
          unreadByAdmin: t.unreadByAdmin || 0,
          lastMessageText: lastMsg?.text,
          lastMessageAt: t.updatedAt
        });
      }
    }

    return Array.from(map.values()).sort((a, b) => {
      if ((b.unreadByAdmin || 0) !== (a.unreadByAdmin || 0)) {
        return (b.unreadByAdmin || 0) - (a.unreadByAdmin || 0);
      }
      const aChatTime = a.lastMessageAt ? new Date(a.lastMessageAt).getTime() : 0;
      const bChatTime = b.lastMessageAt ? new Date(b.lastMessageAt).getTime() : 0;
      if (aChatTime !== bChatTime) return bChatTime - aChatTime;
      const aOrdTime = a.latestOrderDate ? new Date(a.latestOrderDate).getTime() : 0;
      const bOrdTime = b.latestOrderDate ? new Date(b.latestOrderDate).getTime() : 0;
      return bOrdTime - aOrdTime;
    });
  }, [orderChatCustomers, orderChats]);

  useEffect(() => {
    if (!selectedUserId && combinedCustomers.length > 0) {
      const firstWithThread = combinedCustomers.find((c) => c.hasThread) || combinedCustomers[0];
      if (firstWithThread) setSelectedUserId(firstWithThread.userId);
    }
  }, [combinedCustomers, selectedUserId]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return combinedCustomers.filter((c) => {
      if (listFilter === 'ACTIVE_CHATS' && !c.hasThread) return false;
      if (listFilter === 'UNREAD' && (c.unreadByAdmin || 0) === 0) return false;
      if (!q) return true;
      return (
        c.userFullName.toLowerCase().includes(q) ||
        (c.username && c.username.toLowerCase().includes(q)) ||
        String(c.userId).includes(q) ||
        (c.latestOrderNumber && c.latestOrderNumber.toLowerCase().includes(q)) ||
        (c.latestTopupNumber && c.latestTopupNumber.toLowerCase().includes(q))
      );
    });
  }, [combinedCustomers, listFilter, searchQuery]);

  const activeThread: OrderChatThread | undefined = useMemo(
    () => orderChats.find((t) => Number(t.userId) === Number(selectedUserId)),
    [orderChats, selectedUserId]
  );

  const selectedCustomer: OrderChatEligibleCustomer | undefined = useMemo(
    () => combinedCustomers.find((c) => Number(c.userId) === Number(selectedUserId)),
    [combinedCustomers, selectedUserId]
  );

  const selectedCustomerOrders = useMemo(() => {
    if (!selectedUserId) return [];
    return orders.filter(
      (o) => Number(o.userId) === Number(selectedUserId) && o.status !== 'SOFT_DELETED'
    );
  }, [orders, selectedUserId]);

  const selectedCustomerTopups = useMemo(() => {
    if (!selectedUserId) return [];
    return walletTopupRequests.filter((r) => Number(r.telegramId) === Number(selectedUserId));
  }, [walletTopupRequests, selectedUserId]);

  const selectedCustomerWalletTxs = useMemo(() => {
    if (!selectedUserId) return [];
    return walletTransactions.filter((tx) => Number(tx.telegramId) === Number(selectedUserId));
  }, [walletTransactions, selectedUserId]);

  useEffect(() => {
    if (selectedUserId && activeThread && (activeThread.unreadByAdmin || 0) > 0) {
      markOrderChatRead(selectedUserId);
    }
  }, [selectedUserId, activeThread?.unreadByAdmin]);

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [activeThread?.messages?.length, selectedUserId]);

  const totalUnreadCount = useMemo(
    () => orderChats.reduce((acc, t) => acc + (t.unreadByAdmin || 0), 0),
    [orderChats]
  );

  const activeThreadsCount = orderChats.length;

  const renderOrderStatusPill = (status: string) => {
    const normalized = String(status || '').toLowerCase();
    if (normalized === 'approved' || normalized === 'paid_completed') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 text-[10px] font-bold">
          <CheckCircle2 className="w-3 h-3" />
          تأیید شده
        </span>
      );
    }
    if (normalized === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-500/15 text-rose-300 border border-rose-500/30 text-[10px] font-bold">
          <XCircle className="w-3 h-3" />
          رد شده
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-[10px] font-bold">
        <Clock className="w-3 h-3" />
        در حال بررسی
      </span>
    );
  };

  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!selectedUserId || !messageText.trim() || isSending) return;

    setIsSending(true);
    setSendFeedback(null);
    const res = await sendOrderChatMessage(selectedUserId, messageText.trim(), 'مدیریت سفارش‌ها');
    setIsSending(false);

    if (res.success) {
      setMessageText('');
      if (res.telegramDelivered) {
        setSendFeedback({
          type: 'success',
          text: 'پیام با دکمه شیشه‌ای «پاسخ دادن» با موفقیت در تلگرام کاربر ارسال شد.'
        });
      } else {
        setSendFeedback({
          type: 'error',
          text: `پیام در پنل ثبت شد اما ارسال به تلگرام ناموفق بود: ${res.error || 'خطای تلگرام'}`
        });
      }
      setTimeout(() => setSendFeedback(null), 4000);
    } else {
      setSendFeedback({
        type: 'error',
        text: res.error || 'خطا در ارسال پیام.'
      });
    }
  };

  const handleDeleteThread = async (userId: number) => {
    await deleteOrderChatThread(userId);
    setConfirmDeleteUserId(null);
  };

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="bg-slate-900/95 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
        <div>
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-emerald-400" />
            چت آنلاین (سفارش‌ها، بررسی فیش‌ها و کیف پول)
            {totalUnreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[11px] font-bold">
                {totalUnreadCount} پیام جدید
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-400 mt-1">
            متصل به بخش سفارش‌ها، بررسی فیش‌ها و کیف پول (درخواست‌های شارژ و تراکنش‌ها)؛ پاسخ کاربر در تلگرام مستقیم در همین پنل نمایش داده می‌شود.
          </p>
        </div>

        <button
          type="button"
          onClick={() => refreshOrderChats()}
          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className="w-3.5 h-3.5 text-emerald-400" />
          <span>بروزرسانی گفت‌وگوها</span>
        </button>
      </div>

      {/* Main Split Chat Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left / Right Sidebar: Eligible Ordered Customers & Active Threads */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col max-h-[680px]">
          <div className="p-3.5 border-b border-slate-800 space-y-2.5 bg-slate-950/40">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو نام، آیدی تلگرام یا کد سفارش..."
                className="w-full bg-slate-800/90 border border-slate-700 text-white pr-8 pl-3 py-2 rounded-xl text-xs focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-3 gap-1.5 text-[11px]">
              <button
                type="button"
                onClick={() => setListFilter('ALL')}
                className={`py-1.5 px-2 rounded-lg font-bold transition-all cursor-pointer ${
                  listFilter === 'ALL'
                    ? 'bg-emerald-600/20 text-emerald-300 border border-emerald-500/40'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                مشتریان ({combinedCustomers.length})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('ACTIVE_CHATS')}
                className={`py-1.5 px-2 rounded-lg font-bold transition-all cursor-pointer ${
                  listFilter === 'ACTIVE_CHATS'
                    ? 'bg-blue-600/20 text-blue-300 border border-blue-500/40'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                گفت‌وگوها ({activeThreadsCount})
              </button>
              <button
                type="button"
                onClick={() => setListFilter('UNREAD')}
                className={`py-1.5 px-2 rounded-lg font-bold transition-all cursor-pointer ${
                  listFilter === 'UNREAD'
                    ? 'bg-rose-600/20 text-rose-300 border border-rose-500/40'
                    : 'bg-slate-800/60 text-slate-400 hover:text-slate-200'
                }`}
              >
                جدید ({totalUnreadCount})
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-800/70">
            {filteredCustomers.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 space-y-2">
                <ShoppingBag className="w-7 h-7 mx-auto text-slate-600" />
                <div>هیچ کاربر دارای سفارشی در این فیلتر یافت نشد.</div>
              </div>
            ) : (
              filteredCustomers.map((cust) => {
                const isSelected = Number(selectedUserId) === Number(cust.userId);
                return (
                  <button
                    key={cust.userId}
                    type="button"
                    onClick={() => {
                      setSelectedUserId(cust.userId);
                      if (cust.unreadByAdmin > 0) {
                        markOrderChatRead(cust.userId);
                      }
                    }}
                    className={`w-full text-right p-3.5 transition-colors cursor-pointer block ${
                      isSelected
                        ? 'bg-emerald-600/15 border-r-2 border-emerald-500'
                        : 'hover:bg-slate-800/45'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="font-bold text-xs text-white truncate flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span className="truncate">{cust.userFullName}</span>
                      </span>
                      <div className="flex items-center gap-1 shrink-0">
                        {cust.unreadByAdmin > 0 && (
                          <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-bold">
                            {cust.unreadByAdmin}
                          </span>
                        )}
                        {renderOrderStatusPill(cust.latestOrderStatus)}
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 mt-1">
                      <span className="font-mono">
                        {cust.latestOrderNumber} ({cust.ordersCount} سفارش)
                      </span>
                      <span>{cust.username ? `@${cust.username}` : cust.userId}</span>
                    </div>

                    {cust.lastMessageText ? (
                      <div className="text-[11px] text-slate-300 mt-1.5 truncate bg-slate-950/50 px-2 py-1 rounded-lg border border-slate-800/80">
                        {cust.lastMessageText}
                      </div>
                    ) : (
                      <div className="text-[10px] text-slate-500 mt-1">
                        برای شروع گفت‌وگوی سفارش کلیک کنید
                      </div>
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Conversation Window */}
        <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 flex flex-col justify-between min-h-[540px] max-h-[680px]">
          {selectedCustomer ? (
            <>
              {/* Conversation Header + Customer's Registered Orders */}
              <div className="p-4 border-b border-slate-800 space-y-3 bg-slate-950/35">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-white flex items-center gap-2">
                      <span>{selectedCustomer.userFullName}</span>
                      <span className="text-[11px] font-mono text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-lg">
                        ID: {selectedCustomer.userId}
                      </span>
                    </h4>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400 mt-1">
                      <span>آیدی تلگرام: {selectedCustomer.username ? `@${selectedCustomer.username}` : 'ندارد'}</span>
                      <span>تعداد سفارش ثبت‌شده: {selectedCustomer.ordersCount}</span>
                    </div>
                  </div>

                  {activeThread && (
                    <div>
                      {confirmDeleteUserId === selectedCustomer.userId ? (
                        <div className="flex items-center gap-1.5 bg-rose-950/60 border border-rose-500/40 px-2.5 py-1 rounded-xl text-[11px]">
                          <span className="text-rose-200 font-bold">پاک کردن تاریخچه چت؟</span>
                          <button
                            type="button"
                            onClick={() => handleDeleteThread(selectedCustomer.userId)}
                            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
                          >
                            بله
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteUserId(null)}
                            className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 cursor-pointer"
                          >
                            خیر
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteUserId(selectedCustomer.userId)}
                          className="px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-rose-950/50 text-slate-400 hover:text-rose-300 border border-slate-700 hover:border-rose-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>حذف گفت‌وگو</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Summary of customer's orders & wallet top-ups / transactions */}
                <div className="space-y-2">
                  {selectedCustomerOrders.length > 0 && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      {selectedCustomerOrders.slice(0, 6).map((ord) => (
                        <div
                          key={ord.id}
                          className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-800/70 border border-slate-700/80 text-[10px] flex items-center gap-2"
                        >
                          <Hash className="w-3 h-3 text-blue-400" />
                          <span className="font-mono text-white font-bold">{ord.orderNumber}</span>
                          <span className="text-slate-300 max-w-[140px] truncate">{ord.productName}</span>
                          <span className="text-emerald-300 font-bold">
                            {formatCurrency(ord.finalPriceToman, currencyDisplay)}
                          </span>
                          {renderOrderStatusPill(ord.status)}
                        </div>
                      ))}
                    </div>
                  )}

                  {(selectedCustomerTopups.length > 0 || selectedCustomerWalletTxs.length > 0 || (selectedCustomer.walletBalanceToman || 0) > 0) && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1">
                      <div className="shrink-0 px-2.5 py-1.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[10px] flex items-center gap-1.5 text-amber-200 font-bold">
                        <Wallet className="w-3 h-3 text-amber-400" />
                        <span>موجودی کیف پول:</span>
                        <span className="font-mono text-white">
                          {Number(selectedCustomer.walletBalanceToman || 0).toLocaleString('fa-IR')} تومان
                        </span>
                      </div>
                      {selectedCustomerTopups.slice(0, 4).map((req) => (
                        <div
                          key={req.id}
                          className="shrink-0 px-2.5 py-1.5 rounded-xl bg-slate-800/80 border border-amber-500/25 text-[10px] flex items-center gap-1.5"
                        >
                          <span className="font-mono text-amber-300 font-bold">شارژ #{req.requestNumber}</span>
                          <span className="text-slate-200 font-mono">
                            {Number(req.approvedAmountToman ?? req.requestedAmountToman ?? 0).toLocaleString('fa-IR')} ت
                          </span>
                          <span
                            className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                              req.status === 'APPROVED'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : req.status === 'REJECTED'
                                ? 'bg-rose-500/20 text-rose-300'
                                : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            {req.status === 'APPROVED' ? 'تأییدشده' : req.status === 'REJECTED' ? 'ردشده' : 'در انتظار'}
                          </span>
                        </div>
                      ))}
                      {selectedCustomerWalletTxs.slice(0, 3).map((tx) => (
                        <div
                          key={tx.id}
                          className="shrink-0 px-2 py-1.5 rounded-xl bg-slate-800/60 border border-cyan-500/20 text-[10px] flex items-center gap-1 text-cyan-200"
                        >
                          <span>{tx.direction === 'CREDIT' ? '+' : '-'}</span>
                          <span className="font-mono font-bold">{Number(tx.amountToman || 0).toLocaleString('fa-IR')} ت</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Messages Feed */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-950/20">
                {!activeThread || activeThread.messages.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12 text-slate-500 space-y-2">
                    <MessageSquare className="w-9 h-9 text-slate-600" />
                    <div className="text-xs font-semibold text-slate-300">
                      هنوز پیامی در چت آنلاین سفارش این کاربر رد و بدل نشده است.
                    </div>
                    <div className="text-[11px] text-slate-500 max-w-md">
                      با ارسال اولین پیام از کادر پایین، پیام مستقیماً به ربات تلگرام کاربر ارسال شده و زیر آن دکمه شیشه‌ای «پاسخ دادن» برای مشتری نمایش داده می‌شود.
                    </div>
                  </div>
                ) : (
                  activeThread.messages.map((msg) => {
                    const isAdmin = msg.sender === 'ADMIN';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isAdmin ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`max-w-[82%] p-3 rounded-2xl text-xs leading-relaxed shadow-sm ${
                            isAdmin
                              ? 'bg-emerald-600 text-white rounded-br-none'
                              : 'bg-slate-800 text-slate-100 border border-slate-700 rounded-bl-none'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-4 text-[10px] opacity-80 mb-1 font-semibold">
                            <span>
                              {isAdmin ? `🛡 ${msg.adminName || 'مدیریت سفارش‌ها'}` : `👤 ${selectedCustomer.userFullName}`}
                            </span>
                            <span>{new Date(msg.timestamp).toLocaleString('fa-IR')}</span>
                          </div>
                          {msg.mediaUrl && (
                            <div className="mb-2 rounded-xl overflow-hidden border border-slate-700/60 bg-black/40 p-2 text-[11px] text-slate-300">
                              📷 فایل تصویر ضمیمه شده ({msg.mediaUrl})
                            </div>
                          )}
                          <div className="whitespace-pre-wrap break-words">{msg.text}</div>
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              {/* Send Message Bar */}
              <div className="p-4 border-t border-slate-800 bg-slate-900 space-y-2">
                {sendFeedback && (
                  <div
                    className={`px-3 py-2 rounded-xl text-[11px] flex items-center gap-2 border ${
                      sendFeedback.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    }`}
                  >
                    {sendFeedback.type === 'success' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 shrink-0" />
                    )}
                    <span>{sendFeedback.text}</span>
                  </div>
                )}

                <form onSubmit={handleSendMessage} className="flex items-end gap-2">
                  <textarea
                    rows={2}
                    placeholder="پیام خود درباره سفارش کاربر را بنویسید... (زیر پیام در تلگرام دکمه «پاسخ دادن» نمایش داده می‌شود)"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && !e.shiftKey) {
                        e.preventDefault();
                        handleSendMessage();
                      }
                    }}
                    className="flex-1 bg-slate-800 border border-slate-700 text-white px-3.5 py-2.5 rounded-xl text-xs focus:outline-none focus:border-emerald-500 resize-none"
                    required
                  />
                  <button
                    type="submit"
                    disabled={isSending || !messageText.trim()}
                    className="px-5 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 shadow-md cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSending ? 'در حال ارسال...' : 'ارسال پیام'}</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8 text-slate-500 text-xs space-y-2">
              <MessageSquare className="w-10 h-10 text-slate-700" />
              <div>یک کاربر دارای سفارش را از ستون سمت راست انتخاب کنید تا گفت‌وگوی سفارش او باز شود.</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
