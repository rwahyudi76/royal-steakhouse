"""
Seed data for Royal Steakhouse.
Run: python -m scripts.seed_data (from project root)
Or: python scripts/seed_data.py (from project root, with backend in PYTHONPATH)
"""

import asyncio
import os
import sys

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from datetime import datetime, timedelta, timezone

from app.database import Base, async_session_factory, engine
from app.models.franchise import Franchise, Table
from app.models.menu import MenuCategory, MenuItem
from app.models.stock import StockItem
from app.models.user import User, UserRole
from app.models.voucher import Voucher
from app.services.auth_service import hash_password
from sqlalchemy import select


async def seed():
    # Create all tables
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    async with async_session_factory() as db:
        # Check if already seeded
        result = await db.execute(select(User).limit(1))
        if result.scalar_one_or_none():
            print("Database already seeded. Skipping.")
            return

        print("Seeding database...")

        # ─── Admin user ───
        admin = User(
            email="admin@royalsteakhouse.com",
            password_hash=hash_password("Admin123!"),
            name="Super Admin",
            phone="+6221000000",
            role=UserRole.admin,
        )
        db.add(admin)

        # Kitchen staff
        kitchen1 = User(
            email="chef.marco@royalsteakhouse.com",
            password_hash=hash_password("Kitchen123!"),
            name="Chef Marco",
            phone="+6221000001",
            role=UserRole.kitchen_staff,
        )
        kitchen2 = User(
            email="chef.dewi@royalsteakhouse.com",
            password_hash=hash_password("Kitchen123!"),
            name="Chef Dewi",
            phone="+6221000002",
            role=UserRole.kitchen_staff,
        )
        db.add_all([kitchen1, kitchen2])

        # Sample customer
        customer = User(
            email="john@example.com",
            password_hash=hash_password("Customer123!"),
            name="John Doe",
            phone="+628123456789",
            role=UserRole.customer,
        )
        db.add(customer)

        # ─── Franchise locations ───
        downtown = Franchise(
            name="Royal Steakhouse Downtown",
            address="Jl. Jenderal Sudirman No. 123, Karet Tengsin",
            city="Jakarta Selatan",
            lat=-6.2088,
            lng=106.8222,
            phone="+62-21-5551234",
            opening_time="10:00",
            closing_time="22:00",
        )
        seaside = Franchise(
            name="Royal Steakhouse Seaside",
            address="Jl. Pantai Indah No. 45, Ancol",
            city="Jakarta Utara",
            lat=-6.1144,
            lng=106.8451,
            phone="+62-21-5555678",
            opening_time="10:00",
            closing_time="23:00",
        )
        db.add_all([downtown, seaside])
        await db.flush()

        # ─── Tables (10 per franchise) ───
        for franchise in [downtown, seaside]:
            for t_num in range(1, 11):
                seats = 2 if t_num <= 3 else (4 if t_num <= 7 else (6 if t_num <= 9 else 8))
                table = Table(
                    franchise_id=franchise.id,
                    table_number=t_num,
                    seats=seats,
                )
                db.add(table)

        # ─── Menu Categories ───
        categories_data = [
            ("Starters", 1, "Begin your culinary journey with our exquisite appetizers"),
            ("Signature Steaks", 2, "Premium cuts grilled over Japanese binchotan charcoal"),
            ("European Mains", 3, "Classic European dishes with a modern twist"),
            ("Desserts", 4, "Sweet endings crafted by our pastry artisans"),
            ("Beverages", 5, "Curated selection of wines, cocktails, and refreshments"),
        ]
        categories = {}
        for name, order, desc in categories_data:
            cat = MenuCategory(name=name, display_order=order, description=desc)
            db.add(cat)
            await db.flush()
            categories[name] = cat

        # ─── Menu Items (20 items across 5 categories) ───
        menu_items_data = [
            # Starters
            {
                "category": "Starters",
                "name": "Truffle Mushroom Soup",
                "description": "Creamy wild mushroom soup with black truffle oil and parmesan crisps",
                "price": 85000,
                "cooking_duration_min": 5,
                "is_featured": True,
                "spice_level": 0,
            },
            {
                "category": "Starters",
                "name": "Tuna Tartare",
                "description": "Fresh yellowfin tuna with avocado, sesame, and ponzu dressing",
                "price": 125000,
                "cooking_duration_min": 8,
                "spice_level": 1,
            },
            {
                "category": "Starters",
                "name": "Caesar Salad",
                "description": "Crisp romaine lettuce, house-made caesar dressing, aged parmesan, anchovies",
                "price": 75000,
                "cooking_duration_min": 5,
                "spice_level": 0,
            },
            {
                "category": "Starters",
                "name": "Garlic Prawns",
                "description": "Tiger prawns sauteed in garlic butter with chili flakes and fresh herbs",
                "price": 145000,
                "cooking_duration_min": 10,
                "spice_level": 2,
            },
            # Signature Steaks
            {
                "category": "Signature Steaks",
                "name": "Wagyu Ribeye A5",
                "description": "Japanese A5 Wagyu ribeye, 250g, dry-aged 45 days. Served with roasted vegetables.",
                "price": 1250000,
                "cooking_duration_min": 20,
                "is_featured": True,
                "spice_level": 0,
            },
            {
                "category": "Signature Steaks",
                "name": "Tomahawk Steak",
                "description": "1.2kg bone-in ribeye, perfect for sharing. 28-day dry-aged Australian beef.",
                "price": 950000,
                "cooking_duration_min": 25,
                "is_featured": True,
                "spice_level": 0,
            },
            {
                "category": "Signature Steaks",
                "name": "Filet Mignon",
                "description": "200g center-cut tenderloin, the most tender cut. Served with bearnaise sauce.",
                "price": 485000,
                "cooking_duration_min": 18,
                "is_featured": True,
                "spice_level": 0,
            },
            {
                "category": "Signature Steaks",
                "name": "New York Strip",
                "description": "300g USDA Prime strip loin, bold flavor with perfect marbling.",
                "price": 425000,
                "cooking_duration_min": 18,
                "spice_level": 0,
            },
            {
                "category": "Signature Steaks",
                "name": "Porterhouse",
                "description": "500g best of both worlds - tenderloin and strip in one magnificent cut.",
                "price": 650000,
                "cooking_duration_min": 22,
                "spice_level": 0,
            },
            # European Mains
            {
                "category": "European Mains",
                "name": "Truffle Mushroom Risotto",
                "description": "Arborio rice with wild mushrooms, black truffle, and aged parmesan",
                "price": 175000,
                "cooking_duration_min": 15,
                "is_featured": True,
                "spice_level": 0,
            },
            {
                "category": "European Mains",
                "name": "Pan-Seared Salmon",
                "description": "Norwegian salmon fillet with lemon beurre blanc, asparagus, and dill",
                "price": 265000,
                "cooking_duration_min": 15,
                "spice_level": 0,
            },
            {
                "category": "European Mains",
                "name": "Duck Confit",
                "description": "Slow-cooked duck leg with orange glaze, roasted potatoes, and seasonal greens",
                "price": 295000,
                "cooking_duration_min": 12,
                "spice_level": 0,
            },
            {
                "category": "European Mains",
                "name": "Lobster Thermidor",
                "description": "Half lobster gratineed with cognac cream sauce and gruyere cheese",
                "price": 450000,
                "cooking_duration_min": 20,
                "spice_level": 0,
            },
            # Desserts
            {
                "category": "Desserts",
                "name": "Chocolate Lava Cake",
                "description": "Warm dark chocolate fondant with vanilla bean ice cream",
                "price": 95000,
                "cooking_duration_min": 12,
                "is_featured": True,
                "spice_level": 0,
            },
            {
                "category": "Desserts",
                "name": "Creme Brulee",
                "description": "Classic vanilla custard with caramelized sugar crust",
                "price": 85000,
                "cooking_duration_min": 5,
                "spice_level": 0,
            },
            {
                "category": "Desserts",
                "name": "Tiramisu",
                "description": "Italian classic with espresso-soaked ladyfingers and mascarpone cream",
                "price": 90000,
                "cooking_duration_min": 3,
                "spice_level": 0,
            },
            # Beverages
            {
                "category": "Beverages",
                "name": "House Red Wine (Glass)",
                "description": "Cabernet Sauvignon from Barossa Valley, Australia",
                "price": 125000,
                "cooking_duration_min": 1,
                "spice_level": 0,
            },
            {
                "category": "Beverages",
                "name": "Classic Mojito",
                "description": "Fresh mint, lime, white rum, soda water",
                "price": 95000,
                "cooking_duration_min": 3,
                "spice_level": 0,
            },
            {
                "category": "Beverages",
                "name": "Espresso Martini",
                "description": "Vodka, fresh espresso, coffee liqueur, vanilla syrup",
                "price": 115000,
                "cooking_duration_min": 3,
                "spice_level": 0,
            },
            {
                "category": "Beverages",
                "name": "Fresh Juice Selection",
                "description": "Orange, watermelon, or green detox (kale, apple, ginger)",
                "price": 55000,
                "cooking_duration_min": 3,
                "spice_level": 0,
            },
        ]

        for item_data in menu_items_data:
            cat_name = item_data.pop("category")
            item = MenuItem(
                category_id=categories[cat_name].id,
                is_available=True,
                is_featured=item_data.pop("is_featured", False),
                **item_data,
            )
            db.add(item)

        # ─── Vouchers ───
        now = datetime.now(timezone.utc)
        vouchers_data = [
            Voucher(
                code="WELCOME20",
                discount_type="percentage",
                discount_value=20,
                min_order=200000,
                max_discount=100000,
                max_uses=1000,
                valid_from=now,
                valid_until=now + timedelta(days=90),
            ),
            Voucher(
                code="STEAK50K",
                discount_type="fixed",
                discount_value=50000,
                min_order=500000,
                max_uses=500,
                valid_from=now,
                valid_until=now + timedelta(days=60),
            ),
            Voucher(
                code="ROYAL10",
                discount_type="percentage",
                discount_value=10,
                min_order=100000,
                max_discount=50000,
                max_uses=2000,
                valid_from=now,
                valid_until=now + timedelta(days=365),
            ),
        ]
        db.add_all(vouchers_data)

        # ─── Stock items (per franchise) ───
        stock_items_template = [
            ("Wagyu A5 Beef", 15.0, "kg", 5.0),
            ("Australian Beef", 50.0, "kg", 15.0),
            ("USDA Prime Beef", 30.0, "kg", 10.0),
            ("Fresh Salmon", 20.0, "kg", 8.0),
            ("Tiger Prawns", 10.0, "kg", 3.0),
            ("Lobster", 8.0, "pcs", 3.0),
            ("Duck Legs", 25.0, "pcs", 10.0),
            ("Fresh Vegetables", 40.0, "kg", 15.0),
            ("Truffle Oil", 5.0, "bottles", 2.0),
            ("House Wine (Red)", 24.0, "bottles", 8.0),
            ("House Wine (White)", 18.0, "bottles", 6.0),
            ("Coffee Beans", 10.0, "kg", 3.0),
        ]

        await db.flush()

        for franchise in [downtown, seaside]:
            for name, qty, unit, threshold in stock_items_template:
                stock = StockItem(
                    franchise_id=franchise.id,
                    name=name,
                    quantity=qty,
                    unit=unit,
                    low_stock_threshold=threshold,
                    last_restocked=now,
                )
                db.add(stock)

        await db.commit()
        print("Database seeded successfully!")
        print("  - 1 admin, 2 kitchen staff, 1 customer")
        print("  - 2 franchise locations")
        print("  - 10 tables per franchise")
        print("  - 5 categories, 20 menu items")
        print("  - 3 vouchers")
        print("  - 12 stock items per franchise")
        print()
        print("Login credentials:")
        print("  Admin: admin@royalsteakhouse.com / Admin123!")
        print("  Kitchen: chef.marco@royalsteakhouse.com / Kitchen123!")
        print("  Customer: john@example.com / Customer123!")


if __name__ == "__main__":
    asyncio.run(seed())
