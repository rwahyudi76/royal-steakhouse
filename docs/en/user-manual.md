# Royal Steakhouse - User Manual

A guide for restaurant staff, managers, and owners who operate the Royal Steakhouse platform daily.

---

## Table of Contents

1. [Getting Started](#1-getting-started)
2. [Managing the Menu](#2-managing-the-menu)
3. [Processing Orders](#3-processing-orders)
4. [Kitchen Display System](#4-kitchen-display-system)
5. [Table Reservations](#5-table-reservations)
6. [QR Code Setup](#6-qr-code-setup)
7. [Vouchers and Discounts](#7-vouchers-and-discounts)
8. [Viewing Reviews](#8-viewing-reviews)
9. [AI Chatbot](#9-ai-chatbot)
10. [Payment Processing](#10-payment-processing)
11. [Analytics Dashboard](#11-analytics-dashboard)
12. [User Management](#12-user-management)
13. [Stock Management](#13-stock-management)
14. [Common Troubleshooting](#14-common-troubleshooting)

---

## 1. Getting Started

### First Login

1. Open your browser and navigate to the admin panel URL (e.g., `https://yoursite.com/admin`).
2. Enter the admin credentials provided during setup.
3. You will be redirected to the **Admin Dashboard**.

### User Roles

| Role | Access Level |
|---|---|
| **Admin** | Full access: menu, orders, reservations, analytics, staff management, stock, vouchers |
| **Kitchen Staff** | Kitchen display, order status updates, order item status updates |
| **Customer** | Browse menu, place orders, make reservations, write reviews, track orders |

### Creating Staff Accounts

1. Go to the **Admin Dashboard**.
2. Use the staff creation endpoint or the admin panel.
3. Select role: `kitchen_staff` or `admin`.
4. Provide email, name, and password.

---

## 2. Managing the Menu

### Viewing the Menu

The public menu is accessible at the main site. All available items are organized by **categories** (e.g., Appetizers, Steaks, Desserts).

### Creating a Category

1. Navigate to the **Menu Editor** in the admin panel.
2. Click **Add Category**.
3. Fill in:
   - **Name** (required, must be unique)
   - **Description** (optional)
   - **Display Order** (controls the sort position)
   - **Image URL** (optional category banner)
4. Save.

### Adding a Menu Item

1. In the Menu Editor, select a category.
2. Click **Add Item**.
3. Fill in:
   - **Name** (required)
   - **Description** (optional, shown on menu)
   - **Price** in IDR (required)
   - **Category** (required)
   - **Image URL** (optional)
   - **Cooking Duration (minutes)** (default: 15, used for kitchen pacing)
   - **Spice Level** (0-5 scale, 0 = not spicy)
   - **Is Featured** (toggle to highlight on the landing page)
   - **Is Available** (toggle off to temporarily hide from menu)
4. Save.

### Editing a Menu Item

1. Find the item in the Menu Editor.
2. Click **Edit**.
3. Modify any field. Only changed fields are updated.
4. Save.

### Marking Items Unavailable

If an item runs out, toggle **Is Available** to off. The item will be hidden from the customer-facing menu but retained in the database. Toggle it back on when available again.

### Deleting Items

Delete removes the item permanently. Use "unavailable" for temporary removals.

---

## 3. Processing Orders

### Order Lifecycle

Orders follow this status flow:

```
pending -> confirmed -> preparing -> ready -> served -> paid
                                                     \-> cancelled (at any point)
```

Each individual order item also has its own status:

```
pending -> preparing -> ready -> served
```

### Viewing Orders

- **Admin/Staff**: Go to the Orders page. Filter by franchise location and status.
- **Customer**: Orders are visible in "My Orders" after logging in.
- **Guest**: Track orders by order number at `/order/{order_number}/status`.

### Updating Order Status

1. Open the order from the Orders list or Kitchen Display.
2. Select the new status:
   - **Confirmed** - Order accepted by kitchen
   - **Preparing** - Cooking in progress
   - **Ready** - Food is ready for serving
   - **Served** - Delivered to the table
   - **Paid** - Payment completed
   - **Cancelled** - Order cancelled
3. Save. Both the kitchen display and the customer tracking page receive real-time updates via WebSocket.

### Updating Individual Item Status

Kitchen staff can update items individually (useful for multi-course orders):

1. Find the order item.
2. Change status: `pending` -> `preparing` -> `ready` -> `served`.
3. The customer receives a real-time notification for each item.

### Course Pacing

The system calculates a **course pacing plan** based on each item's `cooking_duration_min`. View it at the order's pacing endpoint. This helps the kitchen coordinate timing so all items for a table arrive together.

---

## 4. Kitchen Display System

The Kitchen Display System (KDS) is a dedicated real-time view for kitchen staff.

### Connecting

1. Open the Kitchen Display page for your franchise location.
2. The page connects via WebSocket to `/ws/kitchen/{franchise_id}`.
3. A "Connected to kitchen display" confirmation appears.

### Real-Time Updates

The display automatically shows:
- **New orders** as they come in
- **Status changes** for orders and individual items
- The current kitchen queue and statistics

### Actions

- Click on an order to view details.
- Update item statuses directly from the display.
- Use the **Refresh** button to request a full queue reload.

### Heartbeat

The kitchen display sends periodic `ping` messages to keep the connection alive. If the connection drops, it will attempt to reconnect automatically.

---

## 5. Table Reservations

### Reservation Areas

The system supports four dining areas, each with its own capacity:

| Area | Capacity Per Slot |
|---|---|
| Main Dining | 15 reservations |
| Lounge | 8 reservations |
| Terrace | 10 reservations |
| Chef's Counter | 4 reservations |

### Time Slots

Reservations are available in 30-minute slots from **10:00 to 21:30**.

### Checking Availability

1. Select a franchise location.
2. Select a date.
3. Select the dining area.
4. The system returns all time slots with remaining capacity.

### Creating a Reservation

Reservations can be made by logged-in users or guests. Required fields:

- Franchise location
- Date (cannot be in the past)
- Time slot
- Number of guests (1-20)
- Dining area
- First name, last name, email
- Phone (optional)
- Special requests (optional)

### Managing Reservations (Admin)

- View all reservations filtered by franchise and date.
- Update status:
  - **Pending** - Awaiting confirmation
  - **Confirmed** - Reservation confirmed
  - **Cancelled** - Reservation cancelled
  - **Completed** - Guest visited and left
  - **No Show** - Guest did not arrive
- Customers can cancel their own reservations.

---

## 6. QR Code Setup

### How QR Ordering Works

1. Each table has a unique QR code.
2. Customer scans the QR code with their phone.
3. The QR data contains the franchise ID and table number.
4. The customer's browser opens the menu pre-selected for that franchise and table.
5. The customer browses, adds to cart, and places an order.
6. The order automatically includes the table assignment.

### Generating QR Codes

**Single table:**

1. Navigate to the QR management section.
2. Select a table.
3. The QR code is generated as a PNG image.
4. Download or print.

**All tables for a franchise:**

1. Go to Admin > QR Codes.
2. Select the franchise.
3. Click "Generate All".
4. The system returns QR code images for every table, including table number and seat count.

### Printing QR Codes

Download the PNG images and print them on table tent cards or adhesive labels. Each QR code encodes:

```json
{
  "type": "royal_steakhouse_table",
  "franchise_id": 1,
  "table_id": 5,
  "table_number": 5,
  "url": "https://royalsteakhouse.id/order?franchise=1&table=5"
}
```

---

## 7. Vouchers and Discounts

### Creating a Voucher

1. Go to Admin > Vouchers.
2. Click **Create Voucher**.
3. Fill in:
   - **Code** (unique, e.g., `WELCOME20`)
   - **Discount Type**: `percentage` or `fixed`
   - **Discount Value**: percentage (e.g., 20 for 20%) or fixed amount in IDR
   - **Minimum Order** (IDR, default 0)
   - **Maximum Discount** (IDR, caps percentage discounts)
   - **Maximum Uses** (default 100)
   - **Valid From** / **Valid Until** (date range)
4. Save.

### How Vouchers Work

1. Customer enters a voucher code during checkout.
2. The system validates:
   - Code exists and is active
   - Current date is within valid range
   - Usage count has not exceeded max uses
   - Order total meets minimum order requirement
3. Discount is calculated and applied to the order.

### Deactivating a Voucher

Click **Delete** on a voucher. This deactivates it (sets `is_active` to false) rather than permanently deleting it.

---

## 8. Viewing Reviews

### Customer Reviews

Customers can leave reviews after ordering. Each review includes:
- **Rating** (1-5 stars)
- **Comment** (optional text)
- **Photo** (optional URL)
- Linked to a specific **menu item** and **order**

Duplicate reviews (same user, same item, same order) are prevented.

### Review Summary

Each menu item has a review summary showing:
- Average rating
- Total review count
- Rating distribution (how many 1-star, 2-star, etc.)

### Moderation

Reviews have an `is_visible` flag. Only visible reviews appear on the public menu. Admins can manage visibility through the admin panel.

### Analytics

The Analytics dashboard includes review analytics with sentiment data across the entire menu.

---

## 9. AI Chatbot

The AI chatbot helps customers with common questions.

### Using the Chatbot

1. Click the chatbot icon on the website.
2. Type a question or select from suggested quick actions.
3. The chatbot responds with an answer and follow-up suggestions.

### Supported Topics

- Operating hours
- Location information
- Reservation instructions
- Menu recommendations
- Payment methods
- Parking information
- Dress code
- Allergy options

### Quick Suggestions

Initial suggestions shown to the customer:
- "What are your hours?"
- "Where are you located?"
- "How do I make a reservation?"
- "What do you recommend?"
- "What payment methods do you accept?"
- "Do you have parking?"
- "What's the dress code?"
- "Tell me about allergy options"

---

## 10. Payment Processing

Royal Steakhouse uses **Midtrans** for payment processing.

### Payment Flow

1. Customer places an order.
2. Customer clicks **Pay** on the order.
3. The system generates a **Midtrans Snap token**.
4. The Midtrans payment popup appears with available payment methods.
5. Customer completes payment.
6. Midtrans sends a **webhook notification** to the backend.
7. The order's payment status is updated automatically.

### Payment Statuses

| Status | Meaning |
|---|---|
| `unpaid` | No payment initiated |
| `pending` | Payment in progress |
| `paid` | Payment successful |
| `failed` | Payment denied, cancelled, or expired |
| `refunded` | Payment refunded |

### Tax

PPN (11%) is automatically calculated and included as a line item in the Midtrans transaction.

### Discount Display

If a voucher is applied, the discount appears as a negative line item in the payment breakdown.

---

## 11. Analytics Dashboard

The admin analytics dashboard provides:

### Dashboard Summary
- Total orders, revenue, average order value
- Active orders count
- Key metrics filtered by franchise

### Revenue Trend
- Daily revenue chart for the past N days (default 30, max 365)

### Top Selling Items
- Ranked list of most-ordered menu items

### Category Performance
- Revenue breakdown by menu category

### Hourly Distribution
- Average orders per hour of the day (helps with staffing)

### Review Analytics
- Overall sentiment, average ratings, review volume

All analytics can be filtered by **franchise location**.

---

## 12. User Management

Admins can:
- View all registered users
- Filter by role (`customer`, `kitchen_staff`, `admin`)
- See user details: email, name, phone, role, active status, registration date
- Paginate results (50 per page, max 100)

---

## 13. Stock Management

### Viewing Stock

1. Go to Admin > Stock.
2. Select a franchise location.
3. View all stock items with current quantities.
4. Toggle **Low Stock Only** to see items below threshold.

### Adding a Stock Item

Provide:
- **Name** (e.g., "Wagyu A5 Beef")
- **Quantity** (numeric, e.g., 50.0)
- **Unit** (e.g., "kg", "pcs", "liters")
- **Low Stock Threshold** (default: 10.0)

### Restocking

1. Find the item.
2. Enter the quantity to add.
3. The system adds it to the current quantity and records the restock timestamp.

### Low Stock Alerts

Items where `quantity <= low_stock_threshold` are flagged as low stock. Use the low stock filter to quickly identify items needing reorder.

---

## 14. Common Troubleshooting

### "API unavailable" message in the frontend

The frontend gracefully handles backend downtime. Check that the backend server is running and accessible at the configured `VITE_API_BASE_URL`.

### Kitchen Display not receiving updates

1. Check the WebSocket connection status indicator.
2. Ensure the correct franchise ID is selected.
3. Try refreshing the page to reconnect.
4. Check that the backend server is running.

### Order not appearing in kitchen

1. Verify the order was placed for the correct franchise.
2. Check the order status (it should be `pending` or newer).
3. Try sending a `request_refresh` from the kitchen display.

### QR code not scanning

1. Ensure the QR code image is printed clearly.
2. The customer's phone camera must have a QR reader (most modern phones have built-in support).
3. Verify the encoded URL is correct.

### Payment not processing

1. Verify Midtrans credentials are configured correctly.
2. Check that `MIDTRANS_SERVER_KEY` and `MIDTRANS_CLIENT_KEY` are set.
3. For sandbox testing, use `MIDTRANS_IS_PRODUCTION=False`.
4. Check the backend logs for payment gateway errors.

### Cannot log in

1. Verify the email and password are correct.
2. Check if the account is active (deactivated accounts receive a 403 error).
3. If the token expired, the frontend automatically redirects to login.

### Reservation slot shows no availability

Each area has a maximum capacity per 30-minute slot. If the slot is full, choose an adjacent time slot or a different area.
