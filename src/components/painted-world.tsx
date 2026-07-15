import { Asset } from "expo-asset";
import { useFrame, useThree } from "@react-three/fiber/native";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  BackSide,
  Color,
  DoubleSide,
  Group,
  Mesh,
  ShaderMaterial,
  SRGBColorSpace,
  Texture,
  TextureLoader,
} from "three";

import { getForwardStream, getWorldZone, ZoneConcept } from "@/content/world-zones";

export type PaintedRegion = ZoneConcept | "blossom";

type LayerName = "sky" | "far-mountains" | "mist" | "clouds" | "shore";

const BUNDLED_WORLD_ASSETS: Record<string, number> = {
  "art/world-layers/wetland/sky.png": require("../../art/world-layers/wetland/sky.png"),
  "art/world-layers/wetland/far-mountains.png": require("../../art/world-layers/wetland/far-mountains.png"),
  "art/world-layers/wetland/mist.png": require("../../art/world-layers/wetland/mist.png"),
  "art/world-layers/wetland/clouds.png": require("../../art/world-layers/wetland/clouds.png"),
  "art/world-layers/wetland/shore.png": require("../../art/world-layers/wetland/shore.png"),
  "art/world-layers/patchwork/sky.png": require("../../art/world-layers/patchwork/sky.png"),
  "art/world-layers/patchwork/far-mountains.png": require("../../art/world-layers/patchwork/far-mountains.png"),
  "art/world-layers/patchwork/mist.png": require("../../art/world-layers/patchwork/mist.png"),
  "art/world-layers/patchwork/clouds.png": require("../../art/world-layers/patchwork/clouds.png"),
  "art/world-layers/patchwork/shore.png": require("../../art/world-layers/patchwork/shore.png"),
  "art/world-layers/canyon/sky.png": require("../../art/world-layers/canyon/sky.png"),
  "art/world-layers/canyon/far-mountains.png": require("../../art/world-layers/canyon/far-mountains.png"),
  "art/world-layers/canyon/mist.png": require("../../art/world-layers/canyon/mist.png"),
  "art/world-layers/canyon/clouds.png": require("../../art/world-layers/canyon/clouds.png"),
  "art/world-layers/canyon/shore.png": require("../../art/world-layers/canyon/shore.png"),
};

const CRANE_SHEET = require("../../art/world-layers/crane-sprites-alpha.png");

const LAYER_SPECS: Array<{
  name: LayerName;
  radius: number;
  height: number;
  y: number;
  opacity: number;
  drift: number;
}> = [
  { name: "sky", radius: 116, height: 58, y: 11, opacity: 1, drift: 0.02 },
  { name: "far-mountains", radius: 92, height: 52, y: 9, opacity: 0.9, drift: 0.05 },
  { name: "mist", radius: 78, height: 47, y: 7.5, opacity: 0.46, drift: -0.08 },
  { name: "clouds", radius: 67, height: 43, y: 7, opacity: 0.74, drift: 0.1 },
  { name: "shore", radius: 54, height: 35, y: 4.5, opacity: 0.82, drift: -0.13 },
];

export function PaintedPanorama({
  zoneId,
  sunT,
  tint,
}: {
  zoneId: string;
  sunT: number;
  tint: string;
}) {
  const groupRef = useRef<Group>(null);
  const zone = getWorldZone(zoneId);
  const sources = useMemo(
    () => {
      const paths: Record<LayerName, string> = {
        sky: zone.panorama.sky,
        "far-mountains": zone.panorama.farMountains,
        mist: zone.panorama.mist,
        clouds: zone.panorama.clouds,
        shore: zone.panorama.shore,
      };
      return LAYER_SPECS.map((spec) => BUNDLED_WORLD_ASSETS[paths[spec.name]]);
    },
    [zone],
  );
  const textures = useBundledTextures(sources);
  const { camera } = useThree();

  useEffect(() => {
    const neighborAssets = getForwardStream(zoneId)
      .slice(1)
      .flatMap((neighbor) => Object.values(neighbor.panorama))
      .map((path) => BUNDLED_WORLD_ASSETS[path])
      .filter(Boolean);
    void Asset.loadAsync(neighborAssets);
  }, [zoneId]);

  useFrame(({ clock }) => {
    if (!groupRef.current) {
      return;
    }
    groupRef.current.position.set(camera.position.x, 0, camera.position.z);
    groupRef.current.children.forEach((child, index) => {
      const spec = LAYER_SPECS[index];
      child.rotation.y =
        camera.position.x * (0.0007 + index * 0.00022) +
        camera.position.z * (0.00016 + index * 0.00004) +
        clock.elapsedTime * spec.drift * 0.002;
    });
  });

  return (
    <group ref={groupRef}>
      {textures.map((texture, index) => {
        const spec = LAYER_SPECS[index];
        if (!texture) {
          return null;
        }
        return (
          <PaintedCylinder
            height={spec.height}
            key={`${zoneId}-${spec.name}`}
            opacity={spec.opacity}
            radius={spec.radius}
            sunT={sunT}
            texture={texture}
            tint={tint}
            y={spec.y}
            zoneId={zoneId}
          />
        );
      })}
    </group>
  );
}

function PaintedCylinder({
  height,
  opacity,
  radius,
  sunT,
  texture,
  tint,
  y,
  zoneId,
}: {
  height: number;
  opacity: number;
  radius: number;
  sunT: number;
  texture: Texture;
  tint: string;
  y: number;
  zoneId: string;
}) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        depthWrite: opacity >= 0.99,
        side: BackSide,
        transparent: true,
        uniforms: {
          uMap: { value: texture },
          uOpacity: { value: opacity },
          uTint: { value: new Color(tint) },
          uTintStrength: { value: Math.min(Math.abs(sunT - 0.72) * 0.75, 0.42) },
          uCraneMask: { value: zoneId === "wetland_dawn" ? 1 : zoneId === "patchwork_valley" ? 2 : 0 },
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
          uniform sampler2D uMap;
          uniform float uOpacity;
          uniform vec3 uTint;
          uniform float uTintStrength;
          uniform float uCraneMask;
          varying vec2 vUv;

          void main() {
            float mirroredU = 1.0 - abs(fract(vUv.x * 2.0) * 2.0 - 1.0);
            vec4 painted = texture2D(uMap, vec2(mirroredU, vUv.y));
            float craneMask = 0.0;
            if (uCraneMask < 1.5 && uCraneMask > 0.5) {
              float craneX = smoothstep(0.20, 0.27, mirroredU) * (1.0 - smoothstep(0.38, 0.44, mirroredU));
              float craneY = smoothstep(0.20, 0.27, vUv.y) * (1.0 - smoothstep(0.57, 0.64, vUv.y));
              craneMask = craneX * craneY;
            } else if (uCraneMask > 1.5) {
              float craneX = smoothstep(0.25, 0.31, mirroredU) * (1.0 - smoothstep(0.48, 0.54, mirroredU));
              float craneY = smoothstep(0.70, 0.77, vUv.y) * (1.0 - smoothstep(0.97, 1.0, vUv.y));
              craneMask = craneX * craneY;
            }
            painted.a *= 1.0 - craneMask;
            painted.rgb = mix(painted.rgb, painted.rgb * uTint * 1.22, uTintStrength);
            painted.a *= uOpacity;
            if (painted.a < 0.012) discard;
            gl_FragColor = painted;
          }
        `,
      }),
    [opacity, sunT, texture, tint, zoneId],
  );

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh position={[0, y, 0]}>
      <cylinderGeometry args={[radius, radius, height, 96, 1, true]} />
      <primitive attach="material" object={material} />
    </mesh>
  );
}

export function PaintedCraneFlock() {
  const [texture] = useBundledTextures(useMemo(() => [CRANE_SHEET], []));

  if (!texture) {
    return null;
  }

  return (
    <>
      <AnimatedCrane delay={0.2} distance={82} scale={0.72} texture={texture} />
      <AnimatedCrane delay={1.1} distance={88} scale={0.62} texture={texture} />
      <AnimatedCrane delay={1.9} distance={94} scale={0.56} texture={texture} />
      <AnimatedCrane delay={2.7} distance={101} scale={0.48} texture={texture} />
    </>
  );
}

function AnimatedCrane({
  delay,
  distance,
  scale,
  texture,
}: {
  delay: number;
  distance: number;
  scale: number;
  texture: Texture;
}) {
  const meshRef = useRef<Mesh>(null);
  const { camera } = useThree();
  const material = useMemo(
    () =>
      new ShaderMaterial({
        depthWrite: false,
        side: DoubleSide,
        transparent: true,
        uniforms: {
          uMap: { value: texture },
          uFrame: { value: 0 },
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
          uniform sampler2D uMap;
          uniform float uFrame;
          varying vec2 vUv;
          void main() {
            vec2 frameUv = vec2((vUv.x + uFrame) / 3.0, vUv.y);
            vec4 crane = texture2D(uMap, frameUv);
            if (crane.a < 0.08) discard;
            gl_FragColor = crane;
          }
        `,
      }),
    [texture],
  );

  useEffect(() => () => material.dispose(), [material]);

  useFrame(({ clock }) => {
    if (!meshRef.current) {
      return;
    }
    const elapsed = clock.elapsedTime + delay;
    const travel = ((elapsed * 0.48) % 34) - 17;
    meshRef.current.position.set(
      camera.position.x + travel + delay * 1.8,
      camera.position.y + 9.5 + delay * 0.65,
      camera.position.z - distance,
    );
    meshRef.current.quaternion.copy(camera.quaternion);
    material.uniforms.uFrame.value = Math.floor(elapsed * 1.7) % 3;
  });

  return (
    <mesh ref={meshRef} scale={[scale * 2.9, scale, 1]}>
      <planeGeometry args={[1, 1]} />
      <primitive attach="material" object={material} />
    </mesh>
  );
}

function useBundledTextures(sources: number[]) {
  const [textures, setTextures] = useState<Array<Texture | null>>(() => sources.map(() => null));

  useEffect(() => {
    let cancelled = false;
    const loaded: Texture[] = [];
    setTextures(sources.map(() => null));

    void Promise.all(
      sources.map(async (source) => {
        const [asset] = await Asset.loadAsync(source);
        const texture = await new TextureLoader().loadAsync(asset.localUri ?? asset.uri);
        texture.colorSpace = SRGBColorSpace;
        texture.needsUpdate = true;
        loaded.push(texture);
        return texture;
      }),
    ).then((next) => {
      if (!cancelled) {
        setTextures(next);
      }
    });

    return () => {
      cancelled = true;
      loaded.forEach((texture) => texture.dispose());
    };
  }, [sources]);

  return textures;
}
