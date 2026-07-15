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

export type PaintedRegion = "wetland" | "patchwork" | "canyon" | "blossom";

type LayerName = "sky" | "far-mountains" | "mist" | "clouds" | "shore";

const WORLD_LAYERS: Record<PaintedRegion, Record<LayerName, number>> = {
  wetland: {
    sky: require("../../art/world-layers/wetland/sky.png"),
    "far-mountains": require("../../art/world-layers/wetland/far-mountains.png"),
    mist: require("../../art/world-layers/wetland/mist.png"),
    clouds: require("../../art/world-layers/wetland/clouds.png"),
    shore: require("../../art/world-layers/wetland/shore.png"),
  },
  patchwork: {
    sky: require("../../art/world-layers/patchwork/sky.png"),
    "far-mountains": require("../../art/world-layers/patchwork/far-mountains.png"),
    mist: require("../../art/world-layers/patchwork/mist.png"),
    clouds: require("../../art/world-layers/patchwork/clouds.png"),
    shore: require("../../art/world-layers/patchwork/shore.png"),
  },
  canyon: {
    sky: require("../../art/world-layers/canyon/sky.png"),
    "far-mountains": require("../../art/world-layers/canyon/far-mountains.png"),
    mist: require("../../art/world-layers/canyon/mist.png"),
    clouds: require("../../art/world-layers/canyon/clouds.png"),
    shore: require("../../art/world-layers/canyon/shore.png"),
  },
  blossom: {
    sky: require("../../art/world-layers/blossom/sky.png"),
    "far-mountains": require("../../art/world-layers/blossom/far-mountains.png"),
    mist: require("../../art/world-layers/blossom/mist.png"),
    clouds: require("../../art/world-layers/blossom/clouds.png"),
    shore: require("../../art/world-layers/blossom/shore.png"),
  },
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
  region,
  sunT,
  tint,
}: {
  region: PaintedRegion;
  sunT: number;
  tint: string;
}) {
  const groupRef = useRef<Group>(null);
  const sources = useMemo(() => LAYER_SPECS.map((spec) => WORLD_LAYERS[region][spec.name]), [region]);
  const textures = useBundledTextures(sources);
  const { camera } = useThree();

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
            key={`${region}-${spec.name}`}
            opacity={spec.opacity}
            radius={spec.radius}
            sunT={sunT}
            texture={texture}
            tint={tint}
            y={spec.y}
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
}: {
  height: number;
  opacity: number;
  radius: number;
  sunT: number;
  texture: Texture;
  tint: string;
  y: number;
}) {
  const material = useMemo(
    () =>
      new ShaderMaterial({
        depthWrite: opacity >= 0.99,
        side: BackSide,
        transparent: opacity < 0.99,
        uniforms: {
          uMap: { value: texture },
          uOpacity: { value: opacity },
          uTint: { value: new Color(tint) },
          uTintStrength: { value: Math.min(Math.abs(sunT - 0.72) * 0.75, 0.42) },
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
          varying vec2 vUv;

          void main() {
            float mirroredU = 1.0 - abs(fract(vUv.x * 2.0) * 2.0 - 1.0);
            vec4 painted = texture2D(uMap, vec2(mirroredU, vUv.y));
            painted.rgb = mix(painted.rgb, painted.rgb * uTint * 1.22, uTintStrength);
            painted.a *= uOpacity;
            if (painted.a < 0.012) discard;
            gl_FragColor = painted;
          }
        `,
      }),
    [opacity, sunT, texture, tint],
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
      <AnimatedCrane delay={0} distance={14} scale={2.9} texture={texture} />
      <AnimatedCrane delay={0.8} distance={29} scale={1.05} texture={texture} />
      <AnimatedCrane delay={1.6} distance={31} scale={0.92} texture={texture} />
      <AnimatedCrane delay={2.3} distance={34} scale={0.82} texture={texture} />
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
    const closePass = distance < 20;
    const travel = ((elapsed * (closePass ? 2.2 : 0.62)) % (closePass ? 34 : 24)) - (closePass ? 17 : 12);
    meshRef.current.position.set(
      camera.position.x + travel + delay * 1.8,
      camera.position.y + (closePass ? 2.5 : 7.5 + delay * 0.5),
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
