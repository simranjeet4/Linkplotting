#!/bin/bash
set -e

echo "======================================================"
echo "  Softdeviser LinkPlotting — Production Deployment"
echo "======================================================"

# 1. Check Docker & Docker Compose
if ! command -v docker &> /dev/null; then
    echo "[!] Docker not found. Installing Docker..."
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    rm get-docker.sh
    echo "[✓] Docker installed successfully."
fi

# 2. Build and Launch Containers
echo "[+] Building and launching production containers..."
docker compose -f docker-compose.prod.yml down --remove-orphans || true
docker compose -f docker-compose.prod.yml build --no-cache
docker compose -f docker-compose.prod.yml up -d

echo "[+] Waiting for database to initialize..."
sleep 8

# 3. Apply Database Migrations
echo "[+] Applying database migrations..."
docker compose -f docker-compose.prod.yml exec -T backend npx prisma migrate deploy || true

echo "======================================================"
echo "  [✓] LinkPlotting is now LIVE in production!"
echo "  Web UI: http://$(curl -s ifconfig.me)"
echo "  API Endpoint: http://$(curl -s ifconfig.me)/api/v1/health"
echo "======================================================"
