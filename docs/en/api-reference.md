# Royal Steakhouse - API Reference

Base URL: `http://localhost:8000/api/v1`

All request/response bodies are JSON. Authentication uses Bearer tokens in the `Authorization` header.

---

## Table of Contents

1. [Authentication](#authentication)
2. [Menu](#menu)
3. [Orders](#orders)
4. [Reviews](#reviews)
5. [Reservations](#reservations)
6. [Admin](#admin)
7. [QR Codes](#qr-codes)
8. [Chatbot](#chatbot)
9. [Analytics](#analytics)
10. [WebSocket Protocol](#websocket-protocol)
11. [Health](#health)

---

## Authentication

### POST `/auth/register`

Register a new customer account.

**Auth:** None

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123",
  "name": "John Doe",
  "phone": "+6281234567890"
}
```

**Response (201):**
```json
{
  "access_token": "eyJhbGciOi...",
  "refresh_token": "eyJhbGciOi...",
  "user": {
    "id": 1,
    "email": "john@example.com",
    "name": "John Doe",
    "phone": "+6281234567890",
    "role": "customer",
    "is_active": true,
    "created_at": "2026-04-25T10:00:00"
  }
}
```

**Errors:** `400` email already taken

```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"securepassword123","name":"John Doe"}'
```

---

### POST `/auth/login`

Login with email and password.

**Auth:** None

**Request Body:**
```json
{
  "email": "john@example.com",
  "password": "securepassword123"
}
```

**Response (200):**
```json
{
  "access_token": "eyJhbGciOi...",
  "refresh_token": "eyJhbGciOi...",
  "user": { ... }
}
```

**Errors:** `401` invalid credentials, `403` account deactivated

```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"securepassword123"}'
```

---

### POST `/auth/refresh`

Refresh access token using a refresh token.

**Auth:** None

**Request Body:**
```json
{
  "refresh_token": "eyJhbGciOi..."
}
```

**Response (200):** Same as login response.

**Errors:** `401` invalid or expired refresh token

```bash
curl -X POST http://localhost:8000/api/v1/auth/refresh \
  -H "Content-Type: application/json" \
  -d '{"refresh_token":"eyJhbGciOi..."}'
```

---

### GET `/auth/me`

Get current user profile.

**Auth:** Required (Bearer token)

**Response (200):**
```json
{
  "id": 1,
  "email": "john@example.com",
  "name": "John Doe",
  "phone": "+6281234567890",
  "role": "customer",
  "is_active": true,
  "created_at": "2026-04-25T10:00:00"
}
```

```bash
curl http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer eyJhbGciOi..."
```

---

### PATCH `/auth/me`

Update current user profile.

**Auth:** Required

**Request Body (all fields optional):**
```json
{
  "name": "John Updated",
  "phone": "+6289876543210"
}
```

**Response (200):** Updated user object.

```bash
curl -X PATCH http://localhost:8000/api/v1/auth/me \
  -H "Authorization: Bearer eyJhbGciOi..." \
  -H "Content-Type: application/json" \
  -d '{"name":"John Updated"}'
```

---

### POST `/auth/staff`

Create a staff or admin account (admin only).

**Auth:** Admin required

**Query Parameters:**
- `role` (string): `kitchen_staff` or `admin` (default: `kitchen_staff`)

**Request Body:**
```json
{
  "email": "chef@royalsteakhouse.com",
  "password": "staffpassword123",
  "name": "Chef Mario"
}
```

**Response (201):** User object.

**Errors:** `400` invalid role or email taken, `403` not admin

```bash
curl -X POST "http://localhost:8000/api/v1/auth/staff?role=kitchen_staff" \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"email":"chef@royalsteakhouse.com","password":"staffpassword123","name":"Chef Mario"}'
```

---

## Menu

### GET `/menu/categories`

Get all menu categories with their available items, including average ratings.

**Auth:** None

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Premium Steaks",
    "display_order": 1,
    "description": "Our finest cuts",
    "image_url": "https://...",
    "created_at": "2026-04-25T10:00:00",
    "items": [
      {
        "id": 1,
        "category_id": 1,
        "category_name": "Premium Steaks",
        "name": "Wagyu A5 Ribeye",
        "description": "300g Japanese Wagyu A5 grade",
        "price": 1250000.0,
        "image_url": "https://...",
        "cooking_duration_min": 25,
        "is_available": true,
        "is_featured": true,
        "spice_level": 0,
        "avg_rating": 4.85,
        "review_count": 42,
        "created_at": "2026-04-25T10:00:00"
      }
    ]
  }
]
```

```bash
curl http://localhost:8000/api/v1/menu/categories
```

---

### GET `/menu/items`

List menu items with optional filters.

**Auth:** None

**Query Parameters:**
- `category_id` (int, optional): Filter by category
- `featured` (bool, optional): Filter featured items
- `search` (string, optional): Search by name (case-insensitive)

**Response (200):** Array of menu item objects.

```bash
# All featured items
curl "http://localhost:8000/api/v1/menu/items?featured=true"

# Search for "wagyu"
curl "http://localhost:8000/api/v1/menu/items?search=wagyu"

# Items in category 2
curl "http://localhost:8000/api/v1/menu/items?category_id=2"
```

---

### GET `/menu/items/{item_id}`

Get a single menu item by ID.

**Auth:** None

**Response (200):** Menu item object.

**Errors:** `404` item not found

```bash
curl http://localhost:8000/api/v1/menu/items/1
```

---

### POST `/menu/categories`

Create a new menu category (admin only).

**Auth:** Admin required

**Request Body:**
```json
{
  "name": "Desserts",
  "display_order": 5,
  "description": "Sweet endings",
  "image_url": "https://..."
}
```

**Response (201):** Category object (without items).

```bash
curl -X POST http://localhost:8000/api/v1/menu/categories \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Desserts","display_order":5}'
```

---

### PATCH `/menu/categories/{category_id}`

Update a menu category (admin only).

**Auth:** Admin required

**Request Body (all fields optional):**
```json
{
  "name": "Premium Desserts",
  "display_order": 6
}
```

**Response (200):** Updated category object.

**Errors:** `404` category not found

```bash
curl -X PATCH http://localhost:8000/api/v1/menu/categories/5 \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"name":"Premium Desserts"}'
```

---

### DELETE `/menu/categories/{category_id}`

Delete a menu category and its items (admin only).

**Auth:** Admin required

**Response:** `204 No Content`

**Errors:** `404` category not found

```bash
curl -X DELETE http://localhost:8000/api/v1/menu/categories/5 \
  -H "Authorization: Bearer <admin_token>"
```

---

### POST `/menu/items`

Create a new menu item (admin only).

**Auth:** Admin required

**Request Body:**
```json
{
  "category_id": 1,
  "name": "Tomahawk Steak",
  "description": "1kg bone-in ribeye",
  "price": 950000.0,
  "image_url": "https://...",
  "cooking_duration_min": 30,
  "is_available": true,
  "is_featured": false,
  "spice_level": 0
}
```

**Response (201):** Menu item object.

**Errors:** `404` category not found

```bash
curl -X POST http://localhost:8000/api/v1/menu/items \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"category_id":1,"name":"Tomahawk Steak","price":950000,"cooking_duration_min":30}'
```

---

### PATCH `/menu/items/{item_id}`

Update a menu item (admin only).

**Auth:** Admin required

**Request Body (all fields optional):**
```json
{
  "price": 975000.0,
  "is_available": false
}
```

**Response (200):** Updated menu item object.

**Errors:** `404` item not found

```bash
curl -X PATCH http://localhost:8000/api/v1/menu/items/3 \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"price":975000}'
```

---

### DELETE `/menu/items/{item_id}`

Delete a menu item (admin only).

**Auth:** Admin required

**Response:** `204 No Content`

**Errors:** `404` item not found

```bash
curl -X DELETE http://localhost:8000/api/v1/menu/items/3 \
  -H "Authorization: Bearer <admin_token>"
```

---

## Orders

### POST `/orders`

Create a new order. Authentication is optional (guest ordering supported).

**Auth:** Optional (if authenticated, `user_id` is set automatically)

**Request Body:**
```json
{
  "franchise_id": 1,
  "table_id": 5,
  "guest_name": "Walk-in Guest",
  "voucher_code": "WELCOME20",
  "special_requests": "No onions please",
  "items": [
    {
      "menu_item_id": 1,
      "quantity": 2,
      "notes": "Medium rare"
    },
    {
      "menu_item_id": 3,
      "quantity": 1,
      "notes": ""
    }
  ]
}
```

**Response (201):**
```json
{
  "id": 42,
  "order_number": "RS-20260425-001",
  "franchise_id": 1,
  "table_id": 5,
  "user_id": null,
  "status": "pending",
  "payment_status": "unpaid",
  "subtotal": 3450000.0,
  "discount_amount": 690000.0,
  "tax_amount": 303600.0,
  "total_amount": 3063600.0,
  "voucher_code": "WELCOME20",
  "special_requests": "No onions please",
  "guest_name": "Walk-in Guest",
  "snap_token": null,
  "estimated_ready_at": "2026-04-25T10:30:00",
  "items": [
    {
      "id": 101,
      "menu_item_id": 1,
      "menu_item_name": "Wagyu A5 Ribeye",
      "quantity": 2,
      "unit_price": 1250000.0,
      "total_price": 2500000.0,
      "status": "pending",
      "notes": "Medium rare",
      "cooking_start_at": null,
      "estimated_done_at": null
    }
  ],
  "created_at": "2026-04-25T10:00:00"
}
```

**Errors:** `400` invalid item, voucher, or franchise

```bash
curl -X POST http://localhost:8000/api/v1/orders \
  -H "Content-Type: application/json" \
  -d '{"franchise_id":1,"table_id":5,"guest_name":"Guest","items":[{"menu_item_id":1,"quantity":2,"notes":"Medium rare"}]}'
```

---

### GET `/orders`

List orders. Customers see their own orders; staff/admin see by franchise.

**Auth:** Required

**Query Parameters:**
- `franchise_id` (int): Required for staff/admin
- `status` (string, optional): Filter by order status
- `limit` (int, default 50, max 100)
- `offset` (int, default 0)

**Response (200):** Array of order objects.

```bash
# Customer: own orders
curl http://localhost:8000/api/v1/orders \
  -H "Authorization: Bearer <customer_token>"

# Admin: franchise orders
curl "http://localhost:8000/api/v1/orders?franchise_id=1&status=preparing" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/orders/{order_id}`

Get order details by ID.

**Auth:** None

**Response (200):** Order object.

**Errors:** `404` order not found

```bash
curl http://localhost:8000/api/v1/orders/42
```

---

### GET `/orders/number/{order_number}`

Get order by order number (for guest tracking).

**Auth:** None

**Response (200):** Order object.

**Errors:** `404` order not found

```bash
curl http://localhost:8000/api/v1/orders/number/RS-20260425-001
```

---

### GET `/orders/kitchen/{franchise_id}`

Get active orders for kitchen display (staff/admin only).

**Auth:** Staff or Admin

**Response (200):** Array of active order objects.

```bash
curl http://localhost:8000/api/v1/orders/kitchen/1 \
  -H "Authorization: Bearer <staff_token>"
```

---

### PATCH `/orders/{order_id}/status`

Update order status (staff/admin only).

**Auth:** Staff or Admin

**Request Body:**
```json
{
  "status": "preparing"
}
```

Valid statuses: `pending`, `confirmed`, `preparing`, `ready`, `served`, `paid`, `cancelled`

**Response (200):** Updated order object.

Sends WebSocket notifications to kitchen display and order tracking clients.

```bash
curl -X PATCH http://localhost:8000/api/v1/orders/42/status \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"preparing"}'
```

---

### PATCH `/orders/items/{item_id}/status`

Update individual order item status (staff/admin only).

**Auth:** Staff or Admin

**Request Body:**
```json
{
  "status": "ready"
}
```

Valid statuses: `pending`, `preparing`, `ready`, `served`

**Response (200):**
```json
{
  "id": 101,
  "menu_item_id": 1,
  "menu_item_name": "Wagyu A5 Ribeye",
  "quantity": 2,
  "unit_price": 1250000.0,
  "total_price": 2500000.0,
  "status": "ready",
  "notes": "Medium rare",
  "cooking_start_at": "2026-04-25T10:05:00",
  "estimated_done_at": "2026-04-25T10:30:00"
}
```

```bash
curl -X PATCH http://localhost:8000/api/v1/orders/items/101/status \
  -H "Authorization: Bearer <staff_token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"ready"}'
```

---

### GET `/orders/{order_id}/pacing`

Get course pacing plan for an order.

**Auth:** None

**Response (200):**
```json
{
  "order_id": 42,
  "order_number": "RS-20260425-001",
  "table_number": 5,
  "items": [
    {
      "name": "Wagyu A5 Ribeye",
      "cooking_duration_min": 25,
      "status": "pending"
    }
  ],
  "max_cooking_time_min": 25,
  "estimated_ready_at": "2026-04-25T10:30:00",
  "pacing_plan": { ... }
}
```

```bash
curl http://localhost:8000/api/v1/orders/42/pacing
```

---

### POST `/orders/{order_id}/pay`

Generate a Midtrans Snap token for payment.

**Auth:** None

**Response (200):**
```json
{
  "order_id": 42,
  "order_number": "RS-20260425-001",
  "snap_token": "66e4fa55-fdac-4ef9-91b5-733b97...",
  "total_amount": 3063600.0
}
```

**Errors:** `404` order not found, `502` payment gateway error

```bash
curl -X POST http://localhost:8000/api/v1/orders/42/pay
```

---

### POST `/orders/payment/notification`

Handle Midtrans payment notification webhook. Called by Midtrans servers.

**Auth:** None (webhook)

**Request Body:** Midtrans notification payload (JSON).

**Response (200):**
```json
{
  "status": "ok",
  "order_number": "RS-20260425-001"
}
```

---

## Reviews

### POST `/reviews`

Create a review for a menu item (authenticated users only).

**Auth:** Required

**Request Body:**
```json
{
  "menu_item_id": 1,
  "order_id": 42,
  "rating": 5,
  "comment": "Best steak I've ever had!",
  "photo_url": "https://..."
}
```

**Response (201):**
```json
{
  "id": 10,
  "user_id": 1,
  "user_name": "John Doe",
  "menu_item_id": 1,
  "menu_item_name": "Wagyu A5 Ribeye",
  "order_id": 42,
  "rating": 5,
  "comment": "Best steak I've ever had!",
  "photo_url": "https://...",
  "created_at": "2026-04-25T12:00:00"
}
```

**Errors:** `404` menu item not found, `409` duplicate review

```bash
curl -X POST http://localhost:8000/api/v1/reviews \
  -H "Authorization: Bearer <token>" \
  -H "Content-Type: application/json" \
  -d '{"menu_item_id":1,"order_id":42,"rating":5,"comment":"Amazing!"}'
```

---

### GET `/reviews/item/{menu_item_id}`

Get all visible reviews for a menu item.

**Auth:** None

**Query Parameters:**
- `limit` (int, default 20, max 100)
- `offset` (int, default 0)

**Response (200):** Array of review objects.

```bash
curl "http://localhost:8000/api/v1/reviews/item/1?limit=10"
```

---

### GET `/reviews/item/{menu_item_id}/summary`

Get review summary/statistics for a menu item.

**Auth:** None

**Response (200):**
```json
{
  "menu_item_id": 1,
  "menu_item_name": "Wagyu A5 Ribeye",
  "avg_rating": 4.85,
  "total_reviews": 42,
  "rating_distribution": {
    "1": 0,
    "2": 1,
    "3": 2,
    "4": 5,
    "5": 34
  }
}
```

**Errors:** `404` menu item not found

```bash
curl http://localhost:8000/api/v1/reviews/item/1/summary
```

---

### GET `/reviews/my`

Get all reviews by the current user.

**Auth:** Required

**Response (200):** Array of review objects.

```bash
curl http://localhost:8000/api/v1/reviews/my \
  -H "Authorization: Bearer <token>"
```

---

## Reservations

### POST `/reservations`

Create a new reservation. Authentication is optional.

**Auth:** Optional

**Request Body:**
```json
{
  "franchise_id": 1,
  "reservation_date": "2026-05-01",
  "time_slot": "19:00",
  "guests": 4,
  "area": "main_dining",
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone": "+6281234567890",
  "special_requests": "Anniversary dinner, quiet table please"
}
```

Valid areas: `main_dining`, `lounge`, `terrace`, `chefs_counter`

**Response (201):**
```json
{
  "id": 15,
  "user_id": 1,
  "franchise_id": 1,
  "franchise_name": "Royal Steakhouse Jakarta",
  "reservation_date": "2026-05-01",
  "time_slot": "19:00",
  "guests": 4,
  "area": "main_dining",
  "first_name": "John",
  "last_name": "Doe",
  "email": "john@example.com",
  "phone": "+6281234567890",
  "special_requests": "Anniversary dinner, quiet table please",
  "status": "pending",
  "created_at": "2026-04-25T10:00:00"
}
```

**Errors:** `404` franchise not found, `400` past date, `409` slot full

```bash
curl -X POST http://localhost:8000/api/v1/reservations \
  -H "Content-Type: application/json" \
  -d '{"franchise_id":1,"reservation_date":"2026-05-01","time_slot":"19:00","guests":4,"area":"main_dining","first_name":"John","last_name":"Doe","email":"john@example.com"}'
```

---

### GET `/reservations/availability`

Check available time slots for a given date and area.

**Auth:** None

**Query Parameters (all required):**
- `franchise_id` (int)
- `reservation_date` (date, format: YYYY-MM-DD)
- `guests` (int, default 2, range 1-20)
- `area` (string, default `main_dining`)

**Response (200):**
```json
[
  { "time_slot": "10:00", "available": true, "remaining_capacity": 15 },
  { "time_slot": "10:30", "available": true, "remaining_capacity": 15 },
  { "time_slot": "19:00", "available": true, "remaining_capacity": 3 },
  { "time_slot": "19:30", "available": false, "remaining_capacity": 0 }
]
```

```bash
curl "http://localhost:8000/api/v1/reservations/availability?franchise_id=1&reservation_date=2026-05-01&area=main_dining"
```

---

### GET `/reservations/{reservation_id}`

Get reservation details.

**Auth:** None

**Response (200):** Reservation object.

**Errors:** `404` not found

```bash
curl http://localhost:8000/api/v1/reservations/15
```

---

### GET `/reservations`

List reservations. Customers see their own; admin sees all.

**Auth:** Required

**Query Parameters:**
- `franchise_id` (int, optional, for admin)
- `reservation_date` (date, optional, for admin)
- `limit` (int, default 50, max 100)
- `offset` (int, default 0)

**Response (200):** Array of reservation objects.

```bash
# Customer
curl http://localhost:8000/api/v1/reservations \
  -H "Authorization: Bearer <customer_token>"

# Admin: filter by date
curl "http://localhost:8000/api/v1/reservations?franchise_id=1&reservation_date=2026-05-01" \
  -H "Authorization: Bearer <admin_token>"
```

---

### PATCH `/reservations/{reservation_id}/status`

Update reservation status (admin only).

**Auth:** Admin required

**Request Body:**
```json
{
  "status": "confirmed"
}
```

Valid statuses: `pending`, `confirmed`, `cancelled`, `completed`, `no_show`

**Response (200):** Updated reservation object.

```bash
curl -X PATCH http://localhost:8000/api/v1/reservations/15/status \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"status":"confirmed"}'
```

---

### DELETE `/reservations/{reservation_id}`

Cancel a reservation. Users can cancel their own; admins can cancel any.

**Auth:** Required

**Response:** `204 No Content`

**Errors:** `404` not found, `403` not authorized

```bash
curl -X DELETE http://localhost:8000/api/v1/reservations/15 \
  -H "Authorization: Bearer <token>"
```

---

## Admin

### GET `/admin/franchises`

List all franchise locations.

**Auth:** Admin required

**Response (200):**
```json
[
  {
    "id": 1,
    "name": "Royal Steakhouse Jakarta",
    "address": "Jl. Sudirman No. 123",
    "city": "Jakarta",
    "lat": -6.2088,
    "lng": 106.8456,
    "phone": "+6221123456",
    "is_active": true,
    "opening_time": "10:00",
    "closing_time": "22:00"
  }
]
```

```bash
curl http://localhost:8000/api/v1/admin/franchises \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/admin/franchises/{franchise_id}/stats`

Get order statistics for a franchise.

**Auth:** Admin required

**Response (200):** Franchise statistics object.

```bash
curl http://localhost:8000/api/v1/admin/franchises/1/stats \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/admin/franchises/{franchise_id}/tables`

List all tables for a franchise.

**Auth:** Admin required

**Response (200):**
```json
[
  {
    "id": 1,
    "franchise_id": 1,
    "table_number": 1,
    "seats": 4,
    "qr_code_data": "{...}",
    "is_available": true
  }
]
```

```bash
curl http://localhost:8000/api/v1/admin/franchises/1/tables \
  -H "Authorization: Bearer <admin_token>"
```

---

### PATCH `/admin/tables/{table_id}`

Update a table's details.

**Auth:** Admin required

**Query Parameters:**
- `seats` (int, optional)
- `is_available` (bool, optional)

**Response (200):**
```json
{
  "id": 1,
  "table_number": 1,
  "seats": 6,
  "is_available": true
}
```

```bash
curl -X PATCH "http://localhost:8000/api/v1/admin/tables/1?seats=6" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/admin/stock/{franchise_id}`

List stock items for a franchise.

**Auth:** Admin required

**Query Parameters:**
- `low_stock_only` (bool, default false)

**Response (200):**
```json
[
  {
    "id": 1,
    "franchise_id": 1,
    "name": "Wagyu A5 Beef",
    "quantity": 15.5,
    "unit": "kg",
    "low_stock_threshold": 10.0,
    "is_low_stock": false,
    "last_restocked": "2026-04-24T08:00:00"
  }
]
```

```bash
curl "http://localhost:8000/api/v1/admin/stock/1?low_stock_only=true" \
  -H "Authorization: Bearer <admin_token>"
```

---

### POST `/admin/stock/{franchise_id}`

Add a new stock item.

**Auth:** Admin required

**Query Parameters:**
- `name` (string, required)
- `quantity` (float, default 0.0)
- `unit` (string, default "kg")
- `low_stock_threshold` (float, default 10.0)

**Response (200):**
```json
{
  "id": 5,
  "name": "Olive Oil",
  "quantity": 20.0,
  "unit": "liters"
}
```

```bash
curl -X POST "http://localhost:8000/api/v1/admin/stock/1?name=Olive%20Oil&quantity=20&unit=liters" \
  -H "Authorization: Bearer <admin_token>"
```

---

### PATCH `/admin/stock/items/{item_id}/restock`

Restock an item (add quantity).

**Auth:** Admin required

**Query Parameters:**
- `quantity` (float, required): Amount to add

**Response (200):**
```json
{
  "id": 1,
  "name": "Wagyu A5 Beef",
  "quantity": 25.5,
  "unit": "kg",
  "last_restocked": "2026-04-25T14:00:00"
}
```

```bash
curl -X PATCH "http://localhost:8000/api/v1/admin/stock/items/1/restock?quantity=10" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/admin/vouchers`

List all vouchers.

**Auth:** Admin required

**Query Parameters:**
- `active_only` (bool, default false)

**Response (200):**
```json
[
  {
    "id": 1,
    "code": "WELCOME20",
    "discount_type": "percentage",
    "discount_value": 20.0,
    "min_order": 500000.0,
    "max_discount": 200000.0,
    "max_uses": 100,
    "used_count": 23,
    "valid_from": "2026-04-01T00:00:00",
    "valid_until": "2026-06-30T23:59:59",
    "is_active": true,
    "created_at": "2026-04-01T10:00:00"
  }
]
```

```bash
curl "http://localhost:8000/api/v1/admin/vouchers?active_only=true" \
  -H "Authorization: Bearer <admin_token>"
```

---

### POST `/admin/vouchers`

Create a new voucher.

**Auth:** Admin required

**Request Body:**
```json
{
  "code": "STEAK50K",
  "discount_type": "fixed",
  "discount_value": 50000.0,
  "min_order": 300000.0,
  "max_discount": null,
  "max_uses": 50,
  "valid_from": "2026-05-01T00:00:00",
  "valid_until": "2026-05-31T23:59:59"
}
```

**Response (201):** Voucher object.

**Errors:** `409` code already exists

```bash
curl -X POST http://localhost:8000/api/v1/admin/vouchers \
  -H "Authorization: Bearer <admin_token>" \
  -H "Content-Type: application/json" \
  -d '{"code":"STEAK50K","discount_type":"fixed","discount_value":50000,"min_order":300000,"max_uses":50,"valid_from":"2026-05-01T00:00:00","valid_until":"2026-05-31T23:59:59"}'
```

---

### DELETE `/admin/vouchers/{voucher_id}`

Deactivate a voucher (soft delete).

**Auth:** Admin required

**Response:** `204 No Content`

**Errors:** `404` voucher not found

```bash
curl -X DELETE http://localhost:8000/api/v1/admin/vouchers/1 \
  -H "Authorization: Bearer <admin_token>"
```

---

### POST `/admin/vouchers/validate`

Validate a voucher code and calculate discount.

**Auth:** None

**Request Body:**
```json
{
  "code": "WELCOME20",
  "order_total": 1000000.0
}
```

**Response (200):**
```json
{
  "valid": true,
  "message": "Voucher applied! You save Rp 200,000",
  "discount_amount": 200000.0,
  "final_total": 800000.0
}
```

Invalid voucher response:
```json
{
  "valid": false,
  "message": "Invalid or expired voucher code",
  "discount_amount": 0.0,
  "final_total": 1000000.0
}
```

```bash
curl -X POST http://localhost:8000/api/v1/admin/vouchers/validate \
  -H "Content-Type: application/json" \
  -d '{"code":"WELCOME20","order_total":1000000}'
```

---

### GET `/admin/users`

List all users (admin only).

**Auth:** Admin required

**Query Parameters:**
- `role` (string, optional): Filter by role (`customer`, `kitchen_staff`, `admin`)
- `limit` (int, default 50, max 100)
- `offset` (int, default 0)

**Response (200):**
```json
[
  {
    "id": 1,
    "email": "john@example.com",
    "name": "John Doe",
    "phone": "+6281234567890",
    "role": "customer",
    "is_active": true,
    "created_at": "2026-04-25T10:00:00"
  }
]
```

```bash
curl "http://localhost:8000/api/v1/admin/users?role=kitchen_staff" \
  -H "Authorization: Bearer <admin_token>"
```

---

## QR Codes

### GET `/qr/table/{table_id}`

Generate QR code for a table.

**Auth:** None

**Query Parameters:**
- `format` (string, default `image`): `image` returns PNG, `json` returns base64

**Response (image format):** PNG image stream

**Response (json format):**
```json
{
  "table_id": 5,
  "table_number": 5,
  "franchise_id": 1,
  "qr_data": "{\"type\":\"royal_steakhouse_table\",\"franchise_id\":1,...}",
  "qr_image_base64": "data:image/png;base64,iVBORw0KGgo..."
}
```

**Errors:** `404` table not found

```bash
# Download QR as PNG
curl http://localhost:8000/api/v1/qr/table/5 -o table-5-qr.png

# Get as JSON with base64
curl "http://localhost:8000/api/v1/qr/table/5?format=json"
```

---

### GET `/qr/franchise/{franchise_id}/all`

Generate QR codes for all tables in a franchise (admin only).

**Auth:** Admin required

**Response (200):**
```json
{
  "franchise_id": 1,
  "franchise_name": "Royal Steakhouse Jakarta",
  "tables": [
    {
      "table_id": 1,
      "table_number": 1,
      "seats": 4,
      "qr_image_base64": "data:image/png;base64,..."
    },
    {
      "table_id": 2,
      "table_number": 2,
      "seats": 6,
      "qr_image_base64": "data:image/png;base64,..."
    }
  ]
}
```

**Errors:** `404` no tables found

```bash
curl http://localhost:8000/api/v1/qr/franchise/1/all \
  -H "Authorization: Bearer <admin_token>"
```

---

## Chatbot

### POST `/chatbot`

Send a message to the AI chatbot.

**Auth:** None

**Request Body:**
```json
{
  "message": "What are your hours?"
}
```

**Response (200):**
```json
{
  "message": "We're open daily from 10:00 AM to 10:00 PM. Our kitchen accepts last orders at 9:30 PM.",
  "suggestions": [
    "Where are you located?",
    "How do I make a reservation?",
    "What do you recommend?"
  ]
}
```

```bash
curl -X POST http://localhost:8000/api/v1/chatbot \
  -H "Content-Type: application/json" \
  -d '{"message":"What are your hours?"}'
```

---

### GET `/chatbot/suggestions`

Get initial chatbot suggestions / quick actions.

**Auth:** None

**Response (200):**
```json
[
  "What are your hours?",
  "Where are you located?",
  "How do I make a reservation?",
  "What do you recommend?",
  "What payment methods do you accept?",
  "Do you have parking?",
  "What's the dress code?",
  "Tell me about allergy options"
]
```

```bash
curl http://localhost:8000/api/v1/chatbot/suggestions
```

---

## Analytics

All analytics endpoints require Admin authentication.

### GET `/analytics/dashboard`

Dashboard summary with key metrics.

**Query Parameters:**
- `franchise_id` (int, optional)

```bash
curl "http://localhost:8000/api/v1/analytics/dashboard?franchise_id=1" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/analytics/revenue`

Daily revenue trend.

**Query Parameters:**
- `days` (int, default 30, range 1-365)
- `franchise_id` (int, optional)

```bash
curl "http://localhost:8000/api/v1/analytics/revenue?days=30" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/analytics/top-items`

Top selling menu items.

**Query Parameters:**
- `limit` (int, default 10, range 1-50)
- `franchise_id` (int, optional)

```bash
curl "http://localhost:8000/api/v1/analytics/top-items?limit=5" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/analytics/categories`

Revenue breakdown by menu category.

**Query Parameters:**
- `franchise_id` (int, optional)

```bash
curl http://localhost:8000/api/v1/analytics/categories \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/analytics/hourly`

Average orders per hour of day.

**Query Parameters:**
- `days` (int, default 7, range 1-30)
- `franchise_id` (int, optional)

```bash
curl "http://localhost:8000/api/v1/analytics/hourly?days=14" \
  -H "Authorization: Bearer <admin_token>"
```

---

### GET `/analytics/reviews`

Review analytics and sentiment.

**Query Parameters:**
- `franchise_id` (int, optional)

```bash
curl http://localhost:8000/api/v1/analytics/reviews \
  -H "Authorization: Bearer <admin_token>"
```

---

## WebSocket Protocol

### Kitchen Display

**Endpoint:** `ws://localhost:8000/ws/kitchen/{franchise_id}`

**Connection:**
```javascript
const ws = new WebSocket('ws://localhost:8000/ws/kitchen/1');

ws.onopen = () => {
  console.log('Connected to kitchen display');
};

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case 'connected':
      // Connection confirmed
      break;
    case 'new_order':
      // New order: msg.data = full OrderResponse
      break;
    case 'order_status_update':
      // msg.data = { order_id, order_number, status }
      break;
    case 'item_status_update':
      // msg.data = { order_number, item_id, item_name, status }
      break;
    case 'kitchen_refresh':
      // msg.data = { queue: [...], stats: {...} }
      break;
    case 'pong':
      // Heartbeat response
      break;
    case 'error':
      // msg.message = error description
      break;
  }
};

// Send heartbeat
setInterval(() => {
  ws.send(JSON.stringify({ type: 'ping' }));
}, 30000);

// Request full queue refresh
ws.send(JSON.stringify({ type: 'request_refresh' }));
```

### Order Tracking

**Endpoint:** `ws://localhost:8000/ws/order/{order_number}`

```javascript
const ws = new WebSocket('ws://localhost:8000/ws/order/RS-20260425-001');

ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  switch (msg.type) {
    case 'connected':
      // Connected to order tracking
      break;
    case 'order_status_update':
      // msg.data = { order_id, order_number, status }
      break;
    case 'item_status_update':
      // msg.data = { order_number, item_id, item_name, status }
      break;
    case 'pong':
      break;
  }
};

// Heartbeat
setInterval(() => {
  ws.send(JSON.stringify({ type: 'ping' }));
}, 30000);
```

---

## Health

### GET `/health`

Health check endpoint.

**Response (200):**
```json
{
  "status": "healthy",
  "service": "Royal Steakhouse",
  "version": "1.0.0"
}
```

### GET `/`

Root endpoint with service info.

**Response (200):**
```json
{
  "service": "Royal Steakhouse",
  "version": "1.0.0",
  "docs": "/docs",
  "health": "/health"
}
```

---

## Error Format

All errors follow this structure:

```json
{
  "detail": "Error message description"
}
```

Common HTTP status codes:

| Code | Meaning |
|---|---|
| 400 | Bad request / validation error |
| 401 | Unauthorized (missing or invalid token) |
| 403 | Forbidden (insufficient role) |
| 404 | Resource not found |
| 409 | Conflict (duplicate resource) |
| 502 | Bad gateway (external service error) |

---

## Interactive API Docs

- **Swagger UI:** `http://localhost:8000/docs`
- **ReDoc:** `http://localhost:8000/redoc`
