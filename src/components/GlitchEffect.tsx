import React, { forwardRef, useImperativeHandle, useState, useEffect, useMemo } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { EffectComposer, RenderPass, EffectPass, GlitchEffect as RawGlitch, ChromaticAberrationEffect as RawCA, GlitchMode, BlendFunction } from 'postprocessing';
import * as THREE from 'three';

export interface GlitchEffectRef {
  triggerGlitch: (durationMs: number, intensity: 'light' | 'heavy') => void;
}

export const GlitchEffect = forwardRef<GlitchEffectRef>((props, ref) => {
  const { gl, scene, camera, size } = useThree();
  const [active, setActive] = useState(false);
  const [intensity, setIntensity] = useState<'light' | 'heavy'>('light');

  const [composer, glitch, ca] = useMemo(() => {
    const comp = new EffectComposer(gl, { multisampling: Math.min(4, gl.capabilities.maxSamples) });
    comp.addPass(new RenderPass(scene, camera));

    const g = new RawGlitch({
      delay: new THREE.Vector2(0, 0),
      duration: new THREE.Vector2(0.1, 0.3),
      strength: new THREE.Vector2(0.1, 0.3),
      mode: GlitchMode.DISABLED,
    });
    
    const c = new RawCA({
      offset: new THREE.Vector2(0, 0),
      blendFunction: BlendFunction.NORMAL
    });

    const pass1 = new EffectPass(camera, c);
    const pass2 = new EffectPass(camera, g);
    comp.addPass(pass1);
    comp.addPass(pass2);

    return [comp, g, c];
  }, [gl, scene, camera]);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);

  useImperativeHandle(ref, () => ({
    triggerGlitch: (durationMs, mode) => {
      setIntensity(mode);
      setActive(true);
      
      if ((window as any).glitchTimeout) {
        clearTimeout((window as any).glitchTimeout);
      }
      
      (window as any).glitchTimeout = setTimeout(() => {
        setActive(false);
      }, durationMs);
    }
  }));

  useEffect(() => {
    glitch.mode = active ? GlitchMode.CONSTANT_WILD : GlitchMode.DISABLED;
    if (active) {
      if (intensity === 'heavy') {
        glitch.strength.set(0.3, 1.0);
        ca.offset.set(0.02, 0.02);
      } else {
        glitch.strength.set(0.1, 0.3);
        ca.offset.set(0.005, 0.005);
      }
    } else {
      ca.offset.set(0, 0);
    }
  }, [active, intensity, glitch, ca]);

  useFrame((_, delta) => {
    composer.render(delta);
  }, 1); // Render priority 1 intercepts default R3F render loop

  useEffect(() => {
    return () => {
      composer.dispose();
    };
  }, [composer]);

  return null;
});
