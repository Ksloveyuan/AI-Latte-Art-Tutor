<template>
  <div class="audio-visualizer">
    <canvas
      ref="canvasRef"
      :width="width"
      :height="height"
      class="visualizer-canvas"
    ></canvas>
    <div class="visualizer-label">{{ stateLabel }}</div>
  </div>
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue';

interface Props {
  audioLevel: number;
  state: 'idle' | 'listening' | 'thinking' | 'speaking';
  width?: number;
  height?: number;
}

const props = withDefaults(defineProps<Props>(), {
  width: 300,
  height: 100,
});

const canvasRef = ref<HTMLCanvasElement | null>(null);
let animationFrameId: number | null = null;

const stateColors = {
  idle: '#9CA3AF', // gray-400
  listening: '#3B82F6', // blue-500
  thinking: '#F59E0B', // amber-500
  speaking: '#10B981', // green-500
};

const stateLabels = {
  idle: 'Ready',
  listening: 'Listening 👂',
  thinking: 'Thinking 🤔',
  speaking: 'Speaking 🗣️',
};

const stateLabel = ref(stateLabels[props.state]);

/**
 * Draw the waveform visualization
 */
function draw() {
  const canvas = canvasRef.value;
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Clear canvas
  ctx.clearRect(0, 0, props.width, props.height);

  // Get color based on state
  const color = stateColors[props.state];

  // Draw waveform bars
  const barCount = 20;
  const barWidth = props.width / barCount;
  const centerY = props.height / 2;

  for (let i = 0; i < barCount; i++) {
    const x = i * barWidth;

    // Create wave effect with audio level
    const phase = (Date.now() / 500) + (i * 0.5);
    const baseHeight = Math.sin(phase) * 20;
    const audioHeight = props.audioLevel * 40;
    const barHeight = Math.abs(baseHeight) + audioHeight;

    // Draw bar
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.7 + (props.audioLevel * 0.3);
    ctx.fillRect(
      x + barWidth * 0.1,
      centerY - barHeight / 2,
      barWidth * 0.8,
      barHeight
    );
  }

  animationFrameId = requestAnimationFrame(draw);
}

/**
 * Start animation
 */
function startAnimation() {
  if (animationFrameId === null) {
    draw();
  }
}

/**
 * Stop animation
 */
function stopAnimation() {
  if (animationFrameId !== null) {
    cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
  }
}

// Watch for state changes
watch(() => props.state, (newState) => {
  stateLabel.value = stateLabels[newState];
});

// Start animation on mount
onMounted(() => {
  startAnimation();
});

// Stop animation on unmount
onUnmounted(() => {
  stopAnimation();
});
</script>

<style scoped>
.audio-visualizer {
  @apply relative flex flex-col items-center gap-2;
}

.visualizer-canvas {
  @apply rounded-lg bg-gray-100;
}

.visualizer-label {
  @apply text-sm font-medium text-gray-700;
}
</style>
