"""
scripts/seed_db.py
Seed the PostgreSQL database with synthetic data from datasets/ CSVs.

Usage:
    cd FinAI
    python scripts/seed_db.py
"""
import sys, os, asyncio, csv, uuid, logging
from pathlib import Path
from datetime import datetime, date
from decimal import Decimal

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "backend"))

from sqlalchemy.ext.asyncio import AsyncSession, create_async_engine, async_sessionmaker
from sqlalchemy import text

logging.basicConfig(level=logging.INFO, format="%(levelname)s: %(message)s")
log = logging.getLogger("seed")

DATASETS = ROOT / "datasets"


async def seed():
    from core.config import get_settings
    settings = get_settings()

    engine = create_async_engine(settings.DATABASE_URL, echo=False)
    SessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    async with engine.begin() as conn:
        from models.orm import Base
        await conn.run_sync(Base.metadata.create_all)
    log.info("✅ Tables created/verified")

    async with SessionLocal() as db:
        # ── Seed expense categories ──────────────────────────────
        cats = [
            (1,  "Food & Dining",    None, "🍽️",  "#FF6B6B", True),
            (2,  "Transport",        None, "🚗",  "#4ECDC4", True),
            (3,  "Bills & Utilities",None, "💡",  "#45B7D1", True),
            (4,  "Shopping",         None, "🛍️",  "#96CEB4", False),
            (5,  "Entertainment",    None, "🎬",  "#FFEAA7", False),
            (6,  "Healthcare",       None, "🏥",  "#DDA0DD", True),
            (7,  "Education",        None, "📚",  "#98D8C8", True),
            (8,  "Finance & EMI",    None, "💳",  "#F7DC6F", False),
            (9,  "Travel",           None, "✈️",  "#BB8FCE", False),
            (10, "Other",            None, "📦",  "#AEB6BF", False),
        ]
        for cid, name, parent, icon, color, essential in cats:
            await db.execute(text("""
                INSERT INTO expense_categories (category_id, name, icon, color_hex, is_essential)
                VALUES (:cid, :name, :icon, :color, :ess)
                ON CONFLICT (category_id) DO NOTHING
            """), {"cid": cid, "name": name, "icon": icon, "color": color, "ess": essential})
        log.info(f"✅ Seeded {len(cats)} expense categories")

        # ── Seed users from CSV ──────────────────────────────────
        users_csv = DATASETS / "users.csv"
        user_count = 0
        user_ids   = []
        if users_csv.exists():
            with open(users_csv, newline="", encoding="utf-8") as f:
                reader = csv.DictReader(f)
                for row in reader:
                    uid = row.get("user_id") or str(uuid.uuid4())
                    user_ids.append(uid)
                    try:
                        await db.execute(text("""
                            INSERT INTO users
                              (user_id, email, password_hash, full_name, phone,
                               monthly_income, city, occupation_segment, risk_appetite)
                            VALUES
                              (:uid, :email, :pw, :name, :phone,
                               :income, :city, :occ, :risk)
                            ON CONFLICT (email) DO NOTHING
                        """), {
                            "uid":    uid,
                            "email":  row.get("email", f"user_{uid[:8]}@finai.demo"),
                            "pw":     row.get("password_hash", "$2b$12$demo_hash_placeholder"),
                            "name":   row.get("full_name", "Demo User"),
                            "phone":  row.get("phone", ""),
                            "income": float(row.get("monthly_income", 50000)),
                            "city":   row.get("city", "Bangalore"),
                            "occ":    row.get("occupation_segment", "mid_prof"),
                            "risk":   row.get("risk_appetite", "moderate"),
                        })
                        user_count += 1
                    except Exception as e:
                        log.warning(f"Skipping user row: {e}")
            log.info(f"✅ Seeded {user_count} users from CSV")
        else:
            # Create one demo user
            demo_uid = str(uuid.uuid4())
            user_ids = [demo_uid]
            from core.security import hash_password
            await db.execute(text("""
                INSERT INTO users (user_id, email, password_hash, full_name, monthly_income, city)
                VALUES (:uid, :email, :pw, :name, :income, :city)
                ON CONFLICT (email) DO NOTHING
            """), {
                "uid": demo_uid, "email": "demo@finai.com",
                "pw": hash_password("Demo@1234"),
                "name": "Demo User", "income": 75000, "city": "Bangalore",
            })
            log.info(f"✅ Created demo user: demo@finai.com / Demo@1234")

        # ── Seed transactions from CSV ───────────────────────────
        txn_csv = DATASETS / "transactions.csv"
        txn_count = 0
        if txn_csv.exists() and user_ids:
            with open(txn_csv, newline="", encoding="utf-8") as f:
                reader = csv.DictReader(f)
                for i, row in enumerate(reader):
                    if i >= 500:  # limit seed size
                        break
                    try:
                        uid = row.get("user_id")
                        if uid not in user_ids:
                            uid = user_ids[i % len(user_ids)]
                        txn_id = row.get("transaction_id") or str(uuid.uuid4())
                        txn_date = row.get("date", str(date.today()))[:10]
                        await db.execute(text("""
                            INSERT INTO transactions
                              (transaction_id, user_id, date, merchant, amount,
                               payment_method, source, ai_category, is_anomaly, category_id)
                            VALUES
                              (:tid, :uid, :dt, :merchant, :amount,
                               :pm, :src, :cat, :anom, :cid)
                            ON CONFLICT (transaction_id) DO NOTHING
                        """), {
                            "tid":      txn_id,
                            "uid":      uid,
                            "dt":       txn_date,
                            "merchant": row.get("merchant", "Unknown"),
                            "amount":   float(row.get("amount", 0)),
                            "pm":       row.get("payment_method", "UPI"),
                            "src":      row.get("source", "manual"),
                            "cat":      row.get("ai_category", "Shopping"),
                            "anom":     row.get("is_anomaly", "false").lower() == "true",
                            "cid":      int(row.get("category_id", 4)),
                        })
                        txn_count += 1
                    except Exception as e:
                        log.warning(f"Skipping transaction row {i}: {e}")
            log.info(f"✅ Seeded {txn_count} transactions from CSV")

        await db.commit()
        log.info("🎉 Database seeding complete!")

    await engine.dispose()


if __name__ == "__main__":
    asyncio.run(seed())
