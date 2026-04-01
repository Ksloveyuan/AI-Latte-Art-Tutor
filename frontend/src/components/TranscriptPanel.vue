<template>
  <div class="transcript-panel">
    <div class="transcript-header">
      <h3 class="transcript-title">Conversation</h3>
      <button
        v-if="messages.length > 0"
        @click="$emit('clear')"
        class="btn-clear"
        title="Clear transcript"
      >
        <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
          />
        </svg>
      </button>
    </div>

    <div ref="scrollContainer" class="transcript-messages">
      <div
        v-if="messages.length === 0"
        class="empty-state"
      >
        <svg class="w-12 h-12 text-gray-400 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
          />
        </svg>
        <p class="text-gray-500 text-sm">
          Your conversation will appear here
        </p>
      </div>

      <div
        v-for="message in messages"
        :key="message.id"
        class="message"
        :class="{
          'message-agent': message.role === 'agent',
          'message-user': message.role === 'user',
        }"
      >
        <div class="message-bubble">
          <div class="message-role">
            {{ message.role === 'agent' ? '🎓 Instructor' : '👤 You' }}
          </div>
          <div class="message-text">{{ message.text }}</div>
          <div class="message-time">
            {{ formatTime(message.timestamp) }}
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, nextTick } from 'vue';
import type { TranscriptMessage } from '@/composables/useTranscript';

interface Props {
  messages: TranscriptMessage[];
}

const props = defineProps<Props>();
defineEmits<{
  clear: [];
}>();

const scrollContainer = ref<HTMLElement | null>(null);

/**
 * Format timestamp for display
 */
function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-US', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Scroll to bottom when new messages arrive
 */
function scrollToBottom() {
  nextTick(() => {
    if (scrollContainer.value) {
      scrollContainer.value.scrollTop = scrollContainer.value.scrollHeight;
    }
  });
}

// Watch for new messages and auto-scroll
watch(
  () => props.messages.length,
  () => {
    scrollToBottom();
  }
);
</script>

<style scoped>
.transcript-panel {
  @apply flex flex-col h-full bg-white rounded-lg shadow-sm border border-gray-200;
}

.transcript-header {
  @apply flex items-center justify-between px-4 py-3 border-b border-gray-200;
}

.transcript-title {
  @apply text-lg font-semibold text-gray-800;
}

.btn-clear {
  @apply p-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors;
}

.transcript-messages {
  @apply flex-1 overflow-y-auto p-4 space-y-3;
  max-height: 500px;
}

.empty-state {
  @apply flex flex-col items-center justify-center h-full text-center py-8;
}

.message {
  @apply flex;
}

.message-agent {
  @apply justify-start;
}

.message-user {
  @apply justify-end;
}

.message-bubble {
  @apply max-w-xs md:max-w-md px-4 py-2 rounded-lg;
}

.message-agent .message-bubble {
  @apply bg-gray-100 text-gray-800;
}

.message-user .message-bubble {
  @apply bg-primary-600 text-white;
}

.message-role {
  @apply text-xs font-semibold mb-1;
}

.message-agent .message-role {
  @apply text-gray-600;
}

.message-user .message-role {
  @apply text-primary-100;
}

.message-text {
  @apply text-sm leading-relaxed;
}

.message-time {
  @apply text-xs mt-1 opacity-70;
}

/* Custom scrollbar */
.transcript-messages::-webkit-scrollbar {
  width: 6px;
}

.transcript-messages::-webkit-scrollbar-track {
  @apply bg-gray-100;
}

.transcript-messages::-webkit-scrollbar-thumb {
  @apply bg-gray-300 rounded-full;
}

.transcript-messages::-webkit-scrollbar-thumb:hover {
  @apply bg-gray-400;
}
</style>
