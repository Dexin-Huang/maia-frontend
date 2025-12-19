import React from 'react'

interface IconProps {
    className?: string
}

export const PerceptionIcon = ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.5))' }}>
        {/* Outer Brackets */}
        <path d="M4 8V6a2 2 0 0 1 2-2h2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M16 4h2a2 2 0 0 1 2 2v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M20 16v2a2 2 0 0 1-2 2h-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 20H6a2 2 0 0 1-2-2v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Eye Shape */}
        <path d="M2 12c.5-1 4-6 10-6s9.5 5 10 6c-.5 1-4 6-10 6s-9.5-5-10-6z" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="opacity-80" />

        {/* Pupil with Tech Detail */}
        <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="12" cy="12" r="1" fill="currentColor" className="animate-pulse" />

        {/* Scanning Line */}
        <path d="M12 5v2 M12 17v2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="opacity-50" />
    </svg>
)

export const InferenceIcon = ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.5))' }}>
        {/* Chip Body */}
        <rect x="5" y="5" width="14" height="14" rx="2" stroke="currentColor" strokeWidth="1.5" />

        {/* Pins - Top/Bottom */}
        <path d="M8 5V3 M12 5V3 M16 5V3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M8 21v-2 M12 21v-2 M16 21v-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Pins - Left/Right */}
        <path d="M5 8H3 M5 12H3 M5 16H3" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M21 8h-2 M21 12h-2 M21 16h-2" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Internal Circuitry */}
        <path d="M9 9h6v6H9z" stroke="currentColor" strokeWidth="1" className="opacity-50" />
        <path d="M12 9v-2 M12 17v-2 M9 12h-2 M17 12h-2" stroke="currentColor" strokeWidth="1" className="opacity-50" />

        {/* Processing Core */}
        <rect x="10.5" y="10.5" width="3" height="3" fill="currentColor" className="animate-pulse" />
    </svg>
)

export const SimulacraIcon = ({ className }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg" className={className} style={{ filter: 'drop-shadow(0 0 4px rgba(255, 255, 255, 0.5))' }}>
        {/* Isometric Cube */}
        <path d="M12 3l8.66 5v10L12 23l-8.66-5V8L12 3z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M12 3v10" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 13l8.66 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M12 13L3.34 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />

        {/* Inner Geometry */}
        <path d="M12 8l4 2.5v4.5l-4 2.5l-4-2.5v-4.5l4-2.5z" stroke="currentColor" strokeWidth="1" className="opacity-60" />
        <circle cx="12" cy="13" r="1.5" fill="currentColor" className="animate-pulse" />
    </svg>
)
