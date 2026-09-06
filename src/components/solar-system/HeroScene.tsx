import React, { useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { PLANETS } from '../../config/planets';
import { NBodySimulation, PhysicsBody } from '../../utils/OrbitPhysics';
import { Planet } from './Planet';
import { Avatar } from './Avatar';
import { NebulaBackground, StarsField } from './Environment';

function PhysicsUpdater({ simulation }: { simulation: NBodySimulation }) {
  useFrame((state, delta) => {
    // Cap delta time to prevent physics explosions on lag spikes
    const dt = Math.min(delta, 0.1); 
    // Run physics simulation
    simulation.update(dt);
  });
  return null;
}

class ErrorBoundary extends React.Component<{children: React.ReactNode}, {hasError: boolean, error: Error | null}> {
  constructor(props: any) {
    super(props);
    this.state = { hasError: false, error: null };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="w-full h-[800px] bg-red-900/20 flex flex-col items-center justify-center text-white p-8 overflow-auto z-50">
          <h1 className="text-2xl font-bold text-red-500 mb-4">3D Scene Crashed</h1>
          <pre className="font-mono text-sm bg-black p-4 rounded text-red-300 whitespace-pre-wrap">{this.state.error?.toString()}</pre>
          <pre className="font-mono text-xs text-gray-400 mt-4">{this.state.error?.stack}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function HeroScene() {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Initialize Physics Simulation once
  const simulation = useMemo(() => {
    const sim = new NBodySimulation();
    
    // Add central massive avatar (Sun)
    sim.addBody(new PhysicsBody('avatar', 1000, new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0), true));

    // Add planets
    PLANETS.forEach(p => {
      // Start them on elliptical orbits
      const angle = Math.random() * Math.PI * 2;
      // Ellipse formula mapping
      const rx = p.initialRadius;
      const ry = p.initialRadius * (1 - p.eccentricity);
      
      const x = Math.cos(angle) * rx;
      const z = Math.sin(angle) * ry;
      const y = Math.sin(angle) * rx * p.orbitalTilt;
      
      const pos = new THREE.Vector3(x, y, z);
      
      // Calculate initial orbital velocity vector (perpendicular to radius)
      // Vis-viva equation approximation for stable initial circular orbit velocity
      const r = pos.length();
      const v = Math.sqrt(sim.G * 1000 / r) * 0.8; // * 0.8 to make orbits elliptical rather than escape trajectories
      
      const velocity = new THREE.Vector3(-pos.z, 0, pos.x).normalize().multiplyScalar(v);
      
      sim.addBody(new PhysicsBody(p.id, p.mass, pos, velocity, false));
    });

    return sim;
  }, []);

  return (
    <div className="w-full h-[800px] relative" style={{ height: '800px', minHeight: '800px' }}>
      <ErrorBoundary>
        <Canvas camera={{ position: [0, 5, 20], fov: 45 }}>
          <color attach="background" args={['#050811']} />
          <ambientLight intensity={0.2} />
          
          {/* Environment */}
          <NebulaBackground />
          <StarsField isMobile={isMobile} />
          
          {/* Physics Manager */}
          <PhysicsUpdater simulation={simulation} />

          {/* Scene Entities */}
          <Avatar />
          {PLANETS.map(p => (
            <Planet key={p.id} config={p} simulation={simulation} />
          ))}

          {/* Controls */}
          <OrbitControls 
            enablePan={false} 
            enableZoom={false} 
            maxPolarAngle={Math.PI / 2 + 0.1} // Prevent looking directly under the "ground"
            minPolarAngle={Math.PI / 4}
            dampingFactor={0.05}
          />
        </Canvas>
      </ErrorBoundary>
    </div>
  );
}
