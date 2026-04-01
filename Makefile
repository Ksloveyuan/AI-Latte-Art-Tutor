.PHONY: help dev build test clean logs shell stop restart scale-agent prod-test prod-test-detached prod-down health

# Default target
help:
	@echo "AI Tutor - Docker Development Commands"
	@echo ""
	@echo "Setup:"
	@echo "  make setup          - Copy .env.example to backend/.env.local (first time setup)"
	@echo ""
	@echo "Development:"
	@echo "  make dev            - Start all services in development mode"
	@echo "  make build          - Build all Docker images"
	@echo "  make stop           - Stop all running services"
	@echo "  make restart        - Restart all services"
	@echo "  make clean          - Stop and remove containers, networks, and volumes"
	@echo ""
	@echo "Scaling:"
	@echo "  make scale-agent n=5    - Scale agent to 5 replicas (50 concurrent sessions)"
	@echo "                            Default: 1 agent = 10 sessions"
	@echo "  make prod-test          - Test production setup (3 agents, 2 servers, nginx LB)"
	@echo "  make prod-test-detached - Same, but runs in background"
	@echo "  make prod-down          - Stop production environment"
	@echo ""
	@echo "Testing:"
	@echo "  make test           - Run all tests"
	@echo "  make test-agent     - Run agent tests only"
	@echo "  make test-server    - Run token server tests only"
	@echo ""
	@echo "Debugging:"
	@echo "  make logs           - View logs from all services"
	@echo "  make logs-agent     - View agent logs"
	@echo "  make logs-server    - View token server logs"
	@echo "  make logs-frontend  - View frontend logs"
	@echo "  make shell-agent    - Open shell in agent container"
	@echo "  make shell-server   - Open shell in token server container"
	@echo "  make shell-frontend - Open shell in frontend container"
	@echo "  make health         - Check health of all services"
	@echo ""

# Setup
setup:
	@if [ ! -f backend/.env.local ]; then \
		cp .env.example backend/.env.local; \
		echo "✅ Created backend/.env.local from .env.example"; \
		echo "⚠️  Please edit backend/.env.local and add your LiveKit credentials"; \
	else \
		echo "⚠️  backend/.env.local already exists, skipping..."; \
	fi

# Development
dev:
	@echo "🚀 Starting all services in development mode..."
	docker-compose up --build

dev-detached:
	@echo "🚀 Starting all services in background..."
	docker-compose up --build -d

build:
	@echo "🔨 Building all Docker images..."
	docker-compose build

stop:
	@echo "🛑 Stopping all services..."
	docker-compose down

restart:
	@echo "🔄 Restarting all services..."
	docker-compose restart

clean:
	@echo "🧹 Cleaning up containers, networks, and volumes..."
	docker-compose down -v
	@echo "🧹 Removing dangling images..."
	docker system prune -f

# Testing
test:
	@echo "🧪 Running all tests..."
	@$(MAKE) test-agent
	@$(MAKE) test-server

test-agent:
	@echo "🧪 Running agent tests..."
	docker-compose run --rm agent pnpm test

test-server:
	@echo "🧪 Running token server tests..."
	docker-compose run --rm token-server pnpm test

prod-test:
	@echo "🚀 Starting production-like environment (multi-replica)..."
	@echo "   - 3 agent replicas (30 concurrent sessions)"
	@echo "   - 2 token server replicas (load balanced)"
	@echo "   - 1 nginx load balancer"
	@echo "   - Production builds (no hot reload)"
	@echo ""
	@echo "Access at: http://localhost:8080"
	docker-compose -f docker-compose.prod.yml up --build

prod-test-detached:
	@echo "🚀 Starting production-like environment in background..."
	docker-compose -f docker-compose.prod.yml up --build -d
	@echo "✅ Production environment running:"
	@echo "   Frontend: http://localhost:8080"
	@echo "   API: http://localhost:3000"
	@echo "   Logs: docker-compose -f docker-compose.prod.yml logs -f"

prod-down:
	@echo "🛑 Stopping production environment..."
	docker-compose -f docker-compose.prod.yml down

scale-agent:
	@echo "📈 Scaling agent service to $(n) replicas..."
	@echo "   Total capacity: $(shell expr $(n) \* 10) concurrent sessions (10 per agent)"
	docker-compose up --scale agent=$(n) -d
	@echo "✅ Scaled to $(n) agents. Run 'make health' to verify."

# Debugging
logs:
	@echo "📋 Viewing logs from all services..."
	docker-compose logs -f

logs-agent:
	@echo "📋 Viewing agent logs..."
	docker-compose logs -f agent

logs-server:
	@echo "📋 Viewing token server logs..."
	docker-compose logs -f token-server

logs-frontend:
	@echo "📋 Viewing frontend logs..."
	docker-compose logs -f frontend

shell-agent:
	@echo "🐚 Opening shell in agent container..."
	docker-compose exec agent sh

shell-server:
	@echo "🐚 Opening shell in token server container..."
	docker-compose exec token-server sh

shell-frontend:
	@echo "🐚 Opening shell in frontend container..."
	docker-compose exec frontend sh

health:
	@echo "🏥 Checking health of all services..."
	@echo "\n📊 Token Server:"
	@curl -s http://localhost:3000/health | jq '.' || echo "❌ Token server is down"
	@echo "\n📊 Frontend:"
	@curl -s -o /dev/null -w "%{http_code}" http://localhost:5173 | grep -q "200" && echo "✅ Frontend is up" || echo "❌ Frontend is down"
	@echo "\n📊 Docker containers:"
	@docker-compose ps
