import React, { useState, useMemo } from 'react';
import { useStore } from '../context/StoreContext';
import { BotSwitchItem } from '../types';
import {
  FolderTree,
  GitFork,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Move,
  Check,
  X,
  AlertTriangle,
  Smartphone,
  ChevronDown,
  ChevronRight,
  ChevronLeft,
  ToggleLeft,
  ToggleRight,
  ArrowUp,
  ArrowDown,
  ExternalLink,
  Save,
  Rocket,
  RotateCcw,
  Search,
  Filter,
  Shield,
  Zap,
  Info,
  Server,
  MessageSquare,
  Activity,
  Layers,
  HelpCircle,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  CornerDownLeft,
  Eye,
  RefreshCw,
  MoreVertical,
  Headphones,
  Package,
  Camera,
  Power,
  PowerOff,
  DollarSign,
  Sliders
} from 'lucide-react';

interface BotSwitchBuilderProps {
  onNavigateToWorkflows?: (workflowId?: string) => void;
}

export const BotSwitchBuilder: React.FC<BotSwitchBuilderProps> = ({ onNavigateToWorkflows }) => {
  const {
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
    workflows,
    products,
    updateProduct,
    setProductStatus,
    settings,
    configs,
    togglePremiumPromoEnabled,
    updateChannelSettings,
    testChannelConnection
  } = useStore();

  // Search & Filter
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMenuType, setFilterMenuType] = useState<'all' | 'inline' | 'reply'>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'active' | 'inactive'>('all');
  const [activeTab, setActiveTab] = useState<'tree' | 'simulator'>('tree');
  const [showGuideBanner, setShowGuideBanner] = useState(true);

  // Expanded tree branches
  const [expandedNodes, setExpandedNodes] = useState<Record<string, boolean>>({
    root: true,
    btn_main_root: true,
    sw_root_main: true,
    sw_sub_buy: true,
    btn_main_buy: true,
    sw_sub_settings: true
  });

  // Modals & Drawers
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [editingSwitch, setEditingSwitch] = useState<BotSwitchItem | null>(null);
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [movingSwitch, setMovingSwitch] = useState<BotSwitchItem | null>(null);
  const [newParentTargetId, setNewParentTargetId] = useState<string>('root');
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState<{ sw: BotSwitchItem; childrenCount: number } | null>(null);
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [activeDropdownId, setActiveDropdownId] = useState<string | null>(null);
  const [notificationMsg, setNotificationMsg] = useState<{ text: string; type: 'success' | 'info' | 'error' } | null>(null);
  const [isPublishing, setIsPublishing] = useState(false);

  // Form State
  const [formData, setFormData] = useState<Partial<BotSwitchItem>>({
    name: '',
    buttonText: '',
    parentId: null,
    menuType: 'inline',
    menuStage: 'buy_services',
    switchType: 'menu',
    targetWorkflowId: '',
    commandCode: '',
    description: '',
    targetServiceId: 'srv_wireguard',
    targetAction: 'open_service',
    replyText: '',
    row: 0,
    col: 0,
    order: 1,
    isActive: true,
    isSupportSwitch: false
  });
  const [editServicePriceToman, setEditServicePriceToman] = useState<number>(0);
  const [editServicePlans, setEditServicePlans] = useState<
    { id: string; name: string; priceToman: number; durationDays: number; trafficGB: number; isUnlimited?: boolean }[]
  >([]);
  const [syncServiceName, setSyncServiceName] = useState<boolean>(true);
  const [batchToggling, setBatchToggling] = useState<boolean>(false);

  // Forced Channel Membership & Support & Phone Verification form state
  const [channelUsernameInput, setChannelUsernameInput] = useState<string>(settings.forcedChannelUsername || '');
  const [channelIdInput, setChannelIdInput] = useState<string>(settings.forcedChannelId || '');
  const [channelInviteInput, setChannelInviteInput] = useState<string>(settings.forcedChannelInviteLink || '');
  const [channelTitleInput, setChannelTitleInput] = useState<string>(settings.forcedChannelTitle || 'کانال تلگرام LastCircle');
  const [supportUsernameInput, setSupportUsernameInput] = useState<string>(settings.supportUsername || '@LastCircleKingBot');
  const [isSavingChannel, setIsSavingChannel] = useState<boolean>(false);
  const [isTestingChannel, setIsTestingChannel] = useState<boolean>(false);
  const [channelTestResult, setChannelTestResult] = useState<{ ok: boolean; message: string } | null>(null);

  React.useEffect(() => {
    setChannelUsernameInput(settings.forcedChannelUsername || '');
    setChannelIdInput(settings.forcedChannelId || '');
    setChannelInviteInput(settings.forcedChannelInviteLink || '');
    setChannelTitleInput(settings.forcedChannelTitle || 'کانال تلگرام LastCircle');
    setSupportUsernameInput(settings.supportUsername || '@LastCircleKingBot');
  }, [
    settings.forcedChannelUsername,
    settings.forcedChannelId,
    settings.forcedChannelInviteLink,
    settings.forcedChannelTitle,
    settings.supportUsername
  ]);

  // Simulator navigation inside Part 1
  const [simulatorStarted, setSimulatorStarted] = useState<boolean>(false);
  const [simulatorCurrentParentId, setSimulatorCurrentParentId] = useState<string | null>(null);
  const [simulatorHistory, setSimulatorHistory] = useState<string[]>([]);
  const [simulatorLastMessage, setSimulatorLastMessage] = useState<string>(
    'سلام کاربر گرامی! به ربات LastCircle خوش آمدید. 🎮⚡\n\nبرای ورود به منوی اصلی و مشاهده بخش‌ها، دکمه «شروع ربات» را لمس کنید:'
  );

  const showToast = (text: string, type: 'success' | 'info' | 'error' = 'success') => {
    setNotificationMsg({ text, type });
    setTimeout(() => setNotificationMsg(null), 4000);
  };

  // Build Hierarchical Map
  const { rootSwitches, childrenMap, allSwitchesMap } = useMemo(() => {
    const map = new Map<string, BotSwitchItem>();
    const cMap = new Map<string, BotSwitchItem[]>();
    const roots: BotSwitchItem[] = [];

    botSwitches.forEach((sw) => {
      map.set(sw.id, sw);
      const pId = sw.parentId || 'root';
      if (!cMap.has(pId)) cMap.set(pId, []);
      cMap.get(pId)!.push(sw);
    });

    // Sort children by order
    cMap.forEach((list) => list.sort((a, b) => a.order - b.order));

    // Identify roots: items whose parentId is null, empty or 'root' or whose parent does not exist
    botSwitches.forEach((sw) => {
      if (!sw.parentId || sw.parentId === 'root' || !map.has(sw.parentId)) {
        roots.push(sw);
      }
    });
    roots.sort((a, b) => a.order - b.order);

    return { rootSwitches: roots, childrenMap: cMap, allSwitchesMap: map };
  }, [botSwitches]);

  // Count stats
  const stats = useMemo(() => {
    const total = botSwitches.length;
    const active = botSwitches.filter((s) => s.isActive).length;
    const rootsCount = rootSwitches.length;
    const submenusCount = total - rootsCount;
    const unpublishedDrafts = botSwitches.filter((s) => s.isDraft).length;
    return { total, active, rootsCount, submenusCount, unpublishedDrafts };
  }, [botSwitches, rootSwitches]);

  const toggleExpand = (id: string) => {
    setExpandedNodes((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const prefillServicePricing = (serviceId?: string) => {
    if (!serviceId) {
      setEditServicePriceToman(0);
      setEditServicePlans([]);
      return;
    }
    const srv = products.find((p) => p.id === serviceId);
    if (srv) {
      setEditServicePriceToman(srv.priceToman || 0);
      setEditServicePlans(
        Array.isArray(srv.plans)
          ? [...srv.plans]
              .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0))
              .map((pl) => ({
                id: pl.id,
                name: pl.name,
                priceToman: pl.priceToman,
                durationDays: pl.durationDays || srv.durationDays || 30,
                trafficGB: pl.trafficGB ?? (srv as any).trafficGb ?? 0,
                isUnlimited: pl.isUnlimited
              }))
          : []
      );
    } else {
      setEditServicePriceToman(0);
      setEditServicePlans([]);
    }
  };

  const handleOpenAddModal = (parentId: string | null = null) => {
    setEditingSwitch(null);
    const isBuyChild = parentId === 'btn_root_buy' || parentId === 'btn_sw_wg_group';
    const defaultSrv = parentId === 'btn_sw_wg_group' ? 'srv_amneziawg' : parentId === 'btn_root_buy' ? 'srv_wireguard' : '';
    setFormData({
      name: '',
      buttonText: '',
      parentId: parentId || null,
      menuType: parentId ? 'inline' : 'reply',
      menuStage: parentId === 'btn_sw_wg_group' ? 'wg_services' : parentId === 'btn_root_buy' ? 'buy_services' : 'main',
      switchType: isBuyChild ? 'service' : 'menu',
      targetWorkflowId: workflows[0]?.id || '',
      commandCode: '',
      description: '',
      targetServiceId: defaultSrv,
      targetAction: isBuyChild ? 'open_service' : 'open_submenu',
      replyText: '',
      row: 0,
      col: 0,
      order: botSwitches.length + 1,
      isActive: true,
      isSupportSwitch: parentId === 'btn_root_web_browsing'
    });
    prefillServicePricing(defaultSrv);
    setSyncServiceName(true);
    setIsEditModalOpen(true);
  };

  const handleOpenEditModal = (sw: BotSwitchItem) => {
    setEditingSwitch(sw);
    setFormData({
      name: sw.name,
      buttonText: sw.buttonText,
      parentId: sw.parentId || null,
      menuType: sw.menuType || 'inline',
      menuStage: sw.menuStage || 'buy_services',
      switchType: sw.switchType || (sw.targetWorkflowId ? 'workflow' : sw.targetServiceId ? 'service' : 'menu'),
      targetWorkflowId: sw.targetWorkflowId || '',
      commandCode: sw.commandCode || '',
      description: sw.description || '',
      targetServiceId: sw.targetServiceId || '',
      targetAction: sw.targetAction || 'open_service',
      replyText: sw.replyText || '',
      row: sw.row || 0,
      col: sw.col || 0,
      order: sw.order || 1,
      isActive: sw.isActive !== false
    });
    prefillServicePricing(sw.targetServiceId);
    setSyncServiceName(true);
    setIsEditModalOpen(true);
    setActiveDropdownId(null);
  };

  const handleSaveSwitch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim() || !formData.buttonText?.trim()) {
      showToast('لطفاً عنوان سوییچ و متن نمایشی روی دکمه را وارد فرمایید.', 'error');
      return;
    }

    try {
      const hasLinkedService = Boolean(formData.targetServiceId);
      const effectivePlans = editServicePlans.map((p) => ({
        ...p,
        priceToman: Math.max(0, Number(p.priceToman) || 0)
      }));
      const effectiveBasePrice =
        effectivePlans.length === 1
          ? effectivePlans[0].priceToman
          : Math.max(0, Number(editServicePriceToman) || 0);

      if (editingSwitch) {
        await updateBotSwitch(editingSwitch.id, {
          ...formData,
          ...(hasLinkedService
            ? {
                servicePriceToman: effectiveBasePrice,
                ...(effectivePlans.length > 0 ? { servicePlans: effectivePlans } : {}),
                syncServiceName
              }
            : {})
        });
        showToast(`تغییرات سوییچ «${formData.buttonText}» ذخیره و مستقیماً در ربات تلگرام اعمال شد.`);
      } else {
        const payloadToSave = formData.isSupportSwitch
          ? {
              ...formData,
              isSupportSwitch: true,
              parentId: 'btn_root_web_browsing',
              isPublished: true,
              isDraft: false
            }
          : formData;
        await addBotSwitch(payloadToSave);
        if (!formData.isSupportSwitch && hasLinkedService && formData.targetServiceId) {
          updateProduct(formData.targetServiceId, {
            ...(syncServiceName && formData.name ? { name: formData.name } : {}),
            priceToman: effectiveBasePrice,
            ...(effectivePlans.length > 0 ? { plans: effectivePlans } : {})
          });
        }
        showToast(
          formData.isSupportSwitch
            ? `سوئیچ حمایتی «${formData.buttonText}» منتشر شد و سرویس مستقل وب‌گردی آن ایجاد گردید.`
            : `سوییچ جدید «${formData.buttonText}» به ساختار منو افزوده شد.`
        );
      }
      setIsEditModalOpen(false);
    } catch {
      showToast('خطا در ذخیره‌سازی سوییچ', 'error');
    }
  };

  const handleToggleSingleSwitch = async (sw: BotSwitchItem) => {
    const nextState = !sw.isActive;
    const ok = await toggleBotSwitch(
      sw.id,
      nextState,
      nextState ? '' : `🔴 بخش «${sw.buttonText}» موقتاً غیرفعال شده است.`
    );
    if (ok) {
      showToast(
        `سوییچ «${sw.buttonText}» بلافاصله ${nextState ? 'فعال 🟢' : 'غیرفعال 🔴'} شد و ذخیره گردید.`
      );
    } else {
      showToast(`خطا در تغییر وضعیت «${sw.buttonText}». لطفاً دوباره تلاش کنید.`, 'error');
    }
  };

  const handleSetLinkedServiceState = async (
    srvId: string,
    label: string,
    nextStatus: 'ACTIVE' | 'UPDATING' | 'LOCKED'
  ) => {
    const msg =
      nextStatus === 'UPDATING'
        ? `🟡 سرویس «${label}» در حال به‌روزرسانی است. لطفاً کمی بعد تلاش فرمایید.`
        : nextStatus === 'LOCKED'
        ? `🔴 سرویس «${label}» موقتاً غیرفعال شده است.`
        : '';
    const ok = await setProductStatus(srvId, nextStatus, msg);
    if (ok) {
      const stateLabel =
        nextStatus === 'ACTIVE'
          ? 'فعال 🟢'
          : nextStatus === 'UPDATING'
          ? 'در حال به‌روزرسانی 🟡'
          : 'غیرفعال 🔴';
      showToast(`وضعیت سرویس «${label}» به «${stateLabel}» تغییر یافت.`);
    } else {
      showToast(`خطا در تغییر وضعیت «${label}».`, 'error');
    }
  };

  const handleBatchToggleBuyChildren = async (isActive: boolean) => {
    setBatchToggling(true);
    const res = await batchToggleBotSwitches({ parentId: 'btn_root_buy', isActive });
    setBatchToggling(false);
    if (res.success) {
      showToast(
        isActive
          ? `تمامی زیرمجموعه‌های خرید سرویس کاهش پینگ (${res.updatedCount} مورد) فعال و در ربات ظاهر شدند.`
          : `تمامی زیرمجموعه‌های خرید سرویس کاهش پینگ (${res.updatedCount} مورد) موقتاً غیرفعال شدند.`
      );
    }
  };

  const handleDuplicate = async (sw: BotSwitchItem) => {
    await duplicateBotSwitch(sw.id);
    showToast(`نسخه کپی از سوییچ «${sw.buttonText}» ایجاد گردید.`);
    setActiveDropdownId(null);
  };

  const handleOpenMoveModal = (sw: BotSwitchItem) => {
    setMovingSwitch(sw);
    setNewParentTargetId(sw.parentId || 'root');
    setIsMoveModalOpen(true);
    setActiveDropdownId(null);
  };

  const handleConfirmMove = async () => {
    if (!movingSwitch) return;
    const targetParent = newParentTargetId === 'root' ? null : newParentTargetId;
    await moveBotSwitch(movingSwitch.id, targetParent);
    showToast(`سوییچ «${movingSwitch.buttonText}» با موفقیت به موقعیت جدید منتقل شد.`);
    setIsMoveModalOpen(false);
    setMovingSwitch(null);
  };

  const handleDeleteRequest = (sw: BotSwitchItem) => {
    setActiveDropdownId(null);
    const children = childrenMap.get(sw.id) || [];
    setDeleteConfirmTarget({ sw, childrenCount: children.length });
  };

  const handleConfirmCascadeDelete = async () => {
    if (!deleteConfirmTarget) return;
    await deleteBotSwitch(deleteConfirmTarget.sw.id, true);
    showToast(
      deleteConfirmTarget.childrenCount > 0
        ? `سوییچ «${deleteConfirmTarget.sw.buttonText}» و تمامی زیرمجموعه‌های آن حذف شدند.`
        : `سوییچ «${deleteConfirmTarget.sw.buttonText}» حذف شد.`
    );
    setDeleteConfirmTarget(null);
  };

  const handleConfirmClearAll = async () => {
    try {
      await clearAllBotSwitches();
      setIsClearAllModalOpen(false);
      setSimulatorCurrentParentId(null);
      setSimulatorHistory([]);
      showToast('تمامی سوییچ‌ها با موفقیت پاکسازی شدند. اکنون می‌توانید ساختار منوها را از صفر بسازید.', 'success');
    } catch {
      showToast('خطا در پاکسازی سوییچ‌ها', 'error');
    }
  };

  const handlePublishAll = async () => {
    setIsPublishing(true);
    try {
      const res = await publishBotSwitches();
      showToast(res.message || 'ساختار منوها و سوییچ‌ها با موفقیت در ربات تلگرام منتشر شد.');
    } catch {
      showToast('خطا در انتشار منوها', 'error');
    } finally {
      setIsPublishing(false);
    }
  };

  const handleMoveOrder = async (sw: BotSwitchItem, direction: 'up' | 'down') => {
    const parentKey = sw.parentId || 'root';
    const siblings = [...(childrenMap.get(parentKey) || [])];
    const currentIndex = siblings.findIndex((s) => s.id === sw.id);
    if (currentIndex === -1) return;

    const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (targetIndex < 0 || targetIndex >= siblings.length) return;

    // Swap order
    const temp = siblings[currentIndex];
    siblings[currentIndex] = siblings[targetIndex];
    siblings[targetIndex] = temp;

    const newIds = siblings.map((s) => s.id);
    await reorderBotSwitches(newIds);
  };

  // Quick Emoji Presets
  const emojiPresets = ['🎮', '⚡', '🛡️', '🔒', '🎯', '📦', '💳', '🎧', '⚙️', '📚', '🚀', '🔑', '💎', '🌍', 'ℹ️'];

  // Check if a switch matches filters
  const doesSwitchMatchFilter = (sw: BotSwitchItem): boolean => {
    if (filterMenuType !== 'all' && sw.menuType !== filterMenuType) return false;
    if (filterStatus === 'active' && !sw.isActive) return false;
    if (filterStatus === 'inactive' && sw.isActive) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchSelf =
        sw.name.toLowerCase().includes(q) ||
        sw.buttonText.toLowerCase().includes(q) ||
        (sw.commandCode && sw.commandCode.toLowerCase().includes(q));
      if (matchSelf) return true;

      // Also match if any child matches
      const checkChildren = (pId: string): boolean => {
        const ch = childrenMap.get(pId) || [];
        return ch.some(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.buttonText.toLowerCase().includes(q) ||
            checkChildren(c.id)
        );
      };
      return checkChildren(sw.id);
    }
    return true;
  };

  // Recursive Tree Node Renderer
  const renderTreeNode = (sw: BotSwitchItem, depth = 0) => {
    if (!doesSwitchMatchFilter(sw)) return null;

    const children = childrenMap.get(sw.id) || [];
    const hasChildren = children.length > 0;
    const isExpanded = Boolean(expandedNodes[sw.id]);
    const isDropdownOpen = activeDropdownId === sw.id;

    const typeConfig: Record<string, { label: string; icon: any; color: string }> = {
      menu: { label: 'منوی زیرمجموعه', icon: FolderTree, color: 'text-blue-400 bg-blue-500/10 border-blue-500/20' },
      workflow: { label: 'گردش‌کار هوشمند', icon: GitFork, color: 'text-violet-400 bg-violet-500/10 border-violet-500/20' },
      message: { label: 'پیام متنی', icon: MessageSquare, color: 'text-emerald-400 bg-emerald-500/10 border-emerald-500/20' },
      service: { label: 'خرید سرویس', icon: Server, color: 'text-amber-400 bg-amber-500/10 border-amber-500/20' },
      input: { label: 'دریافت اطلاعات', icon: Camera, color: 'text-pink-400 bg-pink-500/10 border-pink-500/20' },
      support: { label: 'پشتیبانی و تیکت', icon: Headphones, color: 'text-teal-400 bg-teal-500/10 border-teal-500/20' },
      orders: { label: 'پیگیری سفارشات', icon: Package, color: 'text-indigo-400 bg-indigo-500/10 border-indigo-500/20' },
      action: { label: 'عملیات سیستمی', icon: Activity, color: 'text-cyan-400 bg-cyan-500/10 border-cyan-500/20' }
    };

    const currentType = typeConfig[sw.switchType || (sw.targetWorkflowId ? 'workflow' : hasChildren ? 'menu' : 'action')] || typeConfig.menu;
    const TypeIcon = currentType.icon;

    // Linked workflow & service info
    const linkedWf = sw.targetWorkflowId ? workflows.find((w) => w.id === sw.targetWorkflowId) : null;
    const linkedSrv = sw.targetServiceId ? products.find((p) => p.id === sw.targetServiceId) : null;

    return (
      <div key={sw.id} className="relative group">
        {/* Row Card */}
        <div
          style={{ marginRight: `${depth * 28}px` }}
          className={`flex items-center justify-between p-3 rounded-2xl border transition-all my-1.5 ${
            sw.isActive
              ? 'bg-slate-900/90 border-slate-800 hover:border-slate-700 shadow-xs'
              : 'bg-slate-950/60 border-slate-900 opacity-60'
          }`}
        >
          {/* Right Info: Icon, Expand, Title, Badges */}
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            {/* Expand / Collapse or Leaf Icon */}
            {hasChildren ? (
              <button
                onClick={() => toggleExpand(sw.id)}
                className="w-7 h-7 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title={isExpanded ? 'بستن زیرمجموعه‌ها' : 'مشاهده زیرمجموعه‌ها'}
              >
                {isExpanded ? (
                  <ChevronDown className="w-4 h-4 text-blue-400" />
                ) : (
                  <ChevronLeft className="w-4 h-4 text-slate-400" />
                )}
              </button>
            ) : (
              <div className="w-7 h-7 flex items-center justify-center text-slate-600">
                <CornerDownLeft className="w-3.5 h-3.5" />
              </div>
            )}

            {/* Switch Type Icon */}
            <div className={`w-8 h-8 rounded-xl border flex items-center justify-center shrink-0 ${currentType.color}`}>
              <TypeIcon className="w-4 h-4" />
            </div>

            {/* Titles & Path */}
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-xs sm:text-sm text-white truncate">{sw.name}</span>
                <span className="text-xs px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                  {sw.buttonText}
                </span>

                {/* Linked Service Status Pill */}
                {linkedSrv && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                      !sw.isActive || linkedSrv.status === 'LOCKED'
                        ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                        : linkedSrv.status === 'UPDATING'
                        ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}
                  >
                    {!sw.isActive || linkedSrv.status === 'LOCKED'
                      ? '🔴 غیرفعال'
                      : linkedSrv.status === 'UPDATING'
                      ? '🟡 در حال بروزرسانی'
                      : '🟢 فعال'}
                  </span>
                )}

                {/* Linked Service Price Pill */}
                {linkedSrv && linkedSrv.priceToman > 0 && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono font-bold">
                    💵 {Number(linkedSrv.priceToman).toLocaleString('fa-IR')} تومان
                  </span>
                )}

                {/* Submenu count badge */}
                {hasChildren && (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 font-semibold">
                    {children.length} زیرمجموعه
                  </span>
                )}

                {/* Type Badge */}
                <span className={`text-[10px] px-2 py-0.5 rounded-full border ${currentType.color}`}>
                  {currentType.label}
                </span>

                {/* Keyboard Type */}
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-400">
                  {sw.menuType === 'inline' ? 'شیشه‌ای (Inline)' : 'کیبورد پایین (Reply)'}
                </span>

                {/* Linked Workflow Pill */}
                {linkedWf && (
                  <button
                    onClick={() => onNavigateToWorkflows?.(linkedWf.id)}
                    className="text-[10px] px-2 py-0.5 rounded-lg bg-violet-600/20 text-violet-300 border border-violet-500/40 hover:bg-violet-600/30 flex items-center gap-1 cursor-pointer transition-colors"
                    title="مشاهده و ویرایش این رفتار در موتور گردش‌کار (بخش ۲)"
                  >
                    <GitFork className="w-3 h-3" />
                    <span>متصل به گردش‌کار: {linkedWf.title}</span>
                  </button>
                )}

                {/* Command code if any */}
                {sw.commandCode && (
                  <code className="text-[10px] text-amber-300 bg-amber-500/10 px-1.5 py-0.5 rounded border border-amber-500/20 font-mono">
                    {sw.commandCode}
                  </code>
                )}
              </div>

              {/* Description / Subtext */}
              {sw.description && (
                <p className="text-[11px] text-slate-400 truncate mt-0.5">{sw.description}</p>
              )}
            </div>
          </div>

          {/* Left Actions: Edit, Toggle, Reorder, 3-Dot Dropdown */}
          <div className="flex items-center gap-1.5 shrink-0">
            {/* Direct Edit Name & Price Button */}
            <button
              onClick={() => handleOpenEditModal(sw)}
              title={linkedSrv ? 'ویرایش نام، متن دکمه و قیمت سرویس' : 'ویرایش نام و تنظیمات سوییچ'}
              className="px-2.5 py-1.5 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/25 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Edit2 className="w-3.5 h-3.5" />
              <span className="hidden md:inline">{linkedSrv ? 'نام و قیمت' : 'ویرایش'}</span>
            </button>

            {/* Quick Reorder */}
            <div className="flex items-center bg-slate-800/60 rounded-xl p-0.5 border border-slate-700/60">
              <button
                onClick={() => handleMoveOrder(sw, 'up')}
                title="انتقال به بالا"
                className="p-1 hover:text-white text-slate-400 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => handleMoveOrder(sw, 'down')}
                title="انتقال به پایین"
                className="p-1 hover:text-white text-slate-400 hover:bg-slate-700 rounded-lg cursor-pointer"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quick Add Child Button */}
            <button
              onClick={() => handleOpenAddModal(sw.id)}
              title="افزودن زیرمجموعه جدید به این بخش"
              className="px-2.5 py-1.5 rounded-xl bg-blue-600/10 hover:bg-blue-600/20 text-blue-400 border border-blue-500/20 text-xs font-semibold flex items-center gap-1 cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">افزودن زیرمجموعه</span>
            </button>

            {/* Toggle ON/OFF Switch */}
            <button
              onClick={() => handleToggleSingleSwitch(sw)}
              className="p-1 cursor-pointer transition-transform active:scale-95"
              title={
                sw.isActive && (!linkedSrv || linkedSrv.status !== 'LOCKED')
                  ? 'کلیک جهت غیرفعال‌سازی در ربات'
                  : 'کلیک جهت فعال‌سازی در ربات'
              }
            >
              {sw.isActive && (!linkedSrv || linkedSrv.status !== 'LOCKED') ? (
                <ToggleRight
                  className={`w-7 h-7 ${
                    linkedSrv?.status === 'UPDATING' ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                />
              ) : (
                <ToggleLeft className="w-7 h-7 text-rose-400" />
              )}
            </button>

            {/* 3-Dot Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setActiveDropdownId(isDropdownOpen ? null : sw.id)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
                title="عملیات بیشتر"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {isDropdownOpen && (
                <>
                  <div
                    className="fixed inset-0 z-30"
                    onClick={() => setActiveDropdownId(null)}
                  />
                  <div className="absolute left-0 top-full mt-1 w-52 bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl py-1.5 z-40 text-xs text-slate-200">
                    <button
                      onClick={() => handleOpenAddModal(sw.id)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-700/80 text-blue-400 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>افزودن زیرمجموعه</span>
                    </button>

                    <button
                      onClick={() => handleOpenEditModal(sw)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-700/80 cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5 text-amber-400" />
                      <span>ویرایش مشخصات</span>
                    </button>

                    <button
                      onClick={() => handleDuplicate(sw)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-700/80 cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5 text-indigo-400" />
                      <span>کپی سوییچ</span>
                    </button>

                    <button
                      onClick={() => handleOpenMoveModal(sw)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-700/80 cursor-pointer"
                    >
                      <Move className="w-3.5 h-3.5 text-cyan-400" />
                      <span>انتقال به منوی دیگر</span>
                    </button>

                    {/* Direct link to Part 2 (Workflow Engine) */}
                    <button
                      onClick={() => {
                        setActiveDropdownId(null);
                        if (sw.targetWorkflowId) {
                          onNavigateToWorkflows?.(sw.targetWorkflowId);
                        } else {
                          onNavigateToWorkflows?.();
                        }
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-700/80 text-violet-300 cursor-pointer border-t border-slate-700/50 mt-1 pt-1.5"
                    >
                      <GitFork className="w-3.5 h-3.5 text-violet-400" />
                      <span>طراحی رفتار در موتور گردش‌کار</span>
                    </button>

                    <button
                      onClick={() => handleDeleteRequest(sw)}
                      className="w-full flex items-center gap-2 px-3 py-2 hover:bg-rose-500/20 text-rose-400 cursor-pointer border-t border-slate-700/50 mt-1 pt-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف سوییچ</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Render Nested Children if Expanded */}
        {hasChildren && isExpanded && (
          <div className="relative pr-2">
            {/* Guide line */}
            <div
              style={{ right: `${depth * 28 + 14}px` }}
              className="absolute top-0 bottom-3 w-px bg-slate-800"
            />
            {children.map((child) => renderTreeNode(child, depth + 1))}
          </div>
        )}
      </div>
    );
  };

  // Telegram Simulator Click Handlers
  const currentSimulatorSwitchRows = useMemo(() => {
    if (!simulatorStarted) return [];
    const list = !simulatorCurrentParentId
      ? rootSwitches.filter((s) => {
          if (!s.isActive || (s.menuType !== 'reply' && s.menuType !== 'inline')) return false;
          if (s.id === 'btn_root_channel' || s.targetAction === 'telegram_channel') {
            return settings.isForcedChannelJoinEnabled === false;
          }
          return true;
        })
      : (childrenMap.get(simulatorCurrentParentId) || []).filter((s) => {
          if (!s.isActive) return false;
          if (s.targetServiceId) {
            const linked = products.find((p) => p.id === s.targetServiceId);
            if (linked && linked.status === 'LOCKED') return false;
          }
          if (s.id === 'btn_sw_wg_group') {
            const kids = childrenMap.get(s.id) || [];
            if (kids.length > 0 && !kids.some((c) => {
              if (!c.isActive) return false;
              const lk = c.targetServiceId ? products.find((p) => p.id === c.targetServiceId) : undefined;
              return !lk || lk.status !== 'LOCKED';
            })) {
              return false;
            }
          }
          return true;
        });

    const sorted = [...list].sort(
      (a, b) => ((a.row ?? 0) - (b.row ?? 0)) || ((a.col ?? 0) - (b.col ?? 0)) || ((a.order ?? 0) - (b.order ?? 0))
    );
    const rowMap = new Map<number, BotSwitchItem[]>();
    for (const sw of sorted) {
      const r = sw.row ?? 0;
      if (!rowMap.has(r)) rowMap.set(r, []);
      const linked = sw.targetServiceId ? products.find((p) => p.id === sw.targetServiceId) : undefined;
      const previewSw =
        linked && linked.status === 'UPDATING' && !String(sw.buttonText || '').includes('🟡')
          ? { ...sw, buttonText: `🟡 ${sw.buttonText} (در حال بروزرسانی)` }
          : sw;
      rowMap.get(r)!.push(previewSw);
    }
    return Array.from(rowMap.keys())
      .sort((a, b) => a - b)
      .map((k) => rowMap.get(k)!);
  }, [simulatorStarted, simulatorCurrentParentId, rootSwitches, childrenMap, settings.isForcedChannelJoinEnabled, products]);

  const handleSimulatorStartPress = () => {
    setSimulatorStarted(true);
    setSimulatorCurrentParentId(null);
    setSimulatorHistory([]);
    setSimulatorLastMessage('سلام کاربر گرامی، منوی اصلی ربات برای شما آماده است! 🎮⚡\n\nلطفاً گزینه موردنظر خود را انتخاب کنید:');
  };

  const handleSimulatorResetToStart = () => {
    setSimulatorStarted(false);
    setSimulatorCurrentParentId(null);
    setSimulatorHistory([]);
    setSimulatorLastMessage(
      'سلام کاربر گرامی! به ربات LastCircle خوش آمدید. 🎮⚡\n\nبرای ورود به منوی اصلی و مشاهده بخش‌ها، دکمه «شروع ربات» را لمس کنید:'
    );
  };

  const handleSimulatorButtonClick = (sw: BotSwitchItem) => {
    setSimulatorStarted(true);
    const children = (childrenMap.get(sw.id) || []).filter((c) => {
      if (!c.isActive) return false;
      const lk = c.targetServiceId ? products.find((p) => p.id === c.targetServiceId) : undefined;
      return !lk || lk.status !== 'LOCKED';
    });
    if (children.length > 0) {
      // Navigate to submenu
      setSimulatorHistory((prev) => [...prev, simulatorCurrentParentId || 'root']);
      setSimulatorCurrentParentId(sw.id);
      setSimulatorLastMessage(
        sw.replyText || `📂 منوی «${sw.name}» باز شد. لطفاً یکی از گزینه‌های زیر را انتخاب نمایید:`
      );
    } else if (sw.targetWorkflowId) {
      const wf = workflows.find((w) => w.id === sw.targetWorkflowId);
      setSimulatorLastMessage(
        `⚡ گردش‌کار هوشمند «${wf?.title || sw.name}» فراخوانی شد.\nپاسخ ربات:\n${sw.replyText || 'سفارش در حال پردازش است.'}`
      );
    } else if (sw.switchType === 'service' || sw.targetServiceId) {
      const srv = products.find((p) => p.id === sw.targetServiceId);
      if (srv && srv.status === 'LOCKED') {
        setSimulatorLastMessage(srv.statusMessage || `⛔ سرویس «${sw.buttonText}» در حال حاضر غیرفعال است.`);
        return;
      }
      if (srv && srv.status === 'UPDATING') {
        setSimulatorLastMessage(srv.statusMessage || `🟡 سرویس «${sw.buttonText}» در حال به‌روزرسانی است.`);
        return;
      }
      const plansText =
        srv?.plans && srv.plans.length > 0
          ? srv.plans
              .map((pl) => `• ${pl.name}: ${Number(pl.priceToman).toLocaleString('fa-IR')} تومان`)
              .join('\n')
          : `• تعرفه پایه: ${Number(srv?.priceToman || 0).toLocaleString('fa-IR')} تومان`;
      setSimulatorLastMessage(
        `⚡ **${sw.buttonText}**\n\n${sw.replyText || 'لطفاً تعرفه و حجم مورد نظر خود را انتخاب نمایید:'}\n\n${plansText}`
      );
    } else if (sw.switchType === 'input') {
      setSimulatorLastMessage(
        sw.replyText || `📷 کاربر گرامی، لطفاً تصویر فیش واریزی یا فایل خود را در این مرحله ارسال فرمایید تا توسط مدیر بررسی و تایید گردد.`
      );
    } else if (sw.switchType === 'support' || sw.targetAction === 'support') {
      setSimulatorLastMessage(
        sw.replyText || `🎧 **پشتیبانی ۲۴ ساعته**\n\nپیام خود را ارسال فرمایید یا به آیدی پشتیبانی پیام دهید:\n${settings.supportUsername || '@LastCircleKingBot'}`
      );
    } else if (sw.switchType === 'orders' || sw.targetAction === 'orders') {
      setSimulatorLastMessage(
        sw.replyText || `💳 **پیگیری سفارشات و اشتراک‌های من**\n\nسفارش #TG-8841: سرویس WireGuard گیمینگ\nوضعیت: در انتظار تایید فیش توسط ادمین ⏳`
      );
    } else if (sw.replyText) {
      setSimulatorLastMessage(sw.replyText);
    } else {
      setSimulatorLastMessage(`دکمه «${sw.buttonText}» انتخاب گردید.`);
    }
  };

  const handleSimulatorBack = () => {
    if (simulatorHistory.length > 0) {
      const prevId = simulatorHistory[simulatorHistory.length - 1];
      setSimulatorHistory((prev) => prev.slice(0, -1));
      setSimulatorCurrentParentId(prevId === 'root' ? null : prevId);
      setSimulatorLastMessage('بازگشت به منوی قبلی.');
    } else {
      setSimulatorCurrentParentId(null);
      setSimulatorLastMessage('منوی اصلی ربات.');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12 font-sans" dir="rtl">
      {/* Toast Notification */}
      {notificationMsg && (
        <div
          className={`fixed bottom-6 left-6 z-50 flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-2xl text-xs font-bold border transition-all animate-bounce ${
            notificationMsg.type === 'error'
              ? 'bg-rose-950 text-rose-200 border-rose-800'
              : 'bg-emerald-950 text-emerald-200 border-emerald-800'
          }`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{notificationMsg.text}</span>
        </div>
      )}

      {/* 1. TOP HEADER & NAVIGATION */}
      <div className="bg-slate-900/90 p-5 rounded-3xl border border-slate-800 shadow-xl backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 text-white flex items-center justify-center shadow-lg shadow-emerald-600/20">
            <FolderTree className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg sm:text-xl font-black text-white">ساخت و مدیریت منوهای ربات</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                بخش ۱: ظاهر و دکمه‌ها
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              مدیریت سلسله‌مراتبی سوییچ‌ها، منوها، زیرمجموعه‌ها در سطوح نامحدود و پیش‌نمایش در تلگرام
            </p>
          </div>
        </div>

        {/* Quick Nav Button to Part 2 */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => onNavigateToWorkflows?.()}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl bg-violet-600/15 hover:bg-violet-600/25 text-violet-300 border border-violet-500/30 text-xs font-bold transition-all cursor-pointer shadow-xs"
            title="رفتن به بخش دوم: موتور گردش کار و طراحی رفتار دکمه‌ها"
          >
            <GitFork className="w-4 h-4 text-violet-400" />
            <span>بخش ۲: طراحی رفتار و عملکرد دکمه‌ها</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={() => handleOpenAddModal(null)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-blue-600/25 cursor-pointer transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>+ ساخت سوییچ جدید</span>
          </button>
        </div>
      </div>

      {/* 2. CARD 8 & 7: ARCHITECTURAL BANNER (دو سوییچ اصلی و نقشه فرآیند) */}
      {showGuideBanner && (
        <div className="bg-gradient-to-b from-slate-900 to-slate-950 p-5 rounded-3xl border border-slate-800 shadow-xl relative overflow-hidden space-y-4">
          <button
            onClick={() => setShowGuideBanner(false)}
            className="absolute top-4 left-4 p-1.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
            title="بستن راهنما"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-2 text-xs font-black text-slate-200">
            <Sparkles className="w-4 h-4 text-amber-400" />
            <span>دو بخش اصلی سیستم مدیریت ربات تلگرام (راهنمای مدیر):</span>
          </div>

          {/* Card 8 Split View */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            {/* Box 1 */}
            <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-blue-300 flex items-center gap-1.5">
                  <FolderTree className="w-4 h-4 text-blue-400" />
                  بخش اول: ساخت و مدیریت منوهای ربات (صفحه فعلی)
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 font-mono">
                  طراحی ساختار
                </span>
              </div>
              <ul className="text-slate-300 space-y-1 text-[11px] leading-relaxed list-disc list-inside">
                <li>ساخت منوها، دکمه‌ها و زیرمجموعه‌ها در سطوح تودرتو و نامحدود</li>
                <li>تعیین نوع دکمه (شیشه‌ای Inline یا کیبورد پایین Reply)</li>
                <li>انتقال، کپی، تغییر ترتیب و پیش‌نمایش زنده در تلگرام</li>
                <li>فعال‌سازی، پیش‌نویس و انتشار مستقیم در ربات تلگرام واقعی</li>
              </ul>
            </div>

            {/* Box 2 */}
            <div className="p-4 rounded-2xl bg-violet-950/20 border border-violet-500/30 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-bold text-violet-300 flex items-center gap-1.5">
                  <GitFork className="w-4 h-4 text-violet-400" />
                  بخش دوم: طراحی رفتار و عملکرد دکمه‌ها (موتور گردش‌کار)
                </span>
                <button
                  onClick={() => onNavigateToWorkflows?.()}
                  className="text-[10px] px-2 py-0.5 rounded-full bg-violet-500/20 hover:bg-violet-500/30 text-violet-300 font-bold flex items-center gap-1 cursor-pointer"
                >
                  <span>ورود به بخش ۲</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
              <ul className="text-slate-300 space-y-1 text-[11px] leading-relaxed list-disc list-inside">
                <li>تعیین اینکه پس از کلیک روی دکمه چه اتفاقی بیفتد</li>
                <li>طراحی بوم گرافیکی گره‌ها، شاخه‌های شرطی و تصمیم‌گیری هوشمند</li>
                <li>فرم‌ساز پویا، فاکتور پرداخت، اعتبارسنجی و ارسال اعلان به مدیر</li>
                <li>اتصال مستقیم هر دکمه ساخته‌شده به گردش‌کار متناظر آن</li>
              </ul>
            </div>
          </div>

          {/* Card 7: 5-Step Process Pipeline */}
          <div className="pt-2 border-t border-slate-800/80">
            <div className="text-[11px] font-bold text-slate-400 mb-2">
              نقشه کلی ساخت و مدیریت سوییچ‌ها (چرخه کاری ساده):
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 text-center text-xs">
              <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <span className="text-blue-400 font-bold block">۱. ساخت سوییچ</span>
                <span className="text-[10px] text-slate-400">نام، نوع و آیکون</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <span className="text-emerald-400 font-bold block">۲. افزودن زیرمجموعه</span>
                <span className="text-[10px] text-slate-400">درخت چندسطحی</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <span className="text-amber-400 font-bold block">۳. تنظیمات هر بخش</span>
                <span className="text-[10px] text-slate-400">پیام، کد و فرم</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60">
                <span className="text-indigo-400 font-bold block">۴. ذخیره و مدیریت</span>
                <span className="text-[10px] text-slate-400">ویرایش، کپی و جابه‌جایی</span>
              </div>
              <div className="p-2 rounded-xl bg-slate-800/60 border border-slate-700/60 col-span-2 sm:col-span-1">
                <span className="text-teal-400 font-bold block">۵. اجرا در ربات</span>
                <span className="text-[10px] text-slate-400">انتشار و اعمال زنده</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 3. METRICS BAR */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block">کل سوییچ‌ها و دکمه‌ها</span>
          <span className="text-lg font-black text-white">{stats.total}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block">منوهای سطح ریشه</span>
          <span className="text-lg font-black text-blue-400">{stats.rootsCount}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block">زیرمجموعه‌ها (تودرتو)</span>
          <span className="text-lg font-black text-indigo-400">{stats.submenusCount}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800">
          <span className="text-xs text-slate-400 block">سوییچ‌های فعال</span>
          <span className="text-lg font-black text-emerald-400">{stats.active}</span>
        </div>
        <div className="p-3.5 rounded-2xl bg-slate-900 border border-slate-800 col-span-2 sm:col-span-1">
          <span className="text-xs text-slate-400 block">وضعیت در ربات</span>
          <span className="text-xs font-bold text-emerald-400 flex items-center gap-1 mt-1">
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            همگام با سرور تلگرام
          </span>
        </div>
      </div>

      {/* 4. TOOLBAR: Search, Filters, Tabs & Publish Button */}
      <div className="bg-slate-900 p-4 rounded-3xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
        {/* Left: Tab Switcher (Tree vs Simulator) */}
        <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-2xl border border-slate-800">
          <button
            onClick={() => setActiveTab('tree')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'tree'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FolderTree className="w-3.5 h-3.5" />
            <span>ساختار درختی سوییچ‌ها</span>
          </button>
          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              activeTab === 'simulator'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>پیش‌نمایش تعاملی تلگرام</span>
          </button>
        </div>

        {/* Center: Search & Filter */}
        <div className="flex items-center gap-2 flex-wrap flex-1 max-w-md">
          <div className="relative flex-1 min-w-[160px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-3" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="جستجو در نام، دکمه یا کد..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-8 pl-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={filterMenuType}
            onChange={(e: any) => setFilterMenuType(e.target.value)}
            className="bg-slate-950 border border-slate-800 text-slate-300 text-xs rounded-xl px-2.5 py-2 focus:outline-none focus:border-blue-500"
          >
            <option value="all">همه کیبوردها</option>
            <option value="inline">شیشه‌ای (Inline)</option>
            <option value="reply">کیبورد پایین (Reply)</option>
          </select>
        </div>

        {/* Right: Actions (Expand all, Publish) */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              const allKeys: Record<string, boolean> = {};
              botSwitches.forEach((s) => (allKeys[s.id] = true));
              setExpandedNodes(allKeys);
            }}
            title="باز کردن تمامی زیرمجموعه‌ها"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer text-xs"
          >
            <Layers className="w-4 h-4" />
          </button>

          {/* Clear All Switches button */}
          <button
            onClick={() => setIsClearAllModalOpen(true)}
            title="پاکسازی کامل تمامی سوییچ‌ها جهت ساخت دوباره از صفر"
            className="flex items-center gap-1.5 px-3 py-2 rounded-2xl bg-rose-950/40 hover:bg-rose-900/60 text-rose-300 border border-rose-800/60 text-xs font-bold cursor-pointer transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5 text-rose-400" />
            <span className="hidden sm:inline">پاکسازی کل سوییچ‌ها</span>
          </button>

          {/* Reset Template */}
          <button
            onClick={resetBotSwitches}
            title="بازنشانی به منوهای پیش‌فرض پیشنهادی سیستم"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-amber-400 border border-slate-700 cursor-pointer text-xs"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          {/* Main Publish Button */}
          <button
            onClick={handlePublishAll}
            disabled={isPublishing}
            className="flex items-center gap-1.5 px-4 py-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold text-xs shadow-lg shadow-emerald-600/25 cursor-pointer disabled:opacity-50 transition-all"
          >
            <Rocket className="w-4 h-4" />
            <span>{isPublishing ? 'در حال انتشار...' : '🚀 انتشار در ربات تلگرام'}</span>
          </button>
        </div>
      </div>

      {/* 4.35. FORCED TELEGRAM CHANNEL MEMBERSHIP & CHANNEL SWITCH */}
      {(() => {
        const isForcedChannelOn = settings.isForcedChannelJoinEnabled !== false;
        const channelSw = botSwitches.find((s) => s.id === 'btn_root_channel' || s.targetAction === 'telegram_channel');
        const hasChannelTarget = Boolean(
          channelUsernameInput.trim() || channelIdInput.trim() || channelInviteInput.trim() || settings.forcedChannelUsername || settings.forcedChannelId
        );

        const handleSaveChannelConfig = async () => {
          setIsSavingChannel(true);
          const res = await updateChannelSettings({
            forcedChannelUsername: channelUsernameInput.trim(),
            forcedChannelId: channelIdInput.trim(),
            forcedChannelInviteLink: channelInviteInput.trim(),
            forcedChannelTitle: channelTitleInput.trim(),
            supportUsername: supportUsernameInput.trim() || '@LastCircleKingBot'
          });
          setIsSavingChannel(false);
          if (res.success) {
            showToast('✅ تنظیمات کانال تلگرام و پشتیبانی ذخیره و با سوییچ‌های ربات همگام‌سازی شد.', 'success');
          } else {
            showToast(res.error || 'خطا در ذخیره تنظیمات کانال', 'error');
          }
        };

        const handleToggleForcedChannel = async () => {
          const nextState = !isForcedChannelOn;
          setIsSavingChannel(true);
          const res = await updateChannelSettings({
            isForcedChannelJoinEnabled: nextState,
            forcedChannelUsername: channelUsernameInput.trim(),
            forcedChannelId: channelIdInput.trim(),
            forcedChannelInviteLink: channelInviteInput.trim(),
            forcedChannelTitle: channelTitleInput.trim()
          });
          setIsSavingChannel(false);
          if (res.success) {
            showToast(
              nextState
                ? '🔒 عضویت اجباری کانال فعال شد؛ کاربران پیش از شروع فعالیت باید در کانال عضو شوند و سوئیچ اختیاری «کانال تلگرام» مخفی شد.'
                : '📢 عضویت اجباری غیرفعال شد؛ سوئیچ جدید «کانال تلگرام» به‌صورت خودکار در منوی ربات باز شد تا با کلیک مستقیم وارد کانال شوند.',
              nextState ? 'success' : 'info'
            );
          } else {
            showToast(res.error || 'خطا در تغییر وضعیت عضویت اجباری', 'error');
          }
        };

        const handleTestChannel = async () => {
          setIsTestingChannel(true);
          setChannelTestResult(null);
          const res = await testChannelConnection({
            forcedChannelUsername: channelUsernameInput.trim(),
            forcedChannelId: channelIdInput.trim(),
            forcedChannelInviteLink: channelInviteInput.trim()
          });
          setIsTestingChannel(false);
          setChannelTestResult({
            ok: Boolean(res.ok),
            message: res.ok
              ? res.message || `اتصال برقرار است (${res.chatTitle || 'کانال'}) و ربات ادمین کانال می‌باشد.`
              : res.error || 'ربات ادمین کانال نیست یا شناسه کانال صحیح نمی‌باشد.'
          });
        };

        return (
          <div className="p-5 rounded-3xl border bg-slate-900/95 border-cyan-500/30 shadow-xl space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isForcedChannelOn
                    ? 'bg-cyan-500/20 text-cyan-300 border-cyan-400/40'
                    : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                }`}>
                  <Shield className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-white">عضویت اجباری کانال تلگرام و سوئیچ «کانال تلگرام»</h2>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                      isForcedChannelOn
                        ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    }`}>
                      {isForcedChannelOn
                        ? '🔒 عضویت اجباری فعال (ابتدا عضویت در کانال)'
                        : '📢 حالت اختیاری (سوئیچ «کانال تلگرام» فعال در ربات)'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {isForcedChannelOn
                      ? 'کاربر پیش از خرید اشتراک یا دریافت تست رایگان باید در کانال تلگرام عضو شود. با خاموش کردن عضویت اجباری، سوئیچ جدید «📢 کانال تلگرام» به‌صورت خودکار در منوی ربات باز می‌شود تا کاربر با کلیک مستقیم وارد کانال گردد.'
                      : 'عضویت اجباری خاموش است و سوئیچ جدید «📢 کانال تلگرام» هم‌اکنون در منوی اصلی ربات باز شده است؛ کاربران با کلیک روی آن مستقیماً وارد کانال می‌شوند.'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <button
                  type="button"
                  disabled={isSavingChannel}
                  onClick={handleToggleForcedChannel}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-2xl border font-bold text-xs transition-all cursor-pointer disabled:opacity-60 ${
                    isForcedChannelOn
                      ? 'bg-cyan-600/20 hover:bg-cyan-600/30 text-cyan-200 border-cyan-500/40'
                      : 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-200 border-emerald-500/40'
                  }`}
                >
                  {isForcedChannelOn ? (
                    <ToggleRight className="w-6 h-6 text-cyan-400" />
                  ) : (
                    <ToggleLeft className="w-6 h-6 text-emerald-400" />
                  )}
                  <span>{isForcedChannelOn ? 'عضویت اجباری: روشن' : 'عضویت اجباری: خاموش (سوئیچ باز)'}</span>
                </button>
              </div>
            </div>

            {!hasChannelTarget && (
              <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-200 text-xs flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <div>
                  برای اعمال عضویت اجباری روی کانال خود، یوزرنیم کانال (مثلاً <span className="font-mono" dir="ltr">@YourChannel</span>) یا آیدی عددی (<span className="font-mono" dir="ltr">-100...</span>) را وارد کرده و ربات <span className="font-mono font-bold" dir="ltr">{settings.botUsername || '@LastCircleKingBot'}</span> را در کانال <b>ادمین (Administrator)</b> کنید.
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">یوزرنیم کانال تلگرام (عمومی):</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="@LastCircleChannel"
                  value={channelUsernameInput}
                  onChange={(e) => setChannelUsernameInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">آیدی عددی کانال (خصوصی/عمومی):</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="-1001234567890"
                  value={channelIdInput}
                  onChange={(e) => setChannelIdInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">لینک دعوت کانال (اختیاری برای خصوصی):</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="https://t.me/+InviteCode"
                  value={channelInviteInput}
                  onChange={(e) => setChannelInviteInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">عنوان نمایشی کانال:</label>
                <input
                  type="text"
                  placeholder="کانال تلگرام LastCircle"
                  value={channelTitleInput}
                  onChange={(e) => setChannelTitleInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-[11px] text-slate-400 mb-1">آیدی پشتیبانی و برند ربات:</label>
                <input
                  type="text"
                  dir="ltr"
                  placeholder="@LastCircleKingBot"
                  value={supportUsernameInput}
                  onChange={(e) => setSupportUsernameInput(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 text-xs font-mono focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-[11px] text-slate-400 flex items-center gap-2 flex-wrap">
                <span>وضعیت سوئیچ «کانال تلگرام» در منوی اصلی:</span>
                <span className={`px-2 py-0.5 rounded-lg font-bold border ${
                  channelSw?.isActive
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  {channelSw?.isActive ? '🟢 باز و فعال در منوی ربات (ورود مستقیم)' : '⚪ مخفی (تا زمانی که عضویت اجباری روشن است)'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={isTestingChannel}
                  onClick={handleTestChannel}
                  className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-cyan-500/30 text-xs font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isTestingChannel ? 'animate-spin' : ''}`} />
                  <span>{isTestingChannel ? 'در حال بررسی...' : 'تست دسترسی ادمین ربات به کانال'}</span>
                </button>
                <button
                  type="button"
                  disabled={isSavingChannel}
                  onClick={handleSaveChannelConfig}
                  className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-lg shadow-cyan-600/20 cursor-pointer disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSavingChannel ? 'در حال ذخیره...' : 'ذخیره تنظیمات کانال'}</span>
                </button>
              </div>
            </div>

            {(channelTestResult || settings.forcedChannelLastError) && (
              <div className={`p-3 rounded-2xl text-xs border ${
                channelTestResult?.ok
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}>
                {channelTestResult ? channelTestResult.message : settings.forcedChannelLastError}
              </div>
            )}
          </div>
        );
      })()}

      {/* 4.4. PROMOTIONAL PREMIUM (ویژه) INDEPENDENT SWITCH */}
      {(() => {
        const isPremiumOn = Boolean(settings.isPremiumPromoEnabled);
        const wgSrv = products.find((p) => p.id === 'srv_wireguard');
        const dedPlan = wgSrv?.plans?.find((pl) => pl.id === 'wg_unlimited');
        const stdPlan = wgSrv?.plans?.find((pl) => pl.id === 'wg_unlimited_standard');
        const wgDedPrice = Number(dedPlan?.priceToman || wgSrv?.priceToman || 714890);
        const wgStdPrice = Number(stdPlan?.priceToman || 543860);

        const premDedAvail = configs.filter((c) => Boolean(c.isPremium) && !c.isFreeTest && !c.isUsed && c.isActive && (!c.planId || c.planId === 'wg_unlimited')).length;
        const premStdAvail = configs.filter((c) => Boolean(c.isPremium) && !c.isFreeTest && !c.isUsed && c.isActive && c.planId === 'wg_unlimited_standard').length;
        const regDedAvail = configs.filter((c) => (c.serviceId === 'srv_wireguard' || c.productId === 'srv_wireguard') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive && (!c.planId || c.planId === 'wg_unlimited')).length;
        const regStdAvail = configs.filter((c) => (c.serviceId === 'srv_wireguard' || c.productId === 'srv_wireguard') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive && c.planId === 'wg_unlimited_standard').length;
        const regVolAvail = configs.filter((c) => (c.serviceId === 'srv_wireguard_volume' || c.productId === 'srv_wireguard_volume') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive).length;
        const regAmzAvail = configs.filter((c) => (c.serviceId === 'srv_amneziawg' || c.productId === 'srv_amneziawg') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive).length;

        return (
          <div className={`p-5 rounded-3xl border shadow-xl transition-all ${
            isPremiumOn
              ? 'bg-gradient-to-r from-indigo-950/70 via-slate-900 to-amber-950/40 border-amber-500/40'
              : 'bg-slate-900/90 border-slate-800'
          }`}>
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                  isPremiumOn
                    ? 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-sm font-bold text-white">سوئیچ نسخه پریمیوم در منوی خرید</h2>
                    <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-bold border ${
                      isPremiumOn
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border-slate-700'
                    }`}>
                      {isPremiumOn ? '🟢 فعال — نمایش در منوی خرید سرویس‌ها' : '⚪ خاموش — حذف‌شده از منوی خرید'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    با روشن بودن این سوئیچ، گزینه <b>💎 نسخه پریمیوم</b> در منوی «خرید سرویس کاهش پینگ» نمایش داده می‌شود. با کلیک کاربر، مستقیماً وارد <b>خلاصه فاکتور</b> ({wgDedPrice.toLocaleString('fa-IR')} تومان) با سرویس اصلی <b>WireGuard نامحدود</b> و هدیه ویژه <b>DNS گیمینگ + OpenVPN موقتی</b> خواهد شد.
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-amber-500/30 text-amber-300 font-bold">
                      💎 Premium اختصاصی: {premDedAvail} | معمولی: {premStdAvail}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-cyan-300">
                      ⚡ WireGuard نامحدود عادی: اختصاصی {regDedAvail} / معمولی {regStdAvail}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-teal-300">
                      📦 WireGuard حجمی: {regVolAvail}
                    </span>
                    <span className="px-2.5 py-1 rounded-xl bg-slate-950/80 border border-slate-800 text-emerald-300">
                      🛡️ AmneziaWG: {regAmzAvail}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 self-end lg:self-center">
                <button
                  type="button"
                  onClick={async () => {
                    const next = await togglePremiumPromoEnabled(!isPremiumOn);
                    showToast(
                      next
                        ? '💎 دکمه نسخه پریمیوم در منوی خرید سرویس‌ها فعال شد.'
                        : 'دکمه نسخه پریمیوم از منوی خرید سرویس‌ها مخفی شد.',
                      next ? 'success' : 'info'
                    );
                  }}
                  className={`flex items-center gap-2.5 px-4 py-2.5 rounded-2xl border font-bold text-xs transition-all cursor-pointer ${
                    isPremiumOn
                      ? 'bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border-emerald-500/40'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                  }`}
                >
                  {isPremiumOn ? (
                    <ToggleRight className="w-7 h-7 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-7 h-7 text-slate-400" />
                  )}
                  <span>{isPremiumOn ? 'روشن (فعال در ربات)' : 'خاموش (مخفی در ربات)'}</span>
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* 4.5. QUICK INDEPENDENT CONTROL CENTER (Main Sections & Buy Service Submenus) */}
      {(() => {
        const buyChildren = childrenMap.get('btn_root_buy') || [];
        const buyRootSwitch = allSwitchesMap.get('btn_root_buy');
        const isSwitchLiveActive = (c: BotSwitchItem) => {
          if (!c.isActive) return false;
          if (c.targetServiceId) {
            const linked = products.find((p) => p.id === c.targetServiceId);
            if (linked && linked.status === 'LOCKED') return false;
          }
          return true;
        };
        const activeBuyChildrenCount = buyChildren.filter(isSwitchLiveActive).length;
        const mainRootSections = rootSwitches.filter((s) => s.menuType === 'reply' || s.id.startsWith('btn_root_'));

        return (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Independent Main Sections Controller */}
            <div className="bg-slate-900/90 p-5 rounded-3xl border border-slate-800 shadow-lg space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-cyan-400" />
                  <div>
                    <h2 className="text-sm font-bold text-white">کنترل مستقل بخش‌های اصلی ربات</h2>
                    <p className="text-[11px] text-slate-400">
                      روشن/خاموش کردن مستقل هر بخش؛ بخش غیرفعال در کیبورد ربات نمایش داده نمی‌شود
                    </p>
                  </div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                  {mainRootSections.filter((s) => s.isActive).length}/{mainRootSections.length} فعال
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {mainRootSections.map((sec) => (
                  <div
                    key={sec.id}
                    className={`p-2.5 rounded-2xl border flex items-center justify-between gap-2 transition-all ${
                      sec.isActive
                        ? 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                        : 'bg-slate-950/40 border-rose-900/30 opacity-75'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-bold text-white truncate">{sec.buttonText}</div>
                      <div className="text-[10px] text-slate-400 truncate">{sec.name}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenEditModal(sec)}
                        className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 cursor-pointer"
                        title="تغییر نام و تنظیمات این بخش"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleSingleSwitch(sec)}
                        className="cursor-pointer transition-transform active:scale-95"
                        title={sec.isActive ? 'کلیک برای غیرفعال کردن این بخش در ربات' : 'کلیک برای فعال کردن این بخش در ربات'}
                      >
                        {sec.isActive ? (
                          <ToggleRight className="w-7 h-7 text-emerald-400" />
                        ) : (
                          <ToggleLeft className="w-7 h-7 text-rose-400" />
                        )}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Independent Ping Service Sub-services Controller */}
            <div className="bg-slate-900/90 p-5 rounded-3xl border border-slate-800 shadow-lg space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-slate-800">
                <div className="flex items-center gap-2">
                  <Server className="w-4 h-4 text-amber-400" />
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-sm font-bold text-white">کنترل مستقل زیرمجموعه‌های خرید سرویس</h2>
                      {buyRootSwitch && !buyRootSwitch.isActive && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/30 font-bold">
                          سوئیچ اصلی خرید خاموش است
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400">
                      خاموش کردن یک سرویس (مثلاً OpenVPN) روی بقیه سرویس‌ها تأثیری ندارد ({activeBuyChildrenCount}/{buyChildren.length} فعال)
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleOpenAddModal('btn_root_buy')}
                    className="px-2.5 py-1 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 border border-blue-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    title="افزودن سوییچ یا زیرسرویس جدید در منوی خرید سرویس کاهش پینگ"
                  >
                    <Plus className="w-3 h-3" />
                    <span>+ افزودن سوییچ</span>
                  </button>
                  <button
                    type="button"
                    disabled={batchToggling || buyChildren.length === 0}
                    onClick={() => handleBatchToggleBuyChildren(true)}
                    className="px-2.5 py-1 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-300 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    title="فعال کردن همه سرویس‌های زیرمجموعه خرید"
                  >
                    <Power className="w-3 h-3" />
                    <span>فعال‌سازی همه</span>
                  </button>
                  <button
                    type="button"
                    disabled={batchToggling || buyChildren.length === 0}
                    onClick={() => handleBatchToggleBuyChildren(false)}
                    className="px-2.5 py-1 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer disabled:opacity-40"
                    title="غیرفعال کردن موقت همه زیرمجموعه‌های خرید"
                  >
                    <PowerOff className="w-3 h-3" />
                    <span>غیرفعال‌سازی همه</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                {buyChildren.length === 0 ? (
                  <div className="text-center text-xs text-slate-500 py-4">
                    زیرمجموعه‌ای تحت بخش خرید سرویس یافت نشد.
                  </div>
                ) : (
                  buyChildren.map((child) => {
                    const srv = child.targetServiceId
                      ? products.find((p) => p.id === child.targetServiceId)
                      : undefined;
                    const subPanels = childrenMap.get(child.id) || [];
                    const isGroupFolder = child.id === 'btn_sw_wg_group' || subPanels.some((sp) => Boolean(sp.targetServiceId));
                    const childEffectiveActive = child.isActive && (!srv || srv.status !== 'LOCKED');
                    const childUpdating = childEffectiveActive && srv?.status === 'UPDATING';
                    return (
                      <div
                        key={child.id}
                        className={`p-2.5 rounded-2xl border space-y-2 transition-all ${
                          !childEffectiveActive
                            ? 'bg-slate-950/40 border-rose-900/30 opacity-75'
                            : childUpdating
                            ? 'bg-amber-950/15 border-amber-500/35'
                            : 'bg-slate-950/80 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="text-xs font-bold text-white truncate">{child.buttonText}</span>
                              {isGroupFolder && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                                  دسته ({subPanels.filter(isSwitchLiveActive).length}/{subPanels.length})
                                </span>
                              )}
                              {srv && (
                                <span
                                  className={`text-[10px] px-2 py-0.5 rounded-full border font-bold ${
                                    !childEffectiveActive
                                      ? 'bg-rose-500/15 text-rose-300 border-rose-500/30'
                                      : childUpdating
                                      ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                                      : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                  }`}
                                >
                                  {!childEffectiveActive ? 'غیرفعال 🔴' : childUpdating ? 'بروزرسانی 🟡' : 'فعال 🟢'}
                                </span>
                              )}
                              {srv && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                                  {Number(srv.priceToman).toLocaleString('fa-IR')} تومان
                                  {srv.plans && srv.plans.length > 1 ? ` (${srv.plans.length} پلن)` : ''}
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400 truncate mt-0.5">{child.name}</div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {isGroupFolder && (
                              <button
                                type="button"
                                onClick={() => handleOpenAddModal(child.id)}
                                className="px-2 py-1 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                                title="افزودن سرویس یا دکمه جدید به این دسته"
                              >
                                <Plus className="w-3 h-3" />
                                <span>افزودن</span>
                              </button>
                            )}
                            {srv && (
                              <div className="flex items-center bg-slate-900 p-0.5 rounded-lg border border-slate-700/70 gap-0.5 text-[11px]">
                                <button
                                  type="button"
                                  onClick={() => handleSetLinkedServiceState(srv.id, child.buttonText, 'ACTIVE')}
                                  title="فعال 🟢"
                                  className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${childEffectiveActive && !childUpdating ? 'bg-emerald-500/30' : 'opacity-50 hover:opacity-100'}`}
                                >
                                  🟢
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetLinkedServiceState(srv.id, child.buttonText, 'UPDATING')}
                                  title="در حال به‌روزرسانی 🟡"
                                  className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${childUpdating ? 'bg-amber-500/30' : 'opacity-50 hover:opacity-100'}`}
                                >
                                  🟡
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleSetLinkedServiceState(srv.id, child.buttonText, 'LOCKED')}
                                  title="غیرفعال 🔴"
                                  className={`w-6 h-6 rounded flex items-center justify-center cursor-pointer ${!childEffectiveActive ? 'bg-rose-500/30' : 'opacity-50 hover:opacity-100'}`}
                                >
                                  🔴
                                </button>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => handleOpenEditModal(child)}
                              className="px-2 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                              title={srv ? 'تغییر نام و قیمت این سرویس' : 'ویرایش عنوان دکمه'}
                            >
                              <DollarSign className="w-3 h-3" />
                              <span>{srv ? 'نام و قیمت' : 'ویرایش'}</span>
                            </button>
                            {!srv && (
                              <button
                                type="button"
                                onClick={() => handleToggleSingleSwitch(child)}
                                className="cursor-pointer transition-transform active:scale-95"
                                title={child.isActive ? 'غیرفعال‌سازی مستقل این بخش' : 'فعال‌سازی مستقل این بخش'}
                              >
                                {child.isActive ? (
                                  <ToggleRight className="w-7 h-7 text-emerald-400" />
                                ) : (
                                  <ToggleLeft className="w-7 h-7 text-rose-400" />
                                )}
                              </button>
                            )}
                          </div>
                        </div>

                        {subPanels.length > 0 && isGroupFolder && (
                          <div className="pt-2 border-t border-slate-800/80 space-y-1.5 pr-3">
                            {subPanels.map((sp) => {
                              const subSrv = sp.targetServiceId
                                ? products.find((p) => p.id === sp.targetServiceId)
                                : undefined;
                              const subActive = sp.isActive && (!subSrv || subSrv.status !== 'LOCKED');
                              const subUpdating = subActive && subSrv?.status === 'UPDATING';
                              return (
                                <div
                                  key={sp.id}
                                  className={`px-2.5 py-1.5 rounded-xl border flex items-center justify-between gap-2 ${
                                    !subActive
                                      ? 'bg-slate-950/50 border-rose-900/30 opacity-70'
                                      : subUpdating
                                      ? 'bg-amber-950/15 border-amber-500/35'
                                      : 'bg-slate-900/80 border-slate-800'
                                  }`}
                                >
                                  <div className="min-w-0 flex-1 flex items-center gap-2 flex-wrap">
                                    <span className="text-[11px] font-bold text-slate-100 truncate">{sp.buttonText}</span>
                                    {subSrv && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 font-mono">
                                        {Number(subSrv.priceToman).toLocaleString('fa-IR')} ت
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1.5 shrink-0">
                                    {subSrv && (
                                      <div className="flex items-center bg-slate-950 p-0.5 rounded-lg border border-slate-700/70 gap-0.5 text-[10px]">
                                        <button
                                          type="button"
                                          onClick={() => handleSetLinkedServiceState(subSrv.id, sp.buttonText, 'ACTIVE')}
                                          title="فعال 🟢"
                                          className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer ${subActive && !subUpdating ? 'bg-emerald-500/30' : 'opacity-50 hover:opacity-100'}`}
                                        >
                                          🟢
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSetLinkedServiceState(subSrv.id, sp.buttonText, 'UPDATING')}
                                          title="در حال به‌روزرسانی 🟡"
                                          className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer ${subUpdating ? 'bg-amber-500/30' : 'opacity-50 hover:opacity-100'}`}
                                        >
                                          🟡
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => handleSetLinkedServiceState(subSrv.id, sp.buttonText, 'LOCKED')}
                                          title="غیرفعال 🔴"
                                          className={`w-5 h-5 rounded flex items-center justify-center cursor-pointer ${!subActive ? 'bg-rose-500/30' : 'opacity-50 hover:opacity-100'}`}
                                        >
                                          🔴
                                        </button>
                                      </div>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => handleOpenEditModal(sp)}
                                      className="px-2 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-[10px] font-bold cursor-pointer"
                                      title="تغییر نام و قیمت"
                                    >
                                      نام و قیمت
                                    </button>
                                    {!subSrv && (
                                      <button
                                        type="button"
                                        onClick={() => handleToggleSingleSwitch(sp)}
                                        className="cursor-pointer transition-transform active:scale-95"
                                      >
                                        {sp.isActive ? (
                                          <ToggleRight className="w-6 h-6 text-emerald-400" />
                                        ) : (
                                          <ToggleLeft className="w-6 h-6 text-rose-400" />
                                        )}
                                      </button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {subPanels.length > 0 && !isGroupFolder && (
                          <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] text-slate-400">پنل‌ها:</span>
                            {subPanels.map((sp) => (
                              <button
                                key={sp.id}
                                type="button"
                                onClick={() => handleToggleSingleSwitch(sp)}
                                className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border flex items-center gap-1 cursor-pointer transition ${
                                  sp.isActive
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                                    : 'bg-rose-500/15 text-rose-300 border-rose-500/30 line-through'
                                }`}
                                title={`کلیک برای ${sp.isActive ? 'غیرفعال' : 'فعال'} کردن ${sp.buttonText}`}
                              >
                                <span>{sp.buttonText}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 5. TAB 1: INTERACTIVE HIERARCHICAL TREE (Card 1 from mockup) */}
      {activeTab === 'tree' && (
        <div className="bg-slate-900/90 p-5 rounded-3xl border border-slate-800 shadow-xl space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-800">
            <div className="flex items-center gap-2">
              <FolderTree className="w-4 h-4 text-blue-400" />
              <h2 className="text-sm font-bold text-white">درخت سلسله‌مراتبی سوییچ‌ها و منوهای ربات</h2>
              <span className="text-xs text-slate-400">
                (کلیک روی پیکان جهت بازکردن زیرمجموعه‌ها در سطوح نامحدود)
              </span>
            </div>
            <button
              onClick={() => handleOpenAddModal(null)}
              className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
            >
              + افزودن سوییچ ریشه جدید
            </button>
          </div>

          {/* Tree Render */}
          <div className="space-y-1 pt-1">
            {rootSwitches.length === 0 ? (
              <div className="p-10 text-center border-2 border-dashed border-slate-800 rounded-3xl bg-slate-950/40 space-y-4 my-2">
                <div className="w-16 h-16 rounded-3xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center mx-auto shadow-inner">
                  <FolderTree className="w-8 h-8" />
                </div>
                <div className="max-w-md mx-auto space-y-1.5">
                  <h3 className="text-base font-bold text-white">بوم سوییچ‌ها پاکسازی شده و آماده طراحی است!</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    هیچ سوییچی در ربات وجود ندارد. اکنون می‌توانید اولین سوییچ ریشه (منوی اصلی) را بسازید، برای آن بی‌نهایت زیرمجموعه و مرحله تعریف کنید و بدون نوشتن کد، ربات خود را مدیریت نمایید.
                  </p>
                </div>
                <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
                  <button
                    onClick={() => handleOpenAddModal(null)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-lg shadow-blue-600/30 cursor-pointer transition-all active:scale-95"
                  >
                    <Plus className="w-4 h-4" />
                    <span>➕ ساخت نخستین سوییچ ربات</span>
                  </button>
                  <button
                    onClick={resetBotSwitches}
                    className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold border border-slate-700 cursor-pointer transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                    <span>بارگذاری قالب پیشنهادی پیش‌فرض</span>
                  </button>
                </div>
                <div className="pt-4 border-t border-slate-900 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-slate-400 max-w-xl mx-auto">
                  <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                    <span className="font-bold text-blue-300 block mb-0.5">۱. سوییچ ریشه</span>
                    منوی اصلی ربات مانند «خرید»، «حساب کاربری» یا «پشتیبانی»
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                    <span className="font-bold text-indigo-300 block mb-0.5">۲. زیرمجموعه‌ها</span>
                    تعریف دکمه‌های فرزند در هر عمق دلخواه بدون محدودیت
                  </div>
                  <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80">
                    <span className="font-bold text-emerald-300 block mb-0.5">۳. انتشار نهایی</span>
                    پیش‌نمایش در شبیه‌ساز و انتشار زنده در تلگرام
                  </div>
                </div>
              </div>
            ) : (
              rootSwitches.map((root) => renderTreeNode(root, 0))
            )}
          </div>
        </div>
      )}

      {/* 6. TAB 2: INTERACTIVE TELEGRAM SIMULATOR (Card 6 from mockup) */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Left 2 Cols: Explanatory & Controls */}
          <div className="md:col-span-2 space-y-4">
            <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800 space-y-3">
              <div className="flex items-center gap-2 text-sm font-bold text-white">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>شبیه‌ساز زنده پیش‌نمایش تلگرام (پیش از انتشار)</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">
                در این بخش می‌توانید به صورت عینی ساختار منوها و دکمه‌ها را دقیقاً همانطور که کاربر در گوشی همراه مشاهده می‌کند تست نمایید. با کلیک روی هر دکمه، زیرمنوها باز شده و پیام‌های متناظر یا گردش‌کار متصل فراخوانی می‌شوند.
              </p>
              <div className="flex items-center gap-2 pt-2">
                <button
                  onClick={handleSimulatorBack}
                  disabled={simulatorHistory.length === 0 && !simulatorCurrentParentId}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 disabled:opacity-40 text-xs font-bold cursor-pointer"
                >
                  🔙 بازگشت به منوی قبل
                </button>
                <button
                  onClick={handleSimulatorResetToStart}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold cursor-pointer"
                >
                  🏠 بازگشت به شروع
                </button>
              </div>
            </div>

            {/* Tree Summary of current simulator location */}
            <div className="bg-slate-900 p-5 rounded-3xl border border-slate-800 space-y-2">
              <span className="text-xs font-bold text-slate-400 block">موقعیت فعلی در شبیه‌ساز:</span>
              <div className="flex items-center gap-1.5 text-xs text-blue-300 font-mono">
                <span>{simulatorStarted ? 'منوی اصلی (دکمه‌های شیشه‌ای)' : 'صفحه شروع (/start)'}</span>
                {simulatorStarted && simulatorCurrentParentId && (
                  <>
                    <span>›</span>
                    <span className="font-bold text-white">
                      {allSwitchesMap.get(simulatorCurrentParentId)?.name || simulatorCurrentParentId}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* Right 1 Col: The Phone Mockup */}
          <div className="flex justify-center">
            <div className="w-80 rounded-[40px] bg-[#0e1621] border-[6px] border-slate-800 shadow-2xl overflow-hidden flex flex-col h-[540px]">
              {/* Phone Header */}
              <div className="bg-[#17212b] px-4 py-3 border-b border-slate-800 flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-emerald-600 to-cyan-500 text-white flex items-center justify-center text-xs font-bold">
                  🎮
                </div>
                <div>
                  <span className="text-xs font-bold text-white block">ربات LastCircle</span>
                  <span className="text-[10px] text-emerald-400">آنلاین (bot)</span>
                </div>
              </div>

              {/* Chat Bubble Area */}
              <div className="flex-1 p-3 overflow-y-auto space-y-2.5 bg-[#0e1621] bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.08),transparent_60%),radial-gradient(ellipse_at_bottom,_rgba(16,185,129,0.06),transparent_60%)]">
                <div className="bg-[#182533] text-slate-100 p-3 rounded-2xl rounded-tr-xs border border-slate-800/80 text-xs leading-relaxed max-w-[92%] shadow-md whitespace-pre-line">
                  {simulatorLastMessage}
                </div>

                {/* Unified Glass Style Inline Buttons (shown after pressing 'شروع ربات') */}
                {simulatorStarted && (currentSimulatorSwitchRows.length > 0 || simulatorCurrentParentId) && (
                  <div className="w-[92%] space-y-1.5 pt-1">
                    {currentSimulatorSwitchRows.map((row, rIdx) => (
                      <div key={rIdx} className="flex gap-1.5">
                        {row.map((sw) => (
                          <button
                            key={sw.id}
                            type="button"
                            onClick={() => handleSimulatorButtonClick(sw)}
                            className="flex-1 min-w-0 py-2.5 px-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-slate-100 hover:text-white border border-white/[0.18] hover:border-white/[0.32] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_14px_rgba(2,6,23,0.28)] text-xs font-semibold transition-all duration-200 active:scale-[0.98] text-center truncate cursor-pointer"
                          >
                            {sw.buttonText}
                          </button>
                        ))}
                      </div>
                    ))}
                    {simulatorCurrentParentId && (
                      <div className="flex gap-1.5">
                        <button
                          type="button"
                          onClick={handleSimulatorBack}
                          className="flex-1 min-w-0 py-2.5 px-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-slate-100 hover:text-white border border-white/[0.18] hover:border-white/[0.32] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_14px_rgba(2,6,23,0.28)] text-xs font-semibold transition-all duration-200 active:scale-[0.98] text-center truncate cursor-pointer"
                        >
                          🔙 بازگشت به منوی قبلی
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Bottom Reply Keyboard Area: Single Regular Button 'شروع ربات' */}
              <div className="bg-[#17212b] p-2.5 border-t border-slate-800">
                <button
                  type="button"
                  onClick={handleSimulatorStartPress}
                  className="w-full py-2.5 px-3 rounded-xl bg-[#242f3d] hover:bg-[#2c3a4d] text-slate-100 text-xs font-medium border border-slate-700/70 transition flex items-center justify-center cursor-pointer active:scale-[0.99]"
                >
                  <span>شروع ربات</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 7. CREATE / EDIT SWITCH MODAL (Card 3 & 4 from mockup) */}
      {isEditModalOpen && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-2xl">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-blue-600/20 text-blue-400 flex items-center justify-center">
                  <FolderTree className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">
                    {editingSwitch ? 'ویرایش مشخصات سوییچ' : 'ساخت سوییچ جدید'}
                  </h3>
                  <p className="text-xs text-slate-400">
                    تعیین نام، متن نمایشی روی دکمه، سوییچ والد و نوع عملکرد
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsEditModalOpen(false)}
                className="p-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSaveSwitch} className="space-y-4 text-xs">
              {/* Row 1: Internal Name & Display Button Text */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    نام سوییچ (عنوان داخلی):
                  </label>
                  <input
                    type="text"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="مثال: خرید وایرگارد"
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    متن روی دکمه در تلگرام:
                  </label>
                  <input
                    type="text"
                    value={formData.buttonText || ''}
                    onChange={(e) => setFormData({ ...formData, buttonText: e.target.value })}
                    placeholder="مثال: ⚡ سرویس WireGuard"
                    required
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-bold focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Emoji Presets Bar */}
              <div>
                <label className="block text-slate-400 text-[11px] mb-1">افزودن سریع ایموجی:</label>
                <div className="flex items-center gap-1.5 flex-wrap">
                  {emojiPresets.map((em) => (
                    <button
                      key={em}
                      type="button"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          buttonText: `${em} ${formData.buttonText || ''}`.trim()
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs cursor-pointer transition-colors"
                    >
                      {em}
                    </button>
                  ))}
                </div>
              </div>

              {/* Row 2: Parent Selection (Hierarchy) */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  سوییچ والد (قرارگیری در زیرمجموعه):
                </label>
                <select
                  value={formData.parentId || 'root'}
                  onChange={(e) =>
                    setFormData({ ...formData, parentId: e.target.value === 'root' ? null : e.target.value })
                  }
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500"
                >
                  <option value="root">منوی اصلی (ریشه - بالاترین سطح)</option>
                  {botSwitches
                    .filter((s) => !editingSwitch || s.id !== editingSwitch.id)
                    .map((s, idx) => (
                      <option key={`${s.id}-${idx}`} value={s.id}>
                        زیرمجموعه: {s.name} ({s.buttonText})
                      </option>
                    ))}
                </select>
                <span className="text-[11px] text-slate-400 mt-0.5 block">
                  با انتخاب یک والد، این دکمه پس از کلیک روی آن باز خواهد شد (سلسله‌مراتب نامحدود).
                </span>
              </div>

              {/* Support Switch Toggle (auto-publishes under btn_root_web_browsing & creates isolated srv_web_*) */}
              {!editingSwitch && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl bg-indigo-950/35 border border-indigo-500/35 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(formData.isSupportSwitch)}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setFormData({
                        ...formData,
                        isSupportSwitch: checked,
                        ...(checked
                          ? {
                              parentId: 'btn_root_web_browsing',
                              menuType: 'inline',
                              switchType: 'service',
                              targetServiceId: ''
                            }
                          : {})
                      });
                    }}
                    className="mt-0.5 rounded text-indigo-500"
                  />
                  <div>
                    <div className="font-bold text-indigo-200">
                      فعال‌سازی سوئیچ حمایتی (بخش مستقل وب‌گردی)
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      با فعال کردن این گزینه، دکمه فوراً منتشر و زیر «🌐 وب‌گردی» قرار می‌گیرد و سرویس مستقل{' '}
                      <code className="font-mono text-cyan-300">srv_web_*</code> آن ساخته می‌شود (جدا از گیمینگ).
                    </div>
                  </div>
                </label>
              )}

              {/* Row 3: Switch Type (What happens on click) */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  نوع عملکرد دکمه (پس از کلیک کاربر):
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'menu' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formData.switchType === 'menu'
                        ? 'bg-blue-600/20 text-blue-300 border-blue-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <FolderTree className="w-4 h-4 mx-auto mb-1 text-blue-400" />
                    <span>بازکردن زیرمنو</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'message' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formData.switchType === 'message'
                        ? 'bg-emerald-600/20 text-emerald-300 border-emerald-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 mx-auto mb-1 text-emerald-400" />
                    <span>ارسال پیام متنی</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'service' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formData.switchType === 'service'
                        ? 'bg-amber-600/20 text-amber-300 border-amber-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <Server className="w-4 h-4 mx-auto mb-1 text-amber-400" />
                    <span>خرید و پلن سرویس</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'input' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formData.switchType === 'input'
                        ? 'bg-pink-600/20 text-pink-300 border-pink-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <Camera className="w-4 h-4 mx-auto mb-1 text-pink-400" />
                    <span>دریافت عکس / متن</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'support' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formData.switchType === 'support'
                        ? 'bg-teal-600/20 text-teal-300 border-teal-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <Headphones className="w-4 h-4 mx-auto mb-1 text-teal-400" />
                    <span>پشتیبانی آنلاین</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'orders' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                      formData.switchType === 'orders'
                        ? 'bg-indigo-600/20 text-indigo-300 border-indigo-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <Package className="w-4 h-4 mx-auto mb-1 text-indigo-400" />
                    <span>پیگیری سفارشات</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, switchType: 'workflow' })}
                    className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer col-span-2 ${
                      formData.switchType === 'workflow'
                        ? 'bg-violet-600/20 text-violet-300 border-violet-500/50 font-bold'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <GitFork className="w-4 h-4 mx-auto mb-1 text-violet-400" />
                    <span>اتصال به گردش‌کار هوشمند (بخش ۲)</span>
                  </button>
                </div>
              </div>

              {/* Dynamic Field: If Workflow */}
              {formData.switchType === 'workflow' && (
                <div className="p-3.5 rounded-2xl bg-violet-950/20 border border-violet-500/30 space-y-2">
                  <div className="flex items-center justify-between">
                    <label className="text-violet-300 font-bold flex items-center gap-1.5">
                      <GitFork className="w-4 h-4" />
                      انتخاب گردش‌کار از بخش ۲ (موتور گردش‌کار):
                    </label>
                    <button
                      type="button"
                      onClick={() => onNavigateToWorkflows?.()}
                      className="text-[10px] text-violet-400 hover:text-violet-300 underline"
                    >
                      طراحی گردش کار جدید در بخش ۲
                    </button>
                  </div>
                  <select
                    value={formData.targetWorkflowId || ''}
                    onChange={(e) => setFormData({ ...formData, targetWorkflowId: e.target.value })}
                    className="w-full bg-slate-950 border border-violet-800/40 rounded-xl px-3 py-2 text-white focus:outline-none"
                  >
                    <option value="">-- انتخاب گردش‌کار --</option>
                    {workflows.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title} (گره‌ها: {w.nodes.length})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Dynamic Field: If Service (or targetServiceId is set) */}
              {(formData.switchType === 'service' || Boolean(formData.targetServiceId)) && (
                <div className="p-3.5 rounded-2xl bg-amber-950/20 border border-amber-500/30 space-y-3">
                  <div>
                    <label className="text-amber-300 font-bold block mb-1">سرویس متصل در ربات:</label>
                    <select
                      value={formData.targetServiceId || ''}
                      onChange={(e) => {
                        const nextSrvId = e.target.value;
                        setFormData({ ...formData, targetServiceId: nextSrvId });
                        prefillServicePricing(nextSrvId);
                      }}
                      className="w-full bg-slate-950 border border-amber-800/40 rounded-xl px-3 py-2 text-white focus:outline-none"
                    >
                      <option value="">همه سرویس‌ها (نمایش کاتالوگ کامل)</option>
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} {p.type ? `(${p.type})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  {formData.targetServiceId && (
                    <div className="pt-2 border-t border-amber-500/20 space-y-2.5">
                      <div className="flex items-center justify-between">
                        <span className="text-emerald-300 font-bold flex items-center gap-1">
                          <DollarSign className="w-3.5 h-3.5" />
                          ویرایش قیمت و تعرفه‌های سرویس (اعمال واقعی در ربات)
                        </span>
                        <label className="flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={syncServiceName}
                            onChange={(e) => setSyncServiceName(e.target.checked)}
                            className="rounded text-emerald-500"
                          />
                          <span>اعمال نام سوییچ روی عنوان فاکتور و پیام‌های سرویس</span>
                        </label>
                      </div>

                      <div>
                        <label className="block text-slate-300 font-semibold mb-1">قیمت پایه سرویس (تومان):</label>
                        <input
                          type="number"
                          min={0}
                          value={editServicePriceToman}
                          onChange={(e) => setEditServicePriceToman(Number(e.target.value) || 0)}
                          className="w-full bg-slate-950 border border-emerald-700/50 rounded-xl px-3 py-2 text-emerald-300 font-mono font-bold focus:outline-none focus:border-emerald-400"
                        />
                      </div>

                      {editServicePlans.length > 0 && (
                        <div className="space-y-1.5">
                          <label className="block text-slate-300 font-semibold">تعرفه‌ها / پلن‌های قابل خرید در ربات:</label>
                          {editServicePlans.map((pl, idx) => (
                            <div
                              key={pl.id || idx}
                              className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-2 rounded-xl bg-slate-950/80 border border-slate-800 items-center"
                            >
                              <div className="sm:col-span-6">
                                <input
                                  type="text"
                                  value={pl.name}
                                  onChange={(e) => {
                                    const next = [...editServicePlans];
                                    next[idx] = { ...next[idx], name: e.target.value };
                                    setEditServicePlans(next);
                                  }}
                                  placeholder="نام پلن"
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white text-xs"
                                />
                              </div>
                              <div className="sm:col-span-4 flex items-center gap-1">
                                <input
                                  type="number"
                                  min={0}
                                  value={pl.priceToman}
                                  onChange={(e) => {
                                    const next = [...editServicePlans];
                                    next[idx] = { ...next[idx], priceToman: Math.max(0, Number(e.target.value) || 0) };
                                    setEditServicePlans(next);
                                    if (idx === 0) setEditServicePriceToman(Math.max(0, Number(e.target.value) || 0));
                                  }}
                                  className="w-full bg-slate-900 border border-emerald-700/40 rounded-lg px-2.5 py-1.5 text-emerald-300 font-mono font-bold text-xs"
                                />
                                <span className="text-[10px] text-slate-400 shrink-0">تومان</span>
                              </div>
                              <div className="sm:col-span-2 flex items-center gap-1">
                                <input
                                  type="number"
                                  min={1}
                                  value={pl.durationDays}
                                  onChange={(e) => {
                                    const next = [...editServicePlans];
                                    next[idx] = { ...next[idx], durationDays: Math.max(1, Number(e.target.value) || 30) };
                                    setEditServicePlans(next);
                                  }}
                                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-slate-200 font-mono text-xs text-center"
                                />
                                <span className="text-[10px] text-slate-400 shrink-0">روز</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Dynamic Field: If Input */}
              {formData.switchType === 'input' && (
                <div className="p-3.5 rounded-2xl bg-pink-950/20 border border-pink-500/30 space-y-2">
                  <label className="text-pink-300 font-bold block">نوع اطلاعات دریافتی از کاربر:</label>
                  <select
                    value={formData.inputType || 'receipt'}
                    onChange={(e: any) => setFormData({ ...formData, inputType: e.target.value })}
                    className="w-full bg-slate-950 border border-pink-800/40 rounded-xl px-3 py-2 text-white focus:outline-none"
                  >
                    <option value="receipt">عکس فیش واریز کارت به کارت (جهت تایید ادمین)</option>
                    <option value="feedback">فیلم / عکس رضایت مشتری و تست سرعت</option>
                    <option value="text">پیام متنی / نام کاربری یا توضیحات سفارشی</option>
                  </select>
                </div>
              )}

              {/* Dynamic Field: If Support */}
              {formData.switchType === 'support' && (
                <div className="p-3 rounded-xl bg-teal-950/20 border border-teal-500/30 text-teal-300 text-[11px] leading-relaxed">
                  🎧 این دکمه کاربر را مستقیماً به بخش پشتیبانی آنلاین هدایت کرده و پیام‌های ارسالی کاربر را به عنوان تیکت ثبت می‌کند.
                </div>
              )}

              {/* Dynamic Field: If Orders */}
              {formData.switchType === 'orders' && (
                <div className="p-3 rounded-xl bg-indigo-950/20 border border-indigo-500/30 text-indigo-300 text-[11px] leading-relaxed">
                  💳 این دکمه سوابق خریدها، وضعیت فیش‌ها و کانفیگ‌های فعال کاربر را از پایگاه داده بازیابی و ارسال می‌نماید.
                </div>
              )}

              {/* Dynamic Field: Message Text */}
              <div>
                <label className="block text-slate-300 font-semibold mb-1">
                  متن پیام ارسالی (یا پیام معرفی این بخش):
                </label>
                <textarea
                  rows={3}
                  value={formData.replyText || ''}
                  onChange={(e) => setFormData({ ...formData, replyText: e.target.value })}
                  placeholder="متنی که پس از کلیک روی این دکمه به کاربر ارسال می‌شود..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {/* Keyboard Type & Command Code */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1">نوع کیبورد در تلگرام:</label>
                  <select
                    value={formData.menuType || 'inline'}
                    onChange={(e: any) => setFormData({ ...formData, menuType: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white focus:outline-none"
                  >
                    <option value="inline">دکمه شیشه‌ای (Inline Keyboard)</option>
                    <option value="reply">کیبورد ثابت پایین صفحه (Reply Keyboard)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-semibold mb-1">
                    کد دستوری تلگرام (اختیاری):
                  </label>
                  <input
                    type="text"
                    value={formData.commandCode || ''}
                    onChange={(e) => setFormData({ ...formData, commandCode: e.target.value })}
                    placeholder="مثال: /start یا /buy"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-white font-mono focus:outline-none"
                  />
                </div>
              </div>

              {/* Toggle Active */}
              <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-950 border border-slate-800">
                <div>
                  <span className="font-bold text-white block">وضعیت سوییچ:</span>
                  <span className="text-[11px] text-slate-400">
                    در صورت غیرفعال بودن، این دکمه در ربات تلگرام نمایش داده نمی‌شود.
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                  className="cursor-pointer"
                >
                  {formData.isActive ? (
                    <ToggleRight className="w-8 h-8 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-500" />
                  )}
                </button>
              </div>

              {/* Buttons */}
              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsEditModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer shadow-lg shadow-blue-600/25"
                >
                  {editingSwitch ? 'ذخیره تغییرات' : 'ایجاد سوییچ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 8. MOVE SWITCH MODAL */}
      {isMoveModalOpen && movingSwitch && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center gap-2">
              <Move className="w-5 h-5 text-cyan-400" />
              <h3 className="text-sm font-bold text-white">
                انتقال سوییچ «{movingSwitch.buttonText}» به منوی دیگر
              </h3>
            </div>
            <p className="text-slate-400">
              لطفاً والد جدید را برای این سوییچ انتخاب فرمایید. تمامی زیرمجموعه‌های این سوییچ همراه آن جابه‌جا خواهند شد:
            </p>

            <select
              value={newParentTargetId}
              onChange={(e) => setNewParentTargetId(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white focus:outline-none"
            >
              <option value="root">منوی اصلی (ریشه - بالاترین سطح)</option>
              {botSwitches
                .filter((s) => s.id !== movingSwitch.id && s.parentId !== movingSwitch.id)
                .map((s, idx) => (
                  <option key={`${s.id}-${idx}`} value={s.id}>
                    منوی: {s.name} ({s.buttonText})
                  </option>
                ))}
            </select>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setIsMoveModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleConfirmMove}
                className="px-5 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold cursor-pointer"
              >
                تایید جابه‌جایی
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 9. SAFE DELETE WARNING MODAL (Item 5 from prompt) */}
      {deleteConfirmTarget && (
        <div className="fixed inset-0 bg-black/75 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-800/60 rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center gap-2.5 text-rose-400">
              <AlertTriangle className="w-6 h-6" />
              <h3 className="text-sm font-bold text-white">
                {deleteConfirmTarget.childrenCount > 0 ? 'هشدار حذف زیرمجموعه‌ها' : 'تأیید حذف سوییچ'}
              </h3>
            </div>
            <p className="text-slate-300 leading-relaxed">
              {deleteConfirmTarget.childrenCount > 0 ? (
                <>
                  سوییچ «<strong className="text-white">{deleteConfirmTarget.sw.buttonText}</strong>» دارای{' '}
                  <span className="text-amber-400 font-bold">{deleteConfirmTarget.childrenCount} زیرمجموعه فعال</span> است.
                  حذف این سوییچ باعث حذف آبشاری تمامی دکمه‌های زیرمجموعه آن نیز خواهد شد.
                </>
              ) : (
                <>
                  آیا از حذف سوییچ «<strong className="text-white">{deleteConfirmTarget.sw.buttonText}</strong>» اطمینان دارید؟
                </>
              )}
            </p>
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-[11px]">
              ⚠️ اطلاعات سفارشات یا تراکنش‌های پیشین کاربران از بین نخواهد رفت، اما دسترسی به این منو مسدود می‌شود.
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
              <button
                onClick={() => setDeleteConfirmTarget(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 font-bold cursor-pointer"
              >
                انصراف
              </button>
              <button
                onClick={handleConfirmCascadeDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer shadow-lg shadow-rose-600/30"
              >
                تایید و حذف کامل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 10. CLEAR ALL SWITCHES MODAL (Start from scratch) */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-700/70 rounded-3xl max-w-lg w-full p-6 space-y-4 shadow-2xl text-xs">
            <div className="flex items-center gap-3 text-rose-400">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">پاکسازی کامل سوییچ‌ها (شروع ساخت از صفر)</h3>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  حذف تمام دکمه‌ها و منوهای فعلی جهت چیدمان جدید
                </p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-rose-950/30 border border-rose-800/40 text-slate-200 space-y-2 leading-relaxed">
              <p className="font-semibold text-rose-200">
                آیا اطمینان دارید که می‌خواهید تمامی <strong className="text-white underline">{botSwitches.length} سوییچ و دکمهٔ فعلی</strong> را به طور کامل پاک کنید؟
              </p>
              <ul className="text-[11px] text-slate-300 space-y-1 list-disc list-inside">
                <li>با تایید این عملیات، تمامی منوها و زیرمنوها پاک شده و یک بوم کاملاً خالی در اختیارتان قرار می‌گیرد تا ساختار ربات را بدون هیچ پیش‌فرضی از صفر بسازید.</li>
                <li>سفارشات، اطلاعات کاربران، کیف پول‌ها و کانفیگ‌های سرورها کاملاً امن باقی می‌مانند و دست‌نخورده حفظ می‌شوند.</li>
                <li>در صورت نیاز، هر زمان با کلیک روی دکمه بازنشانی (🔄) می‌توانید قالب پیش‌فرض سیستم را مجدداً بازیابی نمایید.</li>
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsClearAllModalOpen(false)}
                className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-bold cursor-pointer transition-colors"
              >
                انصراف و بازگشت
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer shadow-lg shadow-rose-600/30 transition-all active:scale-95"
              >
                <Trash2 className="w-4 h-4" />
                <span>بله، کل سوییچ‌ها پاک شوند</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
