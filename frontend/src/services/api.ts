/**
 * API Service for token generation and backend communication
 */

export interface TokenResponse {
  token: string;
  url: string;
  roomName: string;
}

export interface TokenRequest {
  roomName?: string;
  identity?: string;
}

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

/**
 * Fetches a LiveKit access token from the backend
 * Includes retry logic with exponential backoff
 */
export async function fetchToken(
  request: TokenRequest = {}
): Promise<TokenResponse> {
  const maxRetries = 3;
  let lastError: Error | null = null;

  // Add agent dispatch configuration to room_config
  // Use snake_case for server compatibility (backend will convert)
  const requestBody = {
    ...request,
    room_config: {
      agents: [
        {
          agent_name: 'latte-art-tutor',
          metadata: '',
        },
      ],
    },
  };

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      const response = await fetch(`${API_URL}/api/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: AbortSignal.timeout(10000), // 10 second timeout
      });

      if (!response.ok) {
        throw new Error(
          `Token fetch failed: ${response.status} ${response.statusText}`
        );
      }

      const data: TokenResponse = await response.json();
      return data;
    } catch (error) {
      lastError = error as Error;
      console.error(`Token fetch attempt ${attempt + 1} failed:`, error);

      if (attempt < maxRetries - 1) {
        // Exponential backoff: 1s, 2s, 4s
        const delay = Math.pow(2, attempt) * 1000;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  }

  throw new Error(
    `Failed to fetch token after ${maxRetries} attempts: ${lastError?.message}`
  );
}

/**
 * Checks the health of the backend API
 */
export async function checkHealth(): Promise<boolean> {
  try {
    const response = await fetch(`${API_URL}/health`, {
      signal: AbortSignal.timeout(5000),
    });
    return response.ok;
  } catch (error) {
    console.error('Health check failed:', error);
    return false;
  }
}
