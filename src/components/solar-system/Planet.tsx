import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Html, Text } from '@react-three/drei';
import * as THREE from 'three';
import type { PlanetConfig } from '../../config/planets';
import { NBodySimulation } from '../../utils/OrbitPhysics';
import { useSpring, animated } from '@react-spring/three';
import { useDrag } from '@use-gesture/react';

type PlanetProps = {
  config: PlanetConfig;
  simulation: NBodySimulation;
};

export function Planet({ config, simulation }: PlanetProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const [hovered, setHovered] = useState(false);
  const { size, viewport, camera } = useThree();
  const aspect = size.width / viewport.width;

  // Spring animation for hover scale
  const { scale } = useSpring({
    scale: hovered ? 1.5 : 1,
    config: { mass: 1, tension: 280, friction: 20 }
  });

  // HTML Label Animation classes based on hover
  const labelOpacity = hovered ? 'opacity-100' : 'opacity-0';
  const labelScale = hovered ? 'scale-100' : 'scale-75';

  // Drag logic
  const isDragging = useRef(false);
  const dragPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0); // Dragging on Z=0 plane
  
  const bind = useDrag(({ active, timeStamp, event, movement: [mx, my], offset: [ox, oy], velocity: [vx, vy], direction: [dx, dy] }) => {
    // Note: useDrag from @use-gesture/react in 3D usually requires a bit of mapping.
    // For simplicity, we just flag dragging state and update position on frame.
    // However, if we use R3F pointer events directly, it's often cleaner for 3D raycasting.
  }, { pointerEvents: true });

  // Custom Drag Implementation using R3F events for better 3D accuracy
  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    isDragging.current = true;
    if (e.target) e.target.setPointerCapture(e.pointerId);
  };

  const handlePointerUp = (e: any) => {
    e.stopPropagation();
    isDragging.current = false;
    if (e.target) e.target.releasePointerCapture(e.pointerId);
    
    // On release, inject a small velocity boost based on the mouse movement delta if desired,
    // or just let it fall back to gravity.
    const body = simulation.getBody(config.id);
    if (body) {
      // Re-inject some velocity to make it interesting
      body.velocity.set((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, 0);
    }
  };

  const handlePointerMove = (e: any) => {
    if (!isDragging.current) return;
    e.stopPropagation();
    
    const body = simulation.getBody(config.id);
    if (body) {
      // Temporarily override position to the raycasted point on the Z=0 plane
      body.position.copy(e.point);
      // Zero out velocity while dragging so it doesn't build up
      body.velocity.set(0, 0, 0); 
    }
  };

  useFrame(() => {
    if (!meshRef.current) return;
    
    // Sync mesh position from physics simulation
    const body = simulation.getBody(config.id);
    if (body && !isDragging.current) {
      meshRef.current.position.copy(body.position);
    } else if (body && isDragging.current) {
      // If dragging, we still want the mesh to follow the physics body which is following the mouse
      meshRef.current.position.copy(body.position);
    }
    
    // Rotate planet slowly
    meshRef.current.rotation.y += config.speed;
  });

  return (
    <animated.mesh
      ref={meshRef}
      scale={scale}
      onPointerOver={(e) => { e.stopPropagation(); setHovered(true); document.body.style.cursor = 'grab'; }}
      onPointerOut={(e) => { setHovered(false); document.body.style.cursor = 'auto'; }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerMove={handlePointerMove}
    >
      <sphereGeometry args={[config.radius, 32, 32]} />
      <meshStandardMaterial 
        color={config.color} 
        emissive={config.color}
        emissiveIntensity={0.5}
        roughness={0.4}
        metalness={0.1}
      />
      
      {/* HTML Label Billboard */}
      <Html center distanceFactor={15} zIndexRange={[100, 0]}>
        <div 
          className={`flex flex-col items-center justify-center transition-all duration-300 ease-out ${labelOpacity} ${labelScale} pointer-events-none select-none`}
          style={{ transform: 'translate3d(0, -40px, 0)' }}
        >
          <div 
            className="w-12 h-12 rounded-full border-2 flex items-center justify-center bg-slate-900/80 backdrop-blur-md mb-2 shadow-lg text-2xl font-bold"
            style={{ borderColor: config.color, color: config.color, boxShadow: `0 0 15px ${config.color}40` }}
          >
            {config.icon}
          </div>
          <span className="font-mono text-sm font-bold bg-slate-900/80 px-2 py-1 rounded text-white border border-slate-700/50">
            {config.name}
          </span>
        </div>
      </Html>
    </animated.mesh>
  );
}
