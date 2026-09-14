import { Html, OrbitControls } from '@react-three/drei';
import { Canvas, type ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import {
  type ComponentRef,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  BoxGeometry,
  Color,
  DynamicDrawUsage,
  InstancedBufferAttribute,
  InstancedMesh,
  Object3D,
  OrthographicCamera,
  ShaderMaterial,
  Vector3,
} from 'three';
import type { GithubContributionDay } from '../types/github';

interface Props {
  days: GithubContributionDay[];
  reducedMotion: boolean;
  onUnavailable: () => void;
}

interface Placement {
  day: GithubContributionDay;
  position: [number, number, number];
  height: number;
  intensity: number;
  week: number;
}

interface SceneProps extends Props {
  defaultView: boolean;
  onDefaultViewChange: (isDefault: boolean) => void;
  resetVersion: number;
}

const DEFAULT_CAMERA_RADIUS = 24;
const DEFAULT_POLAR_ANGLE = 0.06;
const CAMERA_TARGET_Y = 1.2;
const MAX_AZIMUTH_ANGLE = 0.12;

function contributionColor(intensity: number) {
  if (intensity === 0) return new Color('#111820');
  return new Color('#0e4429').lerp(new Color('#39d353'), Math.pow(intensity, 0.72));
}

function HeatmapInstances({
  days,
  reducedMotion,
  isInteracting,
  defaultView,
}: Omit<Props, 'onUnavailable'> & { isInteracting: boolean; defaultView: boolean }) {
  const mesh = useRef<InstancedMesh>(null);
  const elapsed = useRef(0);
  const finished = useRef(false);
  const waveStartedAt = useRef<number | null>(null);
  const waveWasActive = useRef(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const geometry = useMemo(() => new BoxGeometry(0.44, 1, 0.44), []);
  const material = useMemo(() => new ShaderMaterial({
    toneMapped: false,
    vertexColors: true,
    uniforms: {
      uWaveCenter: { value: -100 },
      uWaveStrength: { value: 0 },
    },
    vertexShader: `
      varying vec3 vInstanceColor;
      varying vec3 vNormal;
      varying float vInstanceX;

      void main() {
        vInstanceColor = instanceColor;
        vNormal = normalize(normalMatrix * normal);
        vInstanceX = instanceMatrix[3].x;
        vec4 modelPosition = modelMatrix * instanceMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * viewMatrix * modelPosition;
      }
    `,
    fragmentShader: `
      uniform float uWaveCenter;
      uniform float uWaveStrength;
      varying vec3 vInstanceColor;
      varying vec3 vNormal;
      varying float vInstanceX;

      void main() {
        float waveDistance = (vInstanceX - uWaveCenter) / 1.3;
        float wave = exp(-(waveDistance * waveDistance)) * uWaveStrength;
        vec3 waveColor = vec3(0.26, 1.0, 0.48);
        vec3 color = mix(vInstanceColor, waveColor, wave * 0.62);
        float diffuse = max(dot(vNormal, normalize(vec3(0.35, 0.8, 0.45))), 0.0);
        float light = 0.72 + diffuse * 0.28 + wave * 0.16;
        gl_FragColor = vec4(min(color * light, vec3(1.0)), 1.0);
      }
    `,
  }), []);
  const dummy = useMemo(() => new Object3D(), []);

  const placements = useMemo<Placement[]>(() => {
    const maxCount = Math.max(1, ...days.map(day => day.count));
    const first = new Date(`${days[0]?.date ?? '1970-01-01'}T00:00:00Z`);
    const firstWeekday = days[0]?.weekday ?? 0;
    const raw = days.map(day => {
      const date = new Date(`${day.date}T00:00:00Z`);
      const dayOffset = Math.round((date.getTime() - first.getTime()) / 86_400_000);
      const week = Math.floor((dayOffset + firstWeekday) / 7);
      const intensity = Math.log1p(day.count) / Math.log1p(maxCount);
      return { day, week, intensity };
    });
    const weekCount = Math.max(1, ...raw.map(item => item.week + 1));

    return raw.map(({ day, week, intensity }) => {
      const height = 0.08 + intensity * 2.35;
      return {
        day,
        intensity,
        height,
        week,
        position: [(week - (weekCount - 1) / 2) * 0.55, 0, (day.weekday - 3) * 0.55],
      };
    });
  }, [days]);
  const weekCount = useMemo(
    () => Math.max(1, ...placements.map(placement => placement.week + 1)),
    [placements],
  );
  const instanceColors = useMemo(() => {
    const colors = new Float32Array(placements.length * 3);
    placements.forEach((placement, index) => {
      contributionColor(placement.intensity).toArray(colors, index * 3);
    });
    return new InstancedBufferAttribute(colors, 3);
  }, [placements]);

  const writeMatrices = (time: number, waveTime = 0, waveEnabled = false) => {
    const current = mesh.current;
    if (!current) return false;
    const waveCenter = (waveTime * 5.4) % (weekCount + 18) - 9;
    material.uniforms.uWaveCenter.value = (waveCenter - (weekCount - 1) / 2) * 0.55;
    material.uniforms.uWaveStrength.value = waveEnabled ? 1 : 0;
    let complete = true;
    placements.forEach((placement, index) => {
      const delay = reducedMotion ? 0 : index * 0.0045;
      const duration = reducedMotion ? 0.001 : 0.55;
      const linear = Math.min(1, Math.max(0, (time - delay) / duration));
      const progress = 1 - Math.pow(1 - linear, 3);
      if (progress < 1) complete = false;
      const distanceFromWave = (placement.week - waveCenter) / 2.15;
      const wave = waveEnabled ? Math.exp(-(distanceFromWave * distanceFromWave)) : 0;
      const height = Math.max(0.002, placement.height * progress + wave * 0.42);
      const footprintScale = 1 + wave * 0.15;
      dummy.position.set(placement.position[0], height / 2, placement.position[2]);
      dummy.scale.set(footprintScale, height, footprintScale);
      dummy.updateMatrix();
      current.setMatrixAt(index, dummy.matrix);
    });
    current.instanceMatrix.needsUpdate = true;
    return complete;
  };

  useLayoutEffect(() => {
    if (!mesh.current) return;
    mesh.current.instanceMatrix.setUsage(DynamicDrawUsage);
    placements.forEach((placement, index) => {
      mesh.current?.setColorAt(index, contributionColor(placement.intensity));
    });
    if (mesh.current.instanceColor) mesh.current.instanceColor.needsUpdate = true;
    material.needsUpdate = true;
    writeMatrices(reducedMotion ? Number.POSITIVE_INFINITY : 0);
  }, [material, placements, reducedMotion]);

  useEffect(() => {
    if (isInteracting) setHovered(null);
  }, [isInteracting]);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ clock }, delta) => {
    elapsed.current += delta;
    const waveEnabled = defaultView && !isInteracting && !reducedMotion;
    if (finished.current && !waveEnabled && !waveWasActive.current) return;
    if (waveEnabled && waveStartedAt.current === null) waveStartedAt.current = clock.elapsedTime;
    if (!waveEnabled) waveStartedAt.current = null;
    const waveTime = waveStartedAt.current === null ? 0 : clock.elapsedTime - waveStartedAt.current;
    finished.current = writeMatrices(elapsed.current, waveTime, waveEnabled);
    waveWasActive.current = waveEnabled;
  });

  const hoveredPlacement = hovered === null ? null : placements[hovered];
  const tooltipPosition = hoveredPlacement
    ? new Vector3(hoveredPlacement.position[0], hoveredPlacement.height + 0.42, hoveredPlacement.position[2])
    : null;

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    if (isInteracting) return;
    event.stopPropagation();
    const next = event.instanceId ?? null;
    setHovered(current => current === next ? current : next);
  };

  return (
    <>
      <instancedMesh
        ref={mesh}
        args={[geometry, material, placements.length]}
        frustumCulled={false}
        onPointerMove={handlePointerMove}
        onPointerDown={() => setHovered(null)}
        onPointerOut={() => {
          if (!isInteracting) setHovered(null);
        }}
      >
        <primitive object={instanceColors} attach="instanceColor" />
      </instancedMesh>
      {hoveredPlacement && tooltipPosition && (
        <Html position={tooltipPosition} center style={{ pointerEvents: 'none' }}>
          <div className="github-heatmap-tooltip">
            <strong>{hoveredPlacement.day.count}</strong>
            <span>{hoveredPlacement.day.count === 1 ? 'contribution' : 'contributions'}</span>
            <time dateTime={hoveredPlacement.day.date}>{hoveredPlacement.day.date}</time>
          </div>
        </Html>
      )}
    </>
  );
}

function Scene({
  days,
  reducedMotion,
  onUnavailable,
  defaultView,
  onDefaultViewChange,
  resetVersion,
}: SceneProps) {
  const { camera, gl, size } = useThree();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  const resetting = useRef(false);
  const userInteractionSinceReset = useRef(false);
  const [isInteracting, setIsInteracting] = useState(false);
  const fitScratch = useMemo(() => new Vector3(), []);
  const gridBounds = useMemo(() => {
    const first = new Date(`${days[0]?.date ?? '1970-01-01'}T00:00:00Z`);
    const firstWeekday = days[0]?.weekday ?? 0;
    const last = new Date(`${days.at(-1)?.date ?? days[0]?.date ?? '1970-01-01'}T00:00:00Z`);
    const daySpan = Math.max(0, Math.round((last.getTime() - first.getTime()) / 86_400_000));
    const weekCount = Math.floor((daySpan + firstWeekday) / 7) + 1;
    return {
      halfWidth: Math.max(0.5, ((weekCount - 1) * 0.55 + 0.44) / 2),
      halfDepth: (6 * 0.55 + 0.44) / 2,
      maxHeight: 2.43,
    };
  }, [days]);

  const fitCamera = useCallback(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    camera.updateMatrixWorld();

    let minX = Number.POSITIVE_INFINITY;
    let maxX = Number.NEGATIVE_INFINITY;
    let minY = Number.POSITIVE_INFINITY;
    let maxY = Number.NEGATIVE_INFINITY;
    for (const x of [-gridBounds.halfWidth, gridBounds.halfWidth]) {
      for (const y of [0, gridBounds.maxHeight]) {
        for (const z of [-gridBounds.halfDepth, gridBounds.halfDepth]) {
          fitScratch.set(x, y, z).applyMatrix4(camera.matrixWorldInverse);
          minX = Math.min(minX, fitScratch.x);
          maxX = Math.max(maxX, fitScratch.x);
          minY = Math.min(minY, fitScratch.y);
          maxY = Math.max(maxY, fitScratch.y);
        }
      }
    }

    const projectedWidth = Math.max(0.001, maxX - minX);
    const projectedHeight = Math.max(0.001, maxY - minY);
    const nextZoom = Math.min(
      size.width / (projectedWidth * 1.06),
      size.height / (projectedHeight * 1.12),
    );
    if (Number.isFinite(nextZoom) && Math.abs(camera.zoom - nextZoom) > 0.01) {
      camera.zoom = nextZoom;
      camera.updateProjectionMatrix();
    }
  }, [camera, fitScratch, gridBounds, size.height, size.width]);

  const isCameraAtDefault = useCallback(() => {
    const current = controls.current;
    if (!current) return true;
    return Math.abs(current.getAzimuthalAngle()) < 0.002
      && Math.abs(current.getPolarAngle() - DEFAULT_POLAR_ANGLE) < 0.002;
  }, []);

  useLayoutEffect(() => {
    if (!(camera instanceof OrthographicCamera)) return;
    camera.position.set(
      0,
      CAMERA_TARGET_Y + Math.cos(DEFAULT_POLAR_ANGLE) * DEFAULT_CAMERA_RADIUS,
      Math.sin(DEFAULT_POLAR_ANGLE) * DEFAULT_CAMERA_RADIUS,
    );
    camera.lookAt(0, CAMERA_TARGET_Y, 0);
    fitCamera();
  }, [camera, fitCamera]);

  useEffect(() => {
    if (resetVersion === 0 || !(camera instanceof OrthographicCamera)) return;
    resetting.current = true;
    userInteractionSinceReset.current = false;
    camera.position.set(
      0,
      CAMERA_TARGET_Y + Math.cos(DEFAULT_POLAR_ANGLE) * DEFAULT_CAMERA_RADIUS,
      Math.sin(DEFAULT_POLAR_ANGLE) * DEFAULT_CAMERA_RADIUS,
    );
    controls.current?.target.set(0, CAMERA_TARGET_Y, 0);
    controls.current?.update();
    camera.lookAt(0, CAMERA_TARGET_Y, 0);
    fitCamera();
    setIsInteracting(false);
    onDefaultViewChange(true);
    const frame = requestAnimationFrame(() => {
      resetting.current = false;
    });
    return () => cancelAnimationFrame(frame);
  }, [camera, fitCamera, onDefaultViewChange, resetVersion]);

  useEffect(() => {
    const canvas = gl.domElement;
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      onUnavailable();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    return () => canvas.removeEventListener('webglcontextlost', handleContextLost);
  }, [gl, onUnavailable]);

  return (
    <>
      <ambientLight intensity={2.15} />
      <directionalLight position={[4, 13, 8]} intensity={3.1} color="#eafff1" />
      <pointLight position={[-10, 8, -3]} intensity={24} color="#39d353" distance={26} />
      <HeatmapInstances
        days={days}
        reducedMotion={reducedMotion}
        isInteracting={isInteracting}
        defaultView={defaultView}
      />
      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        enableZoom={false}
        enableDamping
        dampingFactor={0.07}
        target={[0, CAMERA_TARGET_Y, 0]}
        minAzimuthAngle={-MAX_AZIMUTH_ANGLE}
        maxAzimuthAngle={MAX_AZIMUTH_ANGLE}
        minPolarAngle={DEFAULT_POLAR_ANGLE}
        maxPolarAngle={1.12}
        onChange={() => {
          fitCamera();
          if (!resetting.current && userInteractionSinceReset.current) {
            onDefaultViewChange(isCameraAtDefault());
          }
        }}
        onStart={() => {
          userInteractionSinceReset.current = true;
          setIsInteracting(true);
        }}
        onEnd={() => {
          setIsInteracting(false);
          onDefaultViewChange(isCameraAtDefault());
        }}
      />
    </>
  );
}

export default function GithubHeatmapScene({ days, reducedMotion, onUnavailable }: Props) {
  const [defaultView, setDefaultView] = useState(true);
  const [resetVersion, setResetVersion] = useState(0);

  return (
    <>
      <Canvas
        orthographic
        className="github-heatmap-canvas"
        role="img"
        aria-label="Interactive 3D GitHub contribution calendar. Drag to rotate and hover a cube for its date and contribution count."
        camera={{
          position: [
            0,
            CAMERA_TARGET_Y + Math.cos(DEFAULT_POLAR_ANGLE) * DEFAULT_CAMERA_RADIUS,
            Math.sin(DEFAULT_POLAR_ANGLE) * DEFAULT_CAMERA_RADIUS,
          ],
          near: 0.1,
          far: 100,
          zoom: 24,
        }}
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      >
        <Scene
          days={days}
          reducedMotion={reducedMotion}
          onUnavailable={onUnavailable}
          defaultView={defaultView}
          onDefaultViewChange={setDefaultView}
          resetVersion={resetVersion}
        />
      </Canvas>
      {!defaultView && (
        <button
          type="button"
          className="github-heatmap-reset"
          onClick={() => setResetVersion(version => version + 1)}
          aria-label="Reset heatmap to its default view"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path d="M4.8 6.2A6 6 0 1 1 4 11M4.8 6.2V2.8m0 3.4h3.4" />
          </svg>
          Reset view
        </button>
      )}
    </>
  );
}
