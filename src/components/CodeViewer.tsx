import React, { useState } from 'react';
import { Terminal, Copy, Check, FileCode, Server, ShieldCheck, Download } from 'lucide-react';

export const CodeViewer: React.FC = () => {
  const [selectedFile, setSelectedFile] = useState<string>('bot.py');
  const [copied, setCopied] = useState(false);

  const filesMap: Record<string, { lang: string; description: string; path: string }> = {
    'bot.py': {
      lang: 'python',
      description: 'نقطه ورود اصلی ربات با کتابخانه aiogram 3 و دیسپچر ناهمگام',
      path: '/bot/bot.py'
    },
    'config.py': {
      lang: 'python',
      description: 'تنظیمات، توکن ربات، متغیرهای محیطی و آیدی مدیران',
      path: '/bot/config.py'
    },
    'database.py': {
      lang: 'python',
      description: 'پایگاه داده SQLite ناهمگام (aiosqlite) و تنظیمات پویا',
      path: '/bot/database.py'
    },
    'keyboards.py': {
      lang: 'python',
      description: 'کیبوردهای تعاملی، دکمه‌های شیشه‌ای، منوی اصلی و کاتالوگ',
      path: '/bot/keyboards.py'
    },
    'handlers/start.py': {
      lang: 'python',
      description: 'خوشامدگویی، ثبت خودکار کاربر یکتا و ثبت لینک دعوت',
      path: '/bot/handlers/start.py'
    },
    'handlers/shop.py': {
      lang: 'python',
      description: 'سوئیچ مشاهده محصولات، قفل سرویس‌ها (🟢🟡🔴) و ارسال فیش',
      path: '/bot/handlers/shop.py'
    },
    'handlers/satisfaction.py': {
      lang: 'python',
      description: 'سیستم ثبت رضایت با عکس و متن و ارسال به پشتیبانی آنلاین',
      path: '/bot/handlers/satisfaction.py'
    },
    'handlers/cabinet.py': {
      lang: 'python',
      description: 'کیف پول، سرویس‌ها، تاریخچه سفارشات و حساب کاربری',
      path: '/bot/handlers/cabinet.py'
    },
    'systemd/telegram-bot.service': {
      lang: 'ini',
      description: 'سرویس لینوکس برای اجرای ۲۴ ساعته و بدون قطعی روی VPS',
      path: '/bot/systemd/telegram-bot.service'
    },
    'deploy_vps.sh': {
      lang: 'bash',
      description: 'اسکریپت تک‌کلیک نصب و اجرای اتوماتیک روی سرور اوبونتو/دبیان',
      path: '/bot/deploy_vps.sh'
    },
    'requirements.txt': {
      lang: 'text',
      description: 'پکیج‌های پایتون مورد نیاز',
      path: '/bot/requirements.txt'
    },
    'README.md': {
      lang: 'markdown',
      description: 'راهنمای جامع مستندات فنی و مراحل نصب',
      path: '/bot/README.md'
    }
  };

  const fileSnippets: Record<string, string> = {
    'bot.py': `import asyncio
import logging
import sys
from aiogram import Bot, Dispatcher
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties
from aiogram.fsm.storage.memory import MemoryStorage

from config import BOT_TOKEN
from database import init_db
from handlers import start, shop, satisfaction, cabinet, support

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger("TelegramShopBot")

async def main():
    if not BOT_TOKEN or BOT_TOKEN == "YOUR_BOT_TOKEN_HERE":
        logger.error("❌ لطفا توکن ربات (BOT_TOKEN) را در .env تنظیم کنید!")
        return

    # مقداردهی اولیه جداول SQLite
    await init_db()
    logger.info("✅ دیتابیس آماده شد.")

    bot = Bot(token=BOT_TOKEN, default=DefaultBotProperties(parse_mode=ParseMode.HTML))
    dp = Dispatcher(storage=MemoryStorage())

    # اتصال روترها
    dp.include_router(start.router)
    dp.include_router(shop.router)
    dp.include_router(satisfaction.router)
    dp.include_router(cabinet.router)
    dp.include_router(support.router)

    await bot.delete_webhook(drop_pending_updates=True)
    logger.info("🚀 ربات فروشگاهی تلگرام فعال و آماده دریافت سفارشات است...")
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())`,

    'systemd/telegram-bot.service': `[Unit]
Description=Telegram Shop Bot Service (aiogram 3)
After=network.target

[Service]
Type=simple
User=root
WorkingDirectory=/opt/telegram-shop-bot
ExecStart=/opt/telegram-shop-bot/venv/bin/python3 bot.py
Restart=always
RestartSec=5
StandardOutput=append:/var/log/telegram-bot.log
StandardError=append:/var/log/telegram-bot.error.log
Environment=PYTHONUNBUFFERED=1

[Install]
WantedBy=multi-user.target`,

    'deploy_vps.sh': `#!/bin/bash
set -e
echo "🚀 نصب و استقرار ۲۴ ساعته ربات فروشگاهی روی VPS..."
apt-get update -y && apt-get install -y python3 python3-pip python3-venv git curl
mkdir -p /opt/telegram-shop-bot
cp -r ./* /opt/telegram-shop-bot/
cd /opt/telegram-shop-bot
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp systemd/telegram-bot.service /etc/systemd/system/telegram-bot.service
systemctl daemon-reload
systemctl enable telegram-bot
systemctl restart telegram-bot
echo "✅ ربات با موفقیت نصب شد و ۲۴ ساعته در پس‌زمینه در حال اجراست!"`,

    'database.py': `# توابع دریافت و بررسی سوئیچ‌های پویا در بات:
async def get_switch_value(key: str, default: bool = True) -> bool:
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute("SELECT current_value FROM panel_switches WHERE key = ?", (key,))
        row = await cursor.fetchone()
        if row is not None:
            return str(row[0]).lower().strip() in ("1", "true", "active", "yes", "on")
        return default`,

    'handlers/satisfaction.py': `# پیام اختصاصی مطابق الزامات پرامپت:
# «نظرتون راجع به این سرویس چیه؟ اینجا بنویس 👇🏼»
@router.message(SatisfactionStates.waiting_for_media_or_text, F.photo)
async def handle_received_photo(message: Message, state: FSMContext):
    file_id = message.photo[-1].file_id
    await state.update_data(media_file_id=file_id)
    await state.set_state(SatisfactionStates.waiting_for_comment_after_media)
    await message.answer("نظرتون راجع به این سرویس چیه؟ اینجا بنویس 👇🏼", reply_markup=get_cancel_kb())`
  };

  const currentCode = fileSnippets[selectedFile] || fileSnippets['bot.py'];

  const copyCode = () => {
    navigator.clipboard.writeText(currentCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-slate-900/90 p-5 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Terminal className="w-5 h-5 text-emerald-400" />
            سورس کدهای واقعی پایتون (aiogram 3) و دستورات استقرار VPS
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            تمامی فایل‌ها به صورت واقعی در مسیر <code>/bot</code> پروژه ایجاد شده و آماده انتقال به سرور لینوکس هستند
          </p>
        </div>
      </div>

      {/* VPS 24/7 Deployment Quick Guide */}
      <div className="bg-gradient-to-r from-blue-950/40 via-indigo-950/40 to-slate-900 p-5 rounded-2xl border border-blue-800/40 space-y-3">
        <div className="flex items-center gap-2 text-sm font-bold text-white">
          <Server className="w-4 h-4 text-blue-400" />
          <span>فرمان‌های اجرای ۲۴ ساعته روی سرور اوبونتو / لینوکس (VPS)</span>
        </div>
        <p className="text-xs text-slate-300 leading-relaxed">
          برای اینکه با بستن مرورگر یا پنل، ربات هرگز قطع نشود و به صورت سرویس پس‌زمینه (Background Daemon) اجرا بماند:
        </p>

        <div className="bg-slate-950 p-3 rounded-xl font-mono text-xs text-emerald-400 flex items-center justify-between" dir="ltr">
          <span>sudo systemctl enable --now telegram-bot</span>
          <button
            onClick={() => {
              navigator.clipboard.writeText('sudo systemctl enable --now telegram-bot');
            }}
            className="text-slate-400 hover:text-white px-2 py-0.5 rounded bg-slate-800 text-[10px]"
          >
            کپی
          </button>
        </div>
      </div>

      {/* Code Explorer */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* File Tree */}
        <div className="bg-slate-900 rounded-2xl border border-slate-800 p-4 space-y-2">
          <div className="text-xs font-bold text-white mb-3">ساختار فایل‌های پایتون:</div>
          {Object.entries(filesMap).map(([fileName, meta]) => (
            <button
              key={fileName}
              onClick={() => setSelectedFile(fileName)}
              className={`w-full text-right p-2.5 rounded-xl text-xs font-medium transition-all flex items-center justify-between ${
                selectedFile === fileName
                  ? 'bg-blue-600/20 text-blue-400 border border-blue-500/30'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <div className="flex items-center gap-2 truncate">
                <FileCode className="w-3.5 h-3.5 shrink-0" />
                <span className="font-mono text-[11px] truncate" dir="ltr">
                  {fileName}
                </span>
              </div>
            </button>
          ))}
        </div>

        {/* Code Content */}
        <div className="lg:col-span-3 bg-slate-950 rounded-2xl border border-slate-800 flex flex-col overflow-hidden">
          <div className="bg-slate-900/80 px-4 py-3 border-b border-slate-800 flex items-center justify-between text-xs">
            <div>
              <span className="font-mono text-white font-bold" dir="ltr">
                {selectedFile}
              </span>
              <p className="text-[11px] text-slate-400 mt-0.5">
                {filesMap[selectedFile]?.description}
              </p>
            </div>

            <button
              onClick={copyCode}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>کپی شد!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>کپی کد</span>
                </>
              )}
            </button>
          </div>

          <pre className="p-4 overflow-x-auto text-xs text-slate-300 font-mono leading-relaxed bg-slate-950 flex-1 max-h-[500px]">
            <code>{currentCode}</code>
          </pre>
        </div>
      </div>
    </div>
  );
};
