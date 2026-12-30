import React, { useState } from 'react';
import {
  Sliders,
  FolderTree,
  ToggleLeft,
  PlusCircle,
  Edit2,
  Trash2,
  Eye,
  EyeOff,
  MoveUp,
  MoveDown,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  AlertTriangle,
  History,
  Download,
  Upload,
  Layers,
  Sparkles,
  Server,
  Zap,
  Info,
  Check,
  Power
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { PanelSection, PanelSwitch, FunctionalBinding, SwitchType, SwitchDisplayLocation } from '../types';
import { ICON_MAP } from './Sidebar';

export const PanelBuilder: React.FC = () => {
  const {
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
    resetPanelStructure,
    importPanelStructure
  } = useStore();

  const [activeTab, setActiveTab] = useState<'TREE' | 'SWITCHES' | 'PRESETS' | 'AUDIT'>('TREE');

  // Section Modal States
  const [isSectionModalOpen, setIsSectionModalOpen] = useState(false);
  const [editingSection, setEditingSection] = useState<PanelSection | null>(null);
  const [sectionTitle, setSectionTitle] = useState('');
  const [sectionIcon, setSectionIcon] = useState('Layers');
  const [sectionParentId, setSectionParentId] = useState<string | null>(null);
  const [sectionDescription, setSectionDescription] = useState('');
  const [sectionColor, setSectionColor] = useState('blue');
  const [sectionComponentKey, setSectionComponentKey] = useState('custom_view');

  // Switch Modal States
  const [isSwitchModalOpen, setIsSwitchModalOpen] = useState(false);
  const [editingSwitch, setEditingSwitch] = useState<PanelSwitch | null>(null);
  const [switchKey, setSwitchKey] = useState('');
  const [switchTitle, setSwitchTitle] = useState('');
  const [switchDescription, setSwitchDescription] = useState('');
  const [switchType, setSwitchType] = useState<SwitchType>('BOOLEAN');
  const [switchLocation, setSwitchLocation] = useState<SwitchDisplayLocation>('SECTION');
  const [switchSectionId, setSwitchSectionId] = useState<string>('');
  const [switchBinding, setSwitchBinding] = useState<FunctionalBinding>('CUSTOM_FLAG');
  const [switchOnLabel, setSwitchOnLabel] = useState('فعال');
  const [switchOffLabel, setSwitchOffLabel] = useState('غیرفعال');
  const [switchOnMessage, setSwitchOnMessage] = useState('');
  const [switchOffMessage, setSwitchOffMessage] = useState('');

  // Delete Safety Warning Modal
  const [deleteWarning, setDeleteWarning] = useState<{ id: string; title: string; message: string } | null>(null);

  // Status Feedback
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedbackMsg({ type, text });
    setTimeout(() => setFeedbackMsg(null), 3500);
  };

  // Tree items grouping
  const rootSections = panelSections
    .filter((s) => !s.parentId)
    .sort((a, b) => a.order - b.order);

  const getSubmenus = (parentId: string) => {
    return panelSections
      .filter((s) => s.parentId === parentId)
      .sort((a, b) => a.order - b.order);
  };

  // Section Handlers
  const handleOpenAddSection = (parentId: string | null = null) => {
    setEditingSection(null);
    setSectionTitle('');
    setSectionIcon('Layers');
    setSectionParentId(parentId);
    setSectionDescription('');
    setSectionColor('blue');
    setSectionComponentKey('custom_view');
    setIsSectionModalOpen(true);
  };

  const handleOpenEditSection = (sec: PanelSection) => {
    setEditingSection(sec);
    setSectionTitle(sec.title);
    setSectionIcon(sec.icon);
    setSectionParentId(sec.parentId || null);
    setSectionDescription(sec.description || '');
    setSectionColor(sec.color || 'blue');
    setSectionComponentKey(sec.componentKey || 'custom_view');
    setIsSectionModalOpen(true);
  };

  const handleSaveSection = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sectionTitle.trim()) return;

    if (editingSection) {
      updateSection(
        editingSection.id,
        {
          title: sectionTitle,
          icon: sectionIcon,
          parentId: sectionParentId,
          description: sectionDescription,
          color: sectionColor,
          componentKey: sectionComponentKey
        },
        'ویرایش مشخصات بخش از پنل سازنده'
      );
      showFeedback(`بخش «${sectionTitle}» با موفقیت به‌روزرسانی شد.`);
    } else {
      const siblings = panelSections.filter((s) => s.parentId === sectionParentId);
      const maxOrder = siblings.reduce((max, s) => Math.max(max, s.order), 0);

      addSection({
        title: sectionTitle,
        icon: sectionIcon,
        parentId: sectionParentId,
        description: sectionDescription,
        color: sectionColor,
        order: maxOrder + 1,
        isVisible: true,
        isEnabled: true,
        isBuiltIn: false,
        componentKey: sectionComponentKey
      });
      showFeedback(`بخش جدید «${sectionTitle}» ایجاد شد.`);
    }

    setIsSectionModalOpen(false);
  };

  const handleDeleteSectionClick = (sec: PanelSection) => {
    const result = deleteSection(sec.id);
    if (!result.success) {
      setDeleteWarning({
        id: sec.id,
        title: sec.title,
        message: result.message || 'این بخش قابل حذف نیست.'
      });
    } else {
      showFeedback(`بخش «${sec.title}» با موفقیت حذف شد.`);
    }
  };

  const handleMoveOrder = (sec: PanelSection, direction: 'UP' | 'DOWN') => {
    const siblings = panelSections
      .filter((s) => s.parentId === sec.parentId)
      .sort((a, b) => a.order - b.order);

    const currentIndex = siblings.findIndex((s) => s.id === sec.id);
    if (currentIndex === -1) return;

    if (direction === 'UP' && currentIndex > 0) {
      const targetIndex = currentIndex - 1;
      const reordered = [...siblings];
      const temp = reordered[currentIndex];
      reordered[currentIndex] = reordered[targetIndex];
      reordered[targetIndex] = temp;
      reorderSections(
        reordered.map((s) => s.id),
        sec.parentId
      );
    } else if (direction === 'DOWN' && currentIndex < siblings.length - 1) {
      const targetIndex = currentIndex + 1;
      const reordered = [...siblings];
      const temp = reordered[currentIndex];
      reordered[currentIndex] = reordered[targetIndex];
      reordered[targetIndex] = temp;
      reorderSections(
        reordered.map((s) => s.id),
        sec.parentId
      );
    }
  };

  // Switch Handlers
  const handleOpenAddSwitch = () => {
    setEditingSwitch(null);
    setSwitchKey(`CUSTOM_${Date.now()}`);
    setSwitchTitle('');
    setSwitchDescription('');
    setSwitchType('BOOLEAN');
    setSwitchLocation('SECTION');
    setSwitchSectionId(panelSections[0]?.id || '');
    setSwitchBinding('CUSTOM_FLAG');
    setSwitchOnLabel('فعال');
    setSwitchOffLabel('غیرفعال');
    setSwitchOnMessage('');
    setSwitchOffMessage('');
    setIsSwitchModalOpen(true);
  };

  const handleOpenEditSwitch = (sw: PanelSwitch) => {
    setEditingSwitch(sw);
    setSwitchKey(sw.key);
    setSwitchTitle(sw.title);
    setSwitchDescription(sw.description);
    setSwitchType(sw.type);
    setSwitchLocation(sw.displayLocation);
    setSwitchSectionId(sw.sectionId || '');
    setSwitchBinding(sw.functionalBinding || 'CUSTOM_FLAG');
    setSwitchOnLabel(sw.stateLabels?.onLabel || 'فعال');
    setSwitchOffLabel(sw.stateLabels?.offLabel || 'غیرفعال');
    setSwitchOnMessage(sw.stateMessages?.onMessage || '');
    setSwitchOffMessage(sw.stateMessages?.offMessage || '');
    setIsSwitchModalOpen(true);
  };

  const handleSaveSwitch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!switchTitle.trim() || !switchKey.trim()) return;

    if (editingSwitch) {
      updateSwitch(
        editingSwitch.id,
        {
          key: switchKey,
          title: switchTitle,
          description: switchDescription,
          type: switchType,
          displayLocation: switchLocation,
          sectionId: switchSectionId || undefined,
          functionalBinding: switchBinding,
          stateLabels: { onLabel: switchOnLabel, offLabel: switchOffLabel },
          stateMessages: { onMessage: switchOnMessage, offMessage: switchOffMessage }
        },
        'ویرایش سوئیچ از پنل سازنده'
      );
      showFeedback(`سوئیچ «${switchTitle}» به‌روزرسانی شد.`);
    } else {
      addSwitch({
        key: switchKey,
        title: switchTitle,
        description: switchDescription,
        type: switchType,
        currentValue: true,
        defaultValue: true,
        displayLocation: switchLocation,
        sectionId: switchSectionId || undefined,
        functionalBinding: switchBinding,
        stateLabels: { onLabel: switchOnLabel, offLabel: switchOffLabel },
        stateMessages: { onMessage: switchOnMessage, offMessage: switchOffMessage },
        order: panelSwitches.length + 1,
        isEnabled: true,
        isVisible: true
      });
      showFeedback(`سوئیچ جدید «${switchTitle}» اضافه شد.`);
    }

    setIsSwitchModalOpen(false);
  };

  // Export / Import
  const handleExportStructure = () => {
    const data = {
      exportDate: new Date().toISOString(),
      generator: 'Telegram Shop Dynamic Panel Builder v3.5',
      sections: panelSections,
      switches: panelSwitches
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `panel_structure_${new Date().toISOString().substring(0, 10)}.json`;
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
    showFeedback('فایل پیکربندی ساختار پنل با موفقیت دانلود شد.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (parsed.sections && parsed.switches) {
          importPanelStructure(parsed.sections, parsed.switches);
          showFeedback('پیکربندی ساختار منوها و سوئیچ‌ها با موفقیت اعمال گردید.');
        } else {
          showFeedback('فرمت فایل نامعتبر است.', 'error');
        }
      } catch (err) {
        showFeedback('خطا در خواندن فایل JSON.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const renderIcon = (name: string, cls = 'w-4 h-4') => {
    const IconComp = ICON_MAP[name] || Layers;
    return <IconComp className={cls} />;
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Sliders className="w-5 h-5 text-indigo-400" />
            سازنده پویا و شخصی‌ساز ساختار پنل مدیریت
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            طراحی مرحله‌به‌مرحله ساختار درختی منوها، افزودن سوئیچ‌های سفارشی، جابه‌جایی و کنترل کامل دسترسی‌ها
          </p>
        </div>

        {/* Global Feedback Banner */}
        {feedbackMsg && (
          <div
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              feedbackMsg.type === 'success'
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
            }`}
          >
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            ) : (
              <AlertTriangle className="w-4 h-4 text-rose-400" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-800 pb-2 overflow-x-auto text-xs font-bold">
        <button
          onClick={() => setActiveTab('TREE')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'TREE'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <FolderTree className="w-4 h-4" />
          <span>مدیریت ساختار درختی منوها ({panelSections.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('SWITCHES')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'SWITCHES'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <ToggleLeft className="w-4 h-4" />
          <span>سوئیچ‌ها و متغیرهای پویا ({panelSwitches.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('PRESETS')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'PRESETS'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          <span>قالب‌های آماده و ذخیره/بازیابی</span>
        </button>

        <button
          onClick={() => setActiveTab('AUDIT')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'AUDIT'
              ? 'bg-blue-600 text-white shadow-md'
              : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
          }`}
        >
          <History className="w-4 h-4" />
          <span>سوابق تغییرات ساختار ({panelAuditLogs.length})</span>
        </button>
      </div>

      {/* TAB 1: TREE STRUCTURE & SUBMENUS */}
      {activeTab === 'TREE' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              چیدمان سایدبار به صورت لحظه‌ای از این ساختار درختی رندر می‌شود. می‌توانید بخش‌ها را به زیرمنوی یکدیگر تبدیل کنید.
            </div>
            <button
              onClick={() => handleOpenAddSection(null)}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>افزودن بخش ریشه جدید</span>
            </button>
          </div>

          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3">
            {rootSections.map((sec, rootIdx) => {
              const submenus = getSubmenus(sec.id);
              const hasSubmenus = submenus.length > 0;

              return (
                <div
                  key={sec.id}
                  className="bg-slate-800/50 rounded-xl border border-slate-700/60 p-3.5 space-y-2.5 transition-all"
                >
                  {/* Root Node Header */}
                  <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-slate-300">
                        {renderIcon(sec.icon, 'w-4 h-4')}
                      </div>

                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{sec.title}</span>
                          {sec.isBuiltIn && (
                            <span className="text-[10px] px-2 py-0.2 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                              سیستمی
                            </span>
                          )}
                          {!sec.isVisible && (
                            <span className="text-[10px] px-2 py-0.2 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1">
                              <EyeOff className="w-3 h-3" /> مخفی در منو
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {sec.description || 'بدون توضیحات'}
                        </div>
                      </div>
                    </div>

                    {/* Actions on Root Node */}
                    <div className="flex items-center gap-1.5">
                      {/* Move Order */}
                      <button
                        onClick={() => handleMoveOrder(sec, 'UP')}
                        disabled={rootIdx === 0}
                        title="انتقال به بالا"
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <MoveUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleMoveOrder(sec, 'DOWN')}
                        disabled={rootIdx === rootSections.length - 1}
                        title="انتقال به پایین"
                        className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                      >
                        <MoveDown className="w-3.5 h-3.5" />
                      </button>

                      {/* Add Submenu */}
                      <button
                        onClick={() => handleOpenAddSection(sec.id)}
                        className="px-2.5 py-1 rounded-lg bg-indigo-500/10 text-indigo-300 hover:bg-indigo-500/20 border border-indigo-500/20 text-[11px] flex items-center gap-1 cursor-pointer"
                      >
                        <PlusCircle className="w-3 h-3" />
                        <span>زیرمنو</span>
                      </button>

                      {/* Toggle Visibility */}
                      <button
                        onClick={() => toggleSectionVisibility(sec.id)}
                        title={sec.isVisible ? 'مخفی‌سازی از سایدبار' : 'نمایش در سایدبار'}
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          sec.isVisible
                            ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                            : 'bg-rose-500/10 text-rose-400 hover:bg-rose-500/20'
                        }`}
                      >
                        {sec.isVisible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>

                      {/* Edit */}
                      <button
                        onClick={() => handleOpenEditSection(sec)}
                        title="ویرایش بخش"
                        className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => handleDeleteSectionClick(sec)}
                        title="حذف بخش"
                        className="p-1.5 rounded-lg bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* Submenus Children List */}
                  {hasSubmenus && (
                    <div className="mr-6 pr-3 border-r-2 border-indigo-500/30 space-y-2 mt-2 pt-2">
                      <div className="text-[10px] font-bold text-indigo-400 mb-1">
                        زیرمنوهای این بخش ({submenus.length}):
                      </div>
                      {submenus.map((sub, subIdx) => (
                        <div
                          key={sub.id}
                          className="bg-slate-900/80 rounded-xl p-2.5 border border-slate-700/40 flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="text-slate-400">{renderIcon(sub.icon, 'w-3.5 h-3.5')}</span>
                            <div>
                              <span className="font-semibold text-slate-200">{sub.title}</span>
                              {!sub.isVisible && (
                                <span className="mr-2 text-[10px] text-rose-400 italic">(مخفی)</span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleMoveOrder(sub, 'UP')}
                              disabled={subIdx === 0}
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                              title="بالا"
                            >
                              <MoveUp className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleMoveOrder(sub, 'DOWN')}
                              disabled={subIdx === submenus.length - 1}
                              className="p-1 rounded bg-slate-800 text-slate-400 hover:text-white disabled:opacity-30"
                              title="پایین"
                            >
                              <MoveDown className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => toggleSectionVisibility(sub.id)}
                              className="p-1 rounded bg-slate-800 text-slate-300"
                              title="نمایش/مخفی"
                            >
                              {sub.isVisible ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3 text-rose-400" />}
                            </button>
                            <button
                              onClick={() => handleOpenEditSection(sub)}
                              className="p-1 rounded bg-blue-500/10 text-blue-400"
                              title="ویرایش"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                            <button
                              onClick={() => handleDeleteSectionClick(sub)}
                              className="p-1 rounded bg-rose-500/10 text-rose-400"
                              title="حذف"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: SWITCHES & FEATURE FLAGS */}
      {activeTab === 'SWITCHES' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-400">
              سوئیچ‌های مستقل برای کنترل قابلیت‌های ربات تلگرام، فرآیند خرید، درگاه‌ها و وضعیت سیستم
            </div>
            <button
              onClick={handleOpenAddSwitch}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md cursor-pointer"
            >
              <PlusCircle className="w-4 h-4" />
              <span>تعریف سوئیچ جدید</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {panelSwitches.map((sw) => {
              const isBool = sw.type === 'BOOLEAN';
              const isChecked = Boolean(sw.currentValue);

              return (
                <div
                  key={sw.id}
                  className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-3 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{sw.title}</span>
                          <span className="text-[10px] px-2 py-0.2 rounded font-mono bg-slate-800 text-slate-300">
                            {sw.key}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          {sw.description}
                        </p>
                      </div>

                      {/* Interactive Switch Toggle */}
                      {isBool && (
                        <button
                          onClick={() => toggleSwitchValue(sw.id)}
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                            isChecked ? 'bg-emerald-500' : 'bg-slate-700'
                          }`}
                        >
                          <span
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-lg ring-0 transition duration-200 ease-in-out ${
                              isChecked ? '-translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      )}
                    </div>

                    {/* Metadata tags */}
                    <div className="flex flex-wrap items-center gap-2 pt-2 text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20">
                        محل: {sw.displayLocation}
                      </span>
                      {sw.functionalBinding && (
                        <span className="px-2 py-0.5 rounded bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1 font-mono">
                          <Zap className="w-3 h-3" /> {sw.functionalBinding}
                        </span>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded font-bold ${
                          isChecked ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      >
                        وضعیت: {isChecked ? sw.stateLabels?.onLabel || 'روشن' : sw.stateLabels?.offLabel || 'خاموش'}
                      </span>
                    </div>

                    {/* Notification message sent to bot users */}
                    {sw.stateMessages?.offMessage && !isChecked && (
                      <div className="text-[11px] text-amber-300 bg-amber-500/10 p-2 rounded-lg border border-amber-500/20">
                        📢 پیام ارسالی به کاربر هنگام خاموش بودن: "{sw.stateMessages.offMessage}"
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-800 pt-3 flex items-center justify-between text-xs">
                    <span className="text-[10px] text-slate-500 font-mono">
                      بروزرسانی: {new Date(sw.updatedAt).toLocaleTimeString('fa-IR')}
                    </span>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenEditSwitch(sw)}
                        className="px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 hover:text-white text-[11px] flex items-center gap-1"
                      >
                        <Edit2 className="w-3 h-3" /> ویرایش
                      </button>
                      <button
                        onClick={() => deleteSwitch(sw.id, 'حذف سوئیچ توسط مدیر')}
                        className="p-1 rounded-lg bg-slate-800 text-slate-400 hover:text-rose-400"
                        title="حذف سوئیچ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3: PRESETS & IMPORT/EXPORT */}
      {activeTab === 'PRESETS' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Preset 1 */}
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                  چیدمان پیش‌فرض جامع فروشگاه
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  ساختار کامل و استاندارد با تفکیک درختی مالی، سرورها، باشگاه مشتریان و پشتیبانی.
                </p>
              </div>
              <button
                onClick={() => {
                  resetPanelStructure('DEFAULT');
                  showFeedback('چیدمان پیش‌فرض فروشگاه فعال شد.');
                }}
                className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs"
              >
                اعمال این چیدمان
              </button>
            </div>

            {/* Preset 2 */}
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  چیدمان متمرکز بر امور مالی و سفارشات
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  انتقال بخش امور مالی و فیش‌های بانکی به صدر منوها جهت دسترسی سریع حسابداری.
                </p>
              </div>
              <button
                onClick={() => {
                  resetPanelStructure('FINANCE_FOCUSED');
                  showFeedback('چیدمان مالی با موفقیت اعمال گردید.');
                }}
                className="w-full py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs"
              >
                اعمال چیدمان مالی
              </button>
            </div>

            {/* Backup & Import Box */}
            <div className="bg-slate-900 p-5 rounded-2xl border border-slate-800 space-y-3 flex flex-col justify-between">
              <div>
                <h3 className="font-bold text-white text-sm flex items-center gap-2">
                  <Download className="w-4 h-4 text-cyan-400" />
                  خروجی و ورود ساختار (JSON)
                </h3>
                <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                  دانلود فایل پشتیبان از کلیه ساختار منوها، رنگ‌ها، سوئیچ‌ها و قوانین تنظیم‌شده.
                </p>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={handleExportStructure}
                  className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs flex items-center justify-center gap-1 border border-slate-700"
                >
                  <Download className="w-3.5 h-3.5" /> دانلود JSON
                </button>

                <label className="flex-1 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-bold text-xs flex items-center justify-center gap-1 border border-slate-700 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" /> بارگذاری
                  <input type="file" accept=".json" onChange={handleImportFile} className="hidden" />
                </label>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: PANEL AUDIT LOGS */}
      {activeTab === 'AUDIT' && (
        <div className="bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <History className="w-4 h-4 text-indigo-400" />
              دفتر ثبت سوابق تغییرات ساختار و سوئیچ‌ها (امنیت و رهگیری مدیران)
            </h3>
            <span className="text-xs text-slate-400 font-mono">
              تعداد لاگ‌ها: {panelAuditLogs.length}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-800/60 text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="p-3">رویداد</th>
                  <th className="p-3">هدف</th>
                  <th className="p-3">مقدار قبلی</th>
                  <th className="p-3">مقدار جدید / تغییر</th>
                  <th className="p-3">اقدام‌کننده</th>
                  <th className="p-3">دلیل</th>
                  <th className="p-3">زمان ثبت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {panelAuditLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-800/20">
                    <td className="p-3">
                      <span className="px-2 py-0.5 rounded font-mono text-[10px] bg-indigo-500/10 text-indigo-300 border border-indigo-500/20">
                        {log.action}
                      </span>
                    </td>
                    <td className="p-3 font-semibold text-white">
                      {log.targetName || log.targetId}
                    </td>
                    <td className="p-3 text-slate-400 font-mono text-[11px] truncate max-w-[120px]">
                      {log.oldValue || '—'}
                    </td>
                    <td className="p-3 text-emerald-400 font-mono text-[11px] font-semibold truncate max-w-[180px]">
                      {log.newValue || '—'}
                    </td>
                    <td className="p-3 text-slate-300">{log.performedBy}</td>
                    <td className="p-3 text-slate-400 max-w-xs">{log.reason || '—'}</td>
                    <td className="p-3 text-slate-400 font-mono text-[11px]">
                      {new Date(log.createdAt).toLocaleString('fa-IR')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION MODAL (ADD / EDIT) */}
      {isSectionModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-md p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <FolderTree className="w-5 h-5 text-blue-400" />
              {editingSection ? 'ویرایش مشخصات بخش' : 'افزودن بخش جدید به ساختار منو'}
            </h3>

            <form onSubmit={handleSaveSection} className="space-y-4 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">نام و عنوان بخش (فارسی):</label>
                <input
                  type="text"
                  value={sectionTitle}
                  onChange={(e) => setSectionTitle(e.target.value)}
                  placeholder="مثال: گزارش‌های تکمیلی، مدیریت جشنواره..."
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  required
                />
              </div>

              <div>
                <label className="block text-slate-400 mb-1">جایگاه در درخت منو (والد):</label>
                <select
                  value={sectionParentId || ''}
                  onChange={(e) => setSectionParentId(e.target.value || null)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                >
                  <option value="">منوی اصلی (ریشه بدون والد)</option>
                  {rootSections
                    .filter((s) => !editingSection || s.id !== editingSection.id)
                    .map((r) => (
                      <option key={r.id} value={r.id}>
                        زیرمنوی: {r.title}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">آیکون نمایش:</label>
                  <select
                    value={sectionIcon}
                    onChange={(e) => setSectionIcon(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                  >
                    {Object.keys(ICON_MAP).map((iconName) => (
                      <option key={iconName} value={iconName}>
                        {iconName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">رنگ شاخص:</label>
                  <select
                    value={sectionColor}
                    onChange={(e) => setSectionColor(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="blue">آبی (Blue)</option>
                    <option value="emerald">سبز (Emerald)</option>
                    <option value="purple">بنفش (Purple)</option>
                    <option value="rose">قرمز (Rose)</option>
                    <option value="amber">کهربایی (Amber)</option>
                    <option value="cyan">فیروزه‌ای (Cyan)</option>
                    <option value="slate">خاکستری (Slate)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">اتصال به صفحه / کامپوننت سیستم:</label>
                <select
                  value={sectionComponentKey}
                  onChange={(e) => setSectionComponentKey(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                >
                  <option value="dashboard">داشبورد آماری (Dashboard)</option>
                  <option value="revenue">مدیریت مالی و درآمد (Revenue)</option>
                  <option value="orders">سفارش‌ها و فیش‌های بانکی (Orders)</option>
                  <option value="products">سرویس‌ها و تعرفه‌ها (Products)</option>
                  <option value="configs">انبار کانفیگ‌ها (Configs)</option>
                  <option value="satisfaction">رضایت مشتریان (Satisfaction)</option>
                  <option value="discounts">کدهای تخفیف (Discounts)</option>
                  <option value="users">مدیریت کاربران (Users)</option>
                  <option value="broadcast">ارسال پیام همگانی (Broadcast)</option>
                  <option value="support">پشتیبانی آنلاین (Support)</option>
                  <option value="audit">سوابق مالی و دیتابیس (Audit & Backup)</option>
                  <option value="builder">سازنده پویا و شخصی‌ساز پنل (Builder)</option>
                  <option value="code">کدهای پایتون و نصب سرور (Python Code)</option>
                  <option value="simulator">شبیه‌ساز زنده تلگرام (Simulator)</option>
                  <option value="custom_view">نمای سفارشی همراه با سوئیچ‌ها (Custom View)</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">توضیحات تکمیلی:</label>
                <textarea
                  rows={2}
                  value={sectionDescription}
                  onChange={(e) => setSectionDescription(e.target.value)}
                  placeholder="توضیح کوتاه درباره این بخش..."
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSectionModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold"
                >
                  ذخیره در ساختار درختی
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SWITCH MODAL (ADD / EDIT) */}
      {isSwitchModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <ToggleLeft className="w-5 h-5 text-emerald-400" />
              {editingSwitch ? 'ویرایش مشخصات سوئیچ' : 'افزودن سوئیچ و متغیر جدید'}
            </h3>

            <form onSubmit={handleSaveSwitch} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">عنوان سوئیچ:</label>
                  <input
                    type="text"
                    value={switchTitle}
                    onChange={(e) => setSwitchTitle(e.target.value)}
                    placeholder="مثال: الزام ارسال کارت ملی..."
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">شناسه یکتا (Key Slug):</label>
                  <input
                    type="text"
                    value={switchKey}
                    onChange={(e) => setSwitchKey(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
                    placeholder="ENABLE_FEATURE_X"
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs font-mono"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">توضیحات عملکرد سوئیچ:</label>
                <textarea
                  rows={2}
                  value={switchDescription}
                  onChange={(e) => setSwitchDescription(e.target.value)}
                  placeholder="شرح عملکرد این سوئیچ در ربات و پنل..."
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">محل نمایش سوئیچ:</label>
                  <select
                    value={switchLocation}
                    onChange={(e) => setSwitchLocation(e.target.value as SwitchDisplayLocation)}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="HEADER">هدر بالای پنل (دسترسی سریع)</option>
                    <option value="SECTION">داخل بخش مربوطه</option>
                    <option value="DASHBOARD">داشبورد اصلی</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-400 mb-1">اتصال به منطق برنامه (Binding):</label>
                  <select
                    value={switchBinding}
                    onChange={(e) => setSwitchBinding(e.target.value as FunctionalBinding)}
                    className="w-full bg-slate-800 border border-slate-700 text-slate-200 px-3 py-2 rounded-xl text-xs font-mono"
                  >
                    <option value="STORE_SALES_ACTIVE">STORE_SALES_ACTIVE (باز/بستن کل فروشگاه)</option>
                    <option value="PRODUCTS_VIEW_ENABLED">PRODUCTS_VIEW_ENABLED (مشاهده محصولات)</option>
                    <option value="REFERRAL_SYSTEM_ACTIVE">REFERRAL_SYSTEM_ACTIVE (سیستم رفرال و پاداش)</option>
                    <option value="CUSTOMER_REVIEWS_ACTIVE">CUSTOMER_REVIEWS_ACTIVE (ثبت رضایت مشتری)</option>
                    <option value="CARD_TO_CARD_ACTIVE">CARD_TO_CARD_ACTIVE (درگاه کارت به کارت)</option>
                    <option value="WALLET_PAYMENT_ACTIVE">WALLET_PAYMENT_ACTIVE (پرداخت کیف پول)</option>
                    <option value="DISCOUNT_CODES_ACTIVE">DISCOUNT_CODES_ACTIVE (کدهای تخفیف)</option>
                    <option value="CUSTOM_FLAG">CUSTOM_FLAG (تنظیمات توسعه‌پذیر سفارشی)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-400 mb-1">برچسب در حالت روشن:</label>
                  <input
                    type="text"
                    value={switchOnLabel}
                    onChange={(e) => setSwitchOnLabel(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-slate-400 mb-1">برچسب در حالت خاموش:</label>
                  <input
                    type="text"
                    value={switchOffLabel}
                    onChange={(e) => setSwitchOffLabel(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1">پیام ارسالی به مشتری در ربات هنگام غیرفعال بودن:</label>
                <input
                  type="text"
                  value={switchOffMessage}
                  onChange={(e) => setSwitchOffMessage(e.target.value)}
                  placeholder="مثال: این بخش موقتاً در حال به‌روزرسانی است..."
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsSwitchModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                >
                  ذخیره سوئیچ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* SAFETY WARNING MODAL */}
      {deleteWarning && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-amber-500/40 rounded-2xl w-full max-w-md p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3 text-amber-400">
              <ShieldCheck className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-white">حفاظت از اطلاعات سیستمی</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed bg-amber-500/10 p-3 rounded-xl border border-amber-500/20">
              {deleteWarning.message}
            </p>

            <p className="text-[11px] text-slate-400">
              جهت حفظ یکپارچگی حسابداری و سفارش‌های مشتریان، حذف ناخواسته این بخش مسدود شده است اما می‌توانید وضعیت آن را روی «مخفی» قرار دهید.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={() => setDeleteWarning(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-white text-xs font-bold hover:bg-slate-700"
              >
                متوجه شدم
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
