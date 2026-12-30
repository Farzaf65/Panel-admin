import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Search,
  RotateCcw,
  Save,
  Eye,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Copy,
  CornerDownLeft,
  Undo2,
  MapPin,
  Sliders,
  Layers
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BotGuideCategory, BotGuidePlaceholder, BotGuideTextEntry } from '../types';

const CATEGORY_OPTIONS: Array<{ key: 'all' | BotGuideCategory; label: string }> = [
  { key: 'all', label: 'همه بخش‌ها' },
  { key: 'main_menu', label: 'منوی اصلی و شروع ربات' },
  { key: 'buy_menu', label: 'منوی خرید سرویس' },
  { key: 'service_plans', label: 'تعرفه‌های سرویس‌ها' },
  { key: 'location_and_checkout', label: 'لوکیشن و پرداخت' },
  { key: 'free_test', label: 'دریافت تست رایگان' },
  { key: 'satisfaction', label: 'رضایت مشتری' },
  { key: 'support', label: 'پشتیبانی و تیکت' },
  { key: 'order_chat', label: 'چت آنلاین سفارش‌ها' },
  { key: 'custom_switch', label: 'سوئیچ‌های سفارشی' }
];

type StatusFilter = 'all' | 'customized' | 'default' | 'active_only';
type PreviewMode = 'sample' | 'tokens';

function renderFormattedTelegramText(
  rawText: string,
  placeholders: BotGuidePlaceholder[],
  previewMode: PreviewMode
): React.ReactNode {
  let processed = rawText || '';

  const tokenSampleMap = new Map<string, BotGuidePlaceholder>();
  for (const ph of placeholders) {
    tokenSampleMap.set(ph.token, ph);
    if (previewMode === 'sample') {
      processed = processed.split(ph.token).join(ph.sampleValue || ph.token);
    }
  }

  const lines = processed.split('\n');

  const renderInlineTokens = (line: string, lineIdx: number): React.ReactNode[] => {
    const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\{[a-zA-Z0-9_]+\})/g;
    const nodes: React.ReactNode[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;
    let partIdx = 0;

    while ((match = pattern.exec(line)) !== null) {
      if (match.index > lastIndex) {
        nodes.push(line.slice(lastIndex, match.index));
      }
      const matched = match[0];
      const key = `${lineIdx}-${partIdx++}`;

      if (matched.startsWith('**') && matched.endsWith('**') && matched.length > 4) {
        const inner = matched.slice(2, -2);
        nodes.push(
          <strong key={key} className="font-bold text-white">
            {inner}
          </strong>
        );
      } else if (matched.startsWith('`') && matched.endsWith('`') && matched.length > 2) {
        const inner = matched.slice(1, -1);
        nodes.push(
          <code
            key={key}
            className="px-1.5 py-0.5 mx-0.5 rounded bg-slate-950/70 text-sky-300 font-mono text-[11px]"
            dir="ltr"
          >
            {inner}
          </code>
        );
      } else if (matched.startsWith('{') && matched.endsWith('}')) {
        const phInfo = tokenSampleMap.get(matched);
        nodes.push(
          <span
            key={key}
            title={phInfo ? `${phInfo.label} (نمونه: ${phInfo.sampleValue})` : 'متغیر سیستمی'}
            className="px-1 py-0.5 mx-0.5 rounded bg-amber-500/20 text-amber-300 font-mono text-[11px]"
            dir="ltr"
          >
            {matched}
          </span>
        );
      } else {
        nodes.push(matched);
      }

      lastIndex = match.index + matched.length;
    }

    if (lastIndex < line.length) {
      nodes.push(line.slice(lastIndex));
    }

    return nodes;
  };

  return lines.map((line, idx) => (
    <React.Fragment key={idx}>
      {line.length === 0 ? '\u00A0' : renderInlineTokens(line, idx)}
      {idx < lines.length - 1 && <br />}
    </React.Fragment>
  ));
}

export const BotGuideTextsManagement: React.FC = () => {
  const {
    botGuideTexts,
    refreshBotGuideTexts,
    updateBotGuideText,
    resetBotGuideText
  } = useStore();

  const [selectedId, setSelectedId] = useState<string>('');
  const [draftText, setDraftText] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeCategory, setActiveCategory] = useState<'all' | BotGuideCategory>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [previewMode, setPreviewMode] = useState<PreviewMode>('sample');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    setIsLoading(true);
    refreshBotGuideTexts().finally(() => setIsLoading(false));
  }, []);

  const hasCustomSwitches = useMemo(
    () => botGuideTexts.some((item) => item.category === 'custom_switch'),
    [botGuideTexts]
  );

  const visibleCategoryTabs = useMemo(
    () =>
      CATEGORY_OPTIONS.filter(
        (opt) => opt.key !== 'custom_switch' || hasCustomSwitches
      ),
    [hasCustomSwitches]
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return botGuideTexts.filter((item) => {
      if (activeCategory !== 'all' && item.category !== activeCategory) return false;
      if (statusFilter === 'customized' && !item.isCustomized) return false;
      if (statusFilter === 'default' && item.isCustomized) return false;
      if (statusFilter === 'active_only' && !item.isActiveInBot) return false;

      if (!q) return true;
      const haystack = [
        item.title,
        item.menuName,
        item.switchName,
        item.serviceName,
        item.stageLabel,
        item.triggerLabel,
        item.locationInBot,
        item.effectiveText,
        item.inlineButtonsRows.flat().map((b) => b.text).join(' ')
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [botGuideTexts, activeCategory, statusFilter, searchQuery]);

  const selectedEntry: BotGuideTextEntry | undefined = useMemo(() => {
    if (!filteredEntries.length) {
      return botGuideTexts.find((item) => item.id === selectedId);
    }
    return (
      filteredEntries.find((item) => item.id === selectedId) ||
      filteredEntries[0]
    );
  }, [filteredEntries, botGuideTexts, selectedId]);

  useEffect(() => {
    if (selectedEntry && selectedEntry.id !== selectedId) {
      setSelectedId(selectedEntry.id);
      setDraftText(selectedEntry.effectiveText);
      setFeedback(null);
    }
  }, [selectedEntry?.id]);

  const handleSelectEntry = (entry: BotGuideTextEntry) => {
    setSelectedId(entry.id);
    setDraftText(entry.effectiveText);
    setFeedback(null);
  };

  const handleManualRefresh = async () => {
    setIsLoading(true);
    setFeedback(null);
    await refreshBotGuideTexts();
    setIsLoading(false);
  };

  const isDirty = Boolean(
    selectedEntry && draftText.replace(/\r\n/g, '\n') !== (selectedEntry.effectiveText || '').replace(/\r\n/g, '\n')
  );

  const isDifferentFromDefault = Boolean(
    selectedEntry && draftText.replace(/\r\n/g, '\n') !== (selectedEntry.defaultText || '').replace(/\r\n/g, '\n')
  );

  const handleSave = async () => {
    if (!selectedEntry) return;
    if (!draftText.trim()) {
      setFeedback({ type: 'error', text: 'متن راهنما نمی‌تواند خالی باشد.' });
      return;
    }

    setIsSaving(true);
    setFeedback(null);
    const res = await updateBotGuideText(selectedEntry.id, draftText, 'مدیر سیستم');
    setIsSaving(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.error || 'ذخیره متن با خطا مواجه شد.' });
      return;
    }

    if (res.item) {
      setDraftText(res.item.effectiveText);
    }
    setFeedback({
      type: 'success',
      text: 'متن جدید با موفقیت ذخیره شد و بلافاصله روی ربات تلگرام فعال گردید.'
    });
  };

  const handleResetToDefault = async () => {
    if (!selectedEntry) return;
    setIsResetting(true);
    setFeedback(null);
    const res = await resetBotGuideText(selectedEntry.id, 'مدیر سیستم');
    setIsResetting(false);

    if (!res.success) {
      setFeedback({ type: 'error', text: res.error || 'بازگردانی به حالت پیش‌فرض ناموفق بود.' });
      return;
    }

    if (res.item) {
      setDraftText(res.item.effectiveText);
    } else {
      setDraftText(selectedEntry.defaultText);
    }
    setFeedback({
      type: 'success',
      text: 'متن این بخش به نسخه پیش‌فرض اصلی ربات بازگردانده شد.'
    });
  };

  const handleDiscardDraft = () => {
    if (!selectedEntry) return;
    setDraftText(selectedEntry.effectiveText);
    setFeedback(null);
  };

  const handleInsertPlaceholder = (token: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraftText((prev) => `${prev}${prev.endsWith(' ') || prev.length === 0 ? '' : ' '}${token}`);
      return;
    }
    const start = el.selectionStart ?? draftText.length;
    const end = el.selectionEnd ?? draftText.length;
    const nextValue = draftText.slice(0, start) + token + draftText.slice(end);
    setDraftText(nextValue);
    requestAnimationFrame(() => {
      el.focus();
      const cursorPos = start + token.length;
      el.setSelectionRange(cursorPos, cursorPos);
    });
  };

  const totalCount = botGuideTexts.length;
  const customizedCount = useMemo(
    () => botGuideTexts.filter((i) => i.isCustomized).length,
    [botGuideTexts]
  );
  const activeCount = useMemo(
    () => botGuideTexts.filter((i) => i.isActiveInBot).length,
    [botGuideTexts]
  );

  const totalButtonsInSelected = useMemo(
    () =>
      selectedEntry
        ? selectedEntry.inlineButtonsRows.reduce((acc, row) => acc + row.length, 0)
        : 0,
    [selectedEntry]
  );

  return (
    <div className="space-y-4">
      {/* Top Bar & Stats Strip */}
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 sm:p-5">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-lg bg-slate-800 border border-slate-700 text-sky-400 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-base font-bold text-white">
                مدیریت متن‌های راهنمای ربات
              </h1>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                مشاهده، دسته‌بندی، پیش‌نمایش و ویرایش پیام‌های توضیحی متصل به دکمه‌های شیشه‌ای ربات تلگرام بدون تغییر در سایر بخش‌ها
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 lg:gap-6">
            <div className="flex items-center gap-5 text-xs">
              <div>
                <div className="text-slate-400 text-[11px]">کل متن‌های شیشه‌ای</div>
                <div className="text-sm font-bold text-white tabular-nums mt-0.5">
                  {totalCount.toLocaleString('fa-IR')}
                </div>
              </div>
              <div className="h-7 w-px bg-slate-800" />
              <div>
                <div className="text-slate-400 text-[11px]">فعال در ربات</div>
                <div className="text-sm font-bold text-emerald-400 tabular-nums mt-0.5">
                  {activeCount.toLocaleString('fa-IR')}
                </div>
              </div>
              <div className="h-7 w-px bg-slate-800" />
              <div>
                <div className="text-slate-400 text-[11px]">ویرایش‌شده</div>
                <div className="text-sm font-bold text-amber-400 tabular-nums mt-0.5">
                  {customizedCount.toLocaleString('fa-IR')}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleManualRefresh}
              disabled={isLoading}
              className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>بروزرسانی فهرست</span>
            </button>
          </div>
        </div>

        {/* Category Tabs & Filters */}
        <div className="mt-4 pt-4 border-t border-slate-800 flex flex-col gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {visibleCategoryTabs.map((cat) => {
              const count =
                cat.key === 'all'
                  ? botGuideTexts.length
                  : botGuideTexts.filter((i) => i.category === cat.key).length;
              const isSelected = activeCategory === cat.key;
              return (
                <button
                  key={cat.key}
                  type="button"
                  onClick={() => setActiveCategory(cat.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-sky-600 text-white'
                      : 'bg-slate-800/70 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-800'
                  }`}
                >
                  <span>{cat.label}</span>
                  <span
                    className={`text-[11px] tabular-nums ${
                      isSelected ? 'text-sky-100' : 'text-slate-500'
                    }`}
                  >
                    ({count.toLocaleString('fa-IR')})
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="جستجو بر اساس عنوان، منو، سوئیچ، متن راهنما یا عنوان دکمه شیشه‌ای..."
                className="w-full bg-slate-950 border border-slate-800 rounded-lg pr-9 pl-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
              />
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(
                [
                  { id: 'all', label: 'همه وضعیت‌ها' },
                  { id: 'active_only', label: 'فقط فعال' },
                  { id: 'customized', label: 'ویرایش‌شده' },
                  { id: 'default', label: 'پیش‌فرض' }
                ] as Array<{ id: StatusFilter; label: string }>
              ).map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setStatusFilter(f.id)}
                  className={`px-2.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === f.id
                      ? 'bg-slate-800 text-sky-400 border border-sky-500/40'
                      : 'bg-slate-950 text-slate-400 hover:text-slate-200 border border-slate-800'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left / Master List */}
        <div className="xl:col-span-4 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
            <span className="text-xs font-bold text-slate-200">
              فهرست مراحل و پیام‌های راهنما
            </span>
            <span className="text-[11px] text-slate-400 tabular-nums">
              {filteredEntries.length.toLocaleString('fa-IR')} مورد
            </span>
          </div>

          {isLoading && botGuideTexts.length === 0 ? (
            <div className="p-4 space-y-2.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <div
                  key={n}
                  className="h-16 rounded-lg bg-slate-800/60"
                />
              ))}
            </div>
          ) : filteredEntries.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-xs font-semibold text-slate-300">
                موردی با فیلترهای انتخابی پیدا نشد
              </p>
              <p className="text-[11px] text-slate-500">
                عبارت جستجو یا دسته‌بندی را تغییر دهید تا متن‌های راهنمای ربات نمایش داده شوند.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveCategory('all');
                  setStatusFilter('all');
                }}
                className="mt-2 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                پاک کردن فیلترها
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-800/80 max-h-[720px] overflow-y-auto">
              {filteredEntries.map((item) => {
                const isSelected = selectedEntry?.id === item.id;
                const btnCount = item.inlineButtonsRows.reduce(
                  (sum, r) => sum + r.length,
                  0
                );
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectEntry(item)}
                    className={`w-full text-right px-4 py-3 transition-colors cursor-pointer block ${
                      isSelected
                        ? 'bg-slate-800/90'
                        : 'hover:bg-slate-800/40'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`text-xs font-bold leading-snug ${
                          isSelected ? 'text-sky-400' : 'text-slate-100'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`text-[11px] font-medium shrink-0 ${
                          item.isCustomized
                            ? 'text-amber-400'
                            : item.isActiveInBot
                            ? 'text-emerald-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {item.isCustomized
                          ? 'ویرایش‌شده'
                          : item.isActiveInBot
                          ? 'فعال'
                          : 'غیرفعال'}
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-400 mt-1 truncate">
                      {item.menuName} · {item.stageLabel} ·{' '}
                      <span className="tabular-nums">
                        {btnCount.toLocaleString('fa-IR')} دکمه شیشه‌ای
                      </span>
                    </div>

                    <div className="text-[11px] text-slate-500 mt-1 truncate">
                      {item.effectiveText.replace(/\s+/g, ' ').trim()}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Right / Editor & Live Preview */}
        <div className="xl:col-span-8 bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          {!selectedEntry ? (
            <div className="p-10 text-center text-xs text-slate-400">
              یک بخش را از فهرست سمت راست انتخاب کنید تا موقعیت، دکمه‌های شیشه‌ای و ویرایشگر متن آن نمایش داده شود.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {/* Context Metadata Header */}
              <div className="p-4 sm:p-5 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-sm font-bold text-white">
                        {selectedEntry.title}
                      </h2>
                      {isDirty && (
                        <span className="text-[11px] font-semibold text-amber-400">
                          • تغییرات ذخیره نشده
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {selectedEntry.categoryLabel} · {selectedEntry.menuName} ·{' '}
                      {selectedEntry.serviceName} ·{' '}
                      {selectedEntry.isActiveInBot
                        ? 'وضعیت در ربات: فعال'
                        : 'وضعیت در ربات: غیرفعال در سوئیچ‌ها'}
                    </p>
                  </div>

                  {selectedEntry.updatedAt && (
                    <div className="text-[11px] text-slate-500 tabular-nums shrink-0">
                      آخرین ویرایش:{' '}
                      {new Date(selectedEntry.updatedAt).toLocaleString('fa-IR')}
                    </div>
                  )}
                </div>

                {/* Location & Trigger Breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-800/80 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <MapPin className="w-3.5 h-3.5 text-sky-400" />
                      <span>مسیر دقیق در ربات</span>
                    </div>
                    <div className="text-slate-200 leading-relaxed">
                      {selectedEntry.locationInBot}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                      <span>سوئیچ / دستور اجراکننده</span>
                    </div>
                    <div className="text-slate-200 leading-relaxed">
                      {selectedEntry.triggerLabel}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                      <Layers className="w-3.5 h-3.5 text-emerald-400" />
                      <span>دکمه‌های شیشه‌ای متصل</span>
                    </div>
                    <div className="text-slate-200 leading-relaxed tabular-nums">
                      {totalButtonsInSelected.toLocaleString('fa-IR')} دکمه در{' '}
                      {selectedEntry.inlineButtonsRows.length.toLocaleString('fa-IR')} ردیف
                      {selectedEntry.switchName ? ` · سوئیچ: ${selectedEntry.switchName}` : ''}
                    </div>
                  </div>
                </div>
              </div>

              {/* Editor + Live Preview Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-800">
                {/* Text Editor Column */}
                <div className="lg:col-span-7 p-4 sm:p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <label className="text-xs font-bold text-slate-200">
                      متن راهنمای بالای دکمه‌های شیشه‌ای
                    </label>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {draftText.length.toLocaleString('fa-IR')} کاراکتر
                    </span>
                  </div>

                  <textarea
                    ref={textareaRef}
                    value={draftText}
                    onChange={(e) => {
                      setDraftText(e.target.value);
                      if (feedback) setFeedback(null);
                    }}
                    rows={11}
                    dir="rtl"
                    placeholder="متن راهنمای این مرحله از ربات را بنویسید..."
                    className="w-full bg-slate-950 border border-slate-800 focus:border-sky-500 rounded-lg p-3 text-xs text-slate-100 leading-6 focus:outline-none resize-y font-sans"
                  />

                  <div className="text-[11px] text-slate-500 flex flex-wrap items-center justify-between gap-2">
                    <span>
                      قالب‌بندی مجاز: <code className="text-slate-300" dir="ltr">**متن ضخیم**</code> و{' '}
                      <code className="text-slate-300" dir="ltr">`متن قابل کپی`</code>
                    </span>
                    {selectedEntry.isCustomized && (
                      <span className="text-amber-400">
                        دارای متن اختصاصی ذخیره شده
                      </span>
                    )}
                  </div>

                  {/* Dynamic Placeholders */}
                  {selectedEntry.placeholders.length > 0 && (
                    <div className="pt-2 border-t border-slate-800/80 space-y-2">
                      <div className="text-[11px] font-medium text-slate-400">
                        متغیرهای پویای قابل درج در متن (با کلیک در محل مکان‌نما قرار می‌گیرد):
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {selectedEntry.placeholders.map((ph) => (
                          <button
                            key={ph.token}
                            type="button"
                            onClick={() => handleInsertPlaceholder(ph.token)}
                            title={`نمونه مقدار: ${ph.sampleValue}`}
                            className="px-2 py-1 rounded bg-slate-950 hover:bg-slate-800 border border-slate-800 text-[11px] text-slate-200 flex items-center gap-1.5 cursor-pointer"
                          >
                            <code className="font-mono text-sky-400" dir="ltr">
                              {ph.token}
                            </code>
                            <span className="text-slate-400">{ph.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  {feedback && (
                    <div
                      className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                        feedback.type === 'success'
                          ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300'
                          : 'bg-rose-950/40 border-rose-700/50 text-rose-300'
                      }`}
                    >
                      {feedback.type === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                      ) : (
                        <AlertCircle className="w-4 h-4 shrink-0" />
                      )}
                      <span>{feedback.text}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving || !draftText.trim() || (!isDirty && !selectedEntry.isCustomized && !isDifferentFromDefault)}
                        className="px-4 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Save className="w-3.5 h-3.5" />
                        <span>{isSaving ? 'در حال ذخیره...' : 'ذخیره و اعمال روی ربات'}</span>
                      </button>

                      {isDirty && (
                        <button
                          type="button"
                          onClick={handleDiscardDraft}
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Undo2 className="w-3.5 h-3.5" />
                          <span>لغو تغییرات پیش‌نویس</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={handleResetToDefault}
                      disabled={isResetting || (!selectedEntry.isCustomized && !isDirty && !isDifferentFromDefault)}
                      className="px-3 py-2 rounded-lg bg-slate-950 hover:bg-slate-800 border border-slate-700 disabled:opacity-40 disabled:cursor-not-allowed text-slate-300 text-xs font-medium flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{isResetting ? 'در حال بازگردانی...' : 'بازگردانی به پیش‌فرض ربات'}</span>
                    </button>
                  </div>
                </div>

                {/* Live Telegram Preview Column */}
                <div className="lg:col-span-5 p-4 sm:p-5 bg-slate-950/60 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-200">
                      <Eye className="w-4 h-4 text-sky-400" />
                      <span>پیش‌نمایش زنده در تلگرام</span>
                    </div>

                    <div className="flex items-center rounded-lg bg-slate-900 border border-slate-800 p-0.5 text-[11px]">
                      <button
                        type="button"
                        onClick={() => setPreviewMode('sample')}
                        className={`px-2 py-1 rounded cursor-pointer whitespace-nowrap ${
                          previewMode === 'sample'
                            ? 'bg-slate-800 text-sky-400 font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        مقادیر نمونه
                      </button>
                      <button
                        type="button"
                        onClick={() => setPreviewMode('tokens')}
                        className={`px-2 py-1 rounded cursor-pointer whitespace-nowrap ${
                          previewMode === 'tokens'
                            ? 'bg-slate-800 text-amber-400 font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        نام متغیرها
                      </button>
                    </div>
                  </div>

                  {/* Telegram Chat Viewport */}
                  <div className="rounded-xl bg-[#0e1621] border border-slate-800 p-3.5 space-y-2">
                    <div className="text-[11px] text-slate-400 flex items-center justify-between pb-2 border-b border-slate-800/80">
                      <span>نمای پیام ربات پیش از ذخیره</span>
                      <span className="text-sky-400 font-medium">Inline Keyboard</span>
                    </div>

                    {/* Bot Message Bubble */}
                    <div className="bg-[#182533] border border-slate-700/60 rounded-xl rounded-tr-sm p-3 text-xs text-slate-100 leading-6 break-words">
                      {renderFormattedTelegramText(
                        draftText,
                        selectedEntry.placeholders,
                        previewMode
                      )}
                    </div>

                    {/* Attached Inline Keyboard Buttons */}
                    <div className="space-y-1.5 pt-0.5">
                      {selectedEntry.inlineButtonsRows.map((row, rowIdx) => (
                        <div
                          key={rowIdx}
                          className="grid gap-1.5"
                          style={{
                            gridTemplateColumns: `repeat(${Math.max(1, row.length)}, minmax(0, 1fr))`
                          }}
                        >
                          {row.map((btn, colIdx) => (
                            <div
                              key={colIdx}
                              title={btn.targetDescription || btn.text}
                              className="bg-[#233243] hover:bg-[#2b3d52] border border-slate-600/40 rounded-lg px-2 py-2 text-[11px] font-medium text-slate-100 text-center flex items-center justify-center gap-1.5 select-none"
                            >
                              <span className="truncate">{btn.text}</span>
                              {btn.type === 'url' ? (
                                <ExternalLink className="w-3 h-3 text-sky-400 shrink-0" />
                              ) : btn.type === 'copy_text' ? (
                                <Copy className="w-3 h-3 text-emerald-400 shrink-0" />
                              ) : (
                                <CornerDownLeft className="w-2.5 h-2.5 text-slate-400 shrink-0 opacity-70" />
                              )}
                            </div>
                          ))}
                        </div>
                      ))}
                    </div>

                    {/* Connected Buttons Table Summary */}
                    <div className="pt-2 border-t border-slate-800/80 space-y-1">
                      <div className="text-[11px] text-slate-400 font-medium">
                        عملکرد دکمه‌های شیشه‌ای زیر این پیام:
                      </div>
                      <div className="space-y-1 max-h-36 overflow-y-auto">
                        {selectedEntry.inlineButtonsRows.flat().map((btn, i) => (
                          <div
                            key={i}
                            className="flex items-center justify-between gap-2 text-[11px] text-slate-300 py-0.5"
                          >
                            <span className="truncate font-medium">{btn.text}</span>
                            <span className="text-slate-500 text-[10px] shrink-0" dir="ltr">
                              {btn.targetDescription ||
                                (btn.type === 'url'
                                  ? 'لینک خارجی'
                                  : btn.type === 'copy_text'
                                  ? 'کپی خودکار'
                                  : 'Callback')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
