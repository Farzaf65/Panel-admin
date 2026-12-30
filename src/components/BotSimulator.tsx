import React, { useState, useRef, useEffect } from 'react';
import {
  Smartphone,
  Send,
  X,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Image as ImageIcon,
  CreditCard,
  ShoppingBag,
  ArrowRight,
  Shield,
  Zap,
  Globe,
  Lock,
  Layers,
  Check,
  ChevronRight,
  MessageSquare
} from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { BotSwitchItem, Product, ProductPlan, ServerItem } from '../types';

interface MessageItem {
  id: string;
  sender: 'BOT' | 'USER';
  text?: string;
  photoUrl?: string;
  inlineButtons?: { text: string; action: string; color?: string }[][];
  timestamp: string;
}

interface BotSimulatorProps {
  onClose?: () => void;
}

export const BotSimulator: React.FC<BotSimulatorProps> = ({ onClose }) => {
  const {
    settings,
    products,
    servers,
    orders,
    users,
    botSwitches,
    createOrderFromUser,
    refreshWalletData
  } = useStore();

  const [currentUser] = useState({
    id: 8570311003,
    firstName: 'حسین',
    username: 'Hossein_Gamer',
    isRegistered: true
  });

  const SIMULATOR_RECEIPT_DATA_URI =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" width="400" height="200" viewBox="0 0 400 200"><rect width="400" height="200" rx="14" fill="#0f172a"/><rect x="14" y="14" width="372" height="172" rx="10" fill="#1e293b" stroke="#334155"/><text x="200" y="72" text-anchor="middle" fill="#38bdf8" font-family="sans-serif" font-size="18" font-weight="bold">Payment Receipt</text><text x="200" y="110" text-anchor="middle" fill="#e2e8f0" font-family="monospace" font-size="14">Card Transfer Attached</text><text x="200" y="146" text-anchor="middle" fill="#34d399" font-family="monospace" font-size="13">Pending Admin Approval</text></svg>'
    );

  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSimulatorBlocked, setIsSimulatorBlocked] = useState(false);
  const [pendingReceiptStage, setPendingReceiptStage] = useState<{
    serviceId: string;
    planId: string;
    serverId: string;
    serverLabel?: string;
    totalPriceToman?: number;
    isPremiumOrder?: boolean;
  } | null>(null);
  const [simMultiLocIds, setSimMultiLocIds] = useState<string[]>(['srv_loc_de']);
  const [simWalletStage, setSimWalletStage] = useState<'none' | 'waiting_amount' | 'waiting_receipt'>('none');
  const [simulatedChannelJoined, setSimulatedChannelJoined] = useState<boolean>(false);

  const [selectedPhotoReceipt, setSelectedPhotoReceipt] = useState<string | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const getSafeChannelUrl = (): string => {
    const invite = String(settings.forcedChannelInviteLink || '').trim();
    if (/^https?:\/\//i.test(invite)) return invite;
    const uname = String(settings.forcedChannelUsername || '').trim().replace(/^@/, '');
    if (uname && /^[a-zA-Z0-9_]{3,}$/.test(uname)) return `https://t.me/${uname}`;
    return '';
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Initial /start
  useEffect(() => {
    handleStart();
  }, [settings.welcomeMessage]);

  const getTimeString = () => {
    return new Date().toLocaleTimeString('fa-IR', { hour: '2-digit', minute: '2-digit' });
  };

  const handleStart = () => {
    const welcome = (settings.welcomeMessage || 'سلام {name} عزیز، به ربات LastCircle خوش آمدید!').replace('{name}', currentUser.firstName);
    setMessages([
      {
        id: 'msg-start-user',
        sender: 'USER',
        text: '/start',
        timestamp: getTimeString()
      },
      {
        id: 'msg-welcome',
        sender: 'BOT',
        text: welcome,
        timestamp: getTimeString()
      }
    ]);
    setPendingReceiptStage(null);
    setIsSimulatorBlocked(false);
  };

  // Build Main Menu Inline Buttons dynamically from active root switches (preserving exact titles, row, order, callbacks)
  const buildMainMenuInlineButtons = (): { text: string; action: string }[][] => {
    const isForcedOn = settings.isForcedChannelJoinEnabled !== false;
    const rootSwitches = botSwitches
      .filter((s) => {
        if (!(!s.parentId || s.parentId === 'root')) return false;
        if (!(s.menuType === 'reply' || s.menuType === 'inline')) return false;
        if (s.id === 'btn_root_channel' || s.targetAction === 'telegram_channel') {
          return !isForcedOn && s.isActive;
        }
        return s.isActive;
      })
      .sort((a, b) => ((a.row ?? 0) - (b.row ?? 0)) || ((a.col ?? 0) - (b.col ?? 0)) || ((a.order ?? 0) - (b.order ?? 0)));

    const rMap = new Map<number, { text: string; action: string }[]>();
    for (const sw of rootSwitches) {
      const r = sw.row ?? 0;
      if (!rMap.has(r)) rMap.set(r, []);
      let cb: string;
      if (sw.id === 'btn_root_channel' || sw.targetAction === 'telegram_channel') {
        const channelUrl = getSafeChannelUrl();
        cb = channelUrl ? `open_url:${channelUrl}` : 'call_cb:nav:channel';
      } else {
        cb = sw.targetWorkflowId
          ? `wf:${sw.targetWorkflowId}:entry`
          : `call_cb:${sw.callbackData && !sw.callbackData.startsWith('cmd_') ? sw.callbackData : `menu_sw:${sw.id}`}`;
      }
      rMap.get(r)!.push({ text: sw.buttonText, action: cb });
    }

    return Array.from(rMap.keys())
      .sort((a, b) => a - b)
      .map((k) => rMap.get(k)!);
  };

  const handleOpenMainMenu = (fromStartButton = false) => {
    const hasConfiguredChannel = Boolean(
      settings.forcedChannelUsername?.trim() || settings.forcedChannelId?.trim() || settings.forcedChannelInviteLink?.trim()
    );
    if (settings.isForcedChannelJoinEnabled !== false && hasConfiguredChannel && !simulatedChannelJoined) {
      if (fromStartButton) {
        setMessages((prev) => [
          ...prev,
          {
            id: `msg-u-startbtn-${Date.now()}`,
            sender: 'USER',
            text: 'شروع ربات',
            timestamp: getTimeString()
          }
        ]);
      }
      callSimulateBackendText('شروع ربات');
      return;
    }

    const nowTime = getTimeString();
    const inlineButtons = buildMainMenuInlineButtons();
    const menuText = fromStartButton
      ? `سلام ${currentUser.firstName} عزیز، منوی اصلی ربات برای شما فعال شد! 🎮⚡\n\nلطفاً بخش موردنظر خود را انتخاب کنید:`
      : `سلام ${currentUser.firstName} عزیز، به منوی اصلی ربات خوش آمدید! 🎮⚡`;

    setMessages((prev) => [
      ...prev,
      ...(fromStartButton
        ? [
            {
              id: `msg-u-startbtn-${Date.now()}`,
              sender: 'USER' as const,
              text: 'شروع ربات',
              timestamp: nowTime
            }
          ]
        : []),
      {
        id: `msg-main-menu-${Date.now() + 1}`,
        sender: 'BOT' as const,
        text: menuText,
        inlineButtons,
        timestamp: nowTime
      }
    ]);
  };

  const callSimulateBackendText = async (textPayload: string, photoUrlPayload?: string, forceJoinedOverride?: boolean) => {
    const nowTime = getTimeString();
    try {
      const res = await fetch('/api/bot/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromUser: { id: currentUser.id, first_name: currentUser.firstName, username: currentUser.username },
          text: textPayload,
          isSimulator: true,
          simulatedChannelJoined: forceJoinedOverride !== undefined ? forceJoinedOverride : simulatedChannelJoined,
          ...(photoUrlPayload ? { photoUrl: photoUrlPayload } : {})
        })
      });
      const data = await res.json();
      const reply = data.result || data;

      let returnedButtons: { text: string; action: string }[][] | undefined = undefined;
      if (reply.replyMarkup?.inline_keyboard) {
        returnedButtons = reply.replyMarkup.inline_keyboard.map((row: any[]) =>
          row.map((btn: any) => ({
            text: btn.text,
            action: btn.copy_text?.text
              ? `copy_text:${btn.copy_text.text}`
              : btn.url
                ? `open_url:${btn.url}`
                : `call_cb:${btn.callback_data}`
          }))
        );
      }

      if (reply.replyText?.includes('شماره کارت جهت واریز شارژ کیف پول') || reply.replyText?.includes('رسید بانکی شارژ کیف پول')) {
        setSimWalletStage('waiting_receipt');
        returnedButtons = [
          ...(returnedButtons || []),
          [{ text: '📤 شبیه‌سازی ارسال فیش شارژ کیف پول', action: 'send_wallet_topup_receipt' }]
        ];
      } else if (reply.replyText?.includes('لطفاً مبلغ موردنظر') || reply.replyText?.includes('مبلغ شارژ را')) {
        setSimWalletStage('waiting_amount');
      } else if (reply.replyText?.includes('درخواست شارژ کیف پول شما با موفقیت ثبت شد')) {
        setSimWalletStage('none');
      }

      setMessages(prev => [
        ...prev,
        {
          id: `msg-sim-${Date.now()}`,
          sender: 'BOT',
          text: reply.replyText || 'پاسخ ربات دریافت شد.',
          inlineButtons: returnedButtons,
          timestamp: nowTime
        }
      ]);
      refreshWalletData().catch(() => {});
    } catch (err) {
      console.error('Simulate text failed:', err);
    }
  };

  // Handle clicking main reply buttons
  const handleReplyButtonClick = (buttonText: string) => {
    const nowTime = getTimeString();
    setMessages(prev => [
      ...prev,
      {
        id: `msg-u-${Date.now()}`,
        sender: 'USER',
        text: buttonText,
        timestamp: nowTime
      }
    ]);

    // If blocked, only permit support
    if (isSimulatorBlocked) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-b-${Date.now()}`,
          sender: 'BOT',
          text: '⛔ حساب شما به دلیل نقض امنیتی مسدود شده است. تنها گزینه در دسترس شما ارتباط با پشتیبانی می‌باشد.',
          inlineButtons: [
            [{ text: '📞 ارتباط با پشتیبانی فنی', action: 'contact_support' }]
          ],
          timestamp: nowTime
        }
      ]);
      return;
    }

    // Match clicked button against botSwitches cleanly
    const cleanText = buttonText.trim();
    if (cleanText === '/start') {
      handleStart();
      return;
    }
    if (cleanText === 'شروع ربات') {
      handleOpenMainMenu(false);
      return;
    }
    const matchedSw = botSwitches.find(
      (s) => s.buttonText.trim() === cleanText || (s.commandCode && s.commandCode.trim().toLowerCase() === cleanText.toLowerCase())
    );

    if (matchedSw && !matchedSw.isActive) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-b-${Date.now()}`,
          sender: 'BOT',
          text: `⛔ بخش «${matchedSw.buttonText}» در حال حاضر توسط مدیریت غیرفعال شده است.`,
          timestamp: getTimeString()
        }
      ]);
      return;
    }

    const action = matchedSw?.targetAction || '';

    if (
      simWalletStage === 'waiting_amount' &&
      !matchedSw &&
      !buttonText.includes('کیف پول') &&
      !buttonText.includes('خرید')
    ) {
      callSimulateBackendText(buttonText.trim());
      return;
    }

    if (matchedSw?.id === 'btn_root_wallet' || action === 'wallet' || buttonText.includes('کیف پول') || buttonText.trim().toLowerCase() === '/wallet') {
      setSimWalletStage('none');
      callSimulateBackendText('💰 کیف پول من');
      return;
    }

    if (matchedSw?.id === 'btn_root_buy' || action === 'open_services' || buttonText.includes('خرید') || buttonText.includes('🎮')) {
      handleOpenBuyServicesMenu();
    } else if (matchedSw?.id === 'btn_root_free_test' || action === 'free_test_menu' || buttonText.includes('تست رایگان')) {
      handleInlineAction('select_free_test');
    } else if (matchedSw?.id === 'btn_root_myservices' || action === 'my_services' || buttonText.includes('اشتراک')) {
      handleShowMySubscriptions();
    } else if (matchedSw?.id === 'btn_root_orders' || action === 'orders' || buttonText.includes('پیگیری')) {
      handleShowOrdersFollowup();
    } else if (matchedSw?.id === 'btn_root_support' || action === 'support' || buttonText.includes('پشتیبانی')) {
      const supSw = botSwitches.find(s => s.id === 'btn_root_support');
      if (supSw && !supSw.isActive) {
        setMessages(prev => [
          ...prev,
          { id: `msg-b-${Date.now()}`, sender: 'BOT', text: '⛔ بخش ارتباط با پشتیبانی فنی در حال حاضر غیرفعال است.', timestamp: getTimeString() }
        ]);
        return;
      }
      setMessages(prev => [
        ...prev,
        {
          id: `msg-b-${Date.now()}`,
          sender: 'BOT',
          text: supSw?.replyText || settings.supportText || `جهت ارتباط مستقیم با پشتیبانی فنی: ${settings.supportUsername || '@LastCircleKingBot'}`,
          timestamp: getTimeString()
        }
      ]);
    } else if (matchedSw?.id === 'btn_root_satisfaction' || action === 'satisfaction' || buttonText.includes('رضایت')) {
      const satSw = botSwitches.find(s => s.id === 'btn_root_satisfaction');
      if (satSw && !satSw.isActive) {
        setMessages(prev => [
          ...prev,
          { id: `msg-b-${Date.now()}`, sender: 'BOT', text: '⛔ بخش رضایت مشتری در حال حاضر غیرفعال است.', timestamp: getTimeString() }
        ]);
        return;
      }
      setMessages(prev => [
        ...prev,
        {
          id: `msg-b-${Date.now()}`,
          sender: 'BOT',
          text: satSw?.replyText || '🌟 بخش رضایت مشتریان فعال است.',
          timestamp: getTimeString()
        }
      ]);
    } else {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-b-${Date.now()}`,
          sender: 'BOT',
          text: matchedSw?.replyText || 'گزینه انتخاب شد. از منوی زیر استفاده فرمایید:',
          timestamp: getTimeString()
        }
      ]);
    }
  };

  // Open Active Services Menu (Synced with Bot Switches & Products)
  const handleOpenBuyServicesMenu = () => {
    const nowTime = getTimeString();
    const buyRootSw = botSwitches.find(s => s.id === 'btn_root_buy');
    if (buyRootSw && !buyRootSw.isActive) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-buy-off-${Date.now()}`,
          sender: 'BOT',
          text: '⛔ بخش «خرید سرویس کاهش پینگ» در حال حاضر توسط مدیریت غیرفعال شده است.',
          timestamp: nowTime
        }
      ]);
      return;
    }

    const activeBuyChildren = botSwitches
      .filter(s => {
        if (s.parentId !== 'btn_root_buy' || !s.isActive) return false;
        if (s.id === 'btn_sw_premium' || s.callbackData === 'premium_promo:buy') {
          return settings.isPremiumPromoEnabled !== false;
        }
        return true;
      })
      .sort((a, b) => ((a.row ?? 0) - (b.row ?? 0)) || ((a.col ?? 0) - (b.col ?? 0)) || ((a.order ?? 0) - (b.order ?? 0)));

    const inlineButtons: { text: string; action: string; color?: string }[][] = [];
    let deferredPremiumButton: { text: string; action: string; color?: string } | null = null;
    const obeyCustomOrder = Boolean(settings.isBuyMenuOrderCustomized);

    for (const ch of activeBuyChildren) {
      if (ch.id === 'btn_sw_premium' || ch.callbackData === 'premium_promo:buy') {
        const premSrv = products.find(p => p.id === 'srv_premium');
        if (premSrv && premSrv.status === 'LOCKED') continue;
        const premText = premSrv && premSrv.status === 'UPDATING' && !String(ch.buttonText || '').includes('🟡')
          ? `🟡 ${ch.buttonText || '💎 نسخه پریمیوم'} (در حال بروزرسانی)`
          : (ch.buttonText || '💎 نسخه پریمیوم');
        const btn = { text: premText, action: premSrv && premSrv.status === 'UPDATING' ? 'select_service:srv_premium' : 'call_cb:premium_promo:buy', color: premSrv && premSrv.status === 'UPDATING' ? 'amber' : 'indigo' };
        if (obeyCustomOrder) {
          inlineButtons.push([btn]);
        } else {
          deferredPremiumButton = btn;
        }
        continue;
      }
      if (ch.targetServiceId === 'srv_free_test' || ch.callbackData === 'menu_free_test') {
        inlineButtons.push([{ text: ch.buttonText, action: 'select_free_test', color: 'purple' }]);
      } else if (ch.targetServiceId) {
        const srv = products.find(p => p.id === ch.targetServiceId);
        if (srv && srv.status === 'LOCKED') continue;
        const isUpdating = Boolean(srv && srv.status === 'UPDATING');
        const btnText = isUpdating && !String(ch.buttonText || '').includes('🟡')
          ? `🟡 ${ch.buttonText} (در حال بروزرسانی)`
          : ch.buttonText;
        inlineButtons.push([{ text: btnText, action: `select_service:${ch.targetServiceId}`, color: isUpdating ? 'amber' : 'blue' }]);
      } else {
        const cb = ch.targetWorkflowId
          ? `wf:${ch.targetWorkflowId}:entry`
          : `call_cb:${ch.callbackData && !ch.callbackData.startsWith('cmd_') ? ch.callbackData : `menu_sw:${ch.id}`}`;
        inlineButtons.push([{ text: ch.buttonText, action: cb, color: 'blue' }]);
      }
    }
    if (!deferredPremiumButton && !obeyCustomOrder && settings.isPremiumPromoEnabled !== false && !activeBuyChildren.some(ch => ch.id === 'btn_sw_premium')) {
      const premSrv = products.find(p => p.id === 'srv_premium');
      if (!premSrv || premSrv.status !== 'LOCKED') {
        const isUpdating = Boolean(premSrv && premSrv.status === 'UPDATING');
        deferredPremiumButton = {
          text: isUpdating ? '🟡 💎 نسخه پریمیوم (در حال بروزرسانی)' : '💎 نسخه پریمیوم',
          action: isUpdating ? 'select_service:srv_premium' : 'call_cb:premium_promo:buy',
          color: isUpdating ? 'amber' : 'indigo'
        };
      }
    }
    if (deferredPremiumButton) {
      inlineButtons.push([deferredPremiumButton]);
    }

    if (inlineButtons.length === 0) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-buy-empty-${Date.now()}`,
          sender: 'BOT',
          text: '⚠️ تمامی سرویس‌های زیرمجموعه «خرید سرویس کاهش پینگ» موقتاً غیرفعال هستند.',
          inlineButtons: [[{ text: '🔙 بازگشت به منوی اصلی', action: 'back_to_main', color: 'slate' }]],
          timestamp: nowTime
        }
      ]);
      return;
    }

    inlineButtons.push([{ text: '🔙 بازگشت به منوی اصلی', action: 'back_to_main', color: 'slate' }]);

    setMessages(prev => [
      ...prev,
      {
        id: `msg-buy-menu-${Date.now()}`,
        sender: 'BOT',
        text: buyRootSw?.replyText || `🎮 <b>خرید سرویس کاهش پینگ گیمینگ</b>\n\nلطفاً سرویس موردنظر خود را مستقیماً انتخاب فرمایید:`,
        inlineButtons,
        timestamp: nowTime
      }
    ]);
  };

  // Handle clicking inline button
  const handleInlineAction = async (action: string) => {
    const nowTime = getTimeString();

    // 0. Workflow Engine Node Interceptor in Simulator
    if (action.startsWith('wf:')) {
      const parts = action.split(':');
      const wfId = parts[1];
      const targetNodeId = parts[2];

      try {
        const res = await fetch('/api/workflow/simulate-step', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            workflowId: wfId,
            targetNodeId,
            userContext: currentUser
          })
        });
        const simData = await res.json();
        if (simData && simData.node) {
          const node = simData.node;
          const rows: { text: string; action: string }[][] = [];
          if (node.buttons && node.buttons.length > 0) {
            for (const b of node.buttons) {
              const r = b.row || 0;
              if (!rows[r]) rows[r] = [];
              const cb = b.targetNodeId
                ? `wf:${wfId}:${b.targetNodeId}`
                : (b.callbackData || `wf:${wfId}:${node.id}`);
              rows[r].push({ text: b.text, action: cb });
            }
          }
          setMessages(prev => [
            ...prev,
            {
              id: `msg-wf-${Date.now()}`,
              sender: 'BOT',
              text: node.messageText || `📌 <b>${node.title}</b>`,
              inlineButtons: rows.length > 0 ? rows : undefined,
              timestamp: nowTime
            }
          ]);
          return;
        }
      } catch {}
    }

    // 1. Select Service
    if (action.startsWith('select_service:')) {
      const srvId = action.replace('select_service:', '');
      const srvSw =
        botSwitches.find(s => s.targetServiceId === srvId && (s.parentId === 'btn_root_buy' || s.parentId === 'btn_sw_wg_group')) ||
        botSwitches.find(s => s.targetServiceId === srvId);
      const srv = products.find(p => p.id === srvId) || products[0];

      if ((srvSw && !srvSw.isActive) || srv.status === 'LOCKED') {
        setMessages(prev => [
          ...prev,
          {
            id: `msg-srv-off-${Date.now()}`,
            sender: 'BOT',
            text: srv.statusMessage || `⛔ سرویس «${srvSw?.buttonText || srv.name}» در حال حاضر غیرفعال است.`,
            inlineButtons: [[{ text: '🔙 بازگشت به لیست سرویس‌ها', action: 'back_to_services' }]],
            timestamp: nowTime
          }
        ]);
        return;
      }

      if (srv.status === 'UPDATING') {
        setMessages(prev => [
          ...prev,
          {
            id: `msg-srv-upd-${Date.now()}`,
            sender: 'BOT',
            text: srv.statusMessage || `🟡 سرویس «${srvSw?.buttonText || srv.name}» در حال به‌روزرسانی است. لطفاً کمی بعد تلاش فرمایید.`,
            inlineButtons: [[{ text: '🔙 بازگشت به لیست سرویس‌ها', action: 'back_to_services' }]],
            timestamp: nowTime
          }
        ]);
        return;
      }

      const displayName = srvSw?.buttonText || srv.name;

      // WireGuard (Volume): Dedicated Panel only
      if (srvId === 'srv_wireguard_volume') {
        const panelSwitches = botSwitches
          .filter(s => s.parentId === 'btn_sw_wg_volume' && s.isActive && s.id !== 'btn_sw_wgv_standard' && s.callbackData !== 'wgv_panel:standard')
          .sort((a, b) => a.order - b.order);
        const panelButtons: { text: string; action: string; color?: string }[][] =
          panelSwitches.length > 0
            ? panelSwitches.map(sw => [{
                text: sw.buttonText,
                action: 'sim_wgv_panel:dedicated'
              }])
            : [
                [{ text: '💎 پنل اختصاصی', action: 'sim_wgv_panel:dedicated' }]
              ];
        panelButtons.push([{ text: '🔙 بازگشت به لیست سرویس‌ها', action: 'back_to_services' }]);

        setMessages(prev => [
          ...prev,
          {
            id: `msg-wgv-panels-${Date.now()}`,
            sender: 'BOT',
            text: `⚡ <b>${displayName}</b>\n\n${srv.description}\n\nلطفاً پنل اختصاصی را انتخاب نمایید:`,
            inlineButtons: panelButtons,
            timestamp: nowTime
          }
        ]);
        return;
      }

      const sortedPlans = srv.plans && srv.plans.length > 0
        ? [...srv.plans].sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0))
        : [];
      const planButtons: { text: string; action: string; color?: string }[][] =
        sortedPlans.length > 0
          ? sortedPlans.map(pl => {
              const pr = `${Number(pl.priceToman).toLocaleString('fa-IR')} تومان`;
              return [{ text: `${pl.name} - ${pr}`, action: `select_plan:${srv.id}:${pl.id}` }];
            })
          : [[{ text: `${displayName} - ${Number(srv.priceToman).toLocaleString('fa-IR')} تومان`, action: `select_plan:${srv.id}:default` }]];

      planButtons.push([{ text: '🔙 بازگشت به لیست سرویس‌ها', action: 'back_to_services' }]);

      setMessages(prev => [
        ...prev,
        {
          id: `msg-plan-${Date.now()}`,
          sender: 'BOT',
          text: `⚡ <b>${displayName}</b>\n\n${srv.description}\n\nلطفاً تعرفه و پلن مورد نظر خود را انتخاب نمایید:`,
          inlineButtons: planButtons,
          timestamp: nowTime
        }
      ]);
      return;
    }

    // 1.5 WireGuard Volume Panel (Dedicated only)
    if (action === 'sim_wgv_panel:dedicated' || action === 'sim_wgv_panel:standard') {
      const srv = products.find(p => p.id === 'srv_wireguard_volume');
      if (!srv) return;
      if (srv.status === 'LOCKED' || srv.status === 'UPDATING') {
        setMessages(prev => [
          ...prev,
          {
            id: `msg-wgv-blocked-${Date.now()}`,
            sender: 'BOT',
            text: srv.statusMessage || (srv.status === 'UPDATING' ? '🟡 سرویس WireGuard حجمی در حال به‌روزرسانی است.' : '⛔ سرویس WireGuard حجمی در حال حاضر غیرفعال است.'),
            inlineButtons: [[{ text: '🔙 بازگشت به لیست سرویس‌ها', action: 'back_to_services' }]],
            timestamp: nowTime
          }
        ]);
        return;
      }
      const filteredPlans = [...(srv.plans || [])]
        .filter(pl => !String(pl.id || '').startsWith('wgv_std'))
        .sort((a, b) => Number(b.priceToman || 0) - Number(a.priceToman || 0));

      const planButtons: { text: string; action: string }[][] = filteredPlans.map(pl => [
        { text: `${pl.name} - ${Number(pl.priceToman).toLocaleString('fa-IR')} تومان`, action: `select_plan:${srv.id}:${pl.id}` }
      ]);
      planButtons.push([{ text: '🔙 بازگشت به پنل اختصاصی', action: 'select_service:srv_wireguard_volume' }]);

      const wgvDurDays = Number(filteredPlans[0]?.durationDays || srv.durationDays || 30);

      setMessages(prev => [
        ...prev,
        {
          id: `msg-wgv-sub-${Date.now()}`,
          sender: 'BOT',
          text: `⚡ <b>${srv.name} — 💎 پنل اختصاصی</b>\n\n⏳ مدت اعتبار تعرفه‌ها: <b>${wgvDurDays.toLocaleString('fa-IR')} روزه</b>\n🌍 پس از انتخاب حجم، امکان انتخاب ۱ تا ۳ سرور از ۱۱ لوکیشن گیمینگ وجود دارد (+۲۵٬۰۰۰ تومان هر سرور مازاد).\n\nلطفاً حجم موردنظر خود را انتخاب فرمایید:`,
          inlineButtons: planButtons,
          timestamp: nowTime
        }
      ]);
      return;
    }

    if (action === 'back_to_services') {
      handleOpenBuyServicesMenu();
      return;
    }

    if (action === 'back_to_main' || action === 'call_cb:nav:root' || action === 'call_cb:nav:main') {
      handleOpenMainMenu(false);
      return;
    }

    if (action === 'call_cb:menu_buy' || action === 'call_cb:nav:buy_services' || action === 'call_cb:menu_sw:btn_root_buy') {
      handleOpenBuyServicesMenu();
      return;
    }

    if (action === 'call_cb:menu_free_test' || action === 'call_cb:nav:free_test' || action === 'call_cb:menu_sw:btn_root_free_test') {
      handleInlineAction('select_free_test');
      return;
    }

    if (action === 'select_free_test') {
      const freeOvpn = settings.freeTestOpenVpnConfig;
      const ovpnDur = Number(freeOvpn?.durationDays || 1);
      const ovpnQuotaText = freeOvpn?.isUnlimited
        ? 'نامحدود'
        : (() => {
            const mb = Number(freeOvpn?.trafficTotalMB || 200);
            return mb < 1000
              ? `${mb.toLocaleString('fa-IR')} مگابایت`
              : `${(Math.round((mb / 1000) * 100) / 100).toLocaleString('fa-IR')} گیگابایت`;
          })();
      const ovpnShort = `${ovpnQuotaText} / ${ovpnDur.toLocaleString('fa-IR')} روز`;

      const defaultItems = [
        { key: 'wg' as const, enabled: true, order: 1 },
        { key: 'dns' as const, enabled: true, order: 2 },
        { key: 'ovpn' as const, enabled: true, order: 3 }
      ];
      const rawFreeItems = settings.freeTestServices?.items?.length ? settings.freeTestServices.items : defaultItems;
      const enabledOrdered = [...rawFreeItems].sort((a, b) => a.order - b.order).filter(i => i.enabled);

      const freeTestButtons: { text: string; action: string; color?: string }[][] = [];
      const descLines: string[] = [];

      for (const item of enabledOrdered) {
        if (item.key === 'wg') {
          freeTestButtons.push([{ text: '⚡ تست رایگان WireGuard (بسته ZIP)', action: 'call_cb:free_test:wireguard', color: 'blue' }]);
          descLines.push(`⚡ <b>تست WireGuard:</b> ۳ روزه، نامحدود، تحویل به صورت بسته فایل <code>.zip</code>`);
        } else if (item.key === 'dns') {
          freeTestButtons.push([{ text: '🌍 تست رایگان DNS گیمینگ', action: 'call_cb:free_test:dns', color: 'emerald' }]);
          descLines.push(`🌍 <b>تست DNS:</b> ۳ روزه، پینگ استیبل، بدون نیاز به نرم‌افزار وی‌پی‌ان`);
        } else if (item.key === 'ovpn') {
          freeTestButtons.push([{ text: `🔒 تست رایگان OpenVPN (${ovpnShort})`, action: 'call_cb:free_test:openvpn', color: 'cyan' }]);
          descLines.push(`🔒 <b>تست OpenVPN:</b> ${ovpnQuotaText}، ${ovpnDur.toLocaleString('fa-IR')} روزه، تحویل لینک Subscription و رمز عبور + راهنمای نصب در یک پیام`);
        }
      }
      freeTestButtons.push([{ text: '🔙 بازگشت به منوی اصلی', action: 'back_to_main', color: 'slate' }]);

      const bodyDesc =
        descLines.length > 0
          ? `لطفاً نوع تست موردنظر خود را انتخاب فرمایید:\n\n${descLines.join('\n')}`
          : `⚠️ در حال حاضر تمامی سرویس‌های تست رایگان موقتاً توسط مدیریت غیرفعال شده‌اند.`;

      setMessages(prev => [
        ...prev,
        {
          id: `msg-test-menu-${Date.now()}`,
          sender: 'BOT',
          text: `🎁 <b>دریافت تست رایگان گیمینگ</b>\n\n${bodyDesc}`,
          inlineButtons: freeTestButtons,
          timestamp: nowTime
        }
      ]);
      return;
    }

    if (action === 'contact_support') {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-b-${Date.now()}`,
          sender: 'BOT',
          text: `🎧 <b>ارتباط با پشتیبانی:</b>\n\nجهت بررسی وضعیت حساب و رفع مسدودی، با آیدی پشتیبانی ارتباط برقرار فرمایید:\n👉 ${settings.supportUsername || '@LastCircleKingBot'}`,
          timestamp: nowTime
        }
      ]);
      return;
    }

    if (action.startsWith('copy_text:')) {
      const valueToCopy = action.replace('copy_text:', '');
      try {
        await navigator.clipboard?.writeText(valueToCopy);
      } catch {}
      setMessages(prev => [
        ...prev,
        {
          id: `msg-copy-${Date.now()}`,
          sender: 'BOT',
          text: `📋 مقدار <code>${valueToCopy}</code> با موفقیت کپی شد.`,
          timestamp: nowTime
        }
      ]);
      return;
    }

    if (action === 'send_wallet_topup_receipt') {
      const receiptUrl = selectedPhotoReceipt || SIMULATOR_RECEIPT_DATA_URI;
      setMessages(prev => [
        ...prev,
        {
          id: `msg-u-wrec-${Date.now()}`,
          sender: 'USER',
          text: '📤 ارسال فیش واریزی برای شارژ کیف پول',
          photoUrl: receiptUrl,
          timestamp: nowTime
        }
      ]);
      callSimulateBackendText('فیش شارژ کیف پول (شبیه‌ساز)', receiptUrl);
      return;
    }

    if (action === 'pay_wallet_sim') {
      if (!pendingReceiptStage) return;
      const srv = products.find(p => p.id === pendingReceiptStage.serviceId) || products[0];
      const plan = srv?.plans?.find(p => p.id === pendingReceiptStage.planId) || srv?.plans?.[0];
      const finalPrice = pendingReceiptStage.totalPriceToman ?? plan?.priceToman ?? srv?.priceToman ?? 0;
      const simUser = users.find(u => Number(u.id) === Number(currentUser.id));
      const balance = Number(simUser?.walletBalanceToman || 0);
      if (balance < finalPrice) {
        const deficit = finalPrice - balance;
        setMessages(prev => [
          ...prev,
          {
            id: `msg-w-low-${Date.now()}`,
            sender: 'BOT',
            text:
              `⚠️ <b>موجودی کیف پول شما کافی نیست!</b>\n\n` +
              `💰 مبلغ سفارش: <b>${finalPrice.toLocaleString('fa-IR')} تومان</b>\n` +
              `💼 موجودی فعلی کیف پول: <b>${balance.toLocaleString('fa-IR')} تومان</b>\n` +
              `📉 کسری مبلغ: <b>${deficit.toLocaleString('fa-IR')} تومان</b>`,
            inlineButtons: [
              [{ text: '➕ شارژ کیف پول', action: 'call_cb:wallet:topup_start' }],
              [{ text: '📤 ارسال فیش کارت به کارت', action: 'send_receipt_click' }]
            ],
            timestamp: nowTime
          }
        ]);
      } else {
        callSimulateBackendText('💰 کیف پول من');
      }
      return;
    }

    if (action.startsWith('call_cb:')) {
      const cbData = action.replace('call_cb:', '');
      const nextSimJoined = cbData === 'sim:join_channel' ? true : simulatedChannelJoined;
      if (cbData === 'sim:join_channel') {
        setSimulatedChannelJoined(true);
      }
      try {
        const res = await fetch('/api/bot/simulate-callback', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            fromUser: { id: currentUser.id, first_name: currentUser.firstName, username: currentUser.username },
            callbackData: cbData,
            isSimulator: true,
            simulatedChannelJoined: nextSimJoined
          })
        });
        const data = await res.json();
        const reply = data.result || data;

        let returnedButtons: { text: string; action: string }[][] | undefined = undefined;
        if (reply.replyMarkup?.inline_keyboard) {
          returnedButtons = reply.replyMarkup.inline_keyboard.map((row: any[]) =>
            row.map((btn: any) => ({
              text: btn.text,
              action: btn.copy_text?.text
                ? `copy_text:${btn.copy_text.text}`
                : btn.url
                  ? `open_url:${btn.url}`
                  : `call_cb:${btn.callback_data}`
            }))
          );
        }

        if (cbData === 'wallet:topup_start') {
          setSimWalletStage('waiting_amount');
        } else if (cbData.startsWith('wallet:topup_amt:')) {
          setSimWalletStage('waiting_receipt');
          returnedButtons = [
            ...(returnedButtons || []),
            [{ text: '📤 شبیه‌سازی ارسال فیش شارژ کیف پول', action: 'send_wallet_topup_receipt' }]
          ];
        } else if (cbData === 'wallet:cancel_topup') {
          setSimWalletStage('none');
        }

        if (cbData === 'premium_promo:buy' || cbData.startsWith('premium_confirm_buy')) {
          const germanyServer = servers.find(s => s.code === 'germany') || servers[0];
          const wgSrv = products.find(p => p.id === 'srv_wireguard') || products[0];
          const planId = cbData.includes(':') && cbData !== 'premium_promo:buy'
            ? cbData.split(':')[1]
            : (wgSrv?.plans?.find(pl => pl.id === 'wg_unlimited')?.id || wgSrv?.plans?.[0]?.id || 'wg_unlimited');
          const chosenPlan = wgSrv?.plans?.find(pl => pl.id === planId) || wgSrv?.plans?.[0];
          setPendingReceiptStage({
            serviceId: 'srv_wireguard',
            planId,
            serverId: germanyServer?.id || 'srv_loc_de',
            totalPriceToman: chosenPlan?.priceToman ?? wgSrv?.priceToman,
            isPremiumOrder: true
          });
          returnedButtons = [
            ...(returnedButtons || []),
            [{ text: '📤 شبیه‌سازی ارسال فیش پرداخت نسخه پریمیوم', action: 'send_receipt_click' }]
          ];
        }

        const isWgTestDelivery = cbData === 'free_test:wireguard' && reply.replyText?.includes('تست رایگان WireGuard');

        const normalizedReplyText = String(reply.replyText || 'دستور با موفقیت انجام شد.').replace(
          /حداقل(?:\s+حداقل)+/g,
          'حداقل'
        );

        setMessages(prev => [
          ...prev,
          {
            id: `msg-cb-${Date.now()}`,
            sender: 'BOT',
            text: normalizedReplyText,
            ...(reply.photoUrl ? { photoUrl: reply.photoUrl } : {}),
            inlineButtons: returnedButtons,
            timestamp: nowTime
          },
          ...(isWgTestDelivery ? [{
            id: `msg-doc-${Date.now() + 1}`,
            sender: 'BOT' as const,
            text: `📦 <b>فایل پیوست: LastCircle_DE_1.zip</b>\n\nبسته ZIP تست رایگان WireGuard (شامل ۵ کانفیگ مستقل) ضمیمه شد.`,
            timestamp: nowTime
          }] : [])
        ]);
        refreshWalletData().catch(() => {});
      } catch (err) {
        console.error('Simulate callback failed:', err);
      }
      return;
    }

    // 2. Select Plan
    if (action.startsWith('select_plan:')) {
      const parts = action.split(':');
      const srvId = parts[1];
      const planId = parts[2];

      const srv = products.find(p => p.id === srvId);
      const plan = srv?.plans?.find(p => p.id === planId) || (planId === 'default' && srv ? { id: 'default', name: srv.name, priceToman: srv.priceToman, durationDays: srv.durationDays || 30, trafficGB: srv.trafficGb || 0, isUnlimited: true } : undefined);
      if (!srv || !plan) return;

      // WireGuard (Unlimited) or OpenVPN: Direct Germany 🇩🇪 flow
      if (srv.id === 'srv_wireguard' || srv.id === 'srv_openvpn') {
        const germanyServer = servers.find(s => s.code === 'germany') || servers[0];
        setPendingReceiptStage({
          serviceId: srv.id,
          planId: plan.id,
          serverId: germanyServer.id,
          serverLabel: `${germanyServer.name} ${germanyServer.flag}`,
          totalPriceToman: plan.priceToman
        });

        renderInvoiceMessage(srv, plan, germanyServer, false, plan.priceToman);
        return;
      }

      // WireGuard (Volume), WireGuard + DNS, or AmneziaWG: 1-3 Multi-location selector (+25,000 extra server)
      if (srv.id === 'srv_wireguard_volume' || srv.id === 'srv_wg_dns' || srv.id === 'srv_amneziawg') {
        const defaultServer = servers.find(s => s.code === 'germany' || s.id === 'srv_loc_de') || servers[0];
        const initSelected = defaultServer ? [defaultServer.id] : [];
        setSimMultiLocIds(initSelected);

        const buildMultiLocButtons = (selectedList: string[]) => {
          const rows: { text: string; action: string }[][] = [];
          for (let i = 0; i < servers.length; i += 2) {
            const r: { text: string; action: string }[] = [];
            const s1 = servers[i];
            const ck1 = selectedList.includes(s1.id) ? '✅ ' : '';
            r.push({ text: `${ck1}${s1.flag} ${s1.name}`, action: `sim_tgl_loc:${srv.id}:${plan.id}:${s1.id}` });
            if (i + 1 < servers.length) {
              const s2 = servers[i + 1];
              const ck2 = selectedList.includes(s2.id) ? '✅ ' : '';
              r.push({ text: `${ck2}${s2.flag} ${s2.name}`, action: `sim_tgl_loc:${srv.id}:${plan.id}:${s2.id}` });
            }
            rows.push(r);
          }
          rows.push([{ text: `✅ تایید لوکیشن‌ها (${selectedList.length} سرور) و ادامه`, action: `sim_cf_loc:${srv.id}:${plan.id}` }]);
          const backAct = srv.id === 'srv_wireguard_volume'
            ? 'sim_wgv_panel:dedicated'
            : `select_service:${srv.id}`;
          rows.push([{ text: '🔙 بازگشت به تعرفه‌ها', action: backAct }]);
          return rows;
        };

        setMessages(prev => [
          ...prev,
          {
            id: `msg-mloc-${Date.now()}`,
            sender: 'BOT',
            text: `🌍 <b>انتخاب لوکیشن‌ها (${srv.name} - ${plan.name})</b>\n\nسرور اول رایگان (آلمان 🇩🇪 پیش‌فرض) و هر سرور اضافی تا سقف ۳ سرور: <b>+۲۵٬۰۰۰ تومان</b>\n\nمبلغ فعلی: <b>${plan.priceToman.toLocaleString('fa-IR')} تومان</b>`,
            inlineButtons: buildMultiLocButtons(initSelected),
            timestamp: nowTime
          }
        ]);
        return;
      }

      // Standard Single Location (e.g., DNS)
      const locButtons: { text: string; action: string; color?: string }[][] = [];
      for (let i = 0; i < servers.length; i += 2) {
        const rowBtns: { text: string; action: string }[] = [];
        rowBtns.push({
          text: `${servers[i].flag} ${servers[i].name}`,
          action: `select_loc:${srv.id}:${plan.id}:${servers[i].id}`
        });
        if (i + 1 < servers.length) {
          rowBtns.push({
            text: `${servers[i + 1].flag} ${servers[i + 1].name}`,
            action: `select_loc:${srv.id}:${plan.id}:${servers[i + 1].id}`
          });
        }
        locButtons.push(rowBtns);
      }
      locButtons.push([{ text: '🔙 بازگشت به انتخاب تعرفه', action: `select_service:${srv.id}` }]);

      setMessages(prev => [
        ...prev,
        {
          id: `msg-loc-${Date.now()}`,
          sender: 'BOT',
          text: `🌍 <b>انتخاب لوکیشن سرور (${srv.name} - ${plan.name})</b>\n\nلطفاً کشور موردنظر را انتخاب نمایید:`,
          inlineButtons: locButtons,
          timestamp: nowTime
        }
      ]);
      return;
    }

    // 2.5 Toggle / Confirm Multi-Location (1-3 servers, +25,000 extra)
    if (action.startsWith('sim_tgl_loc:')) {
      const parts = action.split(':');
      const srvId = parts[1];
      const planId = parts[2];
      const toggledServerId = parts[3];
      const srv = products.find(p => p.id === srvId);
      const plan = srv?.plans?.find(p => p.id === planId);
      if (!srv || !plan) return;

      let nextIds = [...simMultiLocIds];
      if (nextIds.includes(toggledServerId)) {
        if (nextIds.length > 1) nextIds = nextIds.filter(id => id !== toggledServerId);
      } else if (nextIds.length < 3) {
        nextIds.push(toggledServerId);
      }
      setSimMultiLocIds(nextIds);

      const extraCount = Math.max(0, nextIds.length - 1);
      const totalPrice = plan.priceToman + extraCount * 25000;
      const selectedNames = nextIds.map(id => {
        const s = servers.find(x => x.id === id);
        return s ? `${s.flag} ${s.name}` : id;
      }).join('، ');

      const rows: { text: string; action: string }[][] = [];
      for (let i = 0; i < servers.length; i += 2) {
        const r: { text: string; action: string }[] = [];
        const s1 = servers[i];
        r.push({ text: `${nextIds.includes(s1.id) ? '✅ ' : ''}${s1.flag} ${s1.name}`, action: `sim_tgl_loc:${srv.id}:${plan.id}:${s1.id}` });
        if (i + 1 < servers.length) {
          const s2 = servers[i + 1];
          r.push({ text: `${nextIds.includes(s2.id) ? '✅ ' : ''}${s2.flag} ${s2.name}`, action: `sim_tgl_loc:${srv.id}:${plan.id}:${s2.id}` });
        }
        rows.push(r);
      }
      rows.push([{ text: `✅ تایید (${nextIds.length} سرور — ${totalPrice.toLocaleString('fa-IR')} تومان)`, action: `sim_cf_loc:${srv.id}:${plan.id}` }]);
      const backAct = srv.id === 'srv_wireguard_volume'
        ? 'sim_wgv_panel:dedicated'
        : `select_service:${srv.id}`;
      rows.push([{ text: '🔙 بازگشت به تعرفه‌ها', action: backAct }]);

      setMessages(prev => [
        ...prev,
        {
          id: `msg-mloc-upd-${Date.now()}`,
          sender: 'BOT',
          text: `🌍 <b>سرورهای انتخابی:</b> ${selectedNames}\n💰 <b>مبلغ کل فعلی:</b> <b>${totalPrice.toLocaleString('fa-IR')} تومان</b>`,
          inlineButtons: rows,
          timestamp: nowTime
        }
      ]);
      return;
    }

    if (action.startsWith('sim_cf_loc:')) {
      const parts = action.split(':');
      const srvId = parts[1];
      const planId = parts[2];
      const srv = products.find(p => p.id === srvId);
      const plan = srv?.plans?.find(p => p.id === planId);
      if (!srv || !plan) return;

      const selectedIds = simMultiLocIds.length > 0 ? simMultiLocIds : [servers[0]?.id || 'srv_loc_de'];
      const extraCount = Math.max(0, selectedIds.length - 1);
      const totalPrice = plan.priceToman + extraCount * 25000;
      const selectedLabel = selectedIds.map(id => {
        const s = servers.find(x => x.id === id);
        return s ? `${s.name} ${s.flag}` : id;
      }).join(' + ');
      const primaryServer = servers.find(s => s.id === selectedIds[0]) || servers[0];

      setPendingReceiptStage({
        serviceId: srv.id,
        planId: plan.id,
        serverId: primaryServer.id,
        serverLabel: selectedLabel,
        totalPriceToman: totalPrice
      });

      renderInvoiceMessage(srv, plan, primaryServer, false, totalPrice, selectedLabel);
      return;
    }

    // 3. Select Location
    if (action.startsWith('select_loc:')) {
      const parts = action.split(':');
      const srvId = parts[1];
      const planId = parts[2];
      const serverId = parts[3];

      const srv = products.find(p => p.id === srvId);
      const plan = srv?.plans?.find(p => p.id === planId);
      const server = servers.find(s => s.id === serverId);

      if (!srv || !plan || !server) return;

      setPendingReceiptStage({
        serviceId: srv.id,
        planId: plan.id,
        serverId: server.id,
        serverLabel: `${server.name} ${server.flag}`,
        totalPriceToman: plan.priceToman
      });

      renderInvoiceMessage(srv, plan, server, false, plan.priceToman);
      return;
    }

    // 4. Cart View
    if (action === 'select_cart') {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-cart-${Date.now()}`,
          sender: 'BOT',
          text: `🛒 <b>سبد خرید ترکیبی سرویس‌ها:</b>\n\nشما می‌توانید چند سرویس مجاز (مانند WireGuard و DNS مستقل) را همزمان سفارش دهید.\nلطفاً نخستین سرویس را انتخاب فرمایید:`,
          inlineButtons: [
            [
              { text: '⚡ افزودن WireGuard', action: 'select_service:srv_wireguard' },
              { text: '🌐 افزودن DNS مستقل', action: 'select_service:srv_dns' }
            ],
            [{ text: '🔙 بازگشت', action: 'back_to_services' }]
          ],
          timestamp: nowTime
        }
      ]);
      return;
    }

    // 5. Submit Receipt Action
    if (action === 'send_receipt_click') {
      triggerSubmitReceipt();
      return;
    }

    // 6. Cancel
    if (action === 'cancel_order') {
      setPendingReceiptStage(null);
      setMessages(prev => [
        ...prev,
        {
          id: `msg-cancel-${Date.now()}`,
          sender: 'BOT',
          text: '❌ فرایند سفارش لغو شد. می‌توانید از منوی زیر مجدداً اقدام فرمایید:',
          timestamp: nowTime
        }
      ]);
    }
  };

  // Render Invoice Message
  const renderInvoiceMessage = (
    srv: Product,
    plan: ProductPlan,
    server: ServerItem,
    isVolumeLocked: boolean,
    overridePriceToman?: number,
    overrideServerLabel?: string
  ) => {
    const nowTime = getTimeString();
    const note = isVolumeLocked
      ? `📌 <i>لوکیشن پیش‌فرض: به دلیل کیفیت پینگ و ارتباط مستقیم در پلن‌های حجمی، سرور آلمان 🇩🇪 تخصیص داده شد.</i>\n\n`
      : '';
    const displayPrice = Number(overridePriceToman ?? plan.priceToman) || 0;
    const displayAmountRial = Math.round(displayPrice) * 10;
    const displayLocation = overrideServerLabel || `${server.name} ${server.flag}`;
    const rawCard = String(settings.paymentCardNumber || '6219861879985322')
      .replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d)))
      .replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)))
      .replace(/\D/g, '') || '6219861879985322';

    const invoiceText = `${note}🧾 <b>پیش‌فاکتور سفارش اشتراک گیمینگ</b>\n\n` +
      `🛡️ <b>سرویس:</b> ${srv.name}\n` +
      `📦 <b>تعرفه:</b> ${plan.name}\n` +
      `🌍 <b>سرور / لوکیشن:</b> ${displayLocation}\n` +
      `⏳ <b>مدت اعتبار:</b> ${plan.durationDays} روز\n` +
      `💰 <b>مبلغ قابل پرداخت:</b> <b>${displayAmountRial.toLocaleString('fa-IR')} ریال</b>\n\n` +
      `━━━━━━━━━━━━━━━━━━━━\n` +
      `💳 <b>شماره کارت جهت واریز وجه:</b>\n<code>${rawCard}</code>\n` +
      `👤 <b>به نام:</b> <b>${settings.paymentCardOwner || 'فرزاد کریم‌پور'}</b>\n\n` +
      `📸 <b>مرحله پرداخت:</b>\n` +
      `لطفاً پس از واریز مبلغ، روی دکمه «📤 ارسال فیش پرداخت» کلیک کنید یا عکس فیش را ارسال فرمایید تا سفارش در صف بررسی ادمین قرار گیرد.`;

    const simUser = users.find(u => Number(u.id) === Number(currentUser.id));
    const simWalletBal = Number(simUser?.walletBalanceToman || 0);
    const inlineBtns: { text: string; action: string }[][] = [
      [
        { text: 'کپی شماره کارت', action: `copy_text:${rawCard}` },
        { text: 'کپی مبلغ پرداخت', action: `copy_text:${String(displayAmountRial)}` }
      ],
      [{ text: `💰 پرداخت از کیف پول (موجودی: ${simWalletBal.toLocaleString('fa-IR')} ت)`, action: 'pay_wallet_sim' }],
      [{ text: '📤 ارسال فیش پرداخت این سفارش', action: 'send_receipt_click' }],
      [{ text: '❌ انصراف و بازگشت به منو', action: 'cancel_order' }]
    ];

    setMessages(prev => [
      ...prev,
      {
        id: `msg-inv-${Date.now()}`,
        sender: 'BOT',
        text: invoiceText,
        inlineButtons: inlineBtns,
        timestamp: nowTime
      }
    ]);
  };

  // Trigger Submit Receipt
  const triggerSubmitReceipt = () => {
    const nowTime = getTimeString();
    if (!pendingReceiptStage) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-warn-no-plan-${Date.now()}`,
          sender: 'BOT',
          text: '⚠️ لطفاً ابتدا یک سرویس و تعرفه را جهت خرید انتخاب فرمایید.',
          timestamp: nowTime
        }
      ]);
      return;
    }

    const srv = products.find(p => p.id === pendingReceiptStage.serviceId) || products[0];
    const plan = srv.plans?.find(p => p.id === pendingReceiptStage.planId) || srv.plans?.[0] || { id: 'p', name: srv.name, priceToman: srv.priceToman };
    const server = servers.find(s => s.id === pendingReceiptStage.serverId) || servers[0];
    const finalPrice = pendingReceiptStage.totalPriceToman ?? plan.priceToman;
    const serverDisplay = pendingReceiptStage.serverLabel || `${server.name} ${server.flag}`;

    const receiptUrl = selectedPhotoReceipt || SIMULATOR_RECEIPT_DATA_URI;

    const isPremiumOrd = Boolean(pendingReceiptStage.isPremiumOrder);

    // Create Order with pending status (and sync to backend if Premium simulation)
    const newOrderId = createOrderFromUser({
      userId: currentUser.id,
      userFullName: currentUser.firstName,
      productId: srv.id,
      productName: isPremiumOrd ? `${srv.name} (💎 Premium ویژه - ${plan.name})` : `${srv.name} (${plan.name})`,
      finalPriceToman: finalPrice,
      status: 'PENDING_APPROVAL',
      isPremiumOrder: isPremiumOrd,
      receiptImage: receiptUrl
    });

    if (isPremiumOrd) {
      fetch('/api/bot/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromUser: { id: currentUser.id, first_name: currentUser.firstName, username: currentUser.username },
          text: 'فیش پرداخت اشتراک Premium (شبیه‌ساز)',
          photoUrl: receiptUrl
        })
      }).catch(() => {});
    }

    const iranDate = new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      timeZone: 'Asia/Tehran'
    }).format(new Date());
    const iranTime = new Intl.DateTimeFormat('fa-IR', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZone: 'Asia/Tehran'
    }).format(new Date());

    setMessages(prev => [
      ...prev,
      {
        id: `msg-u-receipt-${Date.now()}`,
        sender: 'USER',
        text: '📤 ارسال فیش واریزی برای بررسی ادمین',
        photoUrl: receiptUrl,
        timestamp: nowTime
      },
      {
        id: `msg-b-pending-${Date.now()}`,
        sender: 'BOT',
        text: `🧾 <b>فاکتور پرداخت سفارش گیمینگ</b>\n\n` +
          `• <b>شماره سفارش:</b> <code>ORD-${newOrderId.slice(-6)}</code>\n` +
          `• <b>خریدار:</b> ${currentUser.firstName} (@${currentUser.username})\n` +
          `• <b>سرویس:</b> ${srv.name} (${plan.name})\n` +
          `• <b>لوکیشن سرور:</b> ${serverDisplay}\n` +
          `• <b>مبلغ قابل پرداخت:</b> <b>${finalPrice.toLocaleString('fa-IR')} تومان</b>\n` +
          `• <b>تاریخ و ساعت دقیق ثبت فیش:</b> ${iranDate} - ساعت ${iranTime}\n` +
          `• <b>وضعیت سفارش:</b> ⏳ در انتظار تایید مدیریت\n\n` +
          `✅ <b>رسید پرداخت شما با موفقیت ثبت شد!</b>\n` +
          `⏳ <b>توجه:</b> بررسی و تایید فیش واریزی ممکن است <b>نیم ساعت تا ۵ ساعت</b> زمان ببرد؛ لطفاً تا زمان تایید صبوری فرمایید. 🙏\n` +
          `🔔 به محض تایید واریزی توسط ادمین در پنل، اطلاعات و کانفیگ اختصاصی شما به‌صورت خودکار در همین چت برای شما ارسال خواهد شد. متشکریم!`,
        timestamp: nowTime
      }
    ]);

    setPendingReceiptStage(null);
  };

  const handleShowMySubscriptions = () => {
    const userPaidOrders = orders.filter(o => o.userId === currentUser.id && o.status === 'PAID_COMPLETED');
    const nowTime = getTimeString();

    if (userPaidOrders.length === 0) {
      setMessages(prev => [
        ...prev,
        {
          id: `msg-sub-${Date.now()}`,
          sender: 'BOT',
          text: '📦 <b>اشتراک‌های من:</b>\n\nشما در حال حاضر هیچ اشتراک فعالی ندارید.\nجهت تهیه سرویس، دکمه «🎮 خرید اشتراک کاهش پینگ» را لمس نمایید.',
          timestamp: nowTime
        }
      ]);
      return;
    }

    let subMsg = `📦 <b>اشتراک‌های فعال شما:</b>\n\n`;
    userPaidOrders.forEach((o, idx) => {
      subMsg += `${idx + 1}️⃣ <b>${o.productName}</b>\n` +
        `⏳ تاریخ ثبت: ${new Date(o.createdAt).toLocaleDateString('fa-IR')}\n` +
        `📌 کانفیگ اتصال:\n<code>${o.deliveredConfig || 'در حال آماده‌سازی'}</code>\n\n`;
    });

    setMessages(prev => [
      ...prev,
      {
        id: `msg-sub-${Date.now()}`,
        sender: 'BOT',
        text: subMsg,
        timestamp: nowTime
      }
    ]);
  };

  const handleShowOrdersFollowup = () => {
    const userOrders = orders.filter(o => o.userId === currentUser.id);
    const nowTime = getTimeString();

    let details = '';
    if (userOrders.length > 0) {
      details = `\n📋 <b>سفارشات اخیر شما:</b>\n` + userOrders.slice(0, 4).map(o => {
        const stFa = o.status === 'PAID_COMPLETED' ? '🟢 تایید شده' : o.status === 'PENDING_APPROVAL' ? '🟡 در انتظار بررسی ادمین' : '🔴 رد شده';
        return `• <code>#${o.id.slice(-6)}</code>: ${o.productName} (${stFa})`;
      }).join('\n');
    }

    setMessages(prev => [
      ...prev,
      {
        id: `msg-orders-${Date.now()}`,
        sender: 'BOT',
        text: `💳 <b>پیگیری وضعیت سفارشات:</b>\n\n👤 مشتری: <b>${currentUser.firstName}</b>\n📦 تعداد سفارش‌ها: ${userOrders.length} عدد${details}\n\n━━━━━━━━━━━━━━━━━━━━\nشماره کارت فروشگاه: <code>${settings.paymentCardNumber || '۶۲۱۹-۸۶۱۸-۷۹۹۸-۵۳۲۲'}</code>\nبه نام: ${settings.paymentCardOwner || 'فرزاد کریم‌پور'}`,
        timestamp: nowTime
      }
    ]);
  };

  const handleSendTextMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    const textToSend = inputText.trim();
    setInputText('');
    handleReplyButtonClick(textToSend);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 md:p-4">
      <div className="bg-[#0e1621] w-full max-w-[440px] h-[92vh] max-h-[820px] rounded-3xl flex flex-col shadow-2xl border-4 border-slate-700/80 overflow-hidden relative font-sans text-right">
        {/* Phone Speaker Notch */}
        <div className="absolute top-2 left-1/2 -translate-x-1/2 w-28 h-4 bg-slate-800 rounded-full z-20 flex items-center justify-center pointer-events-none">
          <div className="w-10 h-1 bg-slate-700 rounded-full"></div>
        </div>

        {/* Telegram Top App Bar */}
        <div className="pt-6 pb-2.5 px-4 bg-[#17212b] border-b border-slate-800 flex items-center justify-between z-10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-600 to-cyan-500 flex items-center justify-center text-white text-base font-bold shadow-md">
                🎮
              </div>
              <span className="absolute bottom-0 right-0 w-3 h-3 bg-emerald-500 border-2 border-[#17212b] rounded-full"></span>
            </div>
            <div>
              <div className="font-bold text-white text-sm flex items-center gap-1.5">
                ربات فروشگاه کاهش پینگ
                <span className="text-[10px] px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-400 font-mono">bot</span>
              </div>
              <div className="text-[11px] text-emerald-400">آنلاین | هماهنگ با ربات واقعی</div>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            {settings.isForcedChannelJoinEnabled !== false && (
              <button
                type="button"
                onClick={() => setSimulatedChannelJoined((v) => !v)}
                className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                  simulatedChannelJoined
                    ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                    : 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                }`}
                title="شبیه‌سازی وضعیت عضویت کاربر در کانال تلگرام"
              >
                {simulatedChannelJoined ? 'کانال: عضو ✅' : 'کانال: غیرعضو 🔒'}
              </button>
            )}
            <button
              onClick={handleStart}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              title="شروع مجدد (/start)"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition"
              >
                <X className="w-5 h-5" />
              </button>
            )}
          </div>
        </div>

        {/* Telegram Chat Message Stream */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 bg-[#0e1621] bg-[radial-gradient(ellipse_at_top,_rgba(56,189,248,0.08),transparent_60%),radial-gradient(ellipse_at_bottom,_rgba(16,185,129,0.06),transparent_60%)] scroll-smooth">
          {messages.map((m) => {
            const isBot = m.sender === 'BOT';
            return (
              <div key={m.id} className={`flex flex-col ${isBot ? 'items-start' : 'items-end'}`}>
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-sm ${
                    isBot
                      ? 'bg-[#182533] text-slate-100 rounded-tr-xs border border-slate-800/80'
                      : 'bg-[#2b5278] text-white rounded-tl-xs'
                  }`}
                >
                  {m.photoUrl && (
                    <img
                      src={m.photoUrl}
                      alt={m.sender === 'BOT' ? 'تصویر کیف پول کریپتو' : 'رسید'}
                      className={`rounded-xl mb-2 max-h-48 w-full border border-slate-700/50 ${
                        m.sender === 'BOT' ? 'object-contain bg-slate-950/90' : 'object-cover'
                      }`}
                    />
                  )}

                  {m.text && (
                    <div
                      className="whitespace-pre-line leading-relaxed [&_code]:bg-slate-950/90 [&_code]:text-cyan-300 [&_code]:px-2 [&_code]:py-0.5 [&_code]:rounded-lg [&_code]:font-mono [&_code]:inline-block [&_code]:my-0.5 [&_code]:select-all [&_code]:border [&_code]:border-cyan-500/30"
                      dangerouslySetInnerHTML={{ __html: m.text }}
                    />
                  )}

                  <div className={`text-[10px] mt-1 text-left ${isBot ? 'text-slate-500' : 'text-blue-200'}`}>
                    {m.timestamp}
                  </div>
                </div>

                {/* Unified Glass Style Inline Buttons below Bot Message */}
                {m.inlineButtons && m.inlineButtons.length > 0 && (
                  <div className="w-[88%] mt-2 space-y-1.5">
                    {m.inlineButtons.map((btnRow, rIdx) => (
                      <div key={rIdx} className="flex gap-1.5">
                        {btnRow.map((btn, cIdx) => {
                          const glassBtnClass =
                            'flex-1 min-w-0 py-2.5 px-3 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] backdrop-blur-md text-slate-100 hover:text-white text-center text-xs font-semibold border border-white/[0.18] hover:border-white/[0.32] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_4px_14px_rgba(2,6,23,0.28)] transition-all duration-200 active:scale-[0.98] truncate cursor-pointer';
                          const rawUrl = btn.action.startsWith('open_url:') ? btn.action.slice('open_url:'.length) : '';
                          const isSafeHttpUrl = /^https?:\/\//i.test(rawUrl);
                          if (isSafeHttpUrl) {
                            return (
                              <a
                                key={cIdx}
                                href={rawUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`${glassBtnClass} block`}
                              >
                                {btn.text}
                              </a>
                            );
                          }
                          return (
                            <button
                              key={cIdx}
                              type="button"
                              onClick={() => handleInlineAction(btn.action)}
                              className={glassBtnClass}
                            >
                              {btn.text}
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          <div ref={messagesEndRef} />
        </div>

        {/* Telegram Bottom Reply Keyboard: Single Regular Start Button */}
        {isSimulatorBlocked ? (
          <div className="bg-[#17212b] border-t border-red-900/40 p-2.5">
            <button
              type="button"
              onClick={() => handleInlineAction('contact_support')}
              className="w-full py-3 px-3 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/50 text-red-200 text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>📞 ارتباط با پشتیبانی فنی</span>
            </button>
          </div>
        ) : (
          <div className="bg-[#17212b] border-t border-slate-800 p-2.5">
            <button
              type="button"
              onClick={() => handleOpenMainMenu(true)}
              className="w-full py-2.5 px-3 rounded-xl bg-[#242f3d] hover:bg-[#2c3a4d] text-slate-100 text-xs font-medium border border-slate-700/70 transition flex items-center justify-center cursor-pointer active:scale-[0.99]"
            >
              <span>شروع ربات</span>
            </button>
          </div>
        )}

        {/* Input Bar */}
        <form onSubmit={handleSendTextMessage} className="p-2 bg-[#0e1621] border-t border-slate-800 flex gap-2">
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="پیام یا دستور خود را بنویسید..."
            className="flex-1 bg-[#17212b] text-white px-3 py-2 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-cyan-500"
          />
          <button
            type="submit"
            className="p-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white flex items-center justify-center transition"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
