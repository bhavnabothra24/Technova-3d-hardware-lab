import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { HARDWARE_COMPONENTS, type ComponentId } from '../../data/hardwareData';
import { buildDesktopComputer, type BuiltDesktopPC } from './buildDesktopComputer';
import { createContactShadowTexture, createWorkbenchGridTexture } from './pcTextures';

export type CameraPreset = 'default' | 'interior' | 'top' | 'rear';

interface HardwareLabCanvasProps {
  selectedComponentId: ComponentId | null;
  onSelectComponent: (id: ComponentId | null) => void;
  explodeAmount: number; // 0 to 1
  showLabels: boolean;
  cameraCommand: { preset: CameraPreset; seq: number };
}

interface ProjectedLabel {
  id: ComponentId;
  shortName: string;
  x: number;
  y: number;
  visible: boolean;
}

const DEFAULT_CAM_POS = new THREE.Vector3(7.1, 4.2, 6.4);
const DEFAULT_TARGET = new THREE.Vector3(0.1, 1.95, 0.0);

// Module-scope scratch objects (zero GC allocations inside render loop)
const _vecTarget = new THREE.Vector3();
const _vecProj = new THREE.Vector3();
const _worldAnchor = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const HardwareLabCanvas: React.FC<HardwareLabCanvasProps> = ({
  selectedComponentId,
  onSelectComponent,
  explodeAmount,
  showLabels,
  cameraCommand,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [webglError, setWebglError] = useState<string | null>(null);
  const [hoveredName, setHoveredName] = useState<string | null>(null);
  const [labels, setLabels] = useState<ProjectedLabel[]>([]);

  // Mutable state refs so WebGLRenderer mounts strictly ONCE
  const onSelectRef = useRef(onSelectComponent);
  onSelectRef.current = onSelectComponent;

  const selectedRef = useRef<ComponentId | null>(selectedComponentId);
  const explodeTargetRef = useRef<number>(explodeAmount);
  const showLabelsRef = useRef<boolean>(showLabels);
  const requestRenderRef = useRef<(() => void) | null>(null);
  const focusCameraRef = useRef<((pos: THREE.Vector3, target: THREE.Vector3) => void) | null>(null);
  const builtPcRef = useRef<BuiltDesktopPC | null>(null);
  const updateHighlightsRef = useRef<((sel: ComponentId | null, hov: ComponentId | null) => void) | null>(null);

  // Sync explode slider changes
  useEffect(() => {
    explodeTargetRef.current = explodeAmount;
    requestRenderRef.current?.();
  }, [explodeAmount]);

  // Sync label toggle changes
  useEffect(() => {
    showLabelsRef.current = showLabels;
    requestRenderRef.current?.();
  }, [showLabels]);

  // Sync component selection changes -> highlight + smooth camera focus
  useEffect(() => {
    selectedRef.current = selectedComponentId;
    updateHighlightsRef.current?.(selectedComponentId, null);

    if (selectedComponentId && builtPcRef.current) {
      const part = builtPcRef.current.parts.get(selectedComponentId);
      if (part) {
        const targetPos = new THREE.Vector3().lerpVectors(
          part.homePos,
          part.explodedPos,
          explodeTargetRef.current,
        );
        const target = targetPos.clone().add(new THREE.Vector3(0, selectedComponentId === 'case' ? 2.2 : 0, 0));
        const camPos = target.clone().add(part.focusOffset);
        focusCameraRef.current?.(camPos, target);
      }
    }
    requestRenderRef.current?.();
  }, [selectedComponentId]);

  // Sync camera preset / reset commands
  useEffect(() => {
    if (cameraCommand.seq === 0) return;
    switch (cameraCommand.preset) {
      case 'interior':
        focusCameraRef.current?.(new THREE.Vector3(5.6, 2.9, 0.6), new THREE.Vector3(-0.3, 2.5, -0.2));
        break;
      case 'top':
        focusCameraRef.current?.(new THREE.Vector3(2.8, 8.6, 2.8), new THREE.Vector3(0.0, 2.0, 0.0));
        break;
      case 'rear':
        focusCameraRef.current?.(new THREE.Vector3(-4.8, 3.4, -5.6), new THREE.Vector3(0.0, 2.3, 0.0));
        break;
      default:
        focusCameraRef.current?.(DEFAULT_CAM_POS.clone(), DEFAULT_TARGET.clone());
        break;
    }
  }, [cameraCommand]);

  // Mount Three.js WebGL scene strictly once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError('WebGL is unavailable in this browser environment.');
      return;
    }

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x070b14);
    scene.fog = new THREE.FogExp2(0x070b14, 0.036);

    // Mandatory studio environment map for crisp metallic reflections
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 80);
    camera.position.copy(DEFAULT_CAM_POS);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.copy(DEFAULT_TARGET);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.minDistance = 2.6;
    controls.maxDistance = 15.5;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.update();

    // 3-Point Warm / Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0x0b1222, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.1);
    keyLight.position.set(7.5, 10.5, 6.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 26;
    keyLight.shadow.camera.left = -6;
    keyLight.shadow.camera.right = 6;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.05);
    rimLight.position.set(-6.5, 5.2, -5.8);
    scene.add(rimLight);

    // Laboratory workbench surface + soft radial contact shadow
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const benchTex = createWorkbenchGridTexture(maxAniso);
    const benchGeo = new THREE.PlaneGeometry(34, 34);
    const benchMat = new THREE.MeshStandardMaterial({
      map: benchTex,
      color: 0xffffff,
      roughness: 0.82,
      metalness: 0.18,
    });
    const benchMesh = new THREE.Mesh(benchGeo, benchMat);
    benchMesh.rotation.x = -Math.PI / 2;
    benchMesh.position.y = 0;
    benchMesh.receiveShadow = true;
    scene.add(benchMesh);

    const shadowTex = createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(5.8, 6.8);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      opacity: 0.65,
      depthWrite: false,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.set(0, 0.015, 0);
    scene.add(shadowPlane);

    // Build all 10 interactive composite desktop computer hardware components
    const pc = buildDesktopComputer(maxAniso, isSoftwareGl);
    builtPcRef.current = pc;
    scene.add(pc.root);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Highlight updater (selected vs hovered)
    let hoveredId: ComponentId | null = null;
    const applyHighlights = (sel: ComponentId | null, hov: ComponentId | null) => {
      pc.parts.forEach((entry, partId) => {
        const isSel = partId === sel;
        const isHov = partId === hov && !isSel;
        entry.highlightMaterials.forEach((mat, idx) => {
          if (isSel) {
            mat.emissive.setHex(0x2563eb);
            mat.emissiveIntensity = 0.55;
          } else if (isHov) {
            mat.emissive.setHex(0x0ea5e9);
            mat.emissiveIntensity = 0.28;
          } else {
            mat.emissive.setHex(entry.baseEmissiveHex[idx] ?? 0x000000);
            mat.emissiveIntensity = entry.baseEmissiveHex[idx] ? 0.9 : 0;
          }
        });
      });
    };
    updateHighlightsRef.current = applyHighlights;

    // Camera transition state
    let camTransition: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;
    focusCameraRef.current = (pos: THREE.Vector3, target: THREE.Vector3) => {
      camTransition = { pos, target };
      requestRender();
    };

    // Exploded view current interpolated value
    let currentExplode = explodeTargetRef.current;

    // On-demand render scheduler with software-WebGL afterDraw fence sync
    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastRenderTime = performance.now();
    let lastLabelPush = 0;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 60);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updateProjectedLabels() {
      const now = performance.now();
      if (!showLabelsRef.current) {
        setLabels((prev) => (prev.length === 0 ? prev : []));
        return;
      }
      if (now - lastLabelPush < 80) return;
      lastLabelPush = now;

      const w = renderer.domElement.clientWidth;
      const h = renderer.domElement.clientHeight;
      const next: ProjectedLabel[] = [];
      for (const comp of HARDWARE_COMPONENTS) {
        const entry = pc.parts.get(comp.id);
        if (!entry) continue;
        _worldAnchor.copy(entry.group.position).add(entry.labelAnchorOffset);
        _vecProj.copy(_worldAnchor).project(camera);
        const visible = _vecProj.z < 1 && _vecProj.x >= -0.96 && _vecProj.x <= 0.96 && _vecProj.y >= -0.92 && _vecProj.y <= 0.92;
        next.push({
          id: comp.id,
          shortName: comp.shortName,
          x: ((_vecProj.x + 1) * 0.5) * w,
          y: ((-_vecProj.y + 1) * 0.5) * h,
          visible,
        });
      }
      setLabels(next);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const now = performance.now();
        const dt = Math.min(0.05, Math.max(0.001, (now - lastRenderTime) / 1000));
        lastRenderTime = now;

        let needsFollowup = false;

        // Smoothly damp exploded view separation
        const explodeDiff = Math.abs(currentExplode - explodeTargetRef.current);
        if (explodeDiff > 0.002) {
          currentExplode = isSoftwareGl
            ? THREE.MathUtils.lerp(currentExplode, explodeTargetRef.current, 0.38)
            : THREE.MathUtils.damp(currentExplode, explodeTargetRef.current, 8, dt);
          needsFollowup = true;
        } else {
          currentExplode = explodeTargetRef.current;
        }

        pc.parts.forEach((entry) => {
          _vecTarget.lerpVectors(entry.homePos, entry.explodedPos, currentExplode);
          entry.group.position.copy(_vecTarget);
        });

        // Subtle fan blade rotation when transitions occur
        if (needsFollowup || camTransition) {
          pc.fanRotors.forEach((rotor) => {
            rotor.rotation.z -= dt * 3.5;
          });
        }

        // Smoothly damp camera focus preset transitions
        if (camTransition) {
          const factor = isSoftwareGl ? 0.35 : 1 - Math.exp(-7 * dt);
          camera.position.lerp(camTransition.pos, factor);
          controls.target.lerp(camTransition.target, factor);
          if (
            camera.position.distanceTo(camTransition.pos) < 0.04 &&
            controls.target.distanceTo(camTransition.target) < 0.04
          ) {
            camera.position.copy(camTransition.pos);
            controls.target.copy(camTransition.target);
            camTransition = null;
          } else {
            needsFollowup = true;
          }
        }

        controls.update();
        renderer.render(scene, camera);
        updateProjectedLabels();

        const finishFrame = () => {
          renderBusy = false;
          if (!disposed && (renderDirty || needsFollowup)) {
            requestRender();
          }
        };

        if (isSoftwareGl) {
          afterDraw(finishFrame);
        } else {
          finishFrame();
        }
      });
    }

    requestRenderRef.current = requestRender;

    // Cancel camera animation as soon as user drags/zooms manually
    const onControlStart = () => {
      camTransition = null;
    };
    const onControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('change', onControlChange);

    // Raycasting for hover & click selection
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownX = 0;
    let pointerDownY = 0;
    let lastHoverTime = 0;

    const pickComponent = (clientX: number, clientY: number): ComponentId | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(pc.interactableMeshes, false);
      if (hits.length === 0) return null;
      // Prefer internal hardware components over the outer transparent glass/case when clicking through
      for (const hit of hits) {
        const cid = hit.object.userData.componentId as ComponentId | undefined;
        if (cid && cid !== 'case') return cid;
      }
      return (hits[0].object.userData.componentId as ComponentId) ?? null;
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDownX = e.clientX;
      pointerDownY = e.clientY;
    };

    const onPointerUp = (e: PointerEvent) => {
      const moved = Math.hypot(e.clientX - pointerDownX, e.clientY - pointerDownY);
      if (moved > 6) return; // Ignore orbit drag
      const picked = pickComponent(e.clientX, e.clientY);
      if (picked) {
        onSelectRef.current(picked);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverTime < 65) return;
      lastHoverTime = now;
      const picked = pickComponent(e.clientX, e.clientY);
      if (picked !== hoveredId) {
        hoveredId = picked;
        applyHighlights(selectedRef.current, hoveredId);
        renderer.domElement.style.cursor = hoveredId ? 'pointer' : 'grab';
        const match = HARDWARE_COMPONENTS.find((c) => c.id === hoveredId);
        setHoveredName(match ? match.shortName : null);
        requestRender();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointermove', onPointerMove);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError('WebGL rendering context was interrupted. Reload the lab to restore 3D view.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    // ResizeObserver for crisp responsive viewport
    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(Math.floor(entry.contentRect.width), 280);
      const h = Math.max(Math.floor(entry.contentRect.height), 280);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    // Initial render
    applyHighlights(selectedRef.current, null);
    setIsReady(true);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('change', onControlChange);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      pc.dispose();
      benchGeo.dispose();
      benchMat.dispose();
      benchTex.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      renderer.dispose();
    };
  }, []);

  if (webglError) {
    return (
      <div className="flex h-full w-full items-center justify-center bg-[#070B14] p-8 text-center">
        <div className="max-w-md rounded-xl border border-slate-800 bg-[#0E1525] p-6">
          <p className="text-base font-semibold text-white">3D Viewport Unavailable</p>
          <p className="mt-2 text-sm text-slate-400">{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#070B14]"
      data-testid="hardware-3d-viewport"
      data-exploded={explodeAmount > 0.1 ? 'true' : 'false'}
      data-selected={selectedComponentId ?? 'none'}
    >
      {/* Isolated WebGL mount container */}
      <div ref={mountRef} className="h-full w-full" aria-label="Interactive 3D Desktop Computer Model" />

      {/* Initial Loading Indicator */}
      {!isReady && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#070B14]">
          <div className="text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-slate-700 border-t-blue-500" />
            <p className="mt-3 text-sm font-medium text-slate-300">Initializing 3D Hardware Lab…</p>
          </div>
        </div>
      )}

      {/* Projected 3D Component Labels (Shown when Exploded View or Labels enabled) */}
      {showLabels && labels.length > 0 && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          {labels.map(
            (lbl) =>
              lbl.visible && (
                <button
                  key={lbl.id}
                  type="button"
                  onClick={() => onSelectComponent(lbl.id)}
                  style={{
                    transform: `translate3d(${Math.round(lbl.x)}px, ${Math.round(lbl.y)}px, 0) translate(-50%, -100%)`,
                  }}
                  className={`pointer-events-auto absolute top-0 left-0 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap transition-colors ${
                    selectedComponentId === lbl.id
                      ? 'border-blue-400 bg-blue-600 text-white shadow-md'
                      : 'border-slate-700 bg-[#0E1525]/95 text-slate-200 hover:border-cyan-400 hover:text-white'
                  }`}
                >
                  {lbl.shortName}
                </button>
              ),
          )}
        </div>
      )}

      {/* Subtle Hover Component Readout (Top-Left, non-obstructive) */}
      {hoveredName && (
        <div className="pointer-events-none absolute top-4 left-4 rounded-lg border border-slate-700/80 bg-[#0E1525]/95 px-3 py-1.5 text-xs text-slate-200">
          Inspect: <span className="font-semibold text-cyan-300">{hoveredName}</span>
        </div>
      )}
    </div>
  );
};
