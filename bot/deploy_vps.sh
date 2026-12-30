#!/bin/bash
# ==============================================================================
# اسکریپت نصب و راه‌اندازی دائمی ربات تلگرام روی سرور مجازی (Ubuntu / Debian)
# اجرای ۲۴ ساعته در پس‌زمینه با Systemd بدون وابستگی به مرورگر یا ترمینال
# ==============================================================================

set -e

echo "=================================================="
echo "🚀 شروع نصب و استقرار ربات فروشگاهی تلگرام روی VPS"
echo "=================================================="

# ۱. به‌روزرسانی بسته‌های سیستم
echo "📦 در حال به‌روزرسانی مخازن سیستم عامل..."
apt-get update -y
apt-get install -y python3 python3-pip python3-venv git curl

# ۲. ایجاد مسیر پروژه
APP_DIR="/opt/telegram-shop-bot"
echo "📁 ایجاد دایرکتوری در $APP_DIR..."
mkdir -p $APP_DIR

# ۳. کپی فایل‌های پروژه به مسیر مقصد
echo "📋 کپی فایل‌ها..."
cp -r ./* $APP_DIR/
cd $APP_DIR

# ۴. ساخت محیط مجازی پایتون (Virtualenv)
echo "🐍 ساخت محیط مجازی پایتون (Virtualenv)..."
python3 -m venv venv
source venv/bin/activate

# ۵. نصب پیش‌نیازها
echo "📥 نصب کتابخانه‌های پایتون (aiogram 3, aiosqlite و ...)..."
pip install --upgrade pip
pip install -r requirements.txt

# ۶. بررسی فایل تنظیمات .env
if [ ! -f "$APP_DIR/.env" ]; then
    echo "⚙️ فایل .env یافت نشد، ایجاد از روی نمونه..."
    cp .env.example .env
    echo "⚠️ لطفاً توکن ربات خود را در فایل $APP_DIR/.env وارد نمایید:"
    echo "nano $APP_DIR/.env"
fi

# ۷. تنظیم سرویس دائمی Systemd برای اجرای ۲۴ ساعته
echo "🛡️ تنظیم سرویس Systemd برای اجرای خودکار ۲۴ ساعته..."
cp systemd/telegram-bot.service /etc/systemd/system/telegram-bot.service
systemctl daemon-reload
systemctl enable telegram-bot
systemctl restart telegram-bot

echo ""
echo "=================================================="
echo "✅ ربات تلگرام با موفقیت نصب و به‌صورت سرویس ۲۴/۷ راه‌اندازی شد!"
echo "=================================================="
echo "📌 دستورات کاربردی مدیریت سرویس:"
echo "   مشاهده وضعیت ربات:      systemctl status telegram-bot"
echo "   راه‌اندازی مجدد ربات:    systemctl restart telegram-bot"
echo "   توقف ربات:              systemctl stop telegram-bot"
echo "   مشاهده لاگ‌های زنده:    journalctl -u telegram-bot -f"
echo "=================================================="
