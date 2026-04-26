I want you to build a full-stack web application for a restaurant called "Steak House" — an ecommerce + social media platform with the following specifications.

## 🍽️ Project Overview
- **Restaurant name:** Steak House
- **Cuisine:** Steaks in every meal + European culinary specialties
- **Brand colors:** Black (primary) + Gold (secondary/accent) — you may use complementary colors as needed
- **First page:** Must be a high-impact "impression page" that wows users in the first 5 seconds (animations, hero visuals, bold typography)

## 📱 Core Features

### 1. Hero Slider (Homepage)
- Auto-playing slider with images of menu items
- Use placeholder images from Unsplash (e.g., steak, European dishes, dining atmosphere)
- Display on the main landing page

### 2. Social Media / Review System
- Customers can post reviews
- Each review includes:
  - What they ordered (linked to menu item)
  - Rating (1–5 stars)
  - Optional photo upload
  - Date & user name
- Review feed visible to all visitors

### 3. User System
- User registration & login
- Optional registration for ordering (guests can also order without login)
- Profile page with order history and reviews

### 4. QR Code Ordering
- Each franchise location + table number has a unique barcode/QR code
- QR code encodes: `restaurant_id` + `table_number`
- Scanning opens the menu and auto-assigns the order to that table & franchise
- Visitor does NOT need to register — can order directly

### 5. Online Ordering
- Browse menu by category (Steaks, Starters, European Specials, Desserts, Drinks)
- Add to cart
- Place order online
- Pay via Midtrans payment gateway
- **Feature: Add to existing order** — users can add more items to a currently active order
- Cooking duration displayed per item
- Orders are timed so that all meals for a table arrive together (course pacing)

### 6. Kitchen Display System (Realtime)
- Kitchen crew can view new orders in realtime (WebSocket)
- Orders shown with:
  - Table number
  - Items + quantity
  - Special requests
  - Cooking duration per item
- Mark items as "preparing", "ready", "served"
- **Realtime monitoring** when food is ready → notification to serving staff & customer app

### 7. Table Booking System
- Users can book tables days in advance
- View table availability online (visual table map or list view)
- Select date, time, number of guests, franchise location
- Booking confirmation sent via app notification/email

### 8. Admin Dashboard
Secure admin panel with:
- **Transaction view** — all orders, payments, status
- **Stock management** — ingredients inventory, low stock alerts
- **Discount management** — create/apply discounts
- **Voucher codes** — generate, track usage, expiry
- **Menu management** — add/edit/remove items, prices, cooking times
- **Franchise management** — manage multiple locations

### 9. AI Features
- **AI Chatbot** — answers FAQs (menu, hours, reservations, order help)
- **AI Analytics Agent** — analyzes sales trends, popular dishes, predicts stock needs, customer behavior insights

### 10. Additional Integrations
- **Map integration** — show franchise locations (Google Maps or Leaflet)
- **WebSocket** — for realtime order updates, kitchen status, food ready alerts
- **Payment Gateway** — Midtrans (Indonesia) — simulate sandbox mode

## 🛠️ Tech Stack (Strict)

### Frontend
- React.js (latest stable)
- State management: Redux Toolkit or Zustand
- Styling: Tailwind CSS + Framer Motion (for animations)
- Real-time: Socket.io-client
- QR scanning: html5-qrcode or react-qr-reader
- Maps: @react-google-maps/api or leaflet

### Backend
- Python (FastAPI recommended)
- Database: MySQL (with SQLAlchemy ORM)
- Message broker: RabbitMQ (for async tasks like cooking timers, notifications)
- Cache: Redis (session store, rate limiting, realtime state)
- Real-time server: FastAPI WebSocket support
- Background tasks: Celery + RabbitMQ

### Others
- Payment: Midtrans API (sandbox mode)
- AI Chatbot: OpenAI API or local LLM via LangChain
- AI Analytics: Pandas + simple ML (or integration with OpenAI Functions)

## 📁 Project Structure Expected (at lest)
steakhouse/
├── frontend/ # React app
├── backend/ # FastAPI Python
│ ├── app/
│ │ ├── api/ # routes
│ │ ├── models/ # SQLAlchemy models
│ │ ├── schemas/ # Pydantic schemas
│ │ ├── services/# business logic
│ │ └── websocket/# WS handlers
│ ├── workers/ # Celery tasks
│ └── requirements.txt
├── database/ # migrations
├── docker-compose.yml (optional)
├── scripts/ # every scripts client will need 
├── docs/ # standard required documents
├── tests/ #test results we have done
└── README.md


## 🧪 Key User Flows to Implement

1. **Visitor scans QR → views menu → adds items → checks out with Midtrans → kitchen sees order**
2. **User registers → books table → views availability map → gets confirmation**
3. **Customer reviews order → photo + stars + menu item**
4. **Admin creates voucher → user applies at checkout**
5. **Order pacing: items with 15min cook time + items with 5min cook time → system suggests wait time or staggers preparation**
6. **Realtime "Food Ready" notification updates UI for waiter/customer**

## ✅ Deliverables

Please generate:

1. Complete code for frontend (React) and backend (FastAPI)
2. Database schema (MySQL) — provide SQL or Alembic migrations
3. WebSocket implementation for realtime kitchen & customer updates
4. Integration stubs for Midtrans, OpenAI chatbot, Google Maps
5. QR code generation endpoint + sample QR for franchise 1, table 4
6. README with setup instructions (install dependencies, env variables, run commands)

## 🎨 UI/UX Requirements
- **First impression page** must load fast, use black/gold theme, have cinematic feel (parallax, animated CTA, video or image slider)
- Mobile-first responsive design
- Intuitive navigation: Menu, Reviews, Book Table, Track Order
- Dashboard for admin, separate UI for kitchen (simple, high contrast, realtime board)
- Gold accents: buttons, borders, hover states, icons

## 🔐 Authentication
- JWT-based authentication
- Role-based access: customer, kitchen_staff, admin

## 🚀 Bonus (if possible)
- Docker setup for local development
- Real-time cooking timer per table (countdown until all dishes ready)
- AI analytics dashboard for admin (sales predictions, popular items)

Start by generating the full file structure and then implement the backend first, followed by the frontend.