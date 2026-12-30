import os
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("BOT_TOKEN", "YOUR_BOT_TOKEN_HERE")
ADMIN_IDS = [
    int(x.strip()) 
    for x in os.getenv("ADMIN_IDS", "102938471").split(",") 
    if x.strip().isdigit()
]
CHANNEL_USERNAME = os.getenv("CHANNEL_USERNAME", "@TelegramShopNews")
SUPPORT_USERNAME = os.getenv("SUPPORT_USERNAME", "@Shop_Support_Admin")
CARD_NUMBER = os.getenv("CARD_NUMBER", "6037997512345678")
CARD_HOLDER = os.getenv("CARD_HOLDER", "علی رضایی")
BANK_NAME = os.getenv("BANK_NAME", "بانک ملی ایران")
DATABASE_PATH = os.getenv("DATABASE_PATH", "shop_bot.db")
