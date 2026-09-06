import React, { useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Image, Float, useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { useSpring, animated } from '@react-spring/three';

export function Avatar() {
  const groupRef = useRef<THREE.Group>(null);
  const lightRef = useRef<THREE.PointLight>(null);
  const [clicked, setClicked] = useState(false);

  // Click Reaction: Wave (Wobble) and Light Pulse
  const { pulse, wobble } = useSpring({
    pulse: clicked ? 5 : 1.5,
    wobble: clicked ? Math.PI / 4 : 0,
    config: { mass: 1, tension: 500, friction: 15 },
    onRest: () => setClicked(false) // Auto reset
  });

  useFrame((state) => {
    if (!groupRef.current) return;
    // Gentle idle rotation on Y axis
    groupRef.current.rotation.y += 0.002;
  });

  return (
    <group>
      {/* Central Point Light casting warm rim light on planets */}
      <animated.pointLight 
        ref={lightRef} 
        position={[0, 0, 2]} 
        intensity={pulse} 
        color="#00f3ff" 
        distance={20} 
        decay={2}
      />
      <animated.pointLight 
        position={[0, 0, -2]} 
        intensity={pulse} 
        color="#b500ff" 
        distance={20} 
        decay={2}
      />

      <Float speed={2} rotationIntensity={0.1} floatIntensity={0.5}>
        <animated.group 
          ref={groupRef}
          rotation-z={wobble}
          onClick={(e) => { e.stopPropagation(); setClicked(true); }}
          onPointerOver={() => document.body.style.cursor = 'pointer'}
          onPointerOut={() => document.body.style.cursor = 'auto'}
        >
          {/* Glowing backplate for visual hierarchy */}
          <mesh position={[0, 0, -0.1]}>
            <circleGeometry args={[2.5, 32]} />
            <meshBasicMaterial color="#b500ff" transparent opacity={0.2} />
          </mesh>

          {/* 
            TODO: Swap this Image with your custom .glb once generated!
            Example:
            const { scene } = useGLTF('/your-avatar.glb');
            return <primitive object={scene} scale={2} />;
          */}
          <Image 
            url="/hero-avatar.png" 
            position={[0, 0, 0]}
            scale={[4, 5.6]} 
            radius={0.3}
            transparent
          />
        </animated.group>
      </Float>
    </group>
  );
}
