import React, { useState, useRef, useEffect } from 'react';
import {
  Activity,
  ShoppingBag,
  Eye,
  EyeOff,
  Coins,
  Smartphone,
  ShieldCheck,
  Power,
  Key,
  Bell,
  Wallet,
  MessageSquare,
  Download
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BotTokenModal } from './BotTokenModal';
import { TabType } from './Sidebar';

interface HeaderProps {
  onOpenSimulator: () => void;
  onNavigate?: (
    tab: TabType,
    opts?: { orderSubMenu?: 'ORDERS' | 'RECEIPTS' | 'WALLET_TOPUP'; supportTab?: 'tickets' | 'order_chat' }
  ) => void;
}

export const Header: React.FC<HeaderProps> = ({ onOpenSimulator, onNavigate }) => {
  const {
    settings,
    botStatus,
    toggleProductView,
    toggleStoreOpen,
    currencyDisplay,
    setCurrencyDisplay,
    panelSwitches,
    toggleSwitchValue,
    walletTopupRequests,
    orderChats,
    orders
  } = useStore();

  const [isTokenModalOpen, setIsTokenModalOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const [deferredInstallPrompt, setDeferredInstallPrompt] = useState<any>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredInstallPrompt(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  const pendingTopups = walletTopupRequests.filter((r) => r.status === 'PENDING');
  const pendingOrdersCount = orders.filter(
    (o) =>
      o.status === 'PENDING_APPROVAL' &&
      !o.isFreeTest &&
      o.productId !== 'srv_free_test' &&
      !String(o.orderNumber || '').startsWith('TEST-')
  ).length;
  const unreadChatCount = orderChats.reduce((acc, t) => acc + (t.unreadByAdmin || 0), 0);
  const totalNotifCount = pendingTopups.length + (unreadChatCount > 0 ? unreadChatCount : 0) + (pendingOrdersCount > 0 ? pendingOrdersCount : 0);

  return (
    <header className="min-h-16 py-2 bg-slate-900/90 backdrop-blur-md border-b border-slate-800 px-3 sm:px-4 lg:px-8 flex flex-wrap items-center justify-between gap-2 sticky top-0 z-30">
      {/* Title & Brand */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/20 text-white font-bold text-base sm:text-lg shrink-0">
          🤖
        </div>
        <div className="min-w-0">
          <h1 className="text-sm sm:text-base font-bold text-white flex items-center gap-2 truncate">
            <span className="truncate">پنل مدیریت ربات فروشگاهی تلگرام</span>
            <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-mono shrink-0">
              aiogram 3.4
            </span>
          </h1>
          <p className="text-xs text-slate-400 hidden md:block">
            کنترل یکپارچه فروشگاه، کیف پول، سفارش‌ها، پشتیبانی آنلاین و رضایت مشتری
          </p>
        </div>
      </div>

      {/* Quick Action Switches & Controls */}
      <div className="flex flex-wrap items-center gap-1.5 sm:gap-3">
        {/* Currency Switcher */}
        <div className="flex items-center bg-slate-800/80 p-1 rounded-lg border border-slate-700/60 text-xs">
          <button
            onClick={() => setCurrencyDisplay('TOMAN')}
            className={`px-2 sm:px-2.5 py-1 rounded font-medium transition-all ${
              currencyDisplay === 'TOMAN'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            تومان
          </button>
          <button
            onClick={() => setCurrencyDisplay('RIAL')}
            className={`px-2 sm:px-2.5 py-1 rounded font-medium transition-all ${
              currencyDisplay === 'RIAL'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            ریال
          </button>
        </div>

        {/* Product View Switch (مستقل از فروش) */}
        <button
          onClick={toggleProductView}
          title="سوئیچ مستقل مشاهده محصولات"
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            settings.isProductViewEnabled
              ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20'
              : 'bg-rose-500/10 text-rose-400 border-rose-500/30 hover:bg-rose-500/20'
          }`}
        >
          {settings.isProductViewEnabled ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden md:inline">مشاهده محصولات:</span> فعال
            </>
          ) : (
            <>
              <EyeOff className="w-3.5 h-3.5" />
              <span className="hidden md:inline">مشاهده محصولات:</span> غیرفعال
            </>
          )}
        </button>

        {/* Global Store Sales Switch (کل فروشگاه) */}
        <button
          onClick={toggleStoreOpen}
          title="سوئیچ کلی فروشگاه (باز / بسته)"
          className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${
            settings.isStoreOpen
              ? 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30 hover:bg-cyan-500/20'
              : 'bg-amber-500/10 text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
          }`}
        >
          <Power className="w-3.5 h-3.5" />
          <span className="hidden md:inline">فروشگاه:</span> {settings.isStoreOpen ? 'باز 🟢' : 'بسته 🔒'}
        </button>

        {/* Dynamic Custom Header Switches from Panel Builder */}
        {panelSwitches
          .filter(
            (sw) =>
              sw.displayLocation === 'HEADER' &&
              sw.isVisible &&
              sw.key !== 'is_store_open' &&
              sw.key !== 'is_product_view_enabled'
          )
          .map((sw) => {
            const isChecked = Boolean(sw.currentValue);
            return (
              <button
                key={sw.id}
                onClick={() => toggleSwitchValue(sw.id)}
                title={sw.description}
                className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${
                  isChecked
                    ? 'bg-indigo-500/10 text-indigo-300 border-indigo-500/30 hover:bg-indigo-500/20'
                    : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                <span>{sw.title}:</span>
                <span className="font-bold">
                  {isChecked ? sw.stateLabels?.onLabel || 'روشن' : sw.stateLabels?.offLabel || 'خاموش'}
                </span>
              </button>
            );
          })}

        {/* Bot Status & Token Configuration Button */}
        <button
          onClick={() => setIsTokenModalOpen(true)}
          title={`تنظیمات امن ربات تلگرام - وضعیت: ${botStatus.status === 'ACTIVE' ? 'فعال' : botStatus.status === 'STOPPED' ? 'متوقف' : 'خطا/بررسی'}`}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
        >
          {botStatus.status === 'ACTIVE' && (
            <span className="flex items-center gap-1 text-emerald-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span className="hidden sm:inline">ربات:</span> فعال 🟢
            </span>
          )}
          {botStatus.status === 'STOPPED' && (
            <span className="flex items-center gap-1 text-rose-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-rose-400"></span>
              <span className="hidden sm:inline">ربات:</span> متوقف 🔴
            </span>
          )}
          {botStatus.status === 'ERROR' && (
            <span className="flex items-center gap-1 text-amber-400 font-bold">
              <span className="w-2 h-2 rounded-full bg-amber-400"></span>
              <span className="hidden sm:inline">ربات:</span> خطا 🟡
            </span>
          )}
          <Key className="w-3.5 h-3.5 text-blue-400 mr-1" />
        </button>

        {/* Notifications Bell (Wallet Top-Up Requests, Pending Orders, Unread Chats) */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setIsNotifOpen((prev) => !prev)}
            title="اعلان‌های شارژ کیف پول، سفارش‌ها و چت آنلاین"
            className={`relative flex items-center justify-center p-2 rounded-lg border transition-all cursor-pointer ${
              totalNotifCount > 0
                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40 hover:bg-amber-500/25'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
          >
            <Bell className="w-4 h-4" />
            {totalNotifCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow">
                {totalNotifCount > 99 ? '99+' : totalNotifCount}
              </span>
            )}
          </button>

          {isNotifOpen && (
            <div className="absolute left-0 mt-2 w-80 max-w-[90vw] bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl overflow-hidden z-50">
              <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-amber-400" />
                  اعلان‌های پنل
                </span>
                {pendingTopups.length > 0 && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/30">
                    {pendingTopups.length} شارژ کیف پول جدید
                  </span>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto divide-y divide-slate-800/80 text-xs">
                {pendingTopups.map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      onNavigate?.('orders', { orderSubMenu: 'WALLET_TOPUP' });
                    }}
                    className="w-full text-right p-3 hover:bg-slate-800/70 transition cursor-pointer flex items-start gap-2.5"
                  >
                    <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                      <Wallet className="w-4 h-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="font-bold text-white truncate">
                        درخواست شارژ کیف پول #{req.requestNumber}
                      </div>
                      <div className="text-[11px] text-slate-300 truncate mt-0.5">
                        {req.customerName} — {Number(req.requestedAmountToman || 0).toLocaleString('fa-IR')} تومان
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                        {new Date(req.createdAt).toLocaleString('fa-IR', { timeZone: 'Asia/Tehran', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  </button>
                ))}

                {unreadChatCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      onNavigate?.('support', { supportTab: 'order_chat' });
                    }}
                    className="w-full text-right p-3 hover:bg-slate-800/70 transition cursor-pointer flex items-center gap-2.5"
                  >
                    <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 flex items-center justify-center shrink-0">
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white">{unreadChatCount} پیام خوانده‌نشده در چت آنلاین</div>
                      <div className="text-[10px] text-slate-400">برای مشاهده و پاسخ کلیک کنید</div>
                    </div>
                  </button>
                )}

                {pendingOrdersCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotifOpen(false);
                      onNavigate?.('orders', { orderSubMenu: 'RECEIPTS' });
                    }}
                    className="w-full text-right p-3 hover:bg-slate-800/70 transition cursor-pointer flex items-center gap-2.5"
                  >
                    <div className="w-8 h-8 rounded-lg bg-indigo-500/15 text-indigo-400 border border-indigo-500/30 flex items-center justify-center shrink-0">
                      <ShoppingBag className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-bold text-white">{pendingOrdersCount} فیش سفارش در انتظار بررسی</div>
                      <div className="text-[10px] text-slate-400">ورود مستقیم به صف بررسی فیش‌ها</div>
                    </div>
                  </button>
                )}

                {totalNotifCount === 0 && (
                  <div className="p-6 text-center text-slate-500 text-[11px]">
                    همه اعلان‌ها بررسی شده‌اند؛ درخواست جدیدی در انتظار نیست.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* PWA Install Trigger (only visible when browser offers install) */}
        {deferredInstallPrompt && (
          <button
            type="button"
            onClick={async () => {
              deferredInstallPrompt.prompt();
              await deferredInstallPrompt.userChoice;
              setDeferredInstallPrompt(null);
            }}
            title="نصب اپلیکیشن پنل مدیریت"
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">نصب اپ</span>
          </button>
        )}

        {/* Bot Live Simulator Trigger Button */}
        <button
          onClick={onOpenSimulator}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-600/20 hover:from-blue-500 hover:to-indigo-500 transition-all cursor-pointer"
        >
          <Smartphone className="w-4 h-4" />
          <span className="hidden sm:inline">شبیه‌ساز زنده ربات</span>
        </button>
      </div>

      {/* Bot Token Modal */}
      <BotTokenModal
        isOpen={isTokenModalOpen}
        onClose={() => setIsTokenModalOpen(false)}
      />
    </header>
  );
};
