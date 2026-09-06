import React, { useEffect, forwardRef } from 'react';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';

interface AvatarModelProps {
  url: string;
  scale?: number;
}

export const AvatarModel = forwardRef<THREE.Group, AvatarModelProps>(({ url, scale = 5.0 }, ref) => {
  const { scene } = useGLTF(url);

  useEffect(() => {
    let frameId: number;
    const start = performance.now();
    const duration = 1000;
    
    scene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        if (mesh.material) {
          if (Array.isArray(mesh.material)) {
            mesh.material.forEach(m => { m.transparent = true; m.opacity = 0; });
          } else {
            mesh.material.transparent = true; mesh.material.opacity = 0;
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

  return <primitive ref={ref} object={scene} scale={scale} />;
});

useGLTF.preload('/model.glb');
