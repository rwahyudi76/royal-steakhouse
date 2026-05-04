<div align="center">

**Built by [BaoDev.studio](https://baodev.studio/)** — Senior Engineers + AI Agents

[![LinkedIn](https://img.shields.io/badge/LinkedIn-Rizky%20Wahyudi-0A66C2?logo=linkedin)](https://www.linkedin.com/in/rizky-wahyudi76/)
[![Portfolio](https://img.shields.io/badge/Portfolio-baodev.studio-000?logo=googlechrome&logoColor=white)](https://baodev.studio/)

</div>

---


# Royal Steakhouse

Premium steakhouse restaurant management system with QR ordering, real-time kitchen display, AI chatbot, and Midtrans payment integration.

## Tech Stack

- **Backend:** Python 3.12, FastAPI 0.115
- **Database:** MySQL 8.0 (async via SQLAlchemy + aiomysql)
- **Cache:** Redis 7
- **Message Queue:** RabbitMQ 3 + Celery
- **Payment:** Midtrans Sandbox
- **Real-time:** WebSocket (kitchen display + order tracking)
- **Auth:** JWT (access + refresh tokens)
- **Migration:** Alembic

## Features

| Feature | Description |
|---|---|
| JWT Authentication | Role-based access: customer, kitchen_staff, admin |
| QR Code Ordering | Each table has a QR code linking to the menu with table pre-selected |
| Course Pacing | Automatically calculates staggered cooking start times so all dishes arrive together |
| Kitchen Display (WebSocket) | Real-time order feed for kitchen staff with priority indicators |
| Order Tracking (WebSocket) | Customers track their order status in real-time |
| Midtrans Payment | Snap token generation for payment processing |
| AI Chatbot | Rule-based chatbot answering menu, hours, reservation, and policy questions |
| Analytics Dashboard | Revenue trends, top items, category performance, hourly distribution |
| Reservation System | Time-slot based booking with area selection and capacity management |
| Voucher System | Percentage and fixed discounts with validation |
| Stock Management | Inventory tracking with low-stock alerts |
| Multi-Franchise | Support for multiple restaurant locations |

## Quick Start

### Option 1: Docker (recommended)

```bash
# Start all services
docker compose up -d

# Run migrations
docker compose exec backend alembic upgrade head

# Seed data
docker compose exec backend python -c "
import asyncio; import sys; sys.path.insert(0, '.')
from scripts.seed_data import seed
# Note: run seed from host instead
"

# Or seed from host
PYTHONPATH=backend python scripts/seed_data.py
```

### Option 2: Local Development

```bash
# 1. Start infrastructure
docker compose up -d mysql redis rabbitmq

# 2. Run setup script
./scripts/setup.sh

# 3. Start the API
cd backend
source venv/bin/activate
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# 4. (Optional) Start Celery worker
celery -A workers.tasks worker --loglevel=info
```

### Option 3: Manual Setup

```bash
# 1. Start MySQL, Redis, RabbitMQ (Docker or native)
docker compose up -d mysql redis rabbitmq

# 2. Create virtualenv and install deps
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt

# 3. Copy and edit env
cp .env.example .env

# 4. Run migrations
alembic upgrade head

# 5. Seed data
cd .. && PYTHONPATH=backend python scripts/seed_data.py

# 6. Start server
cd backend
uvicorn app.main:app --reload --port 8000
```

## API Documentation

Once running, visit:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc
- **Health Check:** http://localhost:8000/health

## API Endpoints

### Authentication
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/auth/register` | - | Register new customer |
| POST | `/api/v1/auth/login` | - | Login |
| POST | `/api/v1/auth/refresh` | - | Refresh token |
| GET | `/api/v1/auth/me` | Bearer | Get profile |
| PATCH | `/api/v1/auth/me` | Bearer | Update profile |
| POST | `/api/v1/auth/staff` | Admin | Create staff account |

### Menu
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/menu/categories` | - | List categories with items |
| GET | `/api/v1/menu/items` | - | List items (filter by category, featured, search) |
| GET | `/api/v1/menu/items/{id}` | - | Get single item |
| POST | `/api/v1/menu/categories` | Admin | Create category |
| POST | `/api/v1/menu/items` | Admin | Create item |
| PATCH | `/api/v1/menu/items/{id}` | Admin | Update item |
| DELETE | `/api/v1/menu/items/{id}` | Admin | Delete item |

### Orders
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/orders` | Optional | Create order (guest or authenticated) |
| GET | `/api/v1/orders/{id}` | - | Get order by ID |
| GET | `/api/v1/orders/number/{num}` | - | Get order by number |
| GET | `/api/v1/orders` | Bearer | List orders |
| GET | `/api/v1/orders/kitchen/{franchise_id}` | Staff | Kitchen active orders |
| PATCH | `/api/v1/orders/{id}/status` | Staff | Update order status |
| PATCH | `/api/v1/orders/items/{id}/status` | Staff | Update item status |
| GET | `/api/v1/orders/{id}/pacing` | - | Get course pacing plan |
| POST | `/api/v1/orders/{id}/pay` | - | Generate payment token |
| POST | `/api/v1/orders/payment/notification` | - | Midtrans webhook |

### Reviews
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/reviews` | Bearer | Create review |
| GET | `/api/v1/reviews/item/{id}` | - | List item reviews |
| GET | `/api/v1/reviews/item/{id}/summary` | - | Review statistics |
| GET | `/api/v1/reviews/my` | Bearer | My reviews |

### Reservations
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/reservations` | Optional | Create reservation |
| GET | `/api/v1/reservations/availability` | - | Check time slots |
| GET | `/api/v1/reservations/{id}` | - | Get reservation |
| GET | `/api/v1/reservations` | Bearer | List reservations |
| PATCH | `/api/v1/reservations/{id}/status` | Admin | Update status |
| DELETE | `/api/v1/reservations/{id}` | Bearer | Cancel reservation |

### Admin
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/admin/franchises` | Admin | List franchises |
| GET | `/api/v1/admin/franchises/{id}/stats` | Admin | Franchise stats |
| GET | `/api/v1/admin/franchises/{id}/tables` | Admin | List tables |
| GET | `/api/v1/admin/stock/{franchise_id}` | Admin | List stock |
| POST | `/api/v1/admin/stock/{franchise_id}` | Admin | Add stock item |
| PATCH | `/api/v1/admin/stock/items/{id}/restock` | Admin | Restock |
| GET | `/api/v1/admin/vouchers` | Admin | List vouchers |
| POST | `/api/v1/admin/vouchers` | Admin | Create voucher |
| POST | `/api/v1/admin/vouchers/validate` | - | Validate voucher |
| GET | `/api/v1/admin/users` | Admin | List users |

### QR Codes
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/qr/table/{id}` | - | Generate table QR |
| GET | `/api/v1/qr/franchise/{id}/all` | Admin | All table QRs |

### Chatbot
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/v1/chatbot` | - | Send message |
| GET | `/api/v1/chatbot/suggestions` | - | Get suggestions |

### Analytics
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/v1/analytics/dashboard` | Admin | Dashboard summary |
| GET | `/api/v1/analytics/revenue` | Admin | Revenue trend |
| GET | `/api/v1/analytics/top-items` | Admin | Top selling items |
| GET | `/api/v1/analytics/categories` | Admin | Category performance |
| GET | `/api/v1/analytics/hourly` | Admin | Hourly distribution |
| GET | `/api/v1/analytics/reviews` | Admin | Review analytics |

## WebSocket Endpoints

### Kitchen Display
```
ws://localhost:8000/ws/kitchen/{franchise_id}
```
Receives: `new_order`, `order_status_update`, `item_status_update`
Sends: `ping`, `request_refresh`

### Order Tracking
```
ws://localhost:8000/ws/order/{order_number}
```
Receives: `order_status_update`, `item_status_update`

## Seed Data Credentials

| Role | Email | Password |
|---|---|---|
| Admin | admin@royalsteakhouse.com | Admin123! |
| Kitchen Staff | chef.marco@royalsteakhouse.com | Kitchen123! |
| Kitchen Staff | chef.dewi@royalsteakhouse.com | Kitchen123! |
| Customer | john@example.com | Customer123! |

## Project Structure

```
royal-steakhouse/
├── backend/
│   ├── app/
│   │   ├── main.py              # FastAPI app, CORS, WebSocket
│   │   ├── config.py            # Settings from env
│   │   ├── database.py          # Async SQLAlchemy engine
│   │   ├── dependencies.py      # JWT auth, role guards
│   │   ├── models/              # SQLAlchemy ORM models (11 tables)
│   │   ├── schemas/             # Pydantic v2 request/response schemas
│   │   ├── api/                 # Route handlers (9 routers)
│   │   ├── services/            # Business logic layer
│   │   └── websocket/           # WebSocket connection manager
│   ├── workers/
│   │   └── tasks.py             # Celery background tasks
│   ├── alembic/                 # Database migrations
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── scripts/
│   ├── seed_data.py             # Database seeder
│   └── setup.sh                 # One-command setup
├── docker-compose.yml           # MySQL + Redis + RabbitMQ + Backend
└── README.md
```

## Environment Variables

See `backend/.env.example` for all configuration options.

## License

Portfolio project - not for commercial use.

---

## Bahasa Indonesia

### Tentang Proyek

Royal Steakhouse adalah platform manajemen restoran premium dengan sistem pemesanan QR, kitchen display real-time, reservasi online, dan integrasi pembayaran Midtrans. Dirancang untuk deployment multi-franchise.

### Fitur Utama

- **Menu Digital QR** — Scan QR di meja untuk melihat menu lengkap dengan harga IDR.
- **Kitchen Display System** — Dashboard real-time untuk manajemen pesanan di dapur.
- **Reservasi Online** — Sistem booking 24/7 tanpa intervensi staff.
- **Social Dining Feed** — Feed sosial untuk membangun komunitas dan repeat visits.
- **AI Chatbot** — Asisten virtual untuk rekomendasi menu dan FAQ.
- **Pembayaran Midtrans** — Integrasi payment gateway lokal Indonesia.
- **Multi-Franchise** — Satu platform untuk banyak cabang restoran.

### Teknologi

Python, FastAPI, React, PostgreSQL, Redis, WebSocket, Docker, Midtrans, Tailwind CSS

---

## License

This project is part of the [BaoDev.studio](https://baodev.studio/) portfolio. Source code is available for review and learning purposes.
