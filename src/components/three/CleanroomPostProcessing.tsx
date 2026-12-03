import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { FXAAPass } from 'three/examples/jsm/postprocessing/FXAAPass.js';
import { GraphicsQualityConfig } from '../../utils/graphicsSettings';

interface CleanroomPostProcessingProps {
  config: GraphicsQualityConfig;
}

function materialIsTransparentOrNoAO(mat: THREE.Material | THREE.Material[]): boolean {
  if (Array.isArray(mat)) {
    return mat.some((m) => m.transparent || m.depthWrite === false);
  }
  return Boolean(mat.transparent || mat.depthWrite === false);
}

export const CleanroomPostProcessing: React.FC<CleanroomPostProcessingProps> = ({
  config,
}) => {
  const { gl, scene, camera, size } = useThree();
  const composerRef = useRef<EffectComposer | null>(null);
  const gtaoPassRef = useRef<GTAOPass | null>(null);
  const bloomPassRef = useRef<UnrealBloomPass | null>(null);

  useEffect(() => {
    const dpr = gl.getPixelRatio();
    const width = Math.max(1, size.width);
    const height = Math.max(1, size.height);
    const pxW = Math.max(1, Math.floor(width * dpr));
    const pxH = Math.max(1, Math.floor(height * dpr));

    const renderTarget = new THREE.WebGLRenderTarget(pxW, pxH, {
      type: THREE.HalfFloatType,
      colorSpace: THREE.LinearSRGBColorSpace,
    });

    const composer = new EffectComposer(gl, renderTarget);
    composer.setPixelRatio(dpr);
    composer.setSize(width, height);

    const renderPass = new RenderPass(scene, camera);
    composer.addPass(renderPass);

    let gtaoPass: GTAOPass | null = null;
    if (config.enableAO) {
      gtaoPass = new GTAOPass(scene, camera, pxW, pxH);
      gtaoPass.output = GTAOPass.OUTPUT.Default;
      gtaoPass.blendIntensity = config.aoBlendIntensity;
      gtaoPass.updateGtaoMaterial({
        radius: 0.55,
        distanceExponent: 1.8,
        thickness: 1.0,
        scale: config.aoScale,
        samples: config.aoSamples,
      });
      gtaoPass.updatePdMaterial({
        samples: Math.min(12, config.aoSamples),
      });

      // Prevent transparent glass partitions & translucent VFX from polluting the AO depth/normal buffer
      const originalRender = gtaoPass.render.bind(gtaoPass);
      const hiddenMeshes: THREE.Object3D[] = [];
      gtaoPass.render = (renderer, writeBuffer, readBuffer, deltaTime, maskActive) => {
        hiddenMeshes.length = 0;
        scene.traverse((obj) => {
          if (!obj.visible) return;
          if (obj.userData?.noAO) {
            obj.visible = false;
            hiddenMeshes.push(obj);
            return;
          }
          const mesh = obj as THREE.Mesh;
          if ((mesh.isMesh || (mesh as THREE.InstancedMesh).isInstancedMesh) && mesh.material) {
            if (materialIsTransparentOrNoAO(mesh.material)) {
              obj.visible = false;
              hiddenMeshes.push(obj);
            }
          }
        });
        try {
          originalRender(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
        } finally {
          for (let i = 0; i < hiddenMeshes.length; i++) {
            hiddenMeshes[i].visible = true;
          }
          hiddenMeshes.length = 0;
        }
      };

      composer.addPass(gtaoPass);
      gtaoPassRef.current = gtaoPass;
    } else {
      gtaoPassRef.current = null;
    }

    let bloomPass: UnrealBloomPass | null = null;
    if (config.enableBloom) {
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(pxW, pxH),
        config.bloomStrength,
        0.42,
        1.08
      );
      composer.addPass(bloomPass);
      bloomPassRef.current = bloomPass;
    } else {
      bloomPassRef.current = null;
    }

    const outputPass = new OutputPass();
    composer.addPass(outputPass);

    let fxaaPass: FXAAPass | null = null;
    if (config.enableFXAA) {
      fxaaPass = new FXAAPass();
      composer.addPass(fxaaPass);
    }

    composerRef.current = composer;

    return () => {
      composerRef.current = null;
      gtaoPassRef.current = null;
      bloomPassRef.current = null;
      gtaoPass?.dispose();
      bloomPass?.dispose();
      outputPass.dispose();
      fxaaPass?.dispose();
      composer.dispose();
      renderTarget.dispose();
    };
  }, [
    gl,
    scene,
    camera,
    config.id,
    config.enableAO,
    config.aoScale,
    config.aoSamples,
    config.aoBlendIntensity,
    config.enableBloom,
    config.bloomStrength,
    config.enableFXAA,
  ]);

  useEffect(() => {
    const composer = composerRef.current;
    if (!composer) return;
    const dpr = gl.getPixelRatio();
    composer.setPixelRatio(dpr);
    composer.setSize(Math.max(1, size.width), Math.max(1, size.height));
  }, [gl, size.width, size.height]);

  useFrame((_, delta) => {
    const composer = composerRef.current;
    if (!composer) return;
    composer.render(delta);
  }, 1);

  return null;
};
