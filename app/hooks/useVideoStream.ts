/**
 * React Hook for consuming SSE video processing stream
 *
 * Usage:
 * const { startStream, isConnected, error } = useVideoStream()
 * startStream(videoFile)
 */

import { useEffect, useRef, useCallback } from 'react'
import { useVolumetricStore } from '../store/useVolumetricStore'
import { SMPLParams } from '../services/api'

export function useVideoStream() {
  const { addFrame, replaceAllFrames, setTotalFrames, setFaces, completeStreaming, setError } = useVolumetricStore()
  const eventSourceRef = useRef<AbortController | null>(null)

  // Start streaming video processing
  const startStream = useCallback(
    async (
      videoFile: File,
      options: {
        maxFrames?: number
        preset?: 'conservative' | 'balanced' | 'responsive'
      } = {}
    ) => {
      // Cancel any existing stream
      if (eventSourceRef.current) {
        eventSourceRef.current.abort()
      }

      const controller = new AbortController()
      eventSourceRef.current = controller

      console.log('[useVideoStream] Starting stream for:', videoFile.name)

      try {
        // Prepare form data
        const formData = new FormData()
        formData.append('file', videoFile)

        if (options.maxFrames) {
          formData.append('max_frames', options.maxFrames.toString())
        }
        if (options.preset) {
          formData.append('preset', options.preset)
        }

        // Connect to SSE stream (backend API)
        const apiBase = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:8000'
        const response = await fetch(`${apiBase}/sam3d/body/process_stream`, {
          method: 'POST',
          body: formData,
          signal: controller.signal,
        })

        if (!response.ok) {
          const errorText = await response.text()
          throw new Error(`HTTP ${response.status}: ${errorText}`)
        }

        if (!response.body) {
          throw new Error('Response body is null')
        }

        // Read the stream
        const reader = response.body.getReader()
        const decoder = new TextDecoder()
        let buffer = ''

        while (true) {
          const { done, value } = await reader.read()

          if (done) {
            console.log('[useVideoStream] Stream ended')
            break
          }

          // Decode chunk and add to buffer
          buffer += decoder.decode(value, { stream: true })

          // Process complete SSE events (format: "data: {...}\n\n")
          const lines = buffer.split('\n')
          buffer = lines.pop() || '' // Keep incomplete line in buffer

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const jsonStr = line.slice(6) // Remove "data: " prefix

              try {
                const event = JSON.parse(jsonStr)

                switch (event.type) {
                  case 'init': {
                    // Faces and total_frames sent upfront
                    if (event.total_frames) {
                      setTotalFrames(event.total_frames)
                    }
                    if (event.faces) {
                      setFaces(event.faces)
                    }
                    break
                  }

                  case 'frame': {
                    // Store frame data with all detected people
                    if (event.people && Array.isArray(event.people)) {
                      addFrame(event.people, event.frame_index)
                    }
                    break
                  }

                  case 'progress': {
                    // Progress updates handled by store
                    break
                  }

                  case 'smoothing': {
                    console.log('[useVideoStream] Smoothing started:', event.num_frames, 'frames')
                    break
                  }

                  case 'smoothed': {
                    // Replace raw frames with smoothed version
                    console.log('[useVideoStream] Received smoothed frames')
                    if (event.frames && Array.isArray(event.frames)) {
                      replaceAllFrames(event.frames)
                    }
                    break
                  }

                  case 'complete': {
                    console.log('[useVideoStream] Processing complete! Smoothed:', event.smoothed)
                    completeStreaming()
                    return // Exit the stream
                  }

                  case 'error': {
                    console.error('[useVideoStream] Server error:', event.message)
                    setError(event.message || 'Server error occurred')
                    return // Exit the stream
                  }

                  default:
                    console.warn(`[useVideoStream] Unknown event type: ${event.type}`)
                }
              } catch (parseError) {
                console.error('[useVideoStream] Failed to parse event:', parseError, jsonStr)
              }
            }
          }
        }
      } catch (error: any) {
        if (error.name === 'AbortError') {
          console.log('[useVideoStream] Stream aborted by user')
        } else {
          console.error('[useVideoStream] Stream error:', error)
          setError(error.message || 'Failed to process video')
        }
      } finally {
        eventSourceRef.current = null
      }
    },
    [addFrame, replaceAllFrames, setTotalFrames, setFaces, completeStreaming, setError]
  )

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (eventSourceRef.current) {
        eventSourceRef.current.abort()
      }
    }
  }, [])

  return {
    startStream,
    isConnected: eventSourceRef.current !== null,
  }
}
