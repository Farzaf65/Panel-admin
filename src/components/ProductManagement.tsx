import React, { useState, useEffect, useRef } from 'react';
import {
  Package,
  PlusCircle,
  Eye,
  EyeOff,
  Power,
  Edit2,
  Trash2,
  CheckCircle,
  Clock,
  Lock,
  AlertTriangle,
  Info,
  Server,
  Globe,
  Shield,
  Zap,
  Radio,
  SlidersHorizontal,
  Check,
  Plug,
  Link2,
  KeyRound,
  Copy,
  RefreshCw,
  CheckCircle2,
  Send,
  ToggleLeft,
  ToggleRight,
  Database,
  Save,
  Sparkles,
  ArrowUp,
  ArrowDown,
  ArrowUpDown,
  TicketPercent,
  Megaphone,
  Percent,
  RotateCcw
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { formatCurrency } from '../utils/currency';
import { ServiceStatus, Product, ProductPlan, ServiceType, ServerItem, FreeTestServiceKey, BotSwitchItem } from '../types';
import { SendDiscountModal } from './SendDiscountModal';

interface OpenVpnSubListEntry {
  userId: string;
  telegramId: number;
  customerName: string;
  customerUsername?: string;
  customerPhone?: string;
  isFreeTest?: boolean;
  isPremiumGift?: boolean;
  subscription: {
    id: string;
    serviceName: string;
    planName?: string;
    trafficTotalGB?: number;
    trafficTotalMB?: number;
    trafficUsedGB?: number;
    isUnlimited?: boolean;
    durationDays?: number;
    expiresAt?: string;
    gasslightUsername?: string;
    status?: string;
    createdAt?: string;
  };
}

export const ProductManagement: React.FC = () => {
  const {
    products,
    addProduct,
    updateProduct,
    deleteProduct,
    setProductStatus,
    adjustServicePrices,
    restoreServicePrices,
    settings,
    toggleProductView,
    toggleStoreOpen,
    currencyDisplay,
    servers,
    addServer,
    updateServer,
    toggleServer,
    deleteServer,
    updateFreeTestOpenVpnConfig,
    getOpenVpnSubscriptions,
    rechargeUserSubscription,
    syncUserSubscription,
    botSwitches,
    addBotSwitch,
    reorderBotSwitches,
    toggleBotSwitch,
    refreshBotSwitches,
    updateFreeTestControls,
    toggleAutoReplenishOnZero,
    markConfigEditingActive
  } = useStore();
  const [autoReplenishSaving, setAutoReplenishSaving] = useState(false);
  const dirtyDraftIdsRef = useRef<Set<string>>(new Set());
  const dirtyInlineIdsRef = useRef<Set<string>>(new Set());

  const [activeTab, setActiveTab] = useState<'services' | 'servers' | 'openvpn_integration'>('services');

  // Percentage price adjustment & exact original-price restore state
  const [priceAdjustScope, setPriceAdjustScope] = useState<'all' | 'selected'>('all');
  const [priceAdjustSelectedIds, setPriceAdjustSelectedIds] = useState<string[]>([]);
  const [priceAdjustMode, setPriceAdjustMode] = useState<'decrease' | 'increase'>('decrease');
  const [priceAdjustPercent, setPriceAdjustPercent] = useState<string>('20');
  const [priceAdjustBusy, setPriceAdjustBusy] = useState(false);
  const [priceAdjustNotice, setPriceAdjustNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // External OpenVPN panel integration state
  const [ovpnEnabled, setOvpnEnabled] = useState(false);
  const [ovpnMode, setOvpnMode] = useState<'gasslight' | 'outbound_api' | 'inbound_webhook' | 'both'>('gasslight');
  const [ovpnPanelUrl, setOvpnPanelUrl] = useState('');
  const [ovpnPanelUsername, setOvpnPanelUsername] = useState('');
  const [ovpnPanelPasswordInput, setOvpnPanelPasswordInput] = useState('');
  const [ovpnHasPanelPassword, setOvpnHasPanelPassword] = useState(false);
  const [ovpnMaskedPanelPassword, setOvpnMaskedPanelPassword] = useState<string | null>(null);
  const [ovpnGasslightProto, setOvpnGasslightProto] = useState<'udp' | 'tcp' | 'both'>('udp');
  const [ovpnApiUrl, setOvpnApiUrl] = useState('');
  const [ovpnHttpMethod, setOvpnHttpMethod] = useState<'POST' | 'GET'>('POST');
  const [ovpnAuthHeaderName, setOvpnAuthHeaderName] = useState('Authorization');
  const [ovpnAuthPrefix, setOvpnAuthPrefix] = useState('Bearer ');
  const [ovpnApiKeyInput, setOvpnApiKeyInput] = useState('');
  const [ovpnHasApiKey, setOvpnHasApiKey] = useState(false);
  const [ovpnMaskedApiKey, setOvpnMaskedApiKey] = useState<string | null>(null);
  const [ovpnHasWebhookSecret, setOvpnHasWebhookSecret] = useState(false);
  const [ovpnMaskedWebhookSecret, setOvpnMaskedWebhookSecret] = useState<string | null>(null);
  const [ovpnFreshWebhookSecret, setOvpnFreshWebhookSecret] = useState<string | null>(null);
  const [ovpnPreferLiveApi, setOvpnPreferLiveApi] = useState(true);
  const [ovpnDefaultServerTag, setOvpnDefaultServerTag] = useState('germany');
  const [ovpnStockCount, setOvpnStockCount] = useState(0);
  const [ovpnWaitingCount, setOvpnWaitingCount] = useState(0);
  const [ovpnLastTestOk, setOvpnLastTestOk] = useState<boolean | null>(null);
  const [ovpnLastTestMessage, setOvpnLastTestMessage] = useState<string | null>(null);
  const [ovpnSaving, setOvpnSaving] = useState(false);
  const [ovpnTesting, setOvpnTesting] = useState(false);
  const [ovpnRotating, setOvpnRotating] = useState(false);
  const [ovpnNotice, setOvpnNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedSnippet, setCopiedSnippet] = useState<string | null>(null);

  const loadOpenVpnIntegration = async (signal?: AbortSignal) => {
    const validSignal = typeof AbortSignal !== 'undefined' && signal instanceof AbortSignal ? signal : undefined;
    const maxAttempts = 3;
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const res = await fetch('/api/integrations/openvpn', {
          ...(validSignal ? { signal: validSignal } : {}),
          cache: 'no-store'
        });
        if (!res.ok) {
          if (attempt < maxAttempts && res.status >= 500) {
            await new Promise((r) => setTimeout(r, 700 * attempt));
            continue;
          }
          return;
        }
        const data = await res.json();
        if (validSignal?.aborted) return;
        const cfg = data.config || {};
        setOvpnEnabled(Boolean(cfg.enabled));
        setOvpnMode(cfg.mode || 'gasslight');
        setOvpnPanelUrl(cfg.panelUrl || '');
        setOvpnPanelUsername(cfg.panelUsername || '');
        setOvpnHasPanelPassword(Boolean(cfg.hasPanelPassword));
        setOvpnMaskedPanelPassword(cfg.maskedPanelPassword || null);
        setOvpnGasslightProto(cfg.gasslightProto === 'tcp' || cfg.gasslightProto === 'both' ? cfg.gasslightProto : 'udp');
        setOvpnApiUrl(cfg.apiUrl || '');
        setOvpnHttpMethod(cfg.httpMethod === 'GET' ? 'GET' : 'POST');
        setOvpnAuthHeaderName(cfg.authHeaderName || 'Authorization');
        setOvpnAuthPrefix(cfg.authPrefix !== undefined ? String(cfg.authPrefix) : 'Bearer ');
        setOvpnHasApiKey(Boolean(cfg.hasApiKey));
        setOvpnMaskedApiKey(cfg.maskedApiKey || null);
        setOvpnHasWebhookSecret(Boolean(cfg.hasWebhookSecret));
        setOvpnMaskedWebhookSecret(cfg.maskedWebhookSecret || null);
        setOvpnPreferLiveApi(cfg.preferLiveApiOverStock !== undefined ? Boolean(cfg.preferLiveApiOverStock) : true);
        setOvpnDefaultServerTag(cfg.defaultServerTag || 'germany');
        setOvpnLastTestOk(cfg.lastTestOk ?? null);
        setOvpnLastTestMessage(cfg.lastTestMessage || null);
        setOvpnStockCount(Number(data.availableStockCount || 0));
        setOvpnWaitingCount(Number(data.waitingOrdersCount || 0));
        return;
      } catch (e: any) {
        if (validSignal?.aborted || e?.name === 'AbortError') return;
        if (attempt < maxAttempts) {
          await new Promise((r) => setTimeout(r, 700 * attempt));
          continue;
        }
        setOvpnNotice((prev) =>
          prev || { type: 'error', text: 'ارتباط موقتاً برقرار نشد؛ لطفاً چند لحظه بعد صفحه را بررسی کنید.' }
        );
      }
    }
  };

  // Quick Name, Price, Volume & Duration Management State (supports all paid services)
  const [quotaTab, setQuotaTab] = useState<string>('srv_openvpn');
  const [quotaNotice, setQuotaNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [serviceDrafts, setServiceDrafts] = useState<
    Record<string, { name: string; buttonText: string; priceToman: number; plans: ProductPlan[] }>
  >({});
  const [freeTestOvpnMB, setFreeTestOvpnMB] = useState<number>(500);
  const [freeTestOvpnUnlimited, setFreeTestOvpnUnlimited] = useState<boolean>(false);
  const [freeTestOvpnDays, setFreeTestOvpnDays] = useState<number>(1);
  const [freeTestOvpnHours, setFreeTestOvpnHours] = useState<number>(3);
  const [savingFreeTestOvpn, setSavingFreeTestOvpn] = useState(false);
  const [inlineCardPrices, setInlineCardPrices] = useState<
    Record<string, { priceToman: number; planPrices: Record<string, number> }>
  >({});
  const [inlineSavedServiceId, setInlineSavedServiceId] = useState<string | null>(null);

  const [ovpnSubsList, setOvpnSubsList] = useState<OpenVpnSubListEntry[]>([]);
  const [loadingOvpnSubs, setLoadingOvpnSubs] = useState(false);
  const [subDrafts, setSubDrafts] = useState<Record<string, { unit: 'GB' | 'MB'; amount: number; isUnlimited: boolean; durationDays: number; resetUsage: boolean }>>({});
  const [savingSubId, setSavingSubId] = useState<string | null>(null);
  const [freeTestSaving, setFreeTestSaving] = useState(false);
  const [buyOrderSaving, setBuyOrderSaving] = useState(false);
  const [orderingNotice, setOrderingNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [editingSwitchId, setEditingSwitchId] = useState<string | null>(null);
  const [editingSwitchText, setEditingSwitchText] = useState<string>('');
  const [showAddBuySwitchForm, setShowAddBuySwitchForm] = useState<boolean>(false);
  const [newBuySwitchText, setNewBuySwitchText] = useState<string>('');
  const [newBuySwitchParentId, setNewBuySwitchParentId] = useState<string>('btn_root_buy');
  const [newBuySwitchServiceId, setNewBuySwitchServiceId] = useState<string>('');
  const [salesDiscountModalOpen, setSalesDiscountModalOpen] = useState(false);
  const [salesDiscountMode, setSalesDiscountMode] = useState<'global' | 'targeted'>('global');
  const [salesDiscountNotice, setSalesDiscountNotice] = useState<string | null>(null);

  useEffect(() => {
    setServiceDrafts((prev) => {
      const next: Record<string, { name: string; buttonText: string; priceToman: number; plans: ProductPlan[] }> = {};
      products
        .filter((p) => p.id !== 'srv_free_test')
        .forEach((srv) => {
          if (dirtyDraftIdsRef.current.has(srv.id) && prev[srv.id]) {
            next[srv.id] = prev[srv.id];
            return;
          }
          const linkedSw = (botSwitches || []).find(
            (sw) => sw.targetServiceId === srv.id && (!sw.parentId || sw.parentId === 'btn_root_buy' || sw.parentId === 'btn_sw_wg_group')
          );
          const filteredPlans = (srv.plans || [])
            .filter((pl) => srv.id !== 'srv_wireguard_volume' || !String(pl.id || '').startsWith('wgv_std'))
            .map((pl) => ({
              id: pl.id,
              name: pl.name,
              priceToman: Number(pl.priceToman || 0),
              durationDays: Number(pl.durationDays || srv.durationDays || 30),
              trafficGB: Number(pl.trafficGB || 0),
              isUnlimited: Boolean(pl.isUnlimited) || Number(pl.trafficGB || 0) <= 0
            }))
            .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0));

          next[srv.id] = {
            name: srv.name,
            buttonText: linkedSw?.buttonText || srv.name,
            priceToman: Number(srv.priceToman || filteredPlans[0]?.priceToman || 0),
            plans: filteredPlans
          };
        });
      return next;
    });
  }, [products, botSwitches]);

  useEffect(() => {
    setInlineCardPrices((prev) => {
      const nextPrices: Record<string, { priceToman: number; planPrices: Record<string, number> }> = {};
      products.forEach((p) => {
        if (dirtyInlineIdsRef.current.has(p.id) && prev[p.id]) {
          nextPrices[p.id] = prev[p.id];
          return;
        }
        const planPrices: Record<string, number> = {};
        (p.plans || []).forEach((pl) => {
          planPrices[pl.id] = Number(pl.priceToman || 0);
        });
        nextPrices[p.id] = {
          priceToman: Number(p.priceToman || 0),
          planPrices
        };
      });
      return nextPrices;
    });
  }, [products]);

  useEffect(() => {
    const ft = settings.freeTestOpenVpnConfig;
    if (ft) {
      setFreeTestOvpnUnlimited(Boolean(ft.isUnlimited));
      setFreeTestOvpnMB(Number(ft.trafficTotalMB || 500));
      setFreeTestOvpnDays(Number(ft.durationDays || 1));
      setFreeTestOvpnHours(Number((ft as any).durationHours || 3));
    }
  }, [settings.freeTestOpenVpnConfig]);

  const loadPurchasedOpenVpnSubs = async () => {
    setLoadingOvpnSubs(true);
    try {
      const list = await getOpenVpnSubscriptions();
      setOvpnSubsList(list);
      const nextDrafts: Record<string, { unit: 'GB' | 'MB'; amount: number; isUnlimited: boolean; durationDays: number; resetUsage: boolean }> = {};
      list.forEach((item) => {
        const s = item.subscription;
        const mb = Number(s.trafficTotalMB || 0);
        const gb = Number(s.trafficTotalGB || 0);
        const useMB = mb > 0 && mb < 1000;
        const remDays = s.expiresAt
          ? Math.max(1, Math.ceil((new Date(s.expiresAt).getTime() - Date.now()) / (24 * 3600 * 1000)))
          : Number(s.durationDays || 30);
        nextDrafts[`${item.userId}:${s.id}`] = {
          unit: useMB ? 'MB' : 'GB',
          amount: useMB ? mb : (gb || Math.round((mb / 1000) * 100) / 100),
          isUnlimited: Boolean(s.isUnlimited),
          durationDays: Number(s.durationDays || remDays || 30),
          resetUsage: false
        };
      });
      setSubDrafts(nextDrafts);
    } finally {
      setLoadingOvpnSubs(false);
    }
  };

  useEffect(() => {
    const controller = new AbortController();
    loadOpenVpnIntegration(controller.signal);
    loadPurchasedOpenVpnSubs();
    return () => {
      controller.abort();
    };
  }, []);

  const handleUpdateDraftPlan = (
    serviceId: string,
    planId: string,
    patch: Partial<ProductPlan>
  ) => {
    dirtyDraftIdsRef.current.add(serviceId);
    markConfigEditingActive();
    setServiceDrafts((prev) => {
      const curr = prev[serviceId];
      if (!curr) return prev;
      return {
        ...prev,
        [serviceId]: {
          ...curr,
          plans: curr.plans.map((pl) => (pl.id === planId ? { ...pl, ...patch } : pl))
        }
      };
    });
  };

  const handleAddDraftPlan = (serviceId: string) => {
    dirtyDraftIdsRef.current.add(serviceId);
    markConfigEditingActive();
    setServiceDrafts((prev) => {
      const curr = prev[serviceId];
      if (!curr) return prev;
      const prefix = serviceId === 'srv_wireguard_volume' ? 'wgv_ded_' : `${serviceId}_plan_`;
      const newPlan: ProductPlan = {
        id: `${prefix}${Date.now().toString(36)}`,
        name: 'تعرفه جدید',
        priceToman: 100000,
        durationDays: 30,
        trafficGB: serviceId === 'srv_wireguard' || serviceId === 'srv_dns' || serviceId === 'srv_wg_dns' ? 0 : 20,
        isUnlimited: serviceId === 'srv_wireguard' || serviceId === 'srv_dns' || serviceId === 'srv_wg_dns' || serviceId === 'srv_amneziawg'
      };
      return {
        ...prev,
        [serviceId]: {
          ...curr,
          plans: [...curr.plans, newPlan]
        }
      };
    });
  };

  const handleRemoveDraftPlan = (serviceId: string, planId: string) => {
    dirtyDraftIdsRef.current.add(serviceId);
    markConfigEditingActive();
    setServiceDrafts((prev) => {
      const curr = prev[serviceId];
      if (!curr) return prev;
      return {
        ...prev,
        [serviceId]: {
          ...curr,
          plans: curr.plans.filter((pl) => pl.id !== planId)
        }
      };
    });
  };

  const handleSaveServiceAndPlans = (serviceId: string) => {
    const srv = products.find((p) => p.id === serviceId);
    const draft = serviceDrafts[serviceId];
    if (!srv || !draft) return;

    dirtyDraftIdsRef.current.delete(serviceId);
    const cleanServiceName = draft.name.trim() || srv.name;
    const cleanButtonText = draft.buttonText.trim();
    const updatedPlans: ProductPlan[] = draft.plans
      .map((pl, idx) => {
        const isUnl = Boolean(pl.isUnlimited);
        const cleanGB = isUnl ? 0 : Math.max(0, Math.round(Number(pl.trafficGB) || 0));
        const cleanDays = Math.min(3650, Math.max(1, Math.round(Number(pl.durationDays) || 30)));
        const cleanPrice = Math.max(0, Math.round(Number(pl.priceToman) || 0));
        const cleanPlanName = String(pl.name || `تعرفه ${idx + 1}`).trim() || `تعرفه ${idx + 1}`;
        return {
          id: pl.id,
          name: cleanPlanName,
          trafficGB: cleanGB,
          isUnlimited: isUnl,
          durationDays: cleanDays,
          priceToman: cleanPrice
        };
      })
      .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0));

    const primaryDur = updatedPlans[0]?.durationDays || srv.durationDays || 30;
    const nextBasePrice =
      updatedPlans.length === 1
        ? updatedPlans[0].priceToman
        : Math.max(0, Math.round(Number(draft.priceToman) || 0)) || updatedPlans[0]?.priceToman || srv.priceToman;

    updateProduct(serviceId, {
      name: cleanServiceName,
      ...(cleanButtonText ? { buttonText: cleanButtonText } : {}),
      plans: updatedPlans,
      durationDays: primaryDur,
      priceToman: nextBasePrice
    });
    setQuotaNotice({
      type: 'success',
      text: `نام، قیمت، حجم و مدت تعرفه‌های «${cleanServiceName}» ذخیره شد و بلافاصله در ربات و فاکتورها اعمال گردید.`
    });
    setTimeout(() => setQuotaNotice(null), 4000);
  };

  const handleSaveFreeTestOpenVpnQuota = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingFreeTestOvpn(true);
    setQuotaNotice(null);
    const clampedHours = Math.min(8760, Math.max(1, Math.round(Number(freeTestOvpnHours) || 3)));
    const res = await updateFreeTestOpenVpnConfig({
      isUnlimited: freeTestOvpnUnlimited,
      trafficTotalMB: freeTestOvpnUnlimited ? 0 : Math.max(1, Math.round(Number(freeTestOvpnMB) || 500)),
      durationHours: clampedHours,
      durationDays: Math.min(3650, Math.max(1, Math.ceil(clampedHours / 24)))
    });
    setSavingFreeTestOvpn(false);
    if (res.success) {
      setQuotaNotice({
        type: 'success',
        text: `تنظیمات تست رایگان OpenVPN (${freeTestOvpnUnlimited ? 'حجم نامحدود' : `${freeTestOvpnMB} مگابایت`} | مدت اعتبار ${clampedHours} ساعت) ذخیره شد و حذف خودکار بر همین اساس اجرا می‌شود.`
      });
    } else {
      setQuotaNotice({ type: 'error', text: res.error || 'خطا در ذخیره تنظیمات تست رایگان OpenVPN' });
    }
  };

  const handleSavePurchasedSubQuota = async (entry: OpenVpnSubListEntry) => {
    const key = `${entry.userId}:${entry.subscription.id}`;
    const draft = subDrafts[key];
    if (!draft) return;
    setSavingSubId(key);
    setQuotaNotice(null);
    const payload = draft.isUnlimited
      ? {
          isUnlimited: true,
          trafficGB: 0,
          trafficTotalMB: 0,
          durationDays: Math.min(3650, Math.max(1, Math.round(Number(draft.durationDays) || 30))),
          resetUsage: draft.resetUsage
        }
      : draft.unit === 'MB'
      ? {
          isUnlimited: false,
          trafficTotalMB: Math.max(1, Math.round(Number(draft.amount) || 200)),
          trafficGB: Math.round(((Math.max(1, Number(draft.amount) || 200)) / 1000) * 10000) / 10000,
          durationDays: Math.min(3650, Math.max(1, Math.round(Number(draft.durationDays) || 1))),
          resetUsage: draft.resetUsage
        }
      : {
          isUnlimited: false,
          trafficGB: Math.max(1, Math.round(Number(draft.amount) || 1)),
          trafficTotalMB: Math.round(Math.max(1, Number(draft.amount) || 1) * 1000),
          durationDays: Math.min(3650, Math.max(1, Math.round(Number(draft.durationDays) || 30))),
          resetUsage: draft.resetUsage
        };

    const res = await rechargeUserSubscription(entry.telegramId || Number(entry.userId), entry.subscription.id, payload);
    setSavingSubId(null);
    if (res.success) {
      await loadPurchasedOpenVpnSubs();
      setQuotaNotice({
        type: 'success',
        text: `حجم و مدت اشتراک OpenVPN کاربر «${entry.customerName}» با موفقیت به‌روزرسانی و در پنل اعمال شد.`
      });
    } else {
      setQuotaNotice({ type: 'error', text: res.error || 'خطا در به‌روزرسانی اشتراک OpenVPN' });
    }
  };

  const handleSyncPurchasedSub = async (entry: OpenVpnSubListEntry) => {
    const key = `${entry.userId}:${entry.subscription.id}`;
    setSavingSubId(key);
    const res = await syncUserSubscription(entry.telegramId || Number(entry.userId), entry.subscription.id);
    setSavingSubId(null);
    if (res.success) {
      await loadPurchasedOpenVpnSubs();
      setQuotaNotice({ type: 'success', text: `وضعیت اشتراک «${entry.customerName}» با سرور OpenVPN همگام‌سازی شد.` });
    } else {
      setQuotaNotice({ type: 'error', text: res.error || 'خطا در همگام‌سازی اشتراک' });
    }
  };

  const handleSaveOpenVpnIntegration = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setOvpnSaving(true);
      setOvpnNotice(null);
      const res = await fetch('/api/integrations/openvpn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          enabled: ovpnEnabled,
          mode: ovpnMode,
          panelUrl: ovpnPanelUrl.trim(),
          panelUsername: ovpnPanelUsername.trim(),
          ...(ovpnPanelPasswordInput.trim() ? { panelPassword: ovpnPanelPasswordInput.trim() } : {}),
          gasslightProto: ovpnGasslightProto,
          apiUrl: ovpnApiUrl.trim(),
          httpMethod: ovpnHttpMethod,
          authHeaderName: ovpnAuthHeaderName.trim() || 'Authorization',
          authPrefix: ovpnAuthPrefix,
          ...(ovpnApiKeyInput.trim() ? { apiKey: ovpnApiKeyInput.trim() } : {}),
          preferLiveApiOverStock: ovpnPreferLiveApi,
          defaultServerTag: ovpnDefaultServerTag.trim() || 'germany',
          adminName: 'ادمین سیستم'
        })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOvpnApiKeyInput('');
        setOvpnPanelPasswordInput('');
        await loadOpenVpnIntegration();
        setOvpnNotice({
          type: 'success',
          text: `${data.message || 'تنظیمات ذخیره شد.'}${data.fulfilledWaiting > 0 ? ` (${data.fulfilledWaiting} سفارش در انتظار تحویل داده شد)` : ''}`
        });
      } else {
        setOvpnNotice({ type: 'error', text: data.error || 'خطا در ذخیره تنظیمات اتصال.' });
      }
    } catch (err: any) {
      setOvpnNotice({ type: 'error', text: 'خطا در ارتباط با سرور: ' + err.message });
    } finally {
      setOvpnSaving(false);
    }
  };

  const handleTestOpenVpnConnection = async () => {
    try {
      setOvpnTesting(true);
      setOvpnNotice(null);
      const res = await fetch('/api/integrations/openvpn/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode: ovpnMode,
          panelUrl: ovpnPanelUrl.trim(),
          panelUsername: ovpnPanelUsername.trim(),
          ...(ovpnPanelPasswordInput.trim() ? { panelPassword: ovpnPanelPasswordInput.trim() } : {}),
          apiUrl: ovpnApiUrl.trim(),
          httpMethod: ovpnHttpMethod,
          authHeaderName: ovpnAuthHeaderName.trim() || 'Authorization',
          authPrefix: ovpnAuthPrefix,
          ...(ovpnApiKeyInput.trim() ? { apiKey: ovpnApiKeyInput.trim() } : {})
        })
      });
      const data = await res.json();
      await loadOpenVpnIntegration();
      if (res.ok && data.success) {
        setOvpnNotice({ type: 'success', text: data.message || 'ارتباط با پنل OpenVPN با موفقیت برقرار شد.' });
      } else {
        setOvpnNotice({ type: 'error', text: data.error || data.message || 'برقراری ارتباط ناموفق بود.' });
      }
    } catch (err: any) {
      setOvpnNotice({ type: 'error', text: 'خطا در تست ارتباط: ' + err.message });
    } finally {
      setOvpnTesting(false);
    }
  };

  const handleRotateWebhookSecret = async () => {
    try {
      setOvpnRotating(true);
      setOvpnNotice(null);
      const res = await fetch('/api/integrations/openvpn/rotate-webhook-secret', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ adminName: 'ادمین سیستم' })
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setOvpnFreshWebhookSecret(data.webhookSecret || null);
        await loadOpenVpnIntegration();
        setOvpnNotice({ type: 'success', text: data.message || 'کلید وب‌هوک جدید ساخته شد.' });
      } else {
        setOvpnNotice({ type: 'error', text: data.error || 'خطا در ساخت کلید جدید.' });
      }
    } catch (err: any) {
      setOvpnNotice({ type: 'error', text: 'خطا: ' + err.message });
    } finally {
      setOvpnRotating(false);
    }
  };

  const handleCopyText = (key: string, value: string) => {
    navigator.clipboard.writeText(value);
    setCopiedSnippet(key);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  // Product modal
  const [isProductModalOpen, setIsProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  const [name, setName] = useState('');
  const [buttonText, setButtonText] = useState('');
  const [category, setCategory] = useState<ServiceType>('WireGuard');
  const [priceToman, setPriceToman] = useState<number | ''>(79000);
  const [durationDays, setDurationDays] = useState<number | ''>(30);
  const [trafficGb, setTrafficGb] = useState<number | ''>(60);
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<ServiceStatus>('ACTIVE');
  const [statusMessage, setStatusMessage] = useState('');
  const [modalPlans, setModalPlans] = useState<ProductPlan[]>([]);

  // Status message modal
  const [statusModalProduct, setStatusModalProduct] = useState<Product | null>(null);
  const [tempStatus, setTempStatus] = useState<ServiceStatus>('ACTIVE');
  const [tempMessage, setTempMessage] = useState('');

  // Server modal
  const [isServerModalOpen, setIsServerModalOpen] = useState(false);
  const [editingServer, setEditingServer] = useState<ServerItem | null>(null);
  const [serverName, setServerName] = useState('');
  const [serverCode, setServerCode] = useState('');
  const [serverFlag, setServerFlag] = useState('🌐');
  const [serverIpRange, setServerIpRange] = useState('');
  const [serverPortWg, setServerPortWg] = useState(51820);
  const [serverPortOvpn, setServerPortOvpn] = useState(1194);
  const [serverProtocols, setServerProtocols] = useState<ServiceType[]>([
    'WireGuard',
    'AmneziaWG',
    'OpenVPN',
    'StandaloneDNS'
  ]);

  const openAddProductModal = () => {
    setEditingProduct(null);
    setName('سرویس جدید');
    setButtonText('⚡ سرویس جدید');
    setCategory('WireGuard');
    setPriceToman(79000);
    setDurationDays(30);
    setTrafficGb(60);
    setDescription('');
    setStatus('ACTIVE');
    setStatusMessage('');
    setModalPlans([]);
    setIsProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    const linkedSw = (botSwitches || []).find(
      (sw) => sw.targetServiceId === p.id && (!sw.parentId || sw.parentId === 'btn_root_buy' || sw.parentId === 'btn_sw_wg_group')
    );
    setEditingProduct(p);
    setName(p.name);
    setButtonText(linkedSw?.buttonText || p.name);
    setCategory((p.type || p.category) as ServiceType);
    setPriceToman(p.priceToman);
    setDurationDays(p.durationDays);
    setTrafficGb(p.trafficGb);
    setDescription(p.description);
    setStatus(p.status);
    setStatusMessage(p.statusMessage || '');
    setModalPlans(
      (p.plans || [])
        .filter((pl) => p.id !== 'srv_wireguard_volume' || !String(pl.id || '').startsWith('wgv_std'))
        .map((pl) => ({
          ...pl,
          priceToman: Number(pl.priceToman || 0),
          durationDays: Number(pl.durationDays || p.durationDays || 30),
          trafficGB: Number(pl.trafficGB || 0),
          isUnlimited: Boolean(pl.isUnlimited) || Number(pl.trafficGB || 0) <= 0
        }))
        .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0))
    );
    setIsProductModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || priceToman === '' || Number(priceToman) < 0) return;

    const sanitizedPlans: ProductPlan[] = modalPlans
      .map((pl, idx) => {
        const isUnl = Boolean(pl.isUnlimited);
        const gb = isUnl ? 0 : Math.max(0, Math.round(Number(pl.trafficGB) || 0));
        return {
          id: pl.id || `${editingProduct?.id || 'srv'}_plan_${Date.now().toString(36)}_${idx}`,
          name: String(pl.name || `تعرفه ${idx + 1}`).trim() || `تعرفه ${idx + 1}`,
          priceToman: Math.max(0, Math.round(Number(pl.priceToman) || 0)),
          durationDays: Math.min(3650, Math.max(1, Math.round(Number(pl.durationDays) || 30))),
          trafficGB: gb,
          isUnlimited: isUnl
        };
      })
      .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0));

    const cleanBasePrice = Math.max(0, Number(priceToman) || 0);

    if (editingProduct) {
      updateProduct(editingProduct.id, {
        name: name.trim(),
        ...(buttonText.trim() ? { buttonText: buttonText.trim() } : {}),
        category,
        type: category,
        priceToman: sanitizedPlans.length === 1 ? sanitizedPlans[0].priceToman : cleanBasePrice,
        durationDays: Math.max(1, Number(durationDays) || 30),
        trafficGb: Math.max(0, Number(trafficGb) || 0),
        description,
        status,
        statusMessage,
        plans: sanitizedPlans
      });
    } else {
      addProduct({
        name: name.trim(),
        category,
        type: category,
        priceToman: sanitizedPlans.length > 0 ? sanitizedPlans[0].priceToman : cleanBasePrice,
        durationDays: Math.max(1, Number(durationDays) || 30),
        trafficGb: Math.max(0, Number(trafficGb) || 0),
        description,
        status,
        statusMessage,
        ...(sanitizedPlans.length > 0 ? { plans: sanitizedPlans } : {})
      });
    }
    setIsProductModalOpen(false);
  };

  const openStatusModal = (p: Product, newSt: ServiceStatus) => {
    setStatusModalProduct(p);
    setTempStatus(newSt);
    setTempMessage(
      p.statusMessage ||
        (newSt === 'UPDATING'
          ? '🟡 این سرویس در حال به‌روزرسانی سرورها می‌باشد. لطفاً شکیبا باشید.'
          : newSt === 'LOCKED'
          ? '🔴 این سرویس موقتاً غیرفعال شده است و امکان ثبت سفارش جدید وجود ندارد.'
          : '')
    );
  };

  const handleSaveStatusModal = async () => {
    if (!statusModalProduct) return;
    const target = statusModalProduct;
    const nextSt = tempStatus;
    const nextMsg = tempMessage;
    setStatusModalProduct(null);
    const ok = await setProductStatus(target.id, nextSt, nextMsg);
    const label = nextSt === 'ACTIVE' ? 'فعال 🟢' : nextSt === 'UPDATING' ? 'در حال به‌روزرسانی 🟡' : 'غیرفعال / قفل 🔴';
    setOrderingNotice(
      ok
        ? { type: 'success', text: `وضعیت سرویس «${target.name}» بلافاصله به «${label}» تغییر یافت.` }
        : { type: 'error', text: `خطا در ذخیره وضعیت سرویس «${target.name}». لطفاً دوباره تلاش کنید.` }
    );
  };

  // Server management actions
  const openAddServerModal = () => {
    setEditingServer(null);
    setServerName('');
    setServerCode('');
    setServerFlag('🌐');
    setServerIpRange('');
    setServerPortWg(51820);
    setServerPortOvpn(1194);
    setServerProtocols(['WireGuard', 'AmneziaWG', 'OpenVPN', 'StandaloneDNS']);
    setIsServerModalOpen(true);
  };

  const openEditServerModal = (s: ServerItem) => {
    setEditingServer(s);
    setServerName(s.name);
    setServerCode(s.code);
    setServerFlag(s.flag);
    setServerIpRange(s.ipRange);
    setServerPortWg(s.portWireguard);
    setServerPortOvpn(s.portOpenvpn);
    setServerProtocols(s.supportedProtocols || ['WireGuard', 'AmneziaWG', 'OpenVPN', 'StandaloneDNS']);
    setIsServerModalOpen(true);
  };

  const handleSaveServer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!serverName.trim() || !serverIpRange.trim()) return;

    if (editingServer) {
      await updateServer(editingServer.id, {
        name: serverName,
        code: serverCode || serverName.toLowerCase(),
        flag: serverFlag,
        ipRange: serverIpRange,
        portWireguard: serverPortWg,
        portOpenvpn: serverPortOvpn,
        supportedProtocols: serverProtocols
      });
    } else {
      await addServer({
        name: serverName,
        code: serverCode || serverName.toLowerCase(),
        flag: serverFlag,
        ipRange: serverIpRange,
        portWireguard: serverPortWg,
        portOpenvpn: serverPortOvpn,
        supportedProtocols: serverProtocols,
        mtuList: [1280, 1380, 1420]
      });
    }
    setIsServerModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Switches */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <Package className="w-5 h-5 text-blue-400" />
              مدیریت سرویس‌ها، پلن‌ها و سرورهای فنی
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              مدیریت سرویس‌های WireGuard (نامحدود و حجمی)، WireGuard + DNS، AmneziaWG، OpenVPN و DNS مستقل در ۱۱ سرور مرجع فنی
            </p>
          </div>

          <div className="flex items-center gap-2">
            {activeTab === 'services' ? (
              <button
                onClick={openAddProductModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow-md shadow-blue-600/20 transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>افزودن محصول/پلن</span>
              </button>
            ) : activeTab === 'servers' ? (
              <button
                onClick={openAddServerModal}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                <span>افزودن سرور جدید</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => loadOpenVpnIntegration()}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold border border-slate-700 transition-all cursor-pointer"
              >
                <RefreshCw className="w-4 h-4" />
                <span>بروزرسانی وضعیت اتصال</span>
              </button>
            )}
          </div>
        </div>

        {/* Master Switches Box */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-slate-800">
          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/60 flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                {settings.isProductViewEnabled ? (
                  <Eye className="w-4 h-4 text-emerald-400" />
                ) : (
                  <EyeOff className="w-4 h-4 text-rose-400" />
                )}
                <span>سوئیچ مشاهده محصولات در ربات</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {settings.isProductViewEnabled
                  ? 'کاربران می‌توانند لیست سرویس‌ها و قیمت‌ها را مشاهده کنند.'
                  : 'مشاهده محصولات در ربات مسدود است.'}
              </p>
            </div>
            <button
              onClick={toggleProductView}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                settings.isProductViewEnabled
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/20 text-rose-400 border border-rose-500/30'
              }`}
            >
              {settings.isProductViewEnabled ? 'فعال 🟢' : 'غیرفعال 🔴'}
            </button>
          </div>

          <div className="bg-slate-800/50 p-4 rounded-xl border border-slate-700/60 flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-bold text-white">
                <Power className={`w-4 h-4 ${settings.isStoreOpen ? 'text-cyan-400' : 'text-amber-400'}`} />
                <span>سوئیچ ثبت سفارش کل فروشگاه</span>
              </div>
              <p className="text-[11px] text-slate-400">
                {settings.isStoreOpen
                  ? 'فروشگاه باز است و سفارش‌گیری انجام می‌شود.'
                  : 'کل سفارش‌گیری متوقف و ربات پیام نگهداری می‌دهد.'}
              </p>
            </div>
            <button
              onClick={toggleStoreOpen}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                settings.isStoreOpen
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              {settings.isStoreOpen ? 'فروش باز 🟢' : 'فروش بسته 🔒'}
            </button>
          </div>
        </div>
      </div>

      {/* Tabs Switcher: Services vs Servers vs OpenVPN Integration */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-2">
        <button
          onClick={() => setActiveTab('services')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'services'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>سرویس‌ها و محصولات مجاز ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('servers')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'servers'
              ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
          }`}
        >
          <Globe className="w-4 h-4" />
          <span>سرورها و لوکیشن‌های مرجع فنی ({servers.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('openvpn_integration')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            activeTab === 'openvpn_integration'
              ? 'bg-cyan-600 text-white shadow-md shadow-cyan-600/20'
              : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-white'
          }`}
        >
          <Plug className="w-4 h-4" />
          <span>اتصال خودکار پنل خارجی OpenVPN</span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] ${
              ovpnEnabled
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/30'
                : 'bg-slate-800 text-slate-400 border border-slate-700'
            }`}
          >
            {ovpnEnabled ? 'متصل' : 'خاموش'}
          </span>
        </button>
      </div>

      {/* TAB 1: SERVICES */}
      {activeTab === 'services' && (
        <div className="space-y-6">
          {/* Percentage Price Adjustment & 1-Click Exact Original Restore */}
          {(() => {
            const paidServices = products.filter((p) => p.id !== 'srv_free_test' && !p.isWebBrowsing && !p.id.startsWith('srv_web_'));
            const adjustedServices = paidServices.filter(
              (p) =>
                p.originalPriceToman !== undefined ||
                p.priceAdjustmentPercent !== undefined ||
                (p.plans || []).some((pl) => pl.originalPriceToman !== undefined)
            );
            const numericPercent = Number(priceAdjustPercent);
            const isPercentValid = Number.isFinite(numericPercent) && numericPercent > 0 && numericPercent < 100;
            const targetIds =
              priceAdjustScope === 'all' ? 'all' : priceAdjustSelectedIds;
            const targetServices =
              priceAdjustScope === 'all'
                ? paidServices
                : paidServices.filter((p) => priceAdjustSelectedIds.includes(p.id));
            const factor =
              priceAdjustMode === 'decrease'
                ? 1 - (isPercentValid ? numericPercent : 0) / 100
                : 1 + (isPercentValid ? numericPercent : 0) / 100;
            const affectedPlansCount = targetServices.reduce(
              (sum, s) => sum + ((s.plans && s.plans.length > 0) ? s.plans.length : 1),
              0
            );
            const presets = [5, 10, 15, 20, 30, 40, 50];

            const handleApplyAdjust = async () => {
              if (!isPercentValid) {
                setPriceAdjustNotice({ type: 'error', text: 'درصد تغییر قیمت باید عددی بین ۱ تا ۹۹ باشد.' });
                return;
              }
              if (priceAdjustScope === 'selected' && priceAdjustSelectedIds.length === 0) {
                setPriceAdjustNotice({ type: 'error', text: 'ابتدا حداقل یک سرویس را انتخاب کنید.' });
                return;
              }
              setPriceAdjustBusy(true);
              setPriceAdjustNotice(null);
              const res = await adjustServicePrices({
                serviceIds: targetIds,
                mode: priceAdjustMode,
                percent: numericPercent,
                adminName: 'مدیر سیستم'
              });
              setPriceAdjustBusy(false);
              if (res.success) {
                setPriceAdjustNotice({
                  type: 'success',
                  text: `✅ تغییر قیمت ${numericPercent}٪ (${priceAdjustMode === 'decrease' ? 'کاهش' : 'افزایش'}) روی ${res.affectedServicesCount || 0} سرویس و ${res.affectedPlansCount || 0} تعرفه اعمال و قیمت اصلی ذخیره شد.`
                });
              } else {
                setPriceAdjustNotice({ type: 'error', text: res.error || 'خطا در اعمال تغییر قیمت' });
              }
            };

            const handleRestoreOriginal = async () => {
              if (priceAdjustScope === 'selected' && priceAdjustSelectedIds.length === 0) {
                setPriceAdjustNotice({ type: 'error', text: 'ابتدا سرویس‌هایی که می‌خواهید به قیمت اصلی برگردند را انتخاب کنید.' });
                return;
              }
              setPriceAdjustBusy(true);
              setPriceAdjustNotice(null);
              const res = await restoreServicePrices({
                serviceIds: targetIds,
                adminName: 'مدیر سیستم'
              });
              setPriceAdjustBusy(false);
              if (res.success) {
                setPriceAdjustNotice({
                  type: 'success',
                  text: `✅ ${res.restoredServicesCount || 0} سرویس و ${res.restoredPlansCount || 0} تعرفه دقیقاً به قیمت اصلی بازگردانده شدند.`
                });
              } else {
                setPriceAdjustNotice({ type: 'error', text: res.error || 'خطا در بازگرداندن قیمت اصلی' });
              }
            };

            return (
              <div className="bg-slate-900/95 p-5 rounded-2xl border border-indigo-500/30 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-400">
                      <Percent className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">تنظیم درصدی قیمت سرویس‌ها و بازگشت به قیمت اصلی</h3>
                      <p className="text-[11px] text-slate-400">
                        کاهش یا افزایش خودکار درصد دلخواه (کلی یا انتخابی) با ذخیره قطعی قیمت اصلی برای بازگردانی با یک کلیک
                      </p>
                    </div>
                  </div>
                  {adjustedServices.length > 0 && (
                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 text-[11px] font-bold shrink-0">
                      {adjustedServices.length} سرویس دارای تغییر درصدی فعال
                    </span>
                  )}
                </div>

                {/* Scope & Mode */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400 font-semibold">محدوده اعمال:</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPriceAdjustScope('all')}
                        className={`flex-1 py-2 px-3 rounded-xl border font-bold cursor-pointer transition-colors ${
                          priceAdjustScope === 'all'
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        همه سرویس‌ها ({paidServices.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriceAdjustScope('selected')}
                        className={`flex-1 py-2 px-3 rounded-xl border font-bold cursor-pointer transition-colors ${
                          priceAdjustScope === 'selected'
                            ? 'bg-indigo-600 text-white border-indigo-500'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        فقط سرویس‌های انتخابی ({priceAdjustSelectedIds.length})
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] text-slate-400 font-semibold">نوع تغییر قیمت:</div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => setPriceAdjustMode('decrease')}
                        className={`flex-1 py-2 px-3 rounded-xl border font-bold cursor-pointer transition-colors ${
                          priceAdjustMode === 'decrease'
                            ? 'bg-rose-600/90 text-white border-rose-500'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        کاهش قیمت (−)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPriceAdjustMode('increase')}
                        className={`flex-1 py-2 px-3 rounded-xl border font-bold cursor-pointer transition-colors ${
                          priceAdjustMode === 'increase'
                            ? 'bg-emerald-600/90 text-white border-emerald-500'
                            : 'bg-slate-950 text-slate-300 border-slate-700 hover:border-slate-600'
                        }`}
                      >
                        افزایش قیمت (+)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Selective Service Chips */}
                {priceAdjustScope === 'selected' && (
                  <div className="flex flex-wrap gap-1.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                    {paidServices.map((srv) => {
                      const active = priceAdjustSelectedIds.includes(srv.id);
                      const hasOrig = srv.originalPriceToman !== undefined || (srv.plans || []).some((pl) => pl.originalPriceToman !== undefined);
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() =>
                            setPriceAdjustSelectedIds((prev) =>
                              prev.includes(srv.id) ? prev.filter((id) => id !== srv.id) : [...prev, srv.id]
                            )
                          }
                          className={`px-3 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer flex items-center gap-1.5 transition-colors ${
                            active
                              ? 'bg-teal-600 text-white border-teal-500'
                              : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-slate-500'
                          }`}
                        >
                          <span>{srv.name}</span>
                          {hasOrig && (
                            <span className="text-[10px] font-mono opacity-90">
                              ({srv.priceAdjustmentPercent ? `${srv.priceAdjustmentPercent > 0 ? '+' : ''}${srv.priceAdjustmentPercent}٪` : 'تغییریافته'})
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Preset % buttons + custom % input */}
                <div className="space-y-2">
                  <div className="text-[11px] text-slate-400 font-semibold">انتخاب درصد تغییر:</div>
                  <div className="flex flex-wrap items-center gap-2">
                    {presets.map((p) => {
                      const isActive = Number(priceAdjustPercent) === p;
                      return (
                        <button
                          key={p}
                          type="button"
                          onClick={() => setPriceAdjustPercent(String(p))}
                          className={`px-3 py-1.5 rounded-lg border text-xs font-mono font-bold cursor-pointer transition-colors ${
                            isActive
                              ? 'bg-teal-600 text-white border-teal-400'
                              : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
                          }`}
                        >
                          {p}٪
                        </button>
                      );
                    })}
                    <div className="flex items-center gap-1.5 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1">
                      <span className="text-[11px] text-slate-400">درصد دلخواه:</span>
                      <input
                        type="number"
                        min={1}
                        max={99}
                        step={1}
                        value={priceAdjustPercent}
                        onChange={(e) => setPriceAdjustPercent(e.target.value)}
                        className="w-16 bg-transparent text-white font-mono text-xs text-center focus:outline-none"
                        dir="ltr"
                      />
                      <span className="text-xs text-slate-400">٪</span>
                    </div>
                  </div>
                </div>

                {/* Live Preview */}
                {targetServices.length > 0 && isPercentValid && (
                  <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2 text-[11px]">
                    <div className="text-slate-300 font-semibold">
                      پیش‌نمایش ({targetServices.length} سرویس / {affectedPlansCount} تعرفه — {priceAdjustMode === 'decrease' ? 'کاهش' : 'افزایش'} {numericPercent}٪ نسبت به قیمت اصلی):
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-1.5 max-h-36 overflow-y-auto">
                      {targetServices.flatMap((srv) => {
                        const plansList =
                          srv.plans && srv.plans.length > 0
                            ? srv.plans
                            : [{ id: srv.id, name: 'تعرفه اصلی', priceToman: srv.priceToman, originalPriceToman: srv.originalPriceToman }];
                        return plansList.slice(0, 4).map((pl) => {
                          const orig = Number(pl.originalPriceToman ?? pl.priceToman ?? 0);
                          const next = Math.max(0, Math.round(orig * factor));
                          return (
                            <div
                              key={`${srv.id}_${pl.id}`}
                              className="px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-between gap-2"
                            >
                              <span className="text-slate-300 truncate">{srv.name} · {pl.name}</span>
                              <span className="font-mono tabular-nums shrink-0 flex items-center gap-1">
                                <span className="text-slate-500 line-through">{orig.toLocaleString('fa-IR')}</span>
                                <span className="text-teal-300 font-bold">{next.toLocaleString('fa-IR')}</span>
                              </span>
                            </div>
                          );
                        });
                      })}
                    </div>
                  </div>
                )}

                {priceAdjustNotice && (
                  <div
                    className={`p-3 rounded-xl border text-xs ${
                      priceAdjustNotice.type === 'error'
                        ? 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                        : 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                    }`}
                  >
                    {priceAdjustNotice.text}
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    disabled={priceAdjustBusy || !isPercentValid}
                    onClick={handleApplyAdjust}
                    className="px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Percent className="w-4 h-4" />
                    <span>
                      {priceAdjustBusy
                        ? 'در حال اعمال...'
                        : `اعمال ${priceAdjustMode === 'decrease' ? 'کاهش' : 'افزایش'} ${isPercentValid ? numericPercent : ''}٪`}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={priceAdjustBusy || adjustedServices.length === 0}
                    onClick={handleRestoreOriginal}
                    className="px-4 py-2.5 rounded-xl bg-amber-600/20 hover:bg-amber-600/35 disabled:opacity-40 text-amber-200 border border-amber-500/40 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>
                      بازگشت {priceAdjustScope === 'all' ? 'همه' : 'انتخاب‌شده‌ها'} به قیمت اصلی
                    </span>
                  </button>
                </div>
              </div>
            );
          })()}

          {/* Independent Service Sales Status Controls (OpenVPN + WireGuard Volume) */}
          {(() => {
            const ovpnProd = products.find((p) => p.id === 'srv_openvpn');
            const wgvProd = products.find((p) => p.id === 'srv_wireguard_volume');
            const wgUnlProd = products.find((p) => p.id === 'srv_wireguard');
            const ovpnStatus = ovpnProd?.status || 'ACTIVE';
            const wgvStatus = wgvProd?.status || 'ACTIVE';
            const isOvpnActive = ovpnStatus === 'ACTIVE';
            const isWgvActive = wgvStatus === 'ACTIVE';
            const isOvpnUpdating = ovpnStatus === 'UPDATING';
            const isWgvUpdating = wgvStatus === 'UPDATING';
            const isWgUnlActive = wgUnlProd ? wgUnlProd.status === 'ACTIVE' : true;
            const isPremActive = settings.isPremiumPromoEnabled !== false;

            return (
              <div className="bg-slate-900/95 p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                      <SlidersHorizontal className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">وضعیت فروش سرویس‌ها</h3>
                      <p className="text-[11px] text-slate-400">
                        تغییر وضعیت فروش OpenVPN و WireGuard حجمی مستقیماً در منوی خرید کاربران ربات اعمال می‌شود.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-emerald-300">
                      ⚡ WireGuard نامحدود: {isWgUnlActive ? 'فعال' : wgUnlProd?.status === 'UPDATING' ? 'در حال بروزرسانی 🟡' : 'غیرفعال'}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3 h-3" />
                      نسخه پریمیوم: {isPremActive ? 'فعال' : 'غیرفعال'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Switch 1: OpenVPN */}
                  <div className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                    isOvpnActive
                      ? 'bg-cyan-950/20 border-cyan-500/30'
                      : isOvpnUpdating
                      ? 'bg-amber-950/20 border-amber-500/35'
                      : 'bg-rose-950/15 border-rose-500/30'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <Lock className="w-4 h-4 text-cyan-400" />
                        <span>فروش سرویس OpenVPN</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {isOvpnActive
                          ? 'فروش OpenVPN فعال است و در منوی خرید نمایش داده می‌شود.'
                          : isOvpnUpdating
                          ? 'OpenVPN در حال به‌روزرسانی است (با نشانگر 🟡 نمایش داده می‌شود و خرید موقتاً متوقف است).'
                          : 'فروش OpenVPN غیرفعال است و از منوی خرید کاربران مخفی شده است.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setProductStatus(
                          'srv_openvpn',
                          isOvpnActive ? 'LOCKED' : 'ACTIVE',
                          isOvpnActive ? '🔴 فروش سرویس OpenVPN موقتاً متوقف شده است.' : ''
                        )
                      }
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                        isOvpnActive
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                          : isOvpnUpdating
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                      }`}
                    >
                      {isOvpnActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      <span>{isOvpnActive ? 'فعال 🟢' : isOvpnUpdating ? 'بروزرسانی 🟡' : 'غیرفعال 🔴'}</span>
                    </button>
                  </div>

                  {/* Switch 2: WireGuard Volume (strictly isolated) */}
                  <div className={`p-4 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                    isWgvActive
                      ? 'bg-emerald-950/20 border-emerald-500/30'
                      : isWgvUpdating
                      ? 'bg-amber-950/20 border-amber-500/35'
                      : 'bg-rose-950/15 border-rose-500/30'
                  }`}>
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <Zap className="w-4 h-4 text-emerald-400" />
                        <span>فروش سرویس WireGuard حجمی</span>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        {isWgvActive
                          ? 'فروش نسخه حجمی فعال است (مستقل از WireGuard نامحدود و نسخه پریمیوم).'
                          : isWgvUpdating
                          ? 'نسخه حجمی در حال به‌روزرسانی است (با نشانگر 🟡 نمایش داده می‌شود و خرید موقتاً متوقف است).'
                          : 'نسخه حجمی از منوی خرید کاربران مخفی شده است؛ WireGuard نامحدود و نسخه پریمیوم بدون تغییر فعال هستند.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setProductStatus(
                          'srv_wireguard_volume',
                          isWgvActive ? 'LOCKED' : 'ACTIVE',
                          isWgvActive ? '🔴 فروش سرویس WireGuard حجمی موقتاً متوقف شده است.' : ''
                        )
                      }
                      className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 ${
                        isWgvActive
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                          : isWgvUpdating
                          ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                      }`}
                    >
                      {isWgvActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                      <span>{isWgvActive ? 'فعال 🟢' : isWgvUpdating ? 'بروزرسانی 🟡' : 'غیرفعال 🔴'}</span>
                    </button>
                  </div>
                </div>

                {/* Switch 3: Auto-Replenish 5-Unit on Zero Stock (Non-OpenVPN) */}
                {(() => {
                  const isAutoRepActive = settings?.autoReplenishOnZeroEnabled !== false;
                  return (
                    <div
                      className={`mt-4 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                        isAutoRepActive
                          ? 'bg-emerald-950/20 border-emerald-500/35'
                          : 'bg-rose-950/15 border-rose-500/30'
                      }`}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-white">
                          <RefreshCw className={`w-4 h-4 text-emerald-400 ${autoReplenishSaving ? 'animate-spin' : ''}`} />
                          <span>شارژ خودکار ۵ عددی در صورت صفر شدن موجودی (سرویس‌های غیر OpenVPN)</span>
                        </div>
                        <p className="text-[11px] text-slate-400 leading-relaxed">
                          {isAutoRepActive
                            ? 'فعال است: هر زمان موجودی وایرگارد، DNS، پریمیوم یا تست رایگان به صفر برسد (یا پس از حذف کانفیگ‌ها سفارشی تأیید شود)، ۵ کانفیگ جدید تولید و سفارش بلافاصله تحویل داده می‌شود.'
                            : 'غیرفعال است: در صورت صفر شدن موجودی، سفارش‌های تأییدشده در انتظار شارژ دستی باقی می‌مانند.'}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={autoReplenishSaving}
                        onClick={async () => {
                          setAutoReplenishSaving(true);
                          try {
                            const res = await toggleAutoReplenishOnZero(!isAutoRepActive);
                            setOrderingNotice({
                              type: 'success',
                              text: res.enabled
                                ? `شارژ خودکار ۵ عددی فعال شد${res.addedCount > 0 ? ` (${res.addedCount} کانفیگ تولید و ${res.fulfilledCount} سفارش معلق تحویل شد)` : ''}.`
                                : 'شارژ خودکار ۵ عددی غیرفعال شد.'
                            });
                          } finally {
                            setAutoReplenishSaving(false);
                          }
                        }}
                        className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                          isAutoRepActive
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                            : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                        }`}
                      >
                        {isAutoRepActive ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                        <span>{isAutoRepActive ? 'فعال 🟢' : 'غیرفعال 🔴'}</span>
                      </button>
                    </div>
                  );
                })()}

                {/* Buyer Friendly Discount & Global Discount Quick Actions */}
                <div className="mt-4 p-4 rounded-xl bg-slate-950/70 border border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <TicketPercent className="w-4 h-4 text-teal-400" />
                      <span>تخفیف‌های همگانی و تخفیف دوستانه به خریداران سرویس</span>
                    </div>
                    <p className="text-[11px] text-slate-400">
                      ثبت تخفیف کلی با متن آزاد و انتخاب تعرفه‌های دلخواه (مثلاً بالای ۲۰۰ هزار تومان) یا ارسال تخفیف ویژه خرید بعدی برای یک خریدار
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setSalesDiscountMode('global');
                        setSalesDiscountModalOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <Megaphone className="w-3.5 h-3.5" />
                      <span>تخفیف کلی برای همه کاربران</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSalesDiscountMode('targeted');
                        setSalesDiscountModalOpen(true);
                      }}
                      className="px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      <TicketPercent className="w-3.5 h-3.5" />
                      <span>تخفیف دوستانه به خریدار</span>
                    </button>
                  </div>
                </div>

                {salesDiscountNotice && (
                  <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/35 text-emerald-200 text-xs flex items-center justify-between gap-2">
                    <span>{salesDiscountNotice}</span>
                    <button
                      type="button"
                      onClick={() => setSalesDiscountNotice(null)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>
            );
          })()}

          {/* Free Test Independent Service Toggles & Ordering + Paid Buy Menu Ordering */}
          {(() => {
            const DEFAULT_FREE_KEYS: FreeTestServiceKey[] = ['wg', 'dns', 'ovpn'];
            const FREE_META: Record<FreeTestServiceKey, { title: string; subtitle: string; badgeClass: string }> = {
              wg: {
                title: '⚡ تست رایگان WireGuard',
                subtitle: 'ارسال مستقیم کانفیگ وایگارد برای تست کیفیت و کاهش پینگ',
                badgeClass: 'text-emerald-300 border-emerald-500/30 bg-emerald-950/20'
              },
              dns: {
                title: '🌐 تست رایگان DNS',
                subtitle: 'سرویس اختصاصی DNS گیمینگ (کاهش پینگ بدون افت سرعت)',
                badgeClass: 'text-amber-300 border-amber-500/30 bg-amber-950/20'
              },
              ovpn: {
                title: '🛡️ تست رایگان OpenVPN',
                subtitle: 'تحویل فایل .ovpn + لینک ساب و رمز عبور از پنل متصل',
                badgeClass: 'text-cyan-300 border-cyan-500/30 bg-cyan-950/20'
              }
            };

            const rawItems = Array.isArray(settings.freeTestServices?.items) ? settings.freeTestServices!.items : [];
            const freeTestItems = DEFAULT_FREE_KEYS.map((key, idx) => {
              const found = rawItems.find((item) => item.key === key);
              return {
                key,
                enabled: found ? Boolean(found.enabled) : true,
                order: found && Number(found.order) > 0 ? Number(found.order) : idx + 1
              };
            }).sort((a, b) => a.order - b.order);

            const activeFreeCount = freeTestItems.filter((i) => i.enabled).length;

            const handleToggleFreeTest = async (key: FreeTestServiceKey, nextEnabled: boolean) => {
              setFreeTestSaving(true);
              setOrderingNotice(null);
              const res = await updateFreeTestControls({ toggles: { [key]: nextEnabled } });
              setFreeTestSaving(false);
              if (res.success) {
                setOrderingNotice({
                  type: 'success',
                  text: `وضعیت ${FREE_META[key].title} به «${nextEnabled ? 'فعال' : 'غیرفعال'}» تغییر یافت (بدون تغییر در ترتیب و بخش اصلی تست رایگان).`
                });
              } else {
                setOrderingNotice({ type: 'error', text: res.error || 'خطا در به‌روزرسانی وضعیت سرویس تست رایگان' });
              }
            };

            const handleMoveFreeTest = async (index: number, delta: -1 | 1) => {
              const targetIdx = index + delta;
              if (targetIdx < 0 || targetIdx >= freeTestItems.length) return;
              const nextOrder = freeTestItems.map((i) => i.key);
              const tmp = nextOrder[index];
              nextOrder[index] = nextOrder[targetIdx];
              nextOrder[targetIdx] = tmp;
              setFreeTestSaving(true);
              setOrderingNotice(null);
              const res = await updateFreeTestControls({ orderedKeys: nextOrder });
              setFreeTestSaving(false);
              if (res.success) {
                setOrderingNotice({
                  type: 'success',
                  text: 'ترتیب نمایش سرویس‌های تست رایگان به‌روزرسانی شد و بلافاصله در ربات تلگرام اعمال گردید.'
                });
              } else {
                setOrderingNotice({ type: 'error', text: res.error || 'خطا در تغییر ترتیب سرویس‌های تست رایگان' });
              }
            };

            // Paid Buy Menu switches (parentId === 'btn_root_buy')
            const rawBuyChildren = (botSwitches || []).filter((s) => s.parentId === 'btn_root_buy');
            const buyMenuChildren: BotSwitchItem[] = (() => {
              if (settings.isBuyMenuOrderCustomized) {
                return [...rawBuyChildren].sort(
                  (a, b) => ((a.row ?? 0) - (b.row ?? 0)) || ((a.col ?? 0) - (b.col ?? 0)) || ((a.order ?? 0) - (b.order ?? 0))
                );
              }
              const pred = rawBuyChildren.filter(
                (s) =>
                  s.targetServiceId === 'srv_wireguard' ||
                  s.targetServiceId === 'srv_wg_dns' ||
                  s.targetServiceId === 'srv_openvpn'
              );
              const maxPredRow = pred.reduce((m, s) => Math.max(m, Number(s.row ?? 0)), 2);
              const maxPredOrder = pred.reduce((m, s) => Math.max(m, Number(s.order ?? 0)), 4);
              return rawBuyChildren
                .map((s) => {
                  if (s.id === 'btn_sw_premium' || s.callbackData === 'premium_promo:buy') {
                    return {
                      ...s,
                      row: Math.max(Number(s.row ?? 4), maxPredRow + 1),
                      order: Math.max(Number(s.order ?? 5), maxPredOrder + 1)
                    };
                  }
                  return s;
                })
                .sort(
                  (a, b) => ((a.row ?? 0) - (b.row ?? 0)) || ((a.col ?? 0) - (b.col ?? 0)) || ((a.order ?? 0) - (b.order ?? 0))
                );
            })();

            const isBuySwitchEffectiveActive = (sw: BotSwitchItem): boolean => {
              if (!sw.isActive) return false;
              if (sw.id === 'btn_sw_premium' || sw.callbackData === 'premium_promo:buy') {
                return settings.isPremiumPromoEnabled !== false;
              }
              if (sw.targetServiceId) {
                const prod = products.find((p) => p.id === sw.targetServiceId);
                if (prod && prod.status === 'LOCKED') return false;
              }
              return true;
            };

            const handleToggleBuySwitchItem = async (sw: BotSwitchItem) => {
              const currentlyActive = isBuySwitchEffectiveActive(sw);
              const nextActive = !currentlyActive;
              setBuyOrderSaving(true);
              setOrderingNotice(null);
              try {
                const disabledMsg = nextActive ? '' : `🔴 فروش ${sw.buttonText} موقتاً متوقف شده است.`;
                const ok = await toggleBotSwitch(sw.id, nextActive, disabledMsg);
                if (ok) {
                  setOrderingNotice({
                    type: 'success',
                    text: `وضعیت فروش «${sw.buttonText}» بلافاصله به «${nextActive ? 'فعال 🟢' : 'غیرفعال 🔴'}» تغییر یافت.`
                  });
                } else {
                  setOrderingNotice({ type: 'error', text: `خطا در تغییر وضعیت «${sw.buttonText}». تغییرات بازگردانده شد.` });
                }
              } catch {
                setOrderingNotice({ type: 'error', text: 'خطا در تغییر وضعیت دکمه منوی خرید' });
              } finally {
                setBuyOrderSaving(false);
              }
            };

            const handleMoveBuySwitchItem = async (index: number, delta: -1 | 1) => {
              const targetIdx = index + delta;
              if (targetIdx < 0 || targetIdx >= buyMenuChildren.length) return;
              const reordered = [...buyMenuChildren];
              const tmp = reordered[index];
              reordered[index] = reordered[targetIdx];
              reordered[targetIdx] = tmp;
              setBuyOrderSaving(true);
              setOrderingNotice(null);
              try {
                await reorderBotSwitches(reordered.map((s) => s.id));
                setOrderingNotice({
                  type: 'success',
                  text: 'ترتیب جدید سرویس‌های منوی خرید بلافاصله در ربات تلگرام ذخیره و اعمال شد.'
                });
              } catch {
                setOrderingNotice({ type: 'error', text: 'خطا در تغییر ترتیب منوی خرید' });
              } finally {
                setBuyOrderSaving(false);
              }
            };

            const handleMoveGroupChildSwitch = async (siblings: BotSwitchItem[], index: number, delta: -1 | 1) => {
              const targetIdx = index + delta;
              if (targetIdx < 0 || targetIdx >= siblings.length) return;
              const reordered = [...siblings];
              const tmp = reordered[index];
              reordered[index] = reordered[targetIdx];
              reordered[targetIdx] = tmp;
              setBuyOrderSaving(true);
              setOrderingNotice(null);
              try {
                await reorderBotSwitches(reordered.map((s) => s.id));
                setOrderingNotice({
                  type: 'success',
                  text: 'ترتیب جدید زیرسرویس‌های دسته وایرگارد بلافاصله در ربات تلگرام اعمال شد.'
                });
              } catch {
                setOrderingNotice({ type: 'error', text: 'خطا در تغییر ترتیب زیرسرویس‌ها' });
              } finally {
                setBuyOrderSaving(false);
              }
            };

            const handleCreateBuySwitch = async (e: React.FormEvent) => {
              e.preventDefault();
              const cleanBtn = newBuySwitchText.trim();
              if (!cleanBtn) return;
              setBuyOrderSaving(true);
              setOrderingNotice(null);
              try {
                const isUnderWgGroup = newBuySwitchParentId === 'btn_sw_wg_group';
                const siblingsCount = (botSwitches || []).filter((s) => s.parentId === newBuySwitchParentId).length;
                await addBotSwitch({
                  name: cleanBtn.replace(/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\u2600-\u27BF]+\s*/u, '').trim() || cleanBtn,
                  buttonText: cleanBtn,
                  menuType: 'inline',
                  menuStage: isUnderWgGroup ? 'wg_services' : 'buy_services',
                  parentId: newBuySwitchParentId,
                  switchType: newBuySwitchServiceId ? 'service' : 'menu',
                  targetServiceId: newBuySwitchServiceId || undefined,
                  callbackData: newBuySwitchServiceId ? `buy_srv:${newBuySwitchServiceId}` : undefined,
                  targetAction: newBuySwitchServiceId ? 'open_service' : 'open_submenu',
                  row: siblingsCount,
                  col: 0,
                  order: siblingsCount + 1,
                  isActive: true
                });
                await refreshBotSwitches();
                setNewBuySwitchText('');
                setNewBuySwitchServiceId('');
                setShowAddBuySwitchForm(false);
                setOrderingNotice({
                  type: 'success',
                  text: `سوییچ جدید «${cleanBtn}» اضافه شد و بلافاصله در ربات تلگرام قابل مشاهده است.`
                });
              } catch {
                setOrderingNotice({ type: 'error', text: 'خطا در ایجاد سوییچ جدید در منوی خرید' });
              } finally {
                setBuyOrderSaving(false);
              }
            };

            return (
              <div className="space-y-4">
                {orderingNotice && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center justify-between gap-2 ${
                      orderingNotice.type === 'success'
                        ? 'bg-emerald-950/30 border-emerald-500/40 text-emerald-300'
                        : 'bg-rose-950/30 border-rose-500/40 text-rose-300'
                    }`}
                  >
                    <span>{orderingNotice.text}</span>
                    <button
                      type="button"
                      onClick={() => setOrderingNotice(null)}
                      className="text-[11px] opacity-75 hover:opacity-100 cursor-pointer"
                    >
                      بستن
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {/* Card 1: Independent Free Test Toggles & Ordering */}
                  {(() => {
                    const rootFreeProd = products.find((p) => p.id === 'srv_free_test');
                    const rootFreeSw = (botSwitches || []).find((s) => s.id === 'btn_root_free_test');
                    const isMasterFreeActive =
                      (rootFreeProd ? rootFreeProd.status !== 'LOCKED' : true) &&
                      (rootFreeSw ? rootFreeSw.isActive : true);

                    const handleToggleMasterFreeTest = async () => {
                      const nextActive = !isMasterFreeActive;
                      setFreeTestSaving(true);
                      setOrderingNotice(null);
                      try {
                        if (rootFreeProd) {
                          await setProductStatus(
                            'srv_free_test',
                            nextActive ? 'ACTIVE' : 'LOCKED',
                            nextActive ? '' : '⛔ دریافت تست رایگان در حال حاضر غیرفعال است.'
                          );
                        } else if (rootFreeSw) {
                          await toggleBotSwitch('btn_root_free_test', nextActive);
                        }
                        setOrderingNotice({
                          type: 'success',
                          text: `بخش اصلی «🎁 تست رایگان» به «${nextActive ? 'فعال' : 'غیرفعال'}» تغییر یافت.`
                        });
                      } finally {
                        setFreeTestSaving(false);
                      }
                    };

                    return (
                  <div className="bg-slate-900/95 p-5 rounded-2xl border border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-400">
                          <ArrowUpDown className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">مدیریت مستقل و ترتیب سرویس‌های تست رایگان</h3>
                          <p className="text-[11px] text-slate-400">
                            هر سرویس را جداگانه خاموش/روشن یا جابه‌جا کنید؛ غیرفعال کردن یک سرویس تأثیری روی بخش اصلی تست رایگان ندارد.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={freeTestSaving}
                          onClick={handleToggleMasterFreeTest}
                          title="وضعیت کلی بخش تست رایگان (مستقل از تک‌تک زیرسرویس‌ها)"
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-all ${
                            isMasterFreeActive
                              ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-300 hover:bg-emerald-900/40'
                              : 'bg-rose-950/40 border-rose-500/40 text-rose-300 hover:bg-rose-900/40'
                          }`}
                        >
                          {isMasterFreeActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                          <span>بخش کلی: {isMasterFreeActive ? 'فعال' : 'غیرفعال'}</span>
                        </button>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-emerald-300">
                          {activeFreeCount} از ۳ سرویس فعال
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2.5">
                      {freeTestItems.map((item, idx) => {
                        const meta = FREE_META[item.key];
                        return (
                          <div
                            key={item.key}
                            className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-all ${
                              item.enabled
                                ? meta.badgeClass
                                : 'bg-slate-950/70 border-slate-800 opacity-80'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="w-7 h-7 rounded-lg bg-slate-950 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center shrink-0">
                                {idx + 1}
                              </span>
                              <div>
                                <div className="text-xs font-bold text-white">{meta.title}</div>
                                <div className="text-[11px] text-slate-400">{meta.subtitle}</div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 self-end sm:self-center">
                              <div className="flex items-center gap-1 bg-slate-950/90 p-1 rounded-lg border border-slate-800">
                                <button
                                  type="button"
                                  disabled={idx === 0 || freeTestSaving}
                                  onClick={() => handleMoveFreeTest(idx, -1)}
                                  title="انتقال به بالا"
                                  className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <ArrowUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  disabled={idx === freeTestItems.length - 1 || freeTestSaving}
                                  onClick={() => handleMoveFreeTest(idx, 1)}
                                  title="انتقال به پایین"
                                  className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                >
                                  <ArrowDown className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              <button
                                type="button"
                                disabled={freeTestSaving}
                                onClick={() => handleToggleFreeTest(item.key, !item.enabled)}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                                  item.enabled
                                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                    : 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                                }`}
                              >
                                {item.enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                                <span>{item.enabled ? 'فعال 🟢' : 'غیرفعال 🔴'}</span>
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>بخش اصلی «🎁 تست رایگان» مستقل باقی می‌ماند و با جابه‌جایی یا خاموش کردن هر زیرسرویس حذف نمی‌شود.</span>
                    </div>
                  </div>
                    );
                  })()}

                  {/* Card 2: Paid Buy Menu Service Ordering & Independent Toggles */}
                  <div className="bg-slate-900/95 p-5 rounded-2xl border border-slate-800 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                      <div className="flex items-center gap-2.5">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
                          <ArrowUpDown className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="text-sm font-bold text-white">ترتیب نمایش سرویس‌ها در منوی خرید اشتراک‌های پولی</h3>
                          <p className="text-[11px] text-slate-400">
                            ترتیب دکمه‌های منوی «🛒 خرید سرویس‌های کاهش پینگ» را جابه‌جا کنید؛ تغییرات بلافاصله در ربات تلگرام اعمال می‌شوند.
                          </p>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setNewBuySwitchParentId('btn_root_buy');
                            setShowAddBuySwitchForm((v) => !v);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-[11px] font-bold text-blue-300 cursor-pointer"
                        >
                          + افزودن سوییچ جدید
                        </button>
                        <span className="px-2.5 py-1 rounded-lg bg-slate-950 border border-slate-800 text-[11px] text-cyan-300">
                          {buyMenuChildren.filter(isBuySwitchEffectiveActive).length} سوییچ فعال در منو
                        </span>
                      </div>
                    </div>

                    {showAddBuySwitchForm && (
                      <form onSubmit={handleCreateBuySwitch} className="p-3.5 rounded-xl bg-slate-950/90 border border-blue-500/40 space-y-2.5">
                        <div className="text-xs font-bold text-blue-300">ایجاد سوییچ جدید در بخش خرید کاهش پینگ</div>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            required
                            value={newBuySwitchText}
                            onChange={(e) => setNewBuySwitchText(e.target.value)}
                            placeholder="عنوان دکمه (مثلاً ⚡ سرویس ویژه)"
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                          />
                          <select
                            value={newBuySwitchParentId}
                            onChange={(e) => setNewBuySwitchParentId(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                          >
                            <option value="btn_root_buy">منوی اصلی خرید کاهش پینگ</option>
                            <option value="btn_sw_wg_group">زیرمجموعه ⚡ سرویس‌های وایرگارد</option>
                          </select>
                          <select
                            value={newBuySwitchServiceId}
                            onChange={(e) => setNewBuySwitchServiceId(e.target.value)}
                            className="bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-blue-500"
                          >
                            <option value="">زیرمنو / دکمه سفارشی</option>
                            {products.filter((p) => p.id !== 'srv_free_test' && !p.isWebBrowsing && !p.id.startsWith('srv_web_')).map((p) => (
                              <option key={p.id} value={p.id}>
                                اتصال به: {p.name}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setShowAddBuySwitchForm(false)}
                            className="px-3 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                          >
                            انصراف
                          </button>
                          <button
                            type="submit"
                            disabled={buyOrderSaving}
                            className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50"
                          >
                            ذخیره و افزودن به ربات
                          </button>
                        </div>
                      </form>
                    )}

                    <div className="space-y-2.5">
                      {buyMenuChildren.length === 0 ? (
                        <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 text-center">
                          هیچ دکمه‌ای برای منوی خرید یافت نشد.
                        </div>
                      ) : (
                        buyMenuChildren.map((sw, idx) => {
                          const effectiveActive = isBuySwitchEffectiveActive(sw);
                          const linkedProd = sw.targetServiceId ? products.find((p) => p.id === sw.targetServiceId) : undefined;
                          const isInlineEditing = editingSwitchId === sw.id;

                          const handleSaveSwitchText = async () => {
                            const nextText = editingSwitchText.trim();
                            if (!nextText) return;
                            setBuyOrderSaving(true);
                            try {
                              await fetch(`/api/bot/switches/${encodeURIComponent(sw.id)}`, {
                                method: 'PUT',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({
                                  buttonText: nextText,
                                  name: nextText,
                                  syncServiceName: false
                                })
                              });
                              await refreshBotSwitches();
                              setEditingSwitchId(null);
                              setOrderingNotice({
                                type: 'success',
                                text: `عنوان دکمه «${nextText}» با موفقیت تغییر یافت.`
                              });
                            } catch {
                              setOrderingNotice({ type: 'error', text: 'خطا در تغییر نام دکمه' });
                            } finally {
                              setBuyOrderSaving(false);
                            }
                          };

                          const nestedGroupChildren = (botSwitches || [])
                            .filter((sub) => sub.parentId === sw.id && sub.id !== 'btn_sw_wgv_dedicated')
                            .sort((a, b) => ((a.row ?? 0) - (b.row ?? 0)) || ((a.col ?? 0) - (b.col ?? 0)) || ((a.order ?? 0) - (b.order ?? 0)));

                          return (
                            <div
                              key={sw.id}
                              className={`p-3.5 rounded-xl border space-y-2.5 transition-all ${
                                effectiveActive
                                  ? 'bg-slate-950/80 border-slate-700/80'
                                  : 'bg-slate-950/40 border-slate-800/70 opacity-75'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-3 min-w-0 flex-1">
                                  <span className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-700 text-xs font-bold text-slate-200 flex items-center justify-center shrink-0">
                                    {idx + 1}
                                  </span>
                                  <div className="min-w-0 flex-1">
                                    {isInlineEditing ? (
                                      <div className="flex items-center gap-1.5">
                                        <input
                                          type="text"
                                          value={editingSwitchText}
                                          onChange={(e) => setEditingSwitchText(e.target.value)}
                                          className="flex-1 bg-slate-900 border border-cyan-500/60 rounded-lg px-2.5 py-1 text-xs text-white focus:outline-none"
                                        />
                                        <button
                                          type="button"
                                          onClick={handleSaveSwitchText}
                                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                                        >
                                          ذخیره
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingSwitchId(null)}
                                          className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                                        >
                                          لغو
                                        </button>
                                      </div>
                                    ) : (
                                      <>
                                        <div className="flex items-center gap-2 flex-wrap">
                                          <span className="text-xs font-bold text-white truncate">{sw.buttonText || sw.name}</span>
                                          {nestedGroupChildren.length > 0 && (
                                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-300 border border-cyan-500/30 font-bold">
                                              {nestedGroupChildren.filter(isBuySwitchEffectiveActive).length}/{nestedGroupChildren.length} زیرسرویس
                                            </span>
                                          )}
                                        </div>
                                        <div className="text-[11px] text-slate-400 truncate">
                                          {sw.targetServiceId
                                            ? `سرویس متصل: ${sw.targetServiceId}`
                                            : sw.callbackData === 'premium_promo:buy'
                                            ? 'فاکتور مستقیم نسخه پریمیوم'
                                            : sw.callbackData}
                                        </div>
                                      </>
                                    )}
                                  </div>
                                </div>

                                <div className="flex items-center gap-2 self-end sm:self-center shrink-0">
                                  {(sw.id === 'btn_sw_wg_group' || nestedGroupChildren.length > 0) && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setNewBuySwitchParentId(sw.id);
                                        setShowAddBuySwitchForm(true);
                                      }}
                                      className="px-2 py-1.5 rounded-lg bg-blue-600/15 hover:bg-blue-600/25 text-blue-300 border border-blue-500/30 text-[10px] font-bold cursor-pointer"
                                      title="افزودن سرویس یا دکمه جدید به این دسته"
                                    >
                                      + افزودن زیرسرویس
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    title={linkedProd ? 'ویرایش نام، قیمت و تعرفه‌های سرویس' : 'ویرایش عنوان دکمه'}
                                    onClick={() => {
                                      if (linkedProd) {
                                        openEditProductModal(linkedProd);
                                      } else {
                                        setEditingSwitchId(sw.id);
                                        setEditingSwitchText(sw.buttonText || sw.name || '');
                                      }
                                    }}
                                    className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 transition-all cursor-pointer"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-lg border border-slate-800">
                                    <button
                                      type="button"
                                      disabled={idx === 0 || buyOrderSaving}
                                      onClick={() => handleMoveBuySwitchItem(idx, -1)}
                                      title="انتقال به بالا"
                                      className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={idx === buyMenuChildren.length - 1 || buyOrderSaving}
                                      onClick={() => handleMoveBuySwitchItem(idx, 1)}
                                      title="انتقال به پایین"
                                      className="p-1.5 rounded-md text-slate-300 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    disabled={buyOrderSaving}
                                    onClick={() => handleToggleBuySwitchItem(sw)}
                                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-all cursor-pointer shrink-0 disabled:opacity-50 ${
                                      !effectiveActive
                                        ? 'bg-rose-500/20 text-rose-300 border-rose-500/40 hover:bg-rose-500/30'
                                        : linkedProd?.status === 'UPDATING'
                                        ? 'bg-amber-500/20 text-amber-300 border-amber-500/40 hover:bg-amber-500/30'
                                        : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40 hover:bg-emerald-500/30'
                                    }`}
                                  >
                                    {effectiveActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                                    <span>
                                      {!effectiveActive
                                        ? 'غیرفعال 🔴'
                                        : linkedProd?.status === 'UPDATING'
                                        ? 'در حال بروزرسانی 🟡'
                                        : 'فعال 🟢'}
                                    </span>
                                  </button>
                                </div>
                              </div>

                              {nestedGroupChildren.length > 0 && (
                                <div className="pt-2.5 border-t border-slate-800/80 pr-4 space-y-2">
                                  {nestedGroupChildren.map((subSw, subIdx) => {
                                    const subEffectiveActive = isBuySwitchEffectiveActive(subSw);
                                    const subLinkedProd = subSw.targetServiceId
                                      ? products.find((p) => p.id === subSw.targetServiceId)
                                      : undefined;
                                    const isSubInlineEditing = editingSwitchId === subSw.id;
                                    const handleSaveSubSwitchText = async () => {
                                      const nextText = editingSwitchText.trim();
                                      if (!nextText) return;
                                      setBuyOrderSaving(true);
                                      try {
                                        await fetch(`/api/bot/switches/${encodeURIComponent(subSw.id)}`, {
                                          method: 'PUT',
                                          headers: { 'Content-Type': 'application/json' },
                                          body: JSON.stringify({ buttonText: nextText, name: nextText, syncServiceName: false })
                                        });
                                        await refreshBotSwitches();
                                        setEditingSwitchId(null);
                                        setOrderingNotice({ type: 'success', text: `عنوان «${nextText}» با موفقیت تغییر یافت.` });
                                      } catch {
                                        setOrderingNotice({ type: 'error', text: 'خطا در تغییر نام دکمه' });
                                      } finally {
                                        setBuyOrderSaving(false);
                                      }
                                    };
                                    return (
                                      <div
                                        key={subSw.id}
                                        className={`p-2.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                                          subEffectiveActive
                                            ? 'bg-slate-900/80 border-slate-800'
                                            : 'bg-slate-950/40 border-rose-900/30 opacity-70'
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <span className="w-6 h-6 rounded-md bg-slate-950 border border-slate-700 text-[11px] font-bold text-cyan-300 flex items-center justify-center shrink-0">
                                            {idx + 1}.{subIdx + 1}
                                          </span>
                                          <div className="min-w-0 flex-1">
                                            {isSubInlineEditing ? (
                                              <div className="flex items-center gap-1.5">
                                                <input
                                                  type="text"
                                                  value={editingSwitchText}
                                                  onChange={(e) => setEditingSwitchText(e.target.value)}
                                                  className="flex-1 bg-slate-950 border border-cyan-500/60 rounded-lg px-2 py-1 text-xs text-white focus:outline-none"
                                                />
                                                <button
                                                  type="button"
                                                  onClick={handleSaveSubSwitchText}
                                                  className="px-2 py-1 rounded-lg bg-emerald-600 text-white text-[10px] font-bold cursor-pointer"
                                                >
                                                  ذخیره
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => setEditingSwitchId(null)}
                                                  className="px-2 py-1 rounded-lg bg-slate-800 text-slate-300 text-[10px] cursor-pointer"
                                                >
                                                  لغو
                                                </button>
                                              </div>
                                            ) : (
                                              <>
                                                <div className="text-xs font-bold text-slate-100 truncate">{subSw.buttonText || subSw.name}</div>
                                                <div className="text-[10px] text-slate-400 truncate">
                                                  {subSw.targetServiceId ? `سرویس متصل: ${subSw.targetServiceId}` : subSw.callbackData}
                                                </div>
                                              </>
                                            )}
                                          </div>
                                        </div>
                                        <div className="flex items-center gap-1.5 self-end sm:self-center shrink-0">
                                          <button
                                            type="button"
                                            title={subLinkedProd ? 'ویرایش نام، قیمت و تعرفه‌های سرویس' : 'ویرایش عنوان دکمه'}
                                            onClick={() => {
                                              if (subLinkedProd) {
                                                openEditProductModal(subLinkedProd);
                                              } else {
                                                setEditingSwitchId(subSw.id);
                                                setEditingSwitchText(subSw.buttonText || subSw.name || '');
                                              }
                                            }}
                                            className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-cyan-300 border border-slate-700 cursor-pointer"
                                          >
                                            <Edit2 className="w-3 h-3" />
                                          </button>
                                          <div className="flex items-center gap-0.5 bg-slate-950 p-0.5 rounded-lg border border-slate-800">
                                            <button
                                              type="button"
                                              disabled={subIdx === 0 || buyOrderSaving}
                                              onClick={() => handleMoveGroupChildSwitch(nestedGroupChildren, subIdx, -1)}
                                              className="p-1 rounded text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                            >
                                              <ArrowUp className="w-3 h-3" />
                                            </button>
                                            <button
                                              type="button"
                                              disabled={subIdx === nestedGroupChildren.length - 1 || buyOrderSaving}
                                              onClick={() => handleMoveGroupChildSwitch(nestedGroupChildren, subIdx, 1)}
                                              className="p-1 rounded text-slate-300 hover:bg-slate-800 disabled:opacity-30 cursor-pointer"
                                            >
                                              <ArrowDown className="w-3 h-3" />
                                            </button>
                                          </div>
                                          <button
                                            type="button"
                                            disabled={buyOrderSaving}
                                            onClick={() => handleToggleBuySwitchItem(subSw)}
                                            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer disabled:opacity-50 ${
                                              !subEffectiveActive
                                                ? 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                                                : subLinkedProd?.status === 'UPDATING'
                                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                                : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                            }`}
                                          >
                                            {subEffectiveActive ? <ToggleRight className="w-3.5 h-3.5" /> : <ToggleLeft className="w-3.5 h-3.5" />}
                                            <span>
                                              {!subEffectiveActive
                                                ? 'غیرفعال'
                                                : subLinkedProd?.status === 'UPDATING'
                                                ? 'بروزرسانی 🟡'
                                                : 'فعال'}
                                            </span>
                                          </button>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="text-[11px] text-slate-400 bg-slate-950/60 border border-slate-800/80 rounded-xl px-3 py-2 flex items-center gap-2">
                      <Info className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>سوئیچ فعال/غیرفعال هر سرویس کاملاً مستقل از ترتیب نمایش آن عمل می‌کند و بدون نیاز به انتشار مجدد در ربات اعمال می‌شود.</span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* Unified Live Name, Price, Volume & Duration Editor */}
          {(() => {
            const paidServicesForQuota = products
              .filter((p) => p.id !== 'srv_free_test')
              .sort((a, b) => {
                const rank = (id: string) =>
                  id === 'srv_openvpn'
                    ? 0
                    : id === 'srv_wireguard_volume'
                    ? 1
                    : id === 'srv_wireguard'
                    ? 2
                    : id === 'srv_premium'
                    ? 3
                    : id === 'srv_amneziawg'
                    ? 4
                    : id === 'srv_wg_dns'
                    ? 5
                    : id === 'srv_dns'
                    ? 6
                    : 7;
                return rank(a.id) - rank(b.id);
              });
            const activeQuotaProduct =
              quotaTab !== 'free_test_ovpn' && quotaTab !== 'purchased_ovpn'
                ? paidServicesForQuota.find((p) => p.id === quotaTab) || paidServicesForQuota[0]
                : undefined;

            return (
              <div className="bg-slate-900/95 p-5 rounded-2xl border border-slate-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                      <Database className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-bold text-white">مدیریت نام، قیمت، حجم و مدت اشتراک سرویس‌ها</h3>
                      <p className="text-[11px] text-slate-400">
                        نام سرویس‌ها، عنوان دکمه در منوی ربات، نام تک‌تک تعرفه‌ها، قیمت، حجم و مدت اعتبار را به صورت دستی تغییر دهید؛ تغییرات بلافاصله در ربات و فاکتورها اعمال می‌شوند.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                    {paidServicesForQuota.map((srv) => {
                      const isActive = quotaTab === srv.id;
                      const label =
                        srv.id === 'srv_openvpn'
                          ? `اشتراک‌های ${srv.name}`
                          : srv.name;
                      return (
                        <button
                          key={srv.id}
                          type="button"
                          onClick={() => setQuotaTab(srv.id)}
                          className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                            isActive
                              ? srv.id === 'srv_wireguard_volume'
                                ? 'bg-emerald-600 text-white'
                                : 'bg-cyan-600 text-white'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setQuotaTab('free_test_ovpn')}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        quotaTab === 'free_test_ovpn' ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      تست رایگان OpenVPN
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setQuotaTab('purchased_ovpn');
                        loadPurchasedOpenVpnSubs();
                      }}
                      className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                        quotaTab === 'purchased_ovpn' ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      اشتراک‌های خریداری‌شده OpenVPN ({ovpnSubsList.length})
                    </button>
                  </div>
                </div>

                {quotaNotice && (
                  <div
                    className={`p-3 rounded-xl border text-xs flex items-center gap-2 ${
                      quotaNotice.type === 'success'
                        ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                        : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                    }`}
                  >
                    {quotaNotice.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertTriangle className="w-4 h-4 shrink-0" />}
                    <span>{quotaNotice.text}</span>
                  </div>
                )}

                {/* Dynamic Service & Plans Editor (works for OpenVPN, WireGuard Volume, WireGuard Unlimited, DNS, and any custom service) */}
                {activeQuotaProduct && (() => {
                  const draft = serviceDrafts[activeQuotaProduct.id] || {
                    name: activeQuotaProduct.name,
                    buttonText: activeQuotaProduct.name,
                    priceToman: Number(activeQuotaProduct.priceToman || 0),
                    plans: (activeQuotaProduct.plans || []).map((pl) => ({ ...pl }))
                  };

                  return (
                    <div className="space-y-4">
                      {/* Service Name, Bot Button Label & Base Price */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 p-3.5 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">نام نمایشی سرویس:</label>
                          <input
                            type="text"
                            value={draft.name}
                            onChange={(e) => {
                              dirtyDraftIdsRef.current.add(activeQuotaProduct.id);
                              markConfigEditingActive();
                              const val = e.target.value;
                              setServiceDrafts((prev) => ({
                                ...prev,
                                [activeQuotaProduct.id]: { ...(prev[activeQuotaProduct.id] || draft), name: val }
                              }));
                            }}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-white font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">عنوان دکمه سرویس در منوی ربات:</label>
                          <input
                            type="text"
                            value={draft.buttonText}
                            onChange={(e) => {
                              dirtyDraftIdsRef.current.add(activeQuotaProduct.id);
                              markConfigEditingActive();
                              const val = e.target.value;
                              setServiceDrafts((prev) => ({
                                ...prev,
                                [activeQuotaProduct.id]: { ...(prev[activeQuotaProduct.id] || draft), buttonText: val }
                              }));
                            }}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-lg px-2.5 py-1.5 text-cyan-200 font-semibold"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 block mb-1">مبلغ پایه سرویس (تومان):</label>
                          <input
                            type="number"
                            min={0}
                            value={draft.priceToman}
                            onChange={(e) => {
                              dirtyDraftIdsRef.current.add(activeQuotaProduct.id);
                              markConfigEditingActive();
                              const val = Number(e.target.value);
                              setServiceDrafts((prev) => ({
                                ...prev,
                                [activeQuotaProduct.id]: { ...(prev[activeQuotaProduct.id] || draft), priceToman: val }
                              }));
                            }}
                            className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-emerald-300 font-mono text-center"
                          />
                        </div>
                      </div>

                      {/* Sub-Plans Grid */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {draft.plans.map((pl) => {
                          const isUnl = Boolean(pl.isUnlimited);
                          return (
                            <div key={pl.id} className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-2.5 text-xs">
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex-1">
                                  <label className="text-[10px] text-slate-400 block mb-1">نام تعرفه (قابل ویرایش دستی):</label>
                                  <input
                                    type="text"
                                    value={pl.name}
                                    onChange={(e) => handleUpdateDraftPlan(activeQuotaProduct.id, pl.id, { name: e.target.value })}
                                    className="w-full bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-lg px-2.5 py-1.5 text-emerald-300 font-bold"
                                  />
                                </div>
                                <div className="flex items-center gap-2 pt-4 shrink-0">
                                  <label className="inline-flex items-center gap-1.5 text-[11px] text-slate-300 cursor-pointer">
                                    <input
                                      type="checkbox"
                                      checked={isUnl}
                                      onChange={(e) =>
                                        handleUpdateDraftPlan(activeQuotaProduct.id, pl.id, {
                                          isUnlimited: e.target.checked,
                                          trafficGB: e.target.checked ? 0 : Math.max(1, Number(pl.trafficGB) || 20)
                                        })
                                      }
                                      className="accent-emerald-500"
                                    />
                                    <span>نامحدود</span>
                                  </label>
                                  {draft.plans.length > 1 && (
                                    <button
                                      type="button"
                                      onClick={() => handleRemoveDraftPlan(activeQuotaProduct.id, pl.id)}
                                      title="حذف این تعرفه"
                                      className="p-1.5 rounded-lg bg-slate-900 hover:bg-rose-950/60 text-rose-400 border border-slate-700 cursor-pointer"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  )}
                                </div>
                              </div>

                              <div className="grid grid-cols-3 gap-2">
                                <div>
                                  <label className="text-[10px] text-slate-400 block mb-1">حجم (GB)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    disabled={isUnl}
                                    value={isUnl ? 0 : Number(pl.trafficGB || 0)}
                                    onChange={(e) =>
                                      handleUpdateDraftPlan(activeQuotaProduct.id, pl.id, { trafficGB: Number(e.target.value) })
                                    }
                                    className="w-full bg-slate-900 border border-slate-700 disabled:opacity-40 rounded-lg p-1.5 text-white font-mono text-center"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-slate-400 block mb-1">مدت (روز)</label>
                                  <input
                                    type="number"
                                    min={1}
                                    value={Number(pl.durationDays || 30)}
                                    onChange={(e) =>
                                      handleUpdateDraftPlan(activeQuotaProduct.id, pl.id, { durationDays: Number(e.target.value) })
                                    }
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-white font-mono text-center"
                                  />
                                </div>
                                <div>
                                  <label className="text-[10px] text-slate-400 block mb-1">قیمت (تومان)</label>
                                  <input
                                    type="number"
                                    min={0}
                                    value={Number(pl.priceToman || 0)}
                                    onChange={(e) =>
                                      handleUpdateDraftPlan(activeQuotaProduct.id, pl.id, { priceToman: Number(e.target.value) })
                                    }
                                    className="w-full bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-emerald-300 font-mono text-center"
                                  />
                                  <span className="text-[10px] text-slate-500 font-mono block text-center mt-0.5">
                                    {(Math.max(0, Number(pl.priceToman || 0)) * 10).toLocaleString('fa-IR')} ریال
                                  </span>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddDraftPlan(activeQuotaProduct.id)}
                          className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <PlusCircle className="w-3.5 h-3.5" />
                          <span>افزودن تعرفه جدید به {draft.name}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleSaveServiceAndPlans(activeQuotaProduct.id)}
                          className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                        >
                          <Save className="w-3.5 h-3.5" />
                          <span>ذخیره و اعمال آنی تغییرات «{draft.name}»</span>
                        </button>
                      </div>
                    </div>
                  );
                })()}

            {/* Sub-tab 3: Free Test OpenVPN */}
            {quotaTab === 'free_test_ovpn' && (
              <form onSubmit={handleSaveFreeTestOpenVpnQuota} className="p-4 rounded-xl bg-slate-950/70 border border-slate-800 space-y-4 text-xs">
                <div className="text-slate-300 leading-relaxed">
                  مشخصات استاندارد تست رایگان OpenVPN برابر <b>۵۰۰ مگابایت / ۳ ساعت</b> است. زمان انقضا دقیقاً از لحظه تحویل موفق محاسبه شده و پس از اتمام، سرویس به‌صورت خودکار از پنل و سرور حذف/غیرفعال می‌شود.
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1.5">حجم تست (مگابایت):</label>
                    <input
                      type="number"
                      min={1}
                      disabled={freeTestOvpnUnlimited}
                      value={freeTestOvpnUnlimited ? 0 : freeTestOvpnMB}
                      onChange={(e) => setFreeTestOvpnMB(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 disabled:opacity-40 rounded-lg p-2 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1.5">مدت اعتبار (ساعت):</label>
                    <input
                      type="number"
                      min={1}
                      max={8760}
                      value={freeTestOvpnHours}
                      onChange={(e) => setFreeTestOvpnHours(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg p-2 text-amber-300 font-mono"
                    />
                  </div>
                  <label className="inline-flex items-center gap-2 p-2.5 rounded-lg bg-slate-900 border border-slate-700 cursor-pointer text-slate-200">
                    <input
                      type="checkbox"
                      checked={freeTestOvpnUnlimited}
                      onChange={(e) => setFreeTestOvpnUnlimited(e.target.checked)}
                      className="accent-indigo-500"
                    />
                    <span>حجم نامحدود باشد</span>
                  </label>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={savingFreeTestOvpn}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>{savingFreeTestOvpn ? 'در حال ذخیره...' : 'ذخیره تنظیمات تست رایگان OpenVPN'}</span>
                  </button>
                </div>
              </form>
            )}

            {/* Sub-tab 4: Purchased OpenVPN Subscriptions */}
            {quotaTab === 'purchased_ovpn' && (
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-[11px]">
                    لیست اشتراک‌های فعال و قبلی OpenVPN مشتریان (با قابلیت ویرایش مستقیم حجم، مدت اعتبار و همگام‌سازی زنده با پنل OpenVPN):
                  </span>
                  <button
                    type="button"
                    onClick={loadPurchasedOpenVpnSubs}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingOvpnSubs ? 'animate-spin' : ''}`} />
                    <span>بروزرسانی لیست</span>
                  </button>
                </div>

                {ovpnSubsList.length === 0 ? (
                  <div className="p-6 rounded-xl bg-slate-950/60 border border-slate-800 text-center text-slate-400">
                    در حال حاضر هیچ اشتراک OpenVPN خریداری‌شده یا تست فعالی برای کاربران ثبت نشده است.
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
                    {ovpnSubsList.map((entry) => {
                      const s = entry.subscription;
                      const key = `${entry.userId}:${s.id}`;
                      const draft = subDrafts[key] || { unit: 'GB' as const, amount: 42, isUnlimited: false, durationDays: 30, resetUsage: false };
                      const isBusy = savingSubId === key;
                      const quotaLabel = s.isUnlimited
                        ? 'نامحدود'
                        : Number(s.trafficTotalMB || 0) > 0 && Number(s.trafficTotalMB || 0) < 1000
                        ? `${Number(s.trafficTotalMB).toLocaleString('fa-IR')} MB`
                        : `${Number(s.trafficTotalGB || 0).toLocaleString('fa-IR')} GB`;

                      return (
                        <div key={key} className="p-3.5 rounded-xl bg-slate-950/75 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-bold text-white">{entry.customerName}</span>
                              <span className="font-mono text-[10px] px-2 py-0.5 rounded bg-slate-800 text-slate-300">{entry.telegramId}</span>
                              {entry.isFreeTest && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">تست رایگان</span>
                              )}
                              {entry.isPremiumGift && (
                                <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">هدیه پریمیوم</span>
                              )}
                              {s.gasslightUsername && (
                                <span className="font-mono text-[10px] text-cyan-300">پنل: {s.gasslightUsername}</span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">
                              {s.serviceName} · سهمیه فعلی: <b className="text-emerald-300">{quotaLabel}</b> · مصرف: <b>{Number(s.trafficUsedGB || 0).toFixed(2)} GB</b> · انقضا:{' '}
                              <b>
                                {s.expiresAt
                                  ? `${new Date(s.expiresAt).toLocaleString('fa-IR', { dateStyle: 'short', timeStyle: 'short' })}${
                                      entry.isFreeTest && s.expiresAt
                                        ? (() => {
                                            const diffMs = new Date(s.expiresAt).getTime() - Date.now();
                                            if (diffMs <= 0) return ' (منقضی شده)';
                                            const h = Math.floor(diffMs / 3600000);
                                            const m = Math.floor((diffMs % 3600000) / 60000);
                                            return ` (${h} ساعت و ${m} دقیقه باقی‌مانده)`;
                                          })()
                                        : ''
                                    }`
                                  : 'نامشخص'}
                              </b>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer px-2 py-1 rounded bg-slate-900 border border-slate-700">
                              <input
                                type="checkbox"
                                checked={draft.isUnlimited}
                                onChange={(e) => setSubDrafts((p) => ({ ...p, [key]: { ...draft, isUnlimited: e.target.checked } }))}
                                className="accent-cyan-500"
                              />
                              <span>نامحدود</span>
                            </label>
                            <input
                              type="number"
                              min={1}
                              disabled={draft.isUnlimited}
                              value={draft.isUnlimited ? 0 : draft.amount}
                              onChange={(e) => setSubDrafts((p) => ({ ...p, [key]: { ...draft, amount: Number(e.target.value) } }))}
                              className="w-20 bg-slate-900 border border-slate-700 disabled:opacity-40 rounded-lg p-1.5 text-white font-mono text-center"
                            />
                            <select
                              disabled={draft.isUnlimited}
                              value={draft.unit}
                              onChange={(e) => setSubDrafts((p) => ({ ...p, [key]: { ...draft, unit: e.target.value as 'GB' | 'MB' } }))}
                              className="bg-slate-900 border border-slate-700 disabled:opacity-40 rounded-lg p-1.5 text-white font-mono"
                            >
                              <option value="GB">GB</option>
                              <option value="MB">MB</option>
                            </select>
                            <input
                              type="number"
                              min={1}
                              value={draft.durationDays}
                              onChange={(e) => setSubDrafts((p) => ({ ...p, [key]: { ...draft, durationDays: Number(e.target.value) } }))}
                              title="مدت اعتبار (روز)"
                              className="w-16 bg-slate-900 border border-slate-700 rounded-lg p-1.5 text-amber-300 font-mono text-center"
                            />
                            <span className="text-[10px] text-slate-400">روز</span>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleSavePurchasedSubQuota(entry)}
                              className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-white font-bold cursor-pointer"
                            >
                              {isBusy ? '...' : 'اعمال'}
                            </button>
                            {s.gasslightUsername && (
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleSyncPurchasedSub(entry)}
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 cursor-pointer"
                                title="همگام‌سازی با پنل OpenVPN"
                              >
                                <RefreshCw className={`w-3.5 h-3.5 ${isBusy ? 'animate-spin' : ''}`} />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
              </div>
            );
          })()}

          {orderingNotice && (
            <div
              className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-[60] max-w-md w-[92vw] px-4 py-3 rounded-2xl border shadow-2xl text-xs font-bold flex items-center justify-between gap-3 ${
                orderingNotice.type === 'success'
                  ? 'bg-emerald-950/95 border-emerald-500/60 text-emerald-200'
                  : 'bg-rose-950/95 border-rose-500/60 text-rose-200'
              }`}
            >
              <span>{orderingNotice.text}</span>
              <button
                type="button"
                onClick={() => setOrderingNotice(null)}
                className="text-[11px] opacity-80 hover:opacity-100 cursor-pointer shrink-0"
              >
                بستن
              </button>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">
              فهرست سرویس‌ها و تعرفه‌های فروشگاه ({products.filter((p) => !p.isWebBrowsing && !p.id.startsWith('srv_web_')).length} سرویس)
            </h3>
            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span> 🟢 فعال</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-amber-500"></span> 🟡 در حال به‌روزرسانی</span>
              <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span> 🔴 غیرفعال / قفل</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.filter((p) => !p.isWebBrowsing && !p.id.startsWith('srv_web_')).map((p) => {
              const isGreen = p.status === 'ACTIVE';
              const isYellow = p.status === 'UPDATING';

              return (
                <div
                  key={p.id}
                  className={`p-5 rounded-2xl border transition-all ${
                    isGreen
                      ? 'bg-slate-900 border-slate-800'
                      : isYellow
                      ? 'bg-amber-950/15 border-amber-800/40'
                      : 'bg-rose-950/15 border-rose-800/40'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5">
                      <div className="w-9 h-9 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center font-bold">
                        {p.category === 'WireGuard' && <Zap className="w-4 h-4 text-emerald-400" />}
                        {p.category === 'AmneziaWG' && <Shield className="w-4 h-4 text-indigo-400" />}
                        {p.category === 'OpenVPN' && <Lock className="w-4 h-4 text-cyan-400" />}
                        {p.category === 'DNS مستقل' && <Radio className="w-4 h-4 text-amber-400" />}
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white">{p.name}</h4>
                        <span className="text-[11px] px-2 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700">
                          {p.category}
                        </span>
                      </div>
                    </div>

                    {/* 3 State Toggle Buttons */}
                    <div className="flex items-center bg-slate-800/80 p-1 rounded-xl border border-slate-700/60 text-xs gap-1">
                      <button
                        onClick={() => openStatusModal(p, 'ACTIVE')}
                        title="فعال‌سازی سرویس (سبز)"
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                          p.status === 'ACTIVE'
                            ? 'bg-emerald-500 text-slate-950 shadow-md font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        🟢
                      </button>
                      <button
                        onClick={() => openStatusModal(p, 'UPDATING')}
                        title="به‌روزرسانی سرویس (زرد)"
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                          p.status === 'UPDATING'
                            ? 'bg-amber-500 text-slate-950 shadow-md font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        🟡
                      </button>
                      <button
                        onClick={() => openStatusModal(p, 'LOCKED')}
                        title="غیرفعال / قفل کردن سرویس (قرمز)"
                        className={`w-7 h-7 rounded-lg flex items-center justify-center transition-all cursor-pointer ${
                          p.status === 'LOCKED'
                            ? 'bg-rose-500 text-slate-950 shadow-md font-bold'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        🔴
                      </button>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 line-clamp-2 mb-3 leading-relaxed">
                    {p.description}
                  </p>

                  {/* Status Custom Message if not active */}
                  {p.status !== 'ACTIVE' && p.statusMessage && (
                    <div className="mb-3 p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 text-xs text-amber-300 flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{p.statusMessage}</span>
                    </div>
                  )}

                  {/* Sub-plans with independent direct price editing */}
                  {p.plans && p.plans.length > 0 && (
                    <div className="mb-3 space-y-2 p-2.5 rounded-xl bg-slate-950/60 border border-slate-800/80">
                      <span className="text-[11px] text-slate-400 font-semibold block">
                        تعرفه‌ها و تغییر قیمت مستقیم (گران‌ترین به ارزان‌ترین):
                      </span>
                      {[...p.plans]
                        .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0))
                        .map((pl) => {
                          const currentPlanPrice =
                            inlineCardPrices[p.id]?.planPrices?.[pl.id] ?? Number(pl.priceToman || 0);
                          return (
                            <div key={pl.id} className="flex items-center justify-between gap-2 text-xs text-slate-200">
                              <span className="truncate">{pl.name}:</span>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <input
                                  type="number"
                                  min={0}
                                  step={1000}
                                  value={currentPlanPrice}
                                  onChange={(e) => {
                                    dirtyInlineIdsRef.current.add(p.id);
                                    markConfigEditingActive();
                                    const nextVal = Math.max(0, Number(e.target.value) || 0);
                                    setInlineCardPrices((prev) => ({
                                      ...prev,
                                      [p.id]: {
                                        priceToman: prev[p.id]?.priceToman ?? Number(p.priceToman || 0),
                                        planPrices: {
                                          ...(prev[p.id]?.planPrices || {}),
                                          [pl.id]: nextVal
                                        }
                                      }
                                    }));
                                  }}
                                  className="w-28 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1 text-emerald-400 font-mono text-left text-xs"
                                />
                                <span className="text-[10px] text-slate-500">تومان</span>
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}

                  {/* Pricing and Action Footer */}
                  <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2">
                      <div>
                        <span className="text-slate-400 block text-[11px]">مبلغ پایه (تومان):</span>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={inlineCardPrices[p.id]?.priceToman ?? Number(p.priceToman || 0)}
                          onChange={(e) => {
                            dirtyInlineIdsRef.current.add(p.id);
                            markConfigEditingActive();
                            const nextVal = Math.max(0, Number(e.target.value) || 0);
                            setInlineCardPrices((prev) => ({
                              ...prev,
                              [p.id]: {
                                priceToman: nextVal,
                                planPrices: prev[p.id]?.planPrices || {}
                              }
                            }));
                          }}
                          className="w-32 bg-slate-950 border border-slate-700 rounded-lg px-2 py-1 text-emerald-400 font-bold text-xs font-mono"
                        />
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          dirtyInlineIdsRef.current.delete(p.id);
                          const draft = inlineCardPrices[p.id];
                          const nextBase = Math.max(0, Number(draft?.priceToman ?? p.priceToman ?? 0));
                          const updatedPlans = (p.plans || []).map((pl) => ({
                            ...pl,
                            priceToman: Math.max(
                              0,
                              Number(draft?.planPrices?.[pl.id] ?? pl.priceToman ?? 0)
                            )
                          }));
                          updateProduct(p.id, {
                            priceToman: nextBase,
                            ...(updatedPlans.length > 0 ? { plans: updatedPlans } : {})
                          });
                          setInlineSavedServiceId(p.id);
                          setTimeout(() => setInlineSavedServiceId((cur) => (cur === p.id ? null : cur)), 2500);
                        }}
                        className="mt-4 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                        title="ذخیره مستقیم قیمت سرویس و تعرفه‌ها در منوی ربات، فاکتور و سفارشات"
                      >
                        <Save className="w-3 h-3" />
                        <span>{inlineSavedServiceId === p.id ? 'ذخیره شد ✓' : 'ذخیره قیمت'}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openEditProductModal(p)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all cursor-pointer"
                        title="ویرایش مشخصات"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="p-2 rounded-xl bg-slate-800 hover:bg-rose-950/40 text-rose-400 border border-slate-700 transition-all cursor-pointer"
                        title="حذف سرویس"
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

      {/* TAB 2: SERVERS */}
      {activeTab === 'servers' && (
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-900/40 flex items-start gap-3 text-xs text-blue-200 leading-relaxed">
            <Info className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white mb-1">سرورها و زیرساخت استخراج‌شده از مرجع فنی</p>
              لوکیشن‌ها و رنج‌های آی‌پی زیر مستقیماً بر اساس مستندات فنی فایل مرجع تنظیم شده‌اند. هیچ سرور یا آی‌پی ساختگی در لیست قرار نگرفته است. شما می‌توانید در آینده از طریق دکمه «افزودن سرور جدید»، سرورهای تازه را با پورت‌ها و رنج‌های اختصاصی اضافه نمایید.
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {servers.map((s) => (
              <div
                key={s.id}
                className={`p-4 rounded-2xl border transition-all ${
                  s.isActive
                    ? 'bg-slate-900 border-slate-800'
                    : 'bg-slate-950/60 border-slate-800/50 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{s.flag}</span>
                    <div>
                      <h4 className="text-sm font-bold text-white">{s.name}</h4>
                      <span className="text-[11px] font-mono text-slate-400">{s.code}</span>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleServer(s.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      s.isActive
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    {s.isActive ? 'فعال 🟢' : 'غیرفعال ⚪'}
                  </button>
                </div>

                <div className="space-y-1.5 text-xs text-slate-300 py-2 border-y border-slate-800 my-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">رنج آی‌پی:</span>
                    <span className="font-mono text-cyan-300 font-bold">{s.ipRange}.x.x</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">پورت WireGuard:</span>
                    <span className="font-mono text-emerald-400">{s.portWireguard}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">پورت OpenVPN:</span>
                    <span className="font-mono text-indigo-400">{s.portOpenvpn}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-slate-400">مقادیر MTU:</span>
                    <span className="font-mono text-slate-300">{(s.mtuList || [1280, 1380, 1420]).join(', ')}</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1 flex-wrap">
                    {(s.supportedProtocols || ['WireGuard', 'AmneziaWG', 'OpenVPN', 'StandaloneDNS']).map((pr) => (
                      <span key={pr} className="text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-300 border border-slate-700">
                        {pr === 'StandaloneDNS' ? 'DNS' : pr}
                      </span>
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => openEditServerModal(s)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="ویرایش سرور"
                    >
                      <Edit2 className="w-3 h-3" />
                    </button>
                    <button
                      onClick={() => deleteServer(s.id)}
                      className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-900/40 text-rose-400"
                      title="حذف سرور"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: EXTERNAL OPENVPN PANEL INTEGRATION */}
      {activeTab === 'openvpn_integration' && (
        <div className="space-y-5">
          {ovpnNotice && (
            <div
              className={`p-4 rounded-xl border text-xs flex items-center gap-3 ${
                ovpnNotice.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
              }`}
            >
              {ovpnNotice.type === 'success' ? (
                <CheckCircle2 className="w-5 h-5 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 shrink-0" />
              )}
              <span>{ovpnNotice.text}</span>
            </div>
          )}

          {/* Status Overview */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block">وضعیت پل اتصال خودکار</span>
              <span className={`text-sm font-bold mt-1 block ${ovpnEnabled ? 'text-emerald-400' : 'text-slate-300'}`}>
                {ovpnEnabled ? '🟢 فعال — تحویل خودکار در ربات' : '⚪ غیرفعال'}
              </span>
            </div>
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block">موجودی فعلی فایل .ovpn در انبار</span>
              <span className="text-sm font-bold text-cyan-400 font-mono mt-1 block">{ovpnStockCount} عدد</span>
            </div>
            <div className="bg-slate-900 p-4 rounded-2xl border border-slate-800">
              <span className="text-[11px] text-slate-400 block">سفارش‌های OpenVPN در صف انتظار</span>
              <span className="text-sm font-bold text-amber-400 font-mono mt-1 block">{ovpnWaitingCount} سفارش</span>
            </div>
          </div>

          {/* Form: Outbound API Connection */}
          <form onSubmit={handleSaveOpenVpnIntegration} className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                  <Link2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">اتصال مستقیم به API پنل ساخت OpenVPN شما</h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    هنگام تایید خرید OpenVPN در ربات، پنل مدیریت به‌صورت خودکار به پنل شما متصل شده، فایل <span className="font-mono text-cyan-300">.ovpn</span> را می‌گیرد و به مشتری در تلگرام تحویل می‌دهد.
                  </p>
                </div>
              </div>

              <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/80 border border-slate-700 cursor-pointer text-xs font-bold text-white shrink-0">
                <input
                  type="checkbox"
                  checked={ovpnEnabled}
                  onChange={(e) => setOvpnEnabled(e.target.checked)}
                  className="w-4 h-4 accent-cyan-500"
                />
                <span>اتصال خودکار فعال باشد</span>
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block text-slate-300 mb-1.5 font-semibold">نوع پنل و روش اتصال:</label>
                <select
                  value={ovpnMode}
                  onChange={(e) => setOvpnMode(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                >
                  <option value="gasslight">پنل آماده GassLight (پیشنهادی — بدون نیاز به API Key)</option>
                  <option value="both">حالت پیشرفته: API دلخواه + وب‌هوک دریافتی</option>
                  <option value="outbound_api">حالت پیشرفته: فقط API مستقیم</option>
                  <option value="inbound_webhook">حالت پیشرفته: فقط وب‌هوک پوش</option>
                </select>
              </div>

              {ovpnMode === 'gasslight' ? (
                <div>
                  <label className="block text-slate-300 mb-1.5 font-semibold">پروتکل خروجی OpenVPN هنگام ساخت کاربر:</label>
                  <select
                    value={ovpnGasslightProto}
                    onChange={(e) => setOvpnGasslightProto(e.target.value as 'udp' | 'tcp' | 'both')}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="udp">UDP (ارسال مستقیم فایل .ovpn — سریع‌ترین و پیشنهادی)</option>
                    <option value="tcp">TCP (ارسال مستقیم فایل .ovpn)</option>
                    <option value="both">هر دو UDP و TCP (ارسال فایل .zip حاوی هر دو کانفیگ)</option>
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-slate-300 mb-1.5 font-semibold">برچسب سرور پیش‌فرض ارسالی به پنل:</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="germany"
                    value={ovpnDefaultServerTag}
                    onChange={(e) => setOvpnDefaultServerTag(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
              )}
            </div>

            {ovpnMode === 'gasslight' && (
              <div className="space-y-4 p-4 rounded-xl bg-emerald-950/20 border border-emerald-800/40 text-xs">
                <div className="text-emerald-200 leading-relaxed">
                  ✨ <strong>اتصال مستقیم و آماده به پنل GassLight:</strong> بدون نیاز به API Key، وب‌هوک یا نصب اسکریپت روی سرور! فقط آدرس، نام کاربری و رمز ورود پنل خودتان را وارد کنید تا ربات خودش بعد از هر خرید، کاربر با حجم و مدت پلن بسازد و فایل <code className="font-mono">.ovpn</code> را بفرستد.
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">آدرس پنل شما (URL):</label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="http://82.115.20.115:8088"
                      value={ovpnPanelUrl}
                      onChange={(e) => setOvpnPanelUrl(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">نام کاربری ورود به پنل (Username):</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="admin"
                      value={ovpnPanelUsername}
                      onChange={(e) => setOvpnPanelUsername(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">
                      رمز عبور ورود به پنل {ovpnHasPanelPassword && ovpnMaskedPanelPassword ? `(ثبت‌شده: ${ovpnMaskedPanelPassword})` : ''}:
                    </label>
                    <input
                      type="password"
                      dir="ltr"
                      placeholder={ovpnHasPanelPassword ? 'برای تغییر، رمز جدید وارد کنید' : 'رمز ورود به پنل OpenVPN'}
                      value={ovpnPanelPasswordInput}
                      onChange={(e) => setOvpnPanelPasswordInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={ovpnPreferLiveApi}
                    onChange={(e) => setOvpnPreferLiveApi(e.target.checked)}
                    className="w-4 h-4 accent-emerald-500"
                  />
                  <span>در هر خرید OpenVPN به‌صورت آنلاین اکانت اختصاصی جدید از پنل GassLight بسازد</span>
                </label>

                {ovpnLastTestMessage && (
                  <div className={`p-2.5 rounded-lg border text-[11px] ${ovpnLastTestOk ? 'bg-emerald-950/40 border-emerald-700/50 text-emerald-300' : 'bg-amber-950/30 border-amber-800/40 text-amber-300'}`}>
                    آخرین نتیجه تست: {ovpnLastTestMessage}
                  </div>
                )}
              </div>
            )}

            {(ovpnMode === 'outbound_api' || ovpnMode === 'both') && (
              <div className="space-y-4 p-4 rounded-xl bg-slate-950/60 border border-slate-800 text-xs">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                  <div className="md:col-span-3">
                    <label className="block text-slate-300 mb-1.5 font-semibold">آدرس API ساخت اکانت در پنل OpenVPN شما (URL):</label>
                    <input
                      type="url"
                      dir="ltr"
                      placeholder="https://your-ovpn-panel.example.com/api/create-client"
                      value={ovpnApiUrl}
                      onChange={(e) => setOvpnApiUrl(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">متد درخواست (HTTP):</label>
                    <select
                      value={ovpnHttpMethod}
                      onChange={(e) => setOvpnHttpMethod(e.target.value as 'POST' | 'GET')}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    >
                      <option value="POST">POST (JSON)</option>
                      <option value="GET">GET (Query)</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">نام هدر احراز هویت:</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="Authorization یا X-API-Key"
                      value={ovpnAuthHeaderName}
                      onChange={(e) => setOvpnAuthHeaderName(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">پیشوند هدر (Prefix):</label>
                    <input
                      type="text"
                      dir="ltr"
                      placeholder="Bearer  (یا خالی بگذارید)"
                      value={ovpnAuthPrefix}
                      onChange={(e) => setOvpnAuthPrefix(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1.5 font-semibold">
                      کلید API پنل شما {ovpnHasApiKey && ovpnMaskedApiKey ? `(ثبت‌شده: ${ovpnMaskedApiKey})` : ''}:
                    </label>
                    <input
                      type="password"
                      dir="ltr"
                      placeholder={ovpnHasApiKey ? 'برای تغییر، کلید جدید وارد کنید' : 'توکن یا کلید مخفی پنل OpenVPN'}
                      value={ovpnApiKeyInput}
                      onChange={(e) => setOvpnApiKeyInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    />
                  </div>
                </div>

                <label className="flex items-center gap-2 text-slate-300 cursor-pointer pt-1">
                  <input
                    type="checkbox"
                    checked={ovpnPreferLiveApi}
                    onChange={(e) => setOvpnPreferLiveApi(e.target.checked)}
                    className="w-4 h-4 accent-cyan-500"
                  />
                  <span>اولویت با ساخت آنلاین و آنی از پنل OpenVPN (حتی اگر در انبار دستی کانفیگ موجود باشد، مستقیم از پنل بسازد)</span>
                </label>

                {ovpnLastTestMessage && (
                  <div className={`p-2.5 rounded-lg border text-[11px] ${ovpnLastTestOk ? 'bg-emerald-950/30 border-emerald-800/40 text-emerald-300' : 'bg-amber-950/30 border-amber-800/40 text-amber-300'}`}>
                    آخرین نتیجه تست: {ovpnLastTestMessage}
                  </div>
                )}
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              {(ovpnMode === 'gasslight' || ovpnMode === 'outbound_api' || ovpnMode === 'both') && (
                <button
                  type="button"
                  onClick={handleTestOpenVpnConnection}
                  disabled={ovpnTesting || (ovpnMode === 'gasslight' ? !ovpnPanelUrl.trim() : !ovpnApiUrl.trim())}
                  className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-cyan-300 border border-cyan-500/30 text-xs font-bold flex items-center gap-2 cursor-pointer transition-all"
                >
                  <Send className="w-4 h-4" />
                  <span>{ovpnTesting ? 'در حال تست...' : 'تست ورود و ارتباط با پنل OpenVPN'}</span>
                </button>
              )}

              <button
                type="submit"
                disabled={ovpnSaving}
                className="px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-cyan-600/20 cursor-pointer transition-all"
              >
                <Check className="w-4 h-4" />
                <span>{ovpnSaving ? 'در حال ذخیره...' : 'ذخیره تنظیمات اتصال خودکار'}</span>
              </button>
            </div>
          </form>

          {/* Inbound Webhook + Developer Setup Guide (shown in advanced modes) */}
          {ovpnMode !== 'gasslight' && (
          <div className="bg-slate-900/90 p-6 rounded-2xl border border-slate-800 space-y-4 text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-800">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-indigo-500/15 border border-indigo-500/30 flex items-center justify-center text-indigo-400">
                  <KeyRound className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">روش دوم: ارسال خودکار فایل .ovpn از پنل شما به ربات (Webhook Push)</h4>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    اگر پنل شما خودش کانفیگ‌ها را می‌سازد، کافی است آن‌ها را به آدرس زیر POST کند تا خودکار شارژ و به خریداران در انتظار تحویل داده شوند.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleRotateWebhookSecret}
                disabled={ovpnRotating}
                className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shrink-0"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span>{ovpnRotating ? 'در حال ساخت...' : 'تولید کلید امنیتی وب‌هوک جدید'}</span>
              </button>
            </div>

            {ovpnFreshWebhookSecret && (
              <div className="p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/40 space-y-1.5">
                <div className="font-bold text-emerald-300">✅ کلید وب‌هوک جدید ساخته شد (همین الان کپی و در پنل OpenVPN خود قرار دهید):</div>
                <div className="flex items-center justify-between gap-2 bg-slate-950 p-2 rounded-lg border border-slate-800">
                  <code className="font-mono text-emerald-200 break-all" dir="ltr">{ovpnFreshWebhookSecret}</code>
                  <button
                    type="button"
                    onClick={() => handleCopyText('secret', ovpnFreshWebhookSecret)}
                    className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] flex items-center gap-1 shrink-0 cursor-pointer"
                  >
                    {copiedSnippet === 'secret' ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>کپی</span>
                  </button>
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400">آدرس وب‌هوک ربات (POST Endpoint):</span>
                <div className="flex items-center justify-between gap-2">
                  <code className="font-mono text-cyan-300 text-[11px] break-all" dir="ltr">
                    {`${window.location.origin}/api/integrations/openvpn/push-config`}
                  </code>
                  <button
                    type="button"
                    onClick={() => handleCopyText('webhook_url', `${window.location.origin}/api/integrations/openvpn/push-config`)}
                    className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[10px] cursor-pointer shrink-0"
                  >
                    {copiedSnippet === 'webhook_url' ? 'کپی شد' : 'کپی'}
                  </button>
                </div>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1">
                <span className="text-[11px] text-slate-400">وضعیت کلید امنیتی فعلی (Header: X-Webhook-Secret):</span>
                <div className="font-mono text-slate-200 text-[11px]" dir="ltr">
                  {ovpnHasWebhookSecret ? (ovpnMaskedWebhookSecret || 'تنظیم شده') : 'هنوز کلیدی تولید نشده است — دکمه بالا را بزنید'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 pt-1">
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-slate-200">نمونه درخواست خروجی ربات به پنل شما (Outbound JSON):</div>
                <pre className="text-[11px] font-mono text-emerald-300 overflow-x-auto leading-relaxed" dir="ltr">{`POST <آدرس API پنل شما>
Headers: { "Authorization": "Bearer <API_KEY>", "Content-Type": "application/json" }
Body:
{
  "action": "create_ovpn",
  "orderNumber": "ORD-123456",
  "telegramId": 123456789,
  "username": "tg_user",
  "trafficGB": 42,
  "durationDays": 30,
  "serverTag": "germany"
}
// پاسخ مورد انتظار پنل شما:
// { "ovpn": "client\\ndev tun\\nproto udp\\n...", "filename": "user_42gb.ovpn" }
// یا ارسال مستقیم متن خام فایل .ovpn با Content-Type: text/plain`}</pre>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="font-bold text-slate-200">نمونه ارسال کانفیگ از پنل شما به ربات (Inbound Webhook):</div>
                <pre className="text-[11px] font-mono text-sky-300 overflow-x-auto leading-relaxed" dir="ltr">{`POST ${window.location.origin}/api/integrations/openvpn/push-config
Headers: {
  "X-Webhook-Secret": "<کلید وب‌هوک شما>",
  "Content-Type": "application/json"
}
Body:
{
  "serverId": "srv_loc_de",
  "planId": "ovpn_42gb",
  "ovpn": "client\\ndev tun\\nproto udp\\nremote 1.2.3.4 1194\\n..."
}
// یا آرایه گروهی: { "configs": [{ "ovpn": "..." }, ...] }`}</pre>
              </div>
            </div>
          </div>
          )}
        </div>
      )}

      {/* MODAL: Add / Edit Product & Plans */}
      {isProductModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-2xl w-full max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">
              {editingProduct ? `ویرایش سرویس و تعرفه‌ها: ${editingProduct.name}` : 'افزودن محصول جدید'}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">نام سرویس:</label>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">عنوان دکمه در منوی ربات:</label>
                  <input
                    type="text"
                    value={buttonText}
                    onChange={(e) => setButtonText(e.target.value)}
                    placeholder="مثال: ⚡ WireGuard (حجمی)"
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-cyan-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">نوع پروتکل:</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ServiceType)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                  >
                    <option value="WireGuard">WireGuard</option>
                    <option value="AmneziaWG">AmneziaWG</option>
                    <option value="OpenVPN">OpenVPN</option>
                    <option value="DNS مستقل">DNS مستقل</option>
                  </select>
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">مبلغ پایه (تومان):</label>
                  <input
                    type="number"
                    value={priceToman}
                    onChange={(e) => setPriceToman(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-emerald-300 font-mono"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">مدت پایه (روز):</label>
                  <input
                    type="number"
                    value={durationDays}
                    onChange={(e) => setDurationDays(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">حجم پایه (GB - ۰ نامحدود):</label>
                  <input
                    type="number"
                    value={trafficGb}
                    onChange={(e) => setTrafficGb(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">توضیحات و مشخصات سرویس:</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                />
              </div>

              {/* Sub-plans editor */}
              <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-cyan-300">تعرفه‌های زیرمجموعه (ویرایش دستی نام، قیمت، حجم و مدت):</span>
                  <button
                    type="button"
                    onClick={() =>
                      setModalPlans((prev) => [
                        ...prev,
                        {
                          id: `${editingProduct?.id === 'srv_wireguard_volume' ? 'wgv_ded_' : `${editingProduct?.id || 'srv'}_plan_`}${Date.now().toString(36)}`,
                          name: 'تعرفه جدید',
                          priceToman: 100000,
                          durationDays: 30,
                          trafficGB: 20,
                          isUnlimited: false
                        }
                      ])
                    }
                    className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-cyan-300 border border-slate-700 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>افزودن تعرفه</span>
                  </button>
                </div>

                {modalPlans.length === 0 ? (
                  <p className="text-[11px] text-slate-400">
                    هیچ تعرفه زیرمجموعه‌ای ثبت نشده است (مبلغ پایه سرویس اعمال می‌شود). برای افزودن تعرفه روی دکمه بالا کلیک کنید.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {modalPlans.map((pl, idx) => (
                      <div key={pl.id || idx} className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 space-y-2">
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={pl.name}
                            placeholder="نام تعرفه"
                            onChange={(e) =>
                              setModalPlans((prev) =>
                                prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item))
                              )
                            }
                            className="flex-1 bg-slate-800 border border-slate-700 rounded-lg px-2.5 py-1.5 text-white font-semibold"
                          />
                          <label className="inline-flex items-center gap-1 text-[11px] text-slate-300 cursor-pointer shrink-0">
                            <input
                              type="checkbox"
                              checked={Boolean(pl.isUnlimited)}
                              onChange={(e) =>
                                setModalPlans((prev) =>
                                  prev.map((item, i) =>
                                    i === idx
                                      ? {
                                          ...item,
                                          isUnlimited: e.target.checked,
                                          trafficGB: e.target.checked ? 0 : Math.max(1, Number(item.trafficGB) || 20)
                                        }
                                      : item
                                  )
                                )
                              }
                              className="accent-emerald-500"
                            />
                            <span>نامحدود</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setModalPlans((prev) => prev.filter((_, i) => i !== idx))}
                            title="حذف تعرفه"
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-950/60 text-rose-400 border border-slate-700 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-3 gap-2">
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">قیمت (تومان)</label>
                            <input
                              type="number"
                              min={0}
                              value={Number(pl.priceToman || 0)}
                              onChange={(e) =>
                                setModalPlans((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, priceToman: Number(e.target.value) } : item))
                                )
                              }
                              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-emerald-300 font-mono text-center"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">حجم (GB)</label>
                            <input
                              type="number"
                              min={0}
                              disabled={Boolean(pl.isUnlimited)}
                              value={pl.isUnlimited ? 0 : Number(pl.trafficGB || 0)}
                              onChange={(e) =>
                                setModalPlans((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, trafficGB: Number(e.target.value) } : item))
                                )
                              }
                              className="w-full bg-slate-800 border border-slate-700 disabled:opacity-40 rounded-lg p-1.5 text-white font-mono text-center"
                            />
                          </div>
                          <div>
                            <label className="text-[10px] text-slate-400 block mb-0.5">مدت (روز)</label>
                            <input
                              type="number"
                              min={1}
                              value={Number(pl.durationDays || 30)}
                              onChange={(e) =>
                                setModalPlans((prev) =>
                                  prev.map((item, i) => (i === idx ? { ...item, durationDays: Number(e.target.value) } : item))
                                )
                              }
                              className="w-full bg-slate-800 border border-slate-700 rounded-lg p-1.5 text-white font-mono text-center"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsProductModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300 cursor-pointer"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold cursor-pointer"
                >
                  ذخیره سرویس و تعرفه‌ها
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Add / Edit Server */}
      {isServerModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white">
              {editingServer ? 'ویرایش سرور و لوکیشن' : 'افزودن سرور لوکیشن جدید'}
            </h3>

            <form onSubmit={handleSaveServer} className="space-y-3 text-xs">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-slate-300 mb-1">نام کشور / لوکیشن:</label>
                  <input
                    type="text"
                    placeholder="مثال: فنلاند"
                    value={serverName}
                    onChange={(e) => setServerName(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                    required
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">پرچم (Emoji):</label>
                  <input
                    type="text"
                    value={serverFlag}
                    onChange={(e) => setServerFlag(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white text-center text-lg"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">کد لاتین (شناسه):</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="finland"
                    value={serverCode}
                    onChange={(e) => setServerCode(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">رنج آی‌پی پایه:</label>
                  <input
                    type="text"
                    dir="ltr"
                    placeholder="62.237"
                    value={serverIpRange}
                    onChange={(e) => setServerIpRange(e.target.value)}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 mb-1">پورت WireGuard:</label>
                  <input
                    type="number"
                    value={serverPortWg}
                    onChange={(e) => setServerPortWg(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 mb-1">پورت OpenVPN:</label>
                  <input
                    type="number"
                    value={serverPortOvpn}
                    onChange={(e) => setServerPortOvpn(Number(e.target.value))}
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsServerModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-emerald-600 text-white font-bold"
                >
                  ثبت سرور
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: Switch Status with Custom Message */}
      {statusModalProduct && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-slate-900 border border-slate-800 rounded-3xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              تغییر وضعیت سرویس: {statusModalProduct.name}
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setTempStatus('ACTIVE')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    tempStatus === 'ACTIVE'
                      ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  🟢 فعال (Active)
                </button>
                <button
                  type="button"
                  onClick={() => setTempStatus('UPDATING')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    tempStatus === 'UPDATING'
                      ? 'bg-amber-500/20 text-amber-400 border-amber-500'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  🟡 در حال به‌روزرسانی
                </button>
                <button
                  type="button"
                  onClick={() => setTempStatus('LOCKED')}
                  className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${
                    tempStatus === 'LOCKED'
                      ? 'bg-rose-500/20 text-rose-400 border-rose-500'
                      : 'bg-slate-800 text-slate-400 border-slate-700'
                  }`}
                >
                  🔴 غیرفعال / قفل
                </button>
              </div>

              {tempStatus !== 'ACTIVE' && (
                <div>
                  <label className="block text-slate-300 mb-1">پیام اختصاصی ربات برای این وضعیت:</label>
                  <textarea
                    rows={3}
                    value={tempMessage}
                    onChange={(e) => setTempMessage(e.target.value)}
                    placeholder="پیامی که کاربر در هنگام کلیک روی این سرویس در ربات تلگرام مشاهده می‌کند..."
                    className="w-full bg-slate-800 border border-slate-700 rounded-xl p-2.5 text-white"
                  />
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setStatusModalProduct(null)}
                  className="px-4 py-2 rounded-xl bg-slate-800 text-slate-300"
                >
                  انصراف
                </button>
                <button
                  type="button"
                  onClick={handleSaveStatusModal}
                  className="px-5 py-2 rounded-xl bg-blue-600 text-white font-bold"
                >
                  اعمال وضعیت
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <SendDiscountModal
        isOpen={salesDiscountModalOpen}
        onClose={() => setSalesDiscountModalOpen(false)}
        initialMode={salesDiscountMode}
        onSent={(msg) => {
          setSalesDiscountNotice(msg);
          setTimeout(() => setSalesDiscountNotice(null), 6000);
        }}
      />
    </div>
  );
};
