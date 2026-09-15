import { forwardRef, useImperativeHandle, useState, useEffect, useMemo, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { EffectComposer, RenderPass, EffectPass, GlitchEffect as RawGlitch, ChromaticAberrationEffect as RawCA, GlitchMode, BlendFunction } from 'postprocessing';
import * as THREE from 'three';

export interface GlitchEffectRef {
  triggerGlitch: (durationMs: number, intensity: 'light' | 'heavy') => void;
}

export const GlitchEffect = forwardRef<GlitchEffectRef>((_, ref) => {
  const { gl, scene, camera, size } = useThree();
  const [active, setActive] = useState(false);
  const [intensity, setIntensity] = useState<'light' | 'heavy'>('light');

  const [composer, glitch, ca] = useMemo(() => {
    const comp = new EffectComposer(gl, { multisampling: Math.min(4, gl.capabilities.maxSamples) });
    comp.addPass(new RenderPass(scene, camera));

    const c = new RawCA({
      offset: new THREE.Vector2(0, 0),
      blendFunction: BlendFunction.NORMAL,
      radialModulation: false,
      modulationOffset: 0.15,
    });

    const g = new RawGlitch({
      chromaticAberrationOffset: c.offset,
      delay: new THREE.Vector2(0, 0),
      duration: new THREE.Vector2(0.1, 0.3),
      strength: new THREE.Vector2(0.1, 0.3),
    });
    g.mode = GlitchMode.DISABLED;

    const pass1 = new EffectPass(camera, c);
    const pass2 = new EffectPass(camera, g);
    comp.addPass(pass1);
    comp.addPass(pass2);

    return [comp, g, c];
  }, [gl, scene, camera]);
  const timeoutRef = useRef<number | undefined>(undefined);

  useEffect(() => {
    composer.setSize(size.width, size.height);
  }, [composer, size]);

  useImperativeHandle(ref, () => ({
    triggerGlitch: (durationMs, mode) => {
      setIntensity(mode);
      setActive(true);
      
      if (timeoutRef.current !== undefined) clearTimeout(timeoutRef.current);

      timeoutRef.current = window.setTimeout(() => {
        setActive(false);
        timeoutRef.current = undefined;
      }, durationMs);
    }
  }));

  useEffect(() => () => {
    if (timeoutRef.current !== undefined) clearTimeout(timeoutRef.current);
  }, []);

  useEffect(() => {
    glitch.mode = active ? GlitchMode.CONSTANT_WILD : GlitchMode.DISABLED;
    if (active) {
      if (intensity === 'heavy') {
        glitch.minStrength = 0.3;
        glitch.maxStrength = 1.0;
        ca.offset.set(0.02, 0.02);
      } else {
        glitch.minStrength = 0.1;
        glitch.maxStrength = 0.3;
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
