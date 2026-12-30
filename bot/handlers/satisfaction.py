import uuid
from aiogram import Router, F
from aiogram.types import Message
from aiogram.fsm.context import FSMContext
from aiogram.fsm.state import State, StatesGroup
from keyboards import get_satisfaction_menu_kb, get_cancel_kb, get_main_menu_kb
from database import add_customer_feedback

router = Router()

class SatisfactionStates(StatesGroup):
    waiting_for_media_or_text = State()
    waiting_for_comment_after_media = State()

@router.message(F.text == "ثبت رضایت مشتری ⭐")
async def cmd_satisfaction_menu(message: Message, state: FSMContext):
    await state.clear()
    text = (
        "⭐ <b>بخش ثبت رضایت و نظرات شما</b>\n\n"
        "ما برای نظرات شما ارزش زیادی قائلیم! این بخش کاملاً اختیاری است.\n"
        "می‌توانید تصویر تست سرعت، ویدیوی عملکرد یا نظر متنی خود را ارسال نمایید.\n\n"
        "لطفاً نوع بازخورد خود را انتخاب کنید:"
    )
    await message.answer(text, reply_markup=get_satisfaction_menu_kb(), parse_mode="HTML")

@router.message(F.text == "🔙 بازگشت به منوی اصلی")
@router.message(F.text == "❌ انصراف و بازگشت")
async def cmd_cancel_satisfaction(message: Message, state: FSMContext):
    await state.clear()
    await message.answer("به منوی اصلی بازگشتید.", reply_markup=get_main_menu_kb())

@router.message(F.text == "📷 ارسال عکس")
async def handle_choose_photo(message: Message, state: FSMContext):
    await state.update_data(fb_type="PHOTO")
    await state.set_state(SatisfactionStates.waiting_for_media_or_text)
    await message.answer(
        "📷 لطفاً <b>عکس</b> مورد نظر خود (مانند اسکرین‌شات تست سرعت یا اتصال) را ارسال کنید:",
        reply_markup=get_cancel_kb(),
        parse_mode="HTML"
    )

@router.message(F.text == "🎥 ارسال ویدیو")
async def handle_choose_video(message: Message, state: FSMContext):
    await state.update_data(fb_type="VIDEO")
    await state.set_state(SatisfactionStates.waiting_for_media_or_text)
    await message.answer(
        "🎥 لطفاً <b>ویدیو</b> یا فیلم کوتاه تست سرویس خود را ارسال کنید:",
        reply_markup=get_cancel_kb(),
        parse_mode="HTML"
    )

@router.message(F.text == "✍️ ارسال نظر متنی")
async def handle_choose_text(message: Message, state: FSMContext):
    await state.update_data(fb_type="TEXT")
    await state.set_state(SatisfactionStates.waiting_for_media_or_text)
    await message.answer(
        "✍️ لطفاً نظر و تجربه خود از استفاده از سرویس‌ها را بنویسید:",
        reply_markup=get_cancel_kb()
    )

# دریافت عکس
@router.message(SatisfactionStates.waiting_for_media_or_text, F.photo)
async def handle_received_photo(message: Message, state: FSMContext):
    data = await state.get_data()
    fb_type = data.get("fb_type", "PHOTO")
    file_id = message.photo[-1].file_id

    await state.update_data(media_file_id=file_id)
    await state.set_state(SatisfactionStates.waiting_for_comment_after_media)

    # پیام اجباری پرامپت:
    await message.answer("نظرتون راجع به این سرویس چیه؟ اینجا بنویس 👇🏼", reply_markup=get_cancel_kb())

# دریافت ویدیو
@router.message(SatisfactionStates.waiting_for_media_or_text, F.video)
async def handle_received_video(message: Message, state: FSMContext):
    file_id = message.video.file_id
    await state.update_data(media_file_id=file_id)
    await state.set_state(SatisfactionStates.waiting_for_comment_after_media)

    # پیام اجباری پرامپت:
    await message.answer("نظرتون راجع به این سرویس چیه؟ اینجا بنویس 👇🏼", reply_markup=get_cancel_kb())

# دریافت نظر متنی به صورت مستقیم یا بعد از عکس/ویدیو
@router.message(SatisfactionStates.waiting_for_media_or_text, F.text)
async def handle_received_direct_text(message: Message, state: FSMContext):
    data = await state.get_data()
    fb_type = data.get("fb_type", "TEXT")

    # اگر کاربر دکمه انصراف نزد و متنی فرستاد:
    if message.text in ["❌ انصراف و بازگشت", "🔙 بازگشت به منوی اصلی"]:
        await state.clear()
        await message.answer("عملیات لغو شد.", reply_markup=get_main_menu_kb())
        return

    # پیام اجباری پرامپت بعد از دریافت اولیه نظر:
    await state.update_data(first_text=message.text)
    await state.set_state(SatisfactionStates.waiting_for_comment_after_media)
    await message.answer("نظرتون راجع به این سرویس چیه؟ اینجا بنویس 👇🏼", reply_markup=get_cancel_kb())

@router.message(SatisfactionStates.waiting_for_comment_after_media, F.text)
async def handle_final_comment(message: Message, state: FSMContext):
    if message.text in ["❌ انصراف و بازگشت", "🔙 بازگشت به منوی اصلی"]:
        await state.clear()
        await message.answer("عملیات لغو شد.", reply_markup=get_main_menu_kb())
        return

    data = await state.get_data()
    fb_type = data.get("fb_type", "TEXT")
    media_file_id = data.get("media_file_id", "")
    user_comment = message.text

    feedback_id = f"fb-{uuid.uuid4().hex[:8]}"
    await add_customer_feedback(
        feedback_id=feedback_id,
        user_id=message.from_user.id,
        user_full_name=message.from_user.full_name or "کاربر",
        fb_type=fb_type,
        media_file_id=media_file_id,
        review_text=user_comment
    )

    await state.clear()
    await message.answer(
        "🙏 <b>با تشکر از ثبت بازخورد شما!</b>\n\n"
        "نظر ارزشمند شما ثبت گردید و پس از بازبینی توسط تیم ما در کانال رضایت مشتریان قرار خواهد گرفت.",
        reply_markup=get_main_menu_kb(),
        parse_mode="HTML"
    )
