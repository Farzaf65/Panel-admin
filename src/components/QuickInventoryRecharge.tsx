import React, { useState, useMemo, useRef } from 'react';
import { useStore } from '../context/StoreContext';
import { ZipConfigPackage } from '../types';
import {
  parseRawConfigBlocks,
  splitRawConfigText,
  ParsedFileBatch,
  OpenVpnSubEntry,
  validateHttpSubUrl
} from '../utils/configParser';
import { validateCustomDnsInput } from '../utils/dnsUtils';
import {
  Zap,
  Globe,
  Shield,
  Lock,
  PlusCircle,
  Database,
  CheckCircle2,
  RefreshCw,
  Server,
  Layers,
  FileText,
  AlertTriangle,
  ChevronDown,
  Check,
  Upload,
  X,
  FileCode,
  Archive,
  ToggleLeft,
  ToggleRight,
  AlertCircle,
  Link2
} from 'lucide-react';

interface QuickInventoryRechargeProps {
  embedded?: boolean;
}

export const QuickInventoryRecharge: React.FC<QuickInventoryRechargeProps> = ({ embedded = false }) => {
  const { configs, servers, products, settings, quickRechargeInventory, inspectZipPackage } = useStore();

  const [selectedServiceId, setSelectedServiceId] = useState<string>('srv_wireguard');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('wg_unlimited');
  const [selectedServerId, setSelectedServerId] = useState<string>('all');
  const [rechargeMode, setRechargeMode] = useState<'bulk' | 'manual'>('bulk');
  const [quantity, setQuantity] = useState<number>(20);
  const [manualConfigs, setManualConfigs] = useState<string>('');
  const [ovpnSubUrlInput, setOvpnSubUrlInput] = useState<string>('');
  const [ovpnSubPassInput, setOvpnSubPassInput] = useState<string>('');
  const [ovpnSubQueue, setOvpnSubQueue] = useState<Array<OpenVpnSubEntry & { id: string }>>([]);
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
  const [isDraggingFiles, setIsDraggingFiles] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isFreeTest, setIsFreeTest] = useState<boolean>(false);
  const [isPremiumPool, setIsPremiumPool] = useState<boolean>(false);
  const [testType, setTestType] = useState<'both' | 'wg' | 'dns' | 'ovpn'>('both');
  const [configsPerZip, setConfigsPerZip] = useState<5 | 6>(5);
  const [useCustomDns, setUseCustomDns] = useState<boolean>(Boolean(settings?.useCustomWireguardDns));
  const [customDnsInput, setCustomDnsInput] = useState<string>(settings?.customWireguardDns || '');
  const [customDnsError, setCustomDnsError] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Table filter
  const [tableFilterService, setTableFilterService] = useState<string>('all');
  const [tableFilterStatus, setTableFilterStatus] = useState<string>('available');

  const isWireGuardBulkTarget =
    rechargeMode === 'bulk' &&
    (isPremiumPool ||
      (isFreeTest && testType !== 'dns' && testType !== 'ovpn') ||
      (!isFreeTest && selectedServiceId !== 'srv_dns' && selectedServiceId !== 'srv_openvpn'));

  const isWireGuardManualOnly =
    isPremiumPool ||
    (!isFreeTest &&
      (selectedServiceId === 'srv_wireguard' ||
        selectedServiceId === 'srv_wireguard_volume' ||
        selectedServiceId === 'srv_amneziawg' ||
        selectedServiceId === 'srv_wg_dns')) ||
    (isFreeTest && !isPremiumPool && testType === 'wg');

  const selectedProduct = products.find(p => p.id === selectedServiceId) || products[0];

  const parsedManualBlocks = useMemo(() => {
    return parseRawConfigBlocks(
      manualConfigs,
      uploadedFiles.flatMap((f) => f.configs)
    );
  }, [manualConfigs, uploadedFiles]);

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

  const handleFilesSelected = async (fileList: FileList | null) => {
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
          setNotification({ type: 'error', message: `❌ حجم فایل ZIP (${file.name}) نباید بیشتر از ۵۰ مگابایت باشد.` });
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
          // Ignore unreadable zip
        }
        continue;
      }

      if (isWireGuardManualOnly) {
        setNotification({
          type: 'error',
          message: `❌ برای سرویس‌های WireGuard فقط آپلود بسته فایل .zip مجاز است؛ آپلود تک‌کانفیگ (${file.name}) مجاز نیست.`
        });
        continue;
      }

      try {
        const text = await file.text();
        if (text.includes('[Interface]') && /PrivateKey\s*=/i.test(text)) {
          setNotification({
            type: 'error',
            message: `❌ برای سرویس‌های WireGuard فقط آپلود بسته فایل .zip مجاز است؛ تک‌کانفیگ‌های .conf (${file.name}) قابل ثبت نیستند.`
          });
          continue;
        }
        const blocks = splitRawConfigText(text);
        batches.push({
          id: `${file.name}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          fileName: file.name,
          rawContent: text,
          configs: blocks
        });
      } catch {
        // Ignore unreadable binary files
      }
    }
    if (batches.length > 0) {
      setUploadedFiles((prev) => [...prev, ...batches]);
      setRechargeMode('manual');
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
      setRechargeMode('manual');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  // Stock calculations (strictly isolating regular, free test, and Premium pools)
  const getServiceStock = (srvId: string) => {
    const total = configs.filter(c => (c.serviceId === srvId || c.productId === srvId) && !c.isFreeTest && !c.isPremium && c.isActive).length;
    const available = configs.filter(c => (c.serviceId === srvId || c.productId === srvId) && !c.isFreeTest && !c.isPremium && !c.isUsed && c.isActive).length;
    const delivered = configs.filter(c => (c.serviceId === srvId || c.productId === srvId) && !c.isFreeTest && !c.isPremium && c.isUsed).length;
    return { total, available, delivered };
  };

  const getWgUnlimitedBreakdown = () => {
    const base = configs.filter(c => (c.serviceId === 'srv_wireguard' || c.productId === 'srv_wireguard') && !c.isFreeTest && !c.isPremium);
    const dedicatedAvail = base.filter(c => !c.isUsed && c.isActive && (!c.planId || c.planId === 'wg_unlimited')).length;
    const standardAvail = base.filter(c => !c.isUsed && c.isActive && c.planId === 'wg_unlimited_standard').length;
    const delivered = base.filter(c => c.isUsed).length;
    return { dedicatedAvail, standardAvail, available: dedicatedAvail + standardAvail, delivered };
  };

  const getWgVolumeBreakdown = () => {
    const base = configs.filter(c => (c.serviceId === 'srv_wireguard_volume' || c.productId === 'srv_wireguard_volume') && !c.isFreeTest && !c.isPremium);
    const isStd = (p?: string) => p === 'wgv_standard' || String(p || '').toLowerCase().startsWith('wgv_std');
    const isDed = (p?: string) => p === 'wgv_dedicated' || String(p || '').toLowerCase().startsWith('wgv_ded');
    const dedicatedAvail = base.filter(c => !c.isUsed && c.isActive && isDed(c.planId)).length;
    const dedicatedDelivered = base.filter(c => c.isUsed && isDed(c.planId)).length;
    const standardAvail = base.filter(c => !c.isUsed && c.isActive && isStd(c.planId)).length;
    const standardDelivered = base.filter(c => c.isUsed && isStd(c.planId)).length;
    return { dedicatedAvail, dedicatedDelivered, standardAvail, standardDelivered };
  };

  const getPremiumStock = () => {
    const base = configs.filter(
      (c) => (Boolean(c.isPremium) || c.serviceId === 'srv_premium' || c.productId === 'srv_premium') && !c.isFreeTest
    );
    const dedicatedAvail = base.filter(
      (c) => !c.isUsed && c.isActive && (!c.planId || c.planId === 'prem_dedicated' || c.planId === 'wg_unlimited')
    ).length;
    const standardAvail = base.filter(
      (c) => !c.isUsed && c.isActive && (c.planId === 'prem_standard' || c.planId === 'wg_unlimited_standard')
    ).length;
    const total = base.filter((c) => c.isActive).length;
    const available = dedicatedAvail + standardAvail;
    const delivered = base.filter((c) => c.isUsed).length;
    return { total, available, delivered, dedicatedAvail, standardAvail };
  };

  const isVolumeStandardSelected = selectedPlanId === 'wgv_standard' || selectedPlanId.toLowerCase().startsWith('wgv_std');

  const handleQueueOpenVpnSub = () => {
    const validUrl = validateHttpSubUrl(ovpnSubUrlInput);
    if (!validUrl) {
      setNotification({
        type: 'error',
        message: '❌ لطفاً یک لینک ساب معتبر (شروع با http:// یا https://) وارد کنید.'
      });
      return;
    }
    setOvpnSubQueue((prev) => [
      ...prev,
      {
        id: `qovpn_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        subscriptionUrl: validUrl,
        subscriptionPassword: ovpnSubPassInput.trim()
      }
    ]);
    setOvpnSubUrlInput('');
    setOvpnSubPassInput('');
    setNotification(null);
  };

  const handleRecharge = async (e: React.FormEvent) => {
    e.preventDefault();
    setCustomDnsError('');

    const directSubUrl = validateHttpSubUrl(ovpnSubUrlInput);
    if (rechargeMode === 'manual' && ovpnSubUrlInput.trim() && !directSubUrl) {
      setNotification({
        type: 'error',
        message: '❌ لینک ساب واردشده معتبر نیست (باید با http:// یا https:// شروع شود).'
      });
      return;
    }

    const combinedSubEntries: OpenVpnSubEntry[] = [
      ...ovpnSubQueue.map(({ subscriptionUrl, subscriptionPassword }) => ({ subscriptionUrl, subscriptionPassword })),
      ...(directSubUrl ? [{ subscriptionUrl: directSubUrl, subscriptionPassword: ovpnSubPassInput.trim() }] : [])
    ];

    const hasRawWgBlock = parsedManualBlocks.some((b) => b.includes('[Interface]') && /PrivateKey\s*=/i.test(b));
    if (rechargeMode === 'manual' && ((isWireGuardManualOnly && parsedManualBlocks.length > 0) || hasRawWgBlock)) {
      setNotification({
        type: 'error',
        message: '❌ برای سرویس‌های WireGuard فقط آپلود بسته فایل ZIP مجاز است؛ ثبت یا آپلود تک‌کانفیگ .conf حذف شده است.'
      });
      return;
    }

    if (rechargeMode === 'manual' && parsedManualBlocks.length === 0 && uploadedZipFiles.length === 0 && combinedSubEntries.length === 0) {
      setNotification({
        type: 'error',
        message: isWireGuardManualOnly
          ? '❌ لطفاً حداقل یک بسته فایل .zip حاوی کانفیگ‌های WireGuard انتخاب کنید.'
          : '❌ لطفاً لینک ساب + رمز را وارد کنید، فایل (.zip / .ovpn / .txt) انتخاب کنید یا متن را در کادر بگذارید.'
      });
      return;
    }

    const badZip = uploadedZipFiles.find((z) => z.inspection && (!z.inspection.valid || z.inspection.usableConfigsCount === 0));
    if (rechargeMode === 'manual' && badZip) {
      setNotification({
        type: 'error',
        message: `❌ فایل ZIP «${badZip.fileName}» فاقد کانفیگ غیرتکراری قابل استفاده است: ${badZip.inspection?.error || 'تمام کانفیگ‌های داخل آرشیو تکراری هستند.'}`
      });
      return;
    }

    if (isWireGuardBulkTarget && useCustomDns) {
      const dnsCheck = validateCustomDnsInput(customDnsInput);
      if (!dnsCheck.valid) {
        const errMsg = dnsCheck.error || 'آی‌پی سرور DNS واردشده معتبر نیست.';
        setCustomDnsError(errMsg);
        setNotification({ type: 'error', message: `❌ ${errMsg}` });
        return;
      }
    }

    setIsLoading(true);
    setNotification(null);

    const resolvedPlanId = isFreeTest && !isPremiumPool
      ? (testType === 'ovpn' ? 'free_test_ovpn' : 'free_test_3d')
      : isPremiumPool
        ? (selectedPlanId === 'prem_standard' || selectedPlanId === 'wg_unlimited_standard' ? 'prem_standard' : 'prem_dedicated')
        : selectedServiceId === 'srv_wireguard_volume'
          ? (isVolumeStandardSelected ? 'wgv_standard' : 'wgv_dedicated')
          : selectedPlanId;

    const res = await quickRechargeInventory({
      serviceId: isPremiumPool ? 'srv_premium' : selectedServiceId,
      planId: resolvedPlanId,
      serverId: selectedServerId,
      mode: rechargeMode,
      quantity: Math.max(1, Number(quantity) || 10),
      configsPerZip: isWireGuardBulkTarget ? configsPerZip : undefined,
      rawConfigs: rechargeMode === 'manual' && !isWireGuardManualOnly ? manualConfigs : undefined,
      configsList: rechargeMode === 'manual' && !isWireGuardManualOnly ? parsedManualBlocks : undefined,
      zipPackages: rechargeMode === 'manual' && uploadedZipFiles.length > 0
        ? uploadedZipFiles.map(({ fileName, base64Data, sizeBytes }) => ({ fileName, base64Data, sizeBytes }))
        : undefined,
      openVpnSubEntries: rechargeMode === 'manual' && combinedSubEntries.length > 0 ? combinedSubEntries : undefined,
      adminName: 'مدیر فنی سیستم',
      isFreeTest: isPremiumPool ? false : isFreeTest,
      isPremium: isPremiumPool,
      testType: isFreeTest && !isPremiumPool ? testType : undefined,
      useCustomDns: isWireGuardBulkTarget ? useCustomDns : false,
      customDns: isWireGuardBulkTarget && useCustomDns ? customDnsInput.trim() : ''
    });

    setIsLoading(false);

    if (res.success) {
      const freeOvpnMbLabel = settings?.freeTestOpenVpnConfig?.isUnlimited
        ? 'نامحدود'
        : `${settings?.freeTestOpenVpnConfig?.trafficTotalMB || 500}MB`;
      const targetDesc = isPremiumPool
        ? `«مخزن اختصاصی Premium (${resolvedPlanId === 'prem_standard' || resolvedPlanId === 'wg_unlimited_standard' ? 'معمولی' : 'اختصاصی'})»`
        : isFreeTest
        ? (testType === 'ovpn' ? `«تست رایگان OpenVPN (${freeOvpnMbLabel})»` : '«تست رایگان»')
        : selectedServiceId === 'srv_wireguard_volume'
        ? `«WireGuard حجمی (${resolvedPlanId === 'wgv_standard' ? 'پنل معمولی' : 'پنل اختصاصی'})»`
        : selectedServiceId === 'srv_wireguard'
        ? `«WireGuard نامحدود (${resolvedPlanId === 'wg_unlimited_standard' ? 'معمولی' : 'اختصاصی'})»`
        : `«${selectedProduct?.name || 'سرویس'}»`;
      const dnsSuffix = res.customDnsApplied ? ` (DNS دلخواه: ${res.customDnsApplied})` : '';
      setNotification({
        type: 'success',
        message: `✅ با موفقیت تعداد ${res.addedCount} مورد ${targetDesc}${dnsSuffix} به مخزن تحویل فوری اضافه شد.`
      });
      setManualConfigs('');
      setOvpnSubUrlInput('');
      setOvpnSubPassInput('');
      setOvpnSubQueue([]);
      setUploadedFiles([]);
      setUploadedZipFiles([]);
    } else {
      setNotification({
        type: 'error',
        message: `❌ خطا: ${res.error || 'عملیات شارژ با شکست مواجه شد.'}`
      });
    }

    setTimeout(() => setNotification(null), 5000);
  };

  // Filtered inventory list
  const filteredConfigs = configs.filter(c => {
    if (tableFilterService !== 'all' && c.serviceId !== tableFilterService && c.productId !== tableFilterService) return false;
    if (tableFilterStatus === 'available' && c.isUsed) return false;
    if (tableFilterStatus === 'used' && !c.isUsed) return false;
    if (tableFilterStatus === 'free_test' && (!c.isFreeTest || c.isPremium)) return false;
    if (tableFilterStatus === 'premium' && !c.isPremium) return false;
    return true;
  }).slice(0, 50);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      {!embedded && (
        <div className="bg-gradient-to-r from-cyan-900/60 via-slate-900 to-indigo-900/60 border border-cyan-500/30 rounded-2xl p-6 shadow-xl backdrop-blur-md">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3">
                <span className="p-3 bg-cyan-500/20 text-cyan-400 rounded-xl border border-cyan-500/30">
                  <Database className="w-6 h-6" />
                </span>
                <div>
                  <h1 className="text-2xl font-bold text-white">شارژ سریع کانفیگ و مدیریت موجودی</h1>
                  <p className="text-sm text-slate-300 mt-1">
                    شارژ مستقل و نامحدود سرویس‌های WireGuard و DNS مستقل و پروتکل‌های تاییدشده مرجع بدون تحویل کانفیگ تکراری
                  </p>
                </div>
              </div>
            </div>
          </div>

          {notification && (
            <div className={`mt-4 p-3.5 rounded-xl text-sm border flex items-center gap-2 ${
              notification.type === 'success'
                ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
            }`}>
              {notification.message}
            </div>
          )}
        </div>
      )}

      {embedded && notification && (
        <div className={`p-3.5 rounded-xl text-sm border flex items-center gap-2 ${
          notification.type === 'success'
            ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
            : 'bg-rose-500/20 border-rose-500/40 text-rose-300'
        }`}>
          {notification.message}
        </div>
      )}

      {/* Prominent Quick-Service Stock Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        {/* WireGuard Unlimited Card */}
        {(() => {
          const st = getWgUnlimitedBreakdown();
          const wgProd = products.find((p) => p.id === 'srv_wireguard');
          const wgDedPrice = wgProd?.plans?.find((pl) => pl.id === 'wg_unlimited')?.priceToman ?? wgProd?.priceToman ?? 714890;
          const wgStdPrice = wgProd?.plans?.find((pl) => pl.id === 'wg_unlimited_standard')?.priceToman ?? 543860;
          const isSelected = selectedServiceId === 'srv_wireguard' && !isPremiumPool && !isFreeTest;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_wireguard');
                setSelectedPlanId('wg_unlimited');
                setIsPremiumPool(false);
                setIsFreeTest(false);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-cyan-950/80 to-slate-900 border-cyan-500 shadow-lg shadow-cyan-500/20 ring-2 ring-cyan-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-cyan-500/20 text-cyan-400 rounded-xl border border-cyan-500/30">
                    <Zap className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-sm">WireGuard (نامحدود)</h3>
                    <span className="text-[10px] text-cyan-400">مخزن مجزای اختصاصی / معمولی</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-cyan-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">اختصاصی ({Math.round(wgDedPrice / 1000).toLocaleString('fa-IR')}ت):</span>
                  <span className="text-emerald-400 font-bold text-base">{st.dedicatedAvail}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">معمولی ({Math.round(wgStdPrice / 1000).toLocaleString('fa-IR')}ت):</span>
                  <span className="text-sky-400 font-bold text-base">{st.standardAvail}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* WireGuard Volume Dedicated Card */}
        {(() => {
          const st = getWgVolumeBreakdown();
          const isSelected = selectedServiceId === 'srv_wireguard_volume' && !isPremiumPool && !isFreeTest;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_wireguard_volume');
                setSelectedPlanId('wgv_dedicated');
                setIsPremiumPool(false);
                setIsFreeTest(false);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-teal-950/80 to-slate-900 border-teal-500 shadow-lg shadow-teal-500/20 ring-2 ring-teal-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-teal-500/20 text-teal-300 rounded-xl border border-teal-500/30">
                    <Layers className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-xs sm:text-sm">WG حجمی (اختصاصی)</h3>
                    <span className="text-[10px] text-teal-400">پنل اختصاصی مستقل</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-teal-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">موجود آزاد:</span>
                  <span className="text-emerald-400 font-bold text-base">{st.dedicatedAvail} عدد</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">تحویل‌شده:</span>
                  <span className="text-slate-300 font-bold text-base">{st.dedicatedDelivered} عدد</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Dedicated Premium WireGuard Card */}
        {(() => {
          const st = getPremiumStock();
          const premProd = products.find((p) => p.id === 'srv_premium');
          const premDedPrice = premProd?.plans?.find((pl) => pl.id === 'prem_dedicated' || pl.id === 'wg_unlimited')?.priceToman ?? premProd?.priceToman ?? 790000;
          const premStdPrice = premProd?.plans?.find((pl) => pl.id === 'prem_standard' || pl.id === 'wg_unlimited_standard')?.priceToman ?? 590000;
          const isSelected = isPremiumPool;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_premium');
                setSelectedPlanId('prem_dedicated');
                setIsPremiumPool(true);
                setIsFreeTest(false);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-amber-950/70 to-slate-900 border-amber-500 shadow-lg shadow-amber-500/20 ring-2 ring-amber-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-amber-500/40'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-amber-500/20 text-amber-300 rounded-xl border border-amber-500/30">
                    <Shield className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-sm">💎 Premium (ویژه)</h3>
                    <span className="text-[10px] text-amber-300">مخزن مستقل + DNS هدیه</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-amber-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">اختصاصی ({Math.round(premDedPrice / 1000).toLocaleString('fa-IR')}ت):</span>
                  <span className="text-amber-300 font-bold text-base">{st.dedicatedAvail}</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">معمولی ({Math.round(premStdPrice / 1000).toLocaleString('fa-IR')}ت):</span>
                  <span className="text-orange-300 font-bold text-base">{st.standardAvail}</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* WireGuard + DNS Card */}
        {(() => {
          const st = getServiceStock('srv_wg_dns');
          const isSelected = selectedServiceId === 'srv_wg_dns' && !isPremiumPool && !isFreeTest;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_wg_dns');
                setSelectedPlanId('wgdns_dedicated');
                setIsPremiumPool(false);
                setIsFreeTest(false);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-indigo-950/80 to-slate-900 border-indigo-500 shadow-lg shadow-indigo-500/20 ring-2 ring-indigo-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-indigo-500/20 text-indigo-400 rounded-xl border border-indigo-500/30">
                    <Shield className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-sm">WireGuard + DNS</h3>
                    <span className="text-[10px] text-indigo-400">🎮 wiregurd ترکیبی</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-indigo-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">موجود آزاد:</span>
                  <span className="text-emerald-400 font-bold text-base">{st.available} عدد</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">تحویل‌شده:</span>
                  <span className="text-slate-300 font-bold text-base">{st.delivered} عدد</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* AmneziaWG Card */}
        {products.some(p => p.id === 'srv_amneziawg') && (() => {
          const st = getServiceStock('srv_amneziawg');
          const isSelected = selectedServiceId === 'srv_amneziawg' && !isPremiumPool && !isFreeTest;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_amneziawg');
                setSelectedPlanId('awg_unlimited');
                setIsPremiumPool(false);
                setIsFreeTest(false);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-emerald-950/80 to-slate-900 border-emerald-400 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-emerald-500/20 text-emerald-300 rounded-xl border border-emerald-500/30">
                    <Shield className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-sm">🛡️ AmneziaWG</h3>
                    <span className="text-[10px] text-emerald-400">ضد فیلتر + Jc/Jmin/Jmax</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-emerald-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">موجود آزاد:</span>
                  <span className="text-emerald-400 font-bold text-base">{st.available} عدد</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">تحویل‌شده:</span>
                  <span className="text-slate-300 font-bold text-base">{st.delivered} عدد</span>
                </div>
              </div>
            </div>
          );
        })()}

        {/* DNS Standalone Card */}
        {(() => {
          const st = getServiceStock('srv_dns');
          const isSelected = selectedServiceId === 'srv_dns' && !isPremiumPool && !isFreeTest;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_dns');
                setSelectedPlanId('dns_economic');
                setIsPremiumPool(false);
                setIsFreeTest(false);
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-emerald-950/80 to-slate-900 border-emerald-500 shadow-lg shadow-emerald-500/20 ring-2 ring-emerald-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-emerald-500/20 text-emerald-400 rounded-xl border border-emerald-500/30">
                    <Globe className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-sm">DNS مستقل گیمینگ</h3>
                    <span className="text-[10px] text-emerald-400">مستقل و بدون فیلترشکن</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-emerald-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">موجود آزاد:</span>
                  <span className="text-emerald-400 font-bold text-base">{st.available} عدد</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">تحویل‌شده:</span>
                  <span className="text-slate-300 font-bold text-base">{st.delivered} عدد</span>
                </div>
              </div>
            </div>
          );
        })()}
        {/* OpenVPN Card */}
        {products.some(p => p.id === 'srv_openvpn') && (() => {
          const st = getServiceStock('srv_openvpn');
          const isSelected = selectedServiceId === 'srv_openvpn' && !isPremiumPool && !isFreeTest;
          return (
            <div
              onClick={() => {
                setSelectedServiceId('srv_openvpn');
                const ovpnProd = products.find(p => p.id === 'srv_openvpn');
                if (ovpnProd?.plans?.[0]) setSelectedPlanId(ovpnProd.plans[0].id);
                setIsPremiumPool(false);
                setIsFreeTest(false);
                setRechargeMode('manual');
              }}
              className={`p-4 rounded-2xl border cursor-pointer transition relative overflow-hidden ${
                isSelected
                  ? 'bg-gradient-to-br from-sky-950/80 to-slate-900 border-sky-500 shadow-lg shadow-sky-500/20 ring-2 ring-sky-500/40'
                  : 'bg-slate-900 border-slate-800 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className="p-2 bg-sky-500/20 text-sky-400 rounded-xl border border-sky-500/30">
                    <Lock className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="font-bold text-white text-sm">OpenVPN گیمینگ</h3>
                    <span className="text-[10px] text-sky-400">لینک ساب + رمز یا .ovpn</span>
                  </div>
                </div>
                {isSelected && <span className="p-1 rounded-full bg-sky-500 text-slate-950"><Check className="w-3 h-3" /></span>}
              </div>
              <div className="grid grid-cols-2 gap-2 mt-3 pt-2.5 border-t border-slate-800 text-[11px]">
                <div>
                  <span className="text-slate-400 block text-[10px]">موجود آزاد:</span>
                  <span className="text-emerald-400 font-bold text-base">{st.available} عدد</span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[10px]">تحویل‌شده:</span>
                  <span className="text-slate-300 font-bold text-base">{st.delivered} عدد</span>
                </div>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Recharge Form & Action Area */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-sm">
        <h2 className="text-base font-bold text-white flex items-center gap-2 mb-4">
          <PlusCircle className="w-5 h-5 text-cyan-400" />
          تنظیمات شارژ مخزن: <span className="text-cyan-400">{isPremiumPool ? '💎 مخزن اختصاصی Premium (ویژه)' : selectedProduct.name}</span>
        </h2>

        <form onSubmit={handleRecharge} className="space-y-5">
          {/* Service & Plan Select */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                سرویس مورد نظر جهت شارژ:
              </label>
              <select
                value={isPremiumPool ? 'srv_premium' : selectedServiceId}
                disabled={isPremiumPool}
                onChange={(e) => {
                  const nextSrvId = e.target.value;
                  setSelectedServiceId(nextSrvId);
                  if (nextSrvId === 'srv_premium') {
                    setIsPremiumPool(true);
                  } else if (nextSrvId === 'srv_openvpn') {
                    setRechargeMode('manual');
                  }
                  const p = products.find(x => x.id === nextSrvId);
                  if (p?.plans && p.plans.length > 0) {
                    const sorted = [...p.plans].sort((a, b) => b.priceToman - a.priceToman);
                    setSelectedPlanId(sorted[0].id);
                  }
                }}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500 disabled:opacity-60"
              >
                <option value="srv_wireguard">⚡ WireGuard (نامحدود — اختصاصی / معمولی)</option>
                <option value="srv_premium">💎 نسخه Premium (ویژه — مخزن مستقل)</option>
                <option value="srv_wireguard_volume">⚡ WireGuard (حجمی — پنل اختصاصی مستقل)</option>
                <option value="srv_amneziawg">🛡️ AmneziaWG (ضد فیلتر — Jc/Jmin/Jmax)</option>
                <option value="srv_wg_dns">🌐 WireGuard + DNS گیمینگ (🎮 wiregurd)</option>
                <option value="srv_dns">🌍 DNS مستقل گیمینگ</option>
                {products.some(p => p.id === 'srv_openvpn') && (
                  <option value="srv_openvpn">🔒 OpenVPN گیمینگ</option>
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                تعرفه / مخزن هدف:
              </label>
              {selectedServiceId === 'srv_wireguard_volume' && !isPremiumPool && !isFreeTest ? (
                <select
                  value="wgv_dedicated"
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full bg-slate-800 border border-teal-500/50 rounded-xl px-3.5 py-2.5 text-xs text-teal-200 focus:outline-none focus:border-teal-400"
                >
                  <option value="wgv_dedicated">💎 پنل اختصاصی WireGuard حجمی (۱۰ / ۲۰ / ۳۰ / ۴۰ گیگ)</option>
                </select>
              ) : isPremiumPool ? (
                (() => {
                  const premProd = products.find((p) => p.id === 'srv_premium');
                  const premDedPrice = premProd?.plans?.find((pl) => pl.id === 'prem_dedicated' || pl.id === 'wg_unlimited')?.priceToman ?? premProd?.priceToman ?? 790000;
                  const premStdPrice = premProd?.plans?.find((pl) => pl.id === 'prem_standard' || pl.id === 'wg_unlimited_standard')?.priceToman ?? 590000;
                  return (
                    <select
                      value={selectedPlanId === 'prem_standard' || selectedPlanId === 'wg_unlimited_standard' ? 'prem_standard' : 'prem_dedicated'}
                      onChange={(e) => setSelectedPlanId(e.target.value)}
                      className="w-full bg-slate-800 border border-amber-500/50 rounded-xl px-3.5 py-2.5 text-xs text-amber-200 focus:outline-none focus:border-amber-400"
                    >
                      <option value="prem_dedicated">💎 Premium اختصاصی ({premDedPrice.toLocaleString('fa-IR')} تومان) + DNS هدیه</option>
                      <option value="prem_standard">⚡ Premium معمولی ({premStdPrice.toLocaleString('fa-IR')} تومان) + DNS هدیه</option>
                    </select>
                  );
                })()
              ) : (
                <select
                  value={selectedPlanId}
                  onChange={(e) => setSelectedPlanId(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
                >
                  {[...(selectedProduct.plans || [])]
                    .sort((a, b) => b.priceToman - a.priceToman)
                    .map((pl) => (
                      <option key={pl.id} value={pl.id}>
                        {pl.name} ({pl.priceToman.toLocaleString('fa-IR')} تومان)
                      </option>
                    ))}
                </select>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                لوکیشن سرور مرجع:
              </label>
              <select
                value={selectedServerId}
                onChange={(e) => setSelectedServerId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all">🌍 توزیع هوشمند میان تمام ۱۱ سرور مرجع</option>
                {servers.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.flag} {s.name} ({s.ipRange})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Mode Switcher */}
          <div className="flex items-center gap-3 border-t border-slate-800 pt-4">
            <span className="text-xs font-semibold text-slate-300">روش شارژ مخزن:</span>
            <div className="flex bg-slate-800 p-1 rounded-xl border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setRechargeMode('bulk')}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  rechargeMode === 'bulk'
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                ⚡ تولید دسته‌جمعی خودکار (تولید کلید و کانفیگ پروتکل)
              </button>
              <button
                type="button"
                onClick={() => setRechargeMode('manual')}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  rechargeMode === 'manual'
                    ? 'bg-cyan-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                📁 افزودن دستی / آپلود بسته ZIP (.zip / لینک ساب / .txt)
              </button>
            </div>
          </div>

          {/* Quantity or Multi-file + Textarea */}
          {rechargeMode === 'bulk' ? (
            <div className="space-y-4">
              <div className="bg-slate-950/60 p-4 rounded-xl border border-slate-800 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <label className="text-xs text-slate-300 font-medium">
                    {isWireGuardBulkTarget
                      ? 'تعداد بسته‌های ZIP درخواستی جهت تولید و شارژ (هر بسته شامل ۵ یا ۶ کانفیگ مستقل):'
                      : 'تعداد کانفیگ درخواستی جهت تولید و شارژ (بدون محدودیت):'}
                  </label>
                  <div className="flex flex-wrap items-center gap-2">
                    {[10, 50, 100, 200, 500, 1000].map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQuantity(q)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border transition ${
                          quantity === q
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        +{q} {isWireGuardBulkTarget ? 'بسته' : 'عدد'}
                      </button>
                    ))}
                    <input
                      type="number"
                      min="1"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                      className="w-24 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-center text-xs text-white tabular-nums"
                    />
                  </div>
                </div>

                {isWireGuardBulkTarget && (
                  <div className="pt-3 border-t border-slate-800 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                        <Archive className="w-3.5 h-3.5" />
                        تعداد کانفیگ مستقل در هر فایل ZIP (WireGuard):
                      </span>
                      <p className="text-[11px] text-slate-400">
                        تولید تک‌کانفیگ حذف شده است؛ هر بسته ZIP دارای ۵ تا ۶ کانفیگ کاملاً مستقل و غیرتکراری است.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfigsPerZip(5)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          configsPerZip === 5
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        ۵ کانفیگ در هر بسته ZIP (پیش‌فرض)
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfigsPerZip(6)}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                          configsPerZip === 6
                            ? 'bg-amber-500/20 text-amber-200 border-amber-400'
                            : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                        }`}
                      >
                        ۶ کانفیگ در هر بسته ZIP
                      </button>
                    </div>
                  </div>
                )}

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  {isWireGuardBulkTarget
                    ? 'بسته‌های ZIP با کلیدهای رمزنگاری منحصربه‌فرد و ۵ تا ۶ کانفیگ غیرتکراری داخل هر فایل ساخته و در بانک اطلاعاتی ثبت دائمی می‌شوند.'
                    : 'کانفیگ‌ها بر اساس کلیدهای رمزنگاری منحصربه‌فرد، رنج آی‌پی‌های مرجع و دی‌ان‌اس‌های بهینه گیمینگ (یا DNS دلخواه شما) ساخته و در بانک اطلاعاتی ثبت دائمی می‌شوند.'}
                </p>
              </div>

              {/* Custom WireGuard DNS Option in Quick Recharge */}
              {(isPremiumPool ||
                (isFreeTest && testType !== 'dns' && testType !== 'ovpn') ||
                (!isFreeTest && selectedServiceId !== 'srv_dns' && selectedServiceId !== 'srv_openvpn')) && (
                <div className={`p-4 rounded-xl border transition-all space-y-3 ${
                  useCustomDns
                    ? 'bg-gradient-to-br from-cyan-950/50 via-slate-950 to-indigo-950/40 border-cyan-500/60 shadow-md shadow-cyan-950/20'
                    : 'bg-slate-950/60 border-slate-800'
                }`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <Globe className="w-4 h-4 text-cyan-400" />
                        <span className="text-xs font-bold text-white">استفاده از DNS دلخواه</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                          useCustomDns
                            ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                            : 'bg-slate-800 text-slate-400 border-slate-700'
                        }`}>
                          {useCustomDns ? 'فعال — اعمال روی تمام بسته‌های ZIP تولیدی' : 'غیرفعال — DNS پیش‌فرض ژنراتور'}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        با فعال‌کردن این گزینه، تمام کانفیگ‌های داخل بسته‌های ZIP WireGuard تولیدشده در این مخزن (از جمله اختصاصی، معمولی، حجمی، پریمیوم، WireGuard+DNS و تست رایگان WireGuard) از IP DNS دلخواه شما استفاده می‌کنند.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setUseCustomDns(!useCustomDns);
                        setCustomDnsError('');
                      }}
                      className="flex items-center shrink-0 cursor-pointer"
                    >
                      {useCustomDns ? (
                        <ToggleRight className="w-9 h-9 text-cyan-400" />
                      ) : (
                        <ToggleLeft className="w-9 h-9 text-slate-600" />
                      )}
                    </button>
                  </div>

                  {useCustomDns && (
                    <div className="pt-2 border-t border-cyan-500/20 space-y-2">
                      <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center">
                        <div className="flex-1">
                          <label className="block text-[11px] font-semibold text-cyan-200 mb-1">
                            آی‌پی سرور DNS دلخواه:
                          </label>
                          <input
                            type="text"
                            dir="ltr"
                            value={customDnsInput}
                            onChange={(e) => {
                              setCustomDnsInput(e.target.value);
                              if (customDnsError) setCustomDnsError('');
                            }}
                            placeholder="مثال: 1.1.1.1 یا 1.1.1.1, 8.8.8.8"
                            className="w-full bg-slate-900 border border-cyan-500/50 rounded-xl px-3.5 py-2 text-xs text-white font-mono placeholder:text-slate-500 focus:outline-none focus:border-cyan-400"
                          />
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 sm:pt-5">
                          {[
                            { label: 'Cloudflare', ip: '1.1.1.1, 1.0.0.1' },
                            { label: 'Google', ip: '8.8.8.8, 8.8.4.4' },
                            { label: 'Quad9', ip: '9.9.9.9' }
                          ].map((preset) => (
                            <button
                              key={preset.label}
                              type="button"
                              onClick={() => {
                                setCustomDnsInput(preset.ip);
                                setCustomDnsError('');
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[10px] text-slate-300 font-mono cursor-pointer"
                            >
                              {preset.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {(() => {
                        const check = validateCustomDnsInput(customDnsInput);
                        if (customDnsError || (customDnsInput.trim() && !check.valid)) {
                          return (
                            <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-1.5 flex items-center gap-1.5">
                              <AlertCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                              <span>{customDnsError || check.error}</span>
                            </div>
                          );
                        }
                        if (check.valid) {
                          return (
                            <div className="text-[11px] text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
                              <span>مقدار اعمالی داخل بسته‌های <span className="font-mono">.zip</span>:</span>
                              <code className="font-mono text-emerald-200 bg-slate-950/70 px-2 py-0.5 rounded" dir="ltr">
                                DNS = {check.normalized}
                              </code>
                            </div>
                          );
                        }
                        return null;
                      })()}
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-4 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
              {/* Multi-file Drop Zone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(true);
                }}
                onDragLeave={() => setIsDraggingFiles(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDraggingFiles(false);
                  handleFilesSelected(e.dataTransfer.files);
                }}
                className={`p-4 border-2 border-dashed rounded-xl transition flex flex-col sm:flex-row items-center justify-between gap-3 ${
                  isDraggingFiles
                    ? 'border-cyan-400 bg-cyan-950/30'
                    : 'border-slate-700 bg-slate-900/70 hover:border-cyan-500/50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="p-2.5 rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
                    <Upload className="w-5 h-5" />
                  </span>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isWireGuardManualOnly
                        ? 'آپلود بسته فایل ZIP کانفیگ‌های WireGuard (.zip)'
                        : 'آپلود بسته ZIP یا فایل سرویس (.zip / .txt / .ovpn)'}
                    </div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {isWireGuardManualOnly
                        ? 'سرویس‌های WireGuard فقط به‌صورت بسته فایل .zip پذیرفته می‌شوند (۵ تا ۶ کانفیگ مستقل در هر بسته)؛ آپلود تک‌کانفیگ .conf حذف شده است.'
                        : <>فایل‌های <span className="font-mono text-amber-300">.zip</span> بدون استخراج محتوا به عنوان <b>یک بسته کامل برای کل سفارش</b> ثبت می‌شوند تا دقیقاً همان فایل ZIP برای خریدار ارسال شود.</>}
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept={isWireGuardManualOnly ? '.zip' : '.txt,.csv,.ovpn,.ini,.zip'}
                    onChange={(e) => handleFilesSelected(e.target.files)}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <FileCode className="w-4 h-4" />
                    {isWireGuardManualOnly ? 'انتخاب فایل .zip...' : 'انتخاب فایل / ZIP...'}
                  </button>
                </div>
              </div>

              {/* Uploaded ZIP Packages List */}
              {uploadedZipFiles.length > 0 && (
                <div className="space-y-2 p-3 rounded-xl bg-amber-950/20 border border-amber-500/30">
                  <div className="flex items-center justify-between text-[11px] text-amber-300">
                    <span>بسته‌های ZIP آماده شارژ ({uploadedZipFiles.length} آرشیو — بررسی هوشمند و نگهداری بدون استخراج):</span>
                    <button
                      type="button"
                      onClick={() => setUploadedZipFiles([])}
                      className="text-rose-400 hover:text-rose-300 text-[11px] cursor-pointer"
                    >
                      حذف همه ZIPها
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {uploadedZipFiles.map((z) => {
                      const insp = z.inspection;
                      const isInvalid = insp && (!insp.valid || insp.usableConfigsCount === 0);
                      return (
                        <div
                          key={z.id}
                          className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-900 border text-xs ${
                            isInvalid ? 'border-rose-500/60 bg-rose-950/20' : 'border-amber-500/40'
                          }`}
                        >
                          <div className="flex items-center gap-2 flex-wrap">
                            <Archive className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                            <span className="text-amber-100 font-mono text-[11px] max-w-[180px] truncate" dir="ltr">
                              {z.fileName}
                            </span>
                            <span className="px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 text-[10px]">
                              {Math.max(1, Math.round(z.sizeBytes / 1024))} KB
                            </span>
                            {insp ? (
                              insp.valid ? (
                                <>
                                  <span className="px-2 py-0.5 rounded bg-cyan-500/20 text-cyan-200 text-[10px] font-bold">
                                    کل کانفیگ‌ها: {insp.innerConfigsCount}
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                                    قابل استفاده: {insp.usableConfigsCount}
                                  </span>
                                  {insp.duplicateConfigsCount > 0 && (
                                    <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                                      تکراری/قبلاً تحویلی (حذف‌شدنی): {insp.duplicateConfigsCount}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-rose-500/20 text-rose-300 text-[10px] font-bold">
                                  {insp.error || 'ساختار نامعتبر'}
                                </span>
                              )
                            ) : (
                              <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[10px] font-bold">
                                ۱ بسته آرشیو
                              </span>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => setUploadedZipFiles((prev) => prev.filter((item) => item.id !== z.id))}
                            className="text-slate-400 hover:text-rose-400 cursor-pointer"
                            title="حذف بسته ZIP"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Uploaded Files List */}
              {uploadedFiles.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-slate-300">
                    <span>فایل‌های متنی انتخاب‌شده ({uploadedFiles.length} فایل):</span>
                    <button
                      type="button"
                      onClick={() => setUploadedFiles([])}
                      className="text-rose-400 hover:text-rose-300 text-[11px] cursor-pointer"
                    >
                      پاک کردن همه فایل‌ها
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {uploadedFiles.map((f) => (
                      <div
                        key={f.id}
                        className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs"
                      >
                        <FileText className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
                        <span className="text-slate-200 font-mono text-[11px] max-w-[180px] truncate" dir="ltr">
                          {f.fileName}
                        </span>
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 text-[10px] font-bold">
                          {f.configs.length} کانفیگ
                        </span>
                        <button
                          type="button"
                          onClick={() => setUploadedFiles((prev) => prev.filter((item) => item.id !== f.id))}
                          className="text-slate-400 hover:text-rose-400 cursor-pointer"
                          title="حذف فایل"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dedicated OpenVPN Subscription Link + Password Form */}
              {(selectedServiceId === 'srv_openvpn' || (isFreeTest && testType === 'ovpn')) && !isPremiumPool && (
                <div className="p-4 rounded-xl bg-cyan-950/25 border border-cyan-500/40 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-cyan-300">
                      <Link2 className="w-4 h-4" />
                      <span>ورود لینک ساب + رمز OpenVPN (تحویل خودکار با راهنما به مشتری)</span>
                    </div>
                    <span className="text-[11px] text-slate-400">
                      لینک ساب و رمز پنل را اینجا وارد کنید تا ربات هر دو را برای خریدار بفرستد
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
                    <div className="md:col-span-6">
                      <label className="block text-[11px] text-slate-300 mb-1">لینک ساب (Subscription URL):</label>
                      <input
                        type="url"
                        dir="ltr"
                        value={ovpnSubUrlInput}
                        onChange={(e) => setOvpnSubUrlInput(e.target.value)}
                        placeholder="http://82.115.20.115:8089/u/..."
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="md:col-span-4">
                      <label className="block text-[11px] text-slate-300 mb-1">رمز دانلود / ورود:</label>
                      <input
                        type="text"
                        dir="ltr"
                        value={ovpnSubPassInput}
                        onChange={(e) => setOvpnSubPassInput(e.target.value)}
                        placeholder="مثال: aB9xK2mP"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div className="md:col-span-2 flex items-end">
                      <button
                        type="button"
                        onClick={handleQueueOpenVpnSub}
                        className="w-full py-2 px-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold cursor-pointer"
                      >
                        + افزودن به صف
                      </button>
                    </div>
                  </div>

                  {ovpnSubQueue.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-[11px] text-cyan-300">
                        <span>صف لینک‌های آماده ثبت ({ovpnSubQueue.length} عدد):</span>
                        <button type="button" onClick={() => setOvpnSubQueue([])} className="text-rose-400 hover:text-rose-300 cursor-pointer">
                          حذف همه
                        </button>
                      </div>
                      <div className="space-y-1 max-h-28 overflow-y-auto">
                        {ovpnSubQueue.map((item) => (
                          <div key={item.id} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-slate-900 border border-cyan-500/30 text-xs">
                            <span className="font-mono text-cyan-200 truncate" dir="ltr">
                              {item.subscriptionUrl} {item.subscriptionPassword ? ` | 🔑 ${item.subscriptionPassword}` : ''}
                            </span>
                            <button
                              type="button"
                              onClick={() => setOvpnSubQueue((prev) => prev.filter((x) => x.id !== item.id))}
                              className="text-slate-400 hover:text-rose-400 cursor-pointer shrink-0"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Manual Textarea (hidden for WireGuard ZIP-only services) */}
              {isWireGuardManualOnly ? (
                <div className="p-3.5 rounded-xl bg-amber-950/25 border border-amber-500/30 text-xs text-amber-200 leading-relaxed flex items-center gap-2.5">
                  <Archive className="w-4 h-4 text-amber-400 shrink-0" />
                  <span>
                    سرویس‌های WireGuard فقط به‌صورت بسته فایل ZIP پذیرفته می‌شوند؛ ثبت متنی یا آپلود تک‌کانفیگ <code className="font-mono text-amber-300">.conf</code> حذف شده است. برای تولید خودکار بسته‌های ZIP (۵ تا ۶ کانفیگ مستقل در هر بسته) از تب «تولید دسته‌جمعی خودکار» استفاده کنید.
                  </span>
                </div>
              ) : (
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-xs font-medium text-slate-300">
                      {selectedServiceId === 'srv_openvpn' || (isFreeTest && testType === 'ovpn')
                        ? 'یا چسباندن گروهی «لینک ساب | رمز» یا متن فایل .ovpn:'
                        : 'یا چسباندن مستقیم متن یک یا چند رکورد DNS:'}
                    </label>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-[11px] font-bold">
                      تعداد کل موارد کامل آماده ثبت: {parsedManualBlocks.length} عدد
                    </span>
                  </div>
                  <textarea
                    rows={6}
                    value={manualConfigs}
                    onChange={(e) => setManualConfigs(e.target.value)}
                    dir="ltr"
                    placeholder={
                      selectedServiceId === 'srv_openvpn' || (isFreeTest && testType === 'ovpn')
                        ? "http://82.115.20.115:8089/u/token1 | Pass123\nhttp://82.115.20.115:8089/u/token2 | Pass456"
                        : "Primary DNS: 78.157.42.100\nSecondary DNS: 1.1.1.1"
                    }
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-200 font-mono focus:outline-none focus:border-cyan-500"
                  />
                  <p className="text-[11px] text-slate-400">
                    {selectedServiceId === 'srv_openvpn' || (isFreeTest && testType === 'ovpn')
                      ? 'می‌توانید چند لینک ساب را به‌صورت «لینک | رمز» در هر خط وارد کنید تا به عنوان اکانت‌های مجزا با پیام راهنمای کامل ارسال شوند.'
                      : 'رکوردهای متنی DNS مستقل گیمینگ را در این کادر قرار دهید. (برای سرویس‌های WireGuard فقط فایل ZIP مجاز است.)'}
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Dedicated Premium Pool Toggle */}
          <div className="p-4 rounded-xl bg-amber-950/20 border border-amber-500/30 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-amber-500/20 text-amber-300 rounded-xl text-lg">💎</span>
                <div>
                  <span className="text-xs font-bold text-white block">شارژ مستقیم در «مخزن اختصاصی Premium (ویژه)»</span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    کانفیگ‌های WireGuard اختصاصی این مخزن کاملاً مجزا از موجودی عادی WireGuard نگهداری و تحویل می‌شوند.
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isPremiumPool}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsPremiumPool(checked);
                    if (checked) {
                      setIsFreeTest(false);
                      setSelectedServiceId('srv_wireguard');
                      setSelectedPlanId('wg_unlimited');
                    }
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
              </label>
            </div>
          </div>

          {/* Dedicated Free Test Inventory Toggle Switch & Sub-options */}
          <div className="p-4 rounded-xl bg-purple-950/20 border border-purple-500/30 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <span className="p-2.5 bg-purple-500/20 text-purple-400 rounded-xl text-lg">🎁</span>
                <div>
                  <span className="text-xs font-bold text-white block">شارژ به عنوان موجودی «تست رایگان» (WG / DNS / OpenVPN)</span>
                  <span className="text-[11px] text-slate-400 block mt-0.5">
                    تست WireGuard و DNS با اعتبار ۳ روزه، و تست OpenVPN با حجم{' '}
                    {settings?.freeTestOpenVpnConfig?.isUnlimited
                      ? 'نامحدود'
                      : `${settings?.freeTestOpenVpnConfig?.trafficTotalMB || 500} مگابایت`}{' '}
                    و اعتبار {settings?.freeTestOpenVpnConfig?.durationHours || 3} ساعته (حذف خودکار).
                  </span>
                </div>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={isFreeTest}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setIsFreeTest(checked);
                    if (checked) setIsPremiumPool(false);
                  }}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-800 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:right-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-purple-600"></div>
              </label>
            </div>

            {isFreeTest && (
              <div className="pt-3 border-t border-purple-500/20 flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-slate-300">انتخاب سرویس تست جهت شارژ:</span>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setTestType('wg')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      testType === 'wg'
                        ? 'bg-cyan-500/30 text-cyan-300 border-cyan-400'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    ⚡ فقط تست WireGuard
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestType('dns')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      testType === 'dns'
                        ? 'bg-emerald-500/30 text-emerald-300 border-emerald-400'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    🌍 فقط تست DNS گیمینگ
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setTestType('ovpn');
                      setRechargeMode('manual');
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      testType === 'ovpn'
                        ? 'bg-sky-500/30 text-sky-300 border-sky-400'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    🔒 فقط تست OpenVPN ({settings?.freeTestOpenVpnConfig?.isUnlimited ? 'نامحدود' : `${settings?.freeTestOpenVpnConfig?.trafficTotalMB || 500}MB`} / {settings?.freeTestOpenVpnConfig?.durationHours || 3}h)
                  </button>
                  <button
                    type="button"
                    onClick={() => setTestType('both')}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition ${
                      testType === 'both'
                        ? 'bg-purple-500/30 text-purple-300 border-purple-400'
                        : 'bg-slate-800 text-slate-400 border-slate-700 hover:text-white'
                    }`}
                  >
                    🎁 همزمان WG + DNS (۵۰٪ وایرگارد + ۵۰٪ دی‌ان‌اس)
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="submit"
              disabled={isLoading}
              className="flex items-center gap-2 px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-bold text-sm shadow-lg shadow-cyan-600/30 transition disabled:opacity-50 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin" />
                  در حال ثبت و شارژ مخزن...
                </>
              ) : (
                <>
                  <PlusCircle className="w-4 h-4" />
                  {isPremiumPool ? 'تایید و شارژ مخزن اختصاصی Premium' : isFreeTest ? 'تایید و شارژ مخزن تست رایگان' : 'تایید و شارژ فوری مخزن'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {/* Live Inventory Table */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-sm">
        <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-white flex items-center gap-2">
            <Layers className="w-4 h-4 text-cyan-400" />
            فهرست موجودی واقعی کانفیگ‌ها در دیتابیس
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={tableFilterService}
              onChange={(e) => setTableFilterService(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200"
            >
              <option value="all">تمام سرویس‌ها</option>
              <option value="srv_wireguard">WireGuard (نامحدود)</option>
              <option value="srv_premium">💎 نسخه Premium (ویژه)</option>
              <option value="srv_wireguard_volume">WireGuard (حجمی)</option>
              <option value="srv_amneziawg">AmneziaWG (ضد فیلتر)</option>
              <option value="srv_wg_dns">WireGuard + DNS</option>
              <option value="srv_openvpn">OpenVPN</option>
              <option value="srv_dns">DNS گیمینگ</option>
            </select>

            <select
              value={tableFilterStatus}
              onChange={(e) => setTableFilterStatus(e.target.value)}
              className="bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1 text-xs text-slate-200"
            >
              <option value="all">همه وضعیت‌ها</option>
              <option value="available">موجود و آزاد جهت تحویل</option>
              <option value="used">تحویل داده‌شده به مشتری</option>
              <option value="premium">💎 فقط مخزن اختصاصی Premium</option>
              <option value="free_test">🎁 فقط کانفیگ‌های تست رایگان</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-950/60 text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4">شناسه کانفیگ</th>
                <th className="py-3 px-4">سرویس</th>
                <th className="py-3 px-4">لوکیشن</th>
                <th className="py-3 px-4">پیش‌نمایش کانفیگ</th>
                <th className="py-3 px-4">وضعیت</th>
                <th className="py-3 px-4">تاریخ ثبت</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {filteredConfigs.map((cfg) => {
                const srv = products.find(p => p.id === cfg.serviceId);
                const srvServer = servers.find(s => s.id === cfg.serverId);
                return (
                  <tr key={cfg.id} className="hover:bg-slate-800/40 transition">
                    <td className="py-3 px-4 font-mono text-slate-400">{cfg.id.substring(0, 14)}...</td>
                    <td className="py-3 px-4 font-bold text-white">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span>{srv?.name || cfg.serviceId}</span>
                        {(cfg.serviceId === 'srv_wireguard' || cfg.serviceId === 'srv_premium') && !cfg.isFreeTest && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            cfg.planId === 'wg_unlimited_standard' || cfg.planId === 'prem_standard'
                              ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                              : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                          }`}>
                            {cfg.planId === 'wg_unlimited_standard' || cfg.planId === 'prem_standard' ? 'نسخه معمولی' : 'نسخه اختصاصی'}
                          </span>
                        )}
                        {cfg.serviceId === 'srv_wireguard_volume' && !cfg.isFreeTest && !cfg.isPremium && (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            cfg.planId === 'wgv_standard' || String(cfg.planId || '').startsWith('wgv_std')
                              ? 'bg-sky-500/20 text-sky-300 border-sky-500/40'
                              : 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                          }`}>
                            {cfg.planId === 'wgv_standard' || String(cfg.planId || '').startsWith('wgv_std') ? 'حجمی معمولی' : 'حجمی اختصاصی'}
                          </span>
                        )}
                        {cfg.isZipPackage && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 border border-amber-500/40 text-[10px] font-bold">
                            📦 بسته ZIP ({cfg.innerConfigsCount || 5} کانفیگ)
                          </span>
                        )}
                        {cfg.subscriptionUrl && (
                          <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-500/40 text-[10px] font-bold">
                            🔗 لینک ساب {cfg.subscriptionPassword ? '+ 🔑 رمز' : ''}
                          </span>
                        )}
                        {cfg.isPremium && (
                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold">
                            💎 Premium ویژه
                          </span>
                        )}
                        {cfg.isFreeTest && (
                          <span className="px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/40 text-[10px] font-bold">
                            🎁 تست رایگان ({cfg.testType === 'ovpn' ? 'OpenVPN' : cfg.testType === 'dns' ? 'DNS' : 'WG'})
                          </span>
                        )}
                        {(cfg.serviceId === 'srv_openvpn' || cfg.serviceType === 'OpenVPN' || cfg.testType === 'ovpn') && (
                          <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-300 border border-sky-500/40 text-[10px] font-bold">
                            {cfg.isUnlimited
                              ? 'نامحدود ∞'
                              : cfg.trafficTotalMB
                                ? `${cfg.trafficTotalMB} MB`
                                : cfg.trafficTotalGB
                                  ? `${cfg.trafficTotalGB} GB`
                                  : cfg.planId === 'ovpn_unlimited'
                                    ? 'نامحدود ∞'
                                    : cfg.planId === 'ovpn_58gb'
                                      ? '۵۸ GB'
                                      : cfg.planId === 'ovpn_42gb'
                                        ? '۴۲ GB'
                                        : 'OpenVPN'}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      {srvServer ? `${srvServer.flag} ${srvServer.name}` : 'توزیع عمومی'}
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-300 max-w-xs truncate">
                      {cfg.configData.substring(0, 50)}...
                    </td>
                    <td className="py-3 px-4">
                      {cfg.isUsed ? (
                        <span className="px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700 text-[11px]">
                          تحویل‌شده (کاربر: {cfg.assignedToUserId || 'مشتری'})
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 text-[11px]">
                          🟢 آماده تحویل خودکار
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-slate-400 text-[11px]">
                      {new Date(cfg.createdAt).toLocaleDateString('fa-IR')}
                    </td>
                  </tr>
                );
              })}

              {filteredConfigs.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500 text-xs">
                    موردی مطابق با فیلتر انتخابی یافت نشد.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
