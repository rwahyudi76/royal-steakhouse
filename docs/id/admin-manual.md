# Royal Steakhouse - Panduan Admin / DevOps

Panduan lengkap untuk deploy, operasi, dan pemeliharaan platform Royal Steakhouse.

---

## Daftar Isi

1. [Persyaratan Server](#1-persyaratan-server)
2. [Deployment Docker](#2-deployment-docker)
3. [Deployment Manual](#3-deployment-manual)
4. [Setup Database dan Migrasi](#4-setup-database-dan-migrasi)
5. [Konfigurasi Environment](#5-konfigurasi-environment)
6. [Strategi Backup](#6-strategi-backup)
7. [Monitoring](#7-monitoring)
8. [Setup SSL / HTTPS](#8-setup-ssl--https)
9. [Pertimbangan Scaling](#9-pertimbangan-scaling)
10. [Checklist Keamanan](#10-checklist-keamanan)
11. [Pemecahan Masalah](#11-pemecahan-masalah)

---

## 1. Persyaratan Server

### Minimum (Server Tunggal)

| Sumber Daya | Spesifikasi |
|---|---|
| CPU | 2 vCPU |
| RAM | 4 GB |
| Penyimpanan | 40 GB SSD |
| OS | Ubuntu 22.04 LTS / Debian 12 |
| Docker | 24.0+ |
| Docker Compose | v2.20+ |

### Direkomendasikan (Produksi)

| Sumber Daya | Spesifikasi |
|---|---|
| CPU | 4 vCPU |
| RAM | 8 GB |
| Penyimpanan | 100 GB SSD |
| Jaringan | 100 Mbps+ |
| OS | Ubuntu 22.04 LTS |

### Dependensi Software (instalasi manual)

| Software | Versi |
|---|---|
| Python | 3.11+ |
| Node.js | 18+ |
| MySQL | 8.0 |
| Redis | 7.x |
| RabbitMQ | 3.x |
| Nginx | 1.24+ (reverse proxy) |

---

## 2. Deployment Docker

### Gambaran Arsitektur

```mermaid
graph LR
    NGINX[Nginx Reverse Proxy :443] --> FE[Frontend Statis :80]
    NGINX --> BE[Backend API :8000]
    BE --> MYSQL[(MySQL :3306)]
    BE --> REDIS[(Redis :6379)]
    BE --> RABBIT[(RabbitMQ :5672)]
    CELERY[Celery Worker] --> RABBIT
    CELERY --> MYSQL
```

### Langkah Deployment

```bash
# 1. Clone repository
git clone <repo-url> /opt/royal-steakhouse
cd /opt/royal-steakhouse

# 2. Buat file environment
cp backend/.env.example backend/.env
# Edit backend/.env dengan nilai produksi (lihat Bagian 5)

# 3. Build dan jalankan
docker compose up -d --build

# 4. Verifikasi semua service sehat
docker compose ps
docker compose logs --tail=50

# 5. Build frontend untuk produksi
cd frontend
npm install && npm run build
# Sajikan dist/ dengan Nginx (lihat Bagian 8)
```

### Port Service

| Service | Nama Container | Port |
|---|---|---|
| MySQL | royal-steakhouse-mysql | 3306 |
| Redis | royal-steakhouse-redis | 6379 |
| RabbitMQ (AMQP) | royal-steakhouse-rabbitmq | 5672 |
| RabbitMQ (Management) | royal-steakhouse-rabbitmq | 15672 |
| Backend API | royal-steakhouse-backend | 8000 |
| Celery Worker | royal-steakhouse-celery | (tanpa port) |

### Perintah Docker Compose

```bash
# Jalankan semua service
docker compose up -d

# Hentikan semua service
docker compose down

# Lihat log
docker compose logs -f backend
docker compose logs -f celery-worker

# Restart satu service
docker compose restart backend

# Rebuild setelah perubahan kode
docker compose up -d --build backend

# Cek kesehatan
docker compose ps
```

### Persistensi Volume

Volume Docker menyimpan data persisten:

| Volume | Tujuan |
|---|---|
| `mysql_data` | File database MySQL |
| `redis_data` | Persistensi Redis (RDB/AOF) |
| `rabbitmq_data` | Antrian dan state RabbitMQ |

Untuk backup volume:

```bash
# Dump MySQL
docker exec royal-steakhouse-mysql mysqldump -u root -prootpassword royal_steakhouse > backup.sql

# Redis
docker exec royal-steakhouse-redis redis-cli BGSAVE
docker cp royal-steakhouse-redis:/data/dump.rdb ./redis-backup.rdb
```

---

## 3. Deployment Manual

### Backend

```bash
cd /opt/royal-steakhouse/backend

# Buat virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependensi
pip install -r requirements.txt

# Konfigurasi environment
cp .env.example .env
# Edit .env dengan nilai produksi

# Jalankan dengan Gunicorn + Uvicorn workers (produksi)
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

# Install dan build
npm install
VITE_API_BASE_URL=https://api.royalsteakhouse.id/api/v1 npm run build

# Output: direktori dist/
# Sajikan dengan Nginx (lihat Bagian 8)
```

### Celery Worker

```bash
cd /opt/royal-steakhouse/backend
source venv/bin/activate

celery -A workers.tasks worker --loglevel=info --concurrency=4
```

### File Service Systemd

Buat `/etc/systemd/system/royal-steakhouse-api.service`:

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

Buat `/etc/systemd/system/royal-steakhouse-celery.service`:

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

## 4. Setup Database dan Migrasi

### Setup Awal

Aplikasi menggunakan SQLAlchemy 2.0 dengan MySQL async (driver `aiomysql`). Tabel didefinisikan sebagai model ORM di `backend/app/models/`.

```bash
# Buat database secara manual jika tidak menggunakan Docker
mysql -u root -p
```

```sql
CREATE DATABASE royal_steakhouse CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER 'royal_user'@'%' IDENTIFIED BY 'kata_sandi_kuat_anda';
GRANT ALL PRIVILEGES ON royal_steakhouse.* TO 'royal_user'@'%';
FLUSH PRIVILEGES;
```

### Tabel

Tabel berikut dibuat oleh ORM:

| Tabel | Tujuan |
|---|---|
| `users` | Akun pengguna (customer, kitchen_staff, admin) |
| `franchises` | Lokasi franchise restoran |
| `tables` | Meja fisik per franchise |
| `menu_categories` | Pengelompokan kategori menu |
| `menu_items` | Item menu individual |
| `orders` | Pesanan pelanggan |
| `order_items` | Item dalam pesanan |
| `reviews` | Ulasan pelanggan |
| `reservations` | Reservasi meja |
| `vouchers` | Kode voucher diskon |
| `stock_items` | Inventaris per franchise |

### Connection Pool

Backend mengkonfigurasi connection pool di `database.py`:

| Parameter | Nilai |
|---|---|
| `pool_size` | 20 |
| `max_overflow` | 10 |
| `pool_pre_ping` | True |
| `pool_recycle` | 3600 detik |

### Konfigurasi MySQL

Container Docker menggunakan flag berikut:
- `default-authentication-plugin=mysql_native_password`
- `character-set-server=utf8mb4`
- `collation-server=utf8mb4_unicode_ci`

---

## 5. Konfigurasi Environment

### Template .env Produksi

```bash
# Aplikasi
APP_NAME=Royal Steakhouse
APP_ENV=production
DEBUG=False
SECRET_KEY=<generate-dengan-openssl-rand-hex-32>
API_PREFIX=/api/v1

# Database
DB_HOST=mysql              # atau host MySQL Anda
DB_PORT=3306
DB_USER=royal_user
DB_PASSWORD=<kata-sandi-kuat>
DB_NAME=royal_steakhouse

# Redis
REDIS_HOST=redis           # atau host Redis Anda
REDIS_PORT=6379
REDIS_DB=0

# RabbitMQ
RABBITMQ_HOST=rabbitmq     # atau host RabbitMQ Anda
RABBITMQ_PORT=5672
RABBITMQ_USER=royal_mq
RABBITMQ_PASSWORD=<kata-sandi-kuat>

# JWT
JWT_SECRET_KEY=<generate-dengan-openssl-rand-hex-64>
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=60
JWT_REFRESH_TOKEN_EXPIRE_DAYS=7

# Midtrans (Produksi)
MIDTRANS_SERVER_KEY=<server-key-anda>
MIDTRANS_CLIENT_KEY=<client-key-anda>
MIDTRANS_IS_PRODUCTION=True
MIDTRANS_MERCHANT_ID=<merchant-id-anda>

# CORS
CORS_ORIGINS=https://royalsteakhouse.id,https://www.royalsteakhouse.id

# Admin Seed
ADMIN_EMAIL=admin@royalsteakhouse.com
ADMIN_PASSWORD=<kata-sandi-admin-kuat>
ADMIN_NAME=Super Admin
```

### Membuat Secret

```bash
# Secret key
openssl rand -hex 32

# JWT secret
openssl rand -hex 64
```

### Environment Frontend

Buat `frontend/.env`:

```bash
VITE_API_BASE_URL=https://api.royalsteakhouse.id/api/v1
VITE_WS_URL=wss://api.royalsteakhouse.id
VITE_MIDTRANS_CLIENT_KEY=<client-key-anda>
```

---

## 6. Strategi Backup

### Backup Database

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

# Simpan 30 hari terakhir
find $BACKUP_DIR -name "*.sql.gz" -mtime +30 -delete
```

Jadwalkan dengan cron:

```bash
# Harian jam 2 pagi
0 2 * * * /opt/scripts/backup-db.sh >> /var/log/royal-backup.log 2>&1
```

### Backup Redis

Redis menyimpan data ke `dump.rdb`. Salin secara berkala:

```bash
docker exec royal-steakhouse-redis redis-cli BGSAVE
sleep 2
docker cp royal-steakhouse-redis:/data/dump.rdb /opt/backups/redis/dump_$(date +%Y%m%d).rdb
```

### Backup Offsite

Gunakan `rclone`, `aws s3 sync`, atau `gsutil` untuk mengirim backup ke cloud storage:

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

Backend menyediakan endpoint health:

```bash
curl http://localhost:8000/health
# {"status": "healthy", "service": "Royal Steakhouse", "version": "1.0.0"}
```

### Health Check Docker

Semua service infrastruktur memiliki health check bawaan:

| Service | Pengecekan | Interval |
|---|---|---|
| MySQL | `mysqladmin ping` | 10 detik |
| Redis | `redis-cli ping` | 10 detik |
| RabbitMQ | `rabbitmq-diagnostics -q ping` | 10 detik |

### Monitoring Aplikasi

Monitor endpoint dan metrik berikut:

| Pengecekan | Perintah | Yang Diharapkan |
|---|---|---|
| Kesehatan API | `curl /health` | `200 OK` |
| Dokumentasi API | `curl /docs` | `200 OK` |
| Koneksi MySQL | `docker exec ... mysqladmin ping` | `mysqld is alive` |
| Koneksi Redis | `docker exec ... redis-cli ping` | `PONG` |
| Koneksi RabbitMQ | `docker exec ... rabbitmq-diagnostics ping` | `Ping succeeded` |
| WebSocket | Koneksi ke `/ws/kitchen/1` | Pesan `connected` |

### Lokasi Log

| Service | Lokasi |
|---|---|
| Backend (Docker) | `docker compose logs backend` |
| Celery (Docker) | `docker compose logs celery-worker` |
| Backend (manual) | `/var/log/royal-steakhouse/access.log`, `error.log` |
| MySQL | `docker compose logs mysql` |
| Nginx | `/var/log/nginx/access.log`, `error.log` |

### Stack Monitoring yang Direkomendasikan

Untuk produksi, pertimbangkan:
- **Prometheus + Grafana** untuk metrik
- **Loki** atau **ELK** untuk logging terpusat
- **Uptime Kuma** atau **Better Uptime** untuk health check
- **Sentry** untuk pelacakan error (tambahkan `sentry-sdk[fastapi]` ke requirements)

---

## 8. Setup SSL / HTTPS

### Nginx Reverse Proxy dengan Let's Encrypt

```bash
# Install
sudo apt install nginx certbot python3-certbot-nginx
```

Buat `/etc/nginx/sites-available/royalsteakhouse`:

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

    # Dukungan WebSocket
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
# Aktifkan site
sudo ln -s /etc/nginx/sites-available/royalsteakhouse /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx

# Dapatkan sertifikat SSL
sudo certbot --nginx -d royalsteakhouse.id -d www.royalsteakhouse.id -d api.royalsteakhouse.id

# Perpanjangan otomatis (certbot mengatur ini secara otomatis)
sudo certbot renew --dry-run
```

### WebSocket Melalui TLS

Konfigurasi Nginx di atas menangani upgrade WebSocket untuk koneksi `wss://` di path `/ws/`. `proxy_read_timeout 86400` menjaga koneksi WebSocket yang berumur panjang tetap terbuka.

---

## 9. Pertimbangan Scaling

### Scaling Horizontal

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

### Scaling WebSocket

Koneksi WebSocket disimpan di memory per instance backend. Untuk deployment multi-instance, gunakan **Redis Pub/Sub** sebagai layer broadcast:

1. Saat status pesanan berubah, publish ke channel Redis.
2. Setiap instance backend subscribe dan meneruskan ke klien WebSocket yang terhubung.

### Scaling Database

- **Read replica**: Arahkan query analitik yang berat baca ke replica.
- **Connection pool**: Saat ini diatur ke 20 koneksi + 10 overflow per instance backend. Sesuaikan berdasarkan jumlah worker.

### Caching

Gunakan Redis untuk meng-cache:
- Kategori dan item menu (cache-aside, TTL 5 menit)
- Dashboard analitik (TTL 1-5 menit)
- Ketersediaan reservasi (TTL 30 detik)

### Kapan Perlu Scaling

| Metrik | Ambang Batas | Aksi |
|---|---|---|
| Waktu respons API p95 | > 500ms | Tambah instance backend |
| Koneksi MySQL | > 80% pool | Tingkatkan pool atau tambah read replica |
| Throughput pesanan | > 100/menit berkelanjutan | Tambah backend + Celery worker |
| Koneksi WebSocket | > 1000/instance | Tambah backend di belakang sticky LB |

---

## 10. Checklist Keamanan

### Autentikasi & Otorisasi

- [x] Autentikasi berbasis JWT dengan token akses + refresh
- [x] Kontrol akses berbasis peran (customer, kitchen_staff, admin)
- [x] Endpoint khusus admin dilindungi oleh dependensi `get_admin_user`
- [x] Endpoint staf dilindungi oleh dependensi `get_kitchen_or_admin_user`
- [x] Hashing kata sandi (bcrypt melalui auth service)
- [ ] Rate limiting pada endpoint autentikasi (rekomendasikan: `slowapi` atau Nginx)
- [ ] Penguncian akun setelah N percobaan login gagal

### Validasi Input

- [x] Skema Pydantic memvalidasi semua request body
- [x] Query terparameterisasi SQLAlchemy (tidak ada SQL injection)
- [x] Batas panjang field pada semua kolom string
- [ ] Validasi upload file (jika upload gambar ditambahkan)

### Infrastruktur

- [x] Container Docker berjalan dengan opsi keamanan `no-new-privileges`
- [ ] Pengguna non-root di container Docker
- [ ] Segmentasi jaringan (jaringan internal untuk DB/Redis/RabbitMQ)
- [ ] Aturan firewall: hanya 80/443 yang terekspos publik
- [ ] Nonaktifkan akses remote root MySQL di produksi
- [ ] Ubah kredensial default RabbitMQ

### CORS

- [x] Origin CORS dikonfigurasi melalui variabel environment
- [ ] Produksi: batasi ke domain yang tepat (tanpa wildcard)

### Manajemen Secret

- [ ] Gunakan Docker secrets atau HashiCorp Vault alih-alih file `.env`
- [ ] Rotasi secret JWT secara berkala
- [ ] Rotasi key Midtrans sesuai kebijakan Midtrans
- [ ] Jangan pernah commit file `.env` ke git

### Penambahan yang Direkomendasikan

- [ ] Header keamanan HTTP (HSTS, X-Frame-Options, CSP) melalui Nginx
- [ ] Rate limiting request (Nginx `limit_req` atau `slowapi`)
- [ ] Logging request API dengan audit trail
- [ ] Scanning dependensi OWASP (`pip-audit`, `npm audit`)
- [ ] Scanning kerentanan otomatis (Trivy untuk image Docker)

---

## 11. Pemecahan Masalah

### Backend Tidak Bisa Start

**Cek koneksi MySQL:**
```bash
docker compose logs mysql
docker exec royal-steakhouse-mysql mysqladmin ping -u royal_user -proyal_password
```

**Cek variabel environment:**
```bash
docker compose exec backend env | grep DB_
```

**Cek dependensi Python:**
```bash
docker compose exec backend pip list | grep -i sqlalchemy
```

### Koneksi WebSocket Terputus

1. Cek `proxy_read_timeout` Nginx (harus tinggi, contoh: 86400).
2. Cek apakah load balancer memiliki pengaturan idle timeout.
3. Klien harus mengirim pesan `ping` secara berkala.

### Celery Worker Tidak Memproses Tugas

```bash
# Cek worker berjalan
docker compose logs celery-worker

# Cek antrian RabbitMQ
docker exec royal-steakhouse-rabbitmq rabbitmqctl list_queues

# Cek UI manajemen RabbitMQ
# http://localhost:15672 (guest/guest di development)
```

### Connection Pool Database Habis

Gejala: `TimeoutError` atau `QueuePool limit reached`.

```bash
# Cek koneksi saat ini
docker exec royal-steakhouse-mysql mysql -u root -prootpassword -e "SHOW PROCESSLIST;"

# Tingkatkan pool di database.py
# pool_size=30, max_overflow=20
```

### Penggunaan Memori Tinggi

1. Cek memori Redis: `docker exec royal-steakhouse-redis redis-cli INFO memory`
2. Cek buffer pool MySQL: `SHOW VARIABLES LIKE 'innodb_buffer_pool_size';`
3. Cek kebocoran koneksi WebSocket di `kitchen_ws_manager`.

### Error Build Frontend

```bash
cd frontend
rm -rf node_modules
npm install
npm run build
```

Pastikan `VITE_API_BASE_URL` diatur dengan benar di environment build.

### Webhook Pembayaran Tidak Diterima

1. Verifikasi URL webhook Midtrans dikonfigurasi di dashboard Midtrans.
2. Endpoint webhook adalah `POST /api/v1/orders/payment/notification`.
3. Pastikan endpoint dapat diakses publik (tidak di belakang autentikasi).
4. Cek log backend untuk request webhook yang masuk.
