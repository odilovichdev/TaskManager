.PHONY: setup build up up-d dev dev-d down restart \
        logs logs-b logs-f shell-b shell-f \
        migrate seed studio create-superuser \
        build-prod up-prod down-prod clean clean-containers

COMPOSE_DEV  = docker compose -f docker-compose.dev.yml
COMPOSE_PROD = docker compose -f docker-compose.yml

# ─────────────────────────────────────────────
#  FIRST-TIME SETUP
#  Yangi mashinada hammasi bitta buyruqda:
#    make setup
# ─────────────────────────────────────────────
setup:
	@echo ">>> [1/4] Building images..."
	$(COMPOSE_DEV) build
	@echo ">>> [2/4] Starting services (background)..."
	$(COMPOSE_DEV) up -d
	@echo ">>> [3/4] Waiting for postgres (10s)..."
	@sleep 10
	@echo ">>> [3/4] Running database migrations..."
	$(COMPOSE_DEV) exec -T backend npx prisma db push
	@echo ">>> [4/4] Seeding database..."
	$(COMPOSE_DEV) exec -T backend npm run prisma:seed
	@echo ""
	@echo "======================================="
	@echo "  Setup complete!"
	@echo "  Frontend : http://localhost:5173"
	@echo "  Backend  : http://localhost:3000/api"
	@echo "  Login    : admin@taskflow.com"
	@echo "  Password : Admin@123"
	@echo "======================================="

# ─────────────────────────────────────────────
#  DEV — BUILD va UP alohida
# ─────────────────────────────────────────────

# Faqat imagelarni build qilish (ishga tushirmaydi)
build:
	$(COMPOSE_DEV) build

# Faqat containerlarni ishga tushirish (build qilmaydi)
up:
	$(COMPOSE_DEV) up

# Background da ishga tushirish
up-d:
	$(COMPOSE_DEV) up -d

# Build + foreground
dev:
	$(COMPOSE_DEV) up --build

# Build + background
dev-d:
	$(COMPOSE_DEV) up --build -d

# Containerlarni to'xtatish
down:
	$(COMPOSE_DEV) down

# Restart (Windows da hot-reload ishlamasa foydalaning)
restart:
	$(COMPOSE_DEV) restart

restart-b:
	$(COMPOSE_DEV) restart backend

restart-f:
	$(COMPOSE_DEV) restart frontend

# ─────────────────────────────────────────────
#  LOGS
# ─────────────────────────────────────────────
logs:
	$(COMPOSE_DEV) logs -f

logs-b:
	$(COMPOSE_DEV) logs -f backend

logs-f:
	$(COMPOSE_DEV) logs -f frontend

# ─────────────────────────────────────────────
#  SHELL
# ─────────────────────────────────────────────
shell-b:
	$(COMPOSE_DEV) exec backend sh

shell-f:
	$(COMPOSE_DEV) exec frontend sh

# ─────────────────────────────────────────────
#  DATABASE
# ─────────────────────────────────────────────
migrate:
	$(COMPOSE_DEV) exec -T backend npx prisma db push

seed:
	$(COMPOSE_DEV) exec -T backend npm run prisma:seed

studio:
	$(COMPOSE_DEV) exec backend npx prisma studio --browser none --port 5555

# ─────────────────────────────────────────────
#  CREATE SUPERUSER
#  Usage:
#    make create-superuser EMAIL="admin@example.com" PASS="strong123"
#
#  Behavior:
#    - Picks the first organization (creates one if none exists)
#    - Ensures an Admin role with all permissions
#    - Creates the user, or upgrades an existing one to Admin
# ─────────────────────────────────────────────
create-superuser:
ifndef EMAIL
	$(error EMAIL is required. Usage: make create-superuser EMAIL="admin@example.com" PASS="strong123")
endif
ifndef PASS
	$(error PASS is required. Usage: make create-superuser EMAIL="admin@example.com" PASS="strong123")
endif
	$(COMPOSE_DEV) exec -T -e EMAIL="$(EMAIL)" -e PASS="$(PASS)" backend \
		npx ts-node prisma/create-superuser.ts

# ─────────────────────────────────────────────
#  PRODUCTION
# ─────────────────────────────────────────────
build-prod:
	$(COMPOSE_PROD) build

up-prod:
	$(COMPOSE_PROD) up -d

down-prod:
	$(COMPOSE_PROD) down

# ─────────────────────────────────────────────
#  CLEAN
# ─────────────────────────────────────────────

# Hamma container + volume lar (ehtiyot bo'l!)
clean:
	$(COMPOSE_DEV) down -v
	docker system prune -f

# Faqat containerlar (volume saqlanadi)
clean-containers:
	$(COMPOSE_DEV) down
	docker system prune -f
