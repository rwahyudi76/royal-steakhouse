# royal-steakhouse

> A python-based web application with REST API and Next.js frontend.

---

## Daftar Isi

- [Prerequisites](#prerequisites)
- [Quick Start](#quick-start)
- [Environment Variables](#environment-variables)
- [Running in Development](#running-in-development)
- [Running Tests](#running-tests)
- [Deployment](#deployment)
- [Architecture Overview](#architecture-overview)
- [Contributing](#contributing)
- [License](#license)

---

## Prasyarat

| Tool | Minimum Versi | Install |
|---|---|---|
| Docker | 24.x | https://docs.docker.com/get-docker/ |
| Docker Compose | 2.x | Included with Docker Desktop |
| Python | 3.11+ | https://python.org/ |
| Make | 4.x | `brew install make` (macOS) |

---

## Mulai Cepat

```bash
# 1. Clone the repository
git clone git@gitlab.com:devcraft/royal-steakhouse.git
cd royal-steakhouse

# 2. Copy environment template
cp .env.example .env

# 3. Edit .env with your values (see Environment Variables below)
# vim .env

# 4. Start all services
make up

# 5. Run database migrations
make migrate

# 6. (Optional) Seed sample data
make seed

# 7. Open the application
open http://localhost:3000
```

---

## Variabel Lingkungan

| Variable | Wajib | Contoh | Deskripsi |
|---|---|---|---|

| `DB_HOST` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `DB_NAME` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `DB_PASSWORD` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `DB_PORT` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `DB_USER` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `RABBITMQ_HOST` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `RABBITMQ_PORT` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `REDIS_HOST` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |

| `REDIS_PORT` | Ya | `[SEE docker-compose.yml]` | Configuration Nilai |


Copy `.env.example` to `.env` and fill in the Nilais. **Never commit `.env` to Versi control.**

---

## Running in Pengembangan

```bash
# Start all backing services (Postgres, Redis) in Docker
make dev-services

# Start the application in watch/hot-reload mode
make dev

# Application will be available at:
#   API:      http://localhost:4000
#   Frontend: http://localhost:3000
#   API docs: http://localhost:4000/swagger
```

---

## Menjalankan Pengujian

```bash
# Run all tests
make test

# Run tests with coverage report
make test-coverage

# Run a specific test file
npx jest src/users

# Lint
make lint
```

Coverage target: **80%** minimum. CI will fail below this threshold.

---

## Penerapan

See [docs/html/devops-manual.html](docs/html/devops-manual.html) for the full deployment guide.

```bash
# Build Docker image
make docker-build

# Push to registry
make docker-push

# Deploy to staging (auto-triggered on develop branch merge)
# Deploy to production (manual trigger in CI — requires approval)
```

CI/CD pipeline: `.gitlab-ci.yml` / `.github/workflows/ci.yml`
Stages: `lint → test → build → docker-build → docker-push → deploy-staging → deploy-prod`

---

## Arsitektur Gambaran Umum

```
graph LR
    Browser --> Frontend[Next.js :3000]
    Frontend --> API[PYTHON API :4000]
    API --> DB[(PostgreSQL :5432)]
    API --> Cache[(Redis :6379)]
```

Full diagrams: [docs/diagrams/architecture.mmd](docs/diagrams/architecture.mmd)

---

## Referensi API

Swagger UI available at: `http://localhost:4000/swagger`
Static HTML: [docs/html/api-docs.html](docs/html/api-docs.html)

---

## Kontribusi

1. Branch from `develop`: `git checkout -b feature/MMDD-description`
2. Write tests before code (TDD)
3. Ensure `make test` and `make lint` pass
4. Open a PR targeting `develop`
5. Request review from at least 1 team member

---

## Lisensi

MIT

---

*Documentation Dihasilkan oleh 0DOCS — 2026-04-26*
