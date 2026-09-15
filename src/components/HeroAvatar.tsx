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
          className="h-full bg-white transition-[width] duration-300 ease-out shadow-[0_0_10px_rgba(255,255,255,0.5)]"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-slate-500 font-mono text-xs mt-2">{progress.toFixed(0)}%</div>
    </div>
  );
}

export default function HeroAvatar() {
  const container = React.useRef<HTMLDivElement>(null);
  const [active, setActive] = React.useState(true);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  React.useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = true;
    const update = () => {
      setActive(visible && !document.hidden);
      setReducedMotion(motion.matches);
    };
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); });
    if (container.current) observer.observe(container.current);
    document.addEventListener('visibilitychange', update);
    motion.addEventListener('change', update);
    update();
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', update); motion.removeEventListener('change', update); };
  }, []);
  return (
    <div ref={container} className="absolute inset-0 w-full h-full pointer-events-none">
      <React.Suspense fallback={<Loader />}>
        {/* pointerEvents: 'auto' ensures the canvas catches clicks but passes through empty space */}
        <Canvas frameloop={!active ? 'never' : reducedMotion ? 'demand' : 'always'} dpr={[1, 1.5]} camera={{ position: [0, 0, 8], fov: 45 }} style={{ pointerEvents: 'auto', touchAction: 'pan-y' }}>
          <ambientLight intensity={0.4} color="#ffffff" />
          <directionalLight position={[5, 5, 5]} intensity={2.0} color="#ffffff" />
          <directionalLight position={[-5, -5, -5]} intensity={0.5} color="#301040" />
          <PhysicsScene reducedMotion={reducedMotion} />
        </Canvas>
      </React.Suspense>
    </div>
  );
}
