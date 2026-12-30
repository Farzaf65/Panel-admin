import uuid
from aiogram import Router, F
from aiogram.types import Message, CallbackQuery
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from keyboards import (
    get_products_inline_kb, 
    get_payment_methods_kb, 
    get_cancel_kb, 
    get_main_menu_kb
)
from database import (
    get_setting, 
    get_all_products, 
    get_product_by_id, 
    create_order,
    get_user
)
from config import CARD_NUMBER, CARD_HOLDER, BANK_NAME, ADMIN_IDS

router = Router()

class OrderProcess(StatesGroup):
    waiting_for_discount_code = State()
    waiting_for_receipt = State()

# ----------------- مشاهده محصولات (سوئیچ مستقل) -----------------
@router.message(F.text == "مشاهده محصولات 📦")
async def cmd_view_products(message: Message):
    is_view_enabled = await get_setting("is_product_view_enabled", "1")
    if is_view_enabled != "1":
        disabled_msg = await get_setting(
            "product_view_disabled_msg",
            "⚠️ در حال حاضر بخش مشاهده محصولات موقتاً غیرفعال است. لطفاً بعداً مراجعه فرمایید."
        )
        await message.answer(disabled_msg)
        return

    products = await get_all_products()
    if not products:
        await message.answer("هنوز محصولی در سیستم تعریف نشده است.")
        return

    text = (
        "📦 <b>فهرست محصولات و سرویس‌ها</b>\n\n"
        "🟢 = فعال و تحویل آنی\n"
        "🟡 = در حال به‌روزرسانی سرورها\n"
        "🔴 = موقتاً قفل و غیرفعال\n\n"
        "روی هر محصول کلیک کنید تا مشخصات کامل آن را ببینید:"
    )
    await message.answer(text, reply_markup=get_products_inline_kb(products, is_purchase_mode=False), parse_mode="HTML")

@router.callbackQuery(F.data.startswith("view_"))
async def cb_view_single_product(callback: CallbackQuery):
    product_id = callback.data.replace("view_", "")
    product = await get_product_by_id(product_id)
    if not product:
        await callback.answer("محصول یافت نشد.", show_alert=True)
        return

    status_badge = (
        "🟢 فعال" if product["status"] == "ACTIVE" 
        else ("🟡 در حال به‌روزرسانی" if product["status"] == "UPDATING" else "🔴 غیرفعال و قفل")
    )
    price_toman = f"{product['price_toman']:,} تومان"
    price_rial = f"{product['price_toman'] * 10:,} ریال"

    msg = (
        f"🏷 <b>{product['name']}</b>\n"
        f"📂 دسته‌بندی: {product['category']}\n"
        f"📊 وضعیت سرویس: {status_badge}\n"
        f"⏳ مدت اعتبار: {product['duration_days']} روز\n"
        f"🌐 حجم ترافیک: {product['traffic_gb']} گیگابایت\n"
        f"💰 قیمت: <b>{price_toman}</b> ({price_rial})\n\n"
        f"📝 <b>توضیحات:</b>\n{product['description'] or 'بدون توضیح اضافی'}\n"
    )

    if product["status"] != "ACTIVE" and product["status_message"]:
        msg += f"\n📢 <b>پیام پشتیبانی:</b>\n{product['status_message']}\n"

    await callback.message.edit_text(msg, parse_mode="HTML")
    await callback.answer()

# ----------------- خرید سرویس (سوئیچ کلی فروش + وضعیت سرویس) -----------------
@router.message(F.text == "خرید سرویس 🛍️")
async def cmd_buy_service(message: Message):
    # بررسی سوئیچ کلی فروشگاه
    is_store_open = await get_setting("is_store_open", "1")
    if is_store_open != "1":
        closed_msg = await get_setting(
            "store_closed_msg",
            "🔒 فروشگاه موقتاً در حال به‌روزرسانی زیرساخت است و ثبت سفارش جدید غیرفعال می‌باشد."
        )
        await message.answer(closed_msg)
        return

    products = await get_all_products()
    if not products:
        await message.answer("محصولی جهت خرید موجود نیست.")
        return

    text = (
        "🛍 <b>سرویس مورد نظر خود را جهت خرید انتخاب کنید:</b>\n\n"
        "توجه: سرویس‌های با وضعیت 🔴 قفل بوده و سفارش برای آنها ثبت نمی‌شود."
    )
    await message.answer(text, reply_markup=get_products_inline_kb(products, is_purchase_mode=True), parse_mode="HTML")

@router.callbackQuery(F.data.startswith("buy_"))
async def cb_select_product_to_buy(callback: CallbackQuery, state: FSMContext):
    # مجدد وضعیت فروشگاه چک شود
    is_store_open = await get_setting("is_store_open", "1")
    if is_store_open != "1":
        closed_msg = await get_setting("store_closed_msg", "🔒 فروشگاه در حال حاضر بسته است.")
        await callback.answer(closed_msg, show_alert=True)
        return

    product_id = callback.data.replace("buy_", "")
    product = await get_product_by_id(product_id)
    if not product:
        await callback.answer("سرویس مورد نظر یافت نشد.", show_alert=True)
        return

    # بررسی وضعیت سرویس: اگر 🔴 LOCKED باشد، اجازه ثبت سفارش داده نمی‌شود
    if product["status"] == "LOCKED":
        warning = product["status_message"] or "این سرویس موقتاً قفل و غیرفعال است و امکان خرید وجود ندارد."
        await callback.answer(f"⛔️ {warning}", show_alert=True)
        return

    # ذخیره در وضعیت موقت FSM
    await state.update_data(
        product_id=product["id"],
        product_name=product["name"],
        price_toman=product["price_toman"],
        discount_toman=0,
        final_price_toman=product["price_toman"]
    )

    alert_text = ""
    if product["status"] == "UPDATING":
        alert_text = f"\n\n⚠️ <b>هشدار به روزرسانی:</b>\n{product['status_message'] or 'این سرویس در حال ارتقا است و ممکن است تحویل آن با تأخیر همراه باشد.'}"

    price_formatted = f"{product['price_toman']:,} تومان"
    msg = (
        f"🛒 <b>پیش‌فاکتور سفارش:</b>\n\n"
        f"🔹 سرویس انتخابی: <b>{product['name']}</b>\n"
        f"🔹 مدت زمان: {product['duration_days']} روز\n"
        f"🔹 حجم: {product['traffic_gb']} GB\n"
        f"🔹 مبلغ قابل پرداخت: <b>{price_formatted}</b>"
        f"{alert_text}\n\n"
        f"روش پرداخت خود را انتخاب کنید:"
    )
    await callback.message.edit_text(msg, reply_markup=get_payment_methods_kb(product_id), parse_mode="HTML")
    await callback.answer()

@router.callbackQuery(F.data.startswith("pay_card_"))
async def cb_pay_card(callback: CallbackQuery, state: FSMContext):
    data = await state.get_data()
    final_price = data.get("final_price_toman", 0)

    card_num = await get_setting("card_number", CARD_NUMBER)
    card_holder = await get_setting("card_holder", CARD_HOLDER)
    bank_name = await get_setting("bank_name", BANK_NAME)

    msg = (
        f"💳 <b>اطلاعات پرداخت کارت به کارت:</b>\n\n"
        f"💰 مبلغ دقیق: <b>{final_price:,} تومان</b> ({final_price * 10:,} ریال)\n"
        f"🏦 بانک: {bank_name}\n"
        f"👤 به نام: <b>{card_holder}</b>\n"
        f"🔢 شماره کارت:\n<code>{card_num}</code> (لمس کنید تا کپی شود)\n\n"
        f"📸 لطفاً پس از واریز، <b>تصویر فیش واریزی</b> را همینجا ارسال نمایید."
    )
    await state.set_state(OrderProcess.waiting_for_receipt)
    await callback.message.answer(msg, reply_markup=get_cancel_kb(), parse_mode="HTML")
    await callback.answer()

@router.message(OrderProcess.waiting_for_receipt, F.photo)
async def handle_receipt_photo(message: Message, state: FSMContext):
    data = await state.get_data()
    product_id = data.get("product_id")
    price = data.get("price_toman", 0)
    discount = data.get("discount_toman", 0)
    final_price = data.get("final_price_toman", price - discount)

    photo_id = message.photo[-1].file_id
    order_id = f"ord-{uuid.uuid4().hex[:8]}"

    order_num = await create_order(
        order_id=order_id,
        user_id=message.from_user.id,
        product_id=product_id,
        original_price=price,
        discount=discount,
        final_price=final_price,
        payment_method="CARD_TO_CARD",
        receipt_file_id=photo_id
    )

    await state.clear()
    await message.answer(
        f"✅ <b>فیش واریزی شما با موفقیت ثبت شد!</b>\n\n"
        f"🔖 شماره پیگیری سفارش: <code>{order_num}</code>\n"
        f"سفارش شما در صف بررسی مدیریت قرار گرفت. به محض تأیید فیش، کانفیگ سرویس به‌صورت خودکار در همین ربات برای شما ارسال خواهد شد.",
        reply_markup=get_main_menu_kb(),
        parse_mode="HTML"
    )

    # اطلاع‌رسانی به مدیران
    for admin_id in ADMIN_IDS:
        try:
            admin_msg = (
                f"🔔 <b>سفارش جدید دریافت شد!</b>\n"
                f"🔖 شماره سفارش: #{order_num}\n"
                f"👤 خریدار: {message.from_user.full_name} (@{message.from_user.username or 'ندارد'})\n"
                f"💰 مبلغ: {final_price:,} تومان\n"
                f"لطفاً در پنل مدیریت بررسی و تأیید فرمایید."
            )
            await message.bot.send_photo(admin_id, photo_id, caption=admin_msg, parse_mode="HTML")
        except Exception:
            pass

@router.callbackQuery(F.data == "cancel_order")
async def cb_cancel_order(callback: CallbackQuery, state: FSMContext):
    await state.clear()
    await callback.message.delete()
    await callback.message.answer("عملیات خرید لغو شد.", reply_markup=get_main_menu_kb())
    await callback.answer()

@router.callbackQuery(F.data == "close_catalog")
async def cb_close_catalog(callback: CallbackQuery):
    await callback.message.delete()
    await callback.answer()
