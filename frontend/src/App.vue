<template>
  <div id="app" class="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
    <!-- Welcome Screen -->
    <div v-if="!session.state.value.isConnected" class="welcome-screen">
      <div class="welcome-card">
        <!-- Header -->
        <div class="text-center mb-8">
          <div class="mb-4">
            <span class="text-6xl">☕</span>
          </div>
          <h1 class="text-4xl font-bold text-gray-800 mb-2">
            Latte Art Tutor
          </h1>
          <p class="text-gray-600 text-lg">
            Professional Voice AI Instructor
          </p>
        </div>

        <!-- Description -->
        <div class="mb-8">
          <p class="text-gray-700 mb-4">
            Learn latte art techniques, coffee carving, and more through natural voice conversation with your AI instructor.
          </p>
          <div class="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p class="text-sm text-blue-800 font-medium mb-2">
              💡 Try asking:
            </p>
            <ul class="text-sm text-blue-700 space-y-1">
              <li>"Teach me how to make a rosetta"</li>
              <li>"What's the technique for a heart?"</li>
              <li>"Guide me through coffee carving"</li>
              <li>"How do I steam milk properly?"</li>
            </ul>
          </div>
        </div>

        <!-- Resume Session Button (if available) -->
        <button
          v-if="session.state.value.canResume"
          @click="handleResumeSession"
          class="btn btn-secondary w-full mb-3"
        >
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
          </svg>
          Resume Previous Session
        </button>

        <!-- Start Lesson Button -->
        <button
          @click="handleStartSession"
          class="btn btn-primary w-full"
          :disabled="session.state.value.isConnecting"
        >
          <svg
            v-if="!session.state.value.isConnecting"
            class="w-5 h-5 mr-2"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z"
            />
          </svg>
          <span v-if="session.state.value.isConnecting">Connecting...</span>
          <span v-else>Start Lesson</span>
        </button>

        <!-- Error Message -->
        <div
          v-if="session.state.value.error"
          class="mt-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm"
        >
          {{ session.state.value.error }}
        </div>
      </div>
    </div>

    <!-- Active Session Screen -->
    <div v-else class="session-screen">
      <div class="session-container">
        <!-- Header -->
        <div class="session-header">
          <h2 class="text-2xl font-bold text-gray-800">
            ☕ Latte Art Lesson
          </h2>
          <p class="text-sm text-gray-500">
            Room: {{ session.state.value.roomName }}
          </p>
        </div>

        <!-- Main Content -->
        <div class="session-content">
          <!-- Left Column: Visualizer + Controls -->
          <div class="session-main">
            <!-- Audio Visualizer -->
            <div class="visualizer-container">
              <AudioVisualizer
                :audio-level="visualization.agentAudioLevel.value"
                :state="agentState"
              />
            </div>

            <!-- Voice Session Controls -->
            <div class="controls-container">
              <VoiceSession
                :is-connected="session.state.value.isConnected"
                :is-connecting="session.state.value.isConnecting"
                :error="session.state.value.error"
                :user-audio-level="visualization.userAudioLevel.value"
                @start="handleStartSession"
                @end="handleEndSession"
                @toggle-mute="handleToggleMute"
              />
            </div>
          </div>

          <!-- Right Column: Transcript -->
          <div class="session-transcript">
            <TranscriptPanel
              :messages="transcript.messages.value"
              @clear="handleClearTranscript"
            />
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue';
import type { Room } from 'livekit-client';
import { useAgentSession } from '@/composables/useAgentSession';
import { useTranscript } from '@/composables/useTranscript';
import { useAudioVisualization } from '@/composables/useAudioVisualization';
import VoiceSession from '@/components/VoiceSession.vue';
import AudioVisualizer from '@/components/AudioVisualizer.vue';
import TranscriptPanel from '@/components/TranscriptPanel.vue';

// Initialize composables
const session = useAgentSession();
const transcript = useTranscript(
  computed(() => session.room.value as Room | null),
  computed(() => session.state.value.roomName)
);
const visualization = useAudioVisualization(
  computed(() => session.room.value as Room | null)
);

// Agent state (simplified for MVP)
const agentState = ref<'idle' | 'listening' | 'thinking' | 'speaking'>('listening');

// Simulate agent state changes based on audio levels
// In production, this would come from LiveKit agent state events
const updateAgentState = () => {
  if (visualization.agentAudioLevel.value > 0.1) {
    agentState.value = 'speaking';
  } else if (visualization.userAudioLevel.value > 0.1) {
    agentState.value = 'listening';
  } else {
    agentState.value = 'idle';
  }
};

setInterval(updateAgentState, 100);

/**
 * Start a new session
 */
async function handleStartSession() {
  await session.startSession();
}

/**
 * Resume previous session
 */
async function handleResumeSession() {
  await session.resumeSession();
}

/**
 * End current session
 */
async function handleEndSession() {
  await session.endSession();
}

/**
 * Toggle microphone mute
 */
async function handleToggleMute() {
  if (session.room.value) {
    const localParticipant = session.room.value.localParticipant;
    const isMuted = localParticipant.isMicrophoneEnabled;

    // Toggle microphone state
    await localParticipant.setMicrophoneEnabled(!isMuted);
  }
}

/**
 * Clear transcript
 */
function handleClearTranscript() {
  if (confirm('Are you sure you want to clear the conversation history?')) {
    transcript.clearMessages();
  }
}
</script>

<style scoped>
.welcome-screen {
  @apply flex items-center justify-center min-h-screen p-4;
}

.welcome-card {
  @apply bg-white rounded-2xl shadow-xl p-8 max-w-lg w-full;
}

.session-screen {
  @apply min-h-screen p-4 md:p-8;
}

.session-container {
  @apply max-w-7xl mx-auto;
}

.session-header {
  @apply mb-6;
}

.session-content {
  @apply grid grid-cols-1 lg:grid-cols-3 gap-6;
}

.session-main {
  @apply lg:col-span-2 space-y-6;
}

.visualizer-container {
  @apply bg-white rounded-2xl shadow-lg p-6 flex justify-center;
}

.controls-container {
  @apply bg-white rounded-2xl shadow-lg p-6 flex justify-center;
}

.session-transcript {
  @apply lg:col-span-1;
}

.btn {
  @apply px-6 py-3 rounded-lg font-medium flex items-center justify-center transition-colors;
}

.btn-primary {
  @apply bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed;
}

.btn-secondary {
  @apply bg-gray-200 text-gray-800 hover:bg-gray-300;
}
</style>
