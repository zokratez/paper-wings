import { Canvas, useFrame, useThree } from "@react-three/fiber/native";
import { useEffect, useMemo, useRef, useState } from "react";
import { StyleSheet } from "react-native";
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Euler,
  Fog,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  Object3D,
  Points,
  Quaternion,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  Vector3,
} from "three";

import { PaintedCraneFlock, PaintedPanorama } from "@/components/painted-world";
import dart from "../../content/planes/classic_dart.json";
import { CHALLENGE_GOALS, PLANES } from "@/content/catalog";
import { getWorldZone, toWorldCoordinates, ZoneLandmark } from "@/content/world-zones";
import wetland from "../../content/regions/wetland_dawn.json";
import { useFlightState } from "@/state/flight-state";
import { useAppFlow } from "@/state/app-flow";
import { useFrameStats } from "@/state/frame-stats";
import {
  GOLDEN_HOUR_SUN_T,
  ReflectionMode,
  useWetlandControls,
  WeatherState,
} from "@/state/wetland-controls";

type RawPalette = (typeof wetland.palettes)[number];

type WetlandPalette = {
  id: string;
  sunT: number;
  skyTop: string;
  skyHorizon: string;
  fog: string;
  cloud: string;
  water: string;
  streak: string;
  sun: string;
  glow: string;
  mountains: string[];
  streakIntensity: number;
};

type DartTuning = typeof dart;

type Thermal = {
  id: string;
  x: number;
  z: number;
  radius: number;
  height: number;
};

type RegionConcept = "wetland" | "patchwork" | "canyon" | "blossom";

const DART_TUNING: DartTuning = dart;
const FIXED_STEP = 1 / 60;
const GRAVITY = -9.8;
const RECOVERY_HEIGHT = 0.34;
const INITIAL_POSITION = new Vector3(-1.7, 1.65, -3.8);
const WORLD_UP = new Vector3(0, 1, 0);
const FORWARD = new Vector3(0, 0, -1);
const THERMALS: Thermal[] = [
  { id: "west", x: -1.1, z: -15, radius: 3.4, height: 4.8 },
  { id: "center", x: 1.8, z: -27, radius: 2.2, height: 5.4 },
  { id: "east", x: 5.2, z: -41, radius: 2.8, height: 4.5 },
];
const RING_ROUTE = [
  { x: -1.55, y: 1.55, z: -8 },
  { x: -1.45, y: 1.7, z: -11 },
  { x: -1.2, y: 2.3, z: -14 },
  { x: -0.75, y: 3.05, z: -17 },
  { x: -0.1, y: 3.25, z: -20 },
  { x: 1.35, y: 1.85, z: -23 },
  { x: 1.8, y: 2.35, z: -26 },
  { x: 0.9, y: 2.8, z: -29 },
  { x: -0.35, y: 2.45, z: -32 },
  { x: -1.4, y: 2.1, z: -35 },
  { x: -0.6, y: 1.75, z: -38 },
  { x: 0.7, y: 2.15, z: -40.5 },
];

const CAMERA_POSITION: [number, number, number] = [0, 2.35, 8.6];
const CAMERA_LOOK_AT = new Vector3(0, 0.46, -13);

export function WetlandScene({
  cameraMode = "chase",
  planeId = "classic_dart",
  regionId = "wetland_dawn",
  scriptedIntro = false,
}: {
  cameraMode?: "chase" | "tableau";
  planeId?: string;
  regionId?: string;
  scriptedIntro?: boolean;
}) {
  const mode = useWetlandControls((state) => state.mode);
  const weather = useWetlandControls((state) => state.weather);
  const sunOverride = useWetlandControls((state) => state.sunOverride);
  const useDeviceClock = useWetlandControls((state) => state.useDeviceClock);
  const clockSunT = useClockSunT();
  const sunT = useDeviceClock ? clockSunT : (sunOverride ?? GOLDEN_HOUR_SUN_T);
  const concept = getRegionConcept(regionId);
  const palette = useMemo(
    () => applyRegionPalette(resolvePalette(sunT, weather), concept),
    [concept, sunT, weather],
  );

  return (
    <Canvas
      camera={{ position: CAMERA_POSITION, fov: 56 }}
      gl={{ antialias: true }}
      style={styles.canvas}
    >
      <color attach="background" args={[palette.skyTop]} />
      <SceneEnvironment palette={palette} sunT={sunT} />
      <CameraDrift continueAfterLaunch={cameraMode === "tableau"} scriptedIntro={scriptedIntro} />
      <SkyDome palette={palette} />
      <PaintedPanorama zoneId={regionId} sunT={sunT} tint={palette.skyHorizon} />
      <SunGlow palette={palette} sunT={sunT} />
      <ZoneLandmarks palette={palette} zoneId={regionId} />
      <TransitionCorridor palette={palette} zoneId={regionId} />
      <RepeatingWorld
        concept={concept}
        mode={mode}
        palette={palette}
        scriptedIntro={scriptedIntro}
        sunT={sunT}
        weather={weather}
      />
      <PaintedCraneFlock />
      <NextRingMoteTrail palette={palette} />
      <RingPetalBurst palette={palette} />
      <FlightPlane
        chaseCamera={cameraMode === "chase"}
        palette={palette}
        planeId={planeId}
        regionId={regionId}
        sunT={sunT}
      />
    </Canvas>
  );
}

function RepeatingWorld({
  concept,
  mode,
  palette,
  scriptedIntro,
  sunT,
  weather,
}: {
  concept: RegionConcept;
  mode: ReflectionMode;
  palette: WetlandPalette;
  scriptedIntro: boolean;
  sunT: number;
  weather: WeatherState;
}) {
  const distance = useFlightState((state) => state.distance);
  const chunkIndex = Math.floor(distance / 42);
  const worldOffset = -chunkIndex * 42;

  return (
    <group position={[0, 0, worldOffset]}>
      <WetlandLayers
        concept={concept}
        mode={mode}
        palette={palette}
        scriptedIntro={scriptedIntro}
        sunT={sunT}
        weather={weather}
      />
      <Thermals palette={palette} />
      <RouteRings chunkIndex={chunkIndex} palette={palette} />
      <GustRibbons palette={palette} />
    </group>
  );
}

function SceneEnvironment({
  palette,
  sunT,
}: {
  palette: WetlandPalette;
  sunT: number;
}) {
  const { scene } = useThree();
  const sunPosition = getSunPosition(sunT);

  useEffect(() => {
    scene.fog = new Fog(palette.fog, 18, 76);
  }, [palette.fog, scene]);

  useFrameFps();

  return (
    <>
      <ambientLight intensity={0.58} />
      <directionalLight
        color={palette.sun}
        intensity={0.82}
        position={[sunPosition.x * 0.2, sunPosition.y * 0.28 + 2, 7]}
      />
    </>
  );
}

function WetlandLayers({
  concept,
  palette,
  mode,
  scriptedIntro,
  sunT,
  weather,
}: {
  concept: RegionConcept;
  palette: WetlandPalette;
  mode: ReflectionMode;
  scriptedIntro: boolean;
  sunT: number;
  weather: WeatherState;
}) {
  return (
    <group>
      <MistBands palette={palette} weather={weather} />
      <ReflectionModeLayer mode={mode} palette={palette} sunT={sunT} weather={weather} />
      <WaterPlane mode={mode} palette={palette} sunT={sunT} weather={weather} />
      <LightStreaks mode={mode} palette={palette} sunT={sunT} weather={weather} />
      <RainRings palette={palette} weather={weather} />
      <Reeds palette={palette} weather={weather} />
      <AirMotes palette={palette} sunT={sunT} weather={weather} />
    </group>
  );
}

function CameraDrift({
  continueAfterLaunch,
  scriptedIntro,
}: {
  continueAfterLaunch: boolean;
  scriptedIntro: boolean;
}) {
  const { camera } = useThree();

  useFrame(({ clock }) => {
    if (useFlightState.getState().launched && !continueAfterLaunch) {
      return;
    }
    const elapsed = clock.getElapsedTime();
    const introPush = scriptedIntro ? Math.min(elapsed * 0.24, 1.8) : 0;
    camera.position.x = Math.sin(elapsed * 0.09) * 0.32;
    camera.position.y = CAMERA_POSITION[1] + Math.sin(elapsed * 0.07) * 0.08;
    camera.position.z = CAMERA_POSITION[2] - introPush;
    camera.lookAt(
      CAMERA_LOOK_AT.x + Math.sin(elapsed * 0.06) * 0.38,
      CAMERA_LOOK_AT.y,
      CAMERA_LOOK_AT.z,
    );
  });

  return null;
}

function SkyDome({ palette }: { palette: WetlandPalette }) {
  const geometry = useMemo(() => {
    const sphere = new SphereGeometry(120, 48, 24);
    const top = new Color(palette.skyTop);
    const horizon = new Color(palette.skyHorizon);
    const position = sphere.attributes.position;
    const colors: number[] = [];

    for (let index = 0; index < position.count; index += 1) {
      const y = position.getY(index);
      const blend = Math.min(Math.max((y + 8) / 96, 0), 1);
      const color = horizon.clone().lerp(top, blend);
      colors.push(color.r, color.g, color.b);
    }

    sphere.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    return sphere;
  }, [palette.skyHorizon, palette.skyTop]);

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial attach="material" side={BackSide} vertexColors fog={false} />
    </mesh>
  );
}

function SunGlow({
  palette,
  sunT,
}: {
  palette: WetlandPalette;
  sunT: number;
}) {
  const sun = getSunPosition(sunT);
  const glowScale = 0.72 + palette.streakIntensity * 0.18;
  const groupRef = useRef<Group>(null);
  const { camera } = useThree();

  useFrame(() => {
    groupRef.current?.position.set(camera.position.x + sun.x, sun.y, camera.position.z - 54);
  });

  return (
    <group ref={groupRef} position={[sun.x, sun.y, -54]}>
      {[2.8, 1.55].map((size, index) => (
        <mesh key={size} scale={[size * glowScale, size * glowScale, 1]}>
          <circleGeometry args={[1, 48]} />
          <meshBasicMaterial
            blending={AdditiveBlending}
            color={index === 0 ? palette.glow : palette.sun}
            depthWrite={false}
            opacity={[0.07, 0.12][index]}
            transparent
          />
        </mesh>
      ))}
      <mesh scale={[0.5, 0.5, 1]}>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color={palette.sun} fog={false} />
      </mesh>
    </group>
  );
}

function MountainStack({ palette }: { palette: WetlandPalette }) {
  const groupRef = useRef<Group>(null);
  const geometries = useMemo(
    () => [makeMountainGeometry(0), makeMountainGeometry(1), makeMountainGeometry(2)],
    [],
  );

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.children.forEach((child, index) => {
        child.position.x = Math.sin(clock.elapsedTime * (0.025 + index * 0.01)) * (0.18 + index * 0.11);
      });
    }
  });

  return (
    <group ref={groupRef}>
      {geometries.map((geometry, index) => (
        <mesh
          geometry={geometry}
          key={index}
          position={[0, 0.42 + index * 0.08, -58 + index * 9]}
          scale={[1.8 - index * 0.22, 1.15 - index * 0.08, 1]}
        >
          <meshBasicMaterial
            color={palette.mountains[index]}
            opacity={0.86 - index * 0.16}
            side={DoubleSide}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function MistBands({
  palette,
  weather,
}: {
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  const groupRef = useRef<Group>(null);
  const opacity = wetland.weather[weather].mistOpacity;

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.x = Math.sin(clock.elapsedTime * 0.035) * 0.7;
    }
  });

  return (
    <group ref={groupRef}>
      {[-49, -40, -31].map((z, index) => (
        <mesh key={z} position={[index * 0.7 - 0.7, 1.0 + index * 0.18, z]}>
          <planeGeometry args={[42 - index * 5, 1.2 + index * 0.3]} />
          <meshBasicMaterial
            color={palette.fog}
            depthWrite={false}
            opacity={opacity - index * 0.05}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function Clouds({
  palette,
  weather,
}: {
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  const groupRef = useRef<Group>(null);
  const weatherSpec = wetland.weather[weather];
  const cloudScale = weatherSpec.cloudScale;
  const cloudY = weatherSpec.cloudY;

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.x = Math.sin(clock.elapsedTime * 0.055) * 0.8;
    }
  });

  return (
    <group ref={groupRef}>
      <group position={[-7.4, cloudY, -34]} scale={[cloudScale, cloudScale, 1]}>
        {[
          [-1.8, -0.12, 1.6],
          [-0.6, 0.18, 2.2],
          [0.9, 0.05, 1.9],
          [2.1, -0.18, 1.25],
        ].map(([x, y, radius]) => (
          <mesh key={`${x}-${radius}`} position={[x, y, 0]} scale={[radius * 1.55, radius, 1]}>
            <circleGeometry args={[1, 32]} />
            <meshBasicMaterial color={palette.cloud} opacity={0.86} transparent />
          </mesh>
        ))}
      </group>
      <group position={[8.5, 3.6, -47]} scale={[0.58 * cloudScale, 0.58 * cloudScale, 1]}>
        {[0, 1, 2].map((index) => (
          <mesh key={index} position={[index * 0.8, Math.sin(index) * 0.18, 0]}>
            <circleGeometry args={[0.95, 24]} />
            <meshBasicMaterial color={palette.cloud} opacity={0.52} transparent />
          </mesh>
        ))}
      </group>
    </group>
  );
}

function RegionLandmarks({
  concept,
  palette,
  weather,
}: {
  concept: RegionConcept;
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  if (concept === "wetland") {
    return null;
  }

  if (concept === "patchwork") {
    return <PatchworkValley palette={palette} weather={weather} />;
  }

  if (concept === "canyon") {
    return <CanyonDusk palette={palette} />;
  }

  return <BlossomOverlook palette={palette} />;
}

function PatchworkValley({
  palette,
  weather,
}: {
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.x = Math.sin(clock.elapsedTime * 0.045) * 0.26;
    }
  });

  return (
    <group ref={groupRef} position={[0, 0.08, -26]}>
      {Array.from({ length: 18 }).map((_, index) => {
        const row = Math.floor(index / 6);
        const col = index % 6;
        const colors = ["#8FAF63", "#C8C879", "#A6B85A", "#D4B56C", "#6F9E78", palette.fog];
        return (
          <mesh
            key={index}
            position={[(col - 2.5) * 4.2, -0.02, -row * 3.2]}
            rotation={[-Math.PI / 2, 0, (index % 3) * 0.05]}
          >
            <planeGeometry args={[3.9, 2.7]} />
            <meshBasicMaterial
              color={colors[index % colors.length]}
              opacity={weather === "rain" ? 0.72 : 0.9}
              transparent
            />
          </mesh>
        );
      })}
      {[-7.5, -1.8, 5.8].map((x, index) => (
        <group key={x} position={[x, 0.22, -5.5 - index * 4.3]} scale={[0.7, 0.7, 0.7]}>
          <mesh position={[0, 0.24, 0]}>
            <boxGeometry args={[1.2, 0.48, 0.72]} />
            <meshBasicMaterial color="#F4EFE3" />
          </mesh>
          <mesh position={[0, 0.62, 0]} rotation={[0, 0, Math.PI / 4]}>
            <boxGeometry args={[0.98, 0.98, 0.76]} />
            <meshBasicMaterial color="#C0533A" />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function CanyonDusk({ palette }: { palette: WetlandPalette }) {
  return (
    <group position={[0, 0.16, -29]}>
      {Array.from({ length: 5 }).map((_, index) => (
        <mesh key={index} position={[-9 + index * 4.6, 0.5 + index * 0.18, -index * 2.4]}>
          <boxGeometry args={[3.8, 1.1 + index * 0.34, 0.8]} />
          <meshBasicMaterial
            color={mixHex(["#713F38", "#A85C42", "#D7834D"][index % 3], palette.fog, index * 0.1)}
            opacity={0.92 - index * 0.08}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function BlossomOverlook({ palette }: { palette: WetlandPalette }) {
  return (
    <group position={[0, 0.18, -18]}>
      {[-8.5, -5.2, 6.6, 9.1].map((x, index) => (
        <group key={x} position={[x, 0, -index * 3.4]}>
          <mesh position={[0, 0.85, 0]}>
            <cylinderGeometry args={[0.08, 0.16, 1.6, 5]} />
            <meshBasicMaterial color="#6C5145" />
          </mesh>
          {[0, 1, 2, 3].map((petal) => (
            <mesh
              key={petal}
              position={[Math.cos(petal * 1.57) * 0.42, 1.72 + Math.sin(petal) * 0.16, Math.sin(petal * 1.57) * 0.18]}
              scale={[0.54, 0.3, 1]}
            >
              <circleGeometry args={[1, 18]} />
              <meshBasicMaterial
                color={mixHex("#F5CAD4", palette.glow, 0.18)}
                depthWrite={false}
                opacity={0.72}
                transparent
              />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function ReflectionModeLayer({
  mode,
  palette,
  sunT,
  weather,
}: {
  mode: ReflectionMode;
  palette: WetlandPalette;
  sunT: number;
  weather: WeatherState;
}) {
  const soft = mode === "A";
  const sun = getSunPosition(sunT);
  const rainFade = wetland.weather[weather].reflectionScale;

  return (
    <group position={[0, 0.02, 0]}>
      <mesh position={[0, -0.4, -35]} scale={[38, 2.2, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial
          color={palette.mountains[2]}
          depthWrite={false}
          opacity={(soft ? 0.12 : 0.24) * rainFade}
          transparent
        />
      </mesh>
      <mesh position={[sun.x * 0.42, -0.16, -21]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[soft ? 5.6 : 3.2, soft ? 22 : 28]} />
        <meshBasicMaterial
          blending={AdditiveBlending}
          color={palette.streak}
          depthWrite={false}
          opacity={(soft ? 0.18 : 0.26) * palette.streakIntensity * rainFade}
          transparent
        />
      </mesh>
      <group position={[-7.1, -0.28, -28]} scale={[1, soft ? -0.42 : -0.62, 1]}>
        <mesh scale={[4.2, 1.4, 1]}>
          <circleGeometry args={[1, 32]} />
          <meshBasicMaterial
            color={palette.cloud}
            depthWrite={false}
            opacity={(soft ? 0.12 : 0.2) * rainFade}
            transparent
          />
        </mesh>
      </group>
    </group>
  );
}

function WaterPlane({
  mode,
  palette,
  sunT,
  weather,
}: {
  mode: ReflectionMode;
  palette: WetlandPalette;
  sunT: number;
  weather: WeatherState;
}) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uWater: { value: new Color(palette.water) },
          uStreak: { value: new Color(palette.streak) },
          uCloud: { value: new Color(palette.cloud) },
          uMode: { value: mode === "A" ? 0 : 1 },
          uRain: { value: weather === "rain" ? 1 : 0 },
          uStreakIntensity: { value: palette.streakIntensity },
          uSunT: { value: sunT },
        },
        vertexShader: `
          varying vec2 vUv;
          void main() {
            vUv = uv;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }
        `,
        fragmentShader: `
          precision mediump float;
          uniform float uTime;
          uniform vec3 uWater;
          uniform vec3 uStreak;
          uniform vec3 uCloud;
          uniform float uMode;
          uniform float uRain;
          uniform float uStreakIntensity;
          uniform float uSunT;
          varying vec2 vUv;

          void main() {
            float wave = sin((vUv.y * 42.0) + uTime * 0.8) * 0.018;
            float shimmer = sin((vUv.x * 65.0) + uTime * 1.9 + wave * 24.0) * 0.5 + 0.5;
            float path = smoothstep(0.36, 0.5, 1.0 - abs(vUv.x - 0.5) * (uMode > 0.5 ? 4.2 : 5.8));
            float horizonFade = smoothstep(0.08, 0.82, vUv.y);
            float rainLines = smoothstep(0.82, 1.0, sin((vUv.x + vUv.y * 0.2) * 95.0 - uTime * 5.0));
            float streak = path * shimmer * horizonFade * uStreakIntensity;
            streak *= mix(0.75, 1.35, uMode);
            streak *= mix(1.0, 0.45, uRain);
            vec3 color = mix(uWater, uStreak, streak);
            float cloudShape = smoothstep(0.42, 0.78, sin(vUv.x * 8.0 + wave * 34.0) * 0.5 + 0.5);
            float cloudReflection = cloudShape * smoothstep(0.34, 0.88, vUv.y) * (1.0 - vUv.y) * 0.28;
            color = mix(color, uCloud, cloudReflection);
            color = mix(color, vec3(0.53, 0.63, 0.68), rainLines * uRain * 0.12);
            gl_FragColor = vec4(color, 0.92);
          }
        `,
      }),
    [],
  );

  useEffect(() => {
    material.uniforms.uWater.value = new Color(palette.water);
    material.uniforms.uStreak.value = new Color(palette.streak);
    material.uniforms.uCloud.value = new Color(palette.cloud);
    material.uniforms.uMode.value = mode === "A" ? 0 : 1;
    material.uniforms.uRain.value = weather === "rain" ? 1 : 0;
    material.uniforms.uStreakIntensity.value = palette.streakIntensity;
    material.uniforms.uSunT.value = sunT;
  }, [material, mode, palette.streak, palette.streakIntensity, palette.water, sunT, weather]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
    meshRef.current?.position.set(camera.position.x, -0.02, camera.position.z - 28);
  });

  return (
    <mesh ref={meshRef} position={[0, -0.02, -24]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[320, 320, 1, 1]} />
      <primitive attach="material" object={material} />
    </mesh>
  );
}

function LightStreaks({
  mode,
  palette,
  sunT,
  weather,
}: {
  mode: ReflectionMode;
  palette: WetlandPalette;
  sunT: number;
  weather: WeatherState;
}) {
  const meshRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const sun = getSunPosition(sunT);
  const count = 18;

  useFrame(({ clock }) => {
    if (!meshRef.current) {
      return;
    }

    for (let index = 0; index < count; index += 1) {
      const z = -9 - index * 1.25;
      const width = (mode === "A" ? 2.4 : 1.65) + Math.sin(index) * 0.35;
      const offset = Math.sin(clock.elapsedTime * 0.5 + index) * 0.18;
      dummy.position.set(sun.x * 0.08 + offset, 0.014, z);
      dummy.rotation.set(-Math.PI / 2, 0, Math.sin(index * 8.1) * 0.04);
      dummy.scale.set(width, 0.035 + index * 0.004, 1);
      dummy.updateMatrix();
      meshRef.current.setMatrixAt(index, dummy.matrix);
    }

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
      <planeGeometry args={[1, 1]} />
      <meshBasicMaterial
        blending={AdditiveBlending}
        color={palette.streak}
        depthWrite={false}
        opacity={
          palette.streakIntensity *
          wetland.weather[weather].streakOpacity
        }
        transparent
      />
    </instancedMesh>
  );
}

function RainRings({
  palette,
  weather,
}: {
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }
    groupRef.current.children.forEach((child, index) => {
      const phase = (clock.elapsedTime * 0.35 + index * 0.19) % 1;
      const scale = 0.4 + phase * 1.9;
      child.scale.set(scale, scale, scale);
      child.position.y = 0.026 + phase * 0.002;
    });
  });

  if (weather !== "rain") {
    return null;
  }

  return (
    <group ref={groupRef}>
      {Array.from({ length: 14 }).map((_, index) => (
        <mesh
          key={index}
          position={[
            ((index * 7.7) % 12) - 6,
            0.026,
            -7 - ((index * 4.1) % 20),
          ]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <ringGeometry args={[0.18, 0.2, 24]} />
          <meshBasicMaterial
            color={palette.fog}
            depthWrite={false}
          opacity={wetland.weather[weather].reflectionScale * 0.64}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function Reeds({
  palette,
  weather,
}: {
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  const meshRef = useRef<InstancedMesh>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const positions = useMemo(
    () =>
      Array.from({ length: 54 }).map((_, index) => ({
        x: ((index * 4.83) % 17) - 8.5,
        z: -5.5 - ((index * 2.37) % 19),
        h: 0.45 + ((index * 1.91) % 1.1),
        lean: ((index % 7) - 3) * 0.035,
      })),
    [],
  );

  useFrame(({ clock }) => {
    if (!meshRef.current) {
      return;
    }

    positions.forEach((reed, index) => {
      const sway = Math.sin(clock.elapsedTime * 0.8 + index) * 0.05;
      dummy.position.set(reed.x, 0.06 + reed.h * 0.24, reed.z);
      dummy.rotation.set(reed.lean + sway, 0, sway * 0.45);
      dummy.scale.set(0.04, reed.h * wetland.weather[weather].reedScale, 0.04);
      dummy.updateMatrix();
      meshRef.current?.setMatrixAt(index, dummy.matrix);
    });

    meshRef.current.instanceMatrix.needsUpdate = true;
  });

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, positions.length]}>
      <coneGeometry args={[0.34, 1, 3]} />
      <meshBasicMaterial color={mixHex(palette.streak, "#5F4B24", 0.42)} transparent />
    </instancedMesh>
  );
}

function CraneCompanions({
  palette,
  scriptedIntro,
}: {
  palette: WetlandPalette;
  scriptedIntro: boolean;
}) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }
    const elapsed = clock.elapsedTime;
    groupRef.current.position.x = -14 + ((elapsed * (scriptedIntro ? 3.1 : 1.15)) % 30);
    groupRef.current.position.y = 2.35 + Math.sin(elapsed * 0.9) * 0.16;
    groupRef.current.children.forEach((child, index) => {
      child.rotation.z = Math.sin(elapsed * 5.2 + index) * 0.18;
    });
  });

  return (
    <group ref={groupRef} position={[-13, 2.4, -13]}>
      {[0, 1, 2, 3].map((index) => (
        <group key={index} position={[-index * 1.1, Math.sin(index) * 0.22, -index * 0.55]} scale={[0.52, 0.52, 0.52]}>
          <mesh scale={[0.56, 0.12, 1]}>
            <circleGeometry args={[1, 18]} />
            <meshBasicMaterial color="#F4EFE3" side={DoubleSide} />
          </mesh>
          <mesh position={[-0.26, 0.12, 0]} rotation={[0, 0, 0.34]} scale={[0.62, 0.08, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color={palette.fog} side={DoubleSide} />
          </mesh>
          <mesh position={[0.26, 0.12, 0]} rotation={[0, 0, -0.34]} scale={[0.62, 0.08, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color={palette.fog} side={DoubleSide} />
          </mesh>
          <mesh position={[0.58, 0.03, 0]} scale={[0.24, 0.035, 1]}>
            <planeGeometry args={[1, 1]} />
            <meshBasicMaterial color="#171B23" side={DoubleSide} />
          </mesh>
          <mesh position={[0.4, 0.12, 0]} scale={[0.08, 0.055, 1]}>
            <circleGeometry args={[1, 12]} />
            <meshBasicMaterial color="#B6312D" side={DoubleSide} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

function AirMotes({
  palette,
  sunT,
  weather,
}: {
  palette: WetlandPalette;
  sunT: number;
  weather: WeatherState;
}) {
  const pointsRef = useRef<Points>(null);
  const geometry = useMemo(() => {
    const positions: number[] = [];
    for (let index = 0; index < 64; index += 1) {
      positions.push(
        ((index * 5.31) % 20) - 10,
        0.8 + ((index * 2.07) % 4.1),
        -7 - ((index * 3.83) % 30),
      );
    }
    const next = new BufferGeometry();
    next.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    return next;
  }, []);

  useFrame(({ clock }) => {
    if (pointsRef.current) {
      pointsRef.current.rotation.y = Math.sin(clock.elapsedTime * 0.05) * 0.025;
      pointsRef.current.position.x = Math.sin(clock.elapsedTime * 0.12 + sunT) * 0.35;
    }
  });

  return (
    <points ref={pointsRef} geometry={geometry}>
      <pointsMaterial
        blending={AdditiveBlending}
        color={palette.glow}
        depthWrite={false}
        opacity={wetland.weather[weather].moteOpacity}
        size={0.065}
        transparent
      />
    </points>
  );
}

function Thermals({ palette }: { palette: WetlandPalette }) {
  const ringRef = useRef<InstancedMesh>(null);
  const pointsRef = useRef<Points>(null);
  const dummy = useMemo(() => new Object3D(), []);
  const motes = useMemo(() => {
    const positions: number[] = [];
    THERMALS.forEach((thermal, thermalIndex) => {
      for (let index = 0; index < 18; index += 1) {
        const angle = (index / 9) * Math.PI * 2 + thermalIndex;
        positions.push(
          thermal.x + Math.cos(angle) * thermal.radius * (0.3 + (index % 3) * 0.16),
          0.22 + (index / 18) * thermal.height,
          thermal.z + Math.sin(angle) * thermal.radius * (0.3 + (index % 3) * 0.16),
        );
      }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(new Float32Array(positions), 3));
    return geometry;
  }, []);

  useFrame(({ clock }) => {
    const elapsed = clock.elapsedTime;
    THERMALS.forEach((thermal, index) => {
      if (!ringRef.current) {
        return;
      }
      const pulse = 0.7 + Math.sin(elapsed * 1.4 + index) * 0.18;
      dummy.position.set(thermal.x, 0.035, thermal.z);
      dummy.rotation.set(-Math.PI / 2, 0, elapsed * 0.22 + index);
      dummy.scale.set(thermal.radius * pulse, thermal.radius * pulse, 1);
      dummy.updateMatrix();
      ringRef.current.setMatrixAt(index, dummy.matrix);
    });
    ringRef.current?.instanceMatrix && (ringRef.current.instanceMatrix.needsUpdate = true);
    if (pointsRef.current) {
      pointsRef.current.position.y = (elapsed * 0.42) % 1.7;
    }
  });

  return (
    <>
      {THERMALS.map((thermal, index) => (
        <mesh
          key={thermal.id}
          position={[thermal.x, thermal.height * 0.5, thermal.z]}
        >
          <cylinderGeometry args={[thermal.radius * 0.72, thermal.radius, thermal.height, 28, 1, true]} />
          <meshBasicMaterial
            blending={AdditiveBlending}
            color={index % 2 === 0 ? palette.streak : palette.glow}
            depthWrite={false}
            opacity={0.13}
            side={DoubleSide}
            transparent
          />
        </mesh>
      ))}
      <instancedMesh ref={ringRef} args={[undefined, undefined, THERMALS.length]}>
        <ringGeometry args={[0.82, 0.88, 32]} />
        <meshBasicMaterial
          blending={AdditiveBlending}
          color={palette.glow}
          depthWrite={false}
          opacity={0.72}
          transparent
        />
      </instancedMesh>
      <points ref={pointsRef} geometry={motes}>
        <pointsMaterial
          blending={AdditiveBlending}
          color={palette.glow}
          depthWrite={false}
          opacity={0.86}
          size={0.13}
          transparent
        />
      </points>
    </>
  );
}

function RouteRings({
  chunkIndex,
  palette,
}: {
  chunkIndex: number;
  palette: WetlandPalette;
}) {
  const groupRef = useRef<Group>(null);
  const collected = useFlightState((state) => state.collectedRingKeys);
  const challengeTier = useAppFlow((state) => state.selectedChallengeTier);
  const routeLength = CHALLENGE_GOALS[challengeTier].rings;
  const ringRadius = challengeTier === "bronze" ? 0.9 : challengeTier === "silver" ? 0.74 : 0.62;
  const nextIndex = RING_ROUTE.slice(0, routeLength).findIndex(
    (_, index) => !collected.includes(`${chunkIndex}:${index}`),
  );

  useFrame(({ clock }) => {
    groupRef.current?.children.forEach((child, index) => {
      const pulse = 1 + Math.sin(clock.elapsedTime * 2.2 + index * 0.7) * 0.07;
      child.scale.setScalar(pulse);
      child.rotation.z = Math.sin(clock.elapsedTime * 0.65 + index) * 0.08;
    });
  });

  return (
    <group ref={groupRef}>
      {RING_ROUTE.slice(0, routeLength).map((ring, index) => {
        const key = `${chunkIndex}:${index}`;
        if (collected.includes(key)) {
          return null;
        }
        const isNext = index === nextIndex;
        return (
          <group key={key} position={[ring.x, ring.y, ring.z]} scale={isNext ? 1.18 : 1}>
            <mesh>
              <torusGeometry args={[ringRadius, 0.1, 12, 40]} />
              <meshBasicMaterial
                blending={AdditiveBlending}
                color={isNext ? palette.glow : palette.streak}
                depthWrite={false}
                opacity={isNext ? 1 : 0.52}
                transparent
              />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

function NextRingMoteTrail({ palette }: { palette: WetlandPalette }) {
  const pointsRef = useRef<Points>(null);
  const geometry = useMemo(() => {
    const next = new BufferGeometry();
    next.setAttribute("position", new BufferAttribute(new Float32Array(18 * 3), 3));
    return next;
  }, []);

  useFrame(({ clock }) => {
    const points = pointsRef.current;
    if (!points) {
      return;
    }
    const flight = useFlightState.getState();
    const origin = new Vector3(...flight.position);
    const target = getNextRingTarget(origin, flight.distance);
    points.visible = flight.launched && target !== null;
    if (!target) {
      return;
    }
    const positions = geometry.attributes.position as BufferAttribute;
    for (let index = 0; index < positions.count; index += 1) {
      const t = (index + 1) / (positions.count + 1);
      const ripple = Math.sin(clock.elapsedTime * 2.2 + index * 1.7) * 0.09;
      positions.setXYZ(
        index,
        origin.x + (target.x - origin.x) * t + ripple,
        origin.y + (target.y - origin.y) * t + Math.sin(t * Math.PI) * 0.4,
        origin.z + (target.worldZ - origin.z) * t,
      );
    }
    positions.needsUpdate = true;
  });

  return (
    <points ref={pointsRef} geometry={geometry} visible={false}>
      <pointsMaterial
        blending={AdditiveBlending}
        color={palette.glow}
        depthWrite={false}
        opacity={0.88}
        size={0.12}
        transparent
      />
    </points>
  );
}

function GustRibbons({ palette }: { palette: WetlandPalette }) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }
    groupRef.current.children.forEach((child, index) => {
      child.position.x = -7 + ((clock.elapsedTime * (1.2 + index * 0.16) + index * 5.4) % 14);
      child.position.y = 1.2 + index * 0.72 + Math.sin(clock.elapsedTime + index) * 0.2;
      child.rotation.z = Math.sin(clock.elapsedTime * 0.7 + index) * 0.12;
    });
  });

  return (
    <group ref={groupRef} position={[0, 0, -19]}>
      {[0, 1, 2, 3].map((index) => (
        <mesh key={index} scale={[2.2 + index * 0.25, 0.055, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            blending={AdditiveBlending}
            color={index % 2 ? palette.glow : palette.fog}
            depthWrite={false}
            opacity={0.25}
            side={DoubleSide}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function RingPetalBurst({ palette }: { palette: WetlandPalette }) {
  const groupRef = useRef<Group>(null);
  const burst = useFlightState((state) => state.ringBurst);
  const animation = useRef({ token: -1, age: 2 });

  useFrame((_, delta) => {
    if (!groupRef.current || !burst) {
      return;
    }
    if (animation.current.token !== burst.token) {
      animation.current = { token: burst.token, age: 0 };
      groupRef.current.position.set(...burst.position);
      groupRef.current.visible = true;
    }
    animation.current.age += delta;
    const age = animation.current.age;
    groupRef.current.children.forEach((child, index) => {
      const angle = (index / 12) * Math.PI * 2;
      child.position.set(Math.cos(angle) * age * 1.8, Math.sin(angle * 2) * age * 0.8, Math.sin(angle) * age * 0.7);
      child.rotation.z += delta * (index % 2 ? 2.5 : -2.1);
    });
    groupRef.current.visible = age < 1.25;
  });

  return (
    <group ref={groupRef} visible={false}>
      {Array.from({ length: 12 }).map((_, index) => (
        <mesh key={index} scale={[0.12, 0.045, 1]}>
          <circleGeometry args={[1, 10]} />
          <meshBasicMaterial
            blending={AdditiveBlending}
            color={index % 3 === 0 ? palette.streak : palette.glow}
            depthWrite={false}
            side={DoubleSide}
            transparent
          />
        </mesh>
      ))}
    </group>
  );
}

function ZoneLandmarks({ palette, zoneId }: { palette: WetlandPalette; zoneId: string }) {
  const zone = getWorldZone(zoneId);
  return (
    <group>
      {zone.landmarks.map((landmark) => (
        <LandmarkSilhouette key={landmark.id} landmark={landmark} palette={palette} />
      ))}
    </group>
  );
}

function LandmarkSilhouette({ landmark, palette }: { landmark: ZoneLandmark; palette: WetlandPalette }) {
  const position = landmark.position;
  if (landmark.kind === "farmhouse") {
    return (
      <group position={position} userData={{ paintedSilhouetteAsset: landmark.paintedSilhouetteAsset }}>
        <mesh><boxGeometry args={[2.4, 1.2, 0.8]} /><meshBasicMaterial color="#F1E4C9" /></mesh>
        <mesh position={[0, 0.85, 0]} rotation={[0, 0, Math.PI / 4]}>
          <boxGeometry args={[1.55, 1.55, 0.84]} /><meshBasicMaterial color="#9B4B38" />
        </mesh>
      </group>
    );
  }
  if (landmark.kind === "mesa" || landmark.kind === "mountain_peak") {
    return (
      <mesh position={position} userData={{ paintedSilhouetteAsset: landmark.paintedSilhouetteAsset }}>
        {landmark.kind === "mesa" ? <boxGeometry args={[5.2, 3.6, 1.2]} /> : <coneGeometry args={[4.2, 6.8, 5]} />}
        <meshBasicMaterial color={palette.mountains[1]} opacity={0.72} transparent />
      </mesh>
    );
  }
  if (landmark.kind === "river_path" || landmark.kind === "field_rows") {
    return (
      <mesh position={position} rotation={[-Math.PI / 2, 0, landmark.kind === "river_path" ? 0.3 : -0.12]}>
        <planeGeometry args={[landmark.kind === "river_path" ? 1.3 : 7.2, 13]} />
        <meshBasicMaterial color={landmark.kind === "river_path" ? palette.water : "#D8BE6A"} opacity={0.62} transparent />
      </mesh>
    );
  }
  return (
    <group position={position} userData={{ paintedSilhouetteAsset: landmark.paintedSilhouetteAsset }}>
      {[-1.7, -0.8, 0.2, 1.2].map((x, index) => (
        <mesh key={x} position={[x, 0.45 + index * 0.08, 0]} scale={[0.22, 1.2 + index * 0.18, 0.22]}>
          <coneGeometry args={[1, 1, 4]} />
          <meshBasicMaterial color={mixHex(palette.streak, "#5F4B24", 0.5)} />
        </mesh>
      ))}
    </group>
  );
}

function TransitionCorridor({ palette, zoneId }: { palette: WetlandPalette; zoneId: string }) {
  const distance = useFlightState((state) => state.distance);
  const neighbor = getWorldZone(zoneId).neighbors[0];
  if (!neighbor || distance < neighbor.transitionStartMeters) {
    return null;
  }
  return (
    <mesh position={[0, 0.015, -80]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[180, 160]} />
      <meshBasicMaterial
        color={neighbor.corridor === "open_water" ? palette.water : "#9CAD68"}
        opacity={0.9}
        transparent
      />
    </mesh>
  );
}

function FlightPlane({
  chaseCamera,
  palette,
  planeId,
  regionId,
  sunT,
}: {
  chaseCamera: boolean;
  palette: WetlandPalette;
  planeId: string;
  regionId: string;
  sunT: number;
}) {
  const groupRef = useRef<Group>(null);
  const { camera, size } = useThree();
  const launchToken = useFlightState((state) => state.launchToken);
  const setTelemetry = useFlightState((state) => state.setTelemetry);
  const setGuidance = useFlightState((state) => state.setGuidance);
  const setPosition = useFlightState((state) => state.setPosition);
  const setWorldPosition = useFlightState((state) => state.setWorldPosition);
  const setNearbyLandmark = useFlightState((state) => state.setNearbyLandmark);
  const collectRing = useFlightState((state) => state.collectRing);
  const land = useFlightState((state) => state.land);
  const tuning = useMemo(() => getPlaneTuning(planeId), [planeId]);
  const geometries = useMemo(
    () => [
      makeTriangleGeometry([0, 0.03, -0.95], [-0.86, 0, 0.58], [0, 0.18, 0.18]),
      makeTriangleGeometry([0, 0.03, -0.95], [0.86, 0, 0.58], [0, 0.18, 0.18]),
      makeTriangleGeometry([0, 0.18, 0.18], [-0.86, 0, 0.58], [0, -0.08, 0.72]),
      makeTriangleGeometry([0, 0.18, 0.18], [0.86, 0, 0.58], [0, -0.08, 0.72]),
    ],
    [],
  );
  const grain = useMemo(() => makePaperGrain(), []);
  const motion = useRef({
    accumulator: 0,
    position: INITIAL_POSITION.clone(),
    velocity: new Vector3(),
    rotation: new Quaternion(),
    elapsed: 0,
    distance: 0,
    lastTelemetry: 0,
    lastGuidance: 0,
    smoothedInput: { roll: 0, pitch: 0 },
  });

  useEffect(() => {
    const state = motion.current;
    state.accumulator = 0;
    state.position.copy(INITIAL_POSITION);
    state.velocity.set(0, 0.7, -tuning.baseSpeed);
    state.rotation.setFromEuler(new Euler(-0.08, 0, 0));
    state.elapsed = 0;
    state.distance = 0;
    state.lastTelemetry = 0;
    state.lastGuidance = 0;
    state.smoothedInput = { roll: 0, pitch: 0 };
  }, [launchToken, tuning.baseSpeed]);

  useFrame((_, delta) => {
    if (!groupRef.current) {
      return;
    }

    const state = useFlightState.getState();
    const frame = motion.current;
    const clampedDelta = Math.min(delta, 0.1);

    if (state.launched && !state.paused) {
      frame.accumulator += clampedDelta;
      while (frame.accumulator >= FIXED_STEP) {
        const smoothing = 1 - Math.exp(-11 * FIXED_STEP);
        frame.smoothedInput.roll += (state.input.roll - frame.smoothedInput.roll) * smoothing;
        frame.smoothedInput.pitch += (state.input.pitch - frame.smoothedInput.pitch) * smoothing;
        stepFlight(frame, frame.smoothedInput, frame.elapsed, tuning);
        frame.accumulator -= FIXED_STEP;
        frame.elapsed += FIXED_STEP;
      }
      frame.distance = Math.max(0, INITIAL_POSITION.z - frame.position.z);
      const ring = getRingHit(frame.position, frame.distance);
      if (ring) {
        collectRing(ring.key, [ring.x, ring.y, ring.worldZ]);
      }
      const thermal = getThermalAt(frame.position);
      if (frame.elapsed - frame.lastTelemetry >= 0.1) {
        setTelemetry({
          distance: frame.distance,
          flightTime: frame.elapsed,
          thermal: thermal?.key ?? null,
        });
        const localPosition = frame.position.toArray() as [number, number, number];
        setPosition(localPosition);
        setWorldPosition(toWorldCoordinates(regionId, localPosition));
        setNearbyLandmark(getNearbyLandmark(regionId, frame.position));
        frame.lastTelemetry = frame.elapsed;
      }
      if (frame.elapsed > 38 && frame.position.y <= 0.22) {
        frame.position.y = 0.18;
        setTelemetry({
          distance: frame.distance,
          flightTime: frame.elapsed,
          thermal: null,
        });
        land();
      }
    }

    groupRef.current.position.copy(frame.position);
    groupRef.current.quaternion.copy(frame.rotation);

    if (chaseCamera) {
      const forward = FORWARD.clone().applyQuaternion(frame.rotation).normalize();
      const up = WORLD_UP.clone().applyQuaternion(frame.rotation).normalize();
      const cameraTarget = frame.position
        .clone()
        .add(forward.multiplyScalar(4.2))
        .add(up.multiplyScalar(0.08));
      const portrait = size.height > size.width;
      const cameraPosition = frame.position
        .clone()
        .sub(FORWARD.clone().applyQuaternion(frame.rotation).normalize().multiplyScalar(portrait ? 6.8 : 5.8))
        .add(WORLD_UP.clone().multiplyScalar(portrait ? 2.35 : 1.9));
      camera.position.lerp(cameraPosition, 1 - Math.exp(-delta * 4.8));
      camera.lookAt(cameraTarget);
      if (state.launched && frame.elapsed - frame.lastGuidance >= 0.1) {
        const target = getNextRingTarget(frame.position, frame.distance);
        if (target) {
          const projected = new Vector3(target.x, target.y, target.worldZ).project(camera);
          setGuidance({
            nextRingAngle: Math.atan2(projected.y, projected.x),
            nextRingDistance: frame.position.distanceTo(new Vector3(target.x, target.y, target.worldZ)),
            nextRingOffscreen:
              projected.z < -1 || projected.z > 1 || Math.abs(projected.x) > 0.82 || Math.abs(projected.y) > 0.76,
          });
        } else {
          setGuidance({ nextRingAngle: 0, nextRingDistance: null, nextRingOffscreen: false });
        }
        frame.lastGuidance = frame.elapsed;
      }
    }
  });

  const paper = mixHex("#F7F0DB", palette.sun, sunT > 0.8 ? 0.08 : 0.18);

  return (
    <group ref={groupRef} position={INITIAL_POSITION.toArray()} scale={[0.82, 0.82, 0.82]}>
      {geometries.map((geometry, index) => (
        <mesh geometry={geometry} key={index}>
          <meshLambertMaterial
            color={index < 2 ? paper : mixHex(paper, "#A9C9D8", 0.18 + index * 0.025)}
            flatShading
            map={grain}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <mesh position={[0, -0.46, -0.2]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.72, 0.28, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#12303C" opacity={0.14} transparent />
      </mesh>
    </group>
  );
}

function stepFlight(
  frame: {
    position: Vector3;
    velocity: Vector3;
    rotation: Quaternion;
  },
  input: { roll: number; pitch: number },
  elapsed: number,
  tuning: DartTuning,
) {
  const forward = FORWARD.clone().applyQuaternion(frame.rotation).normalize();
  const up = WORLD_UP.clone().applyQuaternion(frame.rotation).normalize();
  const speed = frame.velocity.length();
  const forwardSpeed = Math.max(frame.velocity.dot(forward), 0);
  const angleOfAttack = Math.max(-0.45, Math.min(0.45, input.pitch * 0.6));
  const lift = forwardSpeed * 0.18 * tuning.glideEfficiency * (1 + angleOfAttack);
  const acceleration = new Vector3(0, GRAVITY, 0);

  acceleration.add(up.multiplyScalar(lift));
  acceleration.add(
    frame.velocity
      .clone()
      .multiplyScalar(-0.16 / Math.max(speed, 1)),
  );

  const windBase = wetland.flight.windBase;
  const windVariation = wetland.flight.windVariation;
  const wind = new Vector3(
    windBase[0] + Math.sin(elapsed * 0.7) * windVariation[0] + Math.sin(elapsed * 1.9) * 0.42,
    windBase[1] + Math.sin(elapsed * 0.37) * windVariation[1],
    windBase[2] + Math.cos(elapsed * 0.53) * windVariation[2],
  ).multiplyScalar(tuning.windSensitivity);
  acceleration.add(wind);

  const landing = elapsed > 34;
  const thermal = getThermalAt(frame.position);
  if (thermal && !landing) {
    const distance = Math.hypot(frame.position.x - thermal.x, frame.position.z - thermal.worldZ);
    const axisStrength = 1 - Math.min(distance / thermal.radius, 1);
    const heightStrength = 1 - Math.min(Math.max(frame.position.y / thermal.height, 0), 1);
    acceleration.y += axisStrength * heightStrength * tuning.windSensitivity * tuning.thermalMultiplier * 5.2;
  }

  acceleration.x += input.roll * Math.max(speed, tuning.baseSpeed) * 0.48;
  acceleration.y += input.pitch * 11.5;
  if (landing) {
    acceleration.y -= 4.2;
    frame.velocity.y = Math.min(frame.velocity.y, -0.34);
  }

  frame.velocity.add(acceleration.multiplyScalar(FIXED_STEP));
  const minSpeed = tuning.baseSpeed * 0.62;
  if (frame.velocity.length() < minSpeed) {
    frame.velocity.add(forward.multiplyScalar((minSpeed - frame.velocity.length()) * 0.32));
  }

  if (!landing && frame.position.y < RECOVERY_HEIGHT && frame.velocity.y < 0) {
    frame.velocity.y += (RECOVERY_HEIGHT - frame.position.y) * 8 * FIXED_STEP;
    frame.velocity.y *= 0.82;
  }

  frame.position.add(frame.velocity.clone().multiplyScalar(FIXED_STEP));
  if (!landing && frame.position.y < RECOVERY_HEIGHT) {
    frame.position.y = RECOVERY_HEIGHT;
  }

  const target = new Quaternion().setFromEuler(
    new Euler(-input.pitch * 0.52, 0, -input.roll * 0.72),
  );
  frame.rotation.slerp(target, 1 - Math.exp(-tuning.stability * 7 * FIXED_STEP));
}

function getPlaneTuning(planeId: string): DartTuning {
  return (PLANES.find((plane) => plane.id === planeId)?.tuning ?? DART_TUNING) as DartTuning;
}

function getThermalAt(position: Vector3) {
  const distance = Math.max(0, INITIAL_POSITION.z - position.z);
  const worldOffset = -Math.floor(distance / 42) * 42;
  const thermal = THERMALS.find((entry) => {
    const horizontalDistance = Math.hypot(
      position.x - entry.x,
      position.z - worldOffset - entry.z,
    );
    return horizontalDistance <= entry.radius && position.y <= entry.height;
  });
  return thermal
    ? { ...thermal, key: `${Math.floor(distance / 42)}:${thermal.id}`, worldZ: worldOffset + thermal.z }
    : null;
}

function getRingHit(position: Vector3, distance: number) {
  const chunkIndex = Math.floor(distance / 42);
  const worldOffset = -chunkIndex * 42;
  const collected = useFlightState.getState().collectedRingKeys;
  const challengeTier = useAppFlow.getState().selectedChallengeTier;
  const goals = CHALLENGE_GOALS[challengeTier];
  const hitRadius = challengeTier === "bronze" ? 1.5 : challengeTier === "silver" ? 1.0 : 0.78;
  for (let index = 0; index < goals.rings; index += 1) {
    const ring = RING_ROUTE[index];
    const key = `${chunkIndex}:${index}`;
    if (collected.includes(key)) {
      continue;
    }
    const worldZ = worldOffset + ring.z;
    if (Math.hypot(position.x - ring.x, position.y - ring.y, position.z - worldZ) <= hitRadius) {
      return { ...ring, key, worldZ };
    }
  }
  return null;
}

function getNextRingTarget(position: Vector3, distance: number) {
  const chunkIndex = Math.floor(distance / 42);
  const worldOffset = -chunkIndex * 42;
  const collected = useFlightState.getState().collectedRingKeys;
  const challengeTier = useAppFlow.getState().selectedChallengeTier;
  const ringCount = CHALLENGE_GOALS[challengeTier].rings;
  for (let index = 0; index < ringCount; index += 1) {
    const key = `${chunkIndex}:${index}`;
    if (!collected.includes(key)) {
      const ring = RING_ROUTE[index];
      return { ...ring, key, worldZ: worldOffset + ring.z };
    }
  }
  return null;
}

function getNearbyLandmark(zoneId: string, position: Vector3) {
  const landmark = getWorldZone(zoneId).landmarks.find((entry) =>
    Math.hypot(position.x - entry.position[0], position.z - entry.position[2]) <= 10,
  );
  return landmark ? { name: landmark.name, fact: landmark.kidFact } : null;
}

function makePaperGrain() {
  const data = new Uint8Array([
    239, 230, 207, 255, 248, 241, 222, 255, 232, 222, 198, 255, 245, 236, 216, 255,
    247, 239, 218, 255, 235, 227, 207, 255, 250, 242, 224, 255, 238, 229, 205, 255,
    232, 221, 196, 255, 246, 237, 215, 255, 240, 230, 208, 255, 249, 240, 220, 255,
    235, 224, 201, 255, 243, 233, 211, 255, 230, 220, 197, 255, 247, 238, 216, 255,
  ]);
  const texture = new DataTexture(data, 4, 4);
  texture.needsUpdate = true;
  return texture;
}

function useFrameFps() {
  const setFps = useFrameStats((state) => state.setFps);
  const setDrawCalls = useFrameStats((state) => state.setDrawCalls);
  const statsRef = useRef({ frames: 0, lastSample: 0 });

  useFrame(({ clock, gl }) => {
    const stats = statsRef.current;
    const now = clock.getElapsedTime();
    stats.frames += 1;

    if (now - stats.lastSample >= 0.5) {
      setFps(Math.round(stats.frames / (now - stats.lastSample)));
      setDrawCalls(gl.info.render.calls);
      stats.frames = 0;
      stats.lastSample = now;
    }
  });
}

function useClockSunT() {
  const [sunT, setSunT] = useState(getClockSunT);

  useEffect(() => {
    const interval = setInterval(() => setSunT(getClockSunT()), 60_000);
    return () => clearInterval(interval);
  }, []);

  return sunT;
}

function getClockSunT() {
  const now = new Date();
  return (now.getHours() * 60 + now.getMinutes()) / 1440;
}

function resolvePalette(sunT: number, weather: WeatherState): WetlandPalette {
  const palettes = wetland.palettes as RawPalette[];
  const normalized = Math.max(0, Math.min(1, sunT));
  const upperIndex = palettes.findIndex((entry) => entry.sunT >= normalized);
  const upper = palettes[Math.max(upperIndex, 0)] ?? palettes[palettes.length - 1];
  const lower = palettes[Math.max(0, upperIndex - 1)] ?? palettes[0];
  const span = Math.max(upper.sunT - lower.sunT, 0.001);
  const localT = Math.max(0, Math.min(1, (normalized - lower.sunT) / span));

  const mixed: WetlandPalette = {
    id: upper.id,
    sunT: normalized,
    skyTop: mixHex(lower.skyTop, upper.skyTop, localT),
    skyHorizon: mixHex(lower.skyHorizon, upper.skyHorizon, localT),
    fog: mixHex(lower.fog, upper.fog, localT),
    cloud: mixHex(lower.cloud, upper.cloud, localT),
    water: mixHex(lower.water, upper.water, localT),
    streak: mixHex(lower.streak, upper.streak, localT),
    sun: mixHex(lower.sun, upper.sun, localT),
    glow: mixHex(lower.glow, upper.glow, localT),
    mountains: lower.mountains.map((color, index) =>
      mixHex(color, upper.mountains[index] ?? color, localT),
    ),
    streakIntensity:
      lower.streakIntensity +
      (upper.streakIntensity - lower.streakIntensity) * localT,
  };

  return applyWeather(mixed, weather);
}

function applyWeather(palette: WetlandPalette, weather: WeatherState): WetlandPalette {
  const weatherSpec = wetland.weather[weather];
  const adjust = (hex: string) =>
    darkenHex(desaturateHex(hex, weatherSpec.desaturation), weatherSpec.darken);

  return {
    ...palette,
    skyTop: adjust(palette.skyTop),
    skyHorizon: adjust(palette.skyHorizon),
    fog: adjust(palette.fog),
    cloud: adjust(palette.cloud),
    water: adjust(palette.water),
    streak: adjust(palette.streak),
    glow: adjust(palette.glow),
    mountains: palette.mountains.map(adjust),
    streakIntensity: palette.streakIntensity * weatherSpec.streakScale,
  };
}

function getRegionConcept(regionId: string): RegionConcept {
  if (regionId === "patchwork_valley") {
    return "patchwork";
  }
  if (regionId === "canyon_dusk") {
    return "canyon";
  }
  if (regionId === "blossom_overlook") {
    return "blossom";
  }
  return "wetland";
}

function applyRegionPalette(palette: WetlandPalette, concept: RegionConcept): WetlandPalette {
  if (concept === "patchwork") {
    return {
      ...palette,
      fog: mixHex(palette.fog, "#C8C879", 0.22),
      water: mixHex(palette.water, "#6F9E78", 0.28),
      streak: mixHex(palette.streak, "#D4B56C", 0.24),
      mountains: palette.mountains.map((color, index) =>
        mixHex(color, ["#466B55", "#789A65", "#B9C78C"][index] ?? color, 0.35),
      ),
    };
  }

  if (concept === "canyon") {
    return {
      ...palette,
      skyHorizon: mixHex(palette.skyHorizon, "#C95D44", 0.36),
      fog: mixHex(palette.fog, "#A86452", 0.22),
      water: mixHex(palette.water, "#5E3F53", 0.32),
      streak: mixHex(palette.streak, "#E18A4A", 0.28),
      mountains: palette.mountains.map((color, index) =>
        mixHex(color, ["#362A4F", "#68415A", "#A45B4A"][index] ?? color, 0.46),
      ),
    };
  }

  if (concept === "blossom") {
    return {
      ...palette,
      skyTop: mixHex(palette.skyTop, "#9DD0DD", 0.26),
      skyHorizon: mixHex(palette.skyHorizon, "#F5CAD4", 0.34),
      fog: mixHex(palette.fog, "#F5CAD4", 0.22),
      water: mixHex(palette.water, "#7FB5BC", 0.18),
      glow: mixHex(palette.glow, "#F5CAD4", 0.2),
      mountains: palette.mountains.map((color, index) =>
        mixHex(color, ["#315D75", "#7398A2", "#CAD8CE"][index] ?? color, 0.28),
      ),
    };
  }

  return palette;
}

function getSunPosition(sunT: number) {
  if (sunT < 0.18 || sunT > 0.92) {
    return {
      x: sunT < 0.18 ? 7 : -7,
      y: 7.2,
    };
  }
  const arc = Math.sin(Math.PI * sunT);
  return {
    x: (sunT - 0.5) * 26,
    y: 1.4 + arc * 12,
  };
}

function makeMountainGeometry(seed: number) {
  const shape = new Shape();
  const baseY = -1.1;
  const width = 18;
  shape.moveTo(-width, baseY);
  for (let index = 0; index <= 10; index += 1) {
    const x = -width + (index / 10) * width * 2;
    const y = Math.sin(index * 1.7 + seed) * 0.55 + Math.sin(index * 0.8 + seed) * 0.35;
    shape.lineTo(x, y);
  }
  shape.lineTo(width, baseY);
  shape.lineTo(-width, baseY);
  return new ShapeGeometry(shape);
}

function makeTriangleGeometry(a: number[], b: number[], c: number[]) {
  const geometry = new BufferGeometry();
  geometry.setAttribute(
    "position",
    new BufferAttribute(new Float32Array([...a, ...b, ...c]), 3),
  );
  geometry.setIndex([0, 1, 2]);
  geometry.setAttribute(
    "uv",
    new BufferAttribute(new Float32Array([0.5, 0, 0, 1, 1, 1]), 2),
  );
  geometry.computeVertexNormals();
  return geometry;
}

function mixHex(a: string, b: string, t: number) {
  const color = new Color(a).lerp(new Color(b), Math.max(0, Math.min(1, t)));
  return `#${color.getHexString()}`;
}

function desaturateHex(hex: string, amount: number) {
  const color = new Color(hex);
  const gray = color.r * 0.3 + color.g * 0.59 + color.b * 0.11;
  color.r += (gray - color.r) * amount;
  color.g += (gray - color.g) * amount;
  color.b += (gray - color.b) * amount;
  return `#${color.getHexString()}`;
}

function darkenHex(hex: string, amount: number) {
  const color = new Color(hex);
  color.multiplyScalar(1 - amount);
  return `#${color.getHexString()}`;
}

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
  },
});
