import aiosqlite
from aiogram import Router, F
from aiogram.types import Message
from config import DATABASE_PATH
from keyboards import get_main_menu_kb

router = Router()

@router.message(F.text == "دعوت از دوستان 👥")
async def cmd_referral_info(message: Message):
    user_id = message.from_user.id
    bot_info = await message.bot.get_me()
    bot_username = bot_info.username

    # ساخت لینک دعوت اختصاصی
    ref_link = f"https://t.me/{bot_username}?start=ref_{user_id}"

    # آمار دعوت‌های کاربر از دیتابیس
    async with aiosqlite.connect(DATABASE_PATH) as db:
        # تعداد کاربرانی که با لینک این کاربر عضو شدند
        cursor = await db.execute("SELECT COUNT(*) FROM users WHERE referred_by = ?", (user_id,))
        row = await cursor.fetchone()
        invited_count = row[0] if row else 0

        # تعداد پاداش‌های دریافتی تاکنون
        cursor = await db.execute("SELECT COUNT(*), reward_discount_percent FROM referral_rewards WHERE inviter_user_id = ?", (user_id,))
        rewards_row = await cursor.fetchall()
        rewards_count = len(rewards_row) if rewards_row else 0

        # کدهای تخفیف فعال کاربر
        cursor = await db.execute("SELECT code, percent FROM discount_codes WHERE assigned_user_id = ? AND is_active = 1 AND used_count < max_usage", (user_id,))
        active_codes = await cursor.fetchall()

    codes_text = ""
    if active_codes:
        codes_text = "\n🎁 <b>کدهای تخفیف فعال شما:</b>\n"
        for code, percent in active_codes:
            codes_text += f"▫️ <code>{code}</code> ({percent}٪ تخفیف)\n"

    msg = (
        f"👥 <b>سیستم دعوت از دوستان و دریافت تخفیف شانسی</b>\n\n"
        f"با دعوت از دوستانتان، پس از <b>اولین خرید موفق</b> هر دوست، یک کد تخفیف ویژه به قید قرعه برای شما ساخته خواهد شد!\n\n"
        f"🎲 <b>شانس دریافت تخفیف‌ها:</b>\n"
        f"🎯 تخفیف ۱۰٪ : شانس ۹۸٪\n"
        f"🔥 تخفیف ۱۵٪ : شانس ۱٪\n"
        f"⚡️ تخفیف ویژه ۳۰٪ : شانس ۱٪\n\n"
        f"🔗 <b>لینک دعوت اختصاصی شما:</b>\n"
        f"<code>{ref_link}</code>\n\n"
        f"📊 <b>آمار شما:</b>\n"
        f"👤 تعداد دوستان دعوت‌شده: <b>{invited_count}</b> نفر\n"
        f"🎉 دفعات دریافت پاداش: <b>{rewards_count}</b> بار\n"
        f"{codes_text}\n"
        f"<i>لینک را برای دوستان خود بفرستید و در خریدهای خود صرفه‌جویی کنید!</i>"
    )

    await message.answer(msg, parse_mode="HTML")
