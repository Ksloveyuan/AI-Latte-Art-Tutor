/**
 * Health check script for Docker container
 * Returns exit code 0 if healthy, 1 if unhealthy
 */

// Simple health check - verify the process is running
// In the future, could check LiveKit connectivity
try {
  // If this script runs, the Node.js process is alive
  console.log('Health check: OK');
  process.exit(0);
} catch (error) {
  console.error('Health check: FAILED', error);
  process.exit(1);
}
