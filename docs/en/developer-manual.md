# Royal Steakhouse - Developer Manual

Technical guide for developers contributing to or extending the Royal Steakhouse platform.

---

## Table of Contents

1. [Architecture Overview](#1-architecture-overview)
2. [Code Structure](#2-code-structure)
3. [Key Design Decisions](#3-key-design-decisions)
4. [How to Add a New Feature](#4-how-to-add-a-new-feature)
5. [Data Flow Diagrams](#5-data-flow-diagrams)
6. [Testing Strategy](#6-testing-strategy)
7. [CI/CD Pipeline](#7-cicd-pipeline)
8. [Contributing Guidelines](#8-contributing-guidelines)

---

## 1. Architecture Overview

### Component Diagram

```mermaid
graph TB
    subgraph Frontend["Frontend (React + Vite)"]
        PAGES[Pages Layer]
        COMPONENTS[Component Library]
        STORES[Zustand Stores]
        API_CLIENT[Axios API Client]
        HOOKS[Custom Hooks]

        PAGES --> COMPONENTS
        PAGES --> HOOKS
        HOOKS --> STORES
        HOOKS --> API_CLIENT
        COMPONENTS --> STORES
    end

    subgraph Backend["Backend (FastAPI)"]
        ROUTES[API Routers]
        DEPS[Dependencies - Auth Guards]
        SERVICES[Service Layer]
        MODELS[SQLAlchemy Models]
        SCHEMAS[Pydantic Schemas]
        WS_MGR[WebSocket Manager]

        ROUTES --> DEPS
        ROUTES --> SERVICES
        ROUTES --> SCHEMAS
        SERVICES --> MODELS
        ROUTES --> WS_MGR
    end

    subgraph Infra["Infrastructure"]
        DB[(MySQL 8.0)]
        CACHE[(Redis 7)]
        MQ[(RabbitMQ 3)]
        PAY[Midtrans API]
    end

    API_CLIENT -->|HTTP/JSON| ROUTES
    Frontend -->|WebSocket| WS_MGR
    MODELS --> DB
    SERVICES --> CACHE
    SERVICES --> PAY
    Backend --> MQ
```

### Request Lifecycle

```mermaid
sequenceDiagram
    participant C as Client
    participant F as FastAPI Router
    participant D as Dependencies
    participant S as Service
    participant M as Model/DB
    participant WS as WebSocket Manager

    C->>F: HTTP Request
    F->>D: Authenticate (JWT decode)
    D-->>F: User object or 401
    F->>S: Business logic
    S->>M: Database query
    M-->>S: Result
    S-->>F: Processed data
    F->>WS: Notify (if applicable)
    WS-->>C: WebSocket push
    F-->>C: HTTP Response (Pydantic schema)
```

### Entity Relationship Diagram

```mermaid
erDiagram
    users ||--o{ orders : places
    users ||--o{ reviews : writes
    users ||--o{ reservations : makes
    franchises ||--o{ tables : has
    franchises ||--o{ orders : receives
    franchises ||--o{ stock_items : manages
    franchises ||--o{ reservations : hosts
    tables ||--o{ orders : assigned
    menu_categories ||--o{ menu_items : contains
    menu_items ||--o{ order_items : ordered_as
    menu_items ||--o{ reviews : reviewed_in
    orders ||--o{ order_items : contains

    users {
        int id PK
        string email UK
        string password_hash
        string name
        string phone
        enum role
        bool is_active
    }

    franchises {
        int id PK
        string name
        text address
        string city
        float lat
        float lng
        bool is_active
        string opening_time
        string closing_time
    }

    tables {
        int id PK
        int franchise_id FK
        int table_number
        int seats
        string qr_code_data
        bool is_available
    }

    menu_categories {
        int id PK
        string name UK
        int display_order
        text description
    }

    menu_items {
        int id PK
        int category_id FK
        string name
        float price
        int cooking_duration_min
        bool is_available
        bool is_featured
        int spice_level
    }

    orders {
        int id PK
        int user_id FK
        int franchise_id FK
        int table_id FK
        string order_number UK
        enum status
        enum payment_status
        float total_amount
    }

    order_items {
        int id PK
        int order_id FK
        int menu_item_id FK
        int quantity
        float unit_price
        enum status
    }

    reviews {
        int id PK
        int user_id FK
        int menu_item_id FK
        int order_id FK
        int rating
        text comment
        bool is_visible
    }

    reservations {
        int id PK
        int user_id FK
        int franchise_id FK
        date reservation_date
        string time_slot
        int guests
        enum area
        enum status
    }

    vouchers {
        int id PK
        string code UK
        enum discount_type
        float discount_value
        float min_order
        int max_uses
        int used_count
        bool is_active
    }

    stock_items {
        int id PK
        int franchise_id FK
        string name
        float quantity
        string unit
        float low_stock_threshold
    }
```

---

## 2. Code Structure

### Backend (`backend/`)

```
backend/
  app/
    api/                    # Route handlers (one file per domain)
      __init__.py           # Assembles all routers with prefixes
      auth.py               # /auth/* - register, login, refresh, profile, staff creation
      menu.py               # /menu/* - categories and items CRUD
      orders.py             # /orders/* - order lifecycle, payment, kitchen
      reviews.py            # /reviews/* - review CRUD, summaries
      reservations.py       # /reservations/* - booking, availability, status
      admin.py              # /admin/* - franchises, tables, stock, vouchers, users
      qr.py                 # /qr/* - QR code generation
      chatbot.py            # /chatbot/* - AI chatbot
      analytics.py          # /analytics/* - dashboard, revenue, top items
    models/                 # SQLAlchemy ORM models (mapped to MySQL tables)
      user.py               # User + UserRole enum
      franchise.py          # Franchise + Table
      menu.py               # MenuCategory + MenuItem
      order.py              # Order + OrderItem + status enums
      review.py             # Review
      reservation.py        # Reservation + area/status enums
      voucher.py            # Voucher + DiscountType enum
      stock.py              # StockItem
    schemas/                # Pydantic v2 request/response schemas
      user.py               # UserCreate, UserLogin, UserResponse, TokenResponse, etc.
      menu.py               # MenuItemCreate/Update/Response, CategoryCreate/Update/Response
      order.py              # OrderCreate, OrderResponse, OrderStatusUpdate, etc.
      review.py             # ReviewCreate, ReviewResponse, ReviewSummary
      reservation.py        # ReservationCreate, ReservationResponse, TimeSlotAvailability
      voucher.py            # VoucherCreate, VoucherResponse, VoucherValidate
    services/               # Business logic layer
      auth_service.py       # Password hashing, user creation, authentication
      order_service.py      # Order creation, status management, voucher calculation, stats
      payment_service.py    # Midtrans Snap token generation, webhook handling
      kitchen_service.py    # Kitchen queue retrieval, statistics
      analytics_service.py  # Dashboard, revenue, top items, hourly, review analytics
      chatbot_service.py    # Chatbot intent matching and response generation
    websocket/
      kitchen.py            # KitchenWebSocketManager - connection management, broadcasting
    config.py               # Settings (pydantic-settings, reads .env)
    database.py             # Async SQLAlchemy engine, session factory, Base
    dependencies.py         # FastAPI dependencies: JWT decode, role guards
    main.py                 # FastAPI app creation, CORS, WS endpoints, health check
  Dockerfile
  requirements.txt
```

### Frontend (`frontend/`)

```
frontend/
  src/
    api/
      index.js              # Axios instance with auth interceptor + offline fallback
    components/
      cart/                  # Shopping cart components
      kitchen/               # Kitchen display components
      layout/                # Layout wrapper, navbar, footer
      menu/                  # Menu card, category list, item detail
      reservation/           # Reservation form, slot picker
      reviews/               # Review card, rating display, review form
      ui/                    # Shared UI primitives (buttons, inputs, modals)
    hooks/                   # Custom React hooks for data fetching
    pages/
      Landing.jsx            # Homepage / landing page
      Login.jsx              # Login form
      Register.jsx           # Registration form
      Menu.jsx               # Public menu browsing
      OrderTracking.jsx      # Order status tracking (guest-friendly)
      QRScan.jsx             # QR code scanner page
      Reservation.jsx        # Reservation booking page
      SocialFeed.jsx         # Social dining feed / reviews
      Profile.jsx            # User profile
      NotFound.jsx           # 404 page
      admin/
        Dashboard.jsx        # Admin dashboard with analytics
        Kitchen.jsx          # Kitchen display system
        MenuEditor.jsx       # Menu CRUD admin
        Orders.jsx           # Order management
        Reservations.jsx     # Reservation management
        Analytics.jsx        # Analytics charts
    stores/                  # Zustand state management
    main.jsx                 # App entry, routing
    index.css                # Global styles (Tailwind)
  vite.config.js
  package.json
```

### Key Architectural Patterns

| Pattern | Implementation |
|---|---|
| **Layered Architecture** | Router -> Service -> Model (backend) |
| **Dependency Injection** | FastAPI `Depends()` for DB sessions and auth |
| **Repository Pattern** | Service layer abstracts DB queries from routes |
| **Observer Pattern** | WebSocket manager broadcasts events to subscribers |
| **State Management** | Zustand stores on frontend (lightweight alternative to Redux) |
| **API Client Pattern** | Single Axios instance with interceptors for auth + error handling |

---

## 3. Key Design Decisions

### Async Everything

The backend is fully async using `asyncio`:
- **SQLAlchemy 2.0 async** with `aiomysql` driver
- **AsyncSession** for all database operations
- **WebSocket** connections are naturally async
- Connection pool: 20 base + 10 overflow, pre-ping enabled, 1h recycle

**Rationale:** A restaurant system handles concurrent orders, kitchen displays, and customer browsing simultaneously. Async I/O maximizes throughput on a single process.

### Multi-Franchise Support

Every order, reservation, table, and stock item belongs to a `franchise_id`. This enables:
- Multiple restaurant locations under one platform
- Per-franchise kitchen displays
- Per-franchise analytics
- Franchise-specific reservation capacities

### Guest Ordering

Authentication is **optional** for placing orders and reservations. This is critical for QR-based table ordering where guests should not be forced to create accounts. The `get_optional_user` dependency returns `None` for unauthenticated requests.

### WebSocket Per-Franchise Rooms

The `KitchenWebSocketManager` groups connections by `franchise_id`. Kitchen staff only see orders for their location. This is implemented using a `defaultdict(set)` mapping franchise IDs to WebSocket connection sets. Dead connections are cleaned up on send failure.

### Course Pacing

Orders calculate an estimated ready time based on the maximum `cooking_duration_min` across all items. The pacing plan helps kitchens coordinate multi-item orders so everything arrives at the table together.

### Voucher System

Vouchers support:
- **Percentage** discounts (with optional max cap)
- **Fixed** amount discounts
- Minimum order thresholds
- Usage limits
- Date-based validity

The discount calculation happens at order creation time and is stored on the order as `discount_amount`.

### JWT Dual Token Strategy

- **Access token:** 60 min expiry, contains user ID + role
- **Refresh token:** 7 day expiry, contains user ID + type marker
- Frontend stores tokens in `localStorage` (key: `rs_token`)
- Automatic redirect to login on 401 responses

---

## 4. How to Add a New Feature

### Example: Adding a "Favorites" Feature

Step-by-step walkthrough of adding a feature that lets customers save favorite menu items.

#### Step 1: Database Model

Create `backend/app/models/favorite.py`:

```python
from datetime import datetime
from sqlalchemy import DateTime, ForeignKey, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from app.database import Base

class Favorite(Base):
    __tablename__ = "favorites"
    __table_args__ = (
        UniqueConstraint("user_id", "menu_item_id", name="uq_user_menu_item"),
    )

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True
    )
    menu_item_id: Mapped[int] = mapped_column(
        ForeignKey("menu_items.id", ondelete="CASCADE"), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime, server_default=func.now(), nullable=False
    )
```

#### Step 2: Pydantic Schema

Create `backend/app/schemas/favorite.py`:

```python
from datetime import datetime
from pydantic import BaseModel

class FavoriteCreate(BaseModel):
    menu_item_id: int

class FavoriteResponse(BaseModel):
    id: int
    user_id: int
    menu_item_id: int
    menu_item_name: str
    created_at: datetime

    model_config = {"from_attributes": True}
```

#### Step 3: API Router

Create `backend/app/api/favorites.py`:

```python
from typing import Annotated
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from app.database import get_db
from app.dependencies import get_current_user
from app.models.user import User

router = APIRouter()

@router.post("", status_code=201)
async def add_favorite(
    data: FavoriteCreate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    # Implementation here
    ...

@router.get("")
async def list_favorites(
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    ...

@router.delete("/{menu_item_id}", status_code=204)
async def remove_favorite(
    menu_item_id: int,
    current_user: Annotated[User, Depends(get_current_user)],
    db: Annotated[AsyncSession, Depends(get_db)],
):
    ...
```

#### Step 4: Register the Router

In `backend/app/api/__init__.py`:

```python
from app.api.favorites import router as favorites_router

api_router.include_router(favorites_router, prefix="/favorites", tags=["Favorites"])
```

#### Step 5: Frontend Integration

1. Add API calls in a new hook (e.g., `src/hooks/useFavorites.js`).
2. Add a heart icon component to menu item cards.
3. Create a "My Favorites" page.
4. Add the route to the router.

#### Checklist for Any New Feature

- [ ] Model created with proper foreign keys and indexes
- [ ] Schema created with validation
- [ ] Router created with auth dependencies
- [ ] Router registered in `__init__.py`
- [ ] Service layer created (if complex business logic)
- [ ] Frontend API hooks created
- [ ] Frontend components/pages created
- [ ] WebSocket events added (if real-time needed)
- [ ] Tests written
- [ ] API docs verified at `/docs`

---

## 5. Data Flow Diagrams

### Order Creation Flow

```mermaid
sequenceDiagram
    participant Customer
    participant Frontend
    participant OrderRouter as POST /orders
    participant OrderService
    participant DB as MySQL
    participant WS as WebSocket Manager
    participant Kitchen as Kitchen Display

    Customer->>Frontend: Add items to cart, submit
    Frontend->>OrderRouter: POST /api/v1/orders
    OrderRouter->>OrderService: create_order(data, user_id)
    OrderService->>DB: Validate menu items exist
    OrderService->>DB: Calculate voucher discount
    OrderService->>DB: Create Order + OrderItems
    OrderService->>DB: Calculate totals (subtotal, tax, total)
    OrderService-->>OrderRouter: Order object
    OrderRouter->>WS: notify_new_order(franchise_id, order_data)
    WS->>Kitchen: WebSocket push: { type: "new_order", data: ... }
    OrderRouter-->>Frontend: 201 OrderResponse
    Frontend-->>Customer: Order confirmation + tracking link
```

### Payment Flow

```mermaid
sequenceDiagram
    participant Customer
    participant Frontend
    participant PayEndpoint as POST /orders/{id}/pay
    participant PayService as PaymentService
    participant Midtrans
    participant Webhook as POST /orders/payment/notification

    Customer->>Frontend: Click "Pay Now"
    Frontend->>PayEndpoint: POST /api/v1/orders/42/pay
    PayEndpoint->>PayService: create_snap_token(order)
    PayService->>Midtrans: Create transaction (items, amount, customer)
    Midtrans-->>PayService: { token: "abc123..." }
    PayService->>DB: Store snap_token, set payment_status=pending
    PayService-->>PayEndpoint: snap_token
    PayEndpoint-->>Frontend: { snap_token, total_amount }
    Frontend->>Midtrans: Open Snap popup (snap_token)
    Customer->>Midtrans: Complete payment
    Midtrans->>Webhook: POST notification (transaction_status, order_id)
    Webhook->>PayService: handle_payment_notification(data)
    PayService->>DB: Update payment_status based on transaction_status
    Webhook-->>Midtrans: 200 OK
```

### Kitchen WebSocket Flow

```mermaid
sequenceDiagram
    participant KitchenDisplay
    participant WS as WebSocket /ws/kitchen/1
    participant StaffAction
    participant OrderRouter
    participant WSManager

    KitchenDisplay->>WS: Connect
    WS-->>KitchenDisplay: { type: "connected" }

    Note over KitchenDisplay,WS: New order arrives
    WSManager->>WS: broadcast { type: "new_order", data: order }
    WS-->>KitchenDisplay: Display new order

    KitchenDisplay->>WS: { type: "request_refresh" }
    WS->>DB: get_kitchen_queue + get_kitchen_stats
    WS-->>KitchenDisplay: { type: "kitchen_refresh", data: {queue, stats} }

    Note over StaffAction,OrderRouter: Staff updates item
    StaffAction->>OrderRouter: PATCH /orders/items/101/status
    OrderRouter->>WSManager: notify_item_status_change
    WSManager->>WS: broadcast { type: "item_status_update" }
    WS-->>KitchenDisplay: Update item on display

    KitchenDisplay->>WS: { type: "ping" }
    WS-->>KitchenDisplay: { type: "pong" }
```

---

## 6. Testing Strategy

### Backend Testing

```bash
cd backend
pip install pytest pytest-asyncio httpx

# Run all tests
pytest -v

# Run specific test file
pytest tests/test_auth.py -v

# With coverage
pytest --cov=app --cov-report=html
```

**Test Categories:**

| Category | What to Test |
|---|---|
| Unit tests | Service functions (order calculation, voucher validation, pacing) |
| Integration tests | API endpoints with test database |
| WebSocket tests | Connection, message broadcast, disconnection |
| Auth tests | Registration, login, token refresh, role guards |

**Test Database:** Use a separate MySQL database (e.g., `royal_steakhouse_test`) or SQLite for fast unit tests.

### Frontend Testing

```bash
cd frontend
npm install --save-dev vitest @testing-library/react @testing-library/jest-dom

# Run tests
npm test

# With coverage
npm run test -- --coverage
```

**Test Categories:**

| Category | What to Test |
|---|---|
| Component tests | Render, user interactions, state changes |
| Hook tests | Data fetching, state management |
| Integration tests | Full page renders with mocked API |
| E2E tests | Critical flows (order, reservation, payment) |

### Critical Test Scenarios

1. **Order creation** with valid/invalid items, voucher, guest vs authenticated
2. **Payment lifecycle** through all status transitions
3. **Reservation availability** with concurrent bookings at capacity
4. **Kitchen WebSocket** connection, order broadcast, item status updates
5. **Auth flow** register -> login -> refresh -> expired token handling
6. **Role-based access** admin vs staff vs customer on protected endpoints
7. **Menu CRUD** with cascading deletes (category -> items)

---

## 7. CI/CD Pipeline

### Recommended Pipeline

```mermaid
graph LR
    PUSH[Git Push] --> LINT[Lint + Type Check]
    LINT --> TEST[Run Tests]
    TEST --> BUILD[Build Images]
    BUILD --> STAGE[Deploy Staging]
    STAGE --> SMOKE[Smoke Tests]
    SMOKE --> PROD[Deploy Production]
```

### GitHub Actions Example

```yaml
name: CI/CD

on:
  push:
    branches: [main, develop]
  pull_request:
    branches: [main]

jobs:
  backend-test:
    runs-on: ubuntu-latest
    services:
      mysql:
        image: mysql:8.0
        env:
          MYSQL_ROOT_PASSWORD: testpass
          MYSQL_DATABASE: royal_steakhouse_test
        ports: [3306:3306]
      redis:
        image: redis:7-alpine
        ports: [6379:6379]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: '3.11'
      - run: |
          cd backend
          pip install -r requirements.txt
          pytest -v --cov=app

  frontend-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '18'
      - run: |
          cd frontend
          npm ci
          npm test
          npm run build

  deploy:
    needs: [backend-test, frontend-test]
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: |
          # Deploy via SSH, Docker, or cloud provider
          echo "Deploying to production..."
```

---

## 8. Contributing Guidelines

### Branch Strategy

```
main          <- production (protected)
  develop     <- integration (protected)
    feature/* <- new features
    fix/*     <- bug fixes
    hotfix/*  <- urgent production fixes (from main)
```

### Commit Messages

Follow conventional commits:

```
feat(orders): add course pacing calculation
fix(auth): handle expired refresh token gracefully
chore(docker): update MySQL image to 8.0.36
docs(api): add WebSocket protocol documentation
refactor(menu): extract rating calculation to service
test(reviews): add duplicate review prevention test
```

### Pull Request Checklist

- [ ] Code follows existing patterns and conventions
- [ ] New endpoints have auth dependencies where needed
- [ ] Pydantic schemas validate all inputs
- [ ] WebSocket events documented
- [ ] Tests written and passing
- [ ] API docs render correctly at `/docs`
- [ ] No secrets committed
- [ ] Database migrations (if schema changed)

### Code Style

**Backend:**
- Python: PEP 8, enforced by `ruff` or `flake8`
- Type hints on all function signatures
- Docstrings on all public endpoints
- `noqa` comments only for intentional violations (e.g., `E712` for SQLAlchemy boolean comparisons)

**Frontend:**
- ESLint + Prettier
- Functional components with hooks
- Named exports for components, default export for pages

### Environment Setup for Development

```bash
# 1. Start infrastructure
docker compose up -d mysql redis rabbitmq

# 2. Backend
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --port 8000

# 3. Frontend
cd frontend
npm install
cp .env.example .env
npm run dev
```

The backend runs with `--reload` for auto-restart on file changes. The frontend uses Vite's HMR for instant updates.
