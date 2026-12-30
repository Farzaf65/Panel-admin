import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Zap,
  Globe,
  Shield,
  Layers,
  Server,
  Download,
  Copy,
  Check,
  X,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Sliders,
  FileCode,
  FileText,
  Share2,
  Gift,
  ToggleLeft,
  ToggleRight,
  Archive
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { validateCustomDnsInput } from '../utils/dnsUtils';

interface BulkConfigGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (count: number) => void;
  initialCategory?: 'SUBSCRIPTION' | 'FREE_TEST' | 'PREMIUM';
}

export type GenerationMode = 'WIREGUARD_ONLY' | 'DNS_ONLY' | 'DUAL_SERVICE';

export const BulkConfigGeneratorModal: React.FC<BulkConfigGeneratorModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  initialCategory = 'SUBSCRIPTION'
}) => {
  const { servers, products, settings, generateBulkConfigsAndCharge } = useStore();

  // Top-level Three Independent Sections:
  // 1. خرید اشتراک (موجودی پولی)
  // 2. تست رایگان (سوئیچ مستقل ربات)
  // 3. مخزن اختصاصی Premium (ویژه)
  const [targetCategory, setTargetCategory] = useState<'SUBSCRIPTION' | 'FREE_TEST' | 'PREMIUM'>(
    initialCategory || 'SUBSCRIPTION'
  );

  // Free Test Independent Switch & Option
  const [isFreeTestSwitchActive, setIsFreeTestSwitchActive] = useState<boolean>(true);
  const [freeTestOption, setFreeTestOption] = useState<'wg' | 'dns' | 'both'>('both');

  // 1. Three independent primary generation switches (for subscription mode)
  const [mode, setMode] = useState<GenerationMode>('DUAL_SERVICE');
  const [targetServiceId, setTargetServiceId] = useState<string>('srv_wireguard');
  const [targetPlanId, setTargetPlanId] = useState<string>('wg_unlimited');

  // 2. Server selection: 'all' or specific server id
  const [selectedServerId, setSelectedServerId] = useState<string>('all');

  // 3. Quantity, ZIP Package Size & Distribution
  const [quantity, setQuantity] = useState<number>(100);
  const [configsPerZip, setConfigsPerZip] = useState<5 | 6>(5);
  const [distribution, setDistribution] = useState<'per_server' | 'total_distributed'>('total_distributed');

  // 4. Reference technical switches & Custom WireGuard DNS
  const [showIranIps, setShowIranIps] = useState<boolean>(true);
  const [showForeignIpDns, setShowForeignIpDns] = useState<boolean>(true);
  const [useExactIp, setUseExactIp] = useState<boolean>(true);
  const [operator, setOperator] = useState<string>('default');
  const [mtu, setMtu] = useState<string>('random');
  const [autoCharge, setAutoCharge] = useState<boolean>(true);
  const [customName, setCustomName] = useState<string>('');
  const [namingStyle, setNamingStyle] = useState<'underscore' | 'joined'>('underscore');
  const [useCustomDns, setUseCustomDns] = useState<boolean>(Boolean(settings?.useCustomWireguardDns));
  const [customDnsInput, setCustomDnsInput] = useState<string>(settings?.customWireguardDns || '');
  const [customDnsError, setCustomDnsError] = useState<string>('');

  useEffect(() => {
    if (isOpen) {
      if (initialCategory) setTargetCategory(initialCategory);
      setUseCustomDns(Boolean(settings?.useCustomWireguardDns));
      if (settings?.customWireguardDns) {
        setCustomDnsInput(settings.customWireguardDns);
      }
      setCustomDnsError('');
    }
  }, [isOpen, initialCategory]);

  // 5. Execution State & Results
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [generatedResults, setGeneratedResults] = useState<{
    totalGenerated: number;
    wireguardCount: number;
    dnsCount: number;
    chargedToInventory: number;
    serversCount: number;
    customDnsApplied?: string | null;
    items: Array<any>;
  } | null>(null);

  const [activeTabPreview, setActiveTabPreview] = useState<'ALL' | 'WIREGUARD' | 'DNS'>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [copiedAll, setCopiedAll] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');

  if (!isOpen) return null;

  const activeServers = servers.filter((s) => s.isActive);
  const effectiveServersCount = selectedServerId === 'all' ? activeServers.length : 1;

  const isFreeTest = targetCategory === 'FREE_TEST';
  const isPremium = targetCategory === 'PREMIUM';
  const effectiveModeForCalc: GenerationMode = isPremium
    ? 'WIREGUARD_ONLY'
    : isFreeTest
    ? (freeTestOption === 'wg' ? 'WIREGUARD_ONLY' : freeTestOption === 'dns' ? 'DNS_ONLY' : 'DUAL_SERVICE')
    : mode;

  // Calculation of estimated output
  const estimatedCount =
    selectedServerId === 'all' && distribution === 'per_server'
      ? quantity * activeServers.length * (effectiveModeForCalc === 'DUAL_SERVICE' ? 2 : 1)
      : quantity * (effectiveModeForCalc === 'DUAL_SERVICE' ? 2 : 1);

  const isWireGuardGeneration = effectiveModeForCalc !== 'DNS_ONLY';

  const handleExecuteGeneration = async () => {
    setCustomDnsError('');
    if (isWireGuardGeneration && useCustomDns) {
      const dnsCheck = validateCustomDnsInput(customDnsInput);
      if (!dnsCheck.valid) {
        const errText = dnsCheck.error || 'آی‌پی سرور DNS واردشده معتبر نیست.';
        setCustomDnsError(errText);
        setStatusMessage(errText);
        return;
      }
    }

    setIsGenerating(true);
    setStatusMessage('در حال اتصال به انجین فنی و تولید رمزنگاری کلیدها و IPها...');

    try {
      const effectiveTargetServiceId = isPremium
        ? 'srv_premium'
        : isFreeTest
        ? undefined
        : mode === 'DNS_ONLY'
        ? 'srv_dns'
        : targetServiceId;

      const effectivePlanId = isPremium
        ? (targetPlanId === 'prem_standard' || targetPlanId === 'wg_unlimited_standard' ? 'prem_standard' : 'prem_dedicated')
        : isFreeTest
        ? undefined
        : mode === 'DNS_ONLY'
        ? 'dns_economic'
        : targetServiceId === 'srv_wireguard'
        ? (targetPlanId === 'wg_unlimited_standard' ? 'wg_unlimited_standard' : 'wg_unlimited')
        : targetServiceId === 'srv_wireguard_volume'
        ? (targetPlanId === 'wgv_standard' ? 'wgv_standard' : 'wgv_dedicated')
        : targetServiceId === 'srv_wg_dns'
        ? 'wgdns_dedicated'
        : targetServiceId === 'srv_amneziawg'
        ? 'awg_unlimited'
        : undefined;

      const res = await generateBulkConfigsAndCharge({
        targetCategory: isPremium ? 'premium' : isFreeTest ? 'free_test' : 'subscription',
        targetServiceId: effectiveTargetServiceId,
        planId: effectivePlanId,
        isFreeTest,
        isPremium,
        testType: freeTestOption,
        mode: effectiveModeForCalc,
        serverId: selectedServerId,
        quantity,
        configsPerZip: isWireGuardGeneration ? configsPerZip : undefined,
        distribution,
        showIranIps,
        showForeignIpDns,
        useExactIp,
        operator,
        mtu: mtu === 'random' ? 'random' : Number(mtu),
        customName: customName.trim(),
        namingStyle,
        useCustomDns: isWireGuardGeneration ? useCustomDns : false,
        customDns: isWireGuardGeneration && useCustomDns ? customDnsInput.trim() : '',
        autoChargeInventory: autoCharge,
        adminName: 'مدیریت پنل'
      });

      if (res.success) {
        setGeneratedResults(res);
        const premLabel = effectivePlanId === 'prem_standard' ? 'نامحدود معمولی' : 'نامحدود اختصاصی';
        const subWgLabel =
          targetServiceId === 'srv_wireguard_volume'
            ? `WireGuard حجمی (${effectivePlanId === 'wgv_standard' ? 'پنل معمولی' : 'پنل اختصاصی'})`
            : targetServiceId === 'srv_wg_dns'
            ? 'WireGuard + DNS'
            : targetServiceId === 'srv_amneziawg'
            ? 'AmneziaWG (ضد فیلتر)'
            : `WireGuard نامحدود (${effectivePlanId === 'wg_unlimited_standard' ? 'معمولی' : 'اختصاصی'})`;
        const targetLabel = isPremium
          ? `مخزن اختصاصی Premium (${premLabel})`
          : isFreeTest
          ? `مخزن تست رایگان ربات (${freeTestOption === 'wg' ? 'تست وایرگارد' : freeTestOption === 'dns' ? 'تست دی‌ان‌اس' : 'هر دو تست'})`
          : `مخزن اشتراک‌های پولی (${mode === 'DNS_ONLY' ? 'فقط دی‌ان‌اس' : mode === 'DUAL_SERVICE' ? `${subWgLabel} + دی‌ان‌اس` : subWgLabel})`;
        const dnsInfo = res.customDnsApplied ? ` با DNS دلخواه [${res.customDnsApplied}]` : '';
        setStatusMessage(
          `عملیات با موفقیت انجام شد! تعداد ${res.totalGenerated} کانفیگ${dnsInfo} تولید و ${res.chargedToInventory} عدد مستقیماً در ${targetLabel} شارژ گردید.`
        );
        if (onSuccess) onSuccess(res.totalGenerated);
      } else {
        setStatusMessage(res.error || 'خطا در فرآیند تولید');
      }
    } catch (err: any) {
      setStatusMessage(err.message || 'خطا در ارتباط با سرور');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopySingle = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopyAll = () => {
    if (!generatedResults || !generatedResults.items.length) return;
    const dnsItems = generatedResults.items.filter((it) => it.serviceType !== 'WireGuard' && !it.isZipPackage);
    if (!dnsItems.length) return;
    const allText = dnsItems
      .map((it, idx) => `### [${idx + 1}] ${it.serviceType} - ${it.serverName} ${it.serverFlag} ###\n${it.configText}\n\n${it.promoText || ''}`)
      .join('\n\n========================================\n\n');
    navigator.clipboard.writeText(allText);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2500);
  };

  const handleDownloadAllAsFile = () => {
    if (!generatedResults || !generatedResults.items.length) return;
    const dnsItems = generatedResults.items.filter((it) => it.serviceType !== 'WireGuard' && !it.isZipPackage);
    if (!dnsItems.length) return;
    const allText = dnsItems
      .map((it, idx) => `### [${idx + 1}] ${it.serviceType} - ${it.serverName} ${it.serverFlag} (${it.fileName}) ###\n${it.configText}\n\n${it.promoText || ''}`)
      .join('\n\n========================================\n\n');
    const blob = new Blob([allText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `DNS_Configs_${dnsItems.length}_${new Date().toISOString().slice(0, 10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  const handleDownloadSingle = (item: any) => {
    if (item.isZipPackage && item.zipBase64) {
      const bin = atob(item.zipBase64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      const blob = new Blob([bytes], { type: 'application/zip' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = item.zipFilename || item.fileName || 'wireguard_bundle.zip';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 15000);
      return;
    }
    const blob = new Blob([item.configText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = item.fileName || 'dns_config.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 15000);
  };

  const filteredItems = generatedResults?.items.filter((it) => {
    if (activeTabPreview === 'ALL') return true;
    if (activeTabPreview === 'WIREGUARD') return it.serviceType === 'WireGuard';
    if (activeTabPreview === 'DNS') return it.serviceType === 'StandaloneDNS';
    return true;
  }) || [];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden text-slate-100">
        {/* Modal Header */}
        <div className="bg-slate-950 px-6 py-4 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-cyan-500 to-emerald-500 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                ژنراتور هوشمند تولید انبوه و شارژ سرورها
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 font-mono">
                  Reference Engine v2.0
                </span>
              </h2>
              <p className="text-xs text-slate-400">
                بر اساس ساختار فنی فایل مرجع (PrimeGamerHub): WireGuard، DNS مستقل و شارژ همزمان ۱ تا ۱۱ لوکیشن
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 text-slate-400 hover:text-white hover:bg-slate-700 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {/* TWO INDEPENDENT TOP-LEVEL SECTIONS (USER REQUIREMENT) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Sliders className="w-4 h-4 text-cyan-400" />
                ۱. انتخاب بخش هدف ژنراتور (کاملاً مستقل از یکدیگر):
              </label>
              <span className="text-[11px] text-slate-400">تفکیک قطعی خرید اشتراک و تست رایگان</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-1.5 bg-slate-950/80 rounded-2xl border border-slate-800">
              {/* Tab 1: Paid Subscription */}
              <button
                type="button"
                onClick={() => setTargetCategory('SUBSCRIPTION')}
                className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between ${
                  targetCategory === 'SUBSCRIPTION'
                    ? 'bg-gradient-to-r from-blue-900/60 to-indigo-900/60 border-blue-500 ring-2 ring-blue-500/30 text-white shadow-lg shadow-blue-900/20'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-400"></span>
                    <span className="text-xs font-bold text-white">🛍️ خرید اشتراک (موجودی عادی)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    ژنراتور WireGuard و DNS برای فروشگاه
                  </p>
                </div>
                <Shield className="w-5 h-5 text-blue-400 shrink-0 ml-2" />
              </button>

              {/* Tab 2: Dedicated Premium Pool */}
              <button
                type="button"
                onClick={() => setTargetCategory('PREMIUM')}
                className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between ${
                  targetCategory === 'PREMIUM'
                    ? 'bg-gradient-to-r from-amber-900/60 to-orange-900/50 border-amber-500 ring-2 ring-amber-500/30 text-white shadow-lg shadow-amber-900/20'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
                    <span className="text-xs font-bold text-white">💎 مخزن اختصاصی Premium</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    مخزن کاملاً مجزای WireGuard ویژه + DNS هدیه
                  </p>
                </div>
                <Sparkles className="w-5 h-5 text-amber-300 shrink-0 ml-2" />
              </button>

              {/* Tab 3: Free Test */}
              <button
                type="button"
                onClick={() => setTargetCategory('FREE_TEST')}
                className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer flex items-center justify-between ${
                  targetCategory === 'FREE_TEST'
                    ? 'bg-gradient-to-r from-purple-900/60 to-pink-900/60 border-purple-500 ring-2 ring-purple-500/30 text-white shadow-lg shadow-purple-900/20'
                    : 'bg-slate-900/50 border-slate-800 text-slate-400 hover:text-slate-200'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-purple-400"></span>
                    <span className="text-xs font-bold text-white">🎁 مخزن تست رایگان ربات</span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    مخزن اختصاصی تست‌های ۳ روزه رایگان
                  </p>
                </div>
                <Gift className="w-5 h-5 text-purple-400 shrink-0 ml-2" />
              </button>
            </div>
          </div>

          {/* SECTION P: DEDICATED PREMIUM POOL */}
          {targetCategory === 'PREMIUM' && (
            <div className="space-y-3 bg-amber-950/20 p-4 rounded-2xl border border-amber-500/30">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-amber-300 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  تولید انبوه اختصاصی مخزن Premium (ویژه):
                </span>
                <span className="text-[10px] bg-amber-500/15 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full font-bold">
                  دو مخزن کاملاً مستقل از عادی + DNS هدیه
                </span>
              </div>
              {(() => {
                const premProd = products.find((p) => p.id === 'srv_premium');
                const premDedPrice = premProd?.plans?.find((pl) => pl.id === 'prem_dedicated' || pl.id === 'wg_unlimited')?.priceToman ?? premProd?.priceToman ?? 790000;
                const premStdPrice = premProd?.plans?.find((pl) => pl.id === 'prem_standard' || pl.id === 'wg_unlimited_standard')?.priceToman ?? 590000;
                const isStdSelected = targetPlanId === 'prem_standard' || targetPlanId === 'wg_unlimited_standard';
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <button
                      type="button"
                      onClick={() => setTargetPlanId('prem_dedicated')}
                      className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                        !isStdSelected
                          ? 'bg-amber-900/40 border-amber-400 ring-2 ring-amber-400/30 text-white'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>💎 Premium نامحدود اختصاصی</span>
                        <span className="text-amber-300 font-mono">{premDedPrice.toLocaleString('fa-IR')} تومان</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        مخزن اختصاصی پکیج {premDedPrice.toLocaleString('fa-IR')} تومانی + DNS هدیه
                      </p>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTargetPlanId('prem_standard')}
                      className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                        isStdSelected
                          ? 'bg-orange-900/40 border-orange-400 ring-2 ring-orange-400/30 text-white'
                          : 'bg-slate-900/60 border-slate-800 text-slate-300 hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-bold">
                        <span>⚡ Premium نامحدود معمولی</span>
                        <span className="text-orange-300 font-mono">{premStdPrice.toLocaleString('fa-IR')} تومان</span>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">
                        مخزن مستقل پکیج {premStdPrice.toLocaleString('fa-IR')} تومانی + DNS هدیه
                      </p>
                    </button>
                  </div>
                );
              })()}
            </div>
          )}

          {/* SECTION A: PAID SUBSCRIPTION GENERATOR */}
          {targetCategory === 'SUBSCRIPTION' && (
            <div className="space-y-3 bg-slate-950/40 p-4 rounded-2xl border border-blue-500/20">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-blue-300 flex items-center gap-2">
                  <Shield className="w-4 h-4 text-blue-400" />
                  حالت‌های تولید اشتراک پولی:
                </span>
                <span className="text-[10px] bg-blue-500/10 text-blue-400 border border-blue-500/20 px-2 py-0.5 rounded-full">
                  تحویل مستقیم به خریداران
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Switch 1: WireGuard */}
                <button
                  type="button"
                  onClick={() => setMode('WIREGUARD_ONLY')}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                    mode === 'WIREGUARD_ONLY'
                      ? 'bg-emerald-950/40 border-emerald-500 ring-2 ring-emerald-500/30'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">⚡ فقط WireGuard</span>
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    تولید کانفیگ استاندارد اینترفیس و پیر، MTU و کلیدها
                  </p>
                </button>

                {/* Switch 2: Standalone DNS */}
                <button
                  type="button"
                  onClick={() => setMode('DNS_ONLY')}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                    mode === 'DNS_ONLY'
                      ? 'bg-cyan-950/40 border-cyan-500 ring-2 ring-cyan-500/30'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">🌍 فقط DNS مستقل</span>
                    <span className="w-2 h-2 rounded-full bg-cyan-400"></span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    استخرهای دی‌ان‌اس گیمینگ IPv4/IPv6 رفع تحریم
                  </p>
                </button>

                {/* Switch 3: Dual-Service Simultaneous */}
                <button
                  type="button"
                  onClick={() => setMode('DUAL_SERVICE')}
                  className={`p-3 rounded-xl border text-right transition-all cursor-pointer ${
                    mode === 'DUAL_SERVICE'
                      ? 'bg-indigo-950/50 border-indigo-500 ring-2 ring-indigo-500/30'
                      : 'bg-slate-900/60 border-slate-800 hover:bg-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs font-bold text-white">🚀 تولید همزمان هر دو</span>
                    <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                  </div>
                  <p className="text-[10px] text-slate-400">
                    شارژ همزمان WireGuard و DNS برای کلیه سرورها
                  </p>
                </button>
              </div>

              {mode !== 'DNS_ONLY' && (
                <div className="pt-2 space-y-2">
                  <span className="text-[11px] font-bold text-slate-300 block">
                    انتخاب سرویس و مخزن هدف برای کانفیگ‌های WireGuard:
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                    {(() => {
                      const wgProd = products.find((p) => p.id === 'srv_wireguard');
                      const wgDedPrice = wgProd?.plans?.find((pl) => pl.id === 'wg_unlimited')?.priceToman ?? wgProd?.priceToman ?? 714890;
                      const wgStdPrice = wgProd?.plans?.find((pl) => pl.id === 'wg_unlimited_standard')?.priceToman ?? 543860;
                      return (
                        <>
                          <button
                            type="button"
                            onClick={() => { setTargetServiceId('srv_wireguard'); setTargetPlanId('wg_unlimited'); }}
                            className={`p-2.5 rounded-xl border text-right text-[11px] transition-all cursor-pointer ${
                              targetServiceId === 'srv_wireguard' && targetPlanId !== 'wg_unlimited_standard'
                                ? 'bg-cyan-950/60 border-cyan-400 text-cyan-200 font-bold'
                                : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            ⚡ WireGuard نامحدود (اختصاصی {Math.round(wgDedPrice / 1000).toLocaleString('fa-IR')}ت)
                          </button>
                          <button
                            type="button"
                            onClick={() => { setTargetServiceId('srv_wireguard'); setTargetPlanId('wg_unlimited_standard'); }}
                            className={`p-2.5 rounded-xl border text-right text-[11px] transition-all cursor-pointer ${
                              targetServiceId === 'srv_wireguard' && targetPlanId === 'wg_unlimited_standard'
                                ? 'bg-sky-950/60 border-sky-400 text-sky-200 font-bold'
                                : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                            }`}
                          >
                            ⚡ WireGuard نامحدود (معمولی {Math.round(wgStdPrice / 1000).toLocaleString('fa-IR')}ت)
                          </button>
                        </>
                      );
                    })()}
                    <button
                      type="button"
                      onClick={() => { setTargetServiceId('srv_wireguard_volume'); setTargetPlanId('wgv_dedicated'); }}
                      className={`p-2.5 rounded-xl border text-right text-[11px] transition-all cursor-pointer ${
                        targetServiceId === 'srv_wireguard_volume'
                          ? 'bg-teal-950/60 border-teal-400 text-teal-200 font-bold'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      💎 WireGuard حجمی (پنل اختصاصی)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setTargetServiceId('srv_amneziawg'); setTargetPlanId('awg_unlimited'); }}
                      className={`p-2.5 rounded-xl border text-right text-[11px] transition-all cursor-pointer ${
                        targetServiceId === 'srv_amneziawg'
                          ? 'bg-emerald-950/60 border-emerald-400 text-emerald-200 font-bold'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      🛡️ AmneziaWG (ضد فیلتر)
                    </button>
                    <button
                      type="button"
                      onClick={() => { setTargetServiceId('srv_wg_dns'); setTargetPlanId('wgdns_dedicated'); }}
                      className={`p-2.5 rounded-xl border text-right text-[11px] transition-all cursor-pointer ${
                        targetServiceId === 'srv_wg_dns'
                          ? 'bg-indigo-950/60 border-indigo-400 text-indigo-200 font-bold'
                          : 'bg-slate-900/70 border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      🎮 wiregurd (WireGuard + DNS)
                    </button>
                  </div>
                </div>
              )}

              <div className="text-[11px] text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800/80 leading-relaxed">
                ℹ️ <b>تضمین استقلال:</b> کانفیگ‌های تولیدشده در این بخش مستقیماً در مخزن فروش اشتراک‌های پولی انتخاب‌شده قرار گرفته و برای سفارش‌های خریداران استفاده می‌شوند.
              </div>
            </div>
          )}

          {/* SECTION B: FREE TEST GENERATOR & INDEPENDENT SWITCH */}
          {targetCategory === 'FREE_TEST' && (
            <div className="space-y-4 bg-slate-950/40 p-4 rounded-2xl border border-purple-500/30">
              {/* Independent Switch for Free Test */}
              <div className="flex items-center justify-between bg-slate-900 p-3.5 rounded-xl border border-slate-800">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <Gift className="w-4 h-4 text-purple-400" />
                    <span className="text-xs font-bold text-white">سوئیچ اختصاصی مخزن تست رایگان:</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${
                      isFreeTestSwitchActive
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    }`}>
                      {isFreeTestSwitchActive ? 'فعال 🟢' : 'غیرفعال 🔒'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400">
                    امکان شارژ مجزا و ارائه تست رایگان ۳ روزه به کاربران ربات تلگرام
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setIsFreeTestSwitchActive(!isFreeTestSwitchActive)}
                  className="cursor-pointer transition-transform active:scale-95"
                >
                  {isFreeTestSwitchActive ? (
                    <ToggleRight className="w-8 h-8 text-emerald-400" />
                  ) : (
                    <ToggleLeft className="w-8 h-8 text-slate-600" />
                  )}
                </button>
              </div>

              {/* Two Options: WireGuard & DNS */}
              {isFreeTestSwitchActive ? (
                <div className="space-y-3">
                  <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                    <span>انتخاب نوع تست جهت شارژ در مخزن ربات:</span>
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {/* Option 1: WireGuard Test */}
                    <button
                      type="button"
                      onClick={() => setFreeTestOption('wg')}
                      className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                        freeTestOption === 'wg'
                          ? 'bg-blue-950/40 border-blue-500 ring-2 ring-blue-500/30 text-white shadow-md'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-white">⚡ تست رایگان WireGuard</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-300 font-mono">بسته .zip</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        تولید بسته فایل ZIP (شامل ۵ تا ۶ کانفیگ مستقل و غیرتکراری) و تحویل خودکار به شکل Document تلگرام
                      </p>
                    </button>

                    {/* Option 2: DNS Test */}
                    <button
                      type="button"
                      onClick={() => setFreeTestOption('dns')}
                      className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                        freeTestOption === 'dns'
                          ? 'bg-cyan-950/40 border-cyan-500 ring-2 ring-cyan-500/30 text-white shadow-md'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-white">🌍 تست رایگان DNS</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono">متن IPv4/IPv6</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        تولید پکیج‌های DNS تست گیمینگ بدون نیاز به نرم‌افزار وی‌پی‌ان
                      </p>
                    </button>

                    {/* Option 3: Both Simultaneously */}
                    <button
                      type="button"
                      onClick={() => setFreeTestOption('both')}
                      className={`p-3.5 rounded-xl border text-right transition-all cursor-pointer ${
                        freeTestOption === 'both'
                          ? 'bg-purple-950/40 border-purple-500 ring-2 ring-purple-500/30 text-white shadow-md'
                          : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span className="text-xs font-bold text-white">🚀 شارژ هر دو تست همزمان</span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-500/20 text-purple-300 font-mono">WG + DNS</span>
                      </div>
                      <p className="text-[10px] text-slate-400 leading-relaxed">
                        تزریق همزمان کانفیگ‌های تست وایرگارد و دی‌ان‌اس به مخزن ربات
                      </p>
                    </button>
                  </div>

                  <div className="text-[11px] text-purple-300 bg-purple-950/30 p-2.5 rounded-xl border border-purple-800/40 leading-relaxed">
                    🛡️ <b>جداسازی کامل مخزن:</b> تست‌های رایگان هیچ وابستگی به موجودی، سفارش‌ها یا خرید اشتراک گیمینگ ندارند و در فیلد اختصاصی <code>isFreeTest: true</code> ذخیره می‌شوند تا به هیچ وجه با کانفیگ‌های پولی تداخل پیدا نکنند.
                  </div>
                </div>
              ) : (
                <div className="text-xs text-amber-300 bg-amber-950/30 p-3 rounded-xl border border-amber-800/40">
                  ⚠️ سوئیچ تست رایگان غیرفعال است. با روشن کردن آن، امکان شارژ اختصاصی کانفیگ‌های تست رایگان برای ربات فراهم می‌شود.
                </div>
              )}
            </div>
          )}

          {/* STEP 2: Server / Location Selection */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Server className="w-4 h-4 text-amber-400" />
                ۲. انتخاب لوکیشن سرور جهت شارژ:
              </label>
              <span className="text-[11px] text-emerald-400 font-bold">
                {selectedServerId === 'all'
                  ? `⚡ تمام ${activeServers.length} لوکیشن همزمان انتخاب شدند`
                  : `۱ سرور اختصاصی انتخاب شد`}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2">
              {/* Option: All Servers */}
              <button
                type="button"
                onClick={() => setSelectedServerId('all')}
                className={`p-2.5 rounded-xl text-center border text-xs font-bold transition-all cursor-pointer col-span-2 sm:col-span-2 ${
                  selectedServerId === 'all'
                    ? 'bg-gradient-to-r from-cyan-600 to-indigo-600 border-cyan-400 text-white shadow-lg shadow-cyan-600/20'
                    : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:bg-slate-800'
                }`}
              >
                🌍 همه سرورها همزمان ({activeServers.length} لوکیشن)
              </button>

              {/* 11 Reference Servers */}
              {activeServers.map((srv) => (
                <button
                  key={srv.id}
                  type="button"
                  onClick={() => setSelectedServerId(srv.id)}
                  className={`p-2 rounded-xl text-center border text-xs font-medium transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                    selectedServerId === srv.id
                      ? 'bg-amber-500/20 border-amber-400 text-amber-200 ring-1 ring-amber-400'
                      : 'bg-slate-800/50 border-slate-700/60 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  <span className="text-sm">{srv.flag}</span>
                  <span className="truncate">{srv.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* STEP 3: Quantity, ZIP Package Size & Distribution */}
          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-300 flex items-center gap-2">
                <Zap className="w-4 h-4 text-emerald-400" />
                {isWireGuardGeneration
                  ? '۳. تعداد بسته‌های ZIP WireGuard درخواستی:'
                  : '۳. تعداد کانفیگ درخواستی:'}
              </label>

              {selectedServerId === 'all' && (
                <div className="flex items-center gap-2 bg-slate-900 p-1 rounded-xl border border-slate-800 text-[11px]">
                  <button
                    type="button"
                    onClick={() => setDistribution('total_distributed')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      distribution === 'total_distributed'
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    مجموعاً {quantity} {isWireGuardGeneration ? 'بسته' : 'عدد'} (تقسیم بین لوکیشن‌ها)
                  </button>
                  <button
                    type="button"
                    onClick={() => setDistribution('per_server')}
                    className={`px-3 py-1 rounded-lg transition-colors cursor-pointer ${
                      distribution === 'per_server'
                        ? 'bg-indigo-600 text-white font-bold'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {quantity} {isWireGuardGeneration ? 'بسته' : 'عدد'} به ازای هر لوکیشن ({quantity * activeServers.length})
                  </button>
                </div>
              )}
            </div>

            {isWireGuardGeneration && (
              <div className="p-3 rounded-xl bg-amber-950/20 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="space-y-0.5">
                  <span className="text-xs font-bold text-amber-300 flex items-center gap-1.5">
                    <Archive className="w-4 h-4" />
                    تعداد کانفیگ مستقل داخل هر بسته ZIP:
                  </span>
                  <p className="text-[10px] text-slate-400">
                    تولید تک‌کانفیگ کاملاً حذف شده؛ در هر فایل ZIP دقیقاً ۵ یا ۶ کانفیگ WireGuard متفاوت و غیرتکراری قرار می‌گیرد.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfigsPerZip(5)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      configsPerZip === 5
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    ۵ کانفیگ در هر ZIP (پیش‌فرض)
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfigsPerZip(6)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition cursor-pointer ${
                      configsPerZip === 6
                        ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                        : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white'
                    }`}
                  >
                    ۶ کانفیگ در هر ZIP
                  </button>
                </div>
              </div>
            )}

            {/* Quick Presets */}
            <div className="flex flex-wrap items-center gap-2">
              {[10, 50, 100, 500, 1000].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setQuantity(num)}
                  className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    quantity === num
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : 'bg-slate-900 border-slate-700 text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {num} {isWireGuardGeneration ? 'بسته ZIP' : 'کانفیگ'}
                </button>
              ))}

              <div className="flex items-center gap-2 mr-auto">
                <span className="text-xs text-slate-400">تعداد دلخواه (بدون محدودیت):</span>
                <input
                  type="number"
                  min="1"
                  value={quantity}
                  onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value, 10) || 1))}
                  className="w-28 bg-slate-900 border border-slate-700 rounded-xl px-2.5 py-1 text-xs text-white text-center focus:outline-none focus:border-cyan-400 tabular-nums"
                />
              </div>
            </div>

            {/* Summary preview badge */}
            <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800/80 flex items-center justify-between text-xs">
              <span className="text-slate-400">برآورد خروجی تولید:</span>
              <span className="text-emerald-400 font-bold tabular-nums">
                {estimatedCount} {isWireGuardGeneration ? `رکورد (هر بسته WireGuard با ${configsPerZip} کانفیگ داخل ZIP)` : 'رکورد کانفیگ فنی معتبر'}
              </span>
            </div>
          </div>

          {/* STEP 4: Custom WireGuard DNS Override + Technical Parameters */}
          {isWireGuardGeneration && (
            <div className={`p-4 rounded-2xl border transition-all space-y-3 ${
              useCustomDns
                ? 'bg-gradient-to-br from-cyan-950/50 via-slate-950 to-indigo-950/40 border-cyan-500/60 shadow-lg shadow-cyan-950/30'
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
                      {useCustomDns ? 'فعال — اعمال روی تمام بسته‌های ZIP' : 'غیرفعال — استفاده از DNS پیش‌فرض ژنراتور'}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">
                    در صورت فعال‌سازی، IP سرور DNS واردشده مستقیماً در بخش <code className="text-cyan-300 font-mono">DNS = ...</code> تمام کانفیگ‌های داخل بسته‌های <code className="text-cyan-300 font-mono">.zip</code> قرار می‌گیرد.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    const next = !useCustomDns;
                    setUseCustomDns(next);
                    setCustomDnsError('');
                  }}
                  className="flex items-center gap-2 shrink-0 cursor-pointer"
                >
                  {useCustomDns ? (
                    <ToggleRight className="w-9 h-9 text-cyan-400" />
                  ) : (
                    <ToggleLeft className="w-9 h-9 text-slate-600" />
                  )}
                </button>
              </div>

              {useCustomDns && (
                <div className="pt-2 border-t border-cyan-500/20 space-y-2.5">
                  <div className="flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center">
                    <div className="flex-1">
                      <label className="block text-[11px] font-semibold text-cyan-200 mb-1">
                        آی‌پی سرور DNS دلخواه (تکی یا چندتایی با کاما):
                      </label>
                      <input
                        type="text"
                        dir="ltr"
                        value={customDnsInput}
                        onChange={(e) => {
                          setCustomDnsInput(e.target.value);
                          if (customDnsError) setCustomDnsError('');
                        }}
                        placeholder="مثال: 1.1.1.1 یا 1.1.1.1, 8.8.8.8 یا 78.157.42.100"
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
                          <span>پیش‌نمایش داخل بسته‌های <span className="font-mono">.zip</span>:</span>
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

          <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-3">
            <div className="text-xs font-bold text-slate-300 flex items-center gap-2 mb-2">
              <Sliders className="w-4 h-4 text-cyan-400" />
              ۴. پارامترهای تکمیلی و سوئیچ‌های فنی فایل مرجع:
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
              {/* Toggle Iran Secondary IP */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                <span className="text-slate-300">آی‌پی کمکی ایران (DNS Secondary)</span>
                <input
                  type="checkbox"
                  checked={showIranIps}
                  onChange={(e) => setShowIranIps(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 focus:ring-0 cursor-pointer"
                />
              </label>

              {/* Toggle Foreign IP */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                <span className="text-slate-300">استخر DNS جهانی (Cloudflare / Google)</span>
                <input
                  type="checkbox"
                  checked={showForeignIpDns}
                  onChange={(e) => setShowForeignIpDns(e.target.checked)}
                  className="w-4 h-4 rounded text-cyan-500 focus:ring-0 cursor-pointer"
                />
              </label>

              {/* Toggle Exact Host IP */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-slate-900 border border-slate-800 cursor-pointer">
                <span className="text-slate-300">تولید آی‌پی دقیق هاست (Exact IP)</span>
                <input
                  type="checkbox"
                  checked={useExactIp}
                  onChange={(e) => setUseExactIp(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-500 focus:ring-0 cursor-pointer"
                />
              </label>

              {/* Operator Select */}
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">اپراتور هدف:</span>
                <select
                  value={operator}
                  onChange={(e) => setOperator(e.target.value)}
                  className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-2 py-1 text-xs focus:outline-none"
                >
                  <option value="default">پیش‌فرض (همه)</option>
                  <option value="mci">همراه اول</option>
                  <option value="irancell">ایرانسل</option>
                  <option value="rightel">رایتل</option>
                </select>
              </div>

              {/* MTU Select */}
              <div className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center justify-between">
                <span className="text-slate-300">مقدار MTU:</span>
                <select
                  value={mtu}
                  onChange={(e) => setMtu(e.target.value)}
                  className="bg-slate-800 text-slate-200 border border-slate-700 rounded-lg px-2 py-1 text-xs focus:outline-none"
                >
                  <option value="random">تصادفی (1280, 1380, 1420)</option>
                  <option value="1280">1280 (بهینه موبایل)</option>
                  <option value="1380">1380 (بهینه کنسول)</option>
                  <option value="1420">1420 (بهینه فیبر/ADSL)</option>
                </select>
              </div>

              {/* Auto Charge Inventory Toggle */}
              <label className="flex items-center justify-between p-2.5 rounded-xl bg-emerald-950/30 border border-emerald-500/40 cursor-pointer">
                <span className="text-emerald-300 font-bold">شارژ خودکار مخزن دیتابیس</span>
                <input
                  type="checkbox"
                  checked={autoCharge}
                  onChange={(e) => setAutoCharge(e.target.checked)}
                  className="w-4 h-4 rounded text-emerald-500 focus:ring-0 cursor-pointer"
                />
              </label>
            </div>

            {/* WireGuard ZIP Naming Customizer & Preview */}
            <div className="mt-3 p-3.5 rounded-xl bg-slate-900/90 border border-indigo-900/40 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                  <span>🏷️ الگوی نامگذاری بسته‌های ZIP ({configsPerZip} کانفیگ مستقل در هر بسته):</span>
                </span>
                <span className="text-[10px] text-emerald-400 bg-emerald-950/50 px-2.5 py-0.5 rounded-full border border-emerald-800/40 font-medium">
                  بدون کلمه WireGuard + حفظ پسوند کشورها
                </span>
              </div>

              {/* Style Selector (Underscore vs Joined) */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-400">فرمت اتصال کلمات:</span>
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
                  <button
                    type="button"
                    onClick={() => setNamingStyle('underscore')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                      namingStyle === 'underscore'
                        ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    با خط فاصله زیرین (_) (مثال: LastCircle_DE_1)
                  </button>
                  <button
                    type="button"
                    onClick={() => setNamingStyle('joined')}
                    className={`px-3 py-1 rounded-lg text-xs font-mono transition-all cursor-pointer ${
                      namingStyle === 'joined'
                        ? 'bg-indigo-600 text-white font-bold shadow-md shadow-indigo-600/30'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    کاملاً چسبیده (مثال: LastCircleDE1)
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    نام اختصاصی یا پیشوند دلخواه (اختیاری):
                  </label>
                  <input
                    type="text"
                    placeholder="پیش‌فرض: تنوع خودکار (LastCircle, LastPing, CircleNet, CirclePing, ...)"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-indigo-400"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-400 mb-1">
                    پیش‌نمایش نام‌های نمونه:
                  </label>
                  <div className="flex flex-wrap gap-1.5 font-mono text-[11px]" dir="ltr">
                    {namingStyle === 'underscore' ? (
                      <>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-indigo-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}_DE_1.zip` : 'LastCircle_DE_1.zip'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-emerald-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}_TR_2.zip` : 'LastPing_TR_2.zip'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}_IN_3.zip` : 'CirclePing_IN_3.zip'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}_NL_4.zip` : 'CircleNet_NL_4.zip'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-indigo-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}DE1.zip` : 'LastCircleDE1.zip'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-emerald-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}TR2.zip` : 'LastPingTR2.zip'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-cyan-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}IN3.zip` : 'CirclePingIN3.zip'}
                        </span>
                        <span className="px-2 py-0.5 rounded bg-slate-950 text-amber-300 border border-slate-800">
                          {customName.trim() ? `${customName.trim()}NL4.zip` : 'CircleNetNL4.zip'}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed">
                اسامی با تنوع برند (LastCircle، LastPing، CirclePing، CircleNet، LastPro، KingPing، TurboCircle، CircleGamer و...) چرخیده و پسوندهای رسمی کشور سرور (DE، TR، IN، NL، FI، FR، AE و...) به انتهای نام متصل می‌شوند.
              </p>
            </div>
          </div>

          {/* Action Button: Generate & Charge */}
          <div className="pt-2">
            <button
              type="button"
              disabled={isGenerating || (targetCategory === 'FREE_TEST' && !isFreeTestSwitchActive)}
              onClick={handleExecuteGeneration}
              className={`w-full py-4 rounded-2xl font-bold text-sm shadow-xl flex items-center justify-center gap-2 transition-all cursor-pointer ${
                isGenerating || (targetCategory === 'FREE_TEST' && !isFreeTestSwitchActive)
                  ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                  : targetCategory === 'FREE_TEST'
                    ? 'bg-gradient-to-r from-purple-600 via-pink-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-600/25 active:scale-[0.99]'
                    : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 text-white shadow-emerald-600/25 active:scale-[0.99]'
              }`}
            >
              {isGenerating ? (
                <>
                  <RefreshCw className="w-5 h-5 animate-spin" />
                  <span>در حال تولید و شارژ مخزن دیتابیس...</span>
                </>
              ) : targetCategory === 'FREE_TEST' ? (
                <>
                  <Gift className="w-5 h-5" />
                  <span>تولید و شارژ مخزن تست رایگان ربات ({estimatedCount} تست) 🎁</span>
                </>
              ) : (
                <>
                  <Zap className="w-5 h-5" />
                  <span>تولید و شارژ موجودی اشتراک‌های پولی ({estimatedCount} کانفیگ) ⚡</span>
                </>
              )}
            </button>

            {statusMessage && (
              <div
                className={`mt-3 p-3 rounded-xl text-xs flex items-center gap-2 ${
                  statusMessage.includes('موفقیت')
                    ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border border-rose-500/30 text-rose-300'
                }`}
              >
                {statusMessage.includes('موفقیت') ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{statusMessage}</span>
              </div>
            )}
          </div>

          {/* RESULTS & PREVIEW AREA */}
          {generatedResults && generatedResults.items && generatedResults.items.length > 0 && (
            <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <div className="flex items-center gap-2">
                  <FileCode className="w-5 h-5 text-cyan-400" />
                  <h3 className="text-sm font-bold text-white">
                    نتایج تولیدشده ({generatedResults.totalGenerated} کانفیگ):
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs flex-wrap">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-mono">
                      WG: {generatedResults.wireguardCount}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-300 font-mono">
                      DNS: {generatedResults.dnsCount}
                    </span>
                    {generatedResults.customDnsApplied && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-500/20 text-indigo-200 border border-indigo-500/40 font-mono" dir="ltr">
                        Custom DNS: {generatedResults.customDnsApplied}
                      </span>
                    )}
                  </div>
                </div>

                {/* Batch Export Buttons (DNS text export + WG ZIP count notice) */}
                <div className="flex items-center gap-2 flex-wrap">
                  {generatedResults.wireguardCount > 0 && (
                    <span className="px-3 py-1.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-200 text-xs font-bold flex items-center gap-1.5">
                      <Archive className="w-3.5 h-3.5 text-amber-400" />
                      <span>{generatedResults.wireguardCount} بسته ZIP آماده تحویل</span>
                    </span>
                  )}
                  {generatedResults.dnsCount > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={handleCopyAll}
                        className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                      >
                        {copiedAll ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedAll ? 'DNSها کپی شد!' : 'کپی یکجا DNS'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDownloadAllAsFile}
                        className="px-3 py-1.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md shadow-cyan-600/20 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>دانلود همه DNS (.txt)</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {/* Filter Tabs for Preview */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setActiveTabPreview('ALL')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    activeTabPreview === 'ALL'
                      ? 'bg-slate-700 text-white'
                      : 'text-slate-400 hover:text-white bg-slate-900'
                  }`}
                >
                  همه ({generatedResults.items.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTabPreview('WIREGUARD')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    activeTabPreview === 'WIREGUARD'
                      ? 'bg-emerald-600 text-white'
                      : 'text-slate-400 hover:text-white bg-slate-900'
                  }`}
                >
                  بسته‌های ZIP WireGuard ({generatedResults.wireguardCount})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTabPreview('DNS')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    activeTabPreview === 'DNS'
                      ? 'bg-cyan-600 text-white'
                      : 'text-slate-400 hover:text-white bg-slate-900'
                  }`}
                >
                  فقط DNS ({generatedResults.dnsCount})
                </button>
              </div>

              {/* Items List */}
              <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
                {filteredItems.slice(0, 50).map((item, idx) => {
                  const isWgZipItem = item.isZipPackage || item.serviceType === 'WireGuard';
                  return (
                    <div
                      key={item.id || idx}
                      className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs space-y-2 hover:border-slate-700 transition-colors"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base">{item.serverFlag}</span>
                          <span className="font-bold text-white">{item.serverName}</span>
                          <span
                            className={`px-2 py-0.5 rounded-md text-[10px] font-mono ${
                              isWgZipItem
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                : 'bg-cyan-500/20 text-cyan-300'
                            }`}
                          >
                            {isWgZipItem ? `ZIP (${item.innerConfigsCount || 5} کانفیگ)` : item.serviceType}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono" dir="ltr">
                            {item.zipFilename || item.fileName}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {isWgZipItem ? (
                            item.zipBase64 && (
                              <button
                                type="button"
                                onClick={() => handleDownloadSingle(item)}
                                title="دانلود بسته ZIP"
                                className="px-2.5 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 text-amber-200 border border-amber-500/30 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                                <span>دانلود ZIP</span>
                              </button>
                            )
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleCopySingle(item.configText, item.id)}
                                title="کپی رکورد DNS"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                              >
                                {copiedId === item.id ? (
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDownloadSingle(item)}
                                title="دانلود فایل متنی DNS"
                                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      <pre className="p-2.5 rounded-lg bg-black/60 text-slate-300 font-mono text-[11px] overflow-x-auto whitespace-pre-wrap max-h-32 leading-relaxed border border-slate-800/60" dir="ltr">
                        {item.configText}
                      </pre>
                    </div>
                  );
                })}
              </div>

              {filteredItems.length > 50 && (
                <p className="text-[11px] text-slate-500 text-center">
                  نمایش ۵۰ مورد اول. برای دسترسی به همه {filteredItems.length} کانفیگ از دکمه «دانلود همه» استفاده فرمایید.
                </p>
              )}
            </div>
          )}
        </div>

        {/* Modal Footer */}
        <div className="bg-slate-950 px-6 py-3 border-t border-slate-800 flex items-center justify-between">
          <span className="text-xs text-slate-400">
            سازگار با ۱۱ سرور بین‌المللی و ذخیره‌سازی دائمی در دیتابیس
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold transition-colors cursor-pointer"
          >
            بستن
          </button>
        </div>
      </div>
    </div>
  );
};
