import React from 'react';
import { Canvas } from '@react-three/fiber';
import { useProgress } from '@react-three/drei';
import { PhysicsScene } from './PhysicsScene';

/**
 * README: HeroAvatar Orchestrator
 * 
 * Current Limitations:
 * - Desktop-optimized (touch events map to pointer, but sensitivity might need tuning for mobile)
 * - Model uses basic bouncing boundary physics in 3D screen space (no 3D colliders)
 * Completed Features:
 * - Glitch post-processing effects on bounds collision
 * - Text disintegration / UI interactions via event dispatch
 * - Return-to-base reset functionality after 15s inactivity
 * 
 * Pending Features:
 * - Physics objects (planets/orbitals)
 * - Orbit controls / camera manipulation
 */

function Loader() {
  const { progress } = useProgress();
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-transparent z-50 pointer-events-none lg:pl-[50%]">
      <div className="text-slate-300 font-mono text-sm mb-4">Initializing Holographic Core...</div>
      <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-white transition-all duration-300 ease-out shadow-[0_0_10px_rgba(255,255,255,0.5)]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-slate-500 font-mono text-xs mt-2">{progress.toFixed(0)}%</div>
    </div>
  );
}

export default function HeroAvatar() {
  return (
    <div className="absolute inset-0 w-full h-full pointer-events-none">
      <React.Suspense fallback={<Loader />}>
        {/* pointerEvents: 'auto' ensures the canvas catches clicks but passes through empty space */}
        <Canvas camera={{ position: [0, 0, 8], fov: 45 }} style={{ pointerEvents: 'auto' }}>
          <ambientLight intensity={0.4} color="#ffffff" />
          <directionalLight position={[5, 5, 5]} intensity={2.0} color="#ffffff" />
          <directionalLight position={[-5, -5, -5]} intensity={0.5} color="#301040" />
          <PhysicsScene />
        </Canvas>
      </React.Suspense>
    </div>
  );
}
