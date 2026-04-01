# Scaling Architecture

This document describes how to scale AI Tutor from 1 user to 10,000+ concurrent sessions using stateless design and horizontal scaling.

## Quick Navigation

- **[Try Scaling Now](#scaling-path-10--10000-users)** - Test with Docker Compose
- **[Production Deployment](#stage-3-production-1000-10000-users)** - Kubernetes setup
- **[Why This Scales](#why-this-architecture-scales)** - Architecture decisions
- **[Cost Calculator](#scaling-calculator)** - Estimate your deployment
- **[Monitoring](#monitoring--observability)** - Production observability

## TL;DR

```bash
# Local: Scale to 50 users
make scale-agent n=5

# Test production setup (3 agents, 2 servers, LB)
make prod-test

# Production: Deploy to Kubernetes
kubectl apply -f k8s/
```

**Key facts:**
- 1 agent = 10 concurrent sessions (configurable)
- 100% stateless (no shared state between instances)
- Scales from 1 to 10,000+ users
- Auto-scales with Kubernetes HPA
- Cost: ~$3/user/month at 10k users

## Architecture Principles

### Stateless Design

All services are **completely stateless**:

```
┌─────────────────────────────────────────────────────────────┐
│  STATELESS ARCHITECTURE - Nothing Shared Between Instances  │
└─────────────────────────────────────────────────────────────┘

Frontend (Browser)
  └─ State: localStorage
  └─ Reconnects: Same room name

Token Server (Express)
  └─ No state: Just generates JWT
  └─ No database
  └─ Any instance can serve any request

Agent (LiveKit Worker)
  └─ No state: Session data in LiveKit room
  └─ Connects to LiveKit Cloud
  └─ Auto-registered by name: "latte-art-tutor"
  └─ Can be killed/restarted anytime (user reconnects)
```

**Key Characteristics:**

- **Agent**: No local state, all session data in LiveKit rooms
- **Token Server**: No session storage, only generates tokens
- **Frontend**: State in browser (localStorage), reconnects to same room

**Why stateless matters:**
- ✅ Any instance can handle any request
- ✅ No sticky sessions needed
- ✅ Instances can be added/removed instantly
- ✅ Automatic failover (reconnect to different instance)
- ✅ Scale to zero (no persistent connections)
- ✅ Cost-effective (use spot/preemptible instances)

### Data Flow (Stateless)

```
User Session Flow:
1. Browser → Token Server: "Give me a token"
   └─ Token Server: Generates JWT (stateless)
   └─ Response: {token, roomName, url}

2. Browser → LiveKit Cloud: Connects with token
   └─ LiveKit: Validates token, creates/joins room

3. LiveKit → Agent Pool: Dispatches to "latte-art-tutor"
   └─ Any available agent picks up job
   └─ Agent connects to room via LiveKit

4. Session Active:
   └─ Voice flows through LiveKit (WebRTC)
   └─ Agent processes via LiveKit Inference APIs
   └─ No state stored on agent/server

5. User Refreshes Page:
   └─ Browser: Reads roomName from localStorage
   └─ Token Server: Generates new token for SAME room
   └─ Browser rejoins → same room → continues session

6. Agent Crashes:
   └─ LiveKit detects disconnect
   └─ Dispatches to different agent automatically
   └─ User auto-reconnects → session continues
```

**No shared state = Perfect horizontal scaling**

### Horizontal Scaling

Scale by adding more identical instances, not bigger machines:

```
1 user    → 1 agent pod
100 users → 10 agent pods (10 sessions each)
10k users → 1,000 agent pods (10 sessions each)
```

All instances run the same Docker image with identical configuration.

## Current Capacity

### Single Instance Limits

**Agent Process:**
- `MAX_CONCURRENT_JOBS=10` (configurable via env var)
- Each job = 1 voice session
- CPU: ~50-100% per 10 sessions (voice processing)
- Memory: ~2GB per 10 sessions

**Token Server:**
- Stateless HTTP server
- ~10,000 req/sec per instance (lightweight token generation)
- CPU: minimal (<10% at 100 req/sec)
- Memory: ~100MB

### Development Setup (Current)

```yaml
# docker-compose.yml
- 1 agent instance (10 sessions max)
- 1 token-server instance
- 1 frontend instance
Total capacity: 10 concurrent users
```

## Scaling Path: 10 → 10,000 Users

### Stage 1: Docker Compose (10-50 users)

Scale using Docker Compose for local/small deployments:

```bash
# Scale agent to 5 instances = 50 concurrent sessions
docker compose up --scale agent=5

# Or via Makefile
make scale-agent n=5
```

**Testing Production Setup Locally:**

Test multi-replica behavior with load balancing:

```bash
# Starts 3 agents + 2 token servers + nginx LB
make prod-test

# Access at http://localhost:8080
# API load balanced at http://localhost:3000
```

**Production Docker Compose Architecture:**
```
Browser → http://localhost:8080
             ↓
          Frontend (nginx)
             ↓
          nginx LB (:3000)
          ↓      ↓
     Token-1  Token-2  (Round-robin)
          ↓
       LiveKit Cloud
          ↓
    Agent-1  Agent-2  Agent-3  (Auto-dispatch)
```

**Limitations:**
- Single host machine
- Manual scaling
- No auto-scaling
- Good for: Development, testing, small teams

### Stage 2: Kubernetes + Cloud (50-1,000 users)

Deploy to Kubernetes with auto-scaling:

**Kubernetes Manifests:**

```yaml
# agent-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: latte-tutor-agent
spec:
  replicas: 10  # 100 concurrent sessions
  selector:
    matchLabels:
      app: agent
  template:
    metadata:
      labels:
        app: agent
    spec:
      containers:
      - name: agent
        image: your-registry/ai-tutor-agent:latest
        env:
        - name: MAX_CONCURRENT_JOBS
          value: "10"
        - name: LIVEKIT_URL
          valueFrom:
            secretKeyRef:
              name: livekit-secrets
              key: url
        resources:
          requests:
            cpu: 1000m
            memory: 2Gi
          limits:
            cpu: 2000m
            memory: 4Gi
---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: agent-hpa
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: latte-tutor-agent
  minReplicas: 5
  maxReplicas: 200  # 2,000 concurrent sessions
  metrics:
  - type: Resource
    resource:
      name: cpu
      target:
        type: Utilization
        averageUtilization: 70
```

```yaml
# token-server-deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: token-server
spec:
  replicas: 3
  selector:
    matchLabels:
      app: token-server
  template:
    metadata:
      labels:
        app: token-server
    spec:
      containers:
      - name: server
        image: your-registry/ai-tutor-token-server:latest
        ports:
        - containerPort: 3000
        livenessProbe:
          httpGet:
            path: /health
            port: 3000
          initialDelaySeconds: 120
          periodSeconds: 10
        resources:
          requests:
            cpu: 100m
            memory: 256Mi
          limits:
            cpu: 500m
            memory: 512Mi
---
apiVersion: v1
kind: Service
metadata:
  name: token-server
spec:
  type: LoadBalancer
  ports:
  - port: 80
    targetPort: 3000
  selector:
    app: token-server
```

**Auto-scaling Strategy:**
- Agent: Scale on CPU (target 70%)
- Token Server: Fixed replicas (lightweight) or scale on requests/sec
- Frontend: CDN (Cloudflare, CloudFront) - no backend needed

### Stage 3: Production (1,000-10,000+ users)

**Infrastructure:**

| Component | Technology | Scale | Cost/month |
|-----------|-----------|-------|------------|
| Agent | GKE/EKS (Kubernetes) | 100-1,000 pods | $2,000-$20,000 |
| Token Server | Cloud Run / GKE | 5-10 instances | $50-$200 |
| Frontend | Cloudflare CDN | ∞ (static) | $20-$100 |
| LiveKit Cloud | Managed SFU | Pay per minute | $1,000-$10,000 |
| Monitoring | Datadog / Grafana | Logs + metrics | $500-$1,000 |
| **Total** | | | **$3,500-$31,000** |

**Architecture Diagram:**

```
Internet
   ↓
Cloudflare CDN (Frontend - global edge)
   ↓
   ├─→ Cloud Load Balancer
   │      ↓
   │   Token Server Instances (3-10x)
   │   - Stateless HTTP
   │   - Generate JWT tokens
   │   - Health checks
   │
   └─→ LiveKit Cloud (Managed)
          ↓
       Agent Pods (100-1,000x)
       - Kubernetes HPA
       - 10 sessions/pod
       - Stateless workers
```

## Scaling Configuration

### Environment Variables

**Agent:**
```bash
# /backend/.env.local
MAX_CONCURRENT_JOBS=10        # Sessions per agent instance
SESSION_TIMEOUT_MS=1800000    # 30 min (auto-disconnect)
LIVEKIT_URL=wss://...
LIVEKIT_API_KEY=...
LIVEKIT_API_SECRET=...
```

**Token Server:**
```bash
PORT=3000
NODE_ENV=production
CORS_ORIGIN=https://yourdomain.com
```

### Kubernetes Auto-scaling

**Scale based on metrics:**
```yaml
# CPU-based (current setup)
- type: Resource
  resource:
    name: cpu
    target:
      type: Utilization
      averageUtilization: 70

# Custom metrics (future)
- type: Pods
  pods:
    metric:
      name: active_sessions_per_pod
    target:
      type: AverageValue
      averageValue: "8"  # Scale when avg >8 sessions/pod
```

### Cost Optimization

**Strategies:**

1. **Spot Instances / Preemptible Nodes**
   - 60-80% cheaper
   - Agent pods are stateless, safe for preemption
   - User auto-reconnects on pod eviction

2. **Regional Deployment**
   - Deploy closer to users (lower latency)
   - Use multi-region for global reach
   - Example: us-west, eu-central, ap-southeast

3. **Efficient Scaling**
   ```bash
   # Conservative
   MAX_CONCURRENT_JOBS=5  # More pods, more granular scaling

   # Aggressive (cheaper)
   MAX_CONCURRENT_JOBS=20  # Fewer pods, higher density
   ```

4. **Right-sizing**
   ```yaml
   # Start conservative, measure, optimize
   resources:
     requests:
       cpu: 1000m      # 1 vCPU
       memory: 2Gi
     limits:
       cpu: 2000m      # Allow bursting
       memory: 4Gi     # Prevent OOM
   ```

## Monitoring & Observability

### Key Metrics

**Agent:**
- Active sessions per pod
- CPU/memory per pod
- Session duration
- Errors / reconnections
- Model inference latency

**Token Server:**
- Request rate (req/sec)
- Token generation errors
- LiveKit connectivity status
- Response latency (p50, p95, p99)

**LiveKit:**
- Total active rooms
- Media quality (packet loss, jitter)
- Egress usage (if recording)

### Monitoring Stack

**Option 1: Prometheus + Grafana**
```yaml
# prometheus-config.yaml
scrape_configs:
  - job_name: 'token-server'
    kubernetes_sd_configs:
      - role: pod
    relabel_configs:
      - source_labels: [__meta_kubernetes_pod_label_app]
        regex: token-server
        action: keep
```

**Option 2: Datadog**
```yaml
# datadog-agent.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: datadog-config
data:
  DD_LOGS_ENABLED: "true"
  DD_APM_ENABLED: "true"
  DD_KUBERNETES_COLLECT_METADATA_TAGS: "true"
```

### Alerts

```yaml
# Example alerts
- name: HighAgentCPU
  expr: avg(container_cpu_usage) > 85
  for: 5m

- name: TokenServerDown
  expr: up{job="token-server"} == 0
  for: 1m

- name: HighErrorRate
  expr: rate(http_requests_total{status="5xx"}[5m]) > 0.05
```

## Deployment Strategies

### Blue-Green Deployment

```bash
# Deploy new version (green)
kubectl apply -f agent-deployment-v2.yaml

# Test with small traffic (via label selector)
# If good: switch traffic
kubectl set image deployment/agent agent=v2

# Rollback if needed
kubectl rollout undo deployment/agent
```

### Canary Deployment

```yaml
# 90% traffic to stable, 10% to canary
apiVersion: networking.istio.io/v1
kind: VirtualService
metadata:
  name: agent-route
spec:
  hosts:
  - agent
  http:
  - match:
    - headers:
        version:
          exact: canary
    route:
    - destination:
        host: agent
        subset: v2
      weight: 10
    - destination:
        host: agent
        subset: v1
      weight: 90
```

## Testing at Scale

### Load Testing

```bash
# Test token server
k6 run --vus 100 --duration 30s load-test.js

# Test end-to-end (100 concurrent sessions)
# Create 100 browser tabs via Playwright
npm run load-test:e2e -- --users=100
```

**Example k6 script:**
```javascript
// load-test.js
import http from 'k6/http';
import { check } from 'k6';

export default function() {
  const res = http.post('https://api.yourdomain.com/api/token',
    JSON.stringify({}),
    { headers: { 'Content-Type': 'application/json' }}
  );

  check(res, {
    'status is 200': (r) => r.status === 200,
    'has token': (r) => r.json('token') !== undefined,
  });
}
```

### Chaos Engineering

Test resilience:
```bash
# Kill random agent pods
kubectl delete pod -l app=agent --field-selector status.phase=Running --random

# Network latency injection (Istio)
kubectl apply -f chaos/network-delay.yaml

# Verify users auto-reconnect
```

## Database Strategy (Future)

Currently no database (stateless). For future features:

**Use cases requiring DB:**
- User authentication
- Session history
- Progress tracking
- Analytics

**Recommended:**
- **PostgreSQL (RDS/Cloud SQL)** for relational data
- **Redis** for session cache (if needed)
- **S3** for transcript archives

**Keep agents stateless:**
- DB only for token server / API layer
- Agents remain workers (no DB connection)
- Scaling stays simple

## Common Issues

### Agent pods not scaling down
- Check HPA cooldown period (default 5min)
- Verify metrics are being collected
- Check for stuck sessions (bug in timeout logic)

### Users can't connect
- Check token server health: `curl https://api/health`
- Verify LiveKit credentials in secrets
- Check CORS headers on token server

### High latency
- Deploy regionally (closer to users)
- Check LiveKit Cloud region
- Profile agent code (CPU bottleneck?)

## Quick Reference

```bash
# Scale manually
kubectl scale deployment agent --replicas=50

# View current scale
kubectl get hpa

# Check pod resource usage
kubectl top pods

# View agent logs
kubectl logs -l app=agent --tail=100 -f

# Test token generation
curl -X POST https://api.yourdomain.com/api/token

# Check LiveKit active sessions
# Via LiveKit Cloud dashboard: cloud.livekit.io
```

## Scaling Calculator

**Formula:**
```
Sessions per agent = MAX_CONCURRENT_JOBS (default: 10)
Agents needed = Target concurrent users ÷ Sessions per agent
```

**Examples:**

| Target Users | MAX_CONCURRENT_JOBS | Agents Needed | Command |
|--------------|---------------------|---------------|---------|
| 10 | 10 | 1 | `docker compose up` |
| 50 | 10 | 5 | `make scale-agent n=5` |
| 100 | 10 | 10 | `make scale-agent n=10` |
| 100 | 20 | 5 | Set env var, scale n=5 |
| 1,000 | 10 | 100 | Kubernetes HPA |
| 10,000 | 10 | 1,000 | Kubernetes HPA |

**Tuning MAX_CONCURRENT_JOBS:**
- Lower (5-10): More granular scaling, safer
- Higher (15-20): Fewer pods, lower cost, but less flexible
- Recommended: Start at 10, measure CPU, adjust

## Summary

| Users | Agent Pods | Token Servers | Platform | Cost/month |
|-------|-----------|---------------|----------|------------|
| 10 | 1 | 1 | Docker Compose | $0 (local) |
| 100 | 10 | 2 | Kubernetes | $300 |
| 1,000 | 100 | 5 | Kubernetes | $3,000 |
| 10,000 | 1,000 | 10 | Kubernetes | $30,000 |

**Key Takeaways:**
- ✅ Stateless = easy scaling
- ✅ Horizontal = add more pods
- ✅ Kubernetes HPA = auto-scale on CPU
- ✅ LiveKit Cloud = managed media servers
- ✅ No database = simple architecture

## Why This Architecture Scales

### Design Decisions for Scalability

**1. Stateless Agents**
```
❌ BAD: Agent stores session in memory
   └─ Can't scale (users tied to specific agent)
   └─ Can't failover (lose state on crash)

✅ GOOD: Agent is pure worker
   └─ State lives in LiveKit room
   └─ Any agent can handle any user
   └─ Crash? Reconnect to different agent
```

**2. No Database (For MVP)**
```
❌ BAD: Save transcripts to database
   └─ Database becomes bottleneck
   └─ Scaling requires sharding
   └─ Complexity increases

✅ GOOD: Browser localStorage
   └─ No central state
   └─ Infinite "horizontal scale"
   └─ Add DB later only if needed (analytics)
```

**3. Managed LiveKit Cloud**
```
❌ BAD: Self-host LiveKit SFU
   └─ Must scale media servers
   └─ Must handle WebRTC complexity
   └─ Ops burden

✅ GOOD: LiveKit Cloud
   └─ They handle scaling
   └─ Pay per usage
   └─ Focus on app logic
```

**4. Token Server (Minimal State)**
```
✅ Stateless HTTP endpoint
   └─ Just generates JWT
   └─ No sessions, no cookies
   └─ Any instance can serve any request
   └─ Scales easily (rarely needed)
```

### What Enables 10,000+ Users

| Requirement | How We Achieve It |
|-------------|-------------------|
| **Handle crashes** | Stateless agents, users auto-reconnect |
| **Add capacity fast** | Kubernetes HPA scales pods in ~30s |
| **Cost efficiency** | Use spot instances (agents are ephemeral) |
| **Global reach** | Deploy pods near users (multi-region) |
| **Zero downtime** | Rolling deployments (users reconnect) |
| **Load distribution** | LiveKit auto-dispatches to available agents |

### What Would NOT Scale

Avoid these anti-patterns:

```
❌ Sticky sessions (user tied to server)
❌ In-memory session storage
❌ Shared filesystem between pods
❌ Synchronous database writes per message
❌ Single-instance services (SPOF)
❌ Long-lived connections without reconnect logic
```

## When to Add a Database

Currently no database = maximum simplicity and scale.

**Add database ONLY when you need:**
- User authentication (JWT, sessions)
- Historical transcript search
- Usage analytics / billing
- User preferences across devices

**Keep it stateless:**
- Database for API layer only
- Agents remain pure workers
- Use read replicas for queries
- Cache with Redis if needed

**Production checklist:**
- [ ] Kubernetes cluster (GKE/EKS/AKS)
- [ ] Container registry (GCR/ECR/ACR)
- [ ] Secrets management (Vault/Cloud Secret Manager)
- [ ] Monitoring (Datadog/Prometheus)
- [ ] CDN (Cloudflare/CloudFront)
- [ ] CI/CD pipeline (GitHub Actions)
- [ ] Load testing (k6/Locust)
- [ ] Cost alerts (Cloud billing)
