import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Stars } from '@react-three/drei';
import * as THREE from 'three';

export function NebulaBackground() {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += 0.0005;
      meshRef.current.rotation.x += 0.0002;
    }
  });

  return (
    <mesh ref={meshRef} scale={50}>
      <sphereGeometry args={[1, 32, 32]} />
      {/* Additive blending fake nebula shader/material */}
      <meshBasicMaterial 
        color="#2b00ff" 
        transparent 
        opacity={0.15} 
        side={THREE.BackSide}
        blending={THREE.AdditiveBlending}
      />
    </mesh>
  );
}

export function StarsField({ isMobile = false }) {
  // Reduce star count on mobile for performance
  return (
    <Stars 
      radius={100} 
      depth={50} 
      count={isMobile ? 1500 : 5000} 
      factor={4} 
      saturation={0} 
      fade 
      speed={1} 
    />
  );
}
