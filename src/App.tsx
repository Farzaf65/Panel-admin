import React, { useState } from 'react';
import { StoreProvider } from './context/StoreContext';
import { Header } from './components/Header';
import { Sidebar, TabType } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { RevenueManagement } from './components/RevenueManagement';
import { ProductManagement } from './components/ProductManagement';
import { ConfigManagement } from './components/ConfigManagement';
import { OrderManagement } from './components/OrderManagement';
import { SatisfactionManagement } from './components/SatisfactionManagement';
import { DiscountManagement } from './components/DiscountManagement';
import { UserManagement } from './components/UserManagement';
import { BroadcastManagement } from './components/BroadcastManagement';
import { SupportManagement } from './components/SupportManagement';
import { AuditAndBackup } from './components/AuditAndBackup';
import { CodeViewer } from './components/CodeViewer';
import { BotSimulator } from './components/BotSimulator';
import { PanelBuilder } from './components/PanelBuilder';
import { BotSwitchBuilder } from './components/BotSwitchBuilder';
import { VisualBotBuilder } from './components/VisualBotBuilder';
import { QuickInventoryRecharge } from './components/QuickInventoryRecharge';
import { BotGuideTextsManagement } from './components/BotGuideTextsManagement';
import { ReferralManagement } from './components/ReferralManagement';
import { FraudBlacklistManagement } from './components/FraudBlacklistManagement';
import { WebBrowsingSupportPanel } from './components/WebBrowsingSupportPanel';
import { Menu, Smartphone, Sliders, Layers } from 'lucide-react';

export default function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('dashboard');
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  const [isSimulatorOpen, setIsSimulatorOpen] = useState(false);
  const [supportInitialTab, setSupportInitialTab] = useState<'tickets' | 'order_chat'>('tickets');
  const [supportOrderChatUserId, setSupportOrderChatUserId] = useState<number | null>(null);
  const [ordersInitialSubMenu, setOrdersInitialSubMenu] = useState<'ORDERS' | 'RECEIPTS' | 'WALLET_TOPUP'>('ORDERS');

  const handleOpenOrderChat = (userId: number) => {
    setSupportOrderChatUserId(userId);
    setSupportInitialTab('order_chat');
    setCurrentTab('support');
  };

  const handleHeaderNavigate = (tab: TabType, opts?: { orderSubMenu?: 'ORDERS' | 'RECEIPTS' | 'WALLET_TOPUP'; supportTab?: 'tickets' | 'order_chat' }) => {
    if (opts?.orderSubMenu) setOrdersInitialSubMenu(opts.orderSubMenu);
    if (opts?.supportTab) setSupportInitialTab(opts.supportTab);
    setCurrentTab(tab);
  };

  const renderActiveTab = () => {
    switch (currentTab) {
      case 'dashboard':
        return (
          <Dashboard
            onNavigate={(tab: TabType) => {
              if (tab === 'support') setSupportInitialTab('tickets');
              setCurrentTab(tab);
            }}
            onOpenSimulator={() => setIsSimulatorOpen(true)}
          />
        );
      case 'revenue':
        return <RevenueManagement />;
      case 'products':
        return <ProductManagement />;
      case 'configs':
        return <ConfigManagement />;
      case 'quick_recharge':
        return <QuickInventoryRecharge />;
      case 'orders':
        return (
          <OrderManagement
            onOpenOrderChat={handleOpenOrderChat}
            initialSubMenu={ordersInitialSubMenu}
          />
        );
      case 'satisfaction':
        return <SatisfactionManagement />;
      case 'discounts':
        return <DiscountManagement />;
      case 'referrals':
        return <ReferralManagement />;
      case 'fraud_blacklist':
        return <FraudBlacklistManagement />;
      case 'users':
        return <UserManagement />;
      case 'broadcast':
        return <BroadcastManagement />;
      case 'support':
        return (
          <SupportManagement
            initialTab={supportInitialTab}
            initialOrderChatUserId={supportOrderChatUserId}
          />
        );
      case 'audit':
        return <AuditAndBackup />;
      case 'code':
        return <CodeViewer />;
      case 'builder':
        return <PanelBuilder />;
      case 'bot_switches':
        return <BotSwitchBuilder onNavigateToWorkflows={() => setCurrentTab('visual_builder')} />;
      case 'visual_builder':
        return <VisualBotBuilder onNavigateToMenus={() => setCurrentTab('bot_switches')} />;
      case 'bot_guide_texts':
        return <BotGuideTextsManagement />;
      case 'web_browsing_support':
        return <WebBrowsingSupportPanel />;
      case 'simulator':
        return (
          <div className="space-y-4">
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center justify-center mx-auto">
                <Smartphone className="w-6 h-6" />
              </div>
              <h2 className="text-base font-bold text-white">شبیه‌ساز زنده ربات فروشگاهی تلگرام</h2>
              <p className="text-xs text-slate-400 max-w-lg mx-auto leading-relaxed">
                در این بخش می‌توانید فرآیندهای شروع ربات، مشاهده سرویس‌ها، خرید با کیف پول یا کارت‌به‌کارت و ثبت رضایت مشتری را آزمایش کنید.
              </p>
              <button
                onClick={() => setIsSimulatorOpen(true)}
                className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/20 cursor-pointer"
              >
                باز کردن پنجره تعاملی گوشی موبایل 📱
              </button>
            </div>
            <BotSimulator onClose={() => setCurrentTab('dashboard')} />
          </div>
        );
      default: {
        // If currentTab matches a custom section
        return (
          <div className="space-y-6">
            <div className="bg-slate-900 p-6 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center">
                  <Layers className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-white">بخش سفارشی: {currentTab}</h2>
                  <p className="text-xs text-slate-400">
                    این بخش به صورت پویا توسط سازنده پنل تعریف شده است.
                  </p>
                </div>
              </div>
              <div className="p-4 rounded-xl bg-slate-800/40 border border-slate-700/40 text-xs text-slate-300 leading-relaxed">
                💡 این ماژول توسعه‌پذیر آماده است تا عملکردهای اختصاصی جدید شما به آن متصل گردد. می‌توانید از طریق تب «سازنده پویا و شخصی‌ساز پنل» سوئیچ‌ها و تنظیمات دلخواه را به این بخش تخصیص دهید.
              </div>
            </div>
          </div>
        );
      }
    }
  };

  return (
    <StoreProvider>
      <div className="min-h-screen bg-[#0b0f19] text-slate-100 flex flex-col font-sans" dir="rtl">
        {/* Top Header */}
        <Header
          onOpenSimulator={() => setIsSimulatorOpen(true)}
          onNavigate={handleHeaderNavigate}
        />

        {/* Main Layout Container */}
        <div className="flex-1 flex overflow-hidden">
          {/* Sidebar */}
          <Sidebar
            currentTab={currentTab}
            setCurrentTab={(tab) => {
              if (tab === 'simulator') {
                setIsSimulatorOpen(true);
              } else {
                if (tab === 'support') setSupportInitialTab('tickets');
                setCurrentTab(tab);
              }
            }}
            isOpenMobile={isOpenMobile}
            setIsOpenMobile={setIsOpenMobile}
          />

          {/* Main Content Area */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
            {/* Mobile Nav Toggle */}
            <div className="lg:hidden flex items-center justify-between pb-4 mb-4 border-b border-slate-800">
              <button
                onClick={() => setIsOpenMobile(true)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800 text-slate-200 text-xs font-semibold"
              >
                <Menu className="w-4 h-4" />
                <span>فهرست بخش‌های پنل</span>
              </button>

              <button
                onClick={() => setIsSimulatorOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>شبیه‌ساز</span>
              </button>
            </div>

            {/* Active Sub-Page Component */}
            {renderActiveTab()}
          </main>
        </div>

        {/* Live Bot Simulator Floating Modal */}
        {isSimulatorOpen && (
          <BotSimulator onClose={() => setIsSimulatorOpen(false)} />
        )}
      </div>
    </StoreProvider>
  );
}
