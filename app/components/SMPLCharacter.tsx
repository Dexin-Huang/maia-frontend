'use client'

import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useVolumetricStore } from '../store/useVolumetricStore'
import * as THREE from 'three'

/**
 * SMPLCharacter - Renders 3D human mesh from SMPL vertices and faces
 *
 * Root Motion: Uses world-origin centered positioning where frame 0's root
 * position becomes the world origin [0,0,0]. Character moves naturally through
 * "blank space" - ideal for coaching.
 */
export default function SMPLCharacter() {
  const meshRef = useRef<THREE.Points>(null)
  const geometryRef = useRef<THREE.BufferGeometry | null>(null)
  const materialRef = useRef<THREE.ShaderMaterial>(null)

  const { streamingFrames, faces, currentFrameIndex, originTransl } = useVolumetricStore()

  // Get current frame's first person
  const currentFrame = streamingFrames[currentFrameIndex]
  const person = Array.isArray(currentFrame) ? currentFrame[0] : currentFrame
  const vertices = person?.vertices
  const transl = person?.transl

  // World-centered position (relative to first frame's root)
  const origin = originTransl || [0, 0, 0]
  const worldPosition: [number, number, number] = transl
    ? [transl[0] - origin[0], transl[1] - origin[1], transl[2] - origin[2]]
    : [0, 0, 0]

  useFrame((state, delta) => {
    if (materialRef.current) {
      materialRef.current.uniforms.uTime.value = state.clock.getElapsedTime()
      // Animate progress 0 -> 1 (Magnetize)
      // Slower transition for dramatic effect (delta * 0.5)
      materialRef.current.uniforms.uProgress.value = THREE.MathUtils.lerp(
        materialRef.current.uniforms.uProgress.value,
        1,
        delta * 0.8
      )
    }
  })

  useEffect(() => {
    if (!vertices || !faces || !meshRef.current) return

    // Create or update geometry
    if (!geometryRef.current) {
      // First time: create new geometry
      const geometry = new THREE.BufferGeometry()

      // Convert faces array to flat indices array
      const indices = new Uint32Array(faces.flat())
      geometry.setIndex(new THREE.BufferAttribute(indices, 1))

      // Create position attribute (will be updated per frame)
      const positions = new Float32Array(vertices.flat())
      geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3))
        ; (geometry.attributes.position as THREE.BufferAttribute).setUsage(THREE.DynamicDrawUsage)

      // Add random attribute for noise
      const count = vertices.length
      const randoms = new Float32Array(count)
      for (let i = 0; i < count; i++) randoms[i] = Math.random()
      geometry.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1))

      // Compute normals for lighting
      geometry.computeVertexNormals()

      geometryRef.current = geometry
      meshRef.current.geometry = geometry
    } else {
      // Update existing geometry with new vertex positions
      const positions = geometryRef.current.attributes.position as THREE.BufferAttribute

      // Update each vertex position
      for (let i = 0; i < vertices.length; i++) {
        positions.setXYZ(i, vertices[i][0], vertices[i][1], vertices[i][2])
      }

      // Mark as needing update and recompute normals
      positions.needsUpdate = true
      geometryRef.current.computeVertexNormals()
    }
  }, [vertices, faces])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (geometryRef.current) {
        geometryRef.current.dispose()
      }
    }
  }, [])

  return (
    <group position={worldPosition}>
      <points
        ref={meshRef}
        castShadow
        receiveShadow
        rotation={[Math.PI, 0, 0]}  // Rotate 180° around X-axis (SAM3D → Three.js coord fix)
      >
        {/* Holographic Point Cloud Material */}
        <shaderMaterial
          ref={materialRef}
          transparent
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          uniforms={{
            uColor: { value: new THREE.Color('#ffffff') },
            uOpacity: { value: 0.6 },
            uTime: { value: 0 },
            uProgress: { value: 0 } // Starts at 0 (Scattered)
          }}
          vertexShader={`
            uniform float uTime;
            uniform float uProgress;
            attribute float aRandom;
            
            varying float vDistance;
            
            // Simplex noise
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
                p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
                vec4 m = max(0.6 - vec4(dot(x0,x0), dot(x1,x1), dot(x2,x2), dot(x3,x3)), 0.0);
                m = m * m;
                return 42.0 * dot( m*m, vec4( dot(p0,x0), dot(p1,x1), dot(p2,x2), dot(p3,x3) ) );
            }

            void main() {
              vec3 pos = position;
              
              // Generate noise position (Swarm state)
              // Large spread to simulate "fireflies"
              vec3 noisePos = vec3(
                snoise(vec3(aRandom * 10.0, uTime * 0.1, 0.0)) * 4.0,
                snoise(vec3(aRandom * 10.0, uTime * 0.1, 1.0)) * 4.0,
                snoise(vec3(aRandom * 10.0, uTime * 0.1, 2.0)) * 4.0
              );
              
              // Mix based on progress
              // Use smoothstep for non-linear transition
              float t = smoothstep(0.0, 1.0, uProgress);
              
              // Add some individual variation to the arrival time
              float arrival = smoothstep(0.0, 1.0, (uProgress - aRandom * 0.2) / 0.8);
              
              vec3 finalPos = mix(noisePos, pos, arrival);
              
              vec4 mvPosition = modelViewMatrix * vec4(finalPos, 1.0);
              gl_Position = projectionMatrix * mvPosition;
              
              // Size attenuation
              gl_PointSize = 4.0 * (1.0 / -mvPosition.z);
              
              // Flash size on arrival
              if (arrival > 0.9 && arrival < 1.0) {
                 gl_PointSize *= 2.0;
              }
              
              vDistance = -mvPosition.z;
            }
          `}
          fragmentShader={`
            uniform vec3 uColor;
            uniform float uOpacity;
            void main() {
              // Circular particle
              vec2 cxy = 2.0 * gl_PointCoord - 1.0;
              float r = dot(cxy, cxy);
              if (r > 1.0) discard;

              // Soft edge
              float alpha = (1.0 - r) * uOpacity;
              gl_FragColor = vec4(uColor, alpha);
            }
          `}
        />
      </points>
    </group>
  )
}
