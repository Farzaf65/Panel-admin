import asyncio
import logging
import sys
from aiogram import Bot, Dispatcher
from aiogram.enums import ParseMode
from aiogram.client.default import DefaultBotProperties
from aiogram.fsm.storage.memory import MemoryStorage

from config import BOT_TOKEN
from database import init_db
from handlers import start, shop, satisfaction, referral, cabinet, support

# تنظیمات لاگینگ برای پایش دائمی ۲۴ ساعته روی سرور
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)
logger = logging.getLogger("TelegramShopBot")

async def main():
    if not BOT_TOKEN or BOT_TOKEN == "YOUR_BOT_TOKEN_HERE":
        logger.error("❌ توکن ربات تلگرام (BOT_TOKEN) در فایل config.py یا .env تنظیم نشده است!")
        print("\n" + "="*60)
        print("⚠️ لطفا ابتدا فایل .env یا config.py را باز کرده و توکن دریافتی از @BotFather را قرار دهید.")
        print("="*60 + "\n")
        return

    # مقداردهی اولیه جداول دیتابیس
    logger.info("در حال اتصال و راه‌اندازی دیتابیس SQLite...")
    await init_db()
    logger.info("✅ دیتابیس با موفقیت آماده به کار شد.")

    # تعریف بات با پارس مود HTML پیش‌فرض
    bot = Bot(
        token=BOT_TOKEN,
        default=DefaultBotProperties(parse_mode=ParseMode.HTML)
    )

    dp = Dispatcher(storage=MemoryStorage())

    # اتصال روترها به دیسپچر
    dp.include_router(start.router)
    dp.include_router(shop.router)
    dp.include_router(satisfaction.router)
    dp.include_router(referral.router)
    dp.include_router(cabinet.router)
    dp.include_router(support.router)

    # حذف پیام‌های بروزرسانی خوانده نشده هنگام شروع مجدد (Drop Pending Updates)
    await bot.delete_webhook(drop_pending_updates=True)
    logger.info("🚀 ربات فروشگاهی تلگرام فعال شد و آماده پاسخگویی به کاربران است...")

    try:
        await dp.start_polling(bot)
    finally:
        await bot.session.close()

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except (KeyboardInterrupt, SystemExit):
        logger.info("ربات متوقف شد.")
