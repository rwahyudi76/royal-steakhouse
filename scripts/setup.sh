#!/bin/bash
set -e

echo "========================================="
echo "  Royal Steakhouse - Setup Script"
echo "========================================="
echo ""

PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
BACKEND_DIR="$PROJECT_DIR/backend"

# Check Docker
if ! command -v docker &> /dev/null; then
    echo "ERROR: Docker is not installed. Please install Docker first."
    exit 1
fi

if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "ERROR: Docker Compose is not installed."
    exit 1
fi

# Copy .env if not exists
if [ ! -f "$BACKEND_DIR/.env" ]; then
    echo "Creating .env from .env.example..."
    cp "$BACKEND_DIR/.env.example" "$BACKEND_DIR/.env"
    echo "  -> Created. Edit backend/.env if needed."
else
    echo ".env already exists, skipping."
fi

# Start Docker services
echo ""
echo "Starting Docker services (MySQL, Redis, RabbitMQ)..."
cd "$PROJECT_DIR"
docker compose up -d mysql redis rabbitmq

echo "Waiting for MySQL to be ready..."
for i in $(seq 1 30); do
    if docker compose exec mysql mysqladmin ping -h localhost -u root -prootpassword --silent 2>/dev/null; then
        echo "  MySQL is ready!"
        break
    fi
    if [ $i -eq 30 ]; then
        echo "  ERROR: MySQL did not start in time."
        exit 1
    fi
    sleep 2
done

# Create Python virtual environment
echo ""
echo "Setting up Python virtual environment..."
cd "$BACKEND_DIR"
if [ ! -d "venv" ]; then
    python3 -m venv venv
fi
source venv/bin/activate

echo "Installing dependencies..."
pip install -r requirements.txt --quiet

# Run migrations
echo ""
echo "Running database migrations..."
cd "$BACKEND_DIR"
alembic upgrade head

# Seed data
echo ""
echo "Seeding database..."
cd "$PROJECT_DIR"
PYTHONPATH="$BACKEND_DIR" python scripts/seed_data.py

echo ""
echo "========================================="
echo "  Setup complete!"
echo "========================================="
echo ""
echo "To start the backend:"
echo "  cd backend && source venv/bin/activate"
echo "  uvicorn app.main:app --reload --host 0.0.0.0 --port 8000"
echo ""
echo "To start Celery worker:"
echo "  cd backend && celery -A workers.tasks worker --loglevel=info"
echo ""
echo "API docs: http://localhost:8000/docs"
echo "Health:   http://localhost:8000/health"
echo ""
