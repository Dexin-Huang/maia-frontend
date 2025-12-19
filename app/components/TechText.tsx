'use client'

import { useState, useEffect, useRef } from 'react'

interface TechTextProps {
    text: string
    className?: string
    scrambleSpeed?: number
    revealSpeed?: number
}

const CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789$#@%&'

export default function TechText({
    text,
    className = '',
    scrambleSpeed = 30,
    revealSpeed = 50
}: TechTextProps) {
    const [display, setDisplay] = useState(text)
    const [isScrambling, setIsScrambling] = useState(false)
    const intervalRef = useRef<NodeJS.Timeout | null>(null)

    useEffect(() => {
        // Start scrambling when text changes
        setIsScrambling(true)
        let iteration = 0

        if (intervalRef.current) clearInterval(intervalRef.current)

        intervalRef.current = setInterval(() => {
            setDisplay(prev =>
                text
                    .split('')
                    .map((char, index) => {
                        if (index < iteration) {
                            return text[index]
                        }
                        return CHARS[Math.floor(Math.random() * CHARS.length)]
                    })
                    .join('')
            )

            if (iteration >= text.length) {
                if (intervalRef.current) clearInterval(intervalRef.current)
                setIsScrambling(false)
            }

            iteration += 1 / 3 // Slow down the reveal
        }, scrambleSpeed)

        return () => {
            if (intervalRef.current) clearInterval(intervalRef.current)
        }
    }, [text, scrambleSpeed])

    return (
        <span className={`${className}`}>
            {display}
        </span>
    )
}
