import { describe, it, expect } from 'vitest';
import { LatteArtTutorAgent } from '../src/agent.js';

/**
 * Agent Behavior Tests
 *
 * These tests verify the agent's configuration and behavior.
 * For full integration tests with LiveKit, see LiveKit testing documentation.
 */

describe('LatteArtTutorAgent', () => {
  it('should instantiate with correct configuration', () => {
    const agent = new LatteArtTutorAgent();

    expect(agent).toBeDefined();
    expect(agent).toBeInstanceOf(LatteArtTutorAgent);
  });

  it('should have professional latte art instructions', () => {
    const agent = new LatteArtTutorAgent();

    // Access instructions through agent instance
    // Note: This assumes the voice.Agent class exposes instructions
    // Adjust based on actual LiveKit SDK API
    const config = (agent as any).config || (agent as any).options;

    expect(config.instructions).toBeDefined();
    expect(config.instructions).toContain('professional');
    expect(config.instructions).toContain('latte art');
    expect(config.instructions).toContain('15 years');
  });

  it('should include key techniques in instructions', () => {
    const agent = new LatteArtTutorAgent();
    const config = (agent as any).config || (agent as any).options;
    const instructions = config.instructions.toLowerCase();

    // Verify all key techniques are mentioned
    expect(instructions).toContain('heart');
    expect(instructions).toContain('rosetta');
    expect(instructions).toContain('tulip');
    expect(instructions).toContain('swan');
    expect(instructions).toContain('coffee carving');
  });

  it('should emphasize professional and structured teaching', () => {
    const agent = new LatteArtTutorAgent();
    const config = (agent as any).config || (agent as any).options;
    const instructions = config.instructions.toLowerCase();

    expect(instructions).toContain('professional');
    expect(instructions).toContain('step');
    expect(instructions).toContain('clear');
  });

  it('should specify voice-friendly response guidelines', () => {
    const agent = new LatteArtTutorAgent();
    const config = (agent as any).config || (agent as any).options;
    const instructions = config.instructions;

    expect(instructions).toContain('30 seconds');
    expect(instructions).toContain('voice');
    expect(instructions).toContain('concise');
  });

  it('should discourage emojis and special formatting', () => {
    const agent = new LatteArtTutorAgent();
    const config = (agent as any).config || (agent as any).options;
    const instructions = config.instructions;

    expect(instructions).toContain('emojis');
    expect(instructions).toContain('Do not use emojis');
  });
});

describe('Agent Configuration', () => {
  it('should have clear example interaction', () => {
    const agent = new LatteArtTutorAgent();
    const config = (agent as any).config || (agent as any).options;

    expect(config.instructions).toContain('Example Interaction');
    expect(config.instructions).toContain('rosetta');
  });
});

/**
 * TODO: Integration Tests
 *
 * The following tests should be added for full integration testing:
 *
 * 1. Greeting Flow Test
 *    - Start a session
 *    - Verify agent generates appropriate greeting
 *    - Check greeting mentions "latte art instructor"
 *
 * 2. Technique Explanation Test
 *    - User asks: "How do I make a rosetta?"
 *    - Verify agent provides step-by-step instructions
 *    - Check response includes numbered steps
 *
 * 3. Interruption Handling Test
 *    - Interrupt agent mid-response
 *    - Verify agent handles interruption gracefully
 *
 * 4. Professional Tone Validation
 *    - Verify responses don't contain casual slang
 *    - Check responses are structured and clear
 *
 * 5. Response Length Test
 *    - Verify responses are under 30 seconds (estimate token count)
 *
 * For implementation, see LiveKit Agents testing documentation:
 * https://docs.livekit.io/agents/start/testing
 */
