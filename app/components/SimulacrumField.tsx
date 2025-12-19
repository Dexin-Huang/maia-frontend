import { useRef, useMemo } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

const vertexShader = `
varying vec3 vWorldPos;
void main() {
    vec3 pos = position;
    vec4 worldPos = modelMatrix * vec4(pos, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
}
`

const fragmentShader = `
varying vec3 vWorldPos;
uniform float uProgress;
uniform float uTime;
uniform vec3 uColor;
uniform vec3 uSectionColor;

void main() {
    // Grid Logic - Standard Units
    float cellSize = 1.0;      // 1 meter cells
    float sectionSize = 10.0;  // 10 meter sections
    float fadeDistance = 400.0; // Fade out at 400m

    vec2 coord = vWorldPos.xz;
    
    // Anti-aliased grid lines
    vec2 grid = abs(fract(coord / cellSize - 0.5) - 0.5) / fwidth(coord / cellSize);
    float line = min(grid.x, grid.y);
    float gridAlpha = 1.0 - min(line, 1.0);

    // Sections (Thicker lines)
    vec2 section = abs(fract(coord / sectionSize - 0.5) - 0.5) / fwidth(coord / sectionSize);
    float sectionLine = min(section.x, section.y);
    float sectionAlpha = 1.0 - min(sectionLine, 1.0);

    // Color mixing
    vec3 finalColor = mix(uColor, uSectionColor, sectionAlpha);
    
    // Alpha mixing: Holographic feel (fainter, additive)
    // Minor lines very faint (5%), Sections visible but transparent (30%)
    float alpha = max(gridAlpha * 0.05, sectionAlpha * 0.3);

    // Manhattan Distance Expansion (Diamond Shape)
    // d = |x| + |z|
    float dist = abs(vWorldPos.x) + abs(vWorldPos.z);
    
    // Expansion Logic
    // We want it to look like it expands to infinity.
    // Map progress 0->1 to a very large radius.
    float maxDist = 600.0; 
    float currentRadius = uProgress * maxDist;
    
    // Expansion Mask
    // Sharp leading edge, smooth trailing
    float expansionAlpha = 1.0 - smoothstep(currentRadius, currentRadius + 2.0, dist);
    
    // Glowing Leading Edge
    float edgeWidth = 2.0;
    float edgeGlow = smoothstep(currentRadius - edgeWidth, currentRadius, dist) * expansionAlpha;
    
    // Distance Fading (Horizon)
    float viewDist = length(vWorldPos.xz);
    float fade = 1.0 - smoothstep(fadeDistance * 0.5, fadeDistance, viewDist);

    // Combine
    alpha *= expansionAlpha * fade;
    
    // Add glow to color
    finalColor += vec3(1.0, 1.0, 1.0) * edgeGlow * 2.0; // White glow at the edge

    if (alpha < 0.001) discard;

    gl_FragColor = vec4(finalColor, alpha);
}
`

export default function SimulacrumField() {
    const materialRef = useRef<THREE.ShaderMaterial>(null)
    const progressRef = useRef(0)

    useFrame((state, delta) => {
        if (progressRef.current < 1) {
            // Slower, more majestic expansion for the infinite feel
            progressRef.current = Math.min(progressRef.current + delta * 0.3, 1)

            if (materialRef.current) {
                materialRef.current.uniforms.uProgress.value = progressRef.current
                materialRef.current.uniforms.uTime.value = state.clock.elapsedTime
            }
        }
    })

    const uniforms = useMemo(() => ({
        uProgress: { value: 0 },
        uTime: { value: 0 },
        uColor: { value: new THREE.Color('#ffffff') }, // White
        uSectionColor: { value: new THREE.Color('#ffffff') } // White
    }), [])

    return (
        <>
            {/* Background matching Dashboard slate-900 */}
            <color attach="background" args={['#0f172a']} />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
                <planeGeometry args={[2000, 2000]} />
                <shaderMaterial
                    ref={materialRef}
                    vertexShader={vertexShader}
                    fragmentShader={fragmentShader}
                    uniforms={uniforms}
                    transparent
                    depthWrite={false}
                    side={THREE.DoubleSide}
                    blending={THREE.AdditiveBlending}
                />
            </mesh>

            {/* Ambient Glow - White/Neutral matching Dashboard */}
            <pointLight position={[0, 2, 0]} intensity={2} color="#ffffff" distance={10} decay={2} />
            <ambientLight intensity={0.6} color="#0f172a" />
        </>
    )
}
