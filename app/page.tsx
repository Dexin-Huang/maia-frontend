'use client'

import dynamic from 'next/dynamic'
import Dashboard from './components/Dashboard'
import SceneOverlay from './components/SceneOverlay'
import { useVolumetricStore } from './store/useVolumetricStore'
import { useVideoStream } from './hooks/useVideoStream'

// Dynamically import Scene3D with SSR disabled to avoid R3F server-side issues
const Scene3D = dynamic(() => import('./components/Scene3D'), { ssr: false })

export default function Home() {
    const mode = useVolumetricStore((state) => state.mode)
    const { startStream } = useVideoStream()

    return (
        <main className="relative w-full h-screen bg-slate-900 overflow-hidden font-sci-body selection:bg-cyan-400/30">

            {/* 3D Scene - only mount when in scene mode */}
            {mode === 'scene' && (
                <>
                    <Scene3D />
                    <SceneOverlay />
                </>
            )}

            {/* 2D Dashboard - only visible in upload mode */}
            {mode === 'upload' && (
                <div className="absolute inset-0 z-10">
                    <Dashboard onStreamStart={startStream} />
                </div>
            )}
        </main>
    )
}
