from django.core.management.base import BaseCommand

from api.models import Category, Product

CATEGORIES = [
    ("Fruits", "Fruits", "https://images.unsplash.com/photo-1619566636858-adf3ef46400b?auto=format&fit=crop&w=300&q=80", 1),
    ("Vegetables", "Vegetables", "https://images.unsplash.com/photo-1597362925123-77861d3fbac7?auto=format&fit=crop&w=300&q=80", 2),
    ("Dairy", "Dairy", "https://images.unsplash.com/photo-1628088062854-d1870b4553da?auto=format&fit=crop&w=300&q=80", 3),
    ("Bakery", "Bakery", "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=300&q=80", 4),
    ("Pantry", "Pantry", "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=300&q=80", 5),
    ("Beverages", "Drinks", "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=300&q=80", 6),
]

PRODUCTS = [
    (1, "Fresh Carrot", "Fresh carrots, 1 kg", 290, "Vegetables", "https://images.unsplash.com/photo-1445282768818-728615cc910a?auto=format&fit=crop&w=600&q=80", True),
    (2, "Fresh Capsicum", "Green, 1 kg", 450, "Vegetables", "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?auto=format&fit=crop&w=600&q=80", True),
    (3, "Mustard Greens", "Fresh bunch, 1 kg", 250, "Vegetables", "https://images.unsplash.com/photo-1576045057995-568f588f82fb?auto=format&fit=crop&w=600&q=80", True),
    (4, "Red Onion", "Fresh, 1 kg", 180, "Vegetables", "https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80", True),
    (5, "Red Apples", "Premium, 1 kg", 380, "Fruits", "https://images.unsplash.com/photo-1560806887-1e4cd0b6cbd6?auto=format&fit=crop&w=600&q=80", False),
    (6, "Bananas", "Fresh bunch, 1 dozen", 220, "Fruits", "https://images.unsplash.com/photo-1571771894821-ce9b6c11b08e?auto=format&fit=crop&w=600&q=80", False),
    (7, "Fresh Oranges", "Juicy, 1 kg", 240, "Fruits", "https://images.unsplash.com/photo-1547514701-42782101795e?auto=format&fit=crop&w=600&q=80", False),
    (8, "Avocado", "Fresh, each", 190, "Fruits", "https://images.unsplash.com/photo-1523049673857-eb18f1d7b578?auto=format&fit=crop&w=600&q=80", False),
    (9, "Farm Milk", "Fresh pack, 1 litre", 260, "Dairy", "https://images.unsplash.com/photo-1550583724-b2692b85b150?auto=format&fit=crop&w=600&q=80", False),
    (10, "Cheddar Cheese", "200 g pack", 520, "Dairy", "https://images.unsplash.com/photo-1486297678162-eb2a19b0a32d?auto=format&fit=crop&w=600&q=80", False),
    (11, "Butter Croissant", "Fresh bakery, 2 pcs", 240, "Bakery", "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=600&q=80", False),
    (12, "Whole Wheat Bread", "Fresh loaf", 190, "Bakery", "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80", False),
    (13, "Basmati Rice", "Premium, 1 kg", 360, "Pantry", "https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=600&q=80", False),
    (14, "Rolled Oats", "Healthy breakfast, 500 g", 430, "Pantry", "https://www.trinityhealthmichigan.com/sites/default/files/hg_features/hg_post/1af2c5aa59714c643525816af4853fec.jpg", False),
    (15, "Orange Juice", "No added sugar, 1 litre", 310, "Beverages", "https://images.unsplash.com/photo-1600271886742-f049cd451bba?auto=format&fit=crop&w=600&q=80", False),
    (16, "Mineral Water", "1.5 litre bottle", 100, "Beverages", "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=600&q=80", False),
]


class Command(BaseCommand):
    help = "Seed Smart Cart categories and products into the database."

    def handle(self, *args, **options):
        cat_map = {}
        for name, label, image_url, sort_order in CATEGORIES:
            cat, _ = Category.objects.update_or_create(
                name=name,
                defaults={
                    "label": label,
                    "image_url": image_url,
                    "sort_order": sort_order,
                },
            )
            cat_map[name] = cat

        for pid, name, desc, price, cat_name, image_url, is_popular in PRODUCTS:
            Product.objects.update_or_create(
                id=pid,
                defaults={
                    "name": name,
                    "description": desc,
                    "price": price,
                    "category": cat_map[cat_name],
                    "image_url": image_url,
                    "is_popular": is_popular,
                    "is_active": True,
                },
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Seeded {len(CATEGORIES)} categories and {len(PRODUCTS)} products successfully."
            )
        )
