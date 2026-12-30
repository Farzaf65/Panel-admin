from aiogram import Router, F
from aiogram.types import Message
from database import get_setting
from config import SUPPORT_USERNAME

router = Router()

@router.message(F.text == "پشتیبانی 💬")
async def cmd_support(message: Message):
    sup = await get_setting("support_username", SUPPORT_USERNAME)
    clean_sup = sup.replace("@", "")
    url = f"https://t.me/{clean_sup}"

    msg = (
        f"💬 <b>ارتباط با پشتیبانی</b>\n\n"
        f"در صورت بروز هرگونه مشکل، سؤال در مورد سرویس‌ها، یا راهنمایی در اتصال، کارشناسان ما آماده پاسخگویی هستند:\n\n"
        f"👤 پشتیبان آنلاین: <a href='{url}'>{sup}</a>\n"
        f"⏰ ساعات پاسخگویی: همه‌روزه ۹ صبح الی ۲۴ بامداد\n\n"
        f"همچنین می‌توانید پیام خود را در قالب پیام متنی برای پشتیبان ارسال کنید."
    )
    await message.answer(msg, parse_mode="HTML", disable_web_page_preview=True)
