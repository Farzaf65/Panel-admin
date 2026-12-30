import { BotWorkflow, BotWorkflowVersion } from '../types';

export const initialWorkflows: BotWorkflow[] = [
  {
    id: 'wf_gaming_shop',
    title: 'فروشگاه اصلی و خرید اشتراک کاهش پینگ',
    description: 'گردش کار جامع خرید سرویس‌های گیمینگ شامل ۴ پروتکل، فیلتر لوکیشن آلمان برای پلن‌های حجمی، فرم نوع دستگاه، محاسبه فاکتور و پرداخت کارت به کارت.',
    category: 'shop',
    triggerType: 'text_match',
    triggerValue: '🎮 خرید اشتراک کاهش پینگ',
    isDefault: true,
    isActive: true,
    entryNodeId: 'node_shop_trigger',
    version: 1,
    isDeployed: true,
    deployedAt: '2026-10-24T09:00:00Z',
    author: 'مدیر ارشد سیستم',
    createdAt: '2026-10-24T08:30:00Z',
    updatedAt: '2026-10-24T09:00:00Z',
    nodes: [
      {
        id: 'node_shop_trigger',
        workflowId: 'wf_gaming_shop',
        type: 'trigger',
        title: 'نقطه شروع: درخواست خرید',
        description: 'ورود کاربر از منوی اصلی با کلیک روی «🎮 خرید اشتراک کاهش پینگ»',
        position: { x: 80, y: 180 },
        isActive: true,
        messageText: 'درخواست خرید سرویس کاهش پینگ فعال شد.',
        defaultNextNodeId: 'node_service_menu'
      },
      {
        id: 'node_service_menu',
        workflowId: 'wf_gaming_shop',
        type: 'menu',
        title: 'منوی انتخاب پروتکل گیمینگ',
        description: 'نمایش چهار گزینه شیشه‌ای استاندارد با پینگ بهینه',
        position: { x: 380, y: 180 },
        isActive: true,
        messageText: '🎮 **انتخاب سرویس کاهش پینگ و رفع تحریم**\n\nلطفاً یکی از پروتکل‌های اختصاصی زیر را متناسب با نیاز خود انتخاب کنید:',
        keyboardType: 'inline',
        buttons: [
          {
            id: 'btn_srv_wg',
            text: '⚡ سرویس WireGuard',
            buttonType: 'inline',
            row: 0,
            col: 0,
            targetNodeId: 'node_plan_wireguard',
            callbackData: 'srv:srv_wireguard'
          },
          {
            id: 'btn_srv_awg',
            text: '🛡️ سرویس AmneziaWG (ضد فیلتر)',
            buttonType: 'inline',
            row: 0,
            col: 1,
            targetNodeId: 'node_plan_amneziawg',
            callbackData: 'srv:srv_amneziawg'
          },
          {
            id: 'btn_srv_ovpn',
            text: '🔒 سرویس OpenVPN',
            buttonType: 'inline',
            row: 1,
            col: 0,
            targetNodeId: 'node_plan_openvpn',
            callbackData: 'srv:srv_openvpn'
          },
          {
            id: 'btn_srv_dns',
            text: '🎯 DNS اختصاصی و مستقل گیمینگ',
            buttonType: 'inline',
            row: 1,
            col: 1,
            targetNodeId: 'node_plan_dns',
            callbackData: 'srv:srv_dns'
          }
        ]
      },
      {
        id: 'node_plan_wireguard',
        workflowId: 'wf_gaming_shop',
        type: 'product_select',
        title: 'تعرفه‌های WireGuard',
        description: 'انتخاب پلن‌های حجمی یا نامحدود وایرگارد',
        position: { x: 740, y: 80 },
        isActive: true,
        selectedServiceId: 'srv_wireguard',
        messageText: '⚡ **تعرفه‌های WireGuard گیمینگ:**\n\n🔹 نامحدود: ۳۵۰٬۰۰۰ تومان (همه لوکیشن‌ها)\n🔹 ۳۵ گیگ: ۲۹۸٬۰۰۰ تومان (فقط آلمان 🇩🇪)\n🔹 ۲۳ گیگ: ۲۴۹٬۰۰۰ تومان (فقط آلمان 🇩🇪)\n🔹 ۱۵ گیگ: ۲۲۰٬۰۰۰ تومان (فقط آلمان 🇩🇪)',
        keyboardType: 'inline',
        defaultNextNodeId: 'node_device_form',
        buttons: [
          { id: 'b_wg_unl', text: '♾️ نامحدود - ۳۵۰٬۰۰۰ تومان', buttonType: 'inline', row: 0, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_wireguard:wg_unlimited' },
          { id: 'b_wg_35', text: '📦 ۳۵ گیگ - ۲۹۸٬۰۰۰ تومان', buttonType: 'inline', row: 1, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_wireguard:wg_35gb' },
          { id: 'b_wg_23', text: '📦 ۲۳ گیگ - ۲۴۹٬۰۰۰ تومان', buttonType: 'inline', row: 2, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_wireguard:wg_23gb' },
          { id: 'b_wg_15', text: '📦 ۱۵ گیگ - ۲۲۰٬۰۰۰ تومان', buttonType: 'inline', row: 3, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_wireguard:wg_15gb' }
        ]
      },
      {
        id: 'node_plan_amneziawg',
        workflowId: 'wf_gaming_shop',
        type: 'product_select',
        title: 'تعرفه‌های AmneziaWG',
        description: 'پلن‌های نسخه امن با پکت‌های تصادفی',
        position: { x: 740, y: 220 },
        isActive: true,
        selectedServiceId: 'srv_amneziawg',
        messageText: '🛡️ **تعرفه‌های AmneziaWG ضد تحریم:**\n\n🔹 نامحدود: ۳۷۰٬۰۰۰ تومان (همه لوکیشن‌ها)\n🔹 ۵۰ گیگ: ۳۱۰٬۰۰۰ تومان (فقط آلمان 🇩🇪)\n🔹 ۳۰ گیگ: ۲۶۰٬۰۰۰ تومان (فقط آلمان 🇩🇪)',
        keyboardType: 'inline',
        defaultNextNodeId: 'node_device_form',
        buttons: [
          { id: 'b_awg_unl', text: '♾️ نامحدود - ۳۷۰٬۰۰۰ تومان', buttonType: 'inline', row: 0, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_amneziawg:awg_unlimited' },
          { id: 'b_awg_50', text: '📦 ۵۰ گیگ - ۳۱۰٬۰۰۰ تومان', buttonType: 'inline', row: 1, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_amneziawg:awg_50gb' },
          { id: 'b_awg_30', text: '📦 ۳۰ گیگ - ۲۶۰٬۰۰۰ تومان', buttonType: 'inline', row: 2, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_amneziawg:awg_30gb' }
        ]
      },
      {
        id: 'node_plan_openvpn',
        workflowId: 'wf_gaming_shop',
        type: 'product_select',
        title: 'تعرفه‌های OpenVPN',
        description: 'پلن‌های UDP/TCP اوپن‌وی‌پی‌ان با پایداری حداکثری',
        position: { x: 740, y: 360 },
        isActive: true,
        selectedServiceId: 'srv_openvpn',
        messageText: '🔒 **تعرفه‌های OpenVPN (سرور آلمان 🇩🇪):**\n\n🔹 نامحدود: ۶۳۰٬۰۰۰ تومان\n🔹 ۵۸ گیگابایت: ۴۴۰٬۰۰۰ تومان\n🔹 ۴۲ گیگابایت: ۳۴۶٬۰۰۰ تومان',
        keyboardType: 'inline',
        defaultNextNodeId: 'node_device_form',
        buttons: [
          { id: 'b_ovpn_unl', text: '♾️ نامحدود - ۶۳۰٬۰۰۰ تومان', buttonType: 'inline', row: 0, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_openvpn:ovpn_unlimited' },
          { id: 'b_ovpn_58', text: '📦 ۵۸ گیگابایت - ۴۴۰٬۰۰۰ تومان', buttonType: 'inline', row: 1, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_openvpn:ovpn_58gb' },
          { id: 'b_ovpn_42', text: '📦 ۴۲ گیگابایت - ۳۴۶٬۰۰۰ تومان', buttonType: 'inline', row: 2, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_openvpn:ovpn_42gb' }
        ]
      },
      {
        id: 'node_plan_dns',
        workflowId: 'wf_gaming_shop',
        type: 'product_select',
        title: 'تعرفه‌های DNS گیمینگ',
        description: 'محصول کاملاً مستقل بدون نیاز به فیلترشکن',
        position: { x: 740, y: 500 },
        isActive: true,
        selectedServiceId: 'srv_dns',
        messageText: '🎯 **تعرفه‌های DNS مستقل گیمینگ:**\n\n🔹 اقتصادی ۱ ماهه: ۱۴۰٬۰۰۰ تومان\n🔹 اختصاصی کم‌پینگ: ۲۴۰٬۰۰۰ تومان\n🔹 نامحدود VIP: ۳۰۰٬۰۰۰ تومان',
        keyboardType: 'inline',
        defaultNextNodeId: 'node_device_form',
        buttons: [
          { id: 'b_dns_eco', text: '⚡ اقتصادی ۱ ماهه - ۱۴۰٬۰۰۰ تومان', buttonType: 'inline', row: 0, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_dns:dns_eco' },
          { id: 'b_dns_vip', text: '🚀 اختصاصی کم‌پینگ - ۲۴۰٬۰۰۰ تومان', buttonType: 'inline', row: 1, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_dns:dns_vip' },
          { id: 'b_dns_unl', text: '♾️ نامحدود VIP - ۳۰۰٬۰۰۰ تومان', buttonType: 'inline', row: 2, col: 0, targetNodeId: 'node_device_form', callbackData: 'plan:srv_dns:dns_unlimited' }
        ]
      },
      {
        id: 'node_device_form',
        workflowId: 'wf_gaming_shop',
        type: 'form',
        title: 'فرم هوشمند مشخصات دستگاه',
        description: 'دریافت نوع سیستم‌عامل کاربر جهت ارسال کانفیگ متناسب',
        position: { x: 1100, y: 260 },
        isActive: true,
        messageText: '📋 **تکمیل مشخصات جهت پیکربندی دقیق کانفیگ:**',
        defaultNextNodeId: 'node_checkout_order',
        formFields: [
          {
            id: 'field_device_os',
            key: 'device_os',
            label: 'نوع سیستم‌عامل / دستگاه',
            type: 'select',
            isRequired: true,
            defaultValue: 'windows',
            options: [
              { label: 'کامپیوتر و لپ‌تاپ (Windows)', value: 'windows' },
              { label: 'گوشی اندروید (Android)', value: 'android' },
              { label: 'آیفون و آیپد (iOS)', value: 'ios' },
              { label: 'کنسول بازی (PlayStation / Xbox)', value: 'console' },
              { label: 'مودم و روتر (Router)', value: 'router' }
            ]
          },
          {
            id: 'field_gamer_id',
            key: 'gamer_tag',
            label: 'آیدی یا بازی اصلی (اختیاری جهت بهینه‌سازی پینگ)',
            type: 'text',
            placeholder: 'مثلاً: Warzone, CS2, Valorant, Dota2',
            isRequired: false
          }
        ],
        formSubmitButtonText: 'تأیید و صدور فاکتور 💳'
      },
      {
        id: 'node_checkout_order',
        workflowId: 'wf_gaming_shop',
        type: 'order_checkout',
        title: 'صدور پیش‌فاکتور و واریز کارت به کارت',
        description: 'نمایش مشخصات پرداخت، شماره کارت فرزاد کریم‌پور و دریافت فیش',
        position: { x: 1450, y: 260 },
        isActive: true,
        messageText: '💳 **پیش‌فاکتور پرداخت سفارش کاهش پینگ**\n\n📌 لطفاً مبلغ سفارش را به کارت زیر واریز نموده و سپس با زدن دکمه «📸 ارسال فیش پرداخت»، تصویر رسید بانکی خود را ارسال فرمایید:\n\n💳 **شماره کارت:** `۶۲۱۹-۸۶۱۸-۷۹۹۸-۵۳۲۲`\n👤 **به نام:** فرزاد کریم‌پور\n🏦 **بانک:** آینده\n\n⚠️ توجه: پس از بررسی و تأیید فیش توسط واحد مالی، کانفیگ اختصاصی فوراً برای شما ارسال خواهد شد.',
        keyboardType: 'inline',
        defaultNextNodeId: 'node_order_success',
        buttons: [
          {
            id: 'btn_send_receipt_step',
            text: '📸 ارسال فیش پرداخت',
            buttonType: 'inline',
            row: 0,
            col: 0,
            callbackData: 'send_receipt_now',
            targetNodeId: 'node_order_success'
          },
          {
            id: 'btn_cancel_order_step',
            text: '❌ انصراف از خرید',
            buttonType: 'inline',
            row: 1,
            col: 0,
            callbackData: 'menu_main',
            targetNodeId: 'node_shop_trigger'
          }
        ]
      },
      {
        id: 'node_order_success',
        workflowId: 'wf_gaming_shop',
        type: 'end',
        title: 'ثبت نهایی سفارش و انتظار تأیید مالی',
        description: 'ثبت در دیتابیس با وضعیت در انتظار تأیید و ارسال اعلان به پنل مدیریت',
        position: { x: 1800, y: 260 },
        isActive: true,
        messageText: '✅ **فیش پرداخت با موفقیت ثبت شد!**\n\nسفارش شما در صف بررسی حسابداری قرار گرفت. به محض تأیید مبلغ، کانفیگ شما به صورت خودکار در همین چت تحویل خواهد شد.\n\nکد پیگیری شما به زودی ثبت می‌شود. با تشکر از اعتماد شما 🎮',
        keyboardType: 'reply',
        actions: [
          {
            id: 'act_alert_admin_new_order',
            actionType: 'SEND_ADMIN_ALERT',
            description: 'ارسال اعلان ثبت سفارش جدید به ادمین تلگرام',
            params: { template: 'order_submitted' }
          }
        ]
      }
    ],
    edges: [
      { id: 'e1', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_shop_trigger', targetNodeId: 'node_service_menu', label: 'کلیک خرید' },
      { id: 'e2', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_service_menu', targetNodeId: 'node_plan_wireguard', label: 'WireGuard' },
      { id: 'e3', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_service_menu', targetNodeId: 'node_plan_amneziawg', label: 'AmneziaWG' },
      { id: 'e4', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_service_menu', targetNodeId: 'node_plan_openvpn', label: 'OpenVPN' },
      { id: 'e5', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_service_menu', targetNodeId: 'node_plan_dns', label: 'DNS' },
      { id: 'e6', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_plan_wireguard', targetNodeId: 'node_device_form', label: 'انتخاب تعرفه' },
      { id: 'e7', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_plan_amneziawg', targetNodeId: 'node_device_form', label: 'انتخاب تعرفه' },
      { id: 'e8', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_plan_openvpn', targetNodeId: 'node_device_form', label: 'انتخاب تعرفه' },
      { id: 'e9', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_plan_dns', targetNodeId: 'node_device_form', label: 'انتخاب تعرفه' },
      { id: 'e10', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_device_form', targetNodeId: 'node_checkout_order', label: 'ثبت فرم' },
      { id: 'e11', workflowId: 'wf_gaming_shop', sourceNodeId: 'node_checkout_order', targetNodeId: 'node_order_success', label: 'ارسال رسید' }
    ]
  },
  {
    id: 'wf_support',
    title: 'پشتیبانی آنلاین و فرم تیکت',
    description: 'گردش کار دریافت پیام پشتیبانی با فرم دسته‌بندی موضوع، دریافت شماره تماس و ارسال به صف مدیریت.',
    category: 'support',
    triggerType: 'text_match',
    triggerValue: '🎧 پشتیبانی',
    isDefault: true,
    isActive: true,
    entryNodeId: 'node_sup_start',
    version: 1,
    isDeployed: true,
    deployedAt: '2026-10-24T09:00:00Z',
    author: 'مدیر ارشد سیستم',
    createdAt: '2026-10-24T08:45:00Z',
    updatedAt: '2026-10-24T09:00:00Z',
    nodes: [
      {
        id: 'node_sup_start',
        workflowId: 'wf_support',
        type: 'trigger',
        title: 'ورود به بخش پشتیبانی',
        description: 'کلیک روی دکمه «🎧 پشتیبانی» در منوی اصلی',
        position: { x: 100, y: 150 },
        isActive: true,
        defaultNextNodeId: 'node_sup_form'
      },
      {
        id: 'node_sup_form',
        workflowId: 'wf_support',
        type: 'form',
        title: 'فرم ثبت پیام پشتیبانی',
        description: 'دریافت موضوع مشکل و شرح درخواست کاربر',
        position: { x: 420, y: 150 },
        isActive: true,
        messageText: '🎧 **واحد پشتیبانی فنی و مالی ۲۴ ساعته**\n\nلطفاً موضوع و شرح پیام خود را وارد نمایید تا همکاران ما سریعاً پاسخ دهند:',
        defaultNextNodeId: 'node_sup_alert',
        formFields: [
          {
            id: 'f_sup_cat',
            key: 'subject',
            label: 'دسته‌بندی موضوع',
            type: 'select',
            isRequired: true,
            defaultValue: 'tech',
            options: [
              { label: 'مشکل اتصال یا پینگ بالا', value: 'tech' },
              { label: 'پیگیری و تأیید واریز کارت به کارت', value: 'finance' },
              { label: 'راهنمایی تنظیم کانفیگ روی دستگاه', value: 'tutorial' },
              { label: 'سایر موارد', value: 'other' }
            ]
          },
          {
            id: 'f_sup_msg',
            key: 'message',
            label: 'متن پیام یا سوال شما',
            type: 'textarea',
            placeholder: 'توضیحات کامل مشکل خود را بنویسید...',
            isRequired: true
          }
        ],
        formSubmitButtonText: 'ارسال به پشتیبانی 🚀'
      },
      {
        id: 'node_sup_alert',
        workflowId: 'wf_support',
        type: 'action',
        title: 'ثبت در سیستم و اعلان به ادمین',
        description: 'ایجاد تیکت در دیتابیس پنل مدیریت',
        position: { x: 780, y: 150 },
        isActive: true,
        defaultNextNodeId: 'node_sup_thanks',
        actions: [
          {
            id: 'act_create_ticket',
            actionType: 'FORWARD_SUPPORT',
            description: 'ثبت تیکت در پنل پشتیبانی آنلاین',
            params: { notifyRole: 'support' }
          }
        ]
      },
      {
        id: 'node_sup_thanks',
        workflowId: 'wf_support',
        type: 'end',
        title: 'پیام دریافت تیکت',
        description: 'اطلاع‌رسانی به کاربر و بازگشت به منوی اصلی',
        position: { x: 1120, y: 150 },
        isActive: true,
        messageText: '✅ **پیام شما با موفقیت ثبت گردید.**\n\nهمکاران پشتیبانی ظرف چند دقیقه به تیکت شما در همین چت پاسخ خواهند داد.\n👤 آیدی ربات و پشتیبانی: @LastCircleKingBot'
      }
    ],
    edges: [
      { id: 'es1', workflowId: 'wf_support', sourceNodeId: 'node_sup_start', targetNodeId: 'node_sup_form', label: 'شروع تیکت' },
      { id: 'es2', workflowId: 'wf_support', sourceNodeId: 'node_sup_form', targetNodeId: 'node_sup_alert', label: 'ارسال فرم' },
      { id: 'es3', workflowId: 'wf_support', sourceNodeId: 'node_sup_alert', targetNodeId: 'node_sup_thanks', label: 'تایید ثبت' }
    ]
  }
];

export const initialWorkflowVersions: BotWorkflowVersion[] = [
  {
    id: 'ver_wf_gaming_shop_1',
    workflowId: 'wf_gaming_shop',
    versionNumber: 1,
    changelog: 'نسخه پایدار اولیه: ساختار ۴ پروتکل، اعتبارسنجی لوکیشن آلمان برای پلن‌های حجمی و اتصال پرداخت.',
    author: 'مدیر ارشد سیستم',
    snapshot: {
      title: initialWorkflows[0].title,
      description: initialWorkflows[0].description,
      triggerType: initialWorkflows[0].triggerType,
      triggerValue: initialWorkflows[0].triggerValue,
      entryNodeId: initialWorkflows[0].entryNodeId,
      nodes: initialWorkflows[0].nodes,
      edges: initialWorkflows[0].edges
    },
    deployedAt: '2026-10-24T09:00:00Z',
    isLive: true
  }
];
