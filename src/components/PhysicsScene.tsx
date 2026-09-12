import React, { useRef, useState, useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AvatarModel } from './AvatarModel';
import { GlitchEffect, type GlitchEffectRef } from './GlitchEffect';

const LINEAR_DAMPING = 0.985;
const ANGULAR_DAMPING = 0.95;
const BOUNCE_ENERGY_LOSS = 0.8;
const IDLE_SPIN_SPEED = (Math.PI * 2) / 15;
const TAP_THRESHOLD_MS = 200;
const TAP_DIST_THRESHOLD = 10;
const TAP_SPIN_IMPULSE = 15.0;
const MODEL_RADIUS = 1.6;
const INACTIVITY_TIMEOUT = 15000; // 15 seconds

export function PhysicsScene({ reducedMotion = false }: { reducedMotion?: boolean }) {
  const { viewport, size, gl, invalidate } = useThree();
  const modelRef = useRef<THREE.Group>(null);
  const glitchRef = useRef<GlitchEffectRef>(null);
  
  const state = useRef({
    status: 'idle' as 'idle' | 'dragging' | 'drifting' | 'returning',
    position: new THREE.Vector3(viewport.width / 4, -2.0, 0),
    velocity: new THREE.Vector3(0, 0, 0),
    angularVelocity: IDLE_SPIN_SPEED,
    lastPointerPos: { x: 0, y: 0, time: 0 },
    dragStartPos: { x: 0, y: 0, time: 0 },
    lastInteractionTime: performance.now(),
    returnStart: 0,
    returnStartPos: new THREE.Vector3(),
  });

  const [hovered, setHovered] = useState(false);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    document.body.style.cursor = dragging ? 'grabbing' : hovered ? 'grab' : 'auto';
    return () => { document.body.style.cursor = 'auto'; };
  }, [hovered, dragging]);

  useEffect(() => {
    if (modelRef.current) {
      modelRef.current.position.copy(state.current.position);
    }
  }, []);

  const pingInteraction = () => {
    state.current.lastInteractionTime = performance.now();
    if (state.current.status === 'returning') {
      state.current.status = 'idle'; // Cancel return if interacted
    }
  };

  const handlePointerDown = (e: any) => {
    e.stopPropagation();
    e.target.setPointerCapture(e.pointerId);
    state.current.status = 'dragging';
    state.current.velocity.set(0, 0, 0);
    const now = performance.now();
    state.current.lastPointerPos = { x: e.clientX, y: e.clientY, time: now };
    state.current.dragStartPos = { x: e.clientX, y: e.clientY, time: now };
    pingInteraction();
    setDragging(true);
  };

  const handlePointerMove = (e: any) => {
    if (state.current.status === 'dragging') {
      e.stopPropagation();
      const now = performance.now();
      const dx = e.clientX - state.current.lastPointerPos.x;
      const dy = e.clientY - state.current.lastPointerPos.y;
      const dt = Math.max((now - state.current.lastPointerPos.time) / 1000, 0.001);

      const worldDx = (dx / size.width) * viewport.width;
      const worldDy = -(dy / size.height) * viewport.height;

      state.current.position.x += worldDx;
      state.current.position.y += worldDy;

      const boundsX = (viewport.width / 2) - MODEL_RADIUS;
      const boundsYTop = (viewport.height / 2) - (MODEL_RADIUS * 2.5); // Push top wall lower so head doesn't clip
      const boundsYBottom = -(viewport.height / 2) + (MODEL_RADIUS * 0.5); // Let feet go lower to the bottom edge

      state.current.position.x = Math.max(-boundsX, Math.min(boundsX, state.current.position.x));
      state.current.position.y = Math.max(boundsYBottom, Math.min(boundsYTop, state.current.position.y));

      if (modelRef.current) {
        modelRef.current.position.copy(state.current.position);
      }

      const instVx = worldDx / dt;
      const instVy = worldDy / dt;

      state.current.velocity.x = state.current.velocity.x * 0.5 + instVx * 0.5;
      state.current.velocity.y = state.current.velocity.y * 0.5 + instVy * 0.5;

      state.current.lastPointerPos = { x: e.clientX, y: e.clientY, time: now };
      pingInteraction();
      emitAvatarPosition(state.current.position);
      invalidate();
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
        state.current.angularVelocity = TAP_SPIN_IMPULSE;
        state.current.velocity.set(0, 0, 0);
      }

      state.current.status = 'drifting';
      pingInteraction();
    }
  };

  const emitAvatarPosition = (worldPos: THREE.Vector3) => {
    // Offset Y to roughly the center of the avatar's chest (origin is at feet)
    const centerY = worldPos.y + (MODEL_RADIUS * 1.2);
    
    const ndcX = worldPos.x / (viewport.width / 2);
    const ndcY = centerY / (viewport.height / 2);
    
    const bounds = gl.domElement.getBoundingClientRect();
    const screenX = bounds.left + (ndcX * 0.5 + 0.5) * bounds.width;
    const screenY = bounds.top + (-ndcY * 0.5 + 0.5) * bounds.height;

    // Convert MODEL_RADIUS to exact screen pixels for an accurate interaction radius
    const screenRadius = MODEL_RADIUS * (bounds.width / viewport.width) * 1.5;

    window.dispatchEvent(new CustomEvent('avatar-position', {
      detail: { x: screenX, y: screenY, radius: screenRadius }
    }));
  };

  useFrame((r3fState, delta) => {
    if (!modelRef.current || reducedMotion) return;
    delta = Math.min(delta, 0.05);
    const s = state.current;
    const m = modelRef.current;

    // Apply Angular Velocity
    m.rotation.y += s.angularVelocity * delta;
    
    if (s.angularVelocity > IDLE_SPIN_SPEED) {
      const aDecay = Math.pow(ANGULAR_DAMPING, delta * 60);
      s.angularVelocity *= aDecay;
      if (s.angularVelocity < IDLE_SPIN_SPEED) {
        s.angularVelocity = IDLE_SPIN_SPEED;
      }
    }

    if (s.status === 'idle' || s.status === 'drifting') {
      const now = performance.now();
      if (now - s.lastInteractionTime > INACTIVITY_TIMEOUT) {
        s.status = 'returning';
        s.returnStart = r3fState.clock.elapsedTime;
        s.returnStartPos.copy(s.position);
        glitchRef.current?.triggerGlitch(1500, 'heavy');
      }
    }

    if (s.status === 'drifting') {
      s.position.x += s.velocity.x * delta;
      s.position.y += s.velocity.y * delta;

      const lDecay = Math.pow(LINEAR_DAMPING, delta * 60);
      s.velocity.x *= lDecay;
      s.velocity.y *= lDecay;

      const boundsX = (viewport.width / 2) - MODEL_RADIUS;
      const boundsYTop = (viewport.height / 2) - (MODEL_RADIUS * 2.5);
      const boundsYBottom = -(viewport.height / 2) + (MODEL_RADIUS * 0.5);

      let bounced = false;
      if (s.position.x > boundsX) {
        s.position.x = boundsX;
        s.velocity.x *= -BOUNCE_ENERGY_LOSS;
        bounced = true;
      } else if (s.position.x < -boundsX) {
        s.position.x = -boundsX;
        s.velocity.x *= -BOUNCE_ENERGY_LOSS;
        bounced = true;
      }

      if (s.position.y > boundsYTop) {
        s.position.y = boundsYTop;
        s.velocity.y *= -BOUNCE_ENERGY_LOSS;
        bounced = true;
      } else if (s.position.y < boundsYBottom) {
        s.position.y = boundsYBottom;
        s.velocity.y *= -BOUNCE_ENERGY_LOSS;
        bounced = true;
      }

      if (bounced) {
        glitchRef.current?.triggerGlitch(300, 'light');
      }

      m.position.copy(s.position);
      emitAvatarPosition(s.position);
    } else if (s.status === 'returning') {
      const elapsed = r3fState.clock.elapsedTime - s.returnStart;
      const t = Math.min(elapsed / 1.5, 1.0); // 1.5 second teleport sequence
      
      const targetPos = new THREE.Vector3(viewport.width / 4, -2.0, 0);
      s.position.lerpVectors(s.returnStartPos, targetPos, Math.pow(t, 3)); // ease-in cubic
      
      m.position.copy(s.position);
      s.velocity.set(0,0,0);
      s.angularVelocity = IDLE_SPIN_SPEED;
      
      emitAvatarPosition(s.position);

      if (t >= 1.0) {
        s.status = 'idle';
        s.lastInteractionTime = performance.now(); // reset timer
      }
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
      <GlitchEffect ref={glitchRef} />
    </group>
  );
}
