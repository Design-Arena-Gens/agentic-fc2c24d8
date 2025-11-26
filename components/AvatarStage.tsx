"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { Environment, OrbitControls, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useEffect, useMemo, useRef } from "react";

type Props = {
  speaking: boolean;
  emotion?: "calm" | "thinking" | "warm" | "concerned";
};

function Robot({ speaking, emotion = "calm" }: Props) {
  const group = useRef<THREE.Group>(null);
  const { scene, animations } = useGLTF(
    "https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb"
  );
  const mixer = useMemo(() => new THREE.AnimationMixer(scene), [scene]);
  const idleAction = useRef<THREE.AnimationAction | null>(null);
  const clock = useMemo(() => new THREE.Clock(), []);

  // Mild sway/idle motion + fake lip sync on speaking
  useFrame(() => {
    const t = clock.getElapsedTime();
    if (group.current) {
      const g = group.current;
      g.position.y = 0.02 * Math.sin(t * 1.2) + 0.02;
      g.rotation.y = Math.sin(t * 0.3) * 0.05 + (speaking ? Math.sin(t * 3) * 0.02 : 0);
    }
    // crude jaw open/close via morph targets if exist
    scene.traverse(obj => {
      const mesh = obj as THREE.Mesh & { morphTargetDictionary?: any; morphTargetInfluences?: number[] };
      if (mesh.morphTargetDictionary && mesh.morphTargetInfluences) {
        const mouthIndex =
          mesh.morphTargetDictionary["mouthOpen"] ??
          mesh.morphTargetDictionary["MouthOpen"] ??
          mesh.morphTargetDictionary["vrc.v_aa"] ??
          -1;
        if (mouthIndex >= 0) {
          mesh.morphTargetInfluences[mouthIndex] = speaking ? (Math.sin(t * 8) * 0.5 + 0.5) * 0.6 : 0.02;
        }
      }
    });
    mixer.update(0.016);
  });

  useEffect(() => {
    // play idle animation if exists
    const clip = animations.find(a => /idle/i.test(a.name)) || animations[0];
    if (clip) {
      idleAction.current = mixer.clipAction(clip);
      idleAction.current.play();
    }
    return () => {
      mixer.stopAllAction();
    };
  }, [animations, mixer]);

  // subtle color/emotion tint
  useEffect(() => {
    const color =
      emotion === "thinking" ? new THREE.Color("#7aa2f7") :
      emotion === "warm" ? new THREE.Color("#a6da95") :
      emotion === "concerned" ? new THREE.Color("#f7768e") :
      new THREE.Color("#89b4fa");
    scene.traverse(o => {
      const m = (o as any).material as THREE.MeshStandardMaterial | undefined;
      if (m && "emissive" in m) {
        m.emissive = color.clone().multiplyScalar(0.05);
      }
    });
  }, [scene, emotion]);

  return <primitive ref={group} object={scene} position={[0, -1.1, 0]} />;
}

export default function AvatarStage({ speaking, emotion }: Props) {
  return (
    <Canvas camera={{ position: [0, 0.8, 2.2], fov: 40 }}>
      <color attach="background" args={["#0b1320"]} />
      <ambientLight intensity={0.6} />
      <directionalLight position={[3, 5, 2]} intensity={1.2} />
      <Environment preset="city" />
      <Robot speaking={speaking} emotion={emotion} />
      <OrbitControls enablePan={false} minDistance={1.6} maxDistance={3} target={[0, 0.6, 0]} />
    </Canvas>
  );
}

useGLTF.preload("https://threejs.org/examples/models/gltf/RobotExpressive/RobotExpressive.glb");

