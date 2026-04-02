import {
  type JobContext,
  type JobProcess,
  ServerOptions,
  cli,
  defineAgent,
  voice,
} from '@livekit/agents';
import * as livekit from '@livekit/agents-plugin-livekit';
import * as silero from '@livekit/agents-plugin-silero';
import { BackgroundVoiceCancellation } from '@livekit/noise-cancellation-node';
import { fileURLToPath } from 'node:url';
import { LatteArtTutorAgent } from './agent.js';
import { agentConfig, logConfig } from './config.js';

// Log configuration on startup
logConfig();

/**
 * Agent definition with prewarm and entry functions
 *
 * Scalability Notes:
 * - Each agent process handles 1 session
 * - prewarm() loads models once per process (performance optimization)
 * - entry() is called for each new session
 * - Set MAX_CONCURRENT_JOBS in environment to control sessions per worker
 */
export default defineAgent({
  /**
   * Prewarm function - runs once per agent process
   * Loads VAD model to avoid loading delay on first session
   */
  prewarm: async (proc: JobProcess) => {
    console.log('Prewarming agent: Loading VAD model...');
    proc.userData.vad = await silero.VAD.load();
    console.log('VAD model loaded successfully');
  },

  /**
   * Entry function - runs for each new session
   */
  entry: async (ctx: JobContext) => {
    console.log(`New session started: Room=${ctx.room.name}`);

    // Get VAD from prewarm
    const vad = ctx.proc.userData.vad! as silero.VAD;

    // Configure voice AI session with STT-LLM-TTS pipeline
    // All models use LiveKit Inference (no separate API keys needed)
    const session = new voice.AgentSession({
      vad,
      // Speech-to-Text: Deepgram Nova 3 (multilingual, high accuracy)
      stt: 'deepgram/nova-3:multi',
      // Large Language Model: OpenAI GPT-4.1 mini (fast, cost-effective)
      llm: 'openai/gpt-4.1-mini',
      // Text-to-Speech: Cartesia Sonic 3 (professional female voice)
      tts: `cartesia/sonic-3:${agentConfig.voice.ttsVoiceId}`,
      // Turn handling configuration
      turnHandling: {
        // Multilingual turn detection for natural conversation flow
        turnDetection: new livekit.turnDetector.MultilingualModel(),
      },
    });

    // Start the session
    await session.start({
      agent: new LatteArtTutorAgent(),
      room: ctx.room,
      inputOptions: {
        // Noise cancellation for better audio quality
        // BVC (Background Voice Cancellation) for web clients
        // Future: Use BVCTelephony for phone calls (SIP)
        noiseCancellation: BackgroundVoiceCancellation(),
      },
    });

    // Connect to the room
    await ctx.connect();

    // Set up transcription listeners to send conversation to frontend
    // Listen for user speech transcriptions (final transcripts only)
    session.on('user_input_transcribed', (ev) => {
      if (ev.isFinal && ev.transcript.trim()) {
        const message = {
          type: 'transcription',
          role: 'user',
          text: ev.transcript,
          timestamp: new Date().toISOString(),
        };
        ctx.room.localParticipant.publishData(
          Buffer.from(JSON.stringify(message)),
          { reliable: true }
        );
        console.log(`User said: ${ev.transcript}`);
      }
    });

    // Track sent messages to avoid duplicates
    const sentMessages = new Set<string>();

    // Listen for agent speech creation and use internal callback to get items as they're added
    session.on('speech_created', (ev) => {
      const speechHandle = ev.speechHandle;

      // Use internal callback to listen for items being added
      (speechHandle as any)._addItemAddedCallback((item: any) => {
        if (item.type === 'message' && item.role === 'assistant') {
          // Extract text from content array
          const textParts: string[] = [];
          for (const content of item.content) {
            if (typeof content === 'string') {
              textParts.push(content);
            }
          }
          const text = textParts.join(' ').trim();

          // Send to frontend if we haven't sent this message before
          if (text && !sentMessages.has(text)) {
            sentMessages.add(text);
            const message = {
              type: 'transcription',
              role: 'agent',
              text,
              timestamp: new Date().toISOString(),
            };
            ctx.room.localParticipant.publishData(
              Buffer.from(JSON.stringify(message)),
              { reliable: true }
            );
            console.log(`Agent said: ${text}`);
          }
        }
      });
    });

    // Generate initial greeting
    const greetingHandle = session.generateReply({
      instructions:
        'Greet the user warmly and professionally. Introduce yourself as their latte art instructor. ' +
        'Ask what they would like to learn today. Keep it brief and inviting.',
    });

    // Wait for greeting to complete before allowing user interaction
    await greetingHandle.waitForPlayout();

    console.log(`Session active: Room=${ctx.room.name}`);

    // Session timeout handling
    // Auto-disconnect after configured timeout (default: 30 minutes)
    const timeoutId = setTimeout(async () => {
      console.log(`Session timeout: Room=${ctx.room.name}`);
      await session.end();
    }, agentConfig.session.timeoutMs);

    // Cleanup on disconnect
    ctx.room.on('disconnected', () => {
      clearTimeout(timeoutId);
      console.log(`Session ended: Room=${ctx.room.name}`);
    });
  },
});

// Start the agent server
// ServerOptions configuration:
// - agentName: Identifies this agent type for dispatch
// - agent: Path to this file (for hot reload in dev mode)
cli.runApp(
  new ServerOptions({
    agent: fileURLToPath(import.meta.url),
    agentName: agentConfig.agent.name,
  })
);
