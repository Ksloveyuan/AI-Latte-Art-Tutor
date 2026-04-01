import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { generateToken } from './auth.js';
import { getHealthStatus, recordMetric } from './monitoring.js';

// Load environment variables
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, '../../../.env.local') });

const app = express();
const PORT = process.env.PORT || 3000;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:5173';

// Middleware
app.use(helmet()); // Security headers
app.use(express.json());
app.use(
  cors({
    origin: CORS_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  })
);

// Request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`${req.method} ${req.path} ${res.statusCode} - ${duration}ms`);
    recordMetric('request', duration, res.statusCode);
  });
  next();
});

/**
 * Health Check Endpoint
 * Returns server status and LiveKit connectivity
 */
app.get('/health', async (req, res) => {
  try {
    const health = await getHealthStatus();
    res.status(health.healthy ? 200 : 503).json(health);
  } catch (error) {
    res.status(503).json({
      healthy: false,
      error: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Metrics Endpoint
 * Returns server metrics (request count, latency, etc.)
 */
app.get('/metrics', (req, res) => {
  const metrics = {
    uptime: process.uptime(),
    memory: process.memoryUsage(),
    // Future: Add Prometheus-compatible metrics here
    timestamp: new Date().toISOString(),
  };
  res.json(metrics);
});

/**
 * Token Generation Endpoint
 * POST /api/token
 *
 * Generates a LiveKit access token for joining a room
 * with the latte-art-tutor agent
 *
 * Body (optional):
 * {
 *   "roomName": "custom-room-name",  // Auto-generated if not provided
 *   "identity": "user-id"             // Auto-generated if not provided
 * }
 *
 * Response:
 * {
 *   "token": "eyJhbGc...",
 *   "url": "wss://...",
 *   "roomName": "room-xyz"
 * }
 */
app.post('/api/token', async (req, res) => {
  try {
    const { roomName, identity, room_config } = req.body;

    // Generate token with agent dispatch configuration
    const tokenData = await generateToken({
      roomName,
      identity,
      agentName: 'latte-art-tutor',
      roomConfig: room_config,
    });

    res.json(tokenData);
  } catch (error) {
    console.error('Error generating token:', error);
    recordMetric('token_error', 1, 500);
    res.status(500).json({
      error: 'Failed to generate token',
      message: error instanceof Error ? error.message : 'Unknown error',
    });
  }
});

/**
 * Future: Authentication Middleware Placeholder
 *
 * Uncomment and implement when adding user authentication
 */
// app.use('/api/token', async (req, res, next) => {
//   const authHeader = req.headers.authorization;
//   if (!authHeader || !authHeader.startsWith('Bearer ')) {
//     return res.status(401).json({ error: 'Unauthorized' });
//   }
//
//   const token = authHeader.substring(7);
//   try {
//     // Verify JWT token here
//     // const user = await verifyAuthToken(token);
//     // req.user = user;
//     next();
//   } catch (error) {
//     return res.status(401).json({ error: 'Invalid token' });
//   }
// });

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not found',
    path: req.path,
  });
});

// Error handler
app.use((err: Error, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined,
  });
});

// Start server
app.listen(PORT, async () => {
  console.log('=================================');
  console.log('AI Tutor Token Server');
  console.log('=================================');
  console.log(`Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`Port: ${PORT}`);
  console.log(`CORS Origins: ${CORS_ORIGIN}`);
  console.log(`LiveKit URL: ${process.env.LIVEKIT_URL}`);
  console.log('=================================');
  console.log(`Server running at http://localhost:${PORT}`);
  console.log(`Health check: http://localhost:${PORT}/health`);
  console.log(`Metrics: http://localhost:${PORT}/metrics`);
  console.log('=================================');
  console.log('Note: Health checks require LiveKit connectivity');

  // Test initial LiveKit connection
  try {
    const initialHealth = await getHealthStatus();
    if (initialHealth.healthy) {
      console.log('✓ LiveKit connection verified');
    } else {
      console.log('⚠ Waiting for LiveKit connection...');
    }
  } catch (error) {
    console.log('⚠ Waiting for LiveKit connection...');
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received, shutting down gracefully...');
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, shutting down gracefully...');
  process.exit(0);
});
