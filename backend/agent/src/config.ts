import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

// Load environment variables from .env.local
const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);
config({ path: join(__dirname, '../../..', '.env.local') });

export interface AgentConfig {
  livekit: {
    url: string;
    apiKey: string;
    apiSecret: string;
  };
  agent: {
    name: string;
    maxConcurrentJobs: number;
  };
  session: {
    timeoutMs: number;
  };
  voice: {
    ttsVoiceId: string;
  };
}

function getEnvVar(name: string, defaultValue?: string): string {
  const value = process.env[name] || defaultValue;
  if (!value) {
    throw new Error(`Environment variable ${name} is required but not set`);
  }
  return value;
}

function getEnvVarNumber(name: string, defaultValue: number): number {
  const value = process.env[name];
  if (!value) return defaultValue;
  const parsed = parseInt(value, 10);
  if (isNaN(parsed)) {
    throw new Error(`Environment variable ${name} must be a number`);
  }
  return parsed;
}

export const agentConfig: AgentConfig = {
  livekit: {
    url: getEnvVar('LIVEKIT_URL'),
    apiKey: getEnvVar('LIVEKIT_API_KEY'),
    apiSecret: getEnvVar('LIVEKIT_API_SECRET'),
  },
  agent: {
    name: 'latte-art-tutor',
    maxConcurrentJobs: getEnvVarNumber('MAX_CONCURRENT_JOBS', 10),
  },
  session: {
    timeoutMs: getEnvVarNumber('SESSION_TIMEOUT_MS', 1800000), // 30 minutes
  },
  voice: {
    // Cartesia professional female voice
    // Voice ID for Sonic 3 English Female voice
    ttsVoiceId: '9626c31c-bec5-4cca-baa8-f8ba9e84c8bc',
  },
};

// Log configuration on startup (mask secrets)
export function logConfig() {
  console.log('Agent Configuration:');
  console.log(`  LiveKit URL: ${agentConfig.livekit.url}`);
  console.log(`  Agent Name: ${agentConfig.agent.name}`);
  console.log(`  Max Concurrent Jobs: ${agentConfig.agent.maxConcurrentJobs}`);
  console.log(`  Session Timeout: ${agentConfig.session.timeoutMs}ms`);
  console.log(`  TTS Voice ID: ${agentConfig.voice.ttsVoiceId}`);
}
