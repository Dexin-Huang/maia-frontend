'use client'

export default function InitializeFrame({ className = '' }: { className?: string }) {
    return (
        <svg
            viewBox="0 0 600 80"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={className}
        >
            {/* Top Left Corner */}
            <path
                d="M0 20 V 0 H 20"
                stroke="white"
                strokeWidth="2"
                className="transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            />

            {/* Top Right Corner */}
            <path
                d="M600 20 V 0 H 580"
                stroke="white"
                strokeWidth="2"
                className="transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            />

            {/* Bottom Left Corner */}
            <path
                d="M0 60 V 80 H 20"
                stroke="white"
                strokeWidth="2"
                className="transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            />

            {/* Bottom Right Corner */}
            <path
                d="M600 60 V 80 H 580"
                stroke="white"
                strokeWidth="2"
                className="transition-all duration-300 group-hover:drop-shadow-[0_0_8px_rgba(255,255,255,0.8)]"
            />
        </svg>
    )
}
