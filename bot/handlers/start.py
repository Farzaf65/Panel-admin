from aiogram import Router, F
from aiogram.types import Message
from aiogram.filters import CommandStart, CommandObject
from keyboards import get_phone_request_kb, get_main_menu_kb
from database import register_user_start, update_user_phone, get_user, get_setting

router = Router()

@router.message(CommandStart())
async def cmd_start(message: Message, command: CommandObject):
    user_id = message.from_user.id
    first_name = message.from_user.first_name or ""
    last_name = message.from_user.last_name or ""
    username = message.from_user.username or ""

    # استخراج آیدی معرف در صورت وجود لینک دعوت
    referred_by = None
    args = command.args
    if args and args.startswith("ref_"):
        ref_id_str = args.replace("ref_", "")
        if ref_id_str.isdigit():
            ref_id_int = int(ref_id_str)
            if ref_id_int != user_id:
                referred_by = ref_id_int

    # بررسی ثبت‌نام قبلی
    is_registered = await register_user_start(user_id, first_name, last_name, username, referred_by)

    user = await get_user(user_id)
    if user and user["is_registered"]:
        welcome_text = (
            f"سلام {first_name} عزیز! خوش آمدید 🌹\n\n"
            f"از منوی زیر می‌توانید سرویس مورد نظر خود را انتخاب یا وضعیت سفارشات خود را مشاهده کنید."
        )
        await message.answer(welcome_text, reply_markup=get_main_menu_kb())
    else:
        # ارسال پیام اجباری بودن ارسال شماره تماس
        welcome_msg = await get_setting(
            "welcome_msg", 
            "👋 سلام! به ربات فروشگاهی خوش آمدید.\nبرای استفاده از امکانات ربات، لطفاً شماره تماس خود را تأیید کنید."
        )
        request_msg = (
            f"{welcome_msg}\n\n"
            f"⚠️ <b>توجه:</b> به دلیل جلوگیری از ایجاد حساب‌های فیک و ثبت امن سرویس‌ها، ارسال شماره تماس الزامی است.\n"
            f"لطفاً روی دکمه زیر کلیک کرده و با اشتراک‌گذاری شماره خود موافقت نمایید 👇"
        )
        await message.answer(request_msg, reply_markup=get_phone_request_kb(), parse_mode="HTML")

@router.message(F.contact)
async def handle_contact_received(message: Message):
    contact = message.contact
    if not contact:
        return

    # اعتبارسنجی ارسال شماره متعلق به خود کاربر
    if contact.user_id != message.from_user.id:
        await message.answer(
            "❌ لطفاً فقط شماره تماس متعلق به اکانت خودتان را از طریق دکمه ارسال کنید.",
            reply_markup=get_phone_request_kb()
        )
        return

    phone_number = contact.phone_number
    if not phone_number.startswith("+"):
        phone_number = "+" + phone_number

    await update_user_phone(message.from_user.id, phone_number)

    await message.answer(
        "✅ شماره تماس شما با موفقیت تأیید شد.\nثبت‌نام شما تکمیل گردید. خوش آمدید!",
        reply_markup=get_main_menu_kb()
    )
