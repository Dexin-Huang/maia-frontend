'use client'

import React, { useState, useEffect, useRef } from 'react'
import { useVolumetricStore } from '../store/useVolumetricStore'
import { Canvas } from '@react-three/fiber'
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei'
import Nucleus from './Nucleus'
import TechText from './TechText'
import InitializeFrame from './InitializeFrame'
import { PerceptionIcon, InferenceIcon, SimulacraIcon } from './TechIcons'

interface DashboardProps {
    onStreamStart: (file: File, options?: { maxFrames?: number; preset?: 'conservative' | 'balanced' | 'responsive' }) => Promise<void>
}

export default function Dashboard({ onStreamStart }: DashboardProps) {
    const { mode, startStreaming, checkBackendStatus, isBackendHealthy } = useVolumetricStore()
    const [isDragging, setIsDragging] = useState(false)
    const [isHovered, setIsHovered] = useState(false)
    const [isProcessing, setIsProcessing] = useState(false)
    const [selectedFile, setSelectedFile] = useState<File | null>(null)
    const [previewUrl, setPreviewUrl] = useState<string | null>(null)
    const [metrics, setMetrics] = useState({
        activeModel: 'SAM3D',
        precision: 'FP16',
        latentDim: '1024',
        context: '32K'
    })
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [time, setTime] = useState('')

    const isActive = (isDragging || isHovered || !!selectedFile) && !isProcessing

    useEffect(() => {
        checkBackendStatus()
        const timer = setInterval(() => {
            const now = new Date()
            // HH:MM format
            setTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }))
        }, 1000)
        return () => clearInterval(timer)
    }, [checkBackendStatus])

    // Memory Cleanup: Revoke object URL when previewUrl changes or component unmounts
    useEffect(() => {
        return () => {
            if (previewUrl) {
                URL.revokeObjectURL(previewUrl)
            }
        }
    }, [previewUrl])

    const extractVideoMetadata = (file: File) => {
        const url = URL.createObjectURL(file)
        const video = document.createElement('video')
        video.preload = 'metadata'
        video.onloadedmetadata = () => {
            window.URL.revokeObjectURL(url)
            setMetrics({
                activeModel: 'SAM3D-V2', // Upgrade model for active state
                precision: file.type.split('/')[1].toUpperCase(), // e.g. MP4
                latentDim: `${video.videoWidth}x${video.videoHeight}`,
                context: `${Math.round(video.duration)}s`
            })
        }
        video.src = url
    }

    const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (file) {
            setSelectedFile(file)
            setPreviewUrl(URL.createObjectURL(file))
            extractVideoMetadata(file)
        }
    }

    const handleReset = (e: React.MouseEvent) => {
        e.stopPropagation()
        setSelectedFile(null)
        setPreviewUrl(null)
        setMetrics({
            activeModel: 'SAM3D',
            precision: 'FP16',
            latentDim: '1024',
            context: '32K'
        })
        if (fileInputRef.current) {
            fileInputRef.current.value = ''
        }
    }

    const handleInitialize = async () => {
        if (!selectedFile) return

        setIsProcessing(true)

        // Wait for Nucleus explosion (1.5s)
        await new Promise(resolve => setTimeout(resolve, 1500))

        // Switch to scene immediately (Grid Construction)
        useVolumetricStore.getState().setMode('scene')

        // Start streaming
        startStreaming(selectedFile)
        onStreamStart(selectedFile, { preset: 'balanced' })
    }

    const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(true)
    }

    const handleDragLeave = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
    }

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault()
        setIsDragging(false)
        const file = e.dataTransfer.files?.[0]
        if (file && file.type.startsWith('video/')) {
            setSelectedFile(file)
            setPreviewUrl(URL.createObjectURL(file))
            extractVideoMetadata(file)
        }
    }

    const handleTestWarp = async () => {
        setIsProcessing(true)

        // Wait for Nucleus explosion (1.5s)
        await new Promise(resolve => setTimeout(resolve, 1500))

        // Switch to scene (Grid Construction)
        useVolumetricStore.getState().setMode('scene')

        // Start test data simulation
        useVolumetricStore.getState().startTestSequence()
    }

    return (
        <div className="relative z-10 flex flex-col items-center justify-center min-h-screen overflow-hidden font-sci-body bg-slate-500 selection:bg-cyan-400/30">
            {/* Background - Clean solid
                Design Philosophy: Direct system interface with no glass simulation.
                slate-500 provides clean, modern feel while maintaining contrast for white text.
                No gradients, no effects - pure optical clarity. */}
            <div className="absolute inset-0 overflow-hidden pointer-events-none z-0">
                <div className="absolute inset-0 bg-slate-900" />
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800/50 via-slate-900/50 to-black/50" />
            </div>

            {/* Void Expansion Overlay - Event Horizon */}
            {/* Expands from center to consume the screen */}
            <div
                className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-[#0f172a] rounded-full pointer-events-none z-[100] transition-transform duration-[1500ms] ease-in ${isProcessing ? 'scale-[300]' : 'scale-0'
                    }`}
                style={{ width: '10px', height: '10px' }}
            />

            {/* Debug Controls */}
            <div className="absolute bottom-4 right-4 z-50 opacity-30 hover:opacity-100 transition-opacity">
                <button
                    onClick={handleTestWarp}
                    className="text-[10px] uppercase tracking-widest text-white/40 hover:text-white border border-white/10 hover:border-white/40 px-3 py-1 transition-all"
                >
                    Test Warp
                </button>
            </div>

            {/* 3D Canvas - Nucleus floating directly in space
                z-index: 5 positions Nucleus ABOVE background but BELOW UI elements (z-20).
                Pure white Nucleus maintains minimal aesthetic with no color distractions.
                Scales up on drag interaction for visual feedback. */}
            <div className="absolute inset-0 z-[5]">
                <Canvas>
                    <PerspectiveCamera makeDefault position={[0, 0, 14]} />
                    <ambientLight intensity={0.5} />
                    <pointLight position={[10, 10, 10]} intensity={1} color="#ffffff" />
                    <React.Suspense fallback={null}>
                        <Nucleus isHovered={isActive} isProcessing={isProcessing} previewUrl={previewUrl} />
                        <Environment preset="city" />
                    </React.Suspense>
                    <OrbitControls enableZoom={false} autoRotate={!selectedFile} autoRotateSpeed={0.5} />
                </Canvas>
            </div>

            {/* Top Bar */}
            <div className="absolute top-0 left-0 w-full p-8 flex justify-between items-start z-20 animate-fade-in">
                <div className="flex flex-col space-y-1">
                    <span className="font-light text-2xl tracking-tight text-white/90 glow-text-white">NVWA.LAB</span>
                    <div className="flex items-center space-x-2">
                        <div className={`w-2 h-2 rounded-full ${isBackendHealthy ? 'bg-white shadow-[0_0_8px_rgba(255,255,255,0.8)] animate-pulse' : 'bg-white/40'}`} />
                        <span className="text-xs text-white/40 tracking-wide">SYSTEM {isBackendHealthy ? 'ONLINE' : 'OFFLINE'}</span>
                    </div>
                </div>
                <div className="text-right">
                    <span className="text-[10px] text-white/40 uppercase tracking-widest">LOCAL TIME</span>
                    <div className="font-light text-xl text-white/90 tracking-widest tabular-nums">{time}</div>
                </div>
            </div>

            {/* Main Content */}
            {mode === 'upload' && (
                <div className="w-full h-full flex items-center justify-center relative z-20">

                    {/* Left Data Cluster
                        Display-only system specifications aligned to the right.
                        Hidden on screens < xl to maintain clean mobile layout.
                        White text with opacity variations (40% labels, 90% values).
                        Simple 1px dividers maintain geometric structure. */}
                    {/* Left Data Cluster */}
                    <div className={`hidden xl:flex absolute left-24 top-1/2 -translate-y-1/2 flex-col space-y-8 text-right w-80 pointer-events-none ${isProcessing ? 'animate-warp-out' : 'animate-fade-in'}`} style={{ animationDelay: '0.2s' }}>
                        {/* Metric 1 */}
                        {/* Metric 1 */}
                        <div>
                            <p className="text-[10px] uppercase text-white/40 tracking-wider mb-2">Active Model</p>
                            <div className="text-2xl font-light text-white/90 glow-text-white">
                                <TechText text={metrics.activeModel} />
                            </div>
                            <div className="w-full h-px gradient-divider mt-3" />
                        </div>

                        {/* Metric 2 */}
                        <div>
                            <p className="text-[10px] uppercase text-white/40 tracking-wider mb-2">Format</p>
                            <div className="text-2xl font-light text-white/90 glow-text-white">
                                <TechText text={metrics.precision} />
                            </div>
                            <div className="w-full h-px gradient-divider mt-3" />
                        </div>
                    </div>

                    {/* Center - Interaction Zone */}
                    <div className="relative w-[800px] h-[800px] flex items-center justify-center">
                        {/* Center Text / Button */}
                        {/* Center Text / Button */}
                        <div
                            className={`absolute z-20 flex flex-col items-center justify-center pointer-events-none transition-all duration-500 translate-y-[28rem] ${isProcessing ? 'animate-warp-out' : ''}`}
                        >
                            {selectedFile ? (
                                <div className="flex flex-col items-center space-y-6 pointer-events-auto">
                                    <div
                                        className="relative group cursor-pointer"
                                        onClick={handleInitialize}
                                    >
                                        <InitializeFrame className="w-[600px] h-[80px] text-white transition-all duration-500 group-hover:drop-shadow-[0_0_30px_rgba(255,255,255,0.6)]" />
                                        <div className="absolute inset-0 flex items-center justify-center">
                                            <span className="text-3xl tracking-[0.3em] font-light text-white transition-all duration-500 group-hover:text-white group-hover:drop-shadow-[0_0_10px_rgba(255,255,255,0.8)]">
                                                <TechText text="INITIALIZE SEQUENCE" scrambleSpeed={20} />
                                            </span>
                                        </div>
                                    </div>
                                    <button
                                        onClick={handleReset}
                                        className="text-[10px] tracking-[0.2em] text-white/30 hover:text-white transition-colors duration-300 uppercase font-light"
                                    >
                                        Reset Selection
                                    </button>
                                </div>
                            ) : (
                                <h1 className="text-5xl font-light tracking-[0.5em] bg-gradient-to-b from-white via-white/90 to-white/40 bg-clip-text text-transparent drop-shadow-[0_20px_30px_rgba(0,0,0,0.8)] glow-text-white transition-all duration-500">
                                    {isDragging ? 'DROP FILE' : 'UPLOAD VIDEO'}
                                </h1>
                            )}
                        </div>
                        <div
                            className={`absolute inset-0 z-10 flex flex-col items-center justify-center cursor-pointer transition-all duration-500 rounded-full ${!selectedFile ? 'hover:shadow-[0_0_200px_rgba(255,255,255,0.15)]' : ''}`}
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={handleDrop}
                            onMouseEnter={() => setIsHovered(true)}
                            onMouseLeave={() => setIsHovered(false)}
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <input
                                type="file"
                                ref={fileInputRef}
                                className="hidden"
                                accept="video/*"
                                onChange={handleFileSelect}
                            />
                        </div>
                    </div>

                    {/* Right Data Cluster */}
                    <div className={`hidden xl:flex absolute right-24 top-1/2 -translate-y-1/2 flex-col space-y-8 text-left w-80 pointer-events-none ${isProcessing ? 'animate-fade-out' : 'animate-fade-in'}`} style={{ animationDelay: '0.4s' }}>
                        {/* Metric 1 */}
                        {/* Metric 1 */}
                        <div>
                            <p className="text-[10px] uppercase text-white/40 tracking-wider mb-2">Resolution</p>
                            <div className="text-2xl font-light text-white/90 glow-text-white">
                                <TechText text={metrics.latentDim} />
                            </div>
                            <div className="w-full h-px gradient-divider mt-3" />
                        </div>

                        {/* Metric 2 */}
                        <div>
                            <p className="text-[10px] uppercase text-white/40 tracking-wider mb-2">Duration</p>
                            <div className="flex items-baseline space-x-2">
                                <span className="text-2xl font-light text-white/90 glow-text-white">
                                    <TechText text={metrics.context} />
                                </span>
                            </div>
                            <div className="w-full h-px gradient-divider mt-3" />
                        </div>
                    </div>

                </div>
            )}

            {/* Bottom Console - Process Pipeline Indicators
                Shows the three stages of the NVWA pipeline:
                - Perception (Eye): Video input and frame extraction
                - Inference (Zap): SAM3D model processing and SMPL generation
                - Simulacra (Box): 3D mesh reconstruction and rendering
                Process-focused naming reflects actual data flow, not generic tech terms. */}
            <div className={`absolute bottom-12 left-0 w-full flex justify-center items-end pointer-events-none z-20 animate-fade-in ${isProcessing ? 'animate-fade-out' : ''}`} style={{ animationDelay: '0.6s' }}>
                <div className="flex items-center space-x-12">
                    <div className="flex flex-col items-center space-y-2 group cursor-default">
                        <PerceptionIcon className="w-6 h-6 text-white/60 group-hover:text-cyan-400 transition-colors duration-300" />
                        <span className="text-[9px] tracking-widest text-white/40 uppercase group-hover:text-cyan-400/70 transition-colors duration-300">Perception</span>
                    </div>
                    <div className="w-px h-8 gradient-divider" />
                    <div className="flex flex-col items-center space-y-2 group cursor-default">
                        <InferenceIcon className="w-6 h-6 text-white/60 group-hover:text-cyan-400 transition-colors duration-300" />
                        <span className="text-[9px] tracking-widest text-white/40 uppercase group-hover:text-cyan-400/70 transition-colors duration-300">Inference</span>
                    </div>
                    <div className="w-px h-8 gradient-divider" />
                    <div className="flex flex-col items-center space-y-2 group cursor-default">
                        <SimulacraIcon className="w-6 h-6 text-white/60 group-hover:text-cyan-400 transition-colors duration-300" />
                        <span className="text-[9px] tracking-widest text-white/40 uppercase group-hover:text-cyan-400/70 transition-colors duration-300">Simulacra</span>
                    </div>
                </div>
            </div>
        </div>
    )
}

