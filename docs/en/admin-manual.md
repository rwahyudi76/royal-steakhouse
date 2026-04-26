# Royal Steakhouse - Admin / DevOps Manual

Comprehensive guide for deploying, operating, and maintaining the Royal Steakhouse platform.

---

## Table of Contents

1. [Server Requirements](#1-server-requirements)
2. [Docker Deployment](#2-docker-deployment)
3. [Manual Deployment](#3-manual-deployment)
4. [Database Setup and Migrations](#4-database-setup-and-migrations)
5. [Environment Configuration](#5-environment-configuration)
6. [Backup Strategy](#6-backup-strategy)
7. [Monitoring](#7-monitoring)
8. [SSL / HTTPS Setup](#8-ssl--https-setup)
9. [Scaling Considerations](#9-scaling-considerations)
10. [Security Checklist](#10-security-checklist)
11. [Troubleshooting](#11-troubleshooting)

---

## 1. Server Requirements

### Minimum (Single Server)

| Resource | Specification |
|---|---|
| CPU | 2 vCPU |
| RAM | 4 GB |
| Storage | 40 GB SSD |
| OS | Ubuntu 22.04 LTS / Debian 12 |
| Docker | 24.0+ |
| Docker Compose | v2.20+ |

### Recommended (Production)

| Resource | Specification |
|---|---|
| CPU | 4 vCPU |
| RAM | 8 GB |
| Storage | 100 GB SSD |
| Network | 100 Mbps+ |
| OS | Ubuntu 22.04 LTS |

### Software Dependencies (manual install)

| Software | Version |
|---|---|
| Python | 3.11+ |
| Node.js | 18+ |
| MySQL | 8.0 |
| Redis | 7.x |
| RabbitMQ | 3.x |
| Nginx | 1.24+ (reverse proxy) |

---

## 2. Docker Deployment

### Architecture Overview

```mermaid
graph LR
    NGINX[Nginx Reverse Proxy :443] --> FE[Frontend Static :80]
    NGINX --> BE[Backend API :8000]
    BE --> MYSQL[(MySQL :3306)]
    BE --> REDIS[(Redis :6379)]
    BE --> RABBIT[(RabbitMQ :5672)]
    CELERY[Celery Worker] --> RABBIT
    CELERY --> MYSQL
```

### Deployment Steps

```bash
# 1. Clone the repository
git clone <repo-url> /opt/royal-steakhouse
cd /opt/royal-steakhouse

# 2. Create environment file
cp backend/.env.example backend/.env
# Edit backend/.env with production values (see Section 5)

# 3. Build and start
docker compose up -d --build

# 4. Verify all services are healthy
docker compose ps
docker compose logs --tail=50

# 5. Build frontend for production
cd frontend
npm install && npm run build
# Serve dist/ with Nginx (see Section 8)
```

### Service Ports

| Service | Container Name | Port |
|---|---|---|
| MySQL | royal-steakhouse-mysql | 3306 |
| Redis | royal-steakhouse-redis | 6379 |
| RabbitMQ (AMQP) | royal-steakhouse-rabbitmq | 5672 |
| RabbitMQ (Management) | royal-steakhouse-rabbitmq | 15672 |
| Backend API | royal-steakhouse-backend | 8000 |
| Celery Worker | royal-steakhouse-celery | (no port) |

### Docker Compose Commands

```bash
# Start all services
docker compose up -d

# Stop all services
docker compose down

# View logs
docker compose logs -f backend
docker compose logs -f celery-worker

# Restart a single service
docker compose restart backend

# Rebuild after code changes
docker compose up -d --build backend

# Check health
docker compose ps
```

### Volume Persistence

Docker volumes store persistent data:

| Volume | Purpose |
|---|---|
| `mysql_data` | MySQL database files |
| `redis_data` | Redis persistence (RDB/AOF) |
| `rabbitmq_data` | RabbitMQ queues and state |

To back up volumes:

```bash
# MySQL dump
docker exec royal-steakhouse-mysql mysqldump -u root -prootpassword royal_steakhouse > backup.sql

# Redis
docker exec royal-steakhouse-redis redis-cli BGSAVE
docker cp royal-steakhouse-redis:/data/dump.rdb ./redis-backup.rdb
```

---

## 3. Manual Deployment

### Backend

```bash
cd /opt/royal-steakhouse/backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Configure environment
cp .env.example .env
# Edit .env with production values

# Run with Gunicorn + Uvicorn workers (production)
gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000 \
  --access-logfile /var/log/royal-steakhouse/access.log \
  --error-logfile /var/log/royal-steakhouse/error.log
```

### Frontend

```bash
cd /opt/royal-steakhouse/frontend

# Install and build
npm install
VITE_API_BASE_URL=https://api.royalsteakhouse.id/api/v1 npm run build

# Output: dist/ directory
# Serve with Nginx (see Section 8)
```

### Celery Worker

```bash
cd /opt/royal-steakhouse/backend
source venv/bin/activate

celery -A workers.tasks worker --loglevel=info --concurrency=4
```

### Systemd Service Files

Create `/etc/systemd/system/royal-steakhouse-api.service`:

```ini
[Unit]
Description=Royal Steakhouse API
After=network.target mysql.service redis.service rabbitmq-server.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/royal-steakhouse/backend
Environment=PATH=/opt/royal-steakhouse/backend/venv/bin
ExecStart=/opt/royal-steakhouse/backend/venv/bin/gunicorn app.main:app \
  --workers 4 \
  --worker-class uvicorn.workers.UvicornWorker \
  --bind 0.0.0.0:8000
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Create `/etc/systemd/system/royal-steakhouse-celery.service`:

```ini
[Unit]
Description=Royal Steakhouse Celery Worker
After=network.target rabbitmq-server.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/opt/royal-steakhouse/backend
Environment=PATH=/opt/royal-steakhouse/backend/venv/bin
ExecStart=/opt/royal-steakhouse/backend/venv/bin/celery -A workers.tasks worker --loglevel=info
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable royal-steakhouse-api royal-steakhouse-celery
sudo systemctl start royal-steakhouse-api royal-steakhouse-celery
```

---

## 4. Database Setup and Migrations

### Initial Setup

The application uses SQLAlchemy 2.0 with async MySQL (`aiomysql` driver). Tables are defined as ORM models in `backend/app/models/`.

```bash
# Create the database manually if not using Docker
mysql -u root -p
```

```sql
CREATE DATABASE royal_steakhouse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'royal_user'@'%' IDENTIFIED BY 'your_secure_password';
GRANT ALL PRIVILEGES ON royal_steakhouse.* TO 'royal_user'@'%';
FLUSH PRIVILEGES;
```

### Tables

The following tables are created by the ORM:

| Table | Purpose |
|---|---|
| `users` | User accounts (customer, kitchen_staff, admin) |
| `franchises` | Restaurant franchise locations |
| `tables` | Physical tables per franchise |
| `menu_categories` | Menu category groupings |
| `menu_items` | Individual menu items |
| `orders` | Customer orders |
| `order_items` | Items within an order |
| `reviews` | Customer reviews |
| `reservations` | Table reservations |
| `vouchers` | Discount voucher codes |
| `stock_items` | Inventory per franchise |

### Connection Pool

The backend configures the connection pool in `database.py`:

| Parameter | Value |
|---|---|
| `pool_size` | 20 |
| `max_overflow` | 10 |
| `pool_pre_ping` | True |
| `pool_recycle` | 3600 seconds |

### MySQL Configuration

The Docker container uses these flags:
- `default-authentication-plugin=mysql_native_password`
- `character-set-server=utf8mb4`
- `collation-server=utf8mb4_unicode_ci`

---

## 5. Environment Configuration

### Production .env Template

```bash
# Application
APP_NAME=Royal Steakhouse
APP_ENV=production
DEBUG=False
SECRET_KEY=<generate-with-openssl-rand-hex-32>
API_PREFIX=/api/v1

# Database
DB_HOST=mysql              # or your MySQL host
DB_PORT=3306
DB_USER=royal_user
DB_PASSWORD=<strong-password>
DB_NAME=royal_steakhouse

# Redis
REDIS_HOST=redis           # or your Redis host
REDIS_PORT=6379
REDIS_DB=0

# RabbitMQ
RABBITMQ_HOST=rabbitmq     # or your RabbitMQ host
RABBITMQ_PORT=5672
RABBITMQ_USER=royal_mq
RABBITMQ_PASSWORD=<strong-password>

# JWT
JWT_SECRET_KEY=<generate-with-openssl-rand-hex-64>
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# Midtrans (Production)
MIDTRANS_SERVER_KEY=<your-server-key>
MIDTRANS_CLIENT_KEY=<your-client-key>
MIDTRANS_IS_PRODUCTION=True
MIDTRANS_MERCHANT_ID=<your-merchant-id>

# CORS
CORS_ORIGINS=https://royalsteakhouse.id,https://www.royalsteakhouse.id

# Admin Seed
ADMIN_EMAIL=admin@royalsteakhouse.com
ADMIN_PASSWORD=<strong-admin-password>
ADMIN_NAME=Super Admin
```

### Generating Secrets

```bash
# Secret key
openssl rand -hex 32

# JWT secret
openssl rand -hex 64
```

### Frontend Environment

Create `frontend/.env`:

```bash
VITE_API_BASE_URL=https://api.royalsteakhouse.id/api/v1
VITE_WS_URL=wss://api.royalsteakhouse.id
VITE_MIDTRANS_CLIENT_KEY=<your-client-key>
```

---

## 6. Backup Strategy

### Database Backups

```bash
#!/bin/bash
# /opt/scripts/backup-db.sh
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR=/opt/backups/mysql

mkdir -p $BACKUP_DIR

# Full dump
docker exec royal-steakhouse-mysql mysqldump \
  -u root -prootpassword \
  --single-transaction \
  --routines \
  --triggers \
  royal_steakhouse | gzip > $BACKUP_DIR/royal_steakhouse_$DATE.sql.gz

# Retain last 30 days
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

Schedule with cron:

```bash
# Daily at 2 AM
0 2 * * * /opt/scripts/backup-db.sh >> /var/log/royal-backup.log 2>&1
```

### Redis Backup

Redis persists data to `dump.rdb`. Copy it periodically:

```bash
docker exec royal-steakhouse-redis redis-cli BGSAVE
sleep 2
docker cp royal-steakhouse-redis:/data/dump.rdb /opt/backups/redis/dump_$(date +%Y%m%d).rdb
```

### Offsite Backup

Use `rclone`, `aws s3 sync`, or `gsutil` to push backups to cloud storage:

```bash
rclone sync /opt/backups remote:royal-steakhouse-backups
```

### Restore

```bash
# Restore MySQL
gunzip < backup.sql.gz | docker exec -i royal-steakhouse-mysql mysql -u root -prootpassword royal_steakhouse

# Restore Redis
docker cp dump.rdb royal-steakhouse-redis:/data/dump.rdb
docker restart royal-steakhouse-redis
```

---

## 7. Monitoring

### Health Check

The backend exposes a health endpoint:

```bash
curl http://localhost:8000/health
# {"status": "healthy", "service": "Royal Steakhouse", "version": "1.0.0"}
```

### Docker Health Checks

All infrastructure services have built-in health checks:

| Service | Check | Interval |
|---|---|---|
| MySQL | `mysqladmin ping` | 10s |
| Redis | `redis-cli ping` | 10s |
| RabbitMQ | `rabbitmq-diagnostics -q ping` | 10s |

### Application Monitoring

Monitor these endpoints and metrics:

| Check | Command | Expected |
|---|---|---|
| API health | `curl /health` | `200 OK` |
| API docs | `curl /docs` | `200 OK` |
| MySQL connection | `docker exec ... mysqladmin ping` | `mysqld is alive` |
| Redis connection | `docker exec ... redis-cli ping` | `PONG` |
| RabbitMQ connection | `docker exec ... rabbitmq-diagnostics ping` | `Ping succeeded` |
| WebSocket | Connect to `/ws/kitchen/1` | `connected` message |

### Log Locations

| Service | Location |
|---|---|
| Backend (Docker) | `docker compose logs backend` |
| Celery (Docker) | `docker compose logs celery-worker` |
| Backend (manual) | `/var/log/royal-steakhouse/access.log`, `error.log` |
| MySQL | `docker compose logs mysql` |
| Nginx | `/var/log/nginx/access.log`, `error.log` |

### Recommended Monitoring Stack

For production, consider:
- **Prometheus + Grafana** for metrics
- **Loki** or **ELK** for centralized logging
- **Uptime Kuma** or **Better Uptime** for health checks
- **Sentry** for error tracking (add `sentry-sdk[fastapi]` to requirements)

---

## 8. SSL / HTTPS Setup

### Nginx Reverse Proxy with Let's Encrypt

```bash
# Install
sudo apt install nginx certbot python3-certbot-nginx
```

Create `/etc/nginx/sites-available/royalsteakhouse`:

```nginx
# Frontend
server {
    listen 80;
    server_name royalsteakhouse.id www.royalsteakhouse.id;

    location / {
        root /opt/royal-steakhouse/frontend/dist;
        try_files $uri $uri/ /index.html;
    }
}

# Backend API
server {
    listen 80;
    server_name api.royalsteakhouse.id;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # WebSocket support
    location /ws/ {
        proxy_pass http://127.0.0.1:8000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_read_timeout 86400;
    }
}
```

```bash
# Enable site
sudo ln -s /etc/nginx/sites-available/royalsteakhouse /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Obtain SSL certificates
sudo certbot --nginx -d royalsteakhouse.id -d www.royalsteakhouse.id -d api.royalsteakhouse.id

# Auto-renewal (certbot sets this up automatically)
sudo certbot renew --dry-run
```

### WebSocket Over TLS

The Nginx config above handles WebSocket upgrade for `wss://` connections at the `/ws/` path. The `proxy_read_timeout 86400` keeps long-lived WebSocket connections open.

---

## 9. Scaling Considerations

### Horizontal Scaling

```mermaid
graph TB
    LB[Load Balancer] --> BE1[Backend Instance 1]
    LB --> BE2[Backend Instance 2]
    LB --> BE3[Backend Instance 3]
    BE1 & BE2 & BE3 --> MYSQL[(MySQL Primary)]
    BE1 & BE2 & BE3 --> REDIS[(Redis)]
    BE1 & BE2 & BE3 --> RABBIT[(RabbitMQ)]
    CELERY1[Celery Worker 1] & CELERY2[Celery Worker 2] --> RABBIT
```

### WebSocket Scaling

WebSocket connections are held in-memory per backend instance. For multi-instance deployments, use **Redis Pub/Sub** as a broadcast layer:

1. When an order status changes, publish to a Redis channel.
2. Each backend instance subscribes and forwards to its connected WebSocket clients.

### Database Scaling

- **Read replicas**: Route read-heavy analytics queries to replicas.
- **Connection pool**: Currently set to 20 connections + 10 overflow per backend instance. Adjust based on worker count.

### Caching

Use Redis to cache:
- Menu categories and items (cache-aside, TTL 5 min)
- Analytics dashboards (TTL 1-5 min)
- Reservation availability (TTL 30s)

### When to Scale

| Metric | Threshold | Action |
|---|---|---|
| API response time p95 | > 500ms | Add backend instance |
| MySQL connections | > 80% pool | Increase pool or add read replica |
| Order throughput | > 100/min sustained | Add backend + Celery workers |
| WebSocket connections | > 1000/instance | Add backend behind sticky LB |

---

## 10. Security Checklist

### Authentication & Authorization

- [x] JWT-based authentication with access + refresh tokens
- [x] Role-based access control (customer, kitchen_staff, admin)
- [x] Admin-only endpoints protected by `get_admin_user` dependency
- [x] Staff endpoints protected by `get_kitchen_or_admin_user` dependency
- [x] Password hashing (bcrypt via auth service)
- [ ] Rate limiting on auth endpoints (recommend: `slowapi` or Nginx)
- [ ] Account lockout after N failed login attempts

### Input Validation

- [x] Pydantic schemas validate all request bodies
- [x] SQLAlchemy parameterized queries (no SQL injection)
- [x] Field length limits on all string columns
- [ ] File upload validation (if image uploads are added)

### Infrastructure

- [x] Docker containers run with `no-new-privileges` security option
- [ ] Non-root user in Docker containers
- [ ] Network segmentation (internal network for DB/Redis/RabbitMQ)
- [ ] Firewall rules: only 80/443 exposed publicly
- [ ] Disable MySQL root remote access in production
- [ ] Change default RabbitMQ credentials

### CORS

- [x] CORS origins configured via environment variable
- [ ] Production: restrict to exact domain (no wildcards)

### Secrets Management

- [ ] Use Docker secrets or HashiCorp Vault instead of `.env` files
- [ ] Rotate JWT secrets periodically
- [ ] Rotate Midtrans keys per Midtrans policy
- [ ] Never commit `.env` files to git

### Recommended Additions

- [ ] HTTP security headers (HSTS, X-Frame-Options, CSP) via Nginx
- [ ] Request rate limiting (Nginx `limit_req` or `slowapi`)
- [ ] API request logging with audit trail
- [ ] OWASP dependency scanning (`pip-audit`, `npm audit`)
- [ ] Automated vulnerability scanning (Trivy for Docker images)

---

## 11. Troubleshooting

### Backend Won't Start

**Check MySQL connection:**
```bash
docker compose logs mysql
docker exec royal-steakhouse-mysql mysqladmin ping -u royal_user -proyal_password
```

**Check environment variables:**
```bash
docker compose exec backend env | grep DB_
```

**Check Python dependencies:**
```bash
docker compose exec backend pip list | grep -i sqlalchemy
```

### WebSocket Connections Dropping

1. Check Nginx `proxy_read_timeout` (should be high, e.g., 86400).
2. Check if a load balancer has idle timeout settings.
3. The client should send periodic `ping` messages.

### Celery Worker Not Processing Tasks

```bash
# Check worker is running
docker compose logs celery-worker

# Check RabbitMQ queue
docker exec royal-steakhouse-rabbitmq rabbitmqctl list_queues

# Check RabbitMQ management UI
# http://localhost:15672 (guest/guest in development)
```

### Database Connection Pool Exhausted

Symptoms: `TimeoutError` or `QueuePool limit reached`.

```bash
# Check current connections
docker exec royal-steakhouse-mysql mysql -u root -prootpassword -e "SHOW PROCESSLIST;"

# Increase pool in database.py
# pool_size=30, max_overflow=20
```

### High Memory Usage

1. Check Redis memory: `docker exec royal-steakhouse-redis redis-cli INFO memory`
2. Check MySQL buffer pool: `SHOW VARIABLES LIKE 'innodb_buffer_pool_size';`
3. Check for WebSocket connection leaks in `kitchen_ws_manager`.

### Frontend Build Errors

```bash
cd frontend
rm -rf node_modules
npm install
npm run build
```

Ensure `VITE_API_BASE_URL` is set correctly in the build environment.

### Payment Webhook Not Received

1. Verify the Midtrans webhook URL is configured in the Midtrans dashboard.
2. The webhook endpoint is `POST /api/v1/orders/payment/notification`.
3. Ensure the endpoint is publicly accessible (not behind auth).
4. Check backend logs for incoming webhook requests.
