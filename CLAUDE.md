# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

AI Latte Art Tutor - A voice AI application that teaches latte art through real-time coaching. Built with LiveKit Agents SDK for voice AI, Vue 3 frontend, and Express token server. The architecture is stateless and horizontally scalable (1 → 10,000+ concurrent users).

**Current Phase:** MVP with voice coaching. Future phases will add computer vision (camera-based assessment) and gamification (progression system with dual-path success: perfect pours OR skillful carving).

## Development Commands

### First-Time Setup
```bash
make setup    # Creates backend/.env.local from .env.example
# Edit backend/.env.local with LiveKit credentials from cloud.livekit.io
```

### Core Development
```bash
make build    # Build all Docker images (first build: 2-3 min)
make dev      # Start all services (first start: 3-5 min for model downloads)
make stop     # Stop all services
make restart  # Restart all services
make clean    # Clean up containers, networks, volumes
```

### Testing
```bash
make test          # Run all tests
make test-agent    # Run agent tests only (uses vitest)
make test-server   # Run token server tests only
```

### Debugging
```bash
make logs              # View all service logs
make logs-agent        # Agent logs only
make logs-server       # Token server logs only
make logs-frontend     # Frontend logs only
make health            # Check service health status
```

### Scaling (Local Testing)
```bash
make scale-agent n=5   # Scale to 5 agents (50 concurrent sessions)
make prod-test         # Test production setup with nginx LB
make prod-down         # Stop production environment
```

## Architecture

### Three-Service Microservices Architecture

**1. Agent Service** (`backend/agent/`)
- LiveKit voice AI worker using Agents SDK
- Handles STT → LLM → TTS pipeline via LiveKit Inference
- Stateless: each process handles multiple concurrent sessions (default: 10)
- Models cached in Docker volume after first download (~200MB)
- Stack: TypeScript, Node.js 20+, pnpm

**2. Token Server** (`backend/server/`)
- Express API that generates LiveKit JWT tokens
- Endpoints: `/token` (POST), `/health` (GET)
- Stack: Express.js, TypeScript, livekit-server-sdk

**3. Frontend** (`frontend/`)
- Vue 3 SPA with LiveKit Components
- Connects to LiveKit Cloud for real-time voice
- Stack: Vue 3, Vite, Tailwind CSS, livekit-client

**Networking:**
- All services run in `ai-tutor-network` Docker bridge
- Frontend: http://localhost:5173
- Token Server: http://localhost:3000
- Agent: No exposed ports (connects to LiveKit Cloud)

### Voice AI Pipeline (Agent Architecture)

**File: `backend/agent/src/main.ts`**
```
defineAgent({
  prewarm() → Loads VAD model once per worker process
  entry()   → Runs for each new session
})
```

**Pipeline Components:**
1. **VAD (Voice Activity Detection):** Silero model (loaded in prewarm)
2. **STT (Speech-to-Text):** Deepgram Nova 3 via LiveKit Inference
3. **LLM:** OpenAI GPT-4.1 mini via LiveKit Inference
4. **TTS (Text-to-Speech):** Cartesia Sonic 3 via LiveKit Inference
5. **Turn Detection:** Multilingual model for natural conversation flow
6. **Noise Cancellation:** Background Voice Cancellation (BVC)

**Key Configuration:**
- Voice ID: Cartesia Sonic 3 English Female (`9626c31c-bec5-4cca-baa8-f8ba9e84c8bc`)
- Session timeout: 30 minutes (configurable via `SESSION_TIMEOUT_MS`)
- Max concurrent jobs per worker: 10 (configurable via `MAX_CONCURRENT_JOBS`)

**Agent Class:** `backend/agent/src/agent.ts`
- Extends `voice.Agent` from `@livekit/agents`
- Contains system prompt with professional latte art instructor persona (15+ years expertise)
- Teaching style: professional, structured, concise (under 30 seconds per response)

### Configuration Files

**Environment Variables** (`backend/.env.local`):
```
LIVEKIT_URL          # LiveKit Cloud WebSocket URL
LIVEKIT_API_KEY      # API key from cloud.livekit.io
LIVEKIT_API_SECRET   # API secret from cloud.livekit.io
MAX_CONCURRENT_JOBS  # Sessions per agent worker (default: 10)
SESSION_TIMEOUT_MS   # Auto-disconnect timeout (default: 1800000 = 30 min)
PORT                 # Token server port (default: 3000)
CORS_ORIGIN          # Allowed frontend origin (default: http://localhost:5173)
```

**Docker Compose:**
- `docker-compose.yml` - Development mode with hot reload
- `docker-compose.prod.yml` - Production-like setup with nginx LB and multi-replicas
- Named volumes persist `node_modules` and agent model cache

### Package Managers

**Agent & Token Server:** Use `pnpm` (required by engines field)
**Frontend:** Uses `pnpm`

All services require Node.js 20+ and pnpm 10.15.0+.

## Project Vision & Roadmap

**Phase 1 (Current - MVP):** Real-time voice coaching
**Phase 2 (Coming Next):** Computer vision + dual scoring (pour + carving)
**Phase 3 (Future):** Gamification with level-based progression

**Core Innovation:** "No such thing as failure" philosophy
- Failed pour + great carving = SUCCESS ✅
- Two paths to advancement: perfect pours OR skillful carving rescues
- Every attempt teaches something (pouring technique or carving skill)

See README.md for full vision, progression system, and scoring formula.

## Testing Patterns

**Test Framework:** Vitest (configured in `vitest.config.ts`)

**Agent Tests** (`backend/agent/tests/agent.test.ts`):
- Test agent initialization and configuration
- Validate system prompt structure
- Verify voice AI pipeline setup

**Run Tests:**
```bash
# In Docker (recommended for consistency)
make test-agent
make test-server

# Locally (requires dependencies installed)
cd backend/agent && pnpm test
cd backend/server && pnpm test
```

## Important Notes

1. **First Startup is Slow:** Agent downloads Silero VAD models (~200MB) on first start. Subsequent starts are faster (models cached in Docker volume).

2. **LiveKit Credentials Required:** The application will not start without valid LiveKit credentials in `backend/.env.local`. Get free credentials from https://cloud.livekit.io.

3. **Stateless Design:** All services are stateless for horizontal scalability. State lives in LiveKit Cloud (room state) and client browsers (UI state).

4. **Agent Capacity:** Each agent worker handles up to 10 concurrent sessions by default. Scale by adding more agent replicas: `make scale-agent n=5` → 50 concurrent sessions.

5. **Model Inference:** All AI models (STT, LLM, TTS) run via LiveKit Inference - no separate API keys needed for OpenAI, Deepgram, or Cartesia.

6. **Session Timeout:** Agents auto-disconnect after 30 minutes to prevent zombie sessions. Configurable via `SESSION_TIMEOUT_MS`.

7. **Session Resumption:** Sessions persist in browser localStorage. You can close/refresh the page and resume within 30 minutes. Transcripts are saved per-room and restored on resumption. Note: If the backend agent has timed out, a new agent will be dispatched (conversation context won't persist on the agent side).

## Future Development Areas

When implementing Phase 2 (Computer Vision):
- Add multimodal vision input to agent pipeline
- Implement pattern recognition (heart, rosetta, tulip, swan)
- Create dual scoring algorithm: pour score + carving score
- Add coffee carving correction guidance

When implementing Phase 3 (Gamification):
- Design level-based progression system (Novice → Master)
- Build achievement tracking system
- Implement adaptive difficulty AI
- Add personal best tracking and analytics

See README.md "Vision" section for detailed feature specifications.
