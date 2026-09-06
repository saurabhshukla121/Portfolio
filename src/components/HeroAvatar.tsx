import React, { useRef, useState, useEffect } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, useProgress } from '@react-three/drei';
import * as THREE from 'three';

// Note: Compression (Draco/Meshopt) is a follow-up optimization.
// Loading the 9.6MB model as-is for this initial pass.

function Model({ url }: { url: string }) {
  const { scene } = useGLTF(url);
  const modelRef = useRef<THREE.Group>(null);

  // Smooth fade-in
  const [opacity, setOpacity] = useState(0);
  
  useEffect(() => {
    // Fade in over 1 second after model mounts
    let frameId: number;
    const start = performance.now();
    const duration = 1000;
    
    // We traverse the model to enable opacity fading on its materials
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          // If array of materials
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(m => {
              m.transparent = true;
              m.opacity = 0;
            });
          } else {
            mesh.material.transparent = true;
            mesh.material.opacity = 0;
          }
        }
      }
    });

    const animateFade = (time: number) => {
      const elapsed = time - start;
      const progress = Math.min(elapsed / duration, 1);
      
      scene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          if (mesh.material) {
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach(m => m.opacity = progress);
            } else {
              mesh.material.opacity = progress;
            }
          }
        }
      });

      if (progress < 1) {
        frameId = requestAnimationFrame(animateFade);
      }
    };
    frameId = requestAnimationFrame(animateFade);
    
    return () => cancelAnimationFrame(frameId);
  }, [scene]);

  useFrame((state, delta) => {
    if (modelRef.current) {
      // 15 seconds per full 360° rotation (2 * PI / 15 radians per second)
      modelRef.current.rotation.y += delta * (Math.PI * 2 / 15);
    }
  });

  return (
    <primitive 
      ref={modelRef} 
      object={scene} 
      position={[0, -3.5, 0]} // Adjust as needed to center the model
      scale={6.0}         // Adjust scale to fit container
    />
  );
}

function Loader() {
  const { progress } = useProgress();
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900 z-50">
      <div className="text-neon-cyan font-mono text-sm mb-4">Initializing Holographic Core...</div>
      <div className="w-48 h-1 bg-slate-800 rounded-full overflow-hidden">
        <div 
          className="h-full bg-neon-cyan transition-all duration-300 ease-out shadow-[0_0_10px_#00f3ff]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-slate-500 font-mono text-xs mt-2">{progress.toFixed(0)}%</div>
    </div>
  );
}

export default function HeroAvatar() {
  return (
    <div className="relative w-full h-full bg-transparent">
      {/* 
        We use React.Suspense outside the Canvas for the HTML loader, 
        and inside we wait for the model to stream in.
      */}
      <React.Suspense fallback={<Loader />}>
        <Canvas camera={{ position: [0, 0, 8], fov: 45 }}>
          {/* Ambient + Directional lighting for dark space theme */}
          <ambientLight intensity={0.4} color="#ffffff" />
          <directionalLight position={[5, 5, 5]} intensity={1.5} color="#00f3ff" />
          <directionalLight position={[-5, -5, -5]} intensity={0.8} color="#b500ff" />
          
          <Model url="/model.glb" />
        </Canvas>
      </React.Suspense>
    </div>
  );
}
