import { ref, onUnmounted } from 'vue';
import { Room, RoomEvent, Track, createLocalAudioTrack } from 'livekit-client';
import { fetchToken } from '@/services/api';

export interface SessionState {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  roomName: string | null;
  canResume: boolean;
}

const STORAGE_KEY = 'ai-tutor-session';
const SESSION_TIMEOUT = Number(import.meta.env.VITE_SESSION_TIMEOUT_MS) || 1800000; // 30 minutes

interface StoredSession {
  roomName: string;
  timestamp: number;
}

/**
 * Composable for managing LiveKit agent session
 * Supports session resumption via localStorage
 */
export function useAgentSession() {
  const state = ref<SessionState>({
    isConnected: false,
    isConnecting: false,
    error: null,
    roomName: null,
    canResume: false,
  });

  const room = ref<Room | null>(null);
  const timeoutId = ref<number | null>(null);

  // Check for resumable session on mount
  const storedSession = localStorage.getItem(STORAGE_KEY);
  if (storedSession) {
    try {
      const parsed: StoredSession = JSON.parse(storedSession);
      const elapsed = Date.now() - parsed.timestamp;

      if (elapsed < SESSION_TIMEOUT) {
        state.value.canResume = true;
        state.value.roomName = parsed.roomName;
      } else {
        // Session expired, clear storage
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (error) {
      console.error('Failed to parse stored session:', error);
      localStorage.removeItem(STORAGE_KEY);
    }
  }

  /**
   * Start a new session or resume an existing one
   */
  async function startSession(resumeRoomName?: string) {
    if (state.value.isConnecting || state.value.isConnected) {
      console.warn('Session already active');
      return;
    }

    state.value.isConnecting = true;
    state.value.error = null;

    try {
      // Fetch token (with room name if resuming)
      const tokenData = await fetchToken({
        roomName: resumeRoomName || undefined,
      });

      // Create room instance
      room.value = new Room();

      // Set up event listeners
      setupRoomListeners(room.value);

      // Connect to LiveKit with audio playback
      await room.value.connect(tokenData.url, tokenData.token, {
        autoSubscribe: true,
      });

      // Enable microphone manually with error handling
      try {
        // Create audio track
        const audioTrack = await createLocalAudioTrack({
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        });

        // Publish to room
        await room.value.localParticipant.publishTrack(audioTrack);
        console.log('Microphone enabled and published');
      } catch (micError) {
        console.error('Failed to enable microphone:', micError);
        throw new Error('Failed to enable microphone. Please check permissions.');
      }

      // Start audio playback explicitly (helps with browser autoplay policies)
      try {
        await room.value.startAudio();
        console.log('Audio playback started');
      } catch (audioError) {
        console.warn('Could not start audio automatically:', audioError);
      }

      state.value.isConnected = true;
      state.value.isConnecting = false;
      state.value.roomName = tokenData.roomName;
      state.value.canResume = false;

      // Store session for resumption
      const sessionData: StoredSession = {
        roomName: tokenData.roomName,
        timestamp: Date.now(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessionData));

      // Set up auto-timeout
      startSessionTimeout();

      console.log('Session started:', tokenData.roomName);
    } catch (error) {
      state.value.error =
        error instanceof Error ? error.message : 'Failed to start session';
      state.value.isConnecting = false;
      console.error('Session start failed:', error);
    }
  }

  /**
   * End the current session
   */
  async function endSession() {
    if (room.value) {
      await room.value.disconnect();
      room.value = null;
    }

    clearSessionTimeout();
    localStorage.removeItem(STORAGE_KEY);

    state.value.isConnected = false;
    state.value.isConnecting = false;
    state.value.error = null;
    state.value.roomName = null;
    state.value.canResume = false;

    console.log('Session ended');
  }

  /**
   * Resume a previously stored session
   * Note: This reconnects to the same room. The conversation will continue
   * if the agent is still active, or a new agent will be dispatched.
   */
  async function resumeSession() {
    if (!state.value.canResume || !state.value.roomName) {
      throw new Error('No session available to resume');
    }

    console.log('Resuming session:', state.value.roomName);
    await startSession(state.value.roomName);
  }

  /**
   * Set up room event listeners
   */
  function setupRoomListeners(roomInstance: Room) {
    roomInstance.on(RoomEvent.Disconnected, () => {
      state.value.isConnected = false;
      console.log('Room disconnected');
    });

    roomInstance.on(RoomEvent.Reconnecting, () => {
      state.value.error = 'Reconnecting...';
      console.log('Room reconnecting');
    });

    roomInstance.on(RoomEvent.Reconnected, () => {
      state.value.error = null;
      console.log('Room reconnected');
    });

    roomInstance.on(RoomEvent.TrackSubscribed, (track, _publication, participant) => {
      console.log('Track subscribed:', track.kind, 'from', participant.identity);

      // Auto-play agent audio
      if (track.kind === Track.Kind.Audio) {
        const audioElement = track.attach();
        audioElement.play().catch(err => console.error('Failed to play audio:', err));

        // Log when agent audio track is ready
        if (participant.identity.includes('agent')) {
          console.log('Agent audio track attached and playing');
        }
      }
    });

    roomInstance.on(RoomEvent.ConnectionQualityChanged, (quality, participant) => {
      console.log('Connection quality:', quality, 'for', participant.identity);
    });
  }

  /**
   * Start auto-timeout timer (30 minutes of inactivity)
   */
  function startSessionTimeout() {
    clearSessionTimeout();

    timeoutId.value = window.setTimeout(() => {
      console.log('Session timeout reached');
      state.value.error = 'Session timed out due to inactivity';
      endSession();
    }, SESSION_TIMEOUT);
  }

  /**
   * Clear the session timeout
   */
  function clearSessionTimeout() {
    if (timeoutId.value !== null) {
      clearTimeout(timeoutId.value);
      timeoutId.value = null;
    }
  }

  /**
   * Cleanup on component unmount
   * Note: We don't call endSession() here to allow session resumption
   * The session will timeout naturally after SESSION_TIMEOUT_MS
   * or when the user explicitly clicks "End Session"
   */
  onUnmounted(() => {
    // Disconnect from room but preserve localStorage for resumption
    if (room.value) {
      room.value.disconnect();
      room.value = null;
    }
    clearSessionTimeout();
  });

  return {
    state,
    room,
    startSession,
    endSession,
    resumeSession,
  };
}
