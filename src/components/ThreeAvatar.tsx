import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Image, Environment, Float } from '@react-three/drei';
import * as THREE from 'three';

// The Floating 3D Avatar Image
function AvatarImage() {
  const groupRef = useRef<THREE.Group>(null);
  const imageRef = useRef<any>(null);

  useFrame((state) => {
    if (!groupRef.current) return;
    // Smoothly interpolate the rotation based on mouse position
    const targetX = (state.pointer.x * Math.PI) / 6; // max 30 degrees tilt
    const targetY = (state.pointer.y * Math.PI) / 6;

    groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, targetX, 0.05);
    groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, -targetY, 0.05);
  });

  return (
    <group ref={groupRef}>
      <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
        {/* Glow Backplate */}
        <mesh position={[0, 0, -0.5]}>
          <planeGeometry args={[7, 9.5]} />
          <meshBasicMaterial color="#b500ff" transparent opacity={0.3} />
        </mesh>
        
        <mesh position={[0, 0, -0.2]}>
          <planeGeometry args={[6.5, 9]} />
          <meshBasicMaterial color="#0b0f19" />
        </mesh>

        {/* Avatar Image using Drei's Image component for easy rounded corners */}
        <Image 
          ref={imageRef}
          url="/hero-avatar.png" 
          position={[0, 0, 0]}
          scale={[6, 8.5]} 
          radius={0.3} // Rounded corners
          transparent
        />
      </Float>
    </group>
  );
}

// Background Particles
function Particles({ count = 100 }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  
  const dummy = useMemo(() => new THREE.Object3D(), []);
  const particles = useMemo(() => {
    const temp = [];
    for (let i = 0; i < count; i++) {
      const t = Math.random() * 100;
      const factor = 20 + Math.random() * 100;
      const speed = 0.01 + Math.random() / 200;
      const xFactor = -20 + Math.random() * 40;
      const yFactor = -20 + Math.random() * 40;
      const zFactor = -10 - Math.random() * 20; // Keep behind the avatar
      temp.push({ t, factor, speed, xFactor, yFactor, zFactor });
    }
    return temp;
  }, [count]);

  useFrame(() => {
    if (!mesh.current) return;
    particles.forEach((particle, i) => {
      let { t, factor, speed, xFactor, yFactor, zFactor } = particle;
      t = particle.t += speed / 2;
      const a = Math.cos(t) + Math.sin(t * 1) / 10;
      const b = Math.sin(t) + Math.cos(t * 2) / 10;
      const s = Math.cos(t);
      
      dummy.position.set(
        xFactor + Math.cos((t / 10) * factor) + (Math.sin(t * 1) * factor) / 10,
        yFactor + Math.sin((t / 10) * factor) + (Math.cos(t * 2) * factor) / 10,
        zFactor + Math.cos((t / 10) * factor) + (Math.sin(t * 3) * factor) / 10
      );
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      
      mesh.current!.setMatrixAt(i, dummy.matrix);
    });
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, count]}>
      <sphereGeometry args={[0.05, 8, 8]} />
      <meshBasicMaterial color="#00f3ff" transparent opacity={0.6} />
    </instancedMesh>
  );
}

// Main 3D Canvas Scene
export default function ThreeAvatar() {
  return (
    <div className="w-full h-full absolute inset-0 pointer-events-none" style={{ zIndex: 10 }}>
      {/* Set pointer-events-auto on canvas so it can receive mouse events for parallax */}
      <Canvas camera={{ position: [0, 0, 15], fov: 45 }} className="pointer-events-auto">
        <ambientLight intensity={1} />
        <AvatarImage />
        <Particles count={75} />
        <Environment preset="city" />
      </Canvas>
    </div>
  );
}
