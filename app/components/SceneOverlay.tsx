'use client'

import { useEffect, useRef, useMemo } from 'react'
import { useVolumetricStore } from '../store/useVolumetricStore'

type ProcessingStage = 'initializing' | 'reconstructing' | 'complete'

/**
 * SourceFeed - Video preview that syncs with current frame
 * Memory safe: creates objectURL once and cleans up on unmount
 */
function SourceFeed({ videoFile, currentFrameIndex, fps }: { videoFile: File, currentFrameIndex: number, fps: number }) {
    const videoRef = useRef<HTMLVideoElement>(null)
    const videoUrlRef = useRef<string | null>(null)

    // Create object URL once and cleanup on unmount
    useEffect(() => {
        videoUrlRef.current = URL.createObjectURL(videoFile)
        if (videoRef.current) {
            videoRef.current.src = videoUrlRef.current
        }
        return () => {
            if (videoUrlRef.current) {
                URL.revokeObjectURL(videoUrlRef.current)
            }
        }
    }, [videoFile])

    // Sync video time with current frame
    useEffect(() => {
        if (videoRef.current && videoUrlRef.current) {
            const targetTime = currentFrameIndex / fps
            if (Math.abs(videoRef.current.currentTime - targetTime) > 0.1) {
                videoRef.current.currentTime = targetTime
            }
        }
    }, [currentFrameIndex, fps])

    return (
        <div className="flex flex-col">
            <p className="text-[10px] uppercase text-white/40 tracking-wider mb-2">Source</p>
            <div className="relative w-56 border border-white/10 bg-black/40">
                <div className="aspect-video">
                    <video
                        ref={videoRef}
                        className="w-full h-full object-cover"
                        muted
                        playsInline
                    />
                </div>
                <div className="absolute bottom-0 left-0 right-0 px-2 py-1 bg-black/60 flex justify-between">
                    <span className="text-[9px] font-mono text-white/50">
                        {currentFrameIndex.toString().padStart(4, '0')}
                    </span>
                    <span className="text-[9px] font-mono text-white/30">
                        {fps}FPS
                    </span>
                </div>
            </div>
        </div>
    )
}

export default function SceneOverlay() {
    const {
        videoFile,
        processedFrames,
        totalFrames,
        isStreaming,
        currentFrameIndex,
        setCurrentFrame,
        isPlaying,
        setIsPlaying,
        togglePlay,
        playbackSpeed,
        setPlaybackSpeed,
        fps,
    } = useVolumetricStore()

    const lastFrameTimeRef = useRef<number>(0)
    const requestRef = useRef<number | null>(null)

    // Determine current processing stage
    const stage: ProcessingStage = useMemo(() => {
        if (processedFrames === 0) return 'initializing'
        if (isStreaming) return 'reconstructing'
        return 'complete'
    }, [processedFrames, isStreaming])

    // Status text based on stage
    const statusText = useMemo(() => {
        switch (stage) {
            case 'initializing':
                return 'INITIALIZING'
            case 'reconstructing':
                return `RECONSTRUCTING ${processedFrames}/${totalFrames || '...'}`
            case 'complete':
                return 'SEQUENCE READY'
        }
    }, [stage, processedFrames, totalFrames])

    // Refs for animation to avoid re-creating the loop
    const playbackRef = useRef({ isPlaying, processedFrames, fps, playbackSpeed })

    useEffect(() => {
        playbackRef.current = { isPlaying, processedFrames, fps, playbackSpeed }
    }, [isPlaying, processedFrames, fps, playbackSpeed])

    // Single animation loop
    useEffect(() => {
        const animate = (time: number) => {
            const { isPlaying, processedFrames, fps, playbackSpeed } = playbackRef.current

            if (isPlaying && processedFrames > 0) {
                const frameDuration = 1000 / (fps * playbackSpeed)

                if (time - lastFrameTimeRef.current >= frameDuration) {
                    const state = useVolumetricStore.getState()
                    const nextFrame = state.currentFrameIndex + 1

                    if (nextFrame < processedFrames) {
                        setCurrentFrame(nextFrame)
                    } else {
                        setIsPlaying(false)
                    }
                    lastFrameTimeRef.current = time
                }
            }
            requestRef.current = requestAnimationFrame(animate)
        }

        requestRef.current = requestAnimationFrame(animate)
        return () => {
            if (requestRef.current) cancelAnimationFrame(requestRef.current)
        }
    }, [setCurrentFrame, setIsPlaying])

    return (
        <div className="absolute inset-0 z-20 pointer-events-none font-sci-body overflow-hidden">

            {/* Top Bar - Matches Dashboard layout */}
            <div className="absolute top-0 left-0 w-full p-8 flex justify-between items-start">
                <div className="flex flex-col space-y-1">
                    <span className="font-light text-2xl tracking-tight text-white/90 glow-text-white">SIMULACRUM</span>
                    <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${stage === 'complete' ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)]' : 'bg-white/40 animate-pulse'}`} />
                        <span className="text-xs text-white/40 tracking-wide">{statusText}</span>
                    </div>
                </div>

                {/* Frame Counter - Top Right */}
                <div className="text-right">
                    <span className="text-[10px] text-white/40 uppercase tracking-widest">FRAME</span>
                    <div className="font-light text-xl text-white/90 tracking-widest tabular-nums font-mono">
                        {currentFrameIndex.toString().padStart(4, '0')}
                        <span className="text-white/30 text-sm ml-1">/ {processedFrames}</span>
                    </div>
                </div>
            </div>

            {/* Left Sidebar - Source Feed */}
            {videoFile && (
                <div className="absolute top-32 left-8 pointer-events-auto">
                    <SourceFeed videoFile={videoFile} currentFrameIndex={currentFrameIndex} fps={fps} />
                </div>
            )}

            {/* Bottom Controls */}
            <div className="absolute bottom-12 left-0 w-full px-8">
                <div className="max-w-4xl mx-auto">

                    {/* Timeline Scrubber */}
                    <div className="w-full h-px bg-white/10 relative group mb-6 cursor-pointer pointer-events-auto">
                        <div
                            className="absolute top-0 left-0 h-full bg-white/80 transition-all duration-75"
                            style={{ width: `${(currentFrameIndex / (processedFrames - 1 || 1)) * 100}%` }}
                        />
                        {/* Playhead */}
                        <div
                            className="absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] transition-all duration-75"
                            style={{ left: `calc(${(currentFrameIndex / (processedFrames - 1 || 1)) * 100}% - 4px)` }}
                        />
                        <input
                            type="range"
                            min={0}
                            max={processedFrames > 0 ? processedFrames - 1 : 0}
                            value={currentFrameIndex}
                            onChange={(e) => setCurrentFrame(parseInt(e.target.value))}
                            className="absolute inset-0 w-full h-6 -top-3 opacity-0 cursor-pointer"
                        />
                    </div>

                    {/* Control Row */}
                    <div className="flex items-center justify-between pointer-events-auto">

                        {/* Left: Back */}
                        <button
                            onClick={() => useVolumetricStore.getState().reset()}
                            className="text-[10px] tracking-[0.2em] text-white/30 hover:text-white transition-colors duration-300 uppercase font-light"
                        >
                            EXIT
                        </button>

                        {/* Center: Play/Pause - No container */}
                        <button
                            onClick={togglePlay}
                            className="text-white/60 hover:text-white transition-all duration-300"
                        >
                            {isPlaying ? (
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                    <rect x="6" y="4" width="4" height="16" />
                                    <rect x="14" y="4" width="4" height="16" />
                                </svg>
                            ) : (
                                <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                                    <polygon points="5,3 19,12 5,21" />
                                </svg>
                            )}
                        </button>

                        {/* Right: Speed */}
                        <div className="flex items-center space-x-3">
                            {[0.5, 1, 2].map((speed) => (
                                <button
                                    key={speed}
                                    onClick={() => setPlaybackSpeed(speed)}
                                    className={`text-[10px] tracking-widest transition-all ${playbackSpeed === speed
                                        ? 'text-white'
                                        : 'text-white/30 hover:text-white/60'
                                        }`}
                                >
                                    {speed}X
                                </button>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    )
}
