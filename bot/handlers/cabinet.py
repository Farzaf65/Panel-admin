import aiosqlite
from aiogram import Router, F
from aiogram.types import Message
from config import DATABASE_PATH, CHANNEL_USERNAME
from database import get_user, get_setting

router = Router()

# ----------------- سرویس‌های من -----------------
@router.message(F.text == "سرویس‌های من 🔑")
async def cmd_my_services(message: Message):
    user_id = message.from_user.id
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("""
            SELECT o.id, o.order_number, o.product_name, o.delivered_config, o.created_at 
            FROM orders o
            WHERE o.user_id = ? AND o.status = 'PAID_COMPLETED' AND o.delivered_config IS NOT NULL
            ORDER BY o.created_at DESC
        """, (user_id,))
        orders = await cursor.fetchall()

    if not orders:
        await message.answer(
            "🔑 شما در حال حاضر سرویس فعالی ندارید.\nجهت تهیه سرویس، از منوی «خرید سرویس 🛍️» اقدام نمایید."
        )
        return

    text = "🔑 <b>سرویس‌های فعال شما:</b>\n\n"
    for ord_item in orders:
        text += (
            f"📦 <b>{ord_item['product_name']}</b> (سفارش #{ord_item['order_number']})\n"
            f"کانفیگ اتصال شما:\n"
            f"<code>{ord_item['delivered_config']}</code>\n"
            f"---------------------------\n"
        )
    await message.answer(text, parse_mode="HTML")

# ----------------- سفارش‌های من -----------------
@router.message(F.text == "سفارش‌های من 📋")
async def cmd_my_orders(message: Message):
    user_id = message.from_user.id
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("""
            SELECT order_number, product_name, final_price_toman, status, created_at 
            FROM orders 
            WHERE user_id = ? 
            ORDER BY created_at DESC LIMIT 10
        """, (user_id,))
        orders = await cursor.fetchall()

    if not orders:
        await message.answer("📋 شما تاکنون سفارشی ثبت نکرده‌اید.")
        return

    status_map = {
        'PENDING_PAYMENT': '⏳ در انتظار پرداخت',
        'PENDING_APPROVAL': '🔍 در انتظار تأیید ادمین',
        'PAID_COMPLETED': '✅ تکمیل و تحویل داده شده',
        'REJECTED': '❌ رد شده',
        'CANCELLED': '🚫 لغو شده',
        'SOFT_DELETED': '🗑 حذف شده'
    }

    text = "📋 <b>تاریخچه آخرین سفارش‌های شما:</b>\n\n"
    for o in orders:
        st = status_map.get(o['status'], o['status'])
        text += (
            f"🔖 سفارش #{o['order_number']} | {o['product_name']}\n"
            f"💰 مبلغ: {o['final_price_toman']:,} تومان\n"
            f"📌 وضعیت: {st}\n\n"
        )
    await message.answer(text, parse_mode="HTML")

# ----------------- کیف پول -----------------
@router.message(F.text == "کیف پول 💳")
async def cmd_wallet(message: Message):
    user = await get_user(message.from_user.id)
    balance = user["wallet_balance"] if user else 0
    balance_toman = f"{balance:,} تومان"
    balance_rial = f"{balance * 10:,} ریال"

    msg = (
        f"💳 <b>کیف پول کاربری شما</b>\n\n"
        f"💰 موجودی فعلی:\n"
        f"🔹 <b>{balance_toman}</b>\n"
        f"🔹 {balance_rial}\n\n"
        f"شما می‌توانید با موجودی کیف پول خود، سرویس‌های مورد نیاز را سریع و بدون انتظار تأیید کارت‌به‌کارت خریداری کنید.\n"
        f"جهت شارژ کیف پول با پشتیبانی در ارتباط باشید."
    )
    await message.answer(msg, parse_mode="HTML")

# ----------------- کد تخفیف -----------------
@router.message(F.text == "کد تخفیف 🎟️")
async def cmd_discount_info(message: Message):
    msg = (
        "🎟 <b>کدهای تخفیف</b>\n\n"
        "شما می‌توانید کدهای تخفیف خود را هنگام سفارش در مرحله خرید وارد نمایید.\n"
        "همچنین با دعوت از دوستان، کدهای تخفیف ۱۰٪، ۱۵٪ و ۳۰٪ به قید قرعه به شما هدیه داده می‌شود!"
    )
    await message.answer(msg)

# ----------------- حساب کاربری -----------------
@router.message(F.text == "حساب کاربری 👤")
async def cmd_user_account(message: Message):
    user = await get_user(message.from_user.id)
    if not user:
        await message.answer("اطلاعات کاربری یافت نشد.")
        return

    phone = user["phone_number"] or "ثبت نشده"
    balance = f"{user['wallet_balance']:,} تومان"
    
    msg = (
        f"👤 <b>پروفایل کاربری شما:</b>\n\n"
        f"🆔 شناسه تلگرام: <code>{user['id']}</code>\n"
        f"👤 نام: {user['first_name']} {user['last_name'] or ''}\n"
        f"📱 شماره تماس: <code>{phone}</code>\n"
        f"💰 موجودی کیف پول: <b>{balance}</b>\n"
        f"📅 تاریخ عضویت: {user['registered_at'][:10]}\n"
    )
    await message.answer(msg, parse_mode="HTML")

# ----------------- کانال اطلاع‌رسانی -----------------
@router.message(F.text == "کانال اطلاع‌رسانی 📢")
async def cmd_channel(message: Message):
    ch = await get_setting("channel_username", CHANNEL_USERNAME)
    clean_ch = ch.replace("@", "")
    url = f"https://t.me/{clean_ch}"
    msg = (
        f"📢 <b>کانال اطلاع‌رسانی مجموعه ما</b>\n\n"
        f"برای دریافت آخرین اخبار سرورها، تخفیف‌های مناسبتی و وضعیت شبکه‌ها در کانال ما عضو شوید:\n"
        f"👉 <a href='{url}'>{ch}</a>"
    )
    await message.answer(msg, parse_mode="HTML", disable_web_page_preview=True)
