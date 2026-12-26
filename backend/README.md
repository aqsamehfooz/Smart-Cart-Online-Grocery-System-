# Smart Cart Backend (Django + DRF + MySQL)

Complete backend attached to the separated Smart Cart frontend using:
1. **Python**
2. **Django**
3. **Django REST Framework (DRF)**
4. **MySQL** (via `PyMySQL`)
5. **REST APIs**
6. **OpenAI API** (AI Virtual Assistant)
7. **Firebase Cloud Messaging (FCM)** (Push Notifications)
8. **Django Authentication** (+ DRF TokenAuthentication)
9. **Cloudinary** (Image Storage)
10. **Payment Gateway API** (Stripe PaymentIntents + Cash on Delivery)

## Setup Instructions (Windows)

### 1. Create virtual environment & install dependencies
```powershell
cd "C:\Users\FIREFLY LAPTOP'S\.gemini\antigravity\scratch\smart_cart_web\backend"
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Configure environment variables
Copy `.env.example` to `.env` and fill in your values:
```powershell
copy .env.example .env
```

Fill in:
- **MySQL**: `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`
  ```sql
  CREATE DATABASE smart_cart_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
  ```
  *(To test quickly without MySQL installed yet, set `DB_ENGINE=sqlite` in `.env`.)*
- **OpenAI**: `OPENAI_API_KEY` (optional `OPENAI_MODEL`, default `gpt-4o-mini`)
- **Firebase Cloud Messaging**: `FIREBASE_CREDENTIALS_PATH` pointing to your downloaded `serviceAccountKey.json` (or `FIREBASE_CREDENTIALS_JSON`)
- **Cloudinary**: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- **Stripe Payment Gateway**: `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`

### 3. Run migrations & seed initial data
```powershell
python manage.py makemigrations api
python manage.py migrate
python manage.py seed_smartcart
python manage.py createsuperuser
```

### 4. Start the server
```powershell
python manage.py runserver
```

Open **http://127.0.0.1:8000/** — Django serves the separated frontend AND all `/api/` endpoints from the same origin (zero CORS issues).
Django Admin is available at **http://127.0.0.1:8000/admin/**.

## API Endpoints Summary

| Area | Endpoint | Method | Auth |
| --- | --- | --- | --- |
| Health | `/api/health/` | `GET` | Public |
| Auth | `/api/auth/register/` | `POST` | Public |
| Auth | `/api/auth/login/` | `POST` | Public |
| Auth | `/api/auth/logout/` | `POST` | Token |
| Profile | `/api/auth/profile/` | `GET`, `PATCH` | Token |
| Avatar (Cloudinary) | `/api/auth/profile/avatar/` | `POST` | Token |
| Categories | `/api/categories/` | `GET`, `POST` | Public read / Admin write |
| Products | `/api/products/` | `GET`, `POST` | Public read / Admin write |
| Product Detail | `/api/products/<id>/` | `GET`, `PATCH`, `DELETE` | Public read / Admin write |
| Product Image (Cloudinary) | `/api/products/<id>/upload-image/` | `POST` | Admin |
| Cart | `/api/cart/` | `GET`, `DELETE` | Token |
| Cart Add | `/api/cart/items/` | `POST` | Token |
| Cart Item | `/api/cart/items/<product_id>/` | `PATCH`, `DELETE` | Token |
| Orders | `/api/orders/` | `GET`, `POST` | Token |
| Order Detail | `/api/orders/<order_code>/` | `GET` | Token |
| Advance Status (FCM) | `/api/orders/<order_code>/advance/` | `POST` | Token |
| Reorder | `/api/orders/<order_code>/reorder/` | `POST` | Token |
| Payment Config | `/api/payments/config/` | `GET` | Public |
| Create PaymentIntent | `/api/payments/create-intent/` | `POST` | Token |
| Verify Payment | `/api/payments/verify/` | `POST` | Token |
| Payment Webhook | `/api/payments/webhook/` | `POST` | Stripe Signature |
| Notifications | `/api/notifications/` | `GET` | Token |
| Mark All Read | `/api/notifications/mark-read/` | `POST` | Token |
| Register FCM Token | `/api/notifications/device-token/` | `POST` | Token |
| Test Push (FCM) | `/api/notifications/test/` | `POST` | Token |
| AI History | `/api/assistant/history/` | `GET`, `DELETE` | Token |
| AI Chat (OpenAI) | `/api/assistant/chat/` | `POST` | Public / Token |
