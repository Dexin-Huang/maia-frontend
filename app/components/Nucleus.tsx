'use client'

import { useRef, useMemo, useEffect } from 'react'
import { useFrame } from '@react-three/fiber'
import { useVideoTexture } from '@react-three/drei'
import * as THREE from 'three'

interface NucleusProps {
    isHovered: boolean
    isProcessing: boolean
    previewUrl: string | null
}

export default function Nucleus({ isHovered, isProcessing, previewUrl }: NucleusProps) {
    return (
        <group>
            {previewUrl ? (
                <TransmutingParticles
                    previewUrl={previewUrl}
                    isHovered={isHovered}
                    isProcessing={isProcessing}
                />
            ) : (
                <DefaultNucleus isHovered={isHovered} isProcessing={isProcessing} />
            )}
        </group>
    )
}

function DefaultNucleus({ isHovered, isProcessing }: { isHovered: boolean, isProcessing: boolean }) {
    const outerRef = useRef<THREE.Points>(null)
    const innerRef = useRef<THREE.Points>(null)

    // Animation refs
    const currentScale = useRef(2)
    const currentExpansion = useRef(0)

    useFrame((state, delta) => {
        const t = state.clock.getElapsedTime()
        const lerpSpeed = isProcessing ? delta * 5 : delta * 3

        // Mouse interaction
        const mouseX = state.pointer.x * 0.5
        const mouseY = state.pointer.y * 0.5

        if (outerRef.current) {
            outerRef.current.rotation.x = THREE.MathUtils.lerp(outerRef.current.rotation.x, -mouseY * 0.5, lerpSpeed)
            outerRef.current.rotation.y = THREE.MathUtils.lerp(outerRef.current.rotation.y, mouseX * 0.5, lerpSpeed)
        }

        // Target values
        let targetScale = isHovered ? 5.5 : 2
        let targetExpansion = isHovered ? 9 : 0
        let targetOpacity = isHovered ? 1 : 0.8

        if (isProcessing) {
            targetScale = 0.1
            targetExpansion = 50
            targetOpacity = 0
        }

        currentScale.current = THREE.MathUtils.lerp(currentScale.current, targetScale, lerpSpeed)
        currentExpansion.current = THREE.MathUtils.lerp(currentExpansion.current, targetExpansion, lerpSpeed)

        if (outerRef.current) {
            if (isProcessing) {
                outerRef.current.scale.set(1, 1, currentExpansion.current)
            } else {
                const s = Math.max(0.1, currentScale.current + (currentExpansion.current * 0.5))
                outerRef.current.scale.set(s, s, s)
            }
            outerRef.current.rotation.y += 0.002

            const material = outerRef.current.material as THREE.PointsMaterial
            material.opacity = THREE.MathUtils.lerp(material.opacity, isProcessing ? 0 : (isHovered ? 0.05 : 0.4), lerpSpeed)
        }

        if (innerRef.current) {
            const tremble = isHovered && !isProcessing ? Math.sin(t * 20) * 0.02 : 0
            innerRef.current.rotation.y += isProcessing ? 2.0 : (isHovered ? 0 : -0.01)
            innerRef.current.rotation.x = (Math.cos(t * 0.8) * 0.2) + tremble

            const pulse = (isHovered && !isProcessing) ? (Math.sin(t * 2) * 0.05) : 0
            const s = Math.max(0.01, (currentScale.current * 0.4) + pulse)
            innerRef.current.scale.set(s, s, s)

            const material = innerRef.current.material as THREE.PointsMaterial
            material.opacity = THREE.MathUtils.lerp(material.opacity, targetOpacity, lerpSpeed)
        }
    })

    return (
        <group>
            <points ref={outerRef}>
                <sphereGeometry args={[1.8, 64, 64]} />
                <pointsMaterial color="#ffffff" size={0.02} transparent opacity={0.4} sizeAttenuation={true} />
            </points>
            <points ref={innerRef}>
                <sphereGeometry args={[1, 128, 128]} />
                <pointsMaterial color="#ccfbf1" size={0.015} transparent opacity={0.8} sizeAttenuation={true} />
            </points>
        </group>
    )
}

function TransmutingParticles({ previewUrl, isHovered, isProcessing }: { previewUrl: string, isHovered: boolean, isProcessing: boolean }) {
    const pointsRef = useRef<THREE.Points>(null)
    const texture = useVideoTexture(previewUrl)

    // Particle count
    const count = 128 * 128 // 16k particles

    const uniforms = useMemo(() => ({
        uTime: { value: 0 },
        uProgress: { value: 0 },
        uWarp: { value: 0 },
        uVideoTexture: { value: texture },
        uColor: { value: new THREE.Color('#ccfbf1') }
    }), [texture])

    const geometry = useMemo(() => {
        const geo = new THREE.BufferGeometry()
        const positions = new Float32Array(count * 3)
        const targets = new Float32Array(count * 3)
        const uvs = new Float32Array(count * 2)
        const randoms = new Float32Array(count)

        for (let i = 0; i < count; i++) {
            // Sphere positions (Start)
            const theta = Math.random() * Math.PI * 2
            const phi = Math.acos((Math.random() * 2) - 1)
            const r = 1.5 + (Math.random() * 0.5) // Radius 1.5 - 2.0

            positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
            positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
            positions[i * 3 + 2] = r * Math.cos(phi)

            // Grid positions (Target) - Plane
            // Map i to x,y grid
            const gridX = (i % 128) / 128 // 0 to 1
            const gridY = Math.floor(i / 128) / 128 // 0 to 1

            // Center grid at 0,0 and scale to aspect ratio (approx 16:9)
            // (gridX - 0.5) ensures centering around 0
            const aspect = 16 / 9
            targets[i * 3] = (gridX - 0.5) * 4 * aspect // Width
            targets[i * 3 + 1] = (gridY - 0.5) * 4 // Height
            targets[i * 3 + 2] = 0 // Flat on Z

            // UVs
            uvs[i * 2] = gridX
            uvs[i * 2 + 1] = gridY

            // Randoms for noise
            randoms[i] = Math.random()
        }

        geo.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        geo.setAttribute('aTarget', new THREE.BufferAttribute(targets, 3))
        geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2))
        geo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1))

        return geo
    }, [])

    useFrame((state, delta) => {
        if (pointsRef.current) {
            const material = pointsRef.current.material as THREE.ShaderMaterial
            material.uniforms.uTime.value = state.clock.getElapsedTime()

            // Animate Progress: Slower transition (0.5)
            material.uniforms.uProgress.value = THREE.MathUtils.lerp(material.uniforms.uProgress.value, 1, delta * 0.5)

            // Animate Warp: 0 -> 1 when processing
            const targetWarp = isProcessing ? 1 : 0
            // Faster transition for explosion (delta * 5)
            material.uniforms.uWarp.value = THREE.MathUtils.lerp(material.uniforms.uWarp.value, targetWarp, delta * 5)

            // Always face the camera
            pointsRef.current.lookAt(state.camera.position)
        }
    })

    const vertexShader = `
        uniform float uTime;
        uniform float uProgress;
        uniform float uWarp;
        
        attribute vec3 aTarget;
        attribute float aRandom;
        
        varying vec2 vUv;
        varying float vProgress;
        
        // Simplex 3D Noise 
        // (Simplified for performance)
        vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
        vec4 permute(vec4 x) { return mod289(((x*34.0)+1.0)*x); }
        vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
        float snoise(vec3 v) { 
            const vec2  C = vec2(1.0/6.0, 1.0/3.0) ;
            const vec4  D = vec4(0.0, 0.5, 1.0, 2.0);
            vec3 i  = floor(v + dot(v, C.yyy) );
            vec3 x0 = v - i + dot(i, C.xxx) ;
            vec3 g = step(x0.yzx, x0.xyz);
            vec3 l = 1.0 - g;
            vec3 i1 = min( g.xyz, l.zxy );
            vec3 i2 = max( g.xyz, l.zxy );
            vec3 x1 = x0 - i1 + C.xxx;
            vec3 x2 = x0 - i2 + C.yyy;
            vec3 x3 = x0 - D.yyy;
            i = mod289(i); 
            vec4 p = permute( permute( permute( 
                        i.z + vec4(0.0, i1.z, i2.z, 1.0 ))
                    + i.y + vec4(0.0, i1.y, i2.y, 1.0 )) 
                    + i.x + vec4(0.0, i1.x, i2.x, 1.0 ));
            float n_ = 0.142857142857; 
            vec3  ns = n_ * D.wyz - D.xzx;
            vec4 j = p - 49.0 * floor(p * ns.z * ns.z); 
            vec4 x_ = floor(j * ns.z);
            vec4 y_ = floor(j - 7.0 * x_ ); 
            vec4 x = x_ *ns.x + ns.yyyy;
            vec4 y = y_ *ns.x + ns.yyyy;
            vec4 h = 1.0 - abs(x) - abs(y);
            vec4 b0 = vec4( x.xy, y.xy );
            vec4 b1 = vec4( x.zw, y.zw );
            vec4 s0 = floor(b0)*2.0 + 1.0;
            vec4 s1 = floor(b1)*2.0 + 1.0;
            vec4 sh = -step(h, vec4(0.0));
            vec4 a0 = b0.xzyw + s0.xzyw*sh.xxyy ;
            vec4 a1 = b1.xzyw + s1.xzyw*sh.zzww ;
            vec3 p0 = vec3(a0.xy,h.x);
            vec3 p1 = vec3(a0.zw,h.y);
            vec3 p2 = vec3(a1.xy,h.z);
            vec3 p3 = vec3(a1.zw,h.w);
            vec4 norm = taylorInvSqrt(vec4(dot(p0,p0), dot(p1,p1), dot(p2, p2), dot(p3,p3)));
            p0 *= norm.x;
            p1 *= norm.y;
            p2 *= norm.z;
            p3 *= norm.w;
            vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
            m = m * m;
            return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), 
                                        dot(p2,x2), dot(p3,x3) ) );
        }

        void main() {
            vUv = uv;
            vProgress = uProgress;
            
            // Chaos Factor: High variance during transition
            float chaos = sin(uTime * 2.0 + aRandom * 10.0) * (1.0 - uProgress) * 2.0;
            
            // Swirl Effect
            float angle = snoise(position * 0.5 + uTime * 0.2) * 3.14 * chaos;
            vec3 noiseOffset = vec3(cos(angle), sin(angle), 0.0) * chaos;

            // Delay transition for some particles based on random
            // Increased range for more "staggered" assembly
            float localProgress = smoothstep(0.0, 1.0, (uProgress - aRandom * 0.4) / 0.6);
            
            // Interpolate
            vec3 pos = mix(position, aTarget, localProgress);
            
            // Apply Chaos/Noise to the "Sphere" state and transition
            if (localProgress < 0.95) {
                pos += noiseOffset;
                // Add vertical lift/scatter
                pos.y += snoise(vec3(pos.x, uTime, pos.z)) * chaos * 0.5;
            }
            
            // Digital Implosion (Singularity)
            if (uWarp > 0.01) {
                // Collapse towards center (0,0,0)
                vec3 center = vec3(0.0);
                vec3 dir = center - pos;
                
                // Non-linear collapse speed
                // Starts slow, accelerates into singularity
                float collapse = uWarp * uWarp * uWarp; 
                
                // Move towards center
                pos += dir * collapse;
                
                // Swirl Effect (Vortex)
                // Rotate around Z axis as they collapse
                float angle = uWarp * 10.0 * (1.0 - length(pos.xy));
                float c = cos(angle);
                float s = sin(angle);
                mat2 rot = mat2(c, -s, s, c);
                pos.xy = rot * pos.xy;
                
                // Suck into Z-depth slightly
                pos.z -= uWarp * 5.0;
            }
            
            vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
            
            // Size attenuation
            // Shrink as they enter the singularity
            float size = (50.0 / -mvPosition.z);
            size *= (1.0 - uWarp * 0.8); // Shrink to 20% size
            
            gl_PointSize = size;
            
            gl_Position = projectionMatrix * mvPosition;
        }
    `

    const fragmentShader = `
        uniform sampler2D uVideoTexture;
        uniform vec3 uColor;
        uniform float uProgress;
        uniform float uWarp;
        
        varying vec2 vUv;
        varying float vProgress;
        
        void main() {
            vec4 videoColor = texture2D(uVideoTexture, vUv);
            
            // Base particle color (Cyan/White)
            vec4 baseColor = vec4(uColor, 0.8);
            
            // Mix based on progress
            vec4 finalColor = mix(baseColor, videoColor, vProgress);
            
            // Glow/Blur effect: Soft radial gradient
            vec2 coord = gl_PointCoord - vec2(0.5);
            float dist = length(coord);
            
            // Soft edge alpha
            float alpha = 1.0 - smoothstep(0.0, 0.5, dist);
            
            // Border Glow Logic
            // Calculate distance from edges (0 to 1)
            float edgeX = min(vUv.x, 1.0 - vUv.x);
            float edgeY = min(vUv.y, 1.0 - vUv.y);
            float edgeDist = min(edgeX, edgeY);
            
            // Threshold for border (e.g., 0.02 UV units)
            float borderGlow = 1.0 - smoothstep(0.0, 0.02, edgeDist);
            
            // Apply border glow only when formed (uProgress > 0.8)
            borderGlow *= smoothstep(0.8, 1.0, uProgress);
            
            // Boost brightness for core and border
            finalColor.rgb *= 1.8;
            finalColor.rgb += vec3(1.0, 1.0, 1.0) * borderGlow * 2.0; // Add intense white glow to border
            
            finalColor.a *= alpha * (1.0 - uWarp);
            
            if(dist > 0.5) discard;
            
            gl_FragColor = finalColor;
        }
    `

    return (
        <points ref={pointsRef}>
            <bufferGeometry>
                <bufferAttribute attach="attributes-position" args={[geometry.attributes.position.array, 3]} />
                <bufferAttribute attach="attributes-aTarget" args={[geometry.attributes.aTarget.array, 3]} />
                <bufferAttribute attach="attributes-uv" args={[geometry.attributes.uv.array, 2]} />
                <bufferAttribute attach="attributes-aRandom" args={[geometry.attributes.aRandom.array, 1]} />
            </bufferGeometry>
            <shaderMaterial
                uniforms={uniforms}
                vertexShader={vertexShader}
                fragmentShader={fragmentShader}
                transparent
                depthWrite={false}
                blending={THREE.AdditiveBlending}
            />
        </points>
    )
}
