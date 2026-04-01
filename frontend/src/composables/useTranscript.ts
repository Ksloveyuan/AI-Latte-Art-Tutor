import { ref, watch, onMounted, type Ref, type ComputedRef, unref } from 'vue';
import type { Room } from 'livekit-client';
import { RoomEvent, DataPacket_Kind } from 'livekit-client';

export interface TranscriptMessage {
  id: string;
  role: 'user' | 'agent';
  text: string;
  timestamp: Date;
}

const STORAGE_KEY_PREFIX = 'ai-tutor-transcript-';
const MAX_MESSAGES = 100; // Memory limit

/**
 * Composable for managing conversation transcripts
 * Saves to localStorage for session resumption
 */
export function useTranscript(
  room: Ref<Room | null> | ComputedRef<Room | null>,
  roomName: Ref<string | null> | ComputedRef<string | null>
) {
  const messages = ref<TranscriptMessage[]>([]);

  /**
   * Load transcript from localStorage
   */
  function loadFromStorage() {
    const currentRoomName = unref(roomName);
    if (!currentRoomName) return;

    const storageKey = `${STORAGE_KEY_PREFIX}${currentRoomName}`;
    const stored = localStorage.getItem(storageKey);

    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        // Convert timestamp strings back to Date objects
        messages.value = parsed.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp),
        }));
        console.log(`Loaded ${messages.value.length} messages from storage`);
      } catch (error) {
        console.error('Failed to parse stored transcript:', error);
        localStorage.removeItem(storageKey);
      }
    }
  }

  /**
   * Save transcript to localStorage
   */
  function saveToStorage() {
    const currentRoomName = unref(roomName);
    if (!currentRoomName) return;

    const storageKey = `${STORAGE_KEY_PREFIX}${currentRoomName}`;
    try {
      localStorage.setItem(storageKey, JSON.stringify(messages.value));
    } catch (error) {
      console.error('Failed to save transcript:', error);
    }
  }

  /**
   * Add a message to the transcript
   */
  function addMessage(role: 'user' | 'agent', text: string) {
    const message: TranscriptMessage = {
      id: `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      role,
      text,
      timestamp: new Date(),
    };

    messages.value.push(message);

    // Enforce memory limit
    if (messages.value.length > MAX_MESSAGES) {
      messages.value = messages.value.slice(-MAX_MESSAGES);
    }

    saveToStorage();
  }

  /**
   * Clear all messages
   */
  function clearMessages() {
    messages.value = [];
    const currentRoomName = unref(roomName);
    if (currentRoomName) {
      const storageKey = `${STORAGE_KEY_PREFIX}${currentRoomName}`;
      localStorage.removeItem(storageKey);
    }
  }

  /**
   * Set up LiveKit data channel listeners for transcriptions
   */
  function setupTranscriptionListeners(roomInstance: Room) {
    console.log('Setting up transcription listeners');

    // Listen for transcription data messages
    roomInstance.on(
      RoomEvent.DataReceived,
      (payload: Uint8Array, participant, kind) => {
        console.log('Data received:', {
          kind,
          participantIdentity: participant?.identity,
          payloadSize: payload.length
        });

        if (kind === DataPacket_Kind.RELIABLE) {
          try {
            const text = new TextDecoder().decode(payload);
            console.log('Decoded data:', text);

            try {
              const data = JSON.parse(text);
              console.log('Parsed JSON data:', data);

              // Check if this is a transcription message
              if (data.type === 'transcription' || data.text) {
                const role = participant?.identity.includes('agent')
                  ? 'agent'
                  : 'user';
                const messageText = data.text || data.message || text;
                console.log(`Adding ${role} message:`, messageText);
                addMessage(role, messageText);
              }
            } catch (jsonError) {
              // Not JSON, treat as plain text
              if (text && text.trim().length > 0) {
                const role = participant?.identity.includes('agent')
                  ? 'agent'
                  : 'user';
                console.log(`Adding ${role} message (plain text):`, text);
                addMessage(role, text);
              }
            }
          } catch (decodeError) {
            console.error('Failed to decode data message:', decodeError);
          }
        }
      }
    );

    // Listen for transcriptions via track metadata
    roomInstance.on(RoomEvent.TrackSubscribed, (track, publication, participant) => {
      console.log('Track subscribed:', {
        kind: track.kind,
        participant: participant?.identity,
      });
    });

    // Listen for track muted/unmuted (helps debug voice activity)
    roomInstance.on(RoomEvent.TrackMuted, (publication, participant) => {
      console.log('Track muted:', participant?.identity);
    });

    roomInstance.on(RoomEvent.TrackUnmuted, (publication, participant) => {
      console.log('Track unmuted:', participant?.identity);
    });
  }

  /**
   * Watch for room changes
   */
  watch(
    [room, roomName],
    ([newRoom, newRoomName]) => {
      if (newRoom && newRoomName) {
        loadFromStorage();
        setupTranscriptionListeners(newRoom);
      }
    },
    { immediate: true }
  );

  return {
    messages,
    addMessage,
    clearMessages,
  };
}
