import { Canvas } from '@react-three/fiber';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import { useMissionStore } from '../../store/useMissionStore';
import { CameraRig } from './CameraRig';
import { ItenasCityLayer } from './ItenasCityLayer';
import { LabIWillInterior } from './interior/LabIWillInterior';
import { DroneHologram } from './DroneHologram';
import { TerrainMissionLayer } from './TerrainMissionLayer';
import { WaypointMission } from '../3d/WaypointMission';

function SceneLightingAndEffects() {
  // Boolean selector fires only when crossing interior enter/exit bounds (zero per-frame re-renders)
  const isInterior = useMissionStore(
    (s) => s.scrollProgress >= 0.188 && s.scrollProgress <= 0.382
  );

  return (
    <>
      {isInterior ? (
        /* Soft, even matte indoor lighting for Lab I-Will (eliminates ceiling hotspots & whiteboard glare) */
        <>
          <fogExp2 attach="fog" args={['#080d17', 0.00001]} />
          <ambientLight intensity={0.76} color="#faf8f3" />
          <hemisphereLight args={['#f5f2ea', '#b8b5ad', 0.5]} />
          <directionalLight position={[3, 8, 9]} intensity={0.44} color="#fffaf0" />
        </>
      ) : (
        /* Crisp Night Atmosphere: subtle deep night-blue fog + balanced hemisphere, moonlight & warm front fill */
        <>
          <fogExp2 attach="fog" args={['#080d17', 0.00095]} />
          <ambientLight intensity={0.54} />
          <hemisphereLight args={['#c8d8ed', '#121826', 0.86]} />
          <directionalLight position={[140, 210, 120]} intensity={1.15} color="#dce7f7" />
          <directionalLight position={[-115, 88, 145]} intensity={0.68} color="#ffe3c2" />
        </>
      )}

      {/* Restrain Bloom heavily during bright interior mode so white ceiling & whiteboard stay crisp */}
      <EffectComposer multisampling={0}>
        <Bloom
          luminanceThreshold={isInterior ? 1.4 : 1.15}
          mipmapBlur
          intensity={isInterior ? 0.04 : 0.32}
        />
        <Vignette eskil={false} offset={0.28} darkness={isInterior ? 0.26 : 0.44} />
      </EffectComposer>
    </>
  );
}

export function AstraVersaCanvas() {
  return (
    <div className="fixed inset-0 z-0 h-screen w-screen bg-[#070a12]" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [-136, 9.5, 94.5], fov: 44, near: 0.5, far: 2200 }}
        onCreated={() => {
          useMissionStore.getState().setCanvasCreated(true);
        }}
      >
        <color attach="background" args={['#080d17']} />

        <SceneLightingAndEffects />
        <CameraRig />
        <ItenasCityLayer />
        <LabIWillInterior />
        <DroneHologram />
        <TerrainMissionLayer />
        <WaypointMission />
      </Canvas>
    </div>
  );
}
