import { RoomServiceClient } from 'livekit-server-sdk';

/**
 * Health Status Response
 */
interface HealthStatus {
  healthy: boolean;
  timestamp: string;
  version: string;
  livekit: {
    connected: boolean;
    url: string;
  };
  uptime: number;
}

/**
 * In-memory metrics storage
 * In production, replace with Redis or Prometheus
 */
const metrics = {
  requests: {
    total: 0,
    success: 0,
    error: 0,
  },
  latency: {
    total: 0,
    count: 0,
    avg: 0,
  },
  tokens: {
    generated: 0,
    errors: 0,
  },
};

/**
 * Get server health status
 * Checks connectivity to LiveKit and returns overall health
 */
export async function getHealthStatus(): Promise<HealthStatus> {
  const livekitUrl = process.env.LIVEKIT_URL || '';
  const apiKey = process.env.LIVEKIT_API_KEY || '';
  const apiSecret = process.env.LIVEKIT_API_SECRET || '';

  let livekitConnected = false;

  // Test LiveKit connectivity by listing rooms
  try {
    if (!livekitUrl || !apiKey || !apiSecret) {
      console.error('LiveKit health check failed: Missing required environment variables');
      console.error(`  LIVEKIT_URL: ${livekitUrl ? 'set' : 'missing'}`);
      console.error(`  LIVEKIT_API_KEY: ${apiKey ? 'set' : 'missing'}`);
      console.error(`  LIVEKIT_API_SECRET: ${apiSecret ? 'set' : 'missing'}`);
      livekitConnected = false;
    } else {
      const roomService = new RoomServiceClient(livekitUrl, apiKey, apiSecret);
      await roomService.listRooms();
      livekitConnected = true;
      console.log('LiveKit health check: Connected successfully');
    }
  } catch (error) {
    console.error('LiveKit health check failed:', error instanceof Error ? error.message : error);
    livekitConnected = false;
  }

  // Server is only healthy if LiveKit is connected
  // This ensures the token server can actually generate valid tokens
  const isHealthy = livekitConnected;

  return {
    healthy: isHealthy,
    timestamp: new Date().toISOString(),
    version: '1.0.0',
    livekit: {
      connected: livekitConnected,
      url: livekitUrl,
    },
    uptime: process.uptime(),
  };
}

/**
 * Record a metric
 * Used for tracking requests, latency, and errors
 */
export function recordMetric(type: string, value: number, statusCode?: number): void {
  switch (type) {
    case 'request':
      metrics.requests.total++;
      if (statusCode && statusCode >= 200 && statusCode < 400) {
        metrics.requests.success++;
      } else if (statusCode && statusCode >= 400) {
        metrics.requests.error++;
      }

      // Record latency
      metrics.latency.total += value;
      metrics.latency.count++;
      metrics.latency.avg = metrics.latency.total / metrics.latency.count;
      break;

    case 'token_generated':
      metrics.tokens.generated++;
      break;

    case 'token_error':
      metrics.tokens.errors++;
      break;

    default:
      console.warn(`Unknown metric type: ${type}`);
  }
}

/**
 * Get current metrics
 * Returns all collected metrics
 */
export function getMetrics() {
  return {
    ...metrics,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    memory: process.memoryUsage(),
  };
}

/**
 * Reset metrics
 * Useful for testing or periodic resets
 */
export function resetMetrics(): void {
  metrics.requests.total = 0;
  metrics.requests.success = 0;
  metrics.requests.error = 0;
  metrics.latency.total = 0;
  metrics.latency.count = 0;
  metrics.latency.avg = 0;
  metrics.tokens.generated = 0;
  metrics.tokens.errors = 0;
}
