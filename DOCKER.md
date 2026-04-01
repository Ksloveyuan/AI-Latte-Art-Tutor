# Docker Development Guide

## Quick Start

### Enable BuildKit (for faster builds)
```bash
# Export for current session
export DOCKER_BUILDKIT=1 COMPOSE_DOCKER_CLI_BUILD=1

# Or use the provided env file
source .env.docker
```

### Build and Start
```bash
# Build all services in parallel
docker compose build --parallel

# Start all services
docker compose up

# Or do both at once
docker compose up --build
```

## First Start Behavior

**Expected Timeline:**
- **Agent**: ~3 minutes (downloads LiveKit model files on first start)
- **Token Server**: ~2 minutes (verifies LiveKit connectivity)
- **Frontend**: Starts after token-server is healthy

**What's happening during first start:**
1. BuildKit caches pnpm packages (speeds up future builds)
2. Agent downloads turn-detector models (~100-200MB) to `/root/.cache`
3. Models are cached in `agent-cache` volume for subsequent starts

**Subsequent starts:** ~30-60 seconds (models already cached)

## Troubleshooting

### Agent fails with "File not found in cache"
This means the model download failed. To fix:

```bash
# Option 1: Clear the cache volume and restart
docker compose down -v
docker compose up

# Option 2: Manually download inside container
docker compose exec agent pnpm download-files

# Option 3: Check logs for network/download issues
docker compose logs agent | grep -i "download\|error"
```

### Slow builds
Make sure BuildKit is enabled:
```bash
# Check if enabled
docker buildx version

# Enable if missing
export DOCKER_BUILDKIT=1
```

### Health check failures
Check service logs:
```bash
docker compose logs token-server
docker compose logs agent
```

Common causes:
- **Token Server**: Missing LiveKit credentials or invalid URL in `backend/.env.local`
  - Requires: `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET`
  - Check logs for "LiveKit health check failed"
- **Agent**: Model files failed to download (network issues)
- First start taking longer than expected (normal)
- Port conflicts (3000, 5173 already in use)

### Token Server won't become healthy
The token server now requires LiveKit connectivity to pass health checks:

```bash
# Check if LiveKit credentials are set
docker compose exec token-server printenv | grep LIVEKIT

# Test health endpoint manually
curl http://localhost:3000/health

# Expected response when healthy:
# {"healthy":true,"livekit":{"connected":true,...}}
```

## Performance Optimizations

This setup includes:
- **BuildKit cache mounts**: Speeds up dependency installation
- **Named volumes**: Persist node_modules and model cache
- **Parallel builds**: All services build concurrently
- **Smart health checks**: Long start periods for first boot

## Volume Management

```bash
# List volumes
docker volume ls | grep ai-tutor

# Clear all volumes (forces fresh downloads)
docker compose down -v

# Inspect volume
docker volume inspect ai-tutor_agent-cache
```

## Development Workflow

Files are mounted for hot-reload:
- `backend/agent/src` → live updates
- `backend/server/src` → live updates
- `frontend/src` → live updates

Changes take effect immediately without rebuild.

## Horizontal Scaling

Scale agent instances for more concurrent users:

```bash
# 1 agent = 10 concurrent sessions (default)
docker compose up

# 5 agents = 50 concurrent sessions
make scale-agent n=5

# 10 agents = 100 concurrent sessions
docker compose up --scale agent=10 -d
```

**Architecture:**
- All services are **stateless** (no shared state)
- Scale by adding more instances, not bigger machines
- Token server is lightweight (rarely needs scaling)
- Agents auto-register with LiveKit Cloud

**Production scaling** (Kubernetes, 1,000+ users):

Full guide: [SCALING.md](./SCALING.md)
- Kubernetes manifests and HPA setup
- Path from 10 → 10,000+ users
- Cost estimation ($3,000-$30,000/month)
- Monitoring and observability
- Load testing strategies
