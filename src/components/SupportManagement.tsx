import React, { useState, useEffect } from 'react';
import {
  MessageSquare,
  Send,
  Trash2,
  ToggleLeft,
  ToggleRight,
  AlertTriangle,
  CheckCircle2,
  X,
  ShoppingBag
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { OrderOnlineChat } from './OrderOnlineChat';
import { resolveMediaUrl } from '../utils/media';

interface SupportManagementProps {
  initialTab?: 'tickets' | 'order_chat';
  initialOrderChatUserId?: number | null;
}

export const SupportManagement: React.FC<SupportManagementProps> = ({
  initialTab = 'tickets',
  initialOrderChatUserId = null
}) => {
  const {
    supportTickets,
    replySupportTicket,
    orderChats,
    supportSettings,
    updateSupportSettings,
    purgeAllSupportChats
  } = useStore();

  const [activeTab, setActiveTab] = useState<'tickets' | 'order_chat'>(initialTab);
  const [selectedTicketId, setSelectedTicketId] = useState<string>(supportTickets[0]?.id || '');
  const [replyText, setReplyText] = useState('');
  const [savingSwitchKey, setSavingSwitchKey] = useState<'tickets' | 'order_chat' | null>(null);
  const [confirmPurgeModalOpen, setConfirmPurgeModalOpen] = useState(false);
  const [isPurging, setIsPurging] = useState(false);
  const [purgeFeedback, setPurgeFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab, initialOrderChatUserId]);

  const currentTicket = supportTickets.find((t) => t.id === selectedTicketId) || supportTickets[0];
  const openTicketsCount = supportTickets.filter((t) => t.status === 'OPEN').length;
  const unreadOrderChatCount = orderChats.reduce((acc, t) => acc + (t.unreadByAdmin || 0), 0);

  const handleSendReply = (e: React.FormEvent) => {
    e.preventDefault();
    if (!replyText.trim() || !currentTicket) return;
    replySupportTicket(currentTicket.id, replyText);
    setReplyText('');
  };

  const handleToggleTickets = async () => {
    if (savingSwitchKey) return;
    setSavingSwitchKey('tickets');
    await updateSupportSettings({ ticketsEnabled: !supportSettings.ticketsEnabled });
    setSavingSwitchKey(null);
  };

  const handleToggleOrderChat = async () => {
    if (savingSwitchKey) return;
    setSavingSwitchKey('order_chat');
    await updateSupportSettings({ orderChatEnabled: !supportSettings.orderChatEnabled });
    setSavingSwitchKey(null);
  };

  const handleConfirmPurgeAllChats = async () => {
    if (isPurging) return;
    setIsPurging(true);
    setPurgeFeedback(null);
    const res = await purgeAllSupportChats('مدیریت پنل');
    setIsPurging(false);
    setConfirmPurgeModalOpen(false);
    if (res.success) {
      setSelectedTicketId('');
      setPurgeFeedback({
        type: 'success',
        text: `پاکسازی کامل چت‌ها انجام شد (${res.ticketsCleared || 0} تیکت و ${res.orderChatsCleared || 0} گفتگو حذف و به ${res.notifiedUsers || 0} کاربر اطلاع‌رسانی شد).`
      });
    } else {
      setPurgeFeedback({
        type: 'error',
        text: res.error || 'خطا در پاکسازی کامل چت‌های کاربران'
      });
    }
    window.setTimeout(() => setPurgeFeedback(null), 7000);
  };

  return (
    <div className="space-y-5">
      {/* Header + Controls */}
      <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-blue-400 shrink-0" />
            <span>پشتیبانی آنلاین و چت سفارش‌های کاربران</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            مدیریت مستقل تیکت‌های پشتیبانی و چت آنلاین سفارش‌ها، تنظیم وضعیت فعال/غیرفعال هر بخش در ربات و پاکسازی یکپارچه گفتگوها
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmPurgeModalOpen(true)}
          className="px-4 py-2 rounded-xl bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/40 text-rose-200 text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors shrink-0 whitespace-nowrap"
        >
          <Trash2 className="w-4 h-4 text-rose-400" />
          <span>پاکسازی کامل چت‌های کاربران</span>
        </button>
      </div>

      {/* Independent Switches Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>پشتیبانی تیکتی در ربات</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className={supportSettings.ticketsEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                {supportSettings.ticketsEnabled ? 'فعال' : 'غیرفعال'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              امکان ارسال پیام و تیکت جدید توسط کاربران از بخش پشتیبانی ربات
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleTickets}
            disabled={savingSwitchKey === 'tickets'}
            aria-pressed={supportSettings.ticketsEnabled}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer transition-colors shrink-0"
          >
            {supportSettings.ticketsEnabled ? (
              <>
                <ToggleRight className="w-5 h-5 text-emerald-400" />
                <span>روشن</span>
              </>
            ) : (
              <>
                <ToggleLeft className="w-5 h-5 text-slate-400" />
                <span>خاموش</span>
              </>
            )}
          </button>
        </div>

        <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-white flex items-center gap-2">
              <span>چت آنلاین سفارش‌ها در ربات</span>
              <span aria-hidden="true" className="text-slate-600">·</span>
              <span className={supportSettings.orderChatEnabled ? 'text-emerald-400' : 'text-rose-400'}>
                {supportSettings.orderChatEnabled ? 'فعال' : 'غیرفعال'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 mt-0.5">
              امکان گفتگوی مستقیم کاربران دارای سفارش ثبت‌شده با تیم پشتیبانی
            </p>
          </div>
          <button
            type="button"
            onClick={handleToggleOrderChat}
            disabled={savingSwitchKey === 'order_chat'}
            aria-pressed={supportSettings.orderChatEnabled}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer transition-colors shrink-0"
          >
            {supportSettings.orderChatEnabled ? (
              <>
                <ToggleRight className="w-5 h-5 text-emerald-400" />
                <span>روشن</span>
              </>
            ) : (
              <>
                <ToggleLeft className="w-5 h-5 text-slate-400" />
                <span>خاموش</span>
              </>
            )}
          </button>
        </div>
      </div>

      {purgeFeedback && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-center gap-2 ${
            purgeFeedback.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
          }`}
        >
          {purgeFeedback.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          )}
          <span>{purgeFeedback.text}</span>
        </div>
      )}

      {/* Tabs Switcher: Tickets | Order Online Chat */}
      <div className="bg-slate-900 p-2 rounded-2xl border border-slate-800 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setActiveTab('tickets')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${
            activeTab === 'tickets'
              ? 'bg-blue-600 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>پشتیبانی تیکتی</span>
          <span className="font-mono tabular-nums text-[11px] opacity-90">
            ({openTicketsCount} باز)
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('order_chat')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${
            activeTab === 'order_chat'
              ? 'bg-emerald-600 text-white'
              : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white'
          }`}
        >
          <ShoppingBag className="w-4 h-4" />
          <span>چت آنلاین سفارش‌ها</span>
          {unreadOrderChatCount > 0 && (
            <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-mono tabular-nums">
              {unreadOrderChatCount}
            </span>
          )}
        </button>
      </div>

      {activeTab === 'order_chat' ? (
        <OrderOnlineChat initialSelectedUserId={initialOrderChatUserId} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Ticket List */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden divide-y divide-slate-800">
            <div className="p-4 text-xs font-bold text-white font-mono tabular-nums">
              تیکت‌ها ({supportTickets.length})
            </div>
            <div className="max-h-[500px] overflow-y-auto divide-y divide-slate-800/60">
              {supportTickets.length === 0 ? (
                <div className="p-8 text-center text-slate-500 text-xs">
                  هیچ تیکتی ثبت نشده است.
                </div>
              ) : (
                supportTickets.map((t) => (
                  <div
                    key={t.id}
                    onClick={() => setSelectedTicketId(t.id)}
                    className={`p-3.5 cursor-pointer transition-colors ${
                      currentTicket?.id === t.id ? 'bg-blue-600/15' : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-white">{t.userFullName}</span>
                      <span
                        className={`text-[11px] font-medium ${
                          t.status === 'OPEN' ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {t.status === 'OPEN' ? 'پاسخ داده نشده' : 'پاسخ داده شده'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-300 font-medium truncate">{t.subject}</div>
                    <div className="text-[10px] text-slate-400 mt-1 font-mono tabular-nums">
                      {new Date(t.updatedAt).toLocaleString('fa-IR')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Conversation Box */}
          {currentTicket ? (
            <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 p-5 flex flex-col justify-between space-y-4">
              <div>
                <div className="border-b border-slate-800 pb-3 flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-white">{currentTicket.subject}</h3>
                    <div className="text-xs text-slate-400 mt-0.5 font-mono tabular-nums">
                      کاربر: {currentTicket.userFullName} (@{currentTicket.username || 'ندارد'}) · شناسه: {currentTicket.userId}
                    </div>
                  </div>
                </div>

                {/* Chat messages */}
                <div className="space-y-3 py-4 max-h-[350px] overflow-y-auto">
                  {currentTicket.messages.map((msg, idx) => {
                    const resolvedUrl = msg.mediaUrl ? resolveMediaUrl(msg.mediaUrl) : '';
                    const isSafeImage = Boolean(
                      resolvedUrl &&
                      !msg.mediaUrl?.startsWith('telegram_file:') &&
                      msg.mediaType !== 'video'
                    );
                    return (
                      <div
                        key={idx}
                        className={`flex flex-col ${
                          msg.sender === 'ADMIN' ? 'items-end' : 'items-start'
                        }`}
                      >
                        <div
                          className={`max-w-[85%] p-3 rounded-2xl text-xs leading-relaxed ${
                            msg.sender === 'ADMIN'
                              ? 'bg-blue-600 text-white rounded-br-none'
                              : 'bg-slate-800 text-slate-200 rounded-bl-none'
                          }`}
                        >
                          <div className="text-[10px] opacity-75 mb-1 font-semibold">
                            {msg.sender === 'ADMIN' ? 'پشتیبان فروشگاه' : currentTicket.userFullName}
                          </div>
                          {isSafeImage && (
                            <div className="mb-2 rounded-xl overflow-hidden bg-black/40">
                              <img
                                src={resolvedUrl}
                                alt="ضمیمه تیکت"
                                referrerPolicy="no-referrer"
                                className="max-h-48 w-full object-cover rounded-lg"
                              />
                            </div>
                          )}
                          <div className="whitespace-pre-wrap">{msg.text}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Reply Input */}
              <form onSubmit={handleSendReply} className="flex gap-2">
                <input
                  type="text"
                  placeholder="پاسخ خود را بنویسید..."
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  className="flex-1 bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>ارسال</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 p-8 text-center text-slate-500 text-xs">
              تیکتی انتخاب نشده است.
            </div>
          )}
        </div>
      )}

      {/* Confirmation Modal for Full Chat Purge */}
      {confirmPurgeModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/40 rounded-2xl p-6 max-w-md w-full space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                تأیید پاکسازی کامل چت‌های کاربران
              </h3>
              <button
                type="button"
                onClick={() => setConfirmPurgeModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              با تأیید این عملیات، تمام تیکت‌های پشتیبانی و گفت‌وگوهای چت آنلاین سفارش‌ها از دیتابیس پاکسازی شده و پیام اطلاع‌رسانی{' '}
              <span className="text-amber-300 font-semibold">«مکالمات شما با مدیران به‌صورت خودکار پاکسازی شد.»</span>{' '}
              برای کاربران دارای گفتگو در تلگرام ارسال می‌شود.
            </p>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPurgeModalOpen(false)}
                disabled={isPurging}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmPurgeAllChats}
                disabled={isPurging}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isPurging ? 'در حال پاکسازی...' : 'بله، پاکسازی کامل انجام شود'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

