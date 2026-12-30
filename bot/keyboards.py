from aiogram.types import (
    ReplyKeyboardMarkup,
    KeyboardButton,
    InlineKeyboardMarkup,
    InlineKeyboardButton
)

def get_phone_request_kb() -> ReplyKeyboardMarkup:
    """کیبورد دریافت اجباری شماره تماس"""
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="📱 ارسال و تأیید شماره تماس", request_contact=True)]
        ],
        resize_keyboard=True,
        one_time_keyboard=True
    )

def get_main_menu_kb() -> ReplyKeyboardMarkup:
    """منوی اصلی ربات فروشگاهی بر اساس الزامات مشخص شده"""
    return ReplyKeyboardMarkup(
        keyboard=[
            [
                KeyboardButton(text="خرید سرویس 🛍️"),
                KeyboardButton(text="مشاهده محصولات 📦")
            ],
            [
                KeyboardButton(text="سرویس‌های من 🔑"),
                KeyboardButton(text="سفارش‌های من 📋")
            ],
            [
                KeyboardButton(text="کیف پول 💳"),
                KeyboardButton(text="دعوت از دوستان 👥")
            ],
            [
                KeyboardButton(text="کد تخفیف 🎟️"),
                KeyboardButton(text="پشتیبانی 💬")
            ],
            [
                KeyboardButton(text="ثبت رضایت مشتری ⭐"),
                KeyboardButton(text="حساب کاربری 👤")
            ],
            [
                KeyboardButton(text="کانال اطلاع‌رسانی 📢")
            ]
        ],
        resize_keyboard=True
    )

def get_satisfaction_menu_kb() -> ReplyKeyboardMarkup:
    """کیبورد ثبت رضایت مشتری (اختیاری و با قابلیت خروج)"""
    return ReplyKeyboardMarkup(
        keyboard=[
            [
                KeyboardButton(text="📷 ارسال عکس"),
                KeyboardButton(text="🎥 ارسال ویدیو")
            ],
            [
                KeyboardButton(text="✍️ ارسال نظر متنی")
            ],
            [
                KeyboardButton(text="🔙 بازگشت به منوی اصلی")
            ]
        ],
        resize_keyboard=True
    )

def get_cancel_kb() -> ReplyKeyboardMarkup:
    return ReplyKeyboardMarkup(
        keyboard=[
            [KeyboardButton(text="❌ انصراف و بازگشت")]
        ],
        resize_keyboard=True
    )

def get_products_inline_kb(products, is_purchase_mode: bool = False) -> InlineKeyboardMarkup:
    """کیبورد اینلاین محصولات با نمایش رنگ وضعیت: 🟢 سبز، 🟡 زرد، 🔴 قرمز"""
    buttons = []
    for p in products:
        status_icon = "🟢" if p["status"] == "ACTIVE" else ("🟡" if p["status"] == "UPDATING" else "🔴")
        price_formatted = f"{p['price_toman']:,} تومان"
        btn_text = f"{status_icon} {p['name']} | {price_formatted}"
        callback_action = f"buy_{p['id']}" if is_purchase_mode else f"view_{p['id']}"
        buttons.append([InlineKeyboardButton(text=btn_text, callback_data=callback_action)])

    buttons.append([InlineKeyboardButton(text="🔙 بستن فهرست", callback_data="close_catalog")])
    return InlineKeyboardMarkup(inline_keyboard=buttons)

def get_payment_methods_kb(product_id: str) -> InlineKeyboardMarkup:
    return InlineKeyboardMarkup(
        inline_keyboard=[
            [InlineKeyboardButton(text="💳 کارت به کارت (ارسال فیش)", callback_data=f"pay_card_{product_id}")],
            [InlineKeyboardButton(text="💰 پرداخت از کیف پول ربات", callback_data=f"pay_wallet_{product_id}")],
            [InlineKeyboardButton(text="🎟 اعمال کد تخفیف", callback_data=f"apply_discount_{product_id}")],
            [InlineKeyboardButton(text="❌ انصراف", callback_data="cancel_order")]
        ]
    )
