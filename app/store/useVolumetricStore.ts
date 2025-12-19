import { create } from 'zustand'
import { checkHealth, SMPLParams } from '../services/api'

// Simplified: only 2 modes - upload or scene (with streaming)
type AppMode = 'upload' | 'scene'

interface VolumetricState {
  mode: AppMode
  videoFile: File | null
  isBackendHealthy: boolean
  error: string | null

  isTransitioning: boolean
  setIsTransitioning: (isTransitioning: boolean) => void

  // Streaming state
  isStreaming: boolean
  streamingFrames: SMPLParams[][]  // Array of frames, each frame is array of people
  faces: number[][] | null
  totalFrames: number | null
  processedFrames: number
  currentFrameIndex: number
  originTransl: number[] | null  // First frame's root position for world-origin centering

  // Playback state
  isPlaying: boolean
  playbackSpeed: number // 1.0 = normal, 0.5 = half speed, etc.
  fps: number // Target FPS (default 30)

  // Actions
  setMode: (mode: AppMode) => void
  reset: () => void
  checkBackendStatus: () => Promise<void>

  // Streaming actions
  startStreaming: (file: File, totalFrames?: number) => void
  addFrame: (frame: SMPLParams[], index: number) => void  // frame is array of people
  replaceAllFrames: (frames: SMPLParams[][]) => void  // Replace with smoothed frames
  setFaces: (faces: number[][]) => void
  setTotalFrames: (total: number) => void
  completeStreaming: () => void
  setError: (error: string) => void

  // Playback actions
  setCurrentFrame: (index: number) => void
  togglePlay: () => void
  setIsPlaying: (isPlaying: boolean) => void
  setPlaybackSpeed: (speed: number) => void
  setFps: (fps: number) => void
  startTestSequence: () => void
}

export const useVolumetricStore = create<VolumetricState>()((set, get) => ({
  // Initial state
  mode: 'upload',
  videoFile: null,
  isBackendHealthy: false,
  error: null,
  isTransitioning: false,

  // Streaming state
  isStreaming: false,
  streamingFrames: [],
  faces: null,
  totalFrames: null,
  processedFrames: 0,
  currentFrameIndex: 0,
  originTransl: null,

  // Playback state
  isPlaying: false,
  playbackSpeed: 1.0,
  fps: 30,

  // Actions
  setMode: (mode) => set({ mode }),
  setIsTransitioning: (isTransitioning) => set({ isTransitioning }),

  reset: () => set({
    mode: 'upload',
    videoFile: null,
    error: null,
    isTransitioning: false,
    isStreaming: false,
    streamingFrames: [],
    faces: null,
    totalFrames: null,
    processedFrames: 0,
    currentFrameIndex: 0,
    originTransl: null,
    isPlaying: false,
    playbackSpeed: 1.0,
    fps: 30,
  }),

  checkBackendStatus: async () => {
    const isHealthy = await checkHealth()
    set({ isBackendHealthy: isHealthy })
  },

  // Streaming actions
  startStreaming: (file: File, totalFrames?: number) => {
    set({
      isTransitioning: true,
      videoFile: file,
      isStreaming: true,
      streamingFrames: [],
      faces: null,
      totalFrames: totalFrames || null,
      processedFrames: 0,
      currentFrameIndex: 0,
      originTransl: null,
      isPlaying: true,
      error: null,
    })
  },

  addFrame: (frame: SMPLParams[], index: number) => {
    set((state) => {
      const newFrames = [...state.streamingFrames]
      newFrames[index] = frame

      // Auto-advance if we were at the end (live tailing) or if it's the first frame
      const shouldAdvance = state.currentFrameIndex === state.processedFrames - 1 || state.processedFrames === 0

      // Capture origin from first frame (world-origin centering for coaching view)
      const newOriginTransl = (index === 0 && frame[0]?.transl)
        ? frame[0].transl
        : state.originTransl

      return {
        streamingFrames: newFrames,
        processedFrames: state.processedFrames + 1,
        currentFrameIndex: shouldAdvance ? index : state.currentFrameIndex,
        originTransl: newOriginTransl
      }
    })
  },

  replaceAllFrames: (frames: SMPLParams[][]) => {
    set((state) => {
      // Filter out null/empty frames and update
      const validFrames = frames.filter(f => f && f.length > 0)

      // Recalculate origin from first valid frame
      const newOriginTransl = validFrames[0]?.[0]?.transl || state.originTransl

      return {
        streamingFrames: validFrames,
        processedFrames: validFrames.length,
        originTransl: newOriginTransl,
        // Reset to frame 0 to show smoothed version from start
        currentFrameIndex: 0,
        isPlaying: false,
      }
    })
  },

  setFaces: (faces: number[][]) => {
    set({ faces })
  },

  setTotalFrames: (total: number) => {
    set({ totalFrames: total })
  },

  completeStreaming: () => {
    set({ isStreaming: false })
  },

  setError: (error: string) => {
    set({
      error,
      isStreaming: false,
      isPlaying: false,
    })
  },

  setCurrentFrame: (index: number) => {
    const { processedFrames } = get()
    if (index >= 0 && index < processedFrames) {
      set({ currentFrameIndex: index })
    }
  },

  togglePlay: () => {
    set((state) => ({ isPlaying: !state.isPlaying }))
  },

  setIsPlaying: (isPlaying: boolean) => {
    set({ isPlaying })
  },

  setPlaybackSpeed: (speed: number) => {
    set({ playbackSpeed: speed })
  },

  setFps: (fps: number) => {
    set({ fps })
  },

  // Debug / Test Actions
  startTestSequence: () => {
    set({
      isTransitioning: true,
      processedFrames: 0,
      // mode: 'upload' - Removed to allow Dashboard to control transition
    })

    // Simulate data arrival after 3s to test "Sustain" phase
    setTimeout(() => {
      set({ processedFrames: 1 })
    }, 3000)
  }
}))
