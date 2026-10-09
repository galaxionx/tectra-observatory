"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";

interface GlobeProps {
  className?: string;
  mode?: "optical" | "radar";
  isLocked?: boolean;
  isCanopySection?: boolean;
  insarStage?: "pass1" | "pass2" | "interferogram";
}

export default function Globe({
  className,
  mode = "optical",
  isLocked = false,
  isCanopySection = false,
  insarStage,
}: GlobeProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const modeRef = useRef(mode);
  const isLockedRef = useRef(isLocked);
  const isCanopyRef = useRef(isCanopySection);
  const insarStageRef = useRef(insarStage);

  useEffect(() => {
    modeRef.current = mode;
    isLockedRef.current = isLocked;
    isCanopyRef.current = isCanopySection;
    insarStageRef.current = insarStage;
  }, [mode, isLocked, isCanopySection, insarStage]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = 600;
    const height = 600;

    // 1. Scene & Camera Setup
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1000);
    camera.position.set(0, 0, 3.2);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    const textureLoader = new THREE.TextureLoader();
    textureLoader.setCrossOrigin("anonymous");

    // Earth Axial Tilt (23.4°)
    const earthGroup = new THREE.Group();
    earthGroup.rotation.z = (23.4 * Math.PI) / 180;
    earthGroup.rotation.x = 0.22;
    scene.add(earthGroup);

    // 2. Earth Surface
    const earthGeo = new THREE.SphereGeometry(1, 64, 64);
    const earthMap = textureLoader.load(
      "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/textures/planets/earth_atmos_2048.jpg"
    );
    const specularMap = textureLoader.load(
      "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/textures/planets/earth_specular_2048.jpg"
    );

    const earthMat = new THREE.MeshStandardMaterial({
      map: earthMap,
      roughnessMap: specularMap,
      roughness: 0.65,
      metalness: 0.05,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    earthMesh.rotation.y = 4.4;
    earthGroup.add(earthMesh);

    // 3. Northeast India Crust Telemetry & InSAR Phase Fringes
    const faultRegionGroup = new THREE.Group();

    const fringeGroup = new THREE.Group();
    const fringeColors = [0x00f0ff, 0x10b981, 0xf59e0b, 0xff2a36, 0xd946ef];
    const fringeMeshes: THREE.Mesh[] = [];

    fringeColors.forEach((color, i) => {
      const ringGeo = new THREE.RingGeometry(0.018 + i * 0.013, 0.022 + i * 0.013, 36);
      const ringMat = new THREE.MeshBasicMaterial({
        color,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthTest: true,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      fringeMeshes.push(ring);
      fringeGroup.add(ring);
    });
    faultRegionGroup.add(fringeGroup);

    const beaconRingGeo = new THREE.RingGeometry(0.026, 0.036, 32);
    const beaconRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
    });
    const beaconRing = new THREE.Mesh(beaconRingGeo, beaconRingMat);

    const beaconCoreGeo = new THREE.CircleGeometry(0.012, 24);
    const beaconCoreMat = new THREE.MeshBasicMaterial({
      color: 0xff2a36,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.95,
      depthTest: true,
      depthWrite: false,
    });
    const beaconCore = new THREE.Mesh(beaconCoreGeo, beaconCoreMat);

// Active displaced marker group (physically slides along crust)
    const activeMarkerGroup = new THREE.Group();
    activeMarkerGroup.add(beaconRing);
    activeMarkerGroup.add(beaconCore);
    faultRegionGroup.add(activeMarkerGroup);

    // Ghost ring pinned at Day 0 reference baseline
    const ghostRingGeo = new THREE.RingGeometry(0.02, 0.026, 32);
    const ghostRingMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      depthTest: true,
      depthWrite: false,
    });
    const ghostRing = new THREE.Mesh(ghostRingGeo, ghostRingMat);
    faultRegionGroup.add(ghostRing);

    // Displacement vector line connecting Day 0 to shifted position
    const vectorPoints = [new THREE.Vector3(0, 0, 0.001), new THREE.Vector3(0, 0, 0.001)];
    const vectorGeo = new THREE.BufferGeometry().setFromPoints(vectorPoints);
    const vectorMat = new THREE.LineBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      depthTest: true,
      depthWrite: false,
    });
    const vectorLine = new THREE.Line(vectorGeo, vectorMat);
    faultRegionGroup.add(vectorLine);

    // Radar Swath Strip
    const swathGeo = new THREE.PlaneGeometry(0.08, 0.22);
    const swathMat = new THREE.MeshBasicMaterial({
      color: 0x00f0ff,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthTest: true,
      depthWrite: false,
    });
    const swathMesh = new THREE.Mesh(swathGeo, swathMat);
    swathMesh.rotation.z = (28 * Math.PI) / 180;
    faultRegionGroup.add(swathMesh);

    const lat = 25.6;
    const lon = 91.9;
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (lon + 180) * (Math.PI / 180);
    const rSurface = 1.004;

    const beaconPos = new THREE.Vector3(
      -rSurface * Math.cos(theta) * Math.sin(phi),
      rSurface * Math.cos(phi),
      rSurface * Math.sin(theta) * Math.sin(phi)
    );
    faultRegionGroup.position.copy(beaconPos);
    faultRegionGroup.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      beaconPos.clone().normalize()
    );
    earthMesh.add(faultRegionGroup);

    const baseRotationY = Math.atan2(-beaconPos.x, beaconPos.z);
    const targetNortheastRotation = baseRotationY + 0.22;
    const targetPitchX = -0.22;

    // 4. Photorealistic Global Clouds
    const cloudsGeo = new THREE.SphereGeometry(1.012, 64, 64);
    const cloudsMap = textureLoader.load(
      "https://cdn.jsdelivr.net/gh/mrdoob/three.js@r150/examples/textures/planets/earth_clouds_1024.png"
    );
    const cloudsMat = new THREE.MeshStandardMaterial({
      map: cloudsMap,
      transparent: true,
      opacity: 0.68,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const cloudsMesh = new THREE.Mesh(cloudsGeo, cloudsMat);
    cloudsMesh.rotation.y = 4.4;
    earthGroup.add(cloudsMesh);

    // 5. Heavy Monsoon Cloud Bank over Northeast India (Optical Canopy Mode only)
    const createMonsoonTexture = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 256;
      canvas.height = 256;
      const ctx = canvas.getContext("2d");
      if (!ctx) return new THREE.Texture();

      ctx.clearRect(0, 0, 256, 256);
      const puffs = [
        { x: 128, y: 128, r: 85, a: 0.95 },
        { x: 105, y: 110, r: 65, a: 0.9 },
        { x: 155, y: 115, r: 70, a: 0.9 },
        { x: 115, y: 145, r: 60, a: 0.85 },
        { x: 145, y: 145, r: 65, a: 0.85 },
        { x: 85, y: 128, r: 50, a: 0.8 },
        { x: 170, y: 128, r: 55, a: 0.8 },
      ];

      puffs.forEach((p) => {
        const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r);
        grad.addColorStop(0, `rgba(255, 255, 255, ${p.a})`);
        grad.addColorStop(0.5, `rgba(245, 248, 255, ${p.a * 0.75})`);
        grad.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      });

      const texture = new THREE.CanvasTexture(canvas);
      texture.needsUpdate = true;
      return texture;
    };

    const monsoonGeo = new THREE.PlaneGeometry(0.38, 0.32);
    const monsoonTexture = createMonsoonTexture();
    const monsoonMat = new THREE.MeshBasicMaterial({
      map: monsoonTexture,
      transparent: true,
      opacity: 0,
      depthTest: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const monsoonMesh = new THREE.Mesh(monsoonGeo, monsoonMat);

    const rCloudSurface = 1.018;
    const monsoonPos = new THREE.Vector3(
      -rCloudSurface * Math.cos(theta) * Math.sin(phi),
      rCloudSurface * Math.cos(phi),
      rCloudSurface * Math.sin(theta) * Math.sin(phi)
    );
    monsoonMesh.position.copy(monsoonPos);
    monsoonMesh.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 0, 1),
      monsoonPos.clone().normalize()
    );
    cloudsMesh.add(monsoonMesh);

    // 6. Atmospheric Rim Glow
    const atmosGeo = new THREE.SphereGeometry(1.022, 48, 48);
    const atmosMat = new THREE.ShaderMaterial({
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.FrontSide,
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vPosition = mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        varying vec3 vNormal;
        varying vec3 vPosition;
        void main() {
          vec3 viewDir = normalize(-vPosition);
          float rim = 1.0 - max(0.0, dot(vNormal, viewDir));
          float alpha = pow(rim, 3.8);
          vec3 atmosphereColor = mix(vec3(0.0, 0.88, 1.0), vec3(0.1, 0.4, 0.95), rim);
          gl_FragColor = vec4(atmosphereColor, alpha * 0.7);
        }
      `,
    });
    const atmosMesh = new THREE.Mesh(atmosGeo, atmosMat);
    earthGroup.add(atmosMesh);

    // 7. Prograde Orbiting NISAR Spacecraft (r = 1.13)
    const orbitGroup = new THREE.Group();
    orbitGroup.rotation.z = (26 * Math.PI) / 180;
    orbitGroup.rotation.x = (14 * Math.PI) / 180;
    scene.add(orbitGroup);

    const satellite = new THREE.Group();

    const busGeo = new THREE.BoxGeometry(0.024, 0.018, 0.034);
    const busMat = new THREE.MeshStandardMaterial({
      color: 0xffd700,
      metalness: 0.9,
      roughness: 0.25,
    });
    const bus = new THREE.Mesh(busGeo, busMat);
    satellite.add(bus);

    const panelGeo = new THREE.BoxGeometry(0.11, 0.002, 0.024);
    const panelMat = new THREE.MeshStandardMaterial({
      color: 0x1d4ed8,
      metalness: 0.95,
      roughness: 0.15,
      emissive: 0x07153b,
    });
    const panels = new THREE.Mesh(panelGeo, panelMat);
    satellite.add(panels);

    const boomGeo = new THREE.CylinderGeometry(0.001, 0.001, 0.026);
    const boomMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    const boom = new THREE.Mesh(boomGeo, boomMat);
    boom.position.set(0, -0.015, 0.012);
    boom.rotation.x = Math.PI / 4;
    satellite.add(boom);

    const dishGeo = new THREE.ConeGeometry(0.026, 0.01, 16, 1, true);
    const dishMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      wireframe: true,
      metalness: 0.8,
      roughness: 0.2,
    });
    const dish = new THREE.Mesh(dishGeo, dishMat);
    dish.position.set(0, -0.026, 0.022);
    dish.rotation.x = -Math.PI / 3;
    satellite.add(dish);

    orbitGroup.add(satellite);

    // 8. Lighting
    const sunLight = new THREE.DirectionalLight(0xffffff, 3.8);
    sunLight.position.set(5, 2.8, 3.8);
    scene.add(sunLight);

    const ambientLight = new THREE.AmbientLight(0x060f24, 0.55);
    scene.add(ambientLight);

    const rimLight = new THREE.DirectionalLight(0x0a3275, 1.0);
    rimLight.position.set(-5, -2, -3);
    scene.add(rimLight);

    // 9. Animation Loop
    let frameId: number;
    let pulseTime = 0;
    let orbitAngle = 0;
    const rOrbit = 1.13;
    let currentShift = 0;

    const animate = () => {
      const isCanopy = isCanopyRef.current;
      const isRadar = isCanopy && modeRef.current === "radar";
      const isOpticalCanopy = isCanopy && modeRef.current === "optical";
      const isLockedActive = isLockedRef.current || isCanopy;

      // 1. Earth Planetary Spin & Target Lock
      if (isLockedActive) {
        const currentY = earthMesh.rotation.y;
        const diffY = Math.atan2(
          Math.sin(targetNortheastRotation - currentY),
          Math.cos(targetNortheastRotation - currentY)
        );
        earthMesh.rotation.y += diffY * 0.05;
        cloudsMesh.rotation.y = earthMesh.rotation.y;

        earthMesh.rotation.x += (targetPitchX - earthMesh.rotation.x) * 0.05;
        cloudsMesh.rotation.x = earthMesh.rotation.x;
      } else {
        earthMesh.rotation.y += 0.0009;
        cloudsMesh.rotation.y += 0.0013;
        earthMesh.rotation.x += (0 - earthMesh.rotation.x) * 0.05;
        cloudsMesh.rotation.x = earthMesh.rotation.x;
      }

      // 2. Cloud Dynamics (Monsoon in Optical Canopy, 0.0 in NISAR, 0.68 Normal when scrolled away)
      let targetGlobalCloudOpacity = 0.68;
      let targetMonsoonOpacity = 0.0;

      if (isCanopy) {
        if (isRadar) {
          targetGlobalCloudOpacity = 0.0;
          targetMonsoonOpacity = 0.0;
        } else if (isOpticalCanopy) {
          targetGlobalCloudOpacity = 0.82;
          targetMonsoonOpacity = 0.95;
        }
      }

      cloudsMat.opacity += (targetGlobalCloudOpacity - cloudsMat.opacity) * 0.06;
      monsoonMat.opacity += (targetMonsoonOpacity - monsoonMat.opacity) * 0.06;

      // 3. Bedrock Illumination
      const targetSunIntensity = isRadar ? 4.85 : 3.8;
      sunLight.intensity += (targetSunIntensity - sunLight.intensity) * 0.06;

      const targetRoughness = isRadar ? 0.35 : 0.65;
      earthMat.roughness += (targetRoughness - earthMat.roughness) * 0.06;

      const targetExposure = isRadar ? 1.34 : 1.15;
      renderer.toneMappingExposure += (targetExposure - renderer.toneMappingExposure) * 0.06;

      // 4. Prograde Satellite Orbit
      orbitAngle += 0.0022;
      satellite.position.set(
        -rOrbit * Math.cos(orbitAngle),
        0,
        rOrbit * Math.sin(orbitAngle)
      );
      const velocity = new THREE.Vector3(
        Math.sin(orbitAngle),
        0,
        Math.cos(orbitAngle)
      ).normalize();
      satellite.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), velocity);

      // 5. Horizon Culling & Multi-Pass Ground Telemetry
      const beaconWorldPos = new THREE.Vector3();
      faultRegionGroup.getWorldPosition(beaconWorldPos);
      const surfaceNormal = beaconWorldPos.clone().normalize();
      const cameraDir = camera.position.clone().sub(beaconWorldPos).normalize();
      const dot = surfaceNormal.dot(cameraDir);

      if (dot > 0.08) {
        faultRegionGroup.visible = true;
        pulseTime += 0.045;
        const horizonAlpha = Math.min(1, Math.max(0, (dot - 0.08) / 0.25));

        const currentInsar = insarStageRef.current;

        if (currentInsar) {
          // SLIDE 3: VISIBLE PHYSICAL GROUND SHIFT
          swathMat.opacity = 0;

          // Smoothly animate ground shift: 0 at Day 0, 1 at Day 12 & Comparison
          const targetShift = currentInsar === "pass1" ? 0 : 1;
          currentShift += (targetShift - currentShift) * 0.08;

          // Physically translate marker northeast across the crust
          const shiftDist = 0.04 * currentShift;
          activeMarkerGroup.position.set(shiftDist, shiftDist, 0.001);

          // Update vector line connecting Day 0 to shifted ground
          const posAttr = vectorGeo.attributes.position as THREE.BufferAttribute;
          posAttr.setXYZ(0, 0, 0, 0.001);
          posAttr.setXYZ(1, shiftDist, shiftDist, 0.001);
          posAttr.needsUpdate = true;

          if (currentInsar === "pass1") {
            // Day 0: Baseline at origin, cyan marker
            ghostRingMat.opacity = 0;
            vectorMat.opacity = 0;
            beaconRingMat.color.setHex(0x00f0ff);
            beaconRingMat.opacity = 0.85 * horizonAlpha;
            beaconCoreMat.opacity = 0.95 * horizonAlpha;
            fringeMeshes.forEach((m) => ((m.material as THREE.MeshBasicMaterial).opacity = 0));
          } else if (currentInsar === "pass2") {
            // Day 12: Ground physically shifts! Ghost ring marks Day 0, amber vector connects them
            ghostRingMat.opacity = 0.6 * horizonAlpha;
            vectorMat.color.setHex(0xf59e0b);
            vectorMat.opacity = 0.85 * horizonAlpha;
            beaconRingMat.color.setHex(0xf59e0b);
            const pulseScale = 1.0 + Math.sin(pulseTime * 2.5) * 0.2;
            beaconRing.scale.set(pulseScale, pulseScale, 1);
            beaconRingMat.opacity = (0.65 + Math.sin(pulseTime * 2.5) * 0.35) * horizonAlpha;
            beaconCoreMat.opacity = 0.95 * horizonAlpha;
            fringeMeshes.forEach((m) => ((m.material as THREE.MeshBasicMaterial).opacity = 0));
          } else {
            // 3. Comparison: Rainbow fringes ripple across the shifted zone
            ghostRingMat.opacity = 0.6 * horizonAlpha;
            vectorMat.color.setHex(0x00f0ff);
            vectorMat.opacity = 0.85 * horizonAlpha;
            beaconRingMat.color.setHex(0xff2a36);
            beaconRingMat.opacity = 0.9 * horizonAlpha;
            beaconCoreMat.opacity = 0.95 * horizonAlpha;

            fringeGroup.position.set(shiftDist * 0.5, shiftDist * 0.5, 0);
            fringeMeshes.forEach((mesh, idx) => {
              const material = mesh.material as THREE.MeshBasicMaterial;
              const wave = Math.sin(pulseTime * 1.6 - idx * 0.65);
              const targetOpacity = (0.75 + wave * 0.25) * horizonAlpha;
              material.opacity += (targetOpacity - material.opacity) * 0.1;
              const scale = 1.0 + wave * 0.06;
              mesh.scale.set(scale, scale, 1);
            });
          }
        } else if (isRadar) {
          // Slide 2: Reset shift position & hide vector line
          activeMarkerGroup.position.set(0, 0, 0);
          fringeGroup.position.set(0, 0, 0);
          ghostRingMat.opacity = 0;
          vectorMat.opacity = 0;
          swathMat.opacity = 0;
          beaconRingMat.opacity = 0;
          beaconCoreMat.opacity = 0.95 * horizonAlpha;

          fringeMeshes.forEach((mesh, idx) => {
            const material = mesh.material as THREE.MeshBasicMaterial;
            const wave = Math.sin(pulseTime * 1.6 - idx * 0.65);
            const targetOpacity = (0.75 + wave * 0.25) * horizonAlpha;
            material.opacity += (targetOpacity - material.opacity) * 0.1;
            const scale = 1.0 + wave * 0.06;
            mesh.scale.set(scale, scale, 1);
          });
        } else {
          // Standard Optical Mode: Reset shift position & hide vector line
          activeMarkerGroup.position.set(0, 0, 0);
          fringeGroup.position.set(0, 0, 0);
          ghostRingMat.opacity = 0;
          vectorMat.opacity = 0;
          swathMat.opacity = 0;
          fringeMeshes.forEach((mesh) => {
            (mesh.material as THREE.MeshBasicMaterial).opacity = 0;
          });

          const pulseScale = 1.0 + Math.sin(pulseTime) * 0.18;
          beaconRing.scale.set(pulseScale, pulseScale, 1);
          beaconRingMat.color.setHex(0x00f0ff);
          const cloudOcclusion = 1.0 - monsoonMat.opacity * 0.75;
          beaconRingMat.opacity = (0.55 + Math.sin(pulseTime) * 0.35) * horizonAlpha * cloudOcclusion;
          beaconCoreMat.opacity = 0.95 * horizonAlpha * cloudOcclusion;
        }
      } else {
        faultRegionGroup.visible = false;
      }

      renderer.render(scene, camera);
      frameId = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      cancelAnimationFrame(frameId);
      renderer.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      cloudsGeo.dispose();
      cloudsMat.dispose();
      monsoonGeo.dispose();
      monsoonMat.dispose();
      monsoonTexture.dispose();
      atmosGeo.dispose();
      atmosMat.dispose();
      beaconRingGeo.dispose();
      beaconRingMat.dispose();
      beaconCoreGeo.dispose();
      beaconCoreMat.dispose();
      ghostRingGeo.dispose();
      ghostRingMat.dispose();
      vectorGeo.dispose();
      vectorMat.dispose();
      swathGeo.dispose();
      swathMat.dispose();
      fringeMeshes.forEach((m) => {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      });
      busGeo.dispose();
      busMat.dispose();
      panelGeo.dispose();
      panelMat.dispose();
      boomGeo.dispose();
      dishGeo.dispose();
      if (container.contains(renderer.domElement)) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className={`w-[600px] h-[600px] pointer-events-none ${className || ""}`}
    />
  );
}