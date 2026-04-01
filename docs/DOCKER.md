# Docker Development Guide

This guide covers setting up and using Docker for the AI Tutor project.

## Prerequisites

- **Docker**: Version 20.10 or higher
  - macOS: [Docker Desktop for Mac](https://docs.docker.com/desktop/install/mac-install/)
  - Linux: [Docker Engine](https://docs.docker.com/engine/install/)
  - Windows: [Docker Desktop for Windows](https://docs.docker.com/desktop/install/windows-install/)
- **Docker Compose**: Version 2.0 or higher (included with Docker Desktop)
- **Make**: Usually pre-installed on macOS/Linux
  - Windows: Install via [chocolatey](https://chocolatey.org/): `choco install make`

Verify installation:
```bash
docker --version
docker-compose --version
make --version
```

---

## Quick Start

### First Time Setup

1. **Clone the repository** (if not already done)
   ```bash
   cd /path/to/ai_tutor
   ```

2. **Create environment file**
   ```bash
   make setup
   ```
   This copies `.env.example` to `backend/.env.local`

3. **Add your LiveKit credentials**
   Edit `backend/.env.local` and add your credentials from [LiveKit Cloud](https://cloud.livekit.io):
   ```bash
   LIVEKIT_URL=wss://your-project.livekit.cloud
   LIVEKIT_API_KEY=your-api-key
   LIVEKIT_API_SECRET=your-api-secret
   ```

4. **Start all services**
   ```bash
   make dev
   ```

5. **Open the application**
   - Frontend: http://localhost:5173
   - Token Server API: http://localhost:3000
   - Health Check: http://localhost:3000/health

---

## Development Workflow

### Starting Services

```bash
# Start all services (foreground, with logs)
make dev

# Start in background (detached mode)
make dev-detached

# View logs after starting in background
make logs
```

### Stopping Services

```bash
# Stop all services
make stop

# Stop and remove all containers + volumes
make clean
```

### Rebuilding Images

```bash
# Rebuild all Docker images
make build

# Rebuild and restart
make restart
```

---

## Service Architecture

### Agent Service
- **Container**: `ai-tutor-agent`
- **Purpose**: LiveKit agent that handles voice AI conversations
- **Hot Reload**: Yes (source code mounted as volume)
- **Ports**: None exposed (connects to LiveKit Cloud)
- **Health Check**: Internal agent status check

### Token Server
- **Container**: `ai-tutor-token-server`
- **Purpose**: Generates LiveKit access tokens for frontend
- **Hot Reload**: Yes
- **Ports**: `3000:3000`
- **Health Check**: `GET /health`

### Frontend
- **Container**: `ai-tutor-frontend`
- **Purpose**: Vue3 web application with voice UI
- **Hot Reload**: Yes (Vite HMR enabled)
- **Ports**: `5173:5173`
- **Dependencies**: token-server

---

## Common Commands

### Viewing Logs

```bash
# All services
make logs

# Specific service
make logs-agent
make logs-server
make logs-frontend
```

### Shell Access

```bash
# Open shell in a running container
make shell-agent
make shell-server
make shell-frontend

# Once inside, you can:
# - Run commands: pnpm install, pnpm test
# - Inspect files: ls, cat
# - Debug: node --inspect
```

### Health Checks

```bash
# Check all services
make health

# Manual checks
curl http://localhost:3000/health
curl http://localhost:5173
```

### Running Tests

```bash
# All tests
make test

# Specific tests
make test-agent
make test-server
```

---

## Scaling Tests

### Scale Agent Service

Test horizontal scaling by running multiple agent replicas:

```bash
# Scale to 5 agent instances
make scale-agent n=5

# View all running agents
docker-compose ps

# View logs from all agents
make logs-agent
```

### Production-Like Testing

Test with multiple replicas + load balancer:

```bash
# Start production environment
make prod-test

# This starts:
# - 3x agent replicas
# - 2x token-server replicas
# - nginx load balancer
# - production-optimized frontend

# Access via load balancer
curl http://localhost:3000/health
```

---

## Troubleshooting

### Issue: Containers won't start

**Solution:**
```bash
# Check if ports are in use
lsof -i :3000
lsof -i :5173

# Stop conflicting processes or change ports in docker-compose.yml
```

### Issue: Hot reload not working

**Solution:**
```bash
# Restart the service
docker-compose restart frontend

# Or rebuild
make build
make dev
```

### Issue: Permission denied errors

**Solution (macOS/Linux):**
```bash
# Fix file permissions
sudo chown -R $USER:$USER .

# Fix Docker socket permissions
sudo chmod 666 /var/run/docker.sock
```

### Issue: Out of disk space

**Solution:**
```bash
# Remove unused containers, images, volumes
docker system prune -a --volumes

# Or use make command
make clean
```

### Issue: Agent can't connect to LiveKit

**Solution:**
1. Verify credentials in `backend/.env.local`
2. Check LiveKit Cloud project status at https://cloud.livekit.io
3. View agent logs: `make logs-agent`
4. Ensure `LIVEKIT_URL` starts with `wss://`

### Issue: Frontend can't reach token server

**Solution:**
1. Check token server is running: `make health`
2. Verify CORS settings in `backend/.env.local`
3. Check network configuration in `docker-compose.yml`
4. Restart services: `make restart`

---

## Performance Optimization

### Node Modules Caching

The docker-compose configuration uses named volumes for `node_modules`:
- `agent-node-modules`
- `server-node-modules`
- `frontend-node-modules`

This speeds up container startup by persisting dependencies between builds.

### Resource Limits

For production testing, resource limits are defined in `docker-compose.prod.yml`:
```yaml
resources:
  limits:
    cpus: '1.0'
    memory: 1G
```

Adjust these based on your machine's capabilities.

### Development vs Production Builds

- **Dev**: Uses `Dockerfile.dev` with hot reload and unoptimized builds
- **Prod**: Uses `Dockerfile` with multi-stage builds and optimizations

---

## Adding New Dependencies

### Backend (Agent or Server)

```bash
# Shell into the container
make shell-agent  # or make shell-server

# Inside container, install package
pnpm add <package-name>

# Exit container (Ctrl+D)

# Rebuild to persist changes
make build
```

### Frontend

```bash
# Shell into frontend container
make shell-frontend

# Install package
pnpm add <package-name>

# Exit and rebuild
make build
```

---

## Debugging

### Enable Node.js Inspector

Edit `docker-compose.yml` and add to agent or server service:
```yaml
command: pnpm dev --inspect=0.0.0.0:9229
ports:
  - "9229:9229"
```

Then connect with Chrome DevTools or VS Code.

### View Environment Variables

```bash
# Inside container
make shell-agent
printenv | grep LIVEKIT
```

### Network Debugging

```bash
# Check if services can reach each other
docker-compose exec frontend ping token-server
docker-compose exec token-server ping agent

# View network details
docker network inspect ai-tutor-network
```

---

## Best Practices

1. **Always use make commands** instead of raw docker-compose commands
2. **Check health before testing**: `make health`
3. **View logs when debugging**: `make logs`
4. **Clean up regularly**: `make clean` to free disk space
5. **Keep .env.local secure**: Never commit this file
6. **Rebuild after dependency changes**: `make build`

---
