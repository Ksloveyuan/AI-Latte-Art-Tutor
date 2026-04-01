<template>
  <div class="voice-session">
    <!-- Connection Status -->
    <div class="mb-4 flex items-center justify-center">
      <div
        class="status-badge"
        :class="{
          'bg-green-500': isConnected,
          'bg-yellow-500': isConnecting,
          'bg-red-500': error,
          'bg-gray-400': !isConnected && !isConnecting && !error,
        }"
      >
        <span v-if="isConnected">Connected</span>
        <span v-else-if="isConnecting">Connecting...</span>
        <span v-else-if="error">Disconnected</span>
        <span v-else>Not Connected</span>
      </div>
    </div>

    <!-- Error Message -->
    <div v-if="error" class="mb-4 p-3 bg-red-100 text-red-700 rounded-lg text-sm">
      {{ error }}
    </div>

    <!-- Session Controls -->
    <div class="flex flex-col gap-3">
      <!-- Start/End Session Buttons -->
      <button
        v-if="!isConnected && !isConnecting"
        @click="handleStart"
        class="btn btn-primary"
        :disabled="isConnecting"
      >
        <svg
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
        Start Lesson
      </button>

      <button
        v-else-if="isConnected"
        @click="handleEnd"
        class="btn btn-danger"
      >
        <svg
          class="w-5 h-5 mr-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M6 18L18 6M6 6l12 12"
          />
        </svg>
        End Lesson
      </button>

      <!-- Microphone Toggle (when connected) -->
      <button
        v-if="isConnected"
        @click="toggleMicrophone"
        class="btn btn-secondary"
      >
        <svg
          v-if="!isMuted"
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
        <svg
          v-else
          class="w-5 h-5 mr-2"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
            clip-rule="evenodd"
          />
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2"
          />
        </svg>
        {{ isMuted ? 'Unmute' : 'Mute' }}
      </button>
    </div>

    <!-- User Audio Level Indicator -->
    <div v-if="isConnected" class="mt-4">
      <div class="text-xs text-gray-500 mb-1">Your Voice Level</div>
      <div class="audio-level-bar">
        <div
          class="audio-level-fill"
          :style="{ width: `${userAudioLevel * 100}%` }"
        ></div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue';

interface Props {
  isConnected: boolean;
  isConnecting: boolean;
  error: string | null;
  userAudioLevel?: number;
}

const props = withDefaults(defineProps<Props>(), {
  userAudioLevel: 0,
});

const emit = defineEmits<{
  start: [];
  end: [];
  toggleMute: [];
}>();

const isMuted = ref(false);

function handleStart() {
  emit('start');
}

function handleEnd() {
  emit('end');
}

function toggleMicrophone() {
  isMuted.value = !isMuted.value;
  emit('toggleMute');
}
</script>

<style scoped>
.voice-session {
  @apply w-full max-w-md;
}

.status-badge {
  @apply px-4 py-2 rounded-full text-white text-sm font-medium flex items-center gap-2;
}

.btn {
  @apply px-6 py-3 rounded-lg font-medium flex items-center justify-center transition-colors;
}

.btn-primary {
  @apply bg-primary-600 text-white hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed;
}

.btn-danger {
  @apply bg-red-600 text-white hover:bg-red-700;
}

.btn-secondary {
  @apply bg-gray-200 text-gray-800 hover:bg-gray-300;
}

.audio-level-bar {
  @apply w-full h-2 bg-gray-200 rounded-full overflow-hidden;
}

.audio-level-fill {
  @apply h-full bg-primary-500 transition-all duration-75;
}
</style>
