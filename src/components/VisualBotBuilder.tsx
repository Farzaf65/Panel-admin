import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  GitFork,
  FolderTree,
  Plus,
  Play,
  Save,
  Rocket,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Trash2,
  Copy,
  Eye,
  Sliders,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  History,
  Download,
  Upload,
  Settings,
  MessageSquare,
  FormInput,
  Shuffle,
  ShoppingCart,
  CreditCard,
  Bell,
  Link,
  ChevronRight,
  ChevronDown,
  Layers,
  Search,
  ArrowRight,
  Smartphone,
  Check,
  X,
  FileText,
  Activity,
  CornerDownLeft
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import {
  BotWorkflow,
  BotNode,
  BotEdge,
  WorkflowNodeType,
  FormFieldType,
  FormFieldDefinition,
  NodeButton,
  ConditionRule,
  ActionStep,
  BotActionType,
  WorkflowValidationIssue,
  BotWorkflowVersion
} from '../types';

// Node Type metadata for badge and color styling
const NODE_TYPE_CONFIG: Record<
  WorkflowNodeType,
  { label: string; icon: React.ElementType; color: string; border: string; bg: string }
> = {
  trigger: {
    label: 'نقطه شروع (Trigger)',
    icon: Play,
    color: 'text-emerald-400',
    border: 'border-emerald-500/40',
    bg: 'bg-emerald-950/30'
  },
  menu: {
    label: 'منوی دکمه‌ها (Menu)',
    icon: Layers,
    color: 'text-blue-400',
    border: 'border-blue-500/40',
    bg: 'bg-blue-950/30'
  },
  message: {
    label: 'پیام متنی (Message)',
    icon: MessageSquare,
    color: 'text-sky-400',
    border: 'border-sky-500/40',
    bg: 'bg-sky-950/30'
  },
  switch_group: {
    label: 'گروه سوئیچ‌ها',
    icon: Sliders,
    color: 'text-indigo-400',
    border: 'border-indigo-500/40',
    bg: 'bg-indigo-950/30'
  },
  form: {
    label: 'فرم‌ساز پویا (Form)',
    icon: FormInput,
    color: 'text-amber-400',
    border: 'border-amber-500/40',
    bg: 'bg-amber-950/30'
  },
  condition: {
    label: 'شاخه شرطی (Condition)',
    icon: Shuffle,
    color: 'text-purple-400',
    border: 'border-purple-500/40',
    bg: 'bg-purple-950/30'
  },
  product_select: {
    label: 'انتخاب محصول و تعرفه',
    icon: ShoppingCart,
    color: 'text-cyan-400',
    border: 'border-cyan-500/40',
    bg: 'bg-cyan-950/30'
  },
  order_checkout: {
    label: 'پیش‌فاکتور و پرداخت',
    icon: CreditCard,
    color: 'text-rose-400',
    border: 'border-rose-500/40',
    bg: 'bg-rose-950/30'
  },
  action: {
    label: 'عملکرد خودکار (Action)',
    icon: Settings,
    color: 'text-orange-400',
    border: 'border-orange-500/40',
    bg: 'bg-orange-950/30'
  },
  admin_alert: {
    label: 'اعلان به مدیر (Alert)',
    icon: Bell,
    color: 'text-yellow-400',
    border: 'border-yellow-500/40',
    bg: 'bg-yellow-950/30'
  },
  workflow_link: {
    label: 'پیوند به گردش کار دیگر',
    icon: Link,
    color: 'text-teal-400',
    border: 'border-teal-500/40',
    bg: 'bg-teal-950/30'
  },
  end: {
    label: 'پایان / بازگشت',
    icon: CheckCircle2,
    color: 'text-slate-400',
    border: 'border-slate-600/40',
    bg: 'bg-slate-900/60'
  }
};

const PREDEFINED_ACTIONS: { type: BotActionType; label: string; desc: string }[] = [
  { type: 'SHOW_MESSAGE', label: 'نمایش پیام', desc: 'ارسال یک پیام متنی با فرمت‌بندی پیشرفته' },
  { type: 'SHOW_MENU', label: 'نمایش منو', desc: 'ارسال کیبورد شیشه‌ای یا ثابت به کاربر' },
  { type: 'COLLECT_INPUT', label: 'دریافت ورودی کاربر', desc: 'انتظار برای ارسال پاسخ یا متن توسط کاربر' },
  { type: 'VALIDATE_INPUT', label: 'اعتبارسنجی ورودی', desc: 'بررسی صحت کد تخفیف، آیدی یا داده‌ها' },
  { type: 'SAVE_DATA', label: 'ذخیره داده‌ها', desc: 'ثبت اطلاعات وارد شده در دیتابیس پایدار' },
  { type: 'CHECK_CONDITION', label: 'بررسی شرط', desc: 'تصمیم‌گیری منطقی براساس وضعیت سفارش یا کاربر' },
  { type: 'CALCULATE_AMOUNT', label: 'محاسبه مبلغ', desc: 'اعمال تخفیف و محاسبه قیمت نهایی سفارش' },
  { type: 'SELECT_PRODUCT', label: 'انتخاب محصول', desc: 'انتخاب سرویس‌های ۴گانه کاهش پینگ' },
  { type: 'CREATE_ORDER', label: 'ایجاد سفارش', desc: 'ثبت رکورد سفارش با شماره پیگیری در دیتابیس' },
  { type: 'SHOW_INVOICE', label: 'نمایش فاکتور', desc: 'نمایش اطلاعات حساب بانکی و وضعیت فاکتور' },
  { type: 'GO_TO_STEP', label: 'انتقال به مرحله بعد', desc: 'هدایت کاربر به گره بعدی تعیین‌شده' },
  { type: 'GO_BACK', label: 'بازگشت به مرحله قبل', desc: 'بازگشت به گره قبلی در تاریخچه بازدید' },
  { type: 'SEND_ADMIN_ALERT', label: 'ارسال اعلان به مدیر', desc: 'ارسال نوتیفیکیشن در تلگرام یا لاگ پنل' },
  { type: 'FORWARD_SUPPORT', label: 'ارجاع به پشتیبانی', desc: 'انتقال پیام کاربر به واحد پشتیبانی آنلاین' },
  { type: 'EXECUTE_SERVICE_ACTION', label: 'عملیات داخلی سرور', desc: 'بررسی استعلام موجودی یا فعال‌سازی' },
  { type: 'TRANSFER_WORKFLOW', label: 'انتقال به گردش کار دیگر', desc: 'اجرای سناریوی مستقل دیگر' }
];

const FORM_FIELD_TYPES: { type: FormFieldType; label: string }[] = [
  { type: 'text', label: 'متن کوتاه' },
  { type: 'textarea', label: 'متن بلند / توضیحات' },
  { type: 'number', label: 'عدد' },
  { type: 'amount', label: 'مبلغ (تومان)' },
  { type: 'select', label: 'فهرست انتخابی (Dropdown)' },
  { type: 'radio', label: 'انتخاب تک‌گزینه‌ای (Radio)' },
  { type: 'multiselect', label: 'انتخاب چندگانه' },
  { type: 'boolean', label: 'تأیید یا رد (بله / خیر)' },
  { type: 'date', label: 'تاریخ' },
  { type: 'receipt_image', label: 'تصویر رسید پرداخت' },
  { type: 'transaction_id', label: 'شماره پیگیری تراکنش' }
];

interface VisualBotBuilderProps {
  onNavigateToMenus?: () => void;
}

export const VisualBotBuilder: React.FC<VisualBotBuilderProps> = ({ onNavigateToMenus }) => {
  const {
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
    products
  } = useStore();

  // Local state for active editing workflow
  const [currentWf, setCurrentWf] = useState<BotWorkflow | null>(activeWorkflow);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);

  // History stack for Undo / Redo
  const [history, setHistory] = useState<BotWorkflow[]>([]);
  const [historyIndex, setHistoryIndex] = useState<number>(-1);

  // Canvas Viewport transformation state (Pan & Zoom)
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState<boolean>(false);
  const [startPan, setStartPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Dragging node state
  const [draggingNodeId, setDraggingNodeId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // UI Modals & Drawers
  const [isDeployModalOpen, setIsDeployModalOpen] = useState(false);
  const [deployChangelog, setDeployChangelog] = useState('');
  const [isDeploying, setIsDeploying] = useState(false);
  const [isVersionDrawerOpen, setIsVersionDrawerOpen] = useState(false);
  const [versionsList, setVersionsList] = useState<BotWorkflowVersion[]>([]);
  const [isNewWfModalOpen, setIsNewWfModalOpen] = useState(false);
  const [newWfTitle, setNewWfTitle] = useState('');
  const [newWfTrigger, setNewWfTrigger] = useState('/start');
  const [newWfCategory, setNewWfCategory] = useState<'shop' | 'support' | 'custom'>('shop');
  const [isLogsModalOpen, setIsLogsModalOpen] = useState(false);

  // Validation report
  const [validationIssues, setValidationIssues] = useState<WorkflowValidationIssue[]>([]);
  const [isValidating, setIsValidating] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [searchFilter, setSearchFilter] = useState('');
  const [selectedNodeTypeFilter, setSelectedNodeTypeFilter] = useState<string>('all');

  const canvasRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Keep currentWf in sync with activeWorkflow
  useEffect(() => {
    if (activeWorkflow) {
      setCurrentWf(activeWorkflow);
      setSelectedNodeId(activeWorkflow.entryNodeId || activeWorkflow.nodes[0]?.id || null);
      setHistory([activeWorkflow]);
      setHistoryIndex(0);
      setHasUnsavedChanges(false);
    }
  }, [activeWorkflow?.id]);

  // Push to undo history when workflow modified
  const updateWorkflowState = (newWf: BotWorkflow, pushToHistory = true) => {
    setCurrentWf(newWf);
    setHasUnsavedChanges(true);
    if (pushToHistory) {
      const upToCurrent = history.slice(0, historyIndex + 1);
      setHistory([...upToCurrent, newWf]);
      setHistoryIndex(upToCurrent.length);
    }
  };

  const handleUndo = () => {
    if (historyIndex > 0) {
      const prev = history[historyIndex - 1];
      setHistoryIndex(historyIndex - 1);
      setCurrentWf(prev);
    }
  };

  const handleRedo = () => {
    if (historyIndex < history.length - 1) {
      const next = history[historyIndex + 1];
      setHistoryIndex(historyIndex + 1);
      setCurrentWf(next);
    }
  };

  const handleSaveDraft = async () => {
    if (!currentWf) return;
    await saveWorkflow(currentWf.id, currentWf);
    setHasUnsavedChanges(false);
  };

  // Run structural validation
  const handleValidate = async () => {
    if (!currentWf) return;
    setIsValidating(true);
    try {
      const result = await validateWorkflow(currentWf);
      setValidationIssues(result.issues || []);
    } finally {
      setIsValidating(false);
    }
  };

  // Auto-validate whenever nodes or edges change
  useEffect(() => {
    if (currentWf) {
      validateWorkflow(currentWf).then((res) => {
        setValidationIssues(res.issues || []);
      });
    }
  }, [currentWf?.nodes, currentWf?.edges]);

  // Selected Node
  const selectedNode = useMemo(() => {
    return currentWf?.nodes.find((n) => n.id === selectedNodeId) || null;
  }, [currentWf, selectedNodeId]);

  // Filtered nodes for canvas display & search
  const visibleNodes = useMemo(() => {
    if (!currentWf) return [];
    return currentWf.nodes.filter((node) => {
      const matchesSearch =
        !searchFilter.trim() ||
        node.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
        (node.description && node.description.toLowerCase().includes(searchFilter.toLowerCase())) ||
        (node.messageText && node.messageText.toLowerCase().includes(searchFilter.toLowerCase()));
      const matchesType =
        selectedNodeTypeFilter === 'all' || node.type === selectedNodeTypeFilter;
      return matchesSearch && matchesType;
    });
  }, [currentWf, searchFilter, selectedNodeTypeFilter]);

  // Canvas Mouse / Pan Handlers
  const handleMouseDownCanvas = (e: React.MouseEvent) => {
    // Only pan if clicked on canvas background
    if (e.target === canvasRef.current || (e.target as HTMLElement).tagName === 'svg') {
      setIsPanning(true);
      setStartPan({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMoveCanvas = (e: React.MouseEvent) => {
    if (isPanning) {
      setPan({ x: e.clientX - startPan.x, y: e.clientY - startPan.y });
    } else if (draggingNodeId && currentWf) {
      const newX = Math.round((e.clientX - pan.x) / zoom - dragOffset.x);
      const newY = Math.round((e.clientY - pan.y) / zoom - dragOffset.y);

      setCurrentWf({
        ...currentWf,
        nodes: currentWf.nodes.map((n) =>
          n.id === draggingNodeId
            ? { ...n, position: { x: Math.max(10, newX), y: Math.max(10, newY) } }
            : n
        )
      });
      setHasUnsavedChanges(true);
    }
  };

  const handleMouseUpCanvas = () => {
    if (isPanning) setIsPanning(false);
    if (draggingNodeId && currentWf) {
      setDraggingNodeId(null);
      updateWorkflowState(currentWf, true);
    }
  };

  // Node Dragging Start
  const handleNodeDragStart = (e: React.MouseEvent, nodeId: string) => {
    e.stopPropagation();
    setSelectedNodeId(nodeId);
    const node = currentWf?.nodes.find((n) => n.id === nodeId);
    if (node) {
      setDraggingNodeId(nodeId);
      const clickX = (e.clientX - pan.x) / zoom;
      const clickY = (e.clientY - pan.y) / zoom;
      setDragOffset({ x: clickX - node.position.x, y: clickY - node.position.y });
    }
  };

  // Add new node onto canvas
  const handleAddNode = (type: WorkflowNodeType) => {
    if (!currentWf) return;
    const newId = 'node_' + Math.random().toString(36).substring(2, 8);
    const config = NODE_TYPE_CONFIG[type];

    // Position near viewport center
    const posX = Math.round(-pan.x / zoom + 260 + (currentWf.nodes.length % 5) * 40);
    const posY = Math.round(-pan.y / zoom + 180 + (currentWf.nodes.length % 5) * 30);

    const newNode: BotNode = {
      id: newId,
      workflowId: currentWf.id,
      type,
      title: `${config.label} ${currentWf.nodes.length + 1}`,
      description: 'تنظیمات این مرحله را در پنل مشخصات کامل فرمایید.',
      position: { x: posX, y: posY },
      isActive: true,
      messageText: `پیام مرحله «${config.label}»`,
      keyboardType: type === 'menu' || type === 'product_select' ? 'inline' : 'reply',
      buttons:
        type === 'menu'
          ? [
              {
                id: 'btn_' + Math.random().toString(36).substring(2, 6),
                text: 'گزینه جدید',
                buttonType: 'inline',
                row: 0,
                col: 0
              }
            ]
          : undefined,
      formFields:
        type === 'form'
          ? [
              {
                id: 'f_' + Math.random().toString(36).substring(2, 6),
                key: 'input_' + (currentWf.nodes.length + 1),
                label: 'فیلد ورودی جدید',
                type: 'text',
                isRequired: true
              }
            ]
          : undefined
    };

    const newEdges = [...currentWf.edges];
    // If a node was currently selected, automatically connect to the new node
    if (selectedNodeId) {
      newEdges.push({
        id: 'edge_' + Math.random().toString(36).substring(2, 7),
        workflowId: currentWf.id,
        sourceNodeId: selectedNodeId,
        targetNodeId: newId,
        label: 'ادامه'
      });
    }

    const updatedWf = {
      ...currentWf,
      nodes: [...currentWf.nodes, newNode],
      edges: newEdges
    };
    updateWorkflowState(updatedWf, true);
    setSelectedNodeId(newId);
  };

  // Delete node
  const handleDeleteNode = (nodeId: string) => {
    if (!currentWf) return;
    if (nodeId === currentWf.entryNodeId) {
      alert('امکان حذف نقطه شروع اصلی گردش کار وجود ندارد. ابتدا نقطه شروع دیگری تعیین نمایید.');
      return;
    }

    const updatedWf = {
      ...currentWf,
      nodes: currentWf.nodes.filter((n) => n.id !== nodeId),
      edges: currentWf.edges.filter((e) => e.sourceNodeId !== nodeId && e.targetNodeId !== nodeId)
    };
    updateWorkflowState(updatedWf, true);
    if (selectedNodeId === nodeId) {
      setSelectedNodeId(updatedWf.entryNodeId || updatedWf.nodes[0]?.id || null);
    }
  };

  // Duplicate node
  const handleDuplicateNode = (node: BotNode) => {
    if (!currentWf) return;
    const newId = 'node_' + Math.random().toString(36).substring(2, 8);
    const duplicatedNode: BotNode = {
      ...JSON.parse(JSON.stringify(node)),
      id: newId,
      title: `${node.title} (کپی)`,
      position: { x: node.position.x + 40, y: node.position.y + 40 }
    };
    const updatedWf = {
      ...currentWf,
      nodes: [...currentWf.nodes, duplicatedNode]
    };
    updateWorkflowState(updatedWf, true);
    setSelectedNodeId(newId);
  };

  // Update selected node attributes
  const handleUpdateSelectedNode = (updates: Partial<BotNode>) => {
    if (!currentWf || !selectedNodeId) return;
    const updatedWf = {
      ...currentWf,
      nodes: currentWf.nodes.map((n) => (n.id === selectedNodeId ? { ...n, ...updates } : n))
    };
    updateWorkflowState(updatedWf, true);
  };

  // Deploy workflow
  const handleExecuteDeploy = async () => {
    if (!currentWf) return;
    setIsDeploying(true);
    try {
      const res = await deployWorkflow(currentWf.id, deployChangelog);
      if (res.success) {
        setIsDeployModalOpen(false);
        setDeployChangelog('');
        setHasUnsavedChanges(false);
      } else {
        alert(
          'خطا در انتشار گردش کار. خطاهای ساختاری را برطرف نمایید:\n' +
            res.issues.map((i) => `• ${i.message}`).join('\n')
        );
      }
    } finally {
      setIsDeploying(false);
    }
  };

  // Open versions drawer
  const handleOpenVersions = async () => {
    if (!currentWf) return;
    const list = await fetchWorkflowVersions(currentWf.id);
    setVersionsList(list);
    setIsVersionDrawerOpen(true);
  };

  // Rollback to version
  const handleRollback = async (verId: string) => {
    if (!currentWf) return;
    if (confirm('آیا از بازگردانی گردش کار به این نسخه اطمینان دارید؟ تغییرات ذخیره‌نشده فعلی جایگزین خواهند شد.')) {
      await rollbackWorkflow(currentWf.id, verId);
      setIsVersionDrawerOpen(false);
      setHasUnsavedChanges(false);
    }
  };

  // Import JSON file
  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        await importWorkflow(parsed);
      } catch (err: any) {
        alert('فایل JSON نامعتبر است: ' + err.message);
      }
    };
    reader.readAsText(file);
  };

  // Calculate SVG curve paths between nodes
  const edgePaths = useMemo(() => {
    if (!currentWf) return [];
    const nodeMap = new Map<string, BotNode>(currentWf.nodes.map((n) => [n.id, n]));
    const NODE_WIDTH = 240;
    const NODE_HEIGHT = 100;

    return currentWf.edges
      .map((edge) => {
        const source = nodeMap.get(edge.sourceNodeId);
        const target = nodeMap.get(edge.targetNodeId);
        if (!source || !target) return null;

        const startX = source.position.x + NODE_WIDTH;
        const startY = source.position.y + NODE_HEIGHT / 2;
        const endX = target.position.x;
        const endY = target.position.y + NODE_HEIGHT / 2;

        const deltaX = Math.abs(endX - startX) * 0.55;
        const cp1X = startX + Math.max(50, deltaX);
        const cp1Y = startY;
        const cp2X = endX - Math.max(50, deltaX);
        const cp2Y = endY;

        const d = `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;
        const midX = (startX + endX) / 2;
        const midY = (startY + endY) / 2;

        return {
          id: edge.id,
          d,
          label: edge.label,
          midX,
          midY,
          sourceId: source.id,
          targetId: target.id
        };
      })
      .filter((ep): ep is NonNullable<typeof ep> => ep !== null);
  }, [currentWf?.nodes, currentWf?.edges]);

  return (
    <div className="flex flex-col h-[calc(100vh-5.5rem)] bg-slate-950 text-slate-100 rounded-2xl border border-slate-800 overflow-hidden shadow-2xl">
      {/* 1. TOP TOOLBAR */}
      <div className="bg-slate-900/95 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 select-none z-20">
        {/* Left: Workflow Selector & Meta */}
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-600/20 text-violet-400 border border-violet-500/30 flex items-center justify-center">
            <GitFork className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/20">
                بخش ۲: رفتار و گردش‌کار
              </span>

              {onNavigateToMenus && (
                <button
                  onClick={onNavigateToMenus}
                  className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/20 flex items-center gap-1 cursor-pointer transition-colors"
                  title="بازگشت به بخش اول: ساخت و مدیریت منوهای ربات"
                >
                  <FolderTree className="w-3 h-3" />
                  <span>بخش ۱: منوها و سوییچ‌ها</span>
                </button>
              )}

              <select
                value={currentWf?.id || ''}
                onChange={(e) => {
                  const found = workflows.find((w) => w.id === e.target.value);
                  if (found) setActiveWorkflow(found);
                }}
                className="bg-slate-800 border border-slate-700 text-white font-bold text-sm rounded-lg px-3 py-1.5 focus:outline-none focus:border-violet-500 cursor-pointer"
              >
                {workflows.map((wf) => (
                  <option key={wf.id} value={wf.id}>
                    {wf.title} {wf.isDeployed ? '🟢' : '🟡 پیش‌نویس'} (v{wf.version})
                  </option>
                ))}
              </select>

              <button
                onClick={() => setIsNewWfModalOpen(true)}
                title="ایجاد گردش کار جدید"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>

              <button
                onClick={() => currentWf && duplicateWorkflow(currentWf.id)}
                title="کپی از این گردش کار"
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-1">
              <span>تریگر:</span>
              <code className="text-violet-300 bg-violet-950/40 px-1.5 py-0.5 rounded border border-violet-800/40">
                {currentWf?.triggerValue || '/start'}
              </code>
              <span>• گره‌ها: {currentWf?.nodes.length || 0}</span>
              <span>• اتصالات: {currentWf?.edges.length || 0}</span>
              {hasUnsavedChanges && (
                <span className="text-amber-400 flex items-center gap-1 font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400"></span>
                  تغییرات ذخیره‌نشده
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Center: Search & Filter */}
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={searchFilter}
              onChange={(e) => setSearchFilter(e.target.value)}
              placeholder="جستجو در مراحل..."
              className="bg-slate-800/80 border border-slate-700/80 rounded-xl pr-8 pl-3 py-1.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-violet-500 w-40 sm:w-56"
            />
          </div>

          <select
            value={selectedNodeTypeFilter}
            onChange={(e) => setSelectedNodeTypeFilter(e.target.value)}
            className="bg-slate-800 border border-slate-700 text-slate-300 text-xs rounded-xl px-2.5 py-1.5 focus:outline-none"
          >
            <option value="all">همه انواع گره‌ها</option>
            {Object.entries(NODE_TYPE_CONFIG).map(([k, cfg]) => (
              <option key={k} value={k}>
                {cfg.label}
              </option>
            ))}
          </select>
        </div>

        {/* Right: Actions, Validation & Deployment */}
        <div className="flex items-center gap-2">
          {/* History Undo / Redo */}
          <div className="flex items-center bg-slate-800 border border-slate-700 rounded-xl p-0.5">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="لغو آخرین تغییر (Undo)"
              className="p-1.5 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="بازگردانی تغییر (Redo)"
              className="p-1.5 text-slate-300 hover:text-white disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
            >
              <RotateCw className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Validation badge button */}
          <button
            onClick={handleValidate}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
              validationIssues.some((i) => i.type === 'error')
                ? 'bg-rose-500/10 text-rose-300 border-rose-500/30'
                : validationIssues.some((i) => i.type === 'warning')
                ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                : 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
            }`}
          >
            {validationIssues.some((i) => i.type === 'error') ? (
              <XCircle className="w-3.5 h-3.5 text-rose-400" />
            ) : validationIssues.some((i) => i.type === 'warning') ? (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            )}
            <span>
              {validationIssues.length === 0
                ? 'ساختار معتبر'
                : `${validationIssues.length} مورد بررسی`}
            </span>
          </button>

          {/* Save Draft */}
          <button
            onClick={handleSaveDraft}
            disabled={!hasUnsavedChanges}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-blue-400" />
            <span>ذخیره پیش‌نویس</span>
          </button>

          {/* Versions History */}
          <button
            onClick={handleOpenVersions}
            title="تاریخچه نسخه‌ها و بازیابی"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
          >
            <History className="w-4 h-4" />
          </button>

          {/* Import / Export */}
          <button
            onClick={() => currentWf && exportWorkflow(currentWf.id)}
            title="خروجی JSON"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
          >
            <Download className="w-4 h-4" />
          </button>

          <button
            onClick={() => fileInputRef.current?.click()}
            title="ورودی JSON"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
          >
            <Upload className="w-4 h-4" />
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImportFile}
            accept=".json"
            className="hidden"
          />

          {/* Live Execution Logs */}
          <button
            onClick={() => {
              refreshWorkflowLogs();
              setIsLogsModalOpen(true);
            }}
            title="سوابق اجرای زنده"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 cursor-pointer"
          >
            <Activity className="w-4 h-4 text-emerald-400" />
          </button>

          {/* Deploy Live Button */}
          <button
            onClick={() => setIsDeployModalOpen(true)}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs shadow-lg shadow-violet-600/25 cursor-pointer"
          >
            <Rocket className="w-3.5 h-3.5" />
            <span>انتشار روی ربات زنده 🚀</span>
          </button>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE: PALETTE + CANVAS + INSPECTOR */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Left: Node Palette Toolbox */}
        <div className="w-64 bg-slate-900/90 border-l border-slate-800 p-3 flex flex-col gap-2 overflow-y-auto select-none z-10">
          <div className="text-xs font-bold text-slate-400 px-1 py-1 flex items-center justify-between">
            <span>جعبه ابزار گره‌ها</span>
            <span className="text-[10px] text-slate-500">کلیک برای افزودن</span>
          </div>

          <div className="space-y-1.5">
            {Object.entries(NODE_TYPE_CONFIG).map(([typeKey, cfg]) => {
              const IconComp = cfg.icon;
              return (
                <button
                  key={typeKey}
                  onClick={() => handleAddNode(typeKey as WorkflowNodeType)}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border text-right transition-all cursor-pointer hover:scale-[1.02] active:scale-[0.98] ${cfg.bg} ${cfg.border} hover:border-violet-500/60`}
                >
                  <div className={`w-7 h-7 rounded-lg bg-slate-900/80 flex items-center justify-center ${cfg.color}`}>
                    <IconComp className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{cfg.label}</div>
                    <div className="text-[10px] text-slate-400 truncate">
                      {typeKey === 'trigger'
                        ? 'نقطه شروع گردش کار'
                        : typeKey === 'menu'
                        ? 'دکمه‌های شیشه‌ای تلگرام'
                        : typeKey === 'form'
                        ? 'فرم دریافت داده از کاربر'
                        : typeKey === 'product_select'
                        ? 'انتخاب سرویس و تعرفه'
                        : typeKey === 'order_checkout'
                        ? 'صدور فاکتور و پرداخت'
                        : typeKey === 'condition'
                        ? 'شاخه‌بندی شرطی'
                        : 'مرحله استاندارد'}
                    </div>
                  </div>
                  <Plus className="w-3.5 h-3.5 text-slate-500" />
                </button>
              );
            })}
          </div>

          {/* Canvas Navigation Controls */}
          <div className="mt-auto pt-3 border-t border-slate-800/80 space-y-2">
            <div className="text-[11px] font-bold text-slate-400 px-1">بزرگنمایی و ناوبری</div>
            <div className="flex items-center justify-between bg-slate-800/80 rounded-xl p-1 border border-slate-700/80">
              <button
                onClick={() => setZoom((z) => Math.min(2, z + 0.15))}
                className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300"
                title="بزرگ‌نمایی"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <span className="text-xs font-mono text-slate-300">{Math.round(zoom * 100)}%</span>
              <button
                onClick={() => setZoom((z) => Math.max(0.4, z - 0.15))}
                className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300"
                title="کوچک‌نمایی"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="p-1.5 hover:bg-slate-700 rounded-lg text-slate-300"
                title="تنظیم مجدد"
              >
                <Maximize2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Center: Graph Canvas */}
        <div
          ref={canvasRef}
          onMouseDown={handleMouseDownCanvas}
          onMouseMove={handleMouseMoveCanvas}
          onMouseUp={handleMouseUpCanvas}
          className="flex-1 h-full bg-[#070a12] relative overflow-hidden cursor-grab active:cursor-grabbing select-none"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(255, 255, 255, 0.08) 1px, transparent 1px)',
            backgroundSize: `${24 * zoom}px ${24 * zoom}px`,
            backgroundPosition: `${pan.x}px ${pan.y}px`
          }}
        >
          {/* SVG Connection Lines */}
          <svg
            className="absolute inset-0 w-full h-full pointer-events-none"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0'
            }}
          >
            <defs>
              <marker
                id="arrowhead"
                markerWidth="8"
                markerHeight="6"
                refX="7"
                refY="3"
                orient="auto"
              >
                <polygon points="0 0, 8 3, 0 6" fill="#8b5cf6" />
              </marker>
            </defs>

            {edgePaths.map((ep) => (
              <g key={ep.id}>
                <path
                  d={ep.d}
                  fill="none"
                  stroke="#6366f1"
                  strokeWidth="2.5"
                  strokeDasharray="4 2"
                  markerEnd="url(#arrowhead)"
                  opacity={0.8}
                />
                {ep.label && (
                  <g transform={`translate(${ep.midX}, ${ep.midY})`}>
                    <rect
                      x="-40"
                      y="-11"
                      width="80"
                      height="22"
                      rx="6"
                      fill="#0f172a"
                      stroke="#4338ca"
                      strokeWidth="1"
                    />
                    <text
                      x="0"
                      y="4"
                      textAnchor="middle"
                      fill="#cbd5e1"
                      fontSize="10"
                      fontFamily="Vazirmatn, sans-serif"
                    >
                      {ep.label}
                    </text>
                  </g>
                )}
              </g>
            ))}
          </svg>

          {/* Render Graph Nodes */}
          <div
            className="absolute inset-0"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: '0 0'
            }}
          >
            {visibleNodes.map((node) => {
              const cfg = NODE_TYPE_CONFIG[node.type] || NODE_TYPE_CONFIG.message;
              const IconComp = cfg.icon;
              const isSelected = selectedNodeId === node.id;
              const isEntry = currentWf?.entryNodeId === node.id;

              return (
                <div
                  key={node.id}
                  onMouseDown={(e) => handleNodeDragStart(e, node.id)}
                  style={{
                    transform: `translate3d(${node.position.x}px, ${node.position.y}px, 0)`
                  }}
                  className={`absolute w-60 rounded-2xl bg-slate-900/95 border backdrop-blur-md shadow-xl transition-shadow cursor-pointer select-none group ${
                    isSelected
                      ? 'border-violet-500 ring-2 ring-violet-500/40 shadow-violet-500/20'
                      : 'border-slate-800 hover:border-slate-700'
                  }`}
                >
                  {/* Node Header */}
                  <div className="p-3 border-b border-slate-800/80 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-7 h-7 rounded-lg bg-slate-800 flex items-center justify-center ${cfg.color}`}>
                        <IconComp className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                          <span>{node.title}</span>
                          {isEntry && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300 text-[9px] border border-emerald-500/30">
                              نقطه شروع
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">{cfg.label}</div>
                      </div>
                    </div>

                    {/* Quick node toolbar */}
                    <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDuplicateNode(node);
                        }}
                        title="کپی گره"
                        className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteNode(node.id);
                        }}
                        title="حذف گره"
                        className="p-1 hover:bg-slate-800 rounded text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Node Body Details Preview */}
                  <div className="p-3 space-y-2 text-xs">
                    {node.messageText && (
                      <p className="text-slate-300 text-[11px] line-clamp-2 leading-relaxed bg-slate-950/60 p-2 rounded-xl border border-slate-800/60 font-mono">
                        {node.messageText}
                      </p>
                    )}

                    {/* Buttons summary */}
                    {node.buttons && node.buttons.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-400 font-semibold">دکمه‌های شیشه‌ای:</div>
                        <div className="flex flex-wrap gap-1">
                          {node.buttons.map((b) => (
                            <span
                              key={b.id}
                              className="px-2 py-0.5 rounded-lg bg-blue-950/60 text-blue-300 border border-blue-800/40 text-[10px] truncate max-w-[190px]"
                            >
                              {b.text}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Form fields summary */}
                    {node.formFields && node.formFields.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] text-slate-400 font-semibold">فیلدهای فرم:</div>
                        <div className="flex flex-wrap gap-1">
                          {node.formFields.map((f) => (
                            <span
                              key={f.id}
                              className="px-2 py-0.5 rounded-lg bg-amber-950/60 text-amber-300 border border-amber-800/40 text-[10px]"
                            >
                              {f.label} {f.isRequired && '*'}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Conditions summary */}
                    {node.conditions && node.conditions.length > 0 && (
                      <div className="space-y-1">
                        <div className="text-[10px] text-purple-400 font-semibold">شاخه‌های شرطی:</div>
                        <div className="text-[10px] text-slate-300 space-y-0.5">
                          {node.conditions.map((c) => (
                            <div key={c.id} className="truncate">
                              • اگر {c.field} {c.operator} {c.value}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Connectors (Input & Output Ports) */}
                  <div className="h-3 flex items-center justify-between px-3 pb-2 text-[9px] text-slate-500">
                    <span>ورودی ←</span>
                    <span>→ خروجی</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Node Properties Inspector Panel */}
        <div className="w-80 sm:w-96 bg-slate-900/95 border-r border-slate-800 flex flex-col overflow-y-auto select-none z-10 p-4 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-violet-400" />
              <span className="font-bold text-sm text-white">تنظیمات و مشخصات گره</span>
            </div>
            {selectedNode && (
              <span className="text-[10px] text-slate-400 font-mono bg-slate-800 px-2 py-0.5 rounded">
                ID: {selectedNode.id}
              </span>
            )}
          </div>

          {selectedNode ? (
            <div className="space-y-4 text-xs">
              {/* Basic Fields */}
              <div className="space-y-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    عنوان گره
                  </label>
                  <input
                    type="text"
                    value={selectedNode.title}
                    onChange={(e) => handleUpdateSelectedNode({ title: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                    توضیحات داخلی (برای مدیر)
                  </label>
                  <input
                    type="text"
                    value={selectedNode.description || ''}
                    onChange={(e) => handleUpdateSelectedNode({ description: e.target.value })}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      نوع گره
                    </label>
                    <select
                      value={selectedNode.type}
                      onChange={(e) =>
                        handleUpdateSelectedNode({ type: e.target.value as WorkflowNodeType })
                      }
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-2 text-white text-xs focus:outline-none"
                    >
                      {Object.entries(NODE_TYPE_CONFIG).map(([k, cfg]) => (
                        <option key={k} value={k}>
                          {cfg.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-slate-400 mb-1">
                      وضعیت نقطه شروع
                    </label>
                    <button
                      onClick={() => {
                        if (currentWf) {
                          updateWorkflowState(
                            { ...currentWf, entryNodeId: selectedNode.id },
                            true
                          );
                        }
                      }}
                      className={`w-full py-2 rounded-xl text-xs font-semibold border ${
                        currentWf?.entryNodeId === selectedNode.id
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                      }`}
                    >
                      {currentWf?.entryNodeId === selectedNode.id
                        ? 'نقطه شروع فعلی ✓'
                        : 'انتخاب به عنوان نقطه شروع'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Message text configuration */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <label className="block text-[11px] font-semibold text-slate-400">
                  متن پیام تلگرام (پشتیبانی از Markdown)
                </label>
                <textarea
                  rows={4}
                  value={selectedNode.messageText || ''}
                  onChange={(e) => handleUpdateSelectedNode({ messageText: e.target.value })}
                  placeholder="متن پیام ارسالی به کاربر در این مرحله..."
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-sans text-xs focus:outline-none focus:border-violet-500"
                />
              </div>

              {/* Keyboard Type */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <label className="block text-[11px] font-semibold text-slate-400">
                  نوع صفحه کلید تلگرام
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['inline', 'reply', 'remove'] as const).map((kt) => (
                    <button
                      key={kt}
                      onClick={() => handleUpdateSelectedNode({ keyboardType: kt })}
                      className={`py-1.5 px-2 rounded-xl border text-xs font-semibold text-center ${
                        selectedNode.keyboardType === kt
                          ? 'bg-violet-600 text-white border-violet-500'
                          : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-slate-200'
                      }`}
                    >
                      {kt === 'inline'
                        ? 'شیشه‌ای (Inline)'
                        : kt === 'reply'
                        ? 'منوی ثابت (Reply)'
                        : 'بدون کیبورد'}
                    </button>
                  ))}
                </div>
              </div>

              {/* Buttons Editor (for menu or nodes with buttons) */}
              <div className="space-y-2 pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-semibold text-slate-400">
                    دکمه‌های این مرحله ({selectedNode.buttons?.length || 0})
                  </label>
                  <button
                    onClick={() => {
                      const newBtn: NodeButton = {
                        id: 'btn_' + Math.random().toString(36).substring(2, 6),
                        text: 'دکمه جدید',
                        buttonType: 'inline',
                        row: selectedNode.buttons?.length || 0,
                        col: 0
                      };
                      handleUpdateSelectedNode({
                        buttons: [...(selectedNode.buttons || []), newBtn]
                      });
                    }}
                    className="flex items-center gap-1 text-[11px] text-violet-400 hover:text-violet-300 font-semibold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>افزودن دکمه</span>
                  </button>
                </div>

                <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
                  {selectedNode.buttons?.map((btn, bIdx) => (
                    <div
                      key={btn.id}
                      className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <input
                          type="text"
                          value={btn.text}
                          onChange={(e) => {
                            const newBtns = [...(selectedNode.buttons || [])];
                            newBtns[bIdx].text = e.target.value;
                            handleUpdateSelectedNode({ buttons: newBtns });
                          }}
                          placeholder="عنوان دکمه"
                          className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs font-semibold"
                        />
                        <button
                          onClick={() => {
                            const newBtns = selectedNode.buttons?.filter((_, i) => i !== bIdx);
                            handleUpdateSelectedNode({ buttons: newBtns });
                          }}
                          className="p-1 hover:bg-slate-700 rounded text-rose-400"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <div>
                          <label className="block text-slate-400 mb-0.5">گره مقصد کلیک:</label>
                          <select
                            value={btn.targetNodeId || ''}
                            onChange={(e) => {
                              const newBtns = [...(selectedNode.buttons || [])];
                              newBtns[bIdx].targetNodeId = e.target.value || undefined;
                              handleUpdateSelectedNode({ buttons: newBtns });

                              // Also create or update edge connection in graph
                              if (e.target.value && currentWf) {
                                const exists = currentWf.edges.some(
                                  (ed) =>
                                    ed.sourceNodeId === selectedNode.id &&
                                    ed.targetNodeId === e.target.value
                                );
                                if (!exists) {
                                  updateWorkflowState(
                                    {
                                      ...currentWf,
                                      edges: [
                                        ...currentWf.edges,
                                        {
                                          id: 'edge_' + Math.random().toString(36).substring(2, 7),
                                          workflowId: currentWf.id,
                                          sourceNodeId: selectedNode.id,
                                          targetNodeId: e.target.value,
                                          label: btn.text
                                        }
                                      ]
                                    },
                                    true
                                  );
                                }
                              }
                            }}
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200"
                          >
                            <option value="">بدون مقصد (کالبک مستقیم)</option>
                            {currentWf?.nodes
                              .filter((n) => n.id !== selectedNode.id)
                              .map((n) => (
                                <option key={n.id} value={n.id}>
                                  {n.title}
                                </option>
                              ))}
                          </select>
                        </div>

                        <div>
                          <label className="block text-slate-400 mb-0.5">شناسه Callback Data:</label>
                          <input
                            type="text"
                            value={btn.callbackData || ''}
                            onChange={(e) => {
                              const newBtns = [...(selectedNode.buttons || [])];
                              newBtns[bIdx].callbackData = e.target.value;
                              handleUpdateSelectedNode({ buttons: newBtns });
                            }}
                            placeholder="مثال: menu_buy"
                            className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 font-mono text-[10px]"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Dynamic Form Builder (when node.type === 'form') */}
              {selectedNode.type === 'form' && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-amber-400">
                      طراحی فیلدهای فرم ({selectedNode.formFields?.length || 0})
                    </label>
                    <button
                      onClick={() => {
                        const newF: FormFieldDefinition = {
                          id: 'f_' + Math.random().toString(36).substring(2, 6),
                          key: 'field_' + (selectedNode.formFields?.length || 0 + 1),
                          label: 'عنوان سوال یا فیلد',
                          type: 'text',
                          isRequired: true
                        };
                        handleUpdateSelectedNode({
                          formFields: [...(selectedNode.formFields || []), newF]
                        });
                      }}
                      className="flex items-center gap-1 text-[11px] text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>افزودن فیلد</span>
                    </button>
                  </div>

                  <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                    {selectedNode.formFields?.map((f, fIdx) => (
                      <div
                        key={f.id}
                        className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <input
                            type="text"
                            value={f.label}
                            onChange={(e) => {
                              const newF = [...(selectedNode.formFields || [])];
                              newF[fIdx].label = e.target.value;
                              handleUpdateSelectedNode({ formFields: newF });
                            }}
                            placeholder="عنوان نمایشی فیلد"
                            className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1 text-white text-xs font-semibold"
                          />
                          <button
                            onClick={() => {
                              const newF = selectedNode.formFields?.filter((_, i) => i !== fIdx);
                              handleUpdateSelectedNode({ formFields: newF });
                            }}
                            className="p-1 hover:bg-slate-700 rounded text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div>
                            <label className="block text-slate-400 mb-0.5">نوع ورودی:</label>
                            <select
                              value={f.type}
                              onChange={(e) => {
                                const newF = [...(selectedNode.formFields || [])];
                                newF[fIdx].type = e.target.value as FormFieldType;
                                handleUpdateSelectedNode({ formFields: newF });
                              }}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200"
                            >
                              {FORM_FIELD_TYPES.map((ft) => (
                                <option key={ft.type} value={ft.type}>
                                  {ft.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block text-slate-400 mb-0.5">شناسه متغیر (Key):</label>
                            <input
                              type="text"
                              value={f.key}
                              onChange={(e) => {
                                const newF = [...(selectedNode.formFields || [])];
                                newF[fIdx].key = e.target.value;
                                handleUpdateSelectedNode({ formFields: newF });
                              }}
                              className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-slate-200 font-mono"
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[10px] text-slate-400">
                          <label className="flex items-center gap-1.5 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={f.isRequired}
                              onChange={(e) => {
                                const newF = [...(selectedNode.formFields || [])];
                                newF[fIdx].isRequired = e.target.checked;
                                handleUpdateSelectedNode({ formFields: newF });
                              }}
                              className="rounded border-slate-700 text-violet-600 focus:ring-0"
                            />
                            <span>پاسخ به این فیلد اجباری است</span>
                          </label>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Action Pipeline (when node.type === 'action') */}
              {selectedNode.type === 'action' && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <div className="flex items-center justify-between">
                    <label className="text-[11px] font-semibold text-orange-400">
                      عملکردهای خودکار این مرحله
                    </label>
                    <button
                      onClick={() => {
                        const newAct: ActionStep = {
                          id: 'act_' + Math.random().toString(36).substring(2, 6),
                          actionType: 'SHOW_MESSAGE',
                          description: 'اجرای مرحله خودکار',
                          params: {}
                        };
                        handleUpdateSelectedNode({
                          actions: [...(selectedNode.actions || []), newAct]
                        });
                      }}
                      className="flex items-center gap-1 text-[11px] text-orange-400 hover:text-orange-300 font-semibold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>افزودن عملکرد</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {selectedNode.actions?.map((act, aIdx) => (
                      <div
                        key={act.id}
                        className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <select
                            value={act.actionType}
                            onChange={(e) => {
                              const newActs = [...(selectedNode.actions || [])];
                              newActs[aIdx].actionType = e.target.value as BotActionType;
                              handleUpdateSelectedNode({ actions: newActs });
                            }}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-white text-xs font-semibold flex-1 ml-2"
                          >
                            {PREDEFINED_ACTIONS.map((pa) => (
                              <option key={pa.type} value={pa.type}>
                                {pa.label} ({pa.type})
                              </option>
                            ))}
                          </select>
                          <button
                            onClick={() => {
                              const newActs = selectedNode.actions?.filter((_, i) => i !== aIdx);
                              handleUpdateSelectedNode({ actions: newActs });
                            }}
                            className="p-1 hover:bg-slate-700 rounded text-rose-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                        <p className="text-[10px] text-slate-400 leading-relaxed">
                          {PREDEFINED_ACTIONS.find((pa) => pa.type === act.actionType)?.desc}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Default Next Node connection */}
              <div className="space-y-1.5 pt-2 border-t border-slate-800">
                <label className="block text-[11px] font-semibold text-slate-400">
                  انتقال خودکار یا مقصد پیش‌فرض:
                </label>
                <select
                  value={selectedNode.defaultNextNodeId || ''}
                  onChange={(e) => {
                    const targetId = e.target.value || undefined;
                    handleUpdateSelectedNode({ defaultNextNodeId: targetId });

                    if (targetId && currentWf) {
                      const exists = currentWf.edges.some(
                        (ed) =>
                          ed.sourceNodeId === selectedNode.id && ed.targetNodeId === targetId
                      );
                      if (!exists) {
                        updateWorkflowState(
                          {
                            ...currentWf,
                            edges: [
                              ...currentWf.edges,
                              {
                                id: 'edge_' + Math.random().toString(36).substring(2, 7),
                                workflowId: currentWf.id,
                                sourceNodeId: selectedNode.id,
                                targetNodeId: targetId,
                                label: 'مرحله بعد'
                              }
                            ]
                          },
                          true
                        );
                      }
                    }
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white text-xs focus:outline-none"
                >
                  <option value="">بدون انتقال خودکار (انتظار برای کلیک یا فرم)</option>
                  {currentWf?.nodes
                    .filter((n) => n.id !== selectedNode.id)
                    .map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.title} ({NODE_TYPE_CONFIG[n.type]?.label || n.type})
                      </option>
                    ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="text-center py-16 text-slate-500 text-xs space-y-2">
              <Sliders className="w-8 h-8 mx-auto opacity-30" />
              <p>گره‌ای برای ویرایش انتخاب نشده است.</p>
              <p className="text-[11px] text-slate-600">
                روی یکی از گره‌های نقشه کلیک کنید تا تنظیمات آن باز شود.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. DEPLOY TO LIVE BOT MODAL */}
      {isDeployModalOpen && currentWf && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Rocket className="w-5 h-5 text-violet-400" />
                <span>انتشار زنده روی ربات تلگرام</span>
              </div>
              <button
                onClick={() => setIsDeployModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              با انتشار این نسخه، ساختار نودها، دکمه‌ها، پیام‌ها و فرم‌ها بلافاصله روی ربات تلگرام
              اعمال می‌شوند بدون اینکه سرویس ربات متوقف یا قطع گردد.
            </p>

            {/* Validation Checklist */}
            <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-1.5 text-xs">
              <div className="font-semibold text-slate-400 text-[11px] mb-1">
                گزارش اعتبارسنجی پیش از انتشار:
              </div>
              {validationIssues.length === 0 ? (
                <div className="flex items-center gap-2 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>تمام گره‌ها و پیوندها تأیید شدند و هیچ خطایی یافت نشد.</span>
                </div>
              ) : (
                validationIssues.map((issue, idx) => (
                  <div
                    key={idx}
                    className={`flex items-start gap-2 text-[11px] ${
                      issue.type === 'error' ? 'text-rose-400' : 'text-amber-400'
                    }`}
                  >
                    {issue.type === 'error' ? (
                      <XCircle className="w-4 h-4 mt-0.5 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" />
                    )}
                    <span>{issue.message}</span>
                  </div>
                ))
              )}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">
                شرح تغییرات این نسخه (Changelog):
              </label>
              <textarea
                rows={3}
                value={deployChangelog}
                onChange={(e) => setDeployChangelog(e.target.value)}
                placeholder="مثال: افزودن فرم مشخصات دستگاه و اتصال به پرداخت ۶۲۱۹-۸۶۱۸-۷۹۹۸-۵۳۲۲..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-white text-xs focus:outline-none focus:border-violet-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setIsDeployModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                انصراف
              </button>
              <button
                onClick={handleExecuteDeploy}
                disabled={isDeploying || validationIssues.some((i) => i.type === 'error')}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-bold text-xs disabled:opacity-50 flex items-center gap-2"
              >
                {isDeploying ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/20 border-t-white rounded-full animate-spin"></span>
                    <span>در حال انتشار...</span>
                  </>
                ) : (
                  <>
                    <Rocket className="w-4 h-4" />
                    <span>تأیید و انتشار نسخه {(currentWf.version || 1) + 1}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 4. VERSIONS & ROLLBACK DRAWER */}
      {isVersionDrawerOpen && currentWf && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex justify-end">
          <div className="bg-slate-900 w-full max-w-md h-full border-r border-slate-800 p-6 flex flex-col space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <History className="w-5 h-5 text-violet-400" />
                <span>تاریخچه نسخه‌ها و بازگردانی</span>
              </div>
              <button
                onClick={() => setIsVersionDrawerOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-400">
              می‌توانید هر یک از نسخه‌های قبلی مستقرشده را بازبینی نموده و در صورت نیاز با ۱ کلیک به آن
              بازگردید.
            </p>

            <div className="flex-1 overflow-y-auto space-y-3 pr-1">
              {versionsList.length === 0 ? (
                <div className="text-center py-12 text-slate-500 text-xs">
                  هنوز نسخه‌ای منتشر نشده است.
                </div>
              ) : (
                versionsList.map((ver) => (
                  <div
                    key={ver.id}
                    className="p-4 rounded-xl bg-slate-800/80 border border-slate-700/80 space-y-2 text-xs"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white">
                        <span>نسخه {ver.versionNumber}</span>
                        {ver.isLive && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] border border-emerald-500/30">
                            نسخه فعال فعلی
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {new Date(ver.deployedAt).toLocaleDateString('fa-IR')}
                      </span>
                    </div>

                    <p className="text-slate-300 text-[11px] leading-relaxed bg-slate-900/60 p-2 rounded-lg">
                      {ver.changelog}
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                      <span>توسط: {ver.author}</span>
                      <span>{ver.snapshot.nodes.length} گره</span>
                    </div>

                    {!ver.isLive && (
                      <button
                        onClick={() => handleRollback(ver.id)}
                        className="w-full mt-2 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-300 border border-violet-500/30 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>بازگردانی به این نسخه</span>
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 5. NEW WORKFLOW MODAL */}
      {isNewWfModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Plus className="w-5 h-5 text-violet-400" />
                <span>ایجاد گردش کار جدید</span>
              </div>
              <button
                onClick={() => setIsNewWfModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  نام و عنوان گردش کار:
                </label>
                <input
                  type="text"
                  value={newWfTitle}
                  onChange={(e) => setNewWfTitle(e.target.value)}
                  placeholder="مثال: استعلام اشتراک و پشتیبانی"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">
                  دستور یا متن تریگر تلگرام:
                </label>
                <input
                  type="text"
                  value={newWfTrigger}
                  onChange={(e) => setNewWfTrigger(e.target.value)}
                  placeholder="مثال: /start یا متن دکمه"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white font-mono focus:outline-none focus:border-violet-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">دسته‌بندی:</label>
                <select
                  value={newWfCategory}
                  onChange={(e) => setNewWfCategory(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none"
                >
                  <option value="shop">فروشگاه و خرید سرویس</option>
                  <option value="support">پشتیبانی و تیکتینگ</option>
                  <option value="custom">سفارشی و اختصاصی</option>
                </select>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setIsNewWfModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 text-xs font-semibold"
              >
                انصراف
              </button>
              <button
                onClick={async () => {
                  if (!newWfTitle.trim()) {
                    alert('لطفاً عنوان گردش کار را وارد فرمایید.');
                    return;
                  }
                  await createWorkflow({
                    title: newWfTitle,
                    triggerValue: newWfTrigger,
                    category: newWfCategory
                  });
                  setIsNewWfModalOpen(false);
                  setNewWfTitle('');
                }}
                className="px-5 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs"
              >
                ایجاد گردش کار
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. EXECUTION LOGS MODAL */}
      {isLogsModalOpen && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-2xl h-[70vh] p-6 flex flex-col space-y-4 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2 text-white font-bold text-base">
                <Activity className="w-5 h-5 text-emerald-400" />
                <span>سوابق اجرای زنده گردش کارها در تلگرام</span>
              </div>
              <button
                onClick={() => setIsLogsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-slate-800 text-slate-400"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-2 pr-1 font-mono text-xs">
              {workflowLogs.length === 0 ? (
                <div className="text-center py-16 text-slate-500">هیچ لاگی ثبت نشده است.</div>
              ) : (
                workflowLogs.slice().reverse().map((log) => (
                  <div
                    key={log.id}
                    className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 text-[11px] flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          log.status === 'SUCCESS' ? 'bg-emerald-400' : 'bg-rose-400'
                        }`}
                      ></span>
                      <span className="text-violet-300 font-semibold">{log.userName || log.userId}</span>
                      <span className="text-slate-400">{log.details}</span>
                    </div>
                    <span className="text-[10px] text-slate-500 shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString('fa-IR')}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
