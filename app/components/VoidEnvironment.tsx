'use client'

import { Grid } from '@react-three/drei'

export default function VoidEnvironment() {
    return (
        <>
            {/* Deep black background */}
            <color attach="background" args={['#050505']} />
        </>
    )
}
