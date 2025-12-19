import { Canvas } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import SimulacrumField from './SimulacrumField'
import Stage from './Stage'

export default function Scene3D() {
    return (
        <div className="absolute inset-0 z-0 bg-slate-900">
            {/* Background gradient matching Dashboard */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-slate-800/50 via-slate-900/50 to-black/50 pointer-events-none" />

            {/* 3D Canvas */}
            <Canvas shadows camera={{ position: [0, 1.6, 2], fov: 50 }}>
                <SimulacrumField />
                <Stage />
                <OrbitControls
                    target={[0, 1, -2]}
                    enableDamping
                    dampingFactor={0.05}
                    minDistance={1}
                    maxDistance={10}
                />
            </Canvas>
        </div>
    )
}
