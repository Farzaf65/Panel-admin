import React, { useState, useEffect } from 'react';
import {
  LayoutDashboard,
  CircleDollarSign,
  Package,
  KeyRound,
  ClipboardList,
  Users2,
  HeartHandshake,
  Tag,
  Users,
  Send,
  MessageSquare,
  FileSpreadsheet,
  Terminal,
  Smartphone,
  CheckCircle2,
  Sliders,
  ChevronDown,
  ChevronLeft,
  Server,
  TrendingUp,
  Gift,
  Shield,
  Activity,
  Layers,
  Globe,
  Settings,
  FolderTree,
  GitFork,
  Workflow,
  Network,
  Sparkles,
  FileText,
  Ban
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PanelSection } from '../types';

export type TabType = string;

interface SidebarProps {
  currentTab: TabType;
  setCurrentTab: (tab: TabType) => void;
  isOpenMobile: boolean;
  setIsOpenMobile: (open: boolean) => void;
}

// Icon dictionary for dynamic rendering
export const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard,
  CircleDollarSign,
  Package,
  KeyRound,
  ClipboardList,
  Users2,
  HeartHandshake,
  Tag,
  Users,
  Send,
  MessageSquare,
  FileSpreadsheet,
  Terminal,
  Smartphone,
  Sliders,
  Server,
  TrendingUp,
  Gift,
  Shield,
  Activity,
  Layers,
  Globe,
  Settings,
  FolderTree,
  GitFork,
  Workflow,
  Network,
  Sparkles,
  FileText,
  Ban
};

export const Sidebar: React.FC<SidebarProps> = ({
  currentTab,
  setCurrentTab,
  isOpenMobile,
  setIsOpenMobile
}) => {
  const { panelSections, orders, walletTopupRequests, feedbacks, supportTickets } = useStore();

  // Badges calculations
  const pendingOrdersCount = orders.filter((o) => o.status === 'PENDING_APPROVAL').length;
  const pendingWalletTopupsCount = walletTopupRequests.filter((r) => r.status === 'PENDING').length;
  const totalPendingOrdersAndTopups = pendingOrdersCount + pendingWalletTopupsCount;
  const pendingFeedbacksCount = feedbacks.filter((f) => f.status === 'PENDING').length;
  const openTicketsCount = supportTickets.filter((t) => t.status === 'OPEN').length;

  const getBadgeForSection = (sec: PanelSection) => {
    const key = sec.componentKey || sec.id;
    if (key === 'orders' && totalPendingOrdersAndTopups > 0) {
      return { count: totalPendingOrdersAndTopups, color: 'bg-amber-500' };
    }
    if (key === 'satisfaction' && pendingFeedbacksCount > 0) {
      return { count: pendingFeedbacksCount, color: 'bg-rose-500' };
    }
    if (key === 'support' && openTicketsCount > 0) {
      return { count: openTicketsCount, color: 'bg-blue-500' };
    }
    return null;
  };

  // Tree structure: roots vs children
  const rootSections = panelSections
    .filter((s) => !s.parentId)
    .sort((a, b) => a.order - b.order);

  const getChildrenOf = (parentId: string) => {
    return panelSections
      .filter((s) => s.parentId === parentId)
      .sort((a, b) => a.order - b.order);
  };

  // Expanded parent accordions state
  const [expandedParents, setExpandedParents] = useState<Record<string, boolean>>({
    finance_group: true,
    services_group: true
  });

  // Auto-expand parent if active tab belongs to a child
  useEffect(() => {
    const activeSection = panelSections.find(
      (s) => s.id === currentTab || s.componentKey === currentTab
    );
    if (activeSection && activeSection.parentId) {
      setExpandedParents((prev) => ({
        ...prev,
        [activeSection.parentId!]: true
      }));
    }
  }, [currentTab, panelSections]);

  const toggleParent = (parentId: string) => {
    setExpandedParents((prev) => ({
      ...prev,
      [parentId]: !prev[parentId]
    }));
  };

  const handleSelectTab = (sec: PanelSection) => {
    const targetKey = sec.componentKey || sec.id;
    setCurrentTab(targetKey);
    setIsOpenMobile(false);
  };

  const renderIcon = (iconName: string, className = 'w-4 h-4') => {
    const Component = ICON_MAP[iconName] || Layers;
    return <Component className={className} />;
  };

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden"
          onClick={() => setIsOpenMobile(false)}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed lg:static top-0 bottom-0 right-0 z-40 w-72 bg-slate-900 border-l border-slate-800 flex flex-col transition-transform duration-300 ease-in-out ${
          isOpenMobile ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Top Info */}
        <div className="p-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            <div className="text-xs">
              <span className="font-semibold text-slate-200">وضعیت ربات VPS:</span>{' '}
              <span className="text-emerald-400">۲۴/۷ فعال</span>
            </div>
          </div>
          <span className="text-[10px] text-blue-400 font-mono bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
            ساختار درختی
          </span>
        </div>

        {/* Dynamic Tree Navigation List */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {rootSections.map((sec) => {
            if (!sec.isVisible) return null;

            const children = getChildrenOf(sec.id).filter((c) => c.isVisible);
            const hasChildren = children.length > 0;
            const isExpanded = Boolean(expandedParents[sec.id]);

            const targetKey = sec.componentKey || sec.id;
            const isActive = currentTab === targetKey;
            const badge = getBadgeForSection(sec);

            if (hasChildren) {
              return (
                <div key={sec.id} className="space-y-1">
                  {/* Parent Group Header */}
                  <button
                    onClick={() => toggleParent(sec.id)}
                    className="w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-bold text-slate-300 hover:text-white hover:bg-slate-800/60 transition-all cursor-pointer group"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="text-slate-400 group-hover:text-blue-400 transition-colors">
                        {renderIcon(sec.icon, 'w-4 h-4')}
                      </span>
                      <span>{sec.title}</span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-800 text-slate-400 font-mono">
                        {children.length}
                      </span>
                      {isExpanded ? (
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      ) : (
                        <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
                      )}
                    </div>
                  </button>

                  {/* Children / Submenus */}
                  {isExpanded && (
                    <div className="mr-3.5 pr-2.5 border-r border-slate-800 space-y-1 my-1">
                      {children.map((child) => {
                        const childKey = child.componentKey || child.id;
                        const isChildActive = currentTab === childKey;
                        const childBadge = getBadgeForSection(child);

                        return (
                          <button
                            key={child.id}
                            onClick={() => handleSelectTab(child)}
                            className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-all ${
                              isChildActive
                                ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={
                                  isChildActive ? 'text-blue-400' : 'text-slate-500'
                                }
                              >
                                {renderIcon(child.icon, 'w-3.5 h-3.5')}
                              </span>
                              <span>{child.title}</span>
                            </div>

                            {childBadge && (
                              <span
                                className={`text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${childBadge.color}`}
                              >
                                {childBadge.count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            // Regular single root item
            return (
              <button
                key={sec.id}
                onClick={() => handleSelectTab(sec)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                    : sec.componentKey === 'builder'
                    ? 'bg-indigo-950/40 text-indigo-300 hover:bg-indigo-900/50 border border-indigo-700/40'
                    : sec.componentKey === 'simulator'
                    ? 'bg-purple-950/30 text-purple-300 hover:bg-purple-900/40 border border-purple-700/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={
                      isActive
                        ? 'text-blue-400'
                        : sec.componentKey === 'builder'
                        ? 'text-indigo-400'
                        : 'text-slate-400'
                    }
                  >
                    {renderIcon(sec.icon, 'w-4 h-4')}
                  </span>
                  <span>{sec.title}</span>
                </div>

                {badge && (
                  <span
                    className={`text-[10px] font-bold text-white px-2 py-0.5 rounded-full ${badge.color}`}
                  >
                    {badge.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer Shortcut to Panel Builder */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <button
            onClick={() => {
              setCurrentTab('builder');
              setIsOpenMobile(false);
            }}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-800 text-slate-300 hover:text-white text-xs font-bold border border-slate-700/60 transition-all cursor-pointer shadow-sm"
          >
            <Sliders className="w-3.5 h-3.5 text-indigo-400" />
            <span>شخصی‌سازی ساختار پنل 🛠</span>
          </button>

          <div className="text-[11px] text-slate-400 flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="w-3 h-3 text-emerald-400" />
              <span>همگام با SQLite</span>
            </div>
            <span className="font-mono text-[10px]">v3.5-tree</span>
          </div>
        </div>
      </aside>
    </>
  );
};
