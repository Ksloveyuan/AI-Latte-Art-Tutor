import { AccessToken, RoomServiceClient, AgentDispatchClient } from 'livekit-server-sdk';
import { RoomAgentDispatch, RoomConfiguration } from '@livekit/protocol';
import { randomUUID } from 'node:crypto';

/**
 * Token Generation Configuration
 */
interface TokenOptions {
  roomName?: string;
  identity?: string;
  agentName: string;
  metadata?: Record<string, any>;
  roomConfig?: any; // Agent dispatch configuration from client
}

interface TokenResponse {
  token: string;
  url: string;
  roomName: string;
}

/**
 * Generates a LiveKit access token with agent dispatch
 *
 * @param options - Token generation options
 * @returns Token, LiveKit URL, and room name
 */
export async function generateToken(options: TokenOptions): Promise<TokenResponse> {
  const { roomName = generateRoomName(), identity = generateIdentity(), agentName, metadata, roomConfig } = options;

  // Validate required environment variables
  const livekitUrl = process.env.LIVEKIT_URL;
  const apiKey = process.env.LIVEKIT_API_KEY;
  const apiSecret = process.env.LIVEKIT_API_SECRET;

  if (!livekitUrl || !apiKey || !apiSecret) {
    throw new Error('Missing required LiveKit credentials in environment variables');
  }

  // Create access token
  const token = new AccessToken(apiKey, apiSecret, {
    identity,
    // Token valid for 24 hours
    ttl: '24h',
  });

  // Grant permissions for the room
  token.addGrant({
    roomJoin: true,
    room: roomName,
    canPublish: true,
    canPublishData: true,
    canSubscribe: true,
  });

  // Add metadata if provided
  if (metadata) {
    token.metadata = JSON.stringify(metadata);
  }

  // Apply room configuration with agent dispatch
  // The client sends room_config with agents array
  if (roomConfig && roomConfig.agents && roomConfig.agents.length > 0) {
    // Convert agents array to proper RoomAgentDispatch objects
    const agentDispatches = roomConfig.agents.map((agent: any) =>
      new RoomAgentDispatch({
        agentName: agent.agent_name || agent.agentName,
        metadata: agent.metadata || '',
      })
    );

    token.roomConfig = new RoomConfiguration({
      agents: agentDispatches,
    });

    console.log(`Agent dispatch configured for room: ${roomName}`, {
      agents: agentDispatches.map(a => ({ agentName: a.agentName, metadata: a.metadata }))
    });
  }

  // Generate JWT token
  const jwt = await token.toJwt();

  // Create room with agent dispatch
  // This ensures the agent joins when a participant connects
  try {
    const roomService = new RoomServiceClient(livekitUrl, apiKey, apiSecret);

    // Create room
    const room = await roomService.createRoom({
      name: roomName,
      // Auto-delete room after 30 minutes of inactivity
      emptyTimeout: 1800, // 30 minutes in seconds
      // Maximum room duration: 2 hours
      maxParticipants: 10,
      metadata: JSON.stringify({
        agentName,
        createdAt: new Date().toISOString(),
      }),
    });

    console.log(`Room created: ${roomName} with agent: ${agentName}`);

    // Explicitly dispatch agent to the room
    try {
      const agentDispatchClient = new AgentDispatchClient(livekitUrl, apiKey, apiSecret);
      const dispatch = await agentDispatchClient.createDispatch(roomName, agentName, {
        metadata: JSON.stringify({ createdAt: new Date().toISOString() }),
      });
      console.log(`Agent dispatched: ${agentName} to room ${roomName}`, dispatch);
    } catch (dispatchError) {
      console.error(`Failed to dispatch agent:`, dispatchError);
    }
  } catch (error) {
    // Room might already exist, which is fine
    if (error instanceof Error && !error.message.includes('already exists')) {
      console.warn(`Warning creating room: ${error.message}`);
    }
  }

  return {
    token: jwt,
    url: livekitUrl,
    roomName,
  };
}

/**
 * Generates a unique room name
 */
function generateRoomName(): string {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  return `latte-art-${timestamp}-${random}`;
}

/**
 * Generates a unique user identity
 */
function generateIdentity(): string {
  return `user-${randomUUID()}`;
}

/**
 * Future: Verify authentication token (JWT, OAuth, etc.)
 *
 * Placeholder for user authentication integration
 */
// export async function verifyAuthToken(token: string): Promise<any> {
//   // Implement JWT verification here
//   // Example with jsonwebtoken:
//   // const decoded = jwt.verify(token, process.env.JWT_SECRET!);
//   // return decoded;
//   throw new Error('Not implemented');
// }
