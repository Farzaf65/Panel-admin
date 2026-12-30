import aiosqlite
import json
import random
import string
from datetime import datetime
from config import DATABASE_PATH

async def init_db():
    """ایجاد جداول دیتابیس و مقداردهی اولیه تنظیمات"""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        # جدول کاربران
        await db.execute("""
            CREATE TABLE IF NOT EXISTS users (
                id INTEGER PRIMARY KEY,
                first_name TEXT,
                last_name TEXT,
                username TEXT,
                phone_number TEXT,
                is_registered INTEGER DEFAULT 0,
                referred_by INTEGER,
                wallet_balance INTEGER DEFAULT 0,
                is_blocked INTEGER DEFAULT 0,
                registered_at TEXT,
                last_active_at TEXT
            )
        """)

        # جدول محصولات و سرویس‌ها (وضعیت: ACTIVE 🟢, UPDATING 🟡, LOCKED 🔴)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS products (
                id TEXT PRIMARY KEY,
                name TEXT NOT NULL,
                category TEXT NOT NULL,
                price_toman INTEGER NOT NULL,
                duration_days INTEGER NOT NULL,
                traffic_gb INTEGER NOT NULL,
                status TEXT DEFAULT 'ACTIVE',
                status_message TEXT DEFAULT '',
                description TEXT,
                created_at TEXT
            )
        """)

        # جدول موجودی کانفیگ‌ها
        await db.execute("""
            CREATE TABLE IF NOT EXISTS configs (
                id TEXT PRIMARY KEY,
                product_id TEXT NOT NULL,
                config_data TEXT NOT NULL,
                is_used INTEGER DEFAULT 0,
                assigned_to_user_id INTEGER,
                assigned_at TEXT,
                created_at TEXT,
                FOREIGN KEY (product_id) REFERENCES products(id)
            )
        """)

        # جدول سفارش‌ها (شامل ردپای حسابداری و حذف نرم)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS orders (
                id TEXT PRIMARY KEY,
                order_number INTEGER,
                user_id INTEGER NOT NULL,
                product_id TEXT NOT NULL,
                product_name TEXT,
                original_price_toman INTEGER NOT NULL,
                discount_toman INTEGER DEFAULT 0,
                final_price_toman INTEGER NOT NULL,
                status TEXT DEFAULT 'PENDING_APPROVAL',
                payment_method TEXT DEFAULT 'CARD_TO_CARD',
                receipt_file_id TEXT,
                delivered_config TEXT,
                created_at TEXT,
                updated_at TEXT,
                deleted_at TEXT,
                deletion_reason TEXT
            )
        """)

        # جدول سوابق مالی و درآمدها (شامل درآمدهای دستی و فروش مستقیم)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS financial_records (
                id TEXT PRIMARY KEY,
                type TEXT NOT NULL, -- ORDER_SALE, MANUAL_REVENUE, ORDER_MODIFICATION_DIFF
                amount_toman INTEGER NOT NULL,
                currency_entered TEXT DEFAULT 'TOMAN',
                original_amount_entered INTEGER NOT NULL,
                order_id TEXT,
                product_id TEXT,
                description TEXT,
                registered_by TEXT,
                created_at TEXT
            )
        """)

        # جدول سوابق اصلاحات مالی و لاگ تغییرات حسابداری
        await db.execute("""
            CREATE TABLE IF NOT EXISTS financial_audit_logs (
                id TEXT PRIMARY KEY,
                action TEXT NOT NULL, -- MANUAL_REVENUE_ADDED, ORDER_MODIFIED, ORDER_SOFT_DELETED
                target_id TEXT,
                old_value TEXT,
                new_value TEXT,
                reason TEXT,
                performed_by TEXT,
                created_at TEXT
            )
        """)

        # قوانین تخفیف شانس رفرال (۱۰٪ شانس ۹۸٪، ۱۵٪ شانس ۱٪، ۳۰٪ شانس ۱٪)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS referral_rules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                discount_percent INTEGER NOT NULL,
                probability INTEGER NOT NULL
            )
        """)

        # جدول ثبت پاداش‌های رفرال برای جلوگیری از تکرار
        await db.execute("""
            CREATE TABLE IF NOT EXISTS referral_rewards (
                id TEXT PRIMARY KEY,
                inviter_user_id INTEGER NOT NULL,
                invited_user_id INTEGER NOT NULL,
                order_id TEXT NOT NULL,
                reward_discount_percent INTEGER NOT NULL,
                discount_code TEXT NOT NULL,
                created_at TEXT,
                UNIQUE(inviter_user_id, invited_user_id)
            )
        """)

        # کدهای تخفیف
        await db.execute("""
            CREATE TABLE IF NOT EXISTS discount_codes (
                id TEXT PRIMARY KEY,
                code TEXT UNIQUE NOT NULL,
                percent INTEGER NOT NULL,
                max_discount_toman INTEGER,
                max_usage INTEGER DEFAULT 1,
                used_count INTEGER DEFAULT 0,
                assigned_user_id INTEGER,
                is_active INTEGER DEFAULT 1,
                created_at TEXT
            )
        """)

        # نظرات و رضایت مشتریان (عکس، ویدیو، متن)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS feedbacks (
                id TEXT PRIMARY KEY,
                user_id INTEGER NOT NULL,
                user_full_name TEXT,
                type TEXT NOT NULL, -- PHOTO, VIDEO, TEXT
                media_file_id TEXT,
                review_text TEXT NOT NULL,
                status TEXT DEFAULT 'PENDING', -- PENDING, APPROVED, REJECTED
                created_at TEXT
            )
        """)

        # جدول ساختار درختی منوهای پنل مدیریت (سازنده پویا)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS panel_sections (
                id TEXT PRIMARY KEY,
                title TEXT NOT NULL,
                icon TEXT,
                description TEXT,
                color TEXT,
                parent_id TEXT,
                order_index INTEGER DEFAULT 1,
                is_visible INTEGER DEFAULT 1,
                is_enabled INTEGER DEFAULT 1,
                is_built_in INTEGER DEFAULT 0,
                component_key TEXT,
                created_at TEXT,
                updated_at TEXT
            )
        """)

        # جدول سوئیچ‌ها و متغیرهای کنترلی پویا
        await db.execute("""
            CREATE TABLE IF NOT EXISTS panel_switches (
                id TEXT PRIMARY KEY,
                key TEXT UNIQUE NOT NULL,
                title TEXT NOT NULL,
                description TEXT,
                type TEXT DEFAULT 'BOOLEAN',
                current_value TEXT,
                default_value TEXT,
                display_location TEXT DEFAULT 'SECTION',
                section_id TEXT,
                functional_binding TEXT,
                on_label TEXT,
                off_label TEXT,
                on_message TEXT,
                off_message TEXT,
                order_index INTEGER DEFAULT 1,
                is_enabled INTEGER DEFAULT 1,
                is_visible INTEGER DEFAULT 1,
                created_at TEXT,
                updated_at TEXT
            )
        """)

        # جدول لاگ و سوابق تغییرات ساختار و سوئیچ‌ها
        await db.execute("""
            CREATE TABLE IF NOT EXISTS panel_audit_logs (
                id TEXT PRIMARY KEY,
                action TEXT NOT NULL,
                target_type TEXT NOT NULL,
                target_id TEXT,
                target_name TEXT,
                old_value TEXT,
                new_value TEXT,
                performed_by TEXT,
                reason TEXT,
                created_at TEXT
            )
        """)

        # تنظیمات سیستم (سوئیچ مشاهده محصولات، باز/بستن کل فروش و ...)
        await db.execute("""
            CREATE TABLE IF NOT EXISTS settings (
                key TEXT PRIMARY KEY,
                value TEXT NOT NULL
            )
        """)

        # مقادیر پیش‌فرض تنظیمات
        default_settings = [
            ("is_store_open", "1"),
            ("is_product_view_enabled", "1"),
            ("product_view_disabled_msg", "⚠️ در حال حاضر بخش مشاهده محصولات موقتاً غیرفعال است. لطفاً بعداً مراجعه فرمایید."),
            ("store_closed_msg", "🔒 فروشگاه موقتاً در حال به‌روزرسانی زیرساخت است و ثبت سفارش جدید غیرفعال می‌باشد."),
            ("welcome_msg", "سلام! به ربات فروشگاهی خوش آمدید.\nجهت استفاده از خدمات، شماره تماس خود را تأیید کنید:"),
            ("support_username", "@Shop_Support_Admin"),
            ("channel_username", "@TelegramShopNews"),
            ("card_number", "6037997512345678"),
            ("card_holder", "علی رضایی"),
            ("bank_name", "بانک ملی")
        ]
        for key, val in default_settings:
            await db.execute("INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (key, val))

        # قوانین پیش‌فرض رفرال (۱۰٪ با ۹۸٪ شانس، ۱۵٪ با ۱٪ شانس، ۳۰٪ با ۱٪ شانس)
        cursor = await db.execute("SELECT COUNT(*) FROM referral_rules")
        row = await cursor.fetchone()
        if row and row[0] == 0:
            await db.execute("INSERT INTO referral_rules (discount_percent, probability) VALUES (10, 98), (15, 1), (30, 1)")

        # محصولات نمونه اگر خالی بود
        cursor = await db.execute("SELECT COUNT(*) FROM products")
        row = await cursor.fetchone()
        if row and row[0] == 0:
            now = datetime.now().isoformat()
            await db.execute("""
                INSERT INTO products (id, name, category, price_toman, duration_days, traffic_gb, status, status_message, description, created_at)
                VALUES 
                ('prod-1', 'سرویس ۱ ماهه اختصاصی (۳۰ گیگابایت)', 'V2Ray اختصاصی', 85000, 30, 30, 'ACTIVE', '', 'سرعت بالا، بدون قطعی، مناسب تمام اپراتورها.', ?),
                ('prod-2', 'سرویس ۲ ماهه پرسرعت (۶۰ گیگابایت)', 'V2Ray اختصاصی', 160000, 60, 60, 'ACTIVE', '', 'ترافیک دو ماهه برای مصرف نیمه‌سنگین.', ?),
                ('prod-3', 'سرویس ۳ ماهه VIP (IP ثابت گیمینگ)', 'VIP Gaming', 290000, 90, 150, 'UPDATING', '🟡 این سرویس در حال ارتقا به سرورهای نسل جدید با پینگ ۳۰ms است.', 'ویژه گیمرها و تریدرها.', ?),
                ('prod-4', 'سرویس آزمایشی ۱ روزه (۲ گیگابایت)', 'تست', 10000, 1, 2, 'LOCKED', '🔴 ظرفیت ثبت‌نام سرویس تست این هفته تکمیل است.', 'برای تست اتصال.', ?)
            """, (now, now, now, now))

        await db.commit()

async def get_setting(key: str, default: str = "") -> str:
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute("SELECT value FROM settings WHERE key = ?", (key,))
        row = await cursor.fetchone()
        return row[0] if row else default

async def set_setting(key: str, value: str):
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (key, value))
        await db.commit()

async def get_user(user_id: int):
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("SELECT * FROM users WHERE id = ?", (user_id,))
        return await cursor.fetchone()

async def register_user_start(user_id: int, first_name: str, last_name: str, username: str, referred_by: int = None):
    now = datetime.now().isoformat()
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute("SELECT id, is_registered, referred_by FROM users WHERE id = ?", (user_id,))
        existing = await cursor.fetchone()
        if not existing:
            # کاربر جدید
            ref = referred_by if (referred_by and referred_by != user_id) else None
            await db.execute("""
                INSERT INTO users (id, first_name, last_name, username, is_registered, referred_by, registered_at, last_active_at)
                VALUES (?, ?, ?, ?, 0, ?, ?, ?)
            """, (user_id, first_name, last_name, username, ref, now, now))
            await db.commit()
            return False
        else:
            await db.execute("UPDATE users SET last_active_at = ? WHERE id = ?", (now, user_id))
            await db.commit()
            return bool(existing[1])

async def update_user_phone(user_id: int, phone: str):
    now = datetime.now().isoformat()
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute("""
            UPDATE users SET phone_number = ?, is_registered = 1, last_active_at = ? WHERE id = ?
        """, (phone, now, user_id))
        await db.commit()

async def get_all_products():
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("SELECT * FROM products ORDER BY price_toman ASC")
        return await cursor.fetchall()

async def get_product_by_id(product_id: str):
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("SELECT * FROM products WHERE id = ?", (product_id,))
        return await cursor.fetchone()

async def create_order(order_id: str, user_id: int, product_id: str, original_price: int, discount: int, final_price: int, payment_method: str, receipt_file_id: str = None):
    now = datetime.now().isoformat()
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute("SELECT MAX(order_number) FROM orders")
        row = await cursor.fetchone()
        order_num = (row[0] or 1000) + 1

        p_cursor = await db.execute("SELECT name FROM products WHERE id = ?", (product_id,))
        p_row = await p_cursor.fetchone()
        product_name = p_row[0] if p_row else "سرویس"

        await db.execute("""
            INSERT INTO orders (id, order_number, user_id, product_id, product_name, original_price_toman, discount_toman, final_price_toman, status, payment_method, receipt_file_id, created_at, updated_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_APPROVAL', ?, ?, ?, ?)
        """, (order_id, order_num, user_id, product_id, product_name, original_price, discount, final_price, payment_method, receipt_file_id, now, now))
        await db.commit()
        return order_num

async def check_and_award_referral_reward(bot, invited_user_id: int, order_id: str):
    """
    بررسی تعلق پاداش رفرال به معرف در اولین خرید موفق زیرمجموعه.
    قوانین:
    - فقط در اولین خرید موفق پاداش تعلق می‌گیرد.
    - هر کاربر معرفی‌شده فقط یک بار برای معرف پاداش ایجاد می‌کند.
    - کاربر نمی‌تواند با معرفی خودش تخفیف بگیرد.
    - احتمالات تخفیف: ۱۰٪ (۹۸٪ شانس)، ۱۵٪ (۱٪ شانس)، ۳۰٪ (۱٪ شانس) یا تنظیمات ثبت‌شده در دیتابیس.
    """
    async with aiosqlite.connect(DATABASE_PATH) as db:
        # بررسی کاربر و معرف
        cursor = await db.execute("SELECT referred_by FROM users WHERE id = ?", (invited_user_id,))
        user_row = await cursor.fetchone()
        if not user_row or not user_row[0]:
            return None
        
        inviter_id = user_row[0]
        if inviter_id == invited_user_id:
            return None # نمی‌تواند خودش را معرفی کند

        # بررسی اینکه آیا قبلاً برای این زیرمجموعه پاداشی ثبت شده است؟
        cursor = await db.execute("SELECT id FROM referral_rewards WHERE inviter_user_id = ? AND invited_user_id = ?", (inviter_id, invited_user_id))
        if await cursor.fetchone():
            return None # قبلاً پاداش دریافت کرده است

        # بررسی تعداد خریدهای موفق قبلی کاربر زیرمجموعه (باید اولین خرید باشد)
        cursor = await db.execute("SELECT COUNT(*) FROM orders WHERE user_id = ? AND status = 'PAID_COMPLETED' AND id != ?", (invited_user_id, order_id))
        count_row = await cursor.fetchone()
        if count_row and count_row[0] > 0:
            return None # خرید اول نبوده است

        # دریافت قوانین شانس از دیتابیس
        cursor = await db.execute("SELECT discount_percent, probability FROM referral_rules")
        rules = await cursor.fetchall()
        if not rules:
            rules = [(10, 98), (15, 1), (30, 1)]

        # انتخاب تصادفی درصد تخفیف بر اساس شانس
        percents = [r[0] for r in rules]
        weights = [r[1] for r in rules]
        chosen_percent = random.choices(percents, weights=weights, k=1)[0]

        # تولید کد تخفیف یکتا
        random_suffix = ''.join(random.choices(string.ascii_uppercase + string.digits, k=5))
        discount_code = f"GIFT{chosen_percent}-{random_suffix}"
        reward_id = f"ref-rew-{int(datetime.now().timestamp())}"
        now = datetime.now().isoformat()

        # ثبت کد تخفیف اختصاصی
        await db.execute("""
            INSERT INTO discount_codes (id, code, percent, max_usage, used_count, assigned_user_id, is_active, created_at)
            VALUES (?, ?, ?, 1, 0, ?, 1, ?)
        """, (reward_id, discount_code, chosen_percent, inviter_id, now))

        # ثبت سابقه پاداش در جدول referral_rewards
        await db.execute("""
            INSERT INTO referral_rewards (id, inviter_user_id, invited_user_id, order_id, reward_discount_percent, discount_code, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?)
        """, (reward_id, inviter_id, invited_user_id, order_id, chosen_percent, discount_code, now))

        await db.commit()

        # ارسال پیام تبریک و اطلاع‌رسانی از طریق ربات به معرف
        try:
            msg = (
                f"🎉 تبریک! یکی از دوستانی که دعوت کرده بودید اولین خرید خود را با موفقیت انجام داد.\n\n"
                f"🎁 هدیه شما: یک کد تخفیف ویژه {chosen_percent} درصدی!\n"
                f"🎟 کد تخفیف شما: <code>{discount_code}</code>\n\n"
                f"می‌توانید در خرید بعدی خود از این کد تخفیف استفاده نمایید."
            )
            await bot.send_message(inviter_id, msg, parse_mode="HTML")
        except Exception as e:
            print(f"Error sending reward notification to {inviter_id}: {e}")

        return chosen_percent

async def add_customer_feedback(feedback_id: str, user_id: int, user_full_name: str, fb_type: str, media_file_id: str, review_text: str):
    now = datetime.now().isoformat()
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute("""
            INSERT INTO feedbacks (id, user_id, user_full_name, type, media_file_id, review_text, status, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 'PENDING', ?)
        """, (feedback_id, user_id, user_full_name, fb_type, media_file_id, review_text, now))
        await db.commit()

# ==============================================================================
# ماژول سازنده پویا و سوئیچ‌های کنترلی (Dynamic Panel Builder Helpers)
# ==============================================================================

async def get_switch_value(key: str, default: bool = True) -> bool:
    """دریافت لحظه‌ای وضعیت فعال بودن یک سوئیچ از دیتابیس برای ربات تلگرام"""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute("SELECT current_value FROM panel_switches WHERE key = ?", (key,))
        row = await cursor.fetchone()
        if row is not None:
            val_str = str(row[0]).lower().strip()
            return val_str in ("1", "true", "active", "yes", "on")
        # fallback to settings
        cursor = await db.execute("SELECT value FROM settings WHERE key = ?", (key,))
        s_row = await cursor.fetchone()
        if s_row is not None:
            return s_row[0] == "1"
        return default

async def set_switch_value(key: str, value: str):
    """تنظیم وضعیت سوئیچ و هماهنگ‌سازی با جدول settings"""
    now = datetime.now().isoformat()
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute("UPDATE panel_switches SET current_value = ?, updated_at = ? WHERE key = ?", (value, now, key))
        await db.execute("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)", (key, value))
        await db.commit()

async def get_all_panel_sections():
    """دریافت تمامی بخش‌های درختی منوهای پنل مدیریت"""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("SELECT * FROM panel_sections ORDER BY order_index ASC")
        return await cursor.fetchall()

async def get_all_panel_switches():
    """دریافت تمامی سوئیچ‌های تعریف‌شده در پنل"""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("SELECT * FROM panel_switches ORDER BY order_index ASC")
        return await cursor.fetchall()

# ==============================================================================
# ماژول مدیریت پیشرفته سفارش‌ها، درآمد و بانک شماره‌های تماس (Backend Helpers)
# ==============================================================================

async def delete_order_db(order_id: str, reason: str = "حذف توسط مدیر", admin_name: str = "Admin", permanent: bool = True):
    """
    حذف تکی سفارش و کسر خودکار مبالغ آن از سوابق مالی و درآمدهای سیستم.
    ثبت ردپای ممیزی در جدول financial_audit_logs جهت جلوگیری از هرگونه تناقض حسابداری.
    """
    now = datetime.now().isoformat()
    audit_id = f"audit-{int(datetime.now().timestamp())}"
    async with aiosqlite.connect(DATABASE_PATH) as db:
        # دریافت مشخصات سفارش قبل از حذف
        cursor = await db.execute("SELECT order_number, final_price_toman FROM orders WHERE id = ?", (order_id,))
        order_row = await cursor.fetchone()
        order_num = order_row[0] if order_row else 0
        final_price = order_row[1] if order_row else 0

        if permanent:
            await db.execute("DELETE FROM orders WHERE id = ?", (order_id,))
        else:
            await db.execute("""
                UPDATE orders 
                SET status = 'SOFT_DELETED', deleted_at = ?, deletion_reason = ? 
                WHERE id = ?
            """, (now, reason, order_id))

        # کسر و حذف قطعی از محاسبات مالی و درآمد
        await db.execute("DELETE FROM financial_records WHERE order_id = ?", (order_id,))

        # ثبت لاگ حسابرسی
        action_name = "ORDER_DELETED" if permanent else "ORDER_SOFT_DELETED"
        await db.execute("""
            INSERT INTO financial_audit_logs (id, action, target_id, old_value, new_value, reason, performed_by, created_at)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        """, (audit_id, action_name, order_id, f"سفارش #{order_num} مبلغ {final_price:,} تومان", "حذف از درآمد سیستم", reason, admin_name, now))

        await db.commit()

async def bulk_delete_orders_db(order_ids: list, reason: str = "حذف گروهی توسط مدیر", admin_name: str = "Admin", permanent: bool = True):
    """حذف چند سفارش به صورت همزمان با به‌روزرسانی درآمدهای سیستم و ثبت لاگ گروهی"""
    if not order_ids:
        return
    now = datetime.now().isoformat()
    audit_id = f"audit-batch-{int(datetime.now().timestamp())}"
    async with aiosqlite.connect(DATABASE_PATH) as db:
        placeholders = ",".join("?" for _ in order_ids)
        if permanent:
            await db.execute(f"DELETE FROM orders WHERE id IN ({placeholders})", order_ids)
        else:
            await db.execute(f"""
                UPDATE orders 
                SET status = 'SOFT_DELETED', deleted_at = ?, deletion_reason = ? 
                WHERE id IN ({placeholders})
            """, [now, reason, *order_ids])

        # حذف تمامی مبالغ از درآمد
        await db.execute(f"DELETE FROM financial_records WHERE order_id IN ({placeholders})", order_ids)

        # ثبت سابقه عملیات گروهی
        await db.execute("""
            INSERT INTO financial_audit_logs (id, action, target_id, old_value, new_value, reason, performed_by, created_at)
            VALUES (?, 'BATCH_ORDERS_DELETED', ?, ?, 'حذف گروهی از گزارش‌های مالی', ?, ?, ?)
        """, (audit_id, f"{len(order_ids)} orders", f"{len(order_ids)} سفارش", reason, admin_name, now))

        await db.commit()

async def get_verified_phone_numbers_db():
    """استخراج اطلاعات کاربران دارای شماره تماس برای خروجی اکسل و CSV"""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        cursor = await db.execute("""
            SELECT id, first_name, last_name, username, phone_number, registered_at, is_blocked 
            FROM users 
            WHERE phone_number IS NOT NULL AND phone_number != ''
            ORDER BY registered_at DESC
        """)
        return await cursor.fetchall()

async def get_financial_summary_db():
    """
    محاسبه آمار دقیق و تفکیک‌شده درآمد:
    - درآمد امروز، این هفته، این ماه و درآمد کل
    - تفکیک درآمد حاصل از سفارشات ربات و درآمدهای دستی
    """
    async with aiosqlite.connect(DATABASE_PATH) as db:
        now = datetime.now()
        today_str = now.strftime("%Y-%m-%d")

        # مجموع درآمد کل
        cursor = await db.execute("SELECT COALESCE(SUM(amount_toman), 0) FROM financial_records")
        total_revenue = (await cursor.fetchone())[0]

        # تفکیک سفارشات ربات
        cursor = await db.execute("SELECT COALESCE(SUM(amount_toman), 0) FROM financial_records WHERE type = 'ORDER_SALE'")
        automated_revenue = (await cursor.fetchone())[0]

        # تفکیک مبالغ ثبت دستی
        cursor = await db.execute("SELECT COALESCE(SUM(amount_toman), 0) FROM financial_records WHERE type = 'MANUAL_REVENUE'")
        manual_revenue = (await cursor.fetchone())[0]

        # درآمد امروز
        cursor = await db.execute("SELECT COALESCE(SUM(amount_toman), 0) FROM financial_records WHERE created_at LIKE ?", (f"{today_str}%",))
        today_revenue = (await cursor.fetchone())[0]

        return {
            "total_revenue": total_revenue,
            "automated_revenue": automated_revenue,
            "manual_revenue": manual_revenue,
            "today_revenue": today_revenue
        }

async def update_bot_token_db(new_token: str, bot_username: str = ""):
    """ذخیره امن توکن ربات تلگرام در تنظیمات پایگاه داده"""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('bot_token', ?)", (new_token,))
        if bot_username:
            await db.execute("INSERT OR REPLACE INTO settings (key, value) VALUES ('bot_username', ?)", (bot_username,))
        await db.commit()


