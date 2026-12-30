import React, { useState, useMemo, useRef } from 'react';
import {
  KeyRound,
  Plus,
  Check,
  Copy,
  Trash2,
  Server,
  Upload,
  Filter,
  CheckCircle2,
  ShieldCheck,
  FileText,
  Power,
  Sparkles,
  Zap,
  Sliders,
  Globe,
  Layers,
  CheckSquare,
  Square,
  AlertTriangle,
  Flame,
  Wrench,
  Search,
  Eye,
  Edit3,
  ShieldAlert,
  RefreshCw,
  X,
  FileCode,
  Archive,
  Download,
  Database,
  Link2
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { ConfigItem, ZipConfigPackage } from '../types';
import { BulkConfigGeneratorModal } from './BulkConfigGeneratorModal';
import { QuickInventoryRecharge } from './QuickInventoryRecharge';
import {
  parseRawConfigBlocks,
  splitRawConfigText,
  ParsedFileBatch,
  OpenVpnSubEntry,
  validateHttpSubUrl
} from '../utils/configParser';

export const ConfigManagement: React.FC = () => {
  const {
    products,
    configs,
    addConfigsBulk,
    toggleConfig,
    deleteConfig,
    deleteConfigsBatch,
    clearAllConfigs,
    fixConfigFiltering,
    batchFixFiltering,
    updateConfigItem,
    refreshConfigs,
    inspectZipPackage,
    extractZipConfig,
    settings,
    toggleAutoReplenishOnZero,
    runAutoReplenishEmptyPools,
    servers
  } = useStore();

  const [isAutoReplenishBusy, setIsAutoReplenishBusy] = useState(false);

  const [activeSectionMode, setActiveSectionMode] = useState<'generate_config' | 'quick_recharge'>('generate_config');
  const [isGeneratorOpen, setIsGeneratorOpen] = useState(false);
  const [generatorCategory, setGeneratorCategory] = useState<'SUBSCRIPTION' | 'FREE_TEST' | 'PREMIUM'>('SUBSCRIPTION');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(products[0]?.id || 'srv_wireguard');
  const [selectedServerId, setSelectedServerId] = useState<string>('all');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'used' | 'inactive' | 'filter_risk' | 'clean' | 'premium'>('all');

  const [bulkInput, setBulkInput] = useState('');
  const [uploadedFiles, setUploadedFiles] = useState<ParsedFileBatch[]>([]);
  const [uploadedZipFiles, setUploadedZipFiles] = useState<
    Array<
      ZipConfigPackage & {
        id: string;
        inspection?: {
          valid: boolean;
          error?: string;
          innerConfigsCount: number;
          usableConfigsCount: number;
          duplicateConfigsCount: number;
          duplicateEntryNames: string[];
        };
      }
    >
  >([]);
  const [ovpnSubUrlInput, setOvpnSubUrlInput] = useState('');
  const [ovpnSubPassInput, setOvpnSubPassInput] = useState('');
  const [ovpnSubQueue, setOvpnSubQueue] = useState<Array<OpenVpnSubEntry & { id: string }>>([]);
  const [isDraggingFiles, setIsDraggingFiles] = useState(false);
  const multiFileInputRef = useRef<HTMLInputElement | null>(null);
  const [freeTestUploadType, setFreeTestUploadType] = useState<'wg' | 'dns' | 'ovpn'>('wg');
  const [manualIsPremium, setManualIsPremium] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState('');
  const [uploadMode, setUploadMode] = useState<'text' | 'csv'>('text');

  const parsedManualBlocks = useMemo(() => {
    return parseRawConfigBlocks(
      bulkInput,
      uploadedFiles.flatMap((f) => f.configs)
    );
  }, [bulkInput, uploadedFiles]);

  // Filtering Health & Inspection States
  const [isFixingBatch, setIsFixingBatch] = useState(false);
  const [fixingConfigId, setFixingConfigId] = useState<string | null>(null);
  const [inspectedConfig, setInspectedConfig] = useState<ConfigItem | null>(null);
  const [editConfigText, setEditConfigText] = useState('');
  const [editSubUrl, setEditSubUrl] = useState('');
  const [editSubPass, setEditSubPass] = useState('');
  const [editServerId, setEditServerId] = useState('');
  const [editServiceId, setEditServiceId] = useState('');
  const [editPlanId, setEditPlanId] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [isExtractingZip, setIsExtractingZip] = useState(false);

  // Multi-selection state
  const [selectedConfigIds, setSelectedConfigIds] = useState<string[]>([]);
  const [isBatchDeleteModalOpen, setIsBatchDeleteModalOpen] = useState(false);

  // Clear all modal state
  const [isClearAllModalOpen, setIsClearAllModalOpen] = useState(false);
  const [clearAllScope, setClearAllScope] = useState<'all' | 'paid' | 'free_test' | 'premium'>('all');

  // Single delete confirm modal state
  const [deletingConfig, setDeletingConfig] = useState<ConfigItem | null>(null);

  // Helper to detect filtering issue in a config
  const getConfigFilteringAnalysis = (c: ConfigItem) => {
    if (c.isZipPackage || c.configData.startsWith('[ZIP_PACKAGE]')) {
      return {
        isClean: true,
        isWireGuard: false,
        hasKeepalive: false,
        hasWideAllowed: false,
        issues: []
      };
    }

    const isWireGuard = c.serviceType === 'WireGuard' || c.serviceType === 'AmneziaWG' || c.configData.includes('[Interface]') || c.serviceId === 'srv_wireguard' || c.serviceId === 'srv_wireguard_volume' || c.serviceId === 'srv_wg_dns' || c.serviceId === 'srv_amneziawg';
    const issues: string[] = [];
    let hasKeepalive = false;
    let hasWideAllowed = false;

    if (isWireGuard) {
      if (c.hasPersistentKeepalive || /PersistentKeepalive\s*=/i.test(c.configData)) {
        hasKeepalive = true;
        issues.push('وجود PersistentKeepalive (شناسایی و اختلال توسط فیلترینگ ISP)');
      }
      if (c.hasWideAllowedIps || /AllowedIPs\s*=\s*0\.0\.0\.0\/0/i.test(c.configData)) {
        hasWideAllowed = true;
        issues.push('هدایت کل ترافیک (AllowedIPs = 0.0.0.0/0)');
      }
    }

    const isClean = issues.length === 0;
    return {
      isClean,
      isWireGuard,
      hasKeepalive,
      hasWideAllowed,
      issues
    };
  };

  // Global filtering counters across all configs
  const totalFilterRiskConfigs = configs.filter(c => !getConfigFilteringAnalysis(c).isClean);
  const totalCleanConfigs = configs.filter(c => getConfigFilteringAnalysis(c).isClean);

  // Independent Stock Counters (Subscription vs Premium vs Free Test)
  const wgDedPaidStock = configs.filter(c => (c.productId === 'srv_wireguard' || c.serviceId === 'srv_wireguard') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive && (!c.planId || c.planId === 'wg_unlimited')).length;
  const wgStdPaidStock = configs.filter(c => (c.productId === 'srv_wireguard' || c.serviceId === 'srv_wireguard') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive && c.planId === 'wg_unlimited_standard').length;
  const wgVolDedPaidStock = configs.filter(c => (c.productId === 'srv_wireguard_volume' || c.serviceId === 'srv_wireguard_volume') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive && (c.planId === 'wgv_dedicated' || String(c.planId || '').toLowerCase().startsWith('wgv_ded'))).length;
  const wgVolStdPaidStock = configs.filter(c => (c.productId === 'srv_wireguard_volume' || c.serviceId === 'srv_wireguard_volume') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive && (c.planId === 'wgv_standard' || String(c.planId || '').toLowerCase().startsWith('wgv_std'))).length;
  const premiumDedStock = configs.filter(c => (Boolean(c.isPremium) || c.serviceId === 'srv_premium' || c.productId === 'srv_premium') && !c.isFreeTest && !c.isUsed && c.isActive && (!c.planId || c.planId === 'prem_dedicated' || c.planId === 'wg_unlimited')).length;
  const premiumStdStock = configs.filter(c => (Boolean(c.isPremium) || c.serviceId === 'srv_premium' || c.productId === 'srv_premium') && !c.isFreeTest && !c.isUsed && c.isActive && (c.planId === 'prem_standard' || c.planId === 'wg_unlimited_standard')).length;
  const amzPaidStock = configs.filter(c => (c.productId === 'srv_amneziawg' || c.serviceId === 'srv_amneziawg') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive).length;
  const wgdnsPaidStock = configs.filter(c => (c.productId === 'srv_wg_dns' || c.serviceId === 'srv_wg_dns') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive).length;
  const dnsPaidStock = configs.filter(c => (c.productId === 'srv_dns' || c.serviceId === 'srv_dns') && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive).length;
  const freeTestWgStock = configs.filter(c => Boolean(c.isFreeTest) && !c.isPremium && (c.testType === 'wg' || c.serviceType === 'WireGuard') && !c.isUsed && c.isActive).length;
  const freeTestDnsStock = configs.filter(c => Boolean(c.isFreeTest) && !c.isPremium && (c.testType === 'dns' || c.serviceType === 'StandaloneDNS') && !c.isUsed && c.isActive).length;
  const freeTestOvpnStock = configs.filter(c => Boolean(c.isFreeTest) && !c.isPremium && (c.testType === 'ovpn' || c.serviceType === 'OpenVPN' || c.planId === 'free_test_ovpn') && !c.isUsed && c.isActive).length;

  const currentProduct = products.find((p) => p.id === selectedServiceId) || products[0];
  const isWgManualTarget =
    manualIsPremium ||
    currentProduct?.id === 'srv_wireguard' ||
    currentProduct?.id === 'srv_premium' ||
    currentProduct?.id === 'srv_wireguard_volume' ||
    currentProduct?.id === 'srv_wg_dns' ||
    currentProduct?.id === 'srv_amneziawg' ||
    (currentProduct?.id === 'srv_free_test' && freeTestUploadType === 'wg');
  const effectiveUploadMode = isWgManualTarget ? 'csv' : uploadMode;

  // Filtering
  const filteredConfigs = configs.filter((c) => {
    const isPremCfg = Boolean(c.isPremium) || c.serviceId === 'srv_premium' || c.productId === 'srv_premium';
    const matchService = statusFilter === 'premium'
      ? isPremCfg
      : (selectedServiceId === 'all' || c.productId === selectedServiceId || c.serviceId === selectedServiceId);
    const matchServer = selectedServerId === 'all' || c.serverId === selectedServerId;
    const matchPlan = selectedPlanId === 'all' || c.planId === selectedPlanId;

    let matchStatus = true;
    if (statusFilter === 'available') matchStatus = !c.isUsed && c.isActive;
    if (statusFilter === 'used') matchStatus = c.isUsed;
    if (statusFilter === 'inactive') matchStatus = !c.isActive;
    if (statusFilter === 'filter_risk') matchStatus = !getConfigFilteringAnalysis(c).isClean;
    if (statusFilter === 'clean') matchStatus = getConfigFilteringAnalysis(c).isClean;
    if (statusFilter === 'premium') matchStatus = isPremCfg;

    return matchService && matchServer && matchPlan && matchStatus;
  });

  const availableCount = configs.filter(
    (c) => (c.productId === selectedServiceId || c.serviceId === selectedServiceId) && !c.isUsed && c.isActive
  ).length;

  const usedCount = configs.filter(
    (c) => (c.productId === selectedServiceId || c.serviceId === selectedServiceId) && c.isUsed
  ).length;

  const inactiveCount = configs.filter(
    (c) => (c.productId === selectedServiceId || c.serviceId === selectedServiceId) && !c.isActive
  ).length;

  // Multi-selection handlers
  const handleToggleSelectAll = () => {
    if (selectedConfigIds.length === filteredConfigs.length) {
      setSelectedConfigIds([]);
    } else {
      setSelectedConfigIds(filteredConfigs.map((c) => c.id));
    }
  };

  const handleToggleSelectConfig = (id: string) => {
    setSelectedConfigIds((prev) =>
      prev.includes(id) ? prev.filter((cid) => cid !== id) : [...prev, id]
    );
  };

  // Confirm Single Delete
  const handleConfirmSingleDelete = () => {
    if (!deletingConfig) return;
    deleteConfig(deletingConfig.id);
    setSelectedConfigIds((prev) => prev.filter((id) => id !== deletingConfig.id));
    setDeletingConfig(null);
    setStatusMsg('کانفیگ با موفقیت از انبار حذف گردید.');
    setTimeout(() => setStatusMsg(''), 4000);
  };

  // Confirm Batch Delete
  const handleConfirmBatchDelete = async () => {
    if (selectedConfigIds.length === 0) return;
    const count = selectedConfigIds.length;
    await deleteConfigsBatch(selectedConfigIds);
    setSelectedConfigIds([]);
    setIsBatchDeleteModalOpen(false);
    setStatusMsg(`تعداد ${count} کانفیگ با موفقیت از انبار حذف گردید.`);
    setTimeout(() => setStatusMsg(''), 5000);
  };

  // Confirm Clear All
  const handleConfirmClearAll = async () => {
    await clearAllConfigs(clearAllScope);
    setSelectedConfigIds([]);
    setIsClearAllModalOpen(false);
    const scopeLabel =
      clearAllScope === 'all'
        ? 'کل مخزن'
        : clearAllScope === 'premium'
        ? 'مخزن اختصاصی Premium'
        : clearAllScope === 'paid'
        ? 'مخزن اشتراک‌های پولی'
        : 'مخزن تست رایگان';
    setStatusMsg(`تمامی کانفیگ‌های موجود در ${scopeLabel} با موفقیت پاک‌سازی شدند.`);
    setTimeout(() => setStatusMsg(''), 5000);
  };

  const readFileAsBase64 = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(';base64,');
        resolve(idx !== -1 ? res.slice(idx + 8) : res);
      };
      reader.onerror = () => reject(reader.error || new Error('خطا در خواندن فایل'));
      reader.readAsDataURL(file);
    });

  const handleQueueOpenVpnSub = () => {
    const validUrl = validateHttpSubUrl(ovpnSubUrlInput);
    if (!validUrl) {
      setStatusMsg('❌ لطفاً یک لینک ساب معتبر (شروع با http:// یا https://) وارد کنید.');
      setTimeout(() => setStatusMsg(''), 4000);
      return;
    }
    setOvpnSubQueue((prev) => [
      ...prev,
      {
        id: `ovpn_q_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subscriptionUrl: validUrl,
        subscriptionPassword: ovpnSubPassInput.trim()
      }
    ]);
    setOvpnSubUrlInput('');
    setOvpnSubPassInput('');
  };

  const pendingSubCount =
    ovpnSubQueue.length + (validateHttpSubUrl(ovpnSubUrlInput) ? 1 : 0);

  const handleAddBulk = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProduct) return;

    const directSubUrl = validateHttpSubUrl(ovpnSubUrlInput);
    if (ovpnSubUrlInput.trim() && !directSubUrl) {
      setStatusMsg('❌ لینک ساب واردشده معتبر نیست (باید با http:// یا https:// شروع شود).');
      setTimeout(() => setStatusMsg(''), 4000);
      return;
    }

    const combinedSubEntries: OpenVpnSubEntry[] = [
      ...ovpnSubQueue.map(({ subscriptionUrl, subscriptionPassword }) => ({ subscriptionUrl, subscriptionPassword })),
      ...(directSubUrl ? [{ subscriptionUrl: directSubUrl, subscriptionPassword: ovpnSubPassInput.trim() }] : [])
    ];

    const hasRawWgBlock = parsedManualBlocks.some((b) => b.includes('[Interface]') && /PrivateKey\s*=/i.test(b));
    if ((isWgManualTarget && parsedManualBlocks.length > 0) || hasRawWgBlock) {
      setStatusMsg('❌ برای سرویس‌های WireGuard فقط آپلود بسته فایل ZIP مجاز است؛ ثبت یا آپلود تک‌کانفیگ (.conf) حذف شده است.');
      setTimeout(() => setStatusMsg(''), 5000);
      return;
    }

    if (parsedManualBlocks.length === 0 && uploadedZipFiles.length === 0 && combinedSubEntries.length === 0) return;

    const invalidZip = uploadedZipFiles.find((z) => z.inspection && (!z.inspection.valid || z.inspection.usableConfigsCount === 0));
    if (invalidZip) {
      setStatusMsg(`❌ فایل ZIP «${invalidZip.fileName}» فاقد کانفیگ غیرتکراری قابل استفاده است: ${invalidZip.inspection?.error || 'تمام کانفیگ‌ها تکراری هستند.'}`);
      setTimeout(() => setStatusMsg(''), 5000);
      return;
    }

    const isPremTarget = manualIsPremium || currentProduct.id === 'srv_premium';
    const srvId = selectedServerId !== 'all' ? selectedServerId : undefined;
    const isFreeTab = !isPremTarget && currentProduct.id === 'srv_free_test';
    const isVolStd = selectedPlanId === 'wgv_standard' || selectedPlanId.toLowerCase().startsWith('wgv_std');
    const plnId = isPremTarget
      ? (selectedPlanId === 'prem_standard' || selectedPlanId === 'wg_unlimited_standard' ? 'prem_standard' : 'prem_dedicated')
      : isFreeTab
      ? (freeTestUploadType === 'ovpn' ? 'free_test_ovpn' : 'free_test_3d')
      : currentProduct.id === 'srv_wireguard_volume'
      ? (isVolStd ? 'wgv_standard' : 'wgv_dedicated')
      : currentProduct.id === 'srv_wireguard'
      ? (selectedPlanId === 'wg_unlimited_standard' ? 'wg_unlimited_standard' : 'wg_unlimited')
      : (selectedPlanId !== 'all' ? selectedPlanId : undefined);

    const added = addConfigsBulk(isPremTarget ? 'srv_premium' : currentProduct.id, isWgManualTarget ? '' : bulkInput, srvId, plnId, {
      isPremium: isPremTarget,
      isFreeTest: isFreeTab,
      testType: isFreeTab ? freeTestUploadType : undefined,
      configsList: isWgManualTarget ? [] : parsedManualBlocks,
      zipPackages: uploadedZipFiles.map(({ fileName, base64Data, sizeBytes }) => ({ fileName, base64Data, sizeBytes })),
      openVpnSubEntries: combinedSubEntries
    });
    setBulkInput('');
    setUploadedFiles([]);
    setUploadedZipFiles([]);
    setOvpnSubUrlInput('');
    setOvpnSubPassInput('');
    setOvpnSubQueue([]);
    setStatusMsg(
      isPremTarget
        ? `تعداد ${added} مورد با موفقیت به مخزن مستقل Premium (${plnId === 'prem_standard' ? 'معمولی' : 'اختصاصی'}) افزوده شد.`
        : isFreeTab
        ? `تعداد ${added} مورد با موفقیت به مخزن تست رایگان افزوده شد.`
        : currentProduct.id === 'srv_wireguard_volume'
        ? `تعداد ${added} مورد به انبار WireGuard حجمی (${plnId === 'wgv_standard' ? 'پنل معمولی' : 'پنل اختصاصی'}) افزوده شد.`
        : currentProduct.id === 'srv_wireguard'
        ? `تعداد ${added} مورد به انبار WireGuard نامحدود (${plnId === 'wg_unlimited_standard' ? 'معمولی' : 'اختصاصی'}) افزوده شد.`
        : `تعداد ${added} مورد با موفقیت به انبار سرویس «${currentProduct.name}» افزوده شد.`
    );
    setTimeout(() => setStatusMsg(''), 4000);
  };

  const handleCsvFileUpload = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const filesArray = Array.from(fileList);
    const batches: ParsedFileBatch[] = [];
    const zipBatches: Array<
      ZipConfigPackage & {
        id: string;
        inspection?: {
          valid: boolean;
          error?: string;
          innerConfigsCount: number;
          usableConfigsCount: number;
          duplicateConfigsCount: number;
          duplicateEntryNames: string[];
        };
      }
    > = [];

    for (const file of filesArray) {
      const isZip = file.name.toLowerCase().endsWith('.zip') || file.type === 'application/zip' || file.type === 'application/x-zip-compressed';
      if (isZip) {
        if (file.size > 50 * 1024 * 1024) {
          setStatusMsg(`❌ حجم فایل ZIP (${file.name}) نباید بیشتر از ۵۰ مگابایت باشد.`);
          continue;
        }
        try {
          const base64Data = await readFileAsBase64(file);
          zipBatches.push({
            id: `zip_${file.name}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            fileName: file.name,
            base64Data,
            sizeBytes: file.size
          });
        } catch {
          // Ignore invalid zip
        }
        continue;
      }

      if (isWgManualTarget) {
        setStatusMsg(`❌ برای سرویس‌های WireGuard فقط آپلود بسته فایل .zip مجاز است؛ فایل تک‌کانفیگ (${file.name}) مجاز نیست.`);
        continue;
      }

      try {
        const content = await file.text();
        if (content.includes('[Interface]') && /PrivateKey\s*=/i.test(content)) {
          setStatusMsg(`❌ برای سرویس‌های WireGuard فقط آپلود بسته فایل .zip مجاز است؛ فایل .conf (${file.name}) مجاز نیست.`);
          continue;
        }
        const blocks = splitRawConfigText(content);
        batches.push({
          id: `${file.name}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          rawContent: content,
          configs: blocks
        });
      } catch {
        // Ignore invalid files
      }
    }
    if (batches.length > 0) {
      setUploadedFiles((prev) => [...prev, ...batches]);
    }
    if (zipBatches.length > 0) {
      const inspectRes = await inspectZipPackage(
        zipBatches.map(({ fileName, base64Data, sizeBytes }) => ({ fileName, base64Data, sizeBytes }))
      );
      const enriched = zipBatches.map((zb, idx) => {
        const r = inspectRes.results?.[idx];
        return r
          ? {
              ...zb,
              inspection: {
                valid: r.valid,
                error: r.error,
                innerConfigsCount: r.innerConfigsCount,
                usableConfigsCount: r.usableConfigsCount,
                duplicateConfigsCount: r.duplicateConfigsCount,
                duplicateEntryNames: r.duplicateEntryNames || []
              }
            }
          : zb;
      });
      setUploadedZipFiles((prev) => [...prev, ...enriched]);
    }
    if (multiFileInputRef.current) multiFileInputRef.current.value = '';
  };

  const handleDownloadZipConfig = (cfg: ConfigItem) => {
    if (!cfg.isZipPackage || !cfg.zipBase64) return;
    try {
      const binStr = atob(cfg.zipBase64);
      const bytes = new Uint8Array(binStr.length);
      for (let i = 0; i < binStr.length; i++) bytes[i] = binStr.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = cfg.zipFilename || 'package.zip';
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch {
      setStatusMsg('❌ خطا در آماده‌سازی فایل ZIP برای دانلود');
    }
  };

  const handleExtractZipConfig = async (cfg: ConfigItem) => {
    if (!cfg.isZipPackage || cfg.isUsed) return;
    setIsExtractingZip(true);
    const res = await extractZipConfig(cfg.id);
    setIsExtractingZip(false);
    if (res.success) {
      setStatusMsg(
        `📦 بسته ZIP با موفقیت استخراج شد: ${res.extractedCount || 0} کانفیگ غیرتکراری وارد انبار شد${
          res.skippedDuplicatesCount ? ` (${res.skippedDuplicatesCount} مورد تکراری حذف شد)` : ''
        }.`
      );
      setInspectedConfig(null);
    } else {
      setStatusMsg(`❌ خطا در استخراج ZIP: ${res.error || 'خطای نامشخص'}`);
    }
    setTimeout(() => setStatusMsg(''), 5000);
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  // Master Batch Fix
  const handleBatchFix = async () => {
    setIsFixingBatch(true);
    const res = await batchFixFiltering();
    setIsFixingBatch(false);
    if (res.success) {
      setStatusMsg(`🛡️ اصلاح خودکار فیلترینگ با موفقیت انجام شد: ${res.fixedCount} کانفیگ با حذف PersistentKeepalive و تنظیم دقیق رنج آی‌پی اصلاح گردید.`);
    } else {
      setStatusMsg(`❌ خطا در اصلاح: ${res.message || 'خطای سرور'}`);
    }
    setTimeout(() => setStatusMsg(''), 6000);
  };

  // Single Config Fix
  const handleSingleFix = async (id: string) => {
    setFixingConfigId(id);
    const res = await fixConfigFiltering(id);
    setFixingConfigId(null);
    if (res.success) {
      setStatusMsg(`🛡️ کانفیگ با موفقیت اصلاح و ضد فیلترینگ شد.`);
    } else {
      setStatusMsg(`❌ خطا: ${res.message || 'خطا در اصلاح'}`);
    }
    setTimeout(() => setStatusMsg(''), 5000);
  };

  // Open Inspection
  const handleOpenInspect = (cfg: ConfigItem) => {
    setInspectedConfig(cfg);
    setEditConfigText(cfg.configData);
    setEditSubUrl(cfg.subscriptionUrl || '');
    setEditSubPass(cfg.subscriptionPassword || '');
    setEditServerId(cfg.serverId || 'all');
    setEditServiceId(cfg.serviceId || cfg.productId || 'srv_wireguard');
    setEditPlanId(cfg.planId || 'all');
  };

  // Smart Clean in Editor
  const handleSmartCleanInEditor = () => {
    if (!editConfigText) return;
    let cleaned = editConfigText
      .split('\n')
      .filter((line) => !/^\s*PersistentKeepalive\s*=/i.test(line))
      .join('\n');

    // Scoped AllowedIPs
    const srv = servers.find((s) => s.id === editServerId);
    const ipRange = srv?.ipRange || '10.0';
    const epIp = srv?.endpointIp || '88.198.15.42';
    cleaned = cleaned.replace(
      /AllowedIPs\s*=\s*0\.0\.0\.0\/0/i,
      `AllowedIPs = ${ipRange}.0.0/16, ${epIp}/32`
    );

    setEditConfigText(cleaned);
    setStatusMsg('تنظیمات فیلترینگ از متن کانفیگ حذف شد. جهت نهایی‌سازی دکمه «ذخیره تغییرات» را بزنید.');
    setTimeout(() => setStatusMsg(''), 4000);
  };

  // Save Config Edit
  const handleSaveConfigEdit = async () => {
    if (!inspectedConfig) return;
    setIsSavingEdit(true);
    const success = await updateConfigItem(inspectedConfig.id, {
      configData: editConfigText,
      subscriptionUrl: editSubUrl.trim() || undefined,
      subscriptionPassword: editSubPass.trim() || undefined,
      serverId: editServerId !== 'all' ? editServerId : undefined,
      serviceId: editServiceId,
      productId: editServiceId,
      planId: editPlanId !== 'all' ? editPlanId : undefined
    });
    setIsSavingEdit(false);
    if (success) {
      setInspectedConfig(null);
      setStatusMsg('کانفیگ با موفقیت به‌روزرسانی و در دیتابیس ذخیره شد.');
    } else {
      setStatusMsg('خطا در ذخیره تغییرات کانفیگ.');
    }
    setTimeout(() => setStatusMsg(''), 5000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-indigo-400" />
            مدیریت موجودی کانفیگ‌ها و انبار لایسنس‌ها ({configs.length} کانفیگ کل)
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            ورود، تولید انبوه، انتخاب دسته‌ای، حذف تکی، گروهی و کلی کانفیگ‌ها با تضمین عدم تحویل تکراری
          </p>
        </div>

        {/* Master Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Master Clear All Configs Button */}
          <button
            onClick={() => setIsClearAllModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-semibold transition-all cursor-pointer"
            title="حذف تمام کانفیگ‌های مخزن با یک کلیک و تأیید نهایی"
          >
            <Trash2 className="w-4 h-4 text-rose-400" />
            <span>حذف تمامی کانفیگ‌ها</span>
          </button>

          {/* Paid Subscription Generator */}
          <button
            onClick={() => {
              setGeneratorCategory('SUBSCRIPTION');
              setIsGeneratorOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-500 hover:from-blue-500 hover:to-indigo-400 text-white text-xs font-bold shadow-lg shadow-blue-600/25 transition-all cursor-pointer border border-blue-400/30"
          >
            <Zap className="w-4 h-4 text-blue-200" />
            <span>ژنراتور خرید اشتراک (پولی) ⚡</span>
          </button>

          {/* Dedicated Premium Pool Generator */}
          <button
            onClick={() => {
              setGeneratorCategory('PREMIUM');
              setIsGeneratorOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-amber-600 via-orange-600 to-amber-500 hover:from-amber-500 hover:to-orange-400 text-white text-xs font-bold shadow-lg shadow-amber-600/25 transition-all cursor-pointer border border-amber-400/30"
          >
            <Sparkles className="w-4 h-4 text-amber-200" />
            <span>ژنراتور مخزن Premium 💎</span>
          </button>

          {/* Free Test Generator */}
          <button
            onClick={() => {
              setActiveSectionMode('generate_config');
              setGeneratorCategory('FREE_TEST');
              setIsGeneratorOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-teal-600 to-emerald-500 hover:from-emerald-500 hover:to-teal-400 text-white text-xs font-bold shadow-lg shadow-emerald-600/25 transition-all cursor-pointer border border-emerald-400/30"
          >
            <Sparkles className="w-4 h-4 text-emerald-200" />
            <span>سوئیچ و ژنراتور تست رایگان 🎁</span>
          </button>
        </div>
      </div>

      {/* Auto-Replenish on Zero Stock Switch Card */}
      {(() => {
        const isAutoReplenishActive = settings?.autoReplenishOnZeroEnabled !== false;
        const handleToggleAutoReplenish = async () => {
          if (isAutoReplenishBusy) return;
          setIsAutoReplenishBusy(true);
          try {
            const res = await toggleAutoReplenishOnZero(!isAutoReplenishActive);
            if (res.enabled) {
              setStatusMsg(
                res.addedCount > 0 || res.fulfilledCount > 0
                  ? `✅ شارژ خودکار ۵ عددی فعال شد (${res.addedCount} کانفیگ جدید تولید و ${res.fulfilledCount} سفارش در انتظار تحویل داده شد).`
                  : '✅ سوئیچ شارژ خودکار ۵ عددی هنگام صفر شدن موجودی فعال شد.'
              );
            } else {
              setStatusMsg('⛔ سوئیچ شارژ خودکار ۵ عددی غیرفعال شد (در صورت صفر شدن موجودی، سفارش منتظر شارژ دستی می‌ماند).');
            }
            setTimeout(() => setStatusMsg(''), 6000);
          } finally {
            setIsAutoReplenishBusy(false);
          }
        };
        const handleReplenishEmptyNow = async () => {
          if (isAutoReplenishBusy) return;
          setIsAutoReplenishBusy(true);
          try {
            const res = await runAutoReplenishEmptyPools();
            setStatusMsg(
              res.addedCount > 0 || res.fulfilledCount > 0
                ? `⚡ شارژ خودکار انجام شد: ${res.addedCount} کانفیگ ۵ عددی جدید اضافه و ${res.fulfilledCount} سفارش معلق تحویل شد.`
                : '✅ موجودی تمام سرویس‌های غیر OpenVPN تکمیل است و هیچ استخر صفری وجود ندارد.'
            );
            setTimeout(() => setStatusMsg(''), 6000);
          } finally {
            setIsAutoReplenishBusy(false);
          }
        };
        return (
          <div
            className={`p-4 rounded-2xl border flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-all ${
              isAutoReplenishActive
                ? 'bg-gradient-to-r from-emerald-950/40 via-slate-900 to-teal-950/30 border-emerald-500/40'
                : 'bg-gradient-to-r from-rose-950/30 via-slate-900 to-slate-900 border-rose-500/40'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`p-2.5 rounded-xl border shrink-0 ${
                  isAutoReplenishActive
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                    : 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                }`}
              >
                <RefreshCw className={`w-5 h-5 ${isAutoReplenishBusy ? 'animate-spin' : ''}`} />
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-sm font-bold text-white">
                    سوئیچ شارژ خودکار ۵ عددی هنگام صفر شدن موجودی
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${
                      isAutoReplenishActive
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                    }`}
                  >
                    {isAutoReplenishActive ? 'فعال 🟢' : 'غیرفعال 🔴'}
                  </span>
                </div>
                <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                  {isAutoReplenishActive
                    ? 'هر زمان موجودی هر سرویس غیر OpenVPN (وایرگارد، DNS، پریمیوم، امنزیا و تست رایگان WG/DNS) به صفر برسد یا سفارشی روی موجودی صفر تأیید شود، ۵ کانفیگ جدید و غیرتکراری به‌صورت خودکار تولید و سفارش بلافاصله تحویل می‌شود.'
                    : 'شارژ خودکار خاموش است؛ با تمام شدن موجودی هر سرویس، سفارش‌ها در وضعیت «در انتظار شارژ مخزن» باقی می‌مانند تا دستی شارژ شوند.'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
              <button
                type="button"
                disabled={isAutoReplenishBusy}
                onClick={handleReplenishEmptyNow}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-bold transition cursor-pointer disabled:opacity-50"
                title="بررسی موجودی تمام سرویس‌های غیر OpenVPN و شارژ ۵ عددی سرویس‌های صفرشده + تحویل سفارش‌های منتظر"
              >
                <Zap className="w-4 h-4 text-cyan-400" />
                <span>شارژ فوری سرویس‌های خالی (۵ عددی)</span>
              </button>
              <button
                type="button"
                disabled={isAutoReplenishBusy}
                onClick={handleToggleAutoReplenish}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer disabled:opacity-50 ${
                  isAutoReplenishActive
                    ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-emerald-400 shadow-lg shadow-emerald-600/25'
                    : 'bg-rose-600 hover:bg-rose-500 text-white border-rose-400 shadow-lg shadow-rose-600/25'
                }`}
              >
                <Power className="w-4 h-4" />
                <span>{isAutoReplenishActive ? 'شارژ خودکار: روشن (کلیک برای خاموش)' : 'شارژ خودکار: خاموش (کلیک برای روشن)'}</span>
              </button>
            </div>
          </div>
        );
      })()}

      {/* Two Independent Options in Config Generation Section: 1. تولید کانفیگ | 2. شارژ سریع کانفیگ */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-950/70 p-2 rounded-2xl border border-slate-800">
        <button
          type="button"
          onClick={() => setActiveSectionMode('generate_config')}
          className={`p-4 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between gap-3 ${
            activeSectionMode === 'generate_config'
              ? 'bg-gradient-to-r from-indigo-900/70 to-blue-900/60 border-indigo-400 ring-2 ring-indigo-500/30 text-white shadow-lg shadow-indigo-950/40'
              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-indigo-500/20 text-indigo-300 font-mono text-[11px] font-bold">۱</span>
              <span className="text-sm font-bold text-white">تولید کانفیگ</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              تولید انبوه دسته‌جمعی (نامحدود، معمولی، حجمی، پریمیوم، WireGuard+DNS و تست رایگان) با پشتیبانی از DNS دلخواه و خروجی بسته ZIP (۵ تا ۶ کانفیگ در هر بسته)
            </p>
          </div>
          <Sparkles className={`w-6 h-6 shrink-0 ${activeSectionMode === 'generate_config' ? 'text-indigo-300' : 'text-slate-600'}`} />
        </button>

        <button
          type="button"
          onClick={() => setActiveSectionMode('quick_recharge')}
          className={`p-4 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between gap-3 ${
            activeSectionMode === 'quick_recharge'
              ? 'bg-gradient-to-r from-cyan-900/70 to-teal-900/60 border-cyan-400 ring-2 ring-cyan-500/30 text-white shadow-lg shadow-cyan-950/40'
              : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
          }`}
        >
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-300 font-mono text-[11px] font-bold">۲</span>
              <span className="text-sm font-bold text-white">شارژ سریع کانفیگ</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              شارژ فوری و مستقیم مخزن تحویل خودکار (تولید بسته‌های ZIP ۵ تا ۶ کانفیگی با DNS دلخواه یا آپلود فایل .zip)
            </p>
          </div>
          <Database className={`w-6 h-6 shrink-0 ${activeSectionMode === 'quick_recharge' ? 'text-cyan-300' : 'text-slate-600'}`} />
        </button>
      </div>

      {activeSectionMode === 'quick_recharge' ? (
        <QuickInventoryRecharge embedded />
      ) : (
        <>
      {/* Smart WireGuard & DNS Filtering Health Banner */}
      <div className={`p-5 rounded-2xl border transition-all ${
        totalFilterRiskConfigs.length > 0
          ? 'bg-gradient-to-r from-rose-950/70 via-slate-900 to-amber-950/70 border-rose-500/50 shadow-xl shadow-rose-950/30'
          : 'bg-gradient-to-r from-emerald-950/60 via-slate-900 to-cyan-950/60 border-emerald-500/40 shadow-xl'
      }`}>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <span className={`p-3 rounded-xl border shrink-0 ${
              totalFilterRiskConfigs.length > 0
                ? 'bg-rose-500/20 text-rose-400 border-rose-500/30'
                : 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}>
              {totalFilterRiskConfigs.length > 0 ? (
                <ShieldAlert className="w-6 h-6" />
              ) : (
                <ShieldCheck className="w-6 h-6" />
              )}
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-bold text-white text-base">
                  پایش و تضمین سلامت ضد فیلترینگ WireGuard و DNS
                </h3>
                {totalFilterRiskConfigs.length > 0 ? (
                  <span className="px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-bold font-mono">
                    ⚠️ {totalFilterRiskConfigs.length} کانفیگ نیازمند اصلاح فیلترینگ
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-bold">
                    ✅ ۱۰۰٪ کانفیگ‌ها سالم و ضد فیلترینگ
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                حذف کامل و سخت‌گیرانه پارامترهای مسدودکننده (عدم وجود <code>PersistentKeepalive</code> و اصلاح <code>AllowedIPs</code> متناسب با ۱۱ سرور مرجع) جهت تضمین اتصال بدون اختلال در تمامی اپراتورهای ایران.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 flex-wrap">
            {totalFilterRiskConfigs.length > 0 && (
              <button
                onClick={handleBatchFix}
                disabled={isFixingBatch}
                className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-rose-600 via-amber-600 to-rose-500 hover:from-rose-500 hover:to-amber-500 text-white font-bold text-xs shadow-lg shadow-rose-600/30 cursor-pointer transition disabled:opacity-50"
              >
                {isFixingBatch ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>در حال اصلاح گروهی...</span>
                  </>
                ) : (
                  <>
                    <Wrench className="w-4 h-4" />
                    <span>🛡️ اصلاح خودکار فیلترینگ تمامی کانفیگ‌ها ({totalFilterRiskConfigs.length})</span>
                  </>
                )}
              </button>
            )}

            <button
              onClick={() => {
                setStatusFilter(statusFilter === 'filter_risk' ? 'all' : 'filter_risk');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                statusFilter === 'filter_risk'
                  ? 'bg-rose-500 text-white border-rose-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              فقط دارای اختلال ({totalFilterRiskConfigs.length})
            </button>

            <button
              onClick={() => {
                setStatusFilter(statusFilter === 'clean' ? 'all' : 'clean');
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                statusFilter === 'clean'
                  ? 'bg-emerald-500 text-white border-emerald-400'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
              }`}
            >
              فقط سالم ({totalCleanConfigs.length})
            </button>
          </div>
        </div>
      </div>

      {/* Stock Summary Cards Bar (Paid vs Premium vs Free Test) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>⚡ WG نامحدود</span>
            <span className="w-2 h-2 rounded-full bg-blue-400"></span>
          </div>
          <div className="text-xs font-bold text-white font-mono">
            اختصاصی: <span className="text-cyan-300">{wgDedPaidStock}</span> | معمولی: <span className="text-sky-300">{wgStdPaidStock}</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-teal-500/30 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-teal-300">
            <span>💎 حجمی اختصاصی</span>
            <span className="w-2 h-2 rounded-full bg-teal-400"></span>
          </div>
          <div className="text-lg font-bold text-teal-300 font-mono">{wgVolDedPaidStock} <span className="text-[10px] text-slate-400">مستقل</span></div>
        </div>

        <div
          onClick={() => setStatusFilter(statusFilter === 'premium' ? 'all' : 'premium')}
          className={`rounded-2xl p-3.5 space-y-1 border cursor-pointer transition ${
            statusFilter === 'premium'
              ? 'bg-amber-950/40 border-amber-400'
              : 'bg-amber-950/20 border-amber-500/30 hover:border-amber-400/60'
          }`}
        >
          <div className="flex items-center justify-between text-xs text-amber-300 font-semibold">
            <span>💎 مخزن Premium</span>
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
          </div>
          <div className="text-xs font-bold text-amber-200 font-mono">
            اختصاصی: <span className="text-amber-300">{premiumDedStock}</span> | معمولی: <span className="text-orange-300">{premiumStdStock}</span>
          </div>
        </div>

        <div className="bg-slate-900 border border-emerald-500/30 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-300">
            <span>🛡️ AmneziaWG</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          </div>
          <div className="text-lg font-bold text-emerald-300 font-mono">{amzPaidStock} <span className="text-[10px] text-slate-400">بسته</span></div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>🎮 wiregurd (WG+DNS)</span>
            <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
          </div>
          <div className="text-lg font-bold text-white font-mono">{wgdnsPaidStock} <span className="text-[10px] text-slate-400">کانفیگ</span></div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>🌍 DNS پولی</span>
            <span className="w-2 h-2 rounded-full bg-purple-400"></span>
          </div>
          <div className="text-lg font-bold text-white font-mono">{dnsPaidStock} <span className="text-[10px] text-slate-400">کانفیگ</span></div>
        </div>

        <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold">
            <span>🎁 تست WireGuard</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          </div>
          <div className="text-lg font-bold text-emerald-400 font-mono">{freeTestWgStock} <span className="text-[10px] text-emerald-300">موجود</span></div>
        </div>

        <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-emerald-300 font-semibold">
            <span>🎁 تست DNS گیمینگ</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
          </div>
          <div className="text-lg font-bold text-emerald-400 font-mono">{freeTestDnsStock} <span className="text-[10px] text-emerald-300">موجود</span></div>
        </div>

        <div className="bg-cyan-950/20 border border-cyan-500/30 rounded-2xl p-3.5 space-y-1">
          <div className="flex items-center justify-between text-xs text-cyan-300 font-semibold">
            <span>🔒 تست OpenVPN</span>
            <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
          </div>
          <div className="text-lg font-bold text-cyan-300 font-mono">{freeTestOvpnStock} <span className="text-[10px] text-cyan-400">موجود</span></div>
        </div>
      </div>

      {/* Status Message */}
      {statusMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMsg}</span>
        </div>
      )}

      {/* Floating Bulk Action Bar (when configs are selected) */}
      {selectedConfigIds.length > 0 && (
        <div className="bg-indigo-950/80 border border-indigo-500/40 p-4 rounded-2xl flex items-center justify-between text-xs text-indigo-200 shadow-xl animate-fadeIn">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-indigo-400" />
            <span className="font-bold text-white font-mono text-sm">{selectedConfigIds.length}</span>
            <span>کانفیگ انتخاب شده است</span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedConfigIds([])}
              className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs cursor-pointer"
            >
              لغو انتخاب
            </button>
            <button
              onClick={() => setIsBatchDeleteModalOpen(true)}
              className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/30 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
              <span>حذف کانفیگ‌های انتخاب‌شده ({selectedConfigIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Service Selector Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        {products.map((p) => {
          const isSelected = p.id === selectedServiceId;
          const count = configs.filter(
            (c) =>
              (c.productId === p.id || c.serviceId === p.id || (p.id === 'srv_premium' && Boolean(c.isPremium))) &&
              !c.isUsed &&
              c.isActive
          ).length;

          return (
            <button
              key={p.id}
              onClick={() => {
                setSelectedServiceId(p.id);
                setSelectedPlanId('all');
                setSelectedConfigIds([]);
              }}
              className={`px-4 py-3 rounded-2xl border flex items-center gap-3 transition-all shrink-0 cursor-pointer text-xs ${
                isSelected
                  ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-600/20 font-bold'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800'
              }`}
            >
              <span>{p.name}</span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                  isSelected ? 'bg-white/20 text-white' : 'bg-slate-800 text-slate-400'
                }`}
              >
                {count} موجود
              </span>
            </button>
          );
        })}
      </div>

      {currentProduct && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Fast Manual / Text Bulk Insertion */}
          <div className="bg-slate-900 rounded-2xl border border-slate-800 p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Plus className="w-4 h-4 text-emerald-400" />
                ورود مستقیم کانفیگ به انبار «{currentProduct.name}»
              </h3>
            </div>

            {/* Upload Mode Selector */}
            {!isWgManualTarget && (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setUploadMode('text')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    effectiveUploadMode === 'text' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" /> ورود متنی (چندخطی/تکی)
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMode('csv')}
                  className={`flex-1 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    effectiveUploadMode === 'csv' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" /> آپلود بسته ZIP / فایل (.zip)
                </button>
              </div>
            )}

            <form onSubmit={handleAddBulk} className="space-y-3 text-xs">
              {/* Optional Server Tag */}
              <div>
                <label className="block text-slate-400 mb-1">سرور / لوکیشن مرتبط (اختیاری):</label>
                <select
                  value={selectedServerId}
                  onChange={(e) => setSelectedServerId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                >
                  <option value="all">کلیه سرورها (بدون وابستگی مکانی)</option>
                  {servers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.flag} {s.name} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              {/* Optional Plan Tag / Free Test Type */}
              {manualIsPremium || currentProduct.id === 'srv_premium' ? (
                (() => {
                  const premSrv = products.find((p) => p.id === 'srv_premium');
                  const premDedPrice = premSrv?.plans?.find((pl) => pl.id === 'prem_dedicated' || pl.id === 'wg_unlimited')?.priceToman ?? premSrv?.priceToman ?? 790000;
                  const premStdPrice = premSrv?.plans?.find((pl) => pl.id === 'prem_standard' || pl.id === 'wg_unlimited_standard')?.priceToman ?? 590000;
                  return (
                    <div>
                      <label className="block text-amber-300 mb-1">تعرفه هدف در مخزن مستقل Premium:</label>
                      <select
                        value={selectedPlanId === 'prem_standard' || selectedPlanId === 'wg_unlimited_standard' ? 'prem_standard' : 'prem_dedicated'}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        className="w-full bg-slate-800 border border-amber-500/40 text-amber-200 px-3 py-2 rounded-xl text-xs"
                      >
                        <option value="prem_dedicated">💎 Premium نامحدود اختصاصی ({premDedPrice.toLocaleString('fa-IR')} تومان)</option>
                        <option value="prem_standard">⚡ Premium نامحدود معمولی ({premStdPrice.toLocaleString('fa-IR')} تومان)</option>
                      </select>
                    </div>
                  );
                })()
              ) : currentProduct.id === 'srv_free_test' ? (
                <div>
                  <label className="block text-purple-300 mb-1">نوع مخزن تست رایگان:</label>
                  <select
                    value={freeTestUploadType}
                    onChange={(e) => setFreeTestUploadType(e.target.value as 'wg' | 'dns' | 'ovpn')}
                    className="w-full bg-slate-800 border border-purple-500/40 text-purple-200 px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="wg">⚡ تست رایگان WireGuard (بسته .zip)</option>
                    <option value="dns">🌍 تست رایگان DNS گیمینگ</option>
                    <option value="ovpn">🔒 تست رایگان OpenVPN</option>
                  </select>
                </div>
              ) : currentProduct.id === 'srv_wireguard_volume' ? (
                <div>
                  <label className="block text-teal-300 mb-1">پنل هدف در مخزن WireGuard (حجمی):</label>
                  <select
                    value="wgv_dedicated"
                    onChange={(e) => setSelectedPlanId(e.target.value)}
                    className="w-full bg-slate-800 border border-teal-500/40 text-white px-3 py-2 rounded-xl text-xs"
                  >
                    <option value="wgv_dedicated">💎 پنل اختصاصی WireGuard حجمی (۱۰ / ۲۰ / ۳۰ / ۴۰ گیگ)</option>
                  </select>
                </div>
              ) : currentProduct.id === 'srv_wireguard' ? (
                (() => {
                  const wgDedPrice = currentProduct?.plans?.find((pl) => pl.id === 'wg_unlimited')?.priceToman ?? currentProduct.priceToman ?? 714890;
                  const wgStdPrice = currentProduct?.plans?.find((pl) => pl.id === 'wg_unlimited_standard')?.priceToman ?? 543860;
                  return (
                    <div>
                      <label className="block text-cyan-300 mb-1">تعرفه هدف در مخزن WireGuard (نامحدود):</label>
                      <select
                        value={selectedPlanId === 'wg_unlimited_standard' ? 'wg_unlimited_standard' : 'wg_unlimited'}
                        onChange={(e) => setSelectedPlanId(e.target.value)}
                        className="w-full bg-slate-800 border border-cyan-500/40 text-white px-3 py-2 rounded-xl text-xs"
                      >
                        <option value="wg_unlimited">💎 نامحدود اختصاصی ({wgDedPrice.toLocaleString('fa-IR')} تومان)</option>
                        <option value="wg_unlimited_standard">⚡ نامحدود معمولی ({wgStdPrice.toLocaleString('fa-IR')} تومان)</option>
                      </select>
                    </div>
                  );
                })()
              ) : (
                currentProduct.plans && currentProduct.plans.length > 0 && (
                  <div>
                    <label className="block text-slate-400 mb-1">پلن تعرفه مرتبط (اختیاری):</label>
                    <select
                      value={selectedPlanId}
                      onChange={(e) => setSelectedPlanId(e.target.value)}
                      className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-xs"
                    >
                      <option value="all">کلیه پلن‌ها</option>
                      {[...currentProduct.plans]
                        .sort((a, b) => b.priceToman - a.priceToman)
                        .map((pln) => (
                          <option key={pln.id} value={pln.id}>
                            {pln.name}
                          </option>
                        ))}
                    </select>
                  </div>
                )
              )}

              {/* Dedicated OpenVPN Subscription Link + Password Entry */}
              {(currentProduct.id === 'srv_openvpn' || (currentProduct.id === 'srv_free_test' && freeTestUploadType === 'ovpn')) && !manualIsPremium && (
                <div className="p-3.5 rounded-xl bg-cyan-950/25 border border-cyan-500/30 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                      <Link2 className="w-4 h-4" />
                      ثبت لینک ساب + رمز OpenVPN (تحویل مستقیم با راهنما در تلگرام)
                    </span>
                    <span className="text-[10px] text-slate-400">مخصوص پنل‌های لینک ساب‌دار</span>
                  </div>
                  <div className="space-y-2">
                    <input
                      type="url"
                      dir="ltr"
                      value={ovpnSubUrlInput}
                      onChange={(e) => setOvpnSubUrlInput(e.target.value)}
                      placeholder="لینک ساب: http://82.115.20.115:8089/u/..."
                      className="w-full bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-[11px] font-mono focus:outline-none focus:border-cyan-500"
                    />
                    <div className="flex gap-2">
                      <input
                        type="text"
                        dir="ltr"
                        value={ovpnSubPassInput}
                        onChange={(e) => setOvpnSubPassInput(e.target.value)}
                        placeholder="رمز دانلود / ورود به لینک ساب"
                        className="flex-1 bg-slate-800 border border-slate-700 text-white px-3 py-2 rounded-xl text-[11px] font-mono focus:outline-none focus:border-cyan-500"
                      />
                      <button
                        type="button"
                        onClick={handleQueueOpenVpnSub}
                        className="px-3 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                      >
                        + افزودن به صف
                      </button>
                    </div>
                  </div>
                  {ovpnSubQueue.length > 0 && (
                    <div className="space-y-1 pt-1">
                      <div className="flex items-center justify-between text-[10px] text-cyan-300">
                        <span>لینک‌های آماده ثبت ({ovpnSubQueue.length} عدد):</span>
                        <button type="button" onClick={() => setOvpnSubQueue([])} className="text-rose-400 hover:text-rose-300 cursor-pointer">
                          پاک کردن صف
                        </button>
                      </div>
                      <div className="space-y-1 max-h-24 overflow-y-auto">
                        {ovpnSubQueue.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2 px-2.5 py-1 rounded-lg bg-slate-900 border border-cyan-500/30 text-[10px]">
                            <span className="font-mono text-cyan-200 truncate" dir="ltr">
                              {item.subscriptionUrl} {item.subscriptionPassword ? `| 🔑 ${item.subscriptionPassword}` : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => setOvpnSubQueue((prev) => prev.filter((x) => x.id !== item.id))}
                              className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Text Input vs Multi-File Upload */}
              {effectiveUploadMode === 'text' ? (
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-slate-400">
                      {currentProduct.id === 'srv_openvpn' || (currentProduct.id === 'srv_free_test' && freeTestUploadType === 'ovpn')
                        ? 'یا ورود گروهی لینک ساب | رمز / متن .ovpn:'
                        : 'متن یک یا چند رکورد DNS:'}
                    </label>
                    <span className="text-[10px] text-emerald-400 font-bold">
                      {parsedManualBlocks.length} مورد کامل شناسایی شد
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={bulkInput}
                    onChange={(e) => setBulkInput(e.target.value)}
                    placeholder={
                      currentProduct.id === 'srv_openvpn' || (currentProduct.id === 'srv_free_test' && freeTestUploadType === 'ovpn')
                        ? "http://82.115.20.115:8089/u/token1 | Pass123\nhttp://82.115.20.115:8089/u/token2 | Pass456"
                        : "Primary DNS: 78.157.42.100\nSecondary DNS: 1.1.1.1"
                    }
                    className="w-full bg-slate-800 border border-slate-700 text-white p-3 rounded-xl font-mono text-[11px] focus:outline-none focus:border-indigo-500"
                    dir="ltr"
                  />
                  <p className="text-[10px] text-slate-500 mt-1">
                    {currentProduct.id === 'srv_openvpn' || (currentProduct.id === 'srv_free_test' && freeTestUploadType === 'ovpn')
                      ? 'می‌توانید در هر خط یک «لینک ساب | رمز» بنویسید تا با راهنمای کامل برای مشتری در تلگرام ارسال شود.'
                      : 'برای سرویس‌های WireGuard فقط آپلود بسته .zip یا استفاده از ژنراتور هوشمند مجاز است.'}
                  </p>
                </div>
              ) : (
                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingFiles(true);
                  }}
                  onDragLeave={() => setIsDraggingFiles(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingFiles(false);
                    handleCsvFileUpload(e.dataTransfer.files);
                  }}
                  className={`p-4 border-2 border-dashed rounded-2xl text-center space-y-2 transition ${
                    isDraggingFiles
                      ? 'border-cyan-400 bg-cyan-950/30'
                      : 'border-slate-700 bg-slate-800/40 hover:border-indigo-500/50'
                  }`}
                >
                  <Upload className="w-7 h-7 mx-auto text-cyan-400" />
                  <p className="text-xs text-slate-200 font-semibold">
                    {isWgManualTarget ? 'انتخاب یا کشیدن بسته فایل ZIP WireGuard (.zip)' : 'انتخاب یا کشیدن فایل سرویس یا بسته ZIP'}
                  </p>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    {isWgManualTarget
                      ? <>برای سرویس‌های WireGuard فقط فایل <span className="font-mono text-amber-300">.zip</span> (حاوی ۵ تا ۶ کانفیگ مستقل) پذیرفته می‌شود؛ ثبت تک‌کانفیگ <span className="font-mono">.conf</span> حذف شده است.</>
                      : <>پشتیبانی از <span className="font-mono text-amber-300">.zip</span> و <span className="font-mono text-cyan-300">.txt / .ovpn</span> (هر فایل ZIP بدون استخراج، به‌عنوان یک بسته کامل ثبت و ارسال می‌شود)</>}
                  </p>
                  <input
                    ref={multiFileInputRef}
                    type="file"
                    multiple
                    accept={isWgManualTarget ? '.zip' : '.txt,.csv,.ovpn,.ini,.zip'}
                    onChange={(e) => handleCsvFileUpload(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => multiFileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 mt-2 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold cursor-pointer shadow"
                  >
                    <FileCode className="w-3.5 h-3.5" />
                    {isWgManualTarget ? 'انتخاب فایل .zip...' : 'انتخاب فایل / ZIP...'}
                  </button>
                </div>
              )}

              {/* Selected ZIP Packages Preview */}
              {uploadedZipFiles.length > 0 && (
                <div className="p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-amber-300">
                    <span>بسته‌های ZIP آماده شارژ ({uploadedZipFiles.length} آرشیو — بررسی هوشمند و نگهداری بدون استخراج):</span>
                    <button
                      type="button"
                      onClick={() => setUploadedZipFiles([])}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      حذف ZIPها
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto">
                    {uploadedZipFiles.map((z) => {
                      const insp = z.inspection;
                      const isInvalid = insp && (!insp.valid || insp.usableConfigsCount === 0);
                      return (
                        <span
                          key={z.id}
                          className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 border text-[10px] ${
                            isInvalid ? 'border-rose-500/60' : 'border-amber-500/40'
                          }`}
                        >
                          <Archive className="w-3 h-3 text-amber-400" />
                          <span className="font-mono text-amber-100 max-w-[120px] truncate" dir="ltr">
                            {z.fileName}
                          </span>
                          {insp ? (
                            insp.valid ? (
                              <span className={insp.usableConfigsCount > 0 ? 'text-emerald-300 font-bold' : 'text-rose-300 font-bold'}>
                                ({insp.usableConfigsCount}/{insp.innerConfigsCount} قابل استفاده{insp.duplicateConfigsCount > 0 ? ` · ${insp.duplicateConfigsCount} تکراری` : ''})
                              </span>
                            ) : (
                              <span className="text-rose-300 font-bold">(نامعتبر)</span>
                            )
                          ) : (
                            <span className="text-amber-300 font-bold">(۱ بسته)</span>
                          )}
                          <button
                            type="button"
                            onClick={() => setUploadedZipFiles((prev) => prev.filter((item) => item.id !== z.id))}
                            className="text-slate-400 hover:text-rose-400 cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Selected Uploaded Files Preview */}
              {uploadedFiles.length > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-800/60 border border-slate-700 space-y-1.5">
                  <div className="flex items-center justify-between text-[10px] text-slate-300">
                    <span>فایل‌های متنی آماده ثبت ({uploadedFiles.length} فایل / {parsedManualBlocks.length} کانفیگ):</span>
                    <button
                      type="button"
                      onClick={() => setUploadedFiles([])}
                      className="text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      حذف همه
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5 max-h-24 overflow-y-auto">
                    {uploadedFiles.map((f) => (
                      <span
                        key={f.id}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-slate-900 border border-slate-700 text-[10px]"
                      >
                        <span className="font-mono text-slate-200 max-w-[120px] truncate" dir="ltr">
                          {f.fileName}
                        </span>
                        <span className="text-emerald-400 font-bold">({f.configs.length})</span>
                        <button
                          type="button"
                          onClick={() => setUploadedFiles((prev) => prev.filter((item) => item.id !== f.id))}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Dedicated Premium Pool Toggle */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-amber-950/20 border border-amber-500/30 cursor-pointer">
                <span className="text-amber-300 font-bold text-[11px]">
                  💎 افزودن به مخزن اختصاصی Premium (ویژه)
                </span>
                <input
                  type="checkbox"
                  checked={manualIsPremium}
                  onChange={(e) => setManualIsPremium(e.target.checked)}
                  className="w-4 h-4 rounded text-amber-500 bg-slate-800 border-slate-700 cursor-pointer"
                />
              </label>

              <button
                type="submit"
                disabled={parsedManualBlocks.length === 0 && uploadedZipFiles.length === 0 && pendingSubCount === 0}
                className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-emerald-600/20"
              >
                <Plus className="w-4 h-4" />
                <span>
                  {manualIsPremium
                    ? `افزودن ${parsedManualBlocks.length + uploadedZipFiles.length + pendingSubCount} مورد به مخزن Premium 💎`
                    : `افزودن ${parsedManualBlocks.length + uploadedZipFiles.length + pendingSubCount > 0 ? parsedManualBlocks.length + uploadedZipFiles.length + pendingSubCount + ' مورد ' : ''}به انبار`}
                </span>
              </button>
            </form>

            {/* Inventory Quick Stats */}
            <div className="pt-3 border-t border-slate-800 text-xs space-y-2">
              <div className="flex justify-between text-slate-400">
                <span>موجود و آماده تحویل:</span>
                <span className="font-bold text-emerald-400 font-mono">{availableCount} عدد</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>تحویل داده شده (قفل‌شده):</span>
                <span className="font-bold text-slate-300 font-mono">{usedCount} عدد</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>غیرفعال موقت:</span>
                <span className="font-bold text-amber-400 font-mono">{inactiveCount} عدد</span>
              </div>
            </div>
          </div>

          {/* Right Column: Configs List & Operations */}
          <div className="lg:col-span-2 bg-slate-900 rounded-2xl border border-slate-800 overflow-hidden flex flex-col">
            {/* Filter Toolbar */}
            <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="font-bold text-white flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={filteredConfigs.length > 0 && selectedConfigIds.length === filteredConfigs.length}
                  onChange={handleToggleSelectAll}
                  className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer"
                  title="انتخاب همه کانفیگ‌های لیست جاری"
                />
                <span>فهرست اقلام انبار ({filteredConfigs.length})</span>
              </div>

              <div className="flex items-center gap-1.5 bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 flex-wrap">
                <button
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'all' ? 'bg-blue-600 text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  همه
                </button>
                <button
                  onClick={() => setStatusFilter('filter_risk')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'filter_risk' ? 'bg-rose-600 text-white font-bold' : 'text-rose-400'
                  }`}
                >
                  🔴 دارای فیلترینگ ({totalFilterRiskConfigs.length})
                </button>
                <button
                  onClick={() => setStatusFilter('clean')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'clean' ? 'bg-emerald-600 text-white font-bold' : 'text-emerald-400'
                  }`}
                >
                  🟢 سالم ({totalCleanConfigs.length})
                </button>
                <button
                  onClick={() => setStatusFilter('available')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'available' ? 'bg-emerald-600 text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  موجود
                </button>
                <button
                  onClick={() => setStatusFilter('used')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'used' ? 'bg-slate-700 text-slate-200 font-bold' : 'text-slate-400'
                  }`}
                >
                  تحویل داده شده
                </button>
                <button
                  onClick={() => setStatusFilter('inactive')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'inactive' ? 'bg-amber-600 text-white font-bold' : 'text-slate-400'
                  }`}
                >
                  غیرفعال
                </button>
                <button
                  onClick={() => setStatusFilter('premium')}
                  className={`px-2.5 py-1 rounded-lg ${
                    statusFilter === 'premium' ? 'bg-amber-500 text-slate-950 font-bold' : 'text-amber-300'
                  }`}
                >
                  💎 Premium ({configs.filter(c => Boolean(c.isPremium)).length})
                </button>
              </div>
            </div>

            {/* List Body */}
            <div className="max-h-[520px] overflow-y-auto divide-y divide-slate-800/60 p-2 flex-1">
              {filteredConfigs.length === 0 ? (
                <div className="p-12 text-center text-slate-500 text-xs">
                  هیچ کانفیگی با فیلتر انتخابی در انبار موجود نمی‌باشد.
                </div>
              ) : (
                filteredConfigs.map((cfg) => {
                  const srv = servers.find((s) => s.id === cfg.serverId);
                  const isSelected = selectedConfigIds.includes(cfg.id);
                  const analysis = getConfigFilteringAnalysis(cfg);

                  return (
                    <div
                      key={cfg.id}
                      className={`p-3 rounded-xl hover:bg-slate-800/40 transition-colors flex items-center justify-between gap-3 text-xs ${
                        isSelected ? 'bg-indigo-950/20' : ''
                      } ${!cfg.isActive ? 'opacity-50' : ''} ${!analysis.isClean ? 'border-r-2 border-r-rose-500' : ''}`}
                    >
                      <div className="flex items-center gap-2.5 overflow-hidden flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleToggleSelectConfig(cfg.id)}
                          className="w-4 h-4 rounded text-blue-600 bg-slate-800 border-slate-700 cursor-pointer shrink-0"
                        />

                        <div className="space-y-1 overflow-hidden flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                                cfg.isUsed
                                  ? 'bg-slate-800 text-slate-400 border border-slate-700'
                                  : cfg.isActive
                                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                              }`}
                            >
                              {cfg.isUsed ? '🔒 تحویل داده شده' : cfg.isActive ? '🟢 آماده واگذاری' : '⚪ غیرفعال'}
                            </span>

                            {/* Filtering Health Badge */}
                            {analysis.isWireGuard && (
                              analysis.isClean ? (
                                <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/30 text-[9px] font-semibold flex items-center gap-1">
                                  <ShieldCheck className="w-3 h-3 text-emerald-400" />
                                  <span>ضد فیلترینگ</span>
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-[9px] font-bold flex items-center gap-1" title={analysis.issues.join(' | ')}>
                                  <ShieldAlert className="w-3 h-3 text-rose-400" />
                                  <span>خطای فیلترینگ ({analysis.issues.length})</span>
                                </span>
                              )
                            )}

                            {(cfg.serviceId === 'srv_wireguard' || cfg.productId === 'srv_wireguard') && !cfg.isFreeTest && (
                              <span className={`px-1.5 py-0.2 rounded border text-[9px] font-bold ${
                                cfg.planId === 'wg_unlimited_standard'
                                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                  : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                              }`}>
                                {cfg.planId === 'wg_unlimited_standard' ? 'معمولی ۵۴۳ت' : 'اختصاصی ۷۱۴ت'}
                              </span>
                            )}

                            {(cfg.serviceId === 'srv_wireguard_volume' || cfg.productId === 'srv_wireguard_volume') && !cfg.isFreeTest && !cfg.isPremium && (
                              <span className={`px-1.5 py-0.2 rounded border text-[9px] font-bold ${
                                cfg.planId === 'wgv_standard' || String(cfg.planId || '').startsWith('wgv_std')
                                  ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                                  : 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                              }`}>
                                {cfg.planId === 'wgv_standard' || String(cfg.planId || '').startsWith('wgv_std') ? 'حجمی معمولی' : 'حجمی اختصاصی'}
                              </span>
                            )}

                            {cfg.isZipPackage && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-200 border border-amber-500/40 text-[9px] font-bold">
                                📦 بسته ZIP ({cfg.innerConfigsCount || 5} کانفیگ)
                              </span>
                            )}

                            {cfg.subscriptionUrl && (
                              <span className="px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 text-[9px] font-bold">
                                🔗 لینک ساب {cfg.subscriptionPassword ? '+ 🔑 رمز' : ''}
                              </span>
                            )}

                            {cfg.isPremium && (
                              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[9px] font-bold">
                                💎 مخزن اختصاصی Premium
                              </span>
                            )}

                            {cfg.isFreeTest && (
                              <span className="px-1.5 py-0.2 rounded bg-purple-500/10 text-purple-300 border border-purple-500/30 text-[9px] font-bold">
                                🎁 تست رایگان ({cfg.testType === 'ovpn' ? 'OpenVPN ۲۰۰MB' : cfg.testType === 'wg' ? 'وایرگارد' : 'دی‌ان‌اس'})
                              </span>
                            )}

                            {(cfg.serviceId === 'srv_openvpn' || cfg.serviceType === 'OpenVPN' || cfg.testType === 'ovpn') && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-500/15 text-sky-300 border border-sky-500/30 text-[9px] font-bold">
                                {cfg.isUnlimited
                                  ? 'حجم: نامحدود ∞'
                                  : cfg.trafficTotalMB
                                    ? `حجم: ${cfg.trafficTotalMB} MB`
                                    : cfg.trafficTotalGB
                                      ? `حجم: ${cfg.trafficTotalGB} GB`
                                      : cfg.planId === 'ovpn_unlimited'
                                        ? 'نامحدود (۶۳۰ت)'
                                        : cfg.planId === 'ovpn_58gb'
                                          ? '۵۸ گیگ (۴۴۰ت)'
                                          : cfg.planId === 'ovpn_42gb'
                                            ? '۴۲ گیگ (۳۴۶ت)'
                                            : 'OpenVPN'}
                              </span>
                            )}

                            {srv && (
                              <span className="text-[10px] text-slate-400 font-semibold flex items-center gap-1">
                                <span>{srv.flag}</span>
                                <span>{srv.name}</span>
                              </span>
                            )}

                            {cfg.assignedToUserId && (
                              <span className="text-[10px] text-blue-400 font-mono">
                                مشتری: {cfg.assignedToUserId}
                              </span>
                            )}
                          </div>

                          <div className="font-mono text-slate-300 text-[11px] truncate max-w-lg" dir="ltr">
                            {cfg.configData}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Quick 1-Click Fix Button if has issues */}
                        {!analysis.isClean && (
                          <button
                            onClick={() => handleSingleFix(cfg.id)}
                            disabled={fixingConfigId === cfg.id}
                            title="رفع خودکار فیلترینگ این کانفیگ"
                            className="px-2 py-1 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-sm shadow-rose-600/30"
                          >
                            {fixingConfigId === cfg.id ? (
                              <RefreshCw className="w-3 h-3 animate-spin" />
                            ) : (
                              <Wrench className="w-3 h-3" />
                            )}
                            <span>رفع فیلترینگ</span>
                          </button>
                        )}

                        {/* Detailed View / Edit Button */}
                        <button
                          onClick={() => handleOpenInspect(cfg)}
                          title="بررسی تخصصی و ویرایش کانفیگ"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-indigo-950/60 text-indigo-300 border border-slate-700 hover:border-indigo-500/50 transition-all cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>

                        {/* Toggle Active / Inactive */}
                        {!cfg.isUsed && (
                          <button
                            onClick={() => toggleConfig(cfg.id)}
                            title={cfg.isActive ? 'غیرفعال‌سازی موقت' : 'فعال‌سازی مجدد'}
                            className={`p-1.5 rounded-lg border transition-all cursor-pointer ${
                              cfg.isActive
                                ? 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                                : 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {cfg.isZipPackage && cfg.zipBase64 ? (
                          <button
                            onClick={() => handleDownloadZipConfig(cfg)}
                            title="دانلود فایل ZIP اصلی"
                            className="p-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 text-amber-300 border border-amber-500/30 transition-all cursor-pointer"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        ) : !cfg.configData.includes('[Interface]') ? (
                          <button
                            onClick={() => copyToClipboard(cfg.configData, cfg.id)}
                            title="کپی متن کانفیگ"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all cursor-pointer"
                          >
                            {copiedId === cfg.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        ) : null}

                        {/* Individual Delete with Confirmation */}
                        <button
                          onClick={() => setDeletingConfig(cfg)}
                          title="حذف کانفیگ"
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/40 text-rose-400 border border-slate-700 transition-all cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
        </>
      )}

      {/* Modal: Single Config Delete Confirmation */}
      {deletingConfig && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-rose-400">
              <Trash2 className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تأیید حذف کانفیگ</h3>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              آیا از حذف این کانفیگ از انبار اطمینان دارید؟
            </p>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-800 font-mono text-[11px] text-slate-400 truncate max-w-full" dir="ltr">
              {deletingConfig.configData}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setDeletingConfig(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmSingleDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                بله، حذف شود
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Batch Delete Confirmation */}
      {isBatchDeleteModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-sm w-full bg-slate-900 border border-rose-500/40 rounded-2xl overflow-hidden shadow-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 text-rose-400">
              <AlertTriangle className="w-5 h-5 shrink-0" />
              <h3 className="text-sm font-bold text-white">تأیید حذف گروهی کانفیگ‌ها</h3>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">
              آیا از حذف همزمان <b>{selectedConfigIds.length} کانفیگ</b> انتخاب‌شده از مخزن اطمینان دارید؟
            </p>

            <div className="p-3 bg-rose-950/20 border border-rose-500/30 rounded-xl text-rose-300 text-[11px]">
              ⚠️ این عملیات غیرقابل بازگشت است و کانفیگ‌های انتخاب‌شده برای همیشه از دیتابیس پاک خواهند شد.
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setIsBatchDeleteModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmBatchDelete}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer"
              >
                تأیید و حذف گروهی
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Clear ALL Configs Master Option */}
      {isClearAllModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-rose-500/40 rounded-2xl overflow-hidden shadow-2xl p-6 space-y-4">
            <div className="flex items-center gap-2.5 text-rose-400">
              <Flame className="w-6 h-6 shrink-0" />
              <h3 className="text-base font-bold text-white">تأیید نهایی حذف تمامی کانفیگ‌ها</h3>
            </div>

            <p className="text-xs text-slate-200 leading-relaxed">
              لطفاً محدوده‌ای که مایل به حذف کامل کانفیگ‌های آن هستید را مشخص نمایید:
            </p>

            {/* Scope Selection */}
            <div className="space-y-2 text-xs">
              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                clearAllScope === 'all' ? 'bg-rose-950/40 border-rose-500 text-white font-bold' : 'bg-slate-800/40 border-slate-700 text-slate-300'
              }`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="clear_scope"
                    checked={clearAllScope === 'all'}
                    onChange={() => setClearAllScope('all')}
                    className="text-rose-500"
                  />
                  <span>📦 کل مخزن کانفیگ‌ها (اشتراک‌های پولی + تست رایگان)</span>
                </div>
                <span className="font-mono text-slate-400">{configs.length} عدد</span>
              </label>

              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                clearAllScope === 'paid' ? 'bg-rose-950/40 border-rose-500 text-white font-bold' : 'bg-slate-800/40 border-slate-700 text-slate-300'
              }`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="clear_scope"
                    checked={clearAllScope === 'paid'}
                    onChange={() => setClearAllScope('paid')}
                    className="text-rose-500"
                  />
                  <span>⚡ فقط مخزن اشتراک‌های پولی عادی</span>
                </div>
                <span className="font-mono text-slate-400">{configs.filter(c => !c.isFreeTest && !c.isPremium).length} عدد</span>
              </label>

              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                clearAllScope === 'premium' ? 'bg-rose-950/40 border-rose-500 text-white font-bold' : 'bg-slate-800/40 border-slate-700 text-slate-300'
              }`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="clear_scope"
                    checked={clearAllScope === 'premium'}
                    onChange={() => setClearAllScope('premium')}
                    className="text-rose-500"
                  />
                  <span>💎 فقط مخزن اختصاصی Premium (ویژه)</span>
                </div>
                <span className="font-mono text-slate-400">{configs.filter(c => Boolean(c.isPremium)).length} عدد</span>
              </label>

              <label className={`p-3 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                clearAllScope === 'free_test' ? 'bg-rose-950/40 border-rose-500 text-white font-bold' : 'bg-slate-800/40 border-slate-700 text-slate-300'
              }`}>
                <div className="flex items-center gap-2">
                  <input
                    type="radio"
                    name="clear_scope"
                    checked={clearAllScope === 'free_test'}
                    onChange={() => setClearAllScope('free_test')}
                    className="text-rose-500"
                  />
                  <span>🎁 فقط مخزن تست رایگان ربات</span>
                </div>
                <span className="font-mono text-slate-400">{configs.filter(c => c.isFreeTest && !c.isPremium).length} عدد</span>
              </label>
            </div>

            <div className="p-3.5 bg-rose-950/20 border border-rose-500/30 rounded-xl text-rose-300 text-xs">
              ⚠️ هشدار: این عملیات بلافاصله کانفیگ‌های دسته انتخابی را از دیتابیس پاک می‌کند.
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => setIsClearAllModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
              >
                انصراف
              </button>
              <button
                type="button"
                onClick={handleConfirmClearAll}
                className="px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold cursor-pointer shadow-lg shadow-rose-600/30"
              >
                تأیید و پاک‌سازی کامل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Detailed Config Inspection & Editing */}
      {inspectedConfig && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="max-w-2xl w-full bg-slate-900 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Modal Header */}
            <div className="p-5 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
              <div className="flex items-center gap-2.5">
                <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                  <Wrench className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-bold text-white text-sm">بررسی تخصصی و ویرایش کانفیگ</h3>
                  <span className="text-[11px] font-mono text-slate-400">شناسه: {inspectedConfig.id}</span>
                </div>
              </div>
              <button
                onClick={() => setInspectedConfig(null)}
                className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
              {/* Filtering Diagnostics Panel */}
              {(() => {
                const analysis = getConfigFilteringAnalysis(inspectedConfig);
                return (
                  <div className={`p-4 rounded-2xl border ${
                    analysis.isClean
                      ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-200'
                      : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        {analysis.isClean ? (
                          <ShieldCheck className="w-5 h-5 text-emerald-400" />
                        ) : (
                          <ShieldAlert className="w-5 h-5 text-rose-400" />
                        )}
                        <span className="font-bold text-sm">
                          {analysis.isClean ? 'وضعیت فیلترینگ: کاملاً سالم و تضمین‌شده' : 'وضعیت فیلترینگ: نیازمند اصلاح'}
                        </span>
                      </div>
                      {!analysis.isClean && (
                        <button
                          type="button"
                          onClick={handleSmartCleanInEditor}
                          className="px-3 py-1 rounded-xl bg-rose-600 hover:bg-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-rose-600/30 cursor-pointer"
                        >
                          <Wrench className="w-3.5 h-3.5" />
                          <span>🛡️ حذف فوری خطاهای فیلترینگ در ویرایشگر</span>
                        </button>
                      )}
                    </div>

                    <ul className="space-y-1.5 text-[11px] list-disc list-inside">
                      {analysis.issues.map((iss, i) => (
                        <li key={i} className="text-rose-300 font-semibold">{iss}</li>
                      ))}
                      {analysis.isClean && (
                        <li className="text-emerald-300">بدون PersistentKeepalive (عدم ایجاد پکت‌های تکراری و مسدودی فیلترینگ DPI اپراتورها)</li>
                      )}
                      {analysis.isWireGuard && (
                        <li className="text-slate-300">محدوده AllowedIPs بهینه شده برای شبکه بازی‌های رایانه‌ای و ترافیک اختصاصی سرور</li>
                      )}
                    </ul>
                  </div>
                );
              })()}

              {/* Service & Server Selectors */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-slate-300 font-medium mb-1.5">سرویس مرتبط:</label>
                  <select
                    value={editServiceId}
                    onChange={(e) => setEditServiceId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="srv_wireguard">WireGuard (نامحدود)</option>
                    <option value="srv_premium">💎 نسخه Premium (ویژه — مستقل)</option>
                    <option value="srv_wireguard_volume">WireGuard (حجمی)</option>
                    <option value="srv_amneziawg">AmneziaWG (ضد فیلتر)</option>
                    <option value="srv_wg_dns">WireGuard + DNS گیمینگ (ترکیبی)</option>
                    <option value="srv_openvpn">OpenVPN گیمینگ</option>
                    <option value="srv_dns">DNS مستقل گیمینگ</option>
                  </select>
                </div>

                <div>
                  <label className="block text-slate-300 font-medium mb-1.5">سرور و لوکیشن:</label>
                  <select
                    value={editServerId}
                    onChange={(e) => setEditServerId(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-white focus:outline-none focus:border-indigo-500"
                  >
                    <option value="all">بدون وابستگی سرور خاص</option>
                    {servers.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.flag} {s.name} ({s.endpointIp || s.ipRange})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(editServiceId === 'srv_openvpn' || inspectedConfig.subscriptionUrl || inspectedConfig.subscriptionPassword) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-cyan-950/20 border border-cyan-500/30">
                  <div>
                    <label className="block text-cyan-300 font-medium mb-1">لینک ساب OpenVPN:</label>
                    <input
                      type="url"
                      dir="ltr"
                      value={editSubUrl}
                      onChange={(e) => setEditSubUrl(e.target.value)}
                      placeholder="http://82.115.20.115:8089/u/..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono text-xs text-cyan-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                  <div>
                    <label className="block text-cyan-300 font-medium mb-1">رمز دانلود / ورود:</label>
                    <input
                      type="text"
                      dir="ltr"
                      value={editSubPass}
                      onChange={(e) => setEditSubPass(e.target.value)}
                      placeholder="رمز دانلود"
                      className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 font-mono text-xs text-amber-200 focus:outline-none focus:border-cyan-500"
                    />
                  </div>
                </div>
              )}

              {/* Raw Config Editor Textarea or ZIP Package Info */}
              {inspectedConfig.isZipPackage ? (
                <div className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/40 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2 text-amber-300 font-bold">
                      <Archive className="w-5 h-5" />
                      <span>بسته آرشیو ZIP (نگهداری به‌عنوان بسته واحد)</span>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {!inspectedConfig.isUsed && inspectedConfig.zipBase64 && (
                        <button
                          type="button"
                          disabled={isExtractingZip}
                          onClick={() => handleExtractZipConfig(inspectedConfig)}
                          className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>{isExtractingZip ? 'در حال استخراج...' : 'استخراج به انبار (تبدیل به کانفیگ تکی)'}</span>
                        </button>
                      )}
                      {inspectedConfig.zipBase64 && (
                        <button
                          type="button"
                          onClick={() => handleDownloadZipConfig(inspectedConfig)}
                          className="px-3.5 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                          <span>دانلود فایل ZIP اصلی</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="text-xs text-slate-300 font-mono" dir="ltr">
                    {inspectedConfig.zipFilename || inspectedConfig.configData}
                  </div>
                  <div className="flex flex-wrap gap-2 text-[11px]">
                    <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 border border-cyan-500/30">
                      کانفیگ‌های داخل آرشیو: {inspectedConfig.innerConfigsCount ?? 5}
                    </span>
                    {typeof inspectedConfig.usableConfigsCount === 'number' && (
                      <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-200 border border-emerald-500/30">
                        قابل استفاده: {inspectedConfig.usableConfigsCount}
                      </span>
                    )}
                    {typeof inspectedConfig.duplicateConfigsCount === 'number' && inspectedConfig.duplicateConfigsCount > 0 && (
                      <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-200 border border-rose-500/30">
                        تکراری حذف‌شده: {inspectedConfig.duplicateConfigsCount}
                      </span>
                    )}
                  </div>
                  {Array.isArray(inspectedConfig.innerEntryNames) && inspectedConfig.innerEntryNames.length > 0 && (
                    <div className="p-2.5 rounded-xl bg-slate-950/70 border border-slate-800 text-[11px] font-mono text-slate-300 max-h-28 overflow-y-auto" dir="ltr">
                      {inspectedConfig.innerEntryNames.join(' · ')}
                    </div>
                  )}
                </div>
              ) : (
                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-slate-300 font-medium">محتوای کامل کانفیگ (قابل ویرایش مستقیم):</label>
                    <span className="text-[11px] text-slate-500">فرمت استاندارد WireGuard / OpenVPN / DNS</span>
                  </div>
                  <textarea
                    rows={9}
                    value={editConfigText}
                    onChange={(e) => setEditConfigText(e.target.value)}
                    dir="ltr"
                    className="w-full bg-slate-950 border border-slate-700 rounded-2xl p-4 font-mono text-xs text-emerald-300 focus:outline-none focus:border-indigo-500 leading-relaxed shadow-inner"
                    placeholder="[Interface]..."
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-800 bg-slate-950/60 flex items-center justify-between text-xs">
              <span className="text-slate-400">
                وضعیت: {inspectedConfig.isUsed ? '🔒 تحویل داده شده به مشتری' : '🟢 آماده تحویل'}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setInspectedConfig(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSaveConfigEdit}
                  disabled={isSavingEdit}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold transition shadow-lg shadow-indigo-600/30 cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {isSavingEdit ? (
                    <>
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      <span>در حال ذخیره...</span>
                    </>
                  ) : (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>ذخیره تغییرات در دیتابیس</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Generator Modal */}
      <BulkConfigGeneratorModal
        isOpen={isGeneratorOpen}
        initialCategory={generatorCategory}
        onClose={() => setIsGeneratorOpen(false)}
        onSuccess={(count) => {
          setStatusMsg(`تعداد ${count} کانفیگ با موفقیت توسط ژنراتور به انبار افزوده شد.`);
          setTimeout(() => setStatusMsg(''), 6000);
        }}
      />
    </div>
  );
};
