import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AvatarModel } from './AvatarModel';

// Tunable Physics Constants
const LINEAR_DAMPING = 0.985;
const ANGULAR_DAMPING = 0.95;
const BOUNCE_ENERGY_LOSS = 0.8;
const IDLE_SPIN_SPEED = (Math.PI * 2) / 15; // 15s per rotation
const TAP_THRESHOLD_MS = 200;
const TAP_DIST_THRESHOLD = 10;
const TAP_SPIN_IMPULSE = 15.0; // radians per second
const MODEL_RADIUS = 1.6; // approximate bounding sphere radius for collision

export function PhysicsScene() {
  const { viewport, size } = useThree();
  const modelRef = useRef<THREE.Group>(null);
  
  const state = useRef({
    status: 'idle' as 'idle' | 'dragging' | 'drifting',
    position: new THREE.Vector3(viewport.width / 4, -2.0, 0), // Start offset to the right
    velocity: new THREE.Vector3(0, 0, 0),
    angularVelocity: IDLE_SPIN_SPEED,
    lastPointerPos: { x: 0, y: 0, time: 0 },
    dragStartPos: { x: 0, y: 0, time: 0 },
  });

  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    document.body.style.cursor = dragging ? 'grabbing' : hovered ? 'grab' : 'auto';
    return () => { document.body.style.cursor = 'auto'; };
  }, [hovered, dragging]);

  // Immediately apply initial position
  useEffect(() => {
    if (modelRef.current) {
      modelRef.current.position.copy(state.current.position);
    }
  }, []);

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    state.current.status = 'dragging';
    state.current.velocity.set(0, 0, 0);
    const now = performance.now();
    state.current.lastPointerPos = { x: e.clientX, y: e.clientY, time: now };
    state.current.dragStartPos = { x: e.clientX, y: e.clientY, time: now };
    setDragging(true);
  };

  const handlePointerMove = (e: any) => {
    if (state.current.status === 'dragging') {
      e.stopPropagation();
      const now = performance.now();
      const dx = e.clientX - state.current.lastPointerPos.x;
      const dy = e.clientY - state.current.lastPointerPos.y;
      
      const dt = Math.max((now - state.current.lastPointerPos.time) / 1000, 0.001);

      // Map screen pixel deltas to 3D viewport units
      const worldDx = (dx / size.width) * viewport.width;
      const worldDy = -(dy / size.height) * viewport.height;

      state.current.position.x += worldDx;
      state.current.position.y += worldDy;

      if (modelRef.current) {
        modelRef.current.position.copy(state.current.position);
      }

      const instVx = worldDx / dt;
      const instVy = worldDy / dt;

      // Track velocity for release momentum (low-pass filter)
      state.current.velocity.x = state.current.velocity.x * 0.5 + instVx * 0.5;
      state.current.velocity.y = state.current.velocity.y * 0.5 + instVy * 0.5;

      state.current.lastPointerPos = { x: e.clientX, y: e.clientY, time: now };
    }
  };

  const handlePointerUp = (e: any) => {
    if (state.current.status === 'dragging') {
      e.stopPropagation();
      e.target.releasePointerCapture(e.pointerId);
      setDragging(false);

      const now = performance.now();
      const dist = Math.hypot(e.clientX - state.current.dragStartPos.x, e.clientY - state.current.dragStartPos.y);
      const timeElapsed = now - state.current.dragStartPos.time;

      if (dist < TAP_DIST_THRESHOLD && timeElapsed < TAP_THRESHOLD_MS) {
        // Tap detected! Apply spin impulse
        state.current.angularVelocity = TAP_SPIN_IMPULSE;
        state.current.velocity.set(0, 0, 0); // No linear drift for taps
      }

      state.current.status = 'drifting';
    }
  };

  useFrame((_, delta) => {
    if (!modelRef.current) return;
    const s = state.current;
    const m = modelRef.current;

    // Apply Angular Velocity
    m.rotation.y += s.angularVelocity * delta;
    
    // Angular Damping
    if (s.angularVelocity > IDLE_SPIN_SPEED) {
      const aDecay = Math.pow(ANGULAR_DAMPING, delta * 60);
      s.angularVelocity *= aDecay;
      if (s.angularVelocity < IDLE_SPIN_SPEED) {
        s.angularVelocity = IDLE_SPIN_SPEED;
      }
    }

    // Apply Linear Physics if drifting
    if (s.status === 'drifting') {
      // Integration
      s.position.x += s.velocity.x * delta;
      s.position.y += s.velocity.y * delta;

      // Linear Damping
      const lDecay = Math.pow(LINEAR_DAMPING, delta * 60);
      s.velocity.x *= lDecay;
      s.velocity.y *= lDecay;

      // Bounce Collisions against Viewport Bounds
      const boundsX = (viewport.width / 2) - MODEL_RADIUS;
      const boundsY = (viewport.height / 2) - (MODEL_RADIUS + 0.5); // extra padding for bottom/top

      if (s.position.x > boundsX) {
        s.position.x = boundsX;
        s.velocity.x *= -BOUNCE_ENERGY_LOSS;
      } else if (s.position.x < -boundsX) {
        s.position.x = -boundsX;
        s.velocity.x *= -BOUNCE_ENERGY_LOSS;
      }

      if (s.position.y > boundsY) {
        s.position.y = boundsY;
        s.velocity.y *= -BOUNCE_ENERGY_LOSS;
      } else if (s.position.y < -boundsY) {
        s.position.y = -boundsY;
        s.velocity.y *= -BOUNCE_ENERGY_LOSS;
      }

      m.position.copy(s.position);
    }
  });

  return (
    <group 
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerOver={() => setHovered(true)}
      onPointerOut={() => setHovered(false)}
    >
      <AvatarModel ref={modelRef} url="/model.glb" scale={4.0} />
    </group>
  );
}
