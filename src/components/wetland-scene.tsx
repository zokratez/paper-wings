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

import dart from "../../content/planes/classic_dart.json";
import { PLANES } from "@/content/catalog";
import wetland from "../../content/regions/wetland_dawn.json";
import { useFlightState } from "@/state/flight-state";
import { useFrameStats } from "@/state/frame-stats";
import {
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
  const clockSunT = useClockSunT();
  const sunT = sunOverride ?? clockSunT;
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
      <SunGlow palette={palette} sunT={sunT} />
      <WetlandLayers
        concept={concept}
        mode={mode}
        palette={palette}
        scriptedIntro={scriptedIntro}
        sunT={sunT}
        weather={weather}
      />
      <Thermals palette={palette} />
      <FlightPlane
        chaseCamera={cameraMode === "chase"}
        palette={palette}
        planeId={planeId}
        sunT={sunT}
      />
    </Canvas>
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
      <MountainStack palette={palette} />
      <MistBands palette={palette} weather={weather} />
      <Clouds palette={palette} weather={weather} />
      <RegionLandmarks concept={concept} palette={palette} weather={weather} />
      <ReflectionModeLayer mode={mode} palette={palette} sunT={sunT} weather={weather} />
      <WaterPlane mode={mode} palette={palette} sunT={sunT} weather={weather} />
      <LightStreaks mode={mode} palette={palette} sunT={sunT} weather={weather} />
      <RainRings palette={palette} weather={weather} />
      <Reeds palette={palette} weather={weather} />
      <Crane palette={palette} />
      <CraneCompanions palette={palette} scriptedIntro={scriptedIntro} />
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
  const glowScale = 1 + palette.streakIntensity * 0.7;

  return (
    <group position={[sun.x, sun.y, -54]}>
      {[8.2, 5.4, 3.1].map((size, index) => (
        <mesh key={size} scale={[size * glowScale, size * glowScale, 1]}>
          <circleGeometry args={[1, 48]} />
          <meshBasicMaterial
            blending={AdditiveBlending}
            color={index === 0 ? palette.glow : palette.sun}
            depthWrite={false}
            opacity={[0.08, 0.11, 0.16][index]}
            transparent
          />
        </mesh>
      ))}
      <mesh scale={[0.65, 0.65, 1]}>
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
      <CraneReflection mode={mode} palette={palette} weather={weather} />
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
  const material = useMemo(
    () =>
      new ShaderMaterial({
        transparent: true,
        uniforms: {
          uTime: { value: 0 },
          uWater: { value: new Color(palette.water) },
          uStreak: { value: new Color(palette.streak) },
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
    material.uniforms.uMode.value = mode === "A" ? 0 : 1;
    material.uniforms.uRain.value = weather === "rain" ? 1 : 0;
    material.uniforms.uStreakIntensity.value = palette.streakIntensity;
    material.uniforms.uSunT.value = sunT;
  }, [material, mode, palette.streak, palette.streakIntensity, palette.water, sunT, weather]);

  useFrame(({ clock }) => {
    material.uniforms.uTime.value = clock.getElapsedTime();
  });

  return (
    <mesh position={[0, -0.02, -24]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[92, 64, 1, 1]} />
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

function Crane({ palette }: { palette: WetlandPalette }) {
  const groupRef = useRef<Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.position.y = 0.42 + Math.sin(clock.elapsedTime * 1.2) * 0.025;
      groupRef.current.rotation.z = Math.sin(clock.elapsedTime * 0.8) * 0.018;
    }
  });

  return (
    <group ref={groupRef} position={[2.2, 0.42, -8.6]} scale={[0.9, 0.9, 0.9]}>
      <mesh scale={[0.74, 0.36, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color="#F4EFE3" side={DoubleSide} />
      </mesh>
      <mesh position={[0.62, 0.24, 0]} rotation={[0, 0, -0.75]} scale={[0.1, 0.88, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#202536" side={DoubleSide} />
      </mesh>
      <mesh position={[0.94, 0.74, 0]} scale={[0.2, 0.2, 1]}>
        <circleGeometry args={[1, 24]} />
        <meshBasicMaterial color="#F4EFE3" side={DoubleSide} />
      </mesh>
      <mesh position={[0.96, 0.9, 0]} scale={[0.16, 0.08, 1]}>
        <circleGeometry args={[1, 18]} />
        <meshBasicMaterial color="#B6312D" side={DoubleSide} />
      </mesh>
      <mesh position={[1.17, 0.74, 0]} scale={[0.34, 0.045, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color="#1A1B23" side={DoubleSide} />
      </mesh>
      {[-0.14, 0.12].map((x) => (
        <mesh key={x} position={[x, -0.56, 0]} scale={[0.035, 0.8, 1]}>
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial color="#1A1B23" side={DoubleSide} />
        </mesh>
      ))}
      <mesh position={[-0.18, -0.02, -0.01]} scale={[0.48, 0.2, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color={mixHex(palette.fog, "#FFFFFF", 0.35)} opacity={0.35} transparent />
      </mesh>
    </group>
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

function CraneReflection({
  mode,
  palette,
  weather,
}: {
  mode: ReflectionMode;
  palette: WetlandPalette;
  weather: WeatherState;
}) {
  const opacity = (mode === "A" ? 0.18 : 0.28) * (weather === "rain" ? 0.5 : 1);

  return (
    <group position={[2.2, -0.3, -8.6]} scale={[0.9, mode === "A" ? -0.34 : -0.54, 0.9]}>
      <mesh scale={[0.74, 0.36, 1]}>
        <circleGeometry args={[1, 32]} />
        <meshBasicMaterial color={palette.fog} opacity={opacity} transparent />
      </mesh>
      <mesh position={[0.62, 0.24, 0]} rotation={[0, 0, -0.75]} scale={[0.1, 0.88, 1]}>
        <planeGeometry args={[1, 1]} />
        <meshBasicMaterial color={palette.fog} opacity={opacity} transparent />
      </mesh>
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
      for (let index = 0; index < 8; index += 1) {
        const angle = (index / 8) * Math.PI * 2 + thermalIndex;
        positions.push(
          thermal.x + Math.cos(angle) * thermal.radius * 0.62,
          0.22 + (index % 4) * 0.55,
          thermal.z + Math.sin(angle) * thermal.radius * 0.62,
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
      <instancedMesh ref={ringRef} args={[undefined, undefined, THERMALS.length]}>
        <ringGeometry args={[0.82, 0.88, 32]} />
        <meshBasicMaterial
          blending={AdditiveBlending}
          color={palette.glow}
          depthWrite={false}
          opacity={0.24}
          transparent
        />
      </instancedMesh>
      <points ref={pointsRef} geometry={motes}>
        <pointsMaterial
          blending={AdditiveBlending}
          color={palette.glow}
          depthWrite={false}
          opacity={0.38}
          size={0.08}
          transparent
        />
      </points>
    </>
  );
}

function FlightPlane({
  chaseCamera,
  palette,
  planeId,
  sunT,
}: {
  chaseCamera: boolean;
  palette: WetlandPalette;
  planeId: string;
  sunT: number;
}) {
  const groupRef = useRef<Group>(null);
  const { camera } = useThree();
  const launchToken = useFlightState((state) => state.launchToken);
  const setTelemetry = useFlightState((state) => state.setTelemetry);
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
  });

  useEffect(() => {
    const state = motion.current;
    state.accumulator = 0;
    state.position.copy(INITIAL_POSITION);
    state.velocity.set(0, 0, 0);
    state.rotation.setFromEuler(new Euler(-0.08, 0, 0));
    state.elapsed = 0;
    state.distance = 0;
    state.lastTelemetry = 0;
  }, [launchToken]);

  useFrame((_, delta) => {
    if (!groupRef.current) {
      return;
    }

    const state = useFlightState.getState();
    const frame = motion.current;
    const clampedDelta = Math.min(delta, 0.1);

    if (state.launched) {
      frame.accumulator += clampedDelta;
      while (frame.accumulator >= FIXED_STEP) {
        stepFlight(frame, state.input, frame.elapsed, tuning);
        frame.accumulator -= FIXED_STEP;
        frame.elapsed += FIXED_STEP;
      }
      frame.distance = Math.max(0, INITIAL_POSITION.z - frame.position.z);
      if (frame.elapsed - frame.lastTelemetry >= 0.1) {
        setTelemetry({
          distance: frame.distance,
          flightTime: frame.elapsed,
          thermal: getThermalAt(frame.position)?.id ?? null,
        });
        frame.lastTelemetry = frame.elapsed;
      }
    }

    groupRef.current.position.copy(frame.position);
    groupRef.current.quaternion.copy(frame.rotation);

    if (chaseCamera) {
      const forward = FORWARD.clone().applyQuaternion(frame.rotation).normalize();
      const up = WORLD_UP.clone().applyQuaternion(frame.rotation).normalize();
      const cameraTarget = frame.position
        .clone()
        .add(forward.multiplyScalar(2.6))
        .add(up.multiplyScalar(0.2));
      const cameraPosition = frame.position
        .clone()
        .sub(FORWARD.clone().applyQuaternion(frame.rotation).normalize().multiplyScalar(5.4))
        .add(WORLD_UP.clone().multiplyScalar(1.8));
      camera.position.lerp(cameraPosition, 1 - Math.exp(-delta * 4.8));
      camera.lookAt(cameraTarget);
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
    windBase[0] + Math.sin(elapsed * 0.7) * windVariation[0],
    windBase[1] + Math.sin(elapsed * 0.37) * windVariation[1],
    windBase[2] + Math.cos(elapsed * 0.53) * windVariation[2],
  ).multiplyScalar(tuning.windSensitivity);
  acceleration.add(wind);

  const thermal = getThermalAt(frame.position);
  if (thermal) {
    const distance = Math.hypot(frame.position.x - thermal.x, frame.position.z - thermal.z);
    const axisStrength = 1 - Math.min(distance / thermal.radius, 1);
    const heightStrength = 1 - Math.min(Math.max(frame.position.y / thermal.height, 0), 1);
    acceleration.y += axisStrength * heightStrength * tuning.windSensitivity * tuning.thermalMultiplier * 2.8;
  }

  frame.velocity.add(acceleration.multiplyScalar(FIXED_STEP));
  const minSpeed = tuning.baseSpeed * 0.62;
  if (frame.velocity.length() < minSpeed) {
    frame.velocity.add(forward.multiplyScalar((minSpeed - frame.velocity.length()) * 0.32));
  }

  if (frame.position.y < RECOVERY_HEIGHT && frame.velocity.y < 0) {
    frame.velocity.y += (RECOVERY_HEIGHT - frame.position.y) * 8 * FIXED_STEP;
    frame.velocity.y *= 0.82;
  }

  frame.position.add(frame.velocity.clone().multiplyScalar(FIXED_STEP));
  if (frame.position.y < RECOVERY_HEIGHT) {
    frame.position.y = RECOVERY_HEIGHT;
  }

  const target = new Quaternion().setFromEuler(
    new Euler(-input.pitch * 0.34, 0, -input.roll * 0.58),
  );
  frame.rotation.slerp(target, 1 - Math.exp(-tuning.stability * 7 * FIXED_STEP));
}

function getPlaneTuning(planeId: string): DartTuning {
  return (PLANES.find((plane) => plane.id === planeId)?.tuning ?? DART_TUNING) as DartTuning;
}

function getThermalAt(position: Vector3) {
  return THERMALS.find((thermal) => {
    const horizontalDistance = Math.hypot(position.x - thermal.x, position.z - thermal.z);
    return horizontalDistance <= thermal.radius && position.y <= thermal.height;
  });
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
  const statsRef = useRef({ frames: 0, lastSample: 0 });

  useFrame(({ clock }) => {
    const stats = statsRef.current;
    const now = clock.getElapsedTime();
    stats.frames += 1;

    if (now - stats.lastSample >= 0.5) {
      setFps(Math.round(stats.frames / (now - stats.lastSample)));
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
