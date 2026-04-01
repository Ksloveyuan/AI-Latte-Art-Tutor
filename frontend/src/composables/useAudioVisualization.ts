import { ref, watch, onUnmounted, type Ref, type ComputedRef } from 'vue';
import type { Room, RemoteTrack } from 'livekit-client';
import { Track } from 'livekit-client';

/**
 * Composable for audio level visualization
 * Analyzes audio tracks and provides reactive audio levels
 */
export function useAudioVisualization(
  room: Ref<Room | null> | ComputedRef<Room | null>
) {
  const agentAudioLevel = ref(0);
  const userAudioLevel = ref(0);

  let animationFrameId: number | null = null;
  let agentAnalyser: AnalyserNode | null = null;
  let userAnalyser: AnalyserNode | null = null;
  let audioContext: AudioContext | null = null;

  /**
   * Set up audio analysis for a track
   */
  function setupAudioAnalysis(
    track: MediaStreamTrack,
    isAgent: boolean
  ): AnalyserNode | null {
    try {
      if (!audioContext) {
        audioContext = new AudioContext();
      }

      const stream = new MediaStream([track]);
      const source = audioContext.createMediaStreamSource(stream);
      const analyser = audioContext.createAnalyser();

      analyser.fftSize = 256;
      source.connect(analyser);

      if (isAgent) {
        agentAnalyser = analyser;
      } else {
        userAnalyser = analyser;
      }

      return analyser;
    } catch (error) {
      console.error('Failed to setup audio analysis:', error);
      return null;
    }
  }

  /**
   * Calculate audio level from analyser
   */
  function getAudioLevel(analyser: AnalyserNode | null): number {
    if (!analyser) return 0;

    const dataArray = new Uint8Array(analyser.frequencyBinCount);
    analyser.getByteFrequencyData(dataArray);

    // Calculate average amplitude
    const sum = dataArray.reduce((acc, val) => acc + val, 0);
    const average = sum / dataArray.length;

    // Normalize to 0-1 range
    return Math.min(average / 128, 1);
  }

  /**
   * Animation loop for updating audio levels
   */
  function updateAudioLevels() {
    agentAudioLevel.value = getAudioLevel(agentAnalyser);
    userAudioLevel.value = getAudioLevel(userAnalyser);

    animationFrameId = requestAnimationFrame(updateAudioLevels);
  }

  /**
   * Start audio visualization
   */
  function start() {
    if (animationFrameId === null) {
      updateAudioLevels();
    }
  }

  /**
   * Stop audio visualization
   */
  function stop() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }

    agentAudioLevel.value = 0;
    userAudioLevel.value = 0;
  }

  /**
   * Clean up audio context and analysers
   */
  function cleanup() {
    stop();

    if (audioContext) {
      audioContext.close();
      audioContext = null;
    }

    agentAnalyser = null;
    userAnalyser = null;
  }

  /**
   * Watch for room changes and set up audio tracks
   */
  watch(
    room,
    (newRoom, oldRoom) => {
      cleanup();

      if (newRoom) {
        // Set up audio analysis for existing tracks
        const setupExistingTracks = () => {
          // Set up audio analysis for remote tracks (agent)
          newRoom.remoteParticipants.forEach((participant) => {
            participant.audioTrackPublications.forEach((publication) => {
              if (publication.track) {
                const track = (publication.track as RemoteTrack).mediaStreamTrack;
                if (track) {
                  setupAudioAnalysis(track, true);
                  console.log('Audio analysis set up for agent track');
                }
              }
            });
          });

          // Set up audio analysis for local track (user)
          newRoom.localParticipant.audioTrackPublications.forEach((publication) => {
            if (publication.track) {
              const track = publication.track.mediaStreamTrack;
              if (track) {
                setupAudioAnalysis(track, false);
                console.log('Audio analysis set up for user track');
              }
            }
          }
          );
        };

        setupExistingTracks();

        // Listen for new tracks being added
        newRoom.on('TrackSubscribed', (track: RemoteTrack, _publication, participant) => {
          if (track.kind === Track.Kind.Audio) {
            const mediaTrack = track.mediaStreamTrack;
            if (mediaTrack && participant) {
              const isAgent = participant.identity?.includes('agent') || false;
              setupAudioAnalysis(mediaTrack, isAgent);
              console.log(`Audio analysis set up for ${isAgent ? 'agent' : 'participant'} track`);
            }
          }
        });

        // Listen for local tracks being published
        newRoom.localParticipant.on('LocalTrackPublished', (publication) => {
          if (publication.track && publication.track.kind === Track.Kind.Audio) {
            const track = publication.track.mediaStreamTrack;
            if (track) {
              setupAudioAnalysis(track, false);
              console.log('Audio analysis set up for local track');
            }
          }
        });

        start();
      }
    },
    { immediate: true }
  );

  /**
   * Cleanup on unmount
   */
  onUnmounted(() => {
    cleanup();
  });

  return {
    agentAudioLevel,
    userAudioLevel,
    start,
    stop,
  };
}
