import { Canvas, useFrame, useThree } from "@react-three/fiber/native";
import type { ReactNode } from "react";
import { useEffect, useMemo, useRef } from "react";
import { StyleSheet } from "react-native";
import {
  BackSide,
  BufferAttribute,
  Color,
  Fog,
  Group,
  Mesh,
  SphereGeometry,
} from "three";

import { useFrameStats } from "@/state/frame-stats";

const SKY_TOP = "#79C1AF";
const SKY_HORIZON = "#F2B27A";
const GROUND = "#8FAF63";

export function FlightScene() {
  return (
    <Canvas
      camera={{ position: [0, 2.6, 8], fov: 58 }}
      gl={{ antialias: true }}
      style={styles.canvas}
    >
      <color attach="background" args={[SKY_TOP]} />
      <SceneEnvironment />
      <SkyDome />
      <DriftingRig>
        <GroundPlane />
      </DriftingRig>
    </Canvas>
  );
}

function SceneEnvironment() {
  const { scene } = useThree();

  useEffect(() => {
    scene.fog = new Fog(SKY_TOP, 16, 72);
  }, [scene]);

  useFrameFps();

  return (
    <>
      <ambientLight intensity={1.1} />
      <directionalLight color="#F4EFE3" intensity={0.45} position={[4, 8, 6]} />
    </>
  );
}

function SkyDome() {
  const geometry = useMemo(() => {
    const sphere = new SphereGeometry(120, 48, 24);
    const top = new Color(SKY_TOP);
    const horizon = new Color(SKY_HORIZON);
    const position = sphere.attributes.position;
    const colors: number[] = [];

    for (let index = 0; index < position.count; index += 1) {
      const y = position.getY(index);
      const blend = Math.min(Math.max((y + 10) / 120, 0), 1);
      const color = horizon.clone().lerp(top, blend);
      colors.push(color.r, color.g, color.b);
    }

    sphere.setAttribute("color", new BufferAttribute(new Float32Array(colors), 3));
    return sphere;
  }, []);

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial attach="material" side={BackSide} vertexColors fog={false} />
    </mesh>
  );
}

function DriftingRig({ children }: { children: ReactNode }) {
  const groupRef = useRef<Group>(null);
  const { camera } = useThree();

  useFrame(({ clock }) => {
    const elapsed = clock.getElapsedTime();
    camera.position.x = Math.sin(elapsed * 0.13) * 0.35;
    camera.position.y = 2.55 + Math.sin(elapsed * 0.09) * 0.12;
    camera.lookAt(Math.sin(elapsed * 0.07) * 0.7, 0.45, 0);

    if (groupRef.current) {
      groupRef.current.position.z = Math.sin(elapsed * 0.08) * 0.45;
    }
  });

  return <group ref={groupRef}>{children}</group>;
}

function GroundPlane() {
  const groundRef = useRef<Mesh>(null);

  useFrame(({ clock }) => {
    if (groundRef.current) {
      groundRef.current.position.y = -0.04 + Math.sin(clock.elapsedTime * 0.05) * 0.01;
    }
  });

  return (
    <mesh ref={groundRef} position={[0, -0.05, -18]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[420, 420, 1, 1]} />
      <meshBasicMaterial color={GROUND} />
    </mesh>
  );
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

const styles = StyleSheet.create({
  canvas: {
    flex: 1,
  },
});
