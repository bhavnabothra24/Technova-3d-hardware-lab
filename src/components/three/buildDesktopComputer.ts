import * as THREE from 'three';
import type { ComponentId } from '../../data/hardwareData';
import {
  createCpuIhsTexture,
  createMotherboardPcbTexture,
  createPsuLabelTexture,
} from './pcTextures';

export interface InteractivePartEntry {
  id: ComponentId;
  group: THREE.Group;
  homePos: THREE.Vector3;
  explodedPos: THREE.Vector3;
  focusOffset: THREE.Vector3;
  labelAnchorOffset: THREE.Vector3;
  highlightMaterials: THREE.MeshStandardMaterial[];
  baseEmissiveHex: number[];
}

export interface BuiltDesktopPC {
  root: THREE.Group;
  parts: Map<ComponentId, InteractivePartEntry>;
  interactableMeshes: THREE.Object3D[];
  fanRotors: THREE.Object3D[];
  dispose: () => void;
}

function registerPartMeshes(
  group: THREE.Group,
  id: ComponentId,
  interactables: THREE.Object3D[],
  highlightMaterials: THREE.MeshStandardMaterial[],
  baseEmissiveHex: number[],
) {
  group.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.userData.componentId = id;
      child.castShadow = true;
      child.receiveShadow = true;
      interactables.push(child);
      if (child.material instanceof THREE.MeshStandardMaterial && !child.userData.skipHighlight) {
        if (!highlightMaterials.includes(child.material)) {
          highlightMaterials.push(child.material);
          baseEmissiveHex.push(child.material.emissive.getHex());
        }
      }
    }
  });
}

function createAxialFanMesh(
  radius: number,
  thickness: number,
  frameMat: THREE.Material,
  bladeMat: THREE.Material,
  accentMat: THREE.Material,
  fanRotors: THREE.Object3D[],
): THREE.Group {
  const fanGroup = new THREE.Group();
  const size = radius * 2.18;

  // Chamfered outer housing bars (4 sides so center is visibly open)
  const barThick = size * 0.12;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(size, barThick, thickness), frameMat);
  topBar.position.y = size / 2 - barThick / 2;
  const botBar = new THREE.Mesh(new THREE.BoxGeometry(size, barThick, thickness), frameMat);
  botBar.position.y = -size / 2 + barThick / 2;
  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, size - barThick * 2, thickness), frameMat);
  leftBar.position.x = -size / 2 + barThick / 2;
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(barThick, size - barThick * 2, thickness), frameMat);
  rightBar.position.x = size / 2 - barThick / 2;

  // Inner circular shroud ring
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.96, thickness * 0.24, 10, 28),
    accentMat,
  );

  // Rotor hub + 7 angled impeller blades
  const rotor = new THREE.Group();
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.28, radius * 0.28, thickness * 0.72, 18),
    bladeMat,
  );
  hub.rotation.x = Math.PI / 2;
  rotor.add(hub);

  const bladeGeo = new THREE.BoxGeometry(radius * 0.66, radius * 0.22, thickness * 0.14);
  for (let i = 0; i < 7; i++) {
    const angle = (i / 7) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.rotation.z = angle;
    const blade = new THREE.Mesh(bladeGeo, bladeMat);
    blade.position.x = radius * 0.52;
    blade.rotation.x = 0.48;
    pivot.add(blade);
    rotor.add(pivot);
  }

  fanRotors.push(rotor);
  fanGroup.add(topBar, botBar, leftBar, rightBar, ring, rotor);
  return fanGroup;
}

export function buildDesktopComputer(maxAnisotropy: number, isSoftwareGl: boolean): BuiltDesktopPC {
  const root = new THREE.Group();
  const parts = new Map<ComponentId, InteractivePartEntry>();
  const interactableMeshes: THREE.Object3D[] = [];
  const fanRotors: THREE.Object3D[] = [];

  const textures: THREE.Texture[] = [];
  const moboTex = createMotherboardPcbTexture(maxAnisotropy);
  const cpuTex = createCpuIhsTexture(maxAnisotropy);
  const psuTex = createPsuLabelTexture(maxAnisotropy);
  textures.push(moboTex, cpuTex, psuTex);

  // Helper to create distinct cloneable standard materials per part so highlight emissive is isolated per component
  const makeMat = (params: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(params);

  // =========================================================================
  // 1. COMPUTER CASE (Mid-Tower ATX Chassis grounded at y = 0)
  // Dimensions: width (X) = 2.6, height (Y) = 4.6, depth (Z) = 4.2
  // Open side faces +X so user immediately views internal hardware!
  // =========================================================================
  {
    const group = new THREE.Group();
    const chassisMetal = makeMat({ color: 0x161d2b, roughness: 0.45, metalness: 0.72 });
    const darkTrim = makeMat({ color: 0x0b101b, roughness: 0.68, metalness: 0.35 });
    const brushedAluminum = makeMat({ color: 0x475569, roughness: 0.28, metalness: 0.88 });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: 0x93c5fd,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: isSoftwareGl ? 0.16 : 0.2,
      transmission: isSoftwareGl ? 0 : 0.65,
      depthWrite: false,
    });

    // 4 rubberized aluminum feet sitting flush at y = 0
    const footGeo = new THREE.CylinderGeometry(0.18, 0.2, 0.16, 16);
    const footPositions = [
      [-1.0, 0.08, -1.75],
      [1.0, 0.08, -1.75],
      [-1.0, 0.08, 1.75],
      [1.0, 0.08, 1.75],
    ];
    for (const [fx, fy, fz] of footPositions) {
      const foot = new THREE.Mesh(footGeo, brushedAluminum);
      foot.position.set(fx, fy, fz);
      group.add(foot);
    }

    // Bottom deck
    const bottomPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 4.2), chassisMetal);
    bottomPanel.position.set(0, 0.22, 0);
    // Top panel + magnetic mesh cutout
    const topPanel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.12, 4.2), chassisMetal);
    topPanel.position.set(0, 4.64, 0);
    const topMesh = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.04, 2.7), darkTrim);
    topMesh.position.set(0.1, 4.71, -0.15);

    // Back side panel (-X wall behind motherboard tray)
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.46, 4.2), chassisMetal);
    backWall.position.set(-1.24, 2.43, 0);

    // Motherboard standoff tray inside -X side
    const moboTray = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.3, 3.6), darkTrim);
    moboTray.position.set(-0.96, 2.86, -0.1);

    // Rear panel (-Z) with I/O frame
    const rearPanel = new THREE.Mesh(new THREE.BoxGeometry(2.56, 4.44, 0.1), chassisMetal);
    rearPanel.position.set(0, 2.43, -2.05);

    // Front perforated intake bezel (+Z)
    const frontLeftPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.44, 0.18), chassisMetal);
    frontLeftPost.position.set(-1.14, 2.43, 2.02);
    const frontRightPost = new THREE.Mesh(new THREE.BoxGeometry(0.24, 4.44, 0.18), chassisMetal);
    frontRightPost.position.set(1.14, 2.43, 2.02);
    const frontMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.04, 4.1, 0.06),
      makeMat({ color: 0x111827, roughness: 0.75, metalness: 0.4, transparent: true, opacity: 0.62 }),
    );
    frontMesh.position.set(0, 2.43, 2.06);

    // Front-top I/O bar with power indicator strip
    const ioBar = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.16, 0.24), brushedAluminum);
    ioBar.position.set(0, 4.58, 1.98);
    const powerAccent = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.04, 0.04),
      makeMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 1.2, roughness: 0.2 }),
    );
    powerAccent.position.set(0.55, 4.66, 2.09);
    powerAccent.userData.skipHighlight = true;

    // Lower PSU Chamber Shroud divider
    const psuShroudTop = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.07, 4.0), darkTrim);
    psuShroudTop.position.set(-0.08, 1.32, 0);

    // Subtle Tempered Glass Side Panel (+X side) with corner thumbscrews
    const glassPanel = new THREE.Mesh(new THREE.BoxGeometry(0.05, 4.12, 3.84), glassMat);
    glassPanel.position.set(1.28, 2.43, 0);
    glassPanel.renderOrder = 5;
    glassPanel.userData.skipHighlight = true;

    // Subtle anodized rails framing glass panel
    const glassTopRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 3.92), brushedAluminum);
    glassTopRail.position.set(1.28, 4.5, 0);
    const glassBotRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 3.92), brushedAluminum);
    glassBotRail.position.set(1.28, 0.36, 0);

    group.add(
      bottomPanel,
      topPanel,
      topMesh,
      backWall,
      moboTray,
      rearPanel,
      frontLeftPost,
      frontRightPost,
      frontMesh,
      ioBar,
      powerAccent,
      psuShroudTop,
      glassPanel,
      glassTopRail,
      glassBotRail,
    );

    const homePos = new THREE.Vector3(0, 0, 0);
    const explodedPos = new THREE.Vector3(-2.1, 0, 0);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'case', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('case', {
      id: 'case',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(5.8, 1.2, 5.4),
      labelAnchorOffset: new THREE.Vector3(0, 4.85, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 2. MOTHERBOARD (ATX Multi-Layer PCB mounted on tray)
  // =========================================================================
  {
    const group = new THREE.Group();
    const pcbMat = makeMat({ map: moboTex, color: 0xffffff, roughness: 0.58, metalness: 0.18 });
    const vrmMat = makeMat({ color: 0x334155, roughness: 0.26, metalness: 0.85 });
    const slotMat = makeMat({ color: 0x1e293b, roughness: 0.5, metalness: 0.45 });
    const metalSlotMat = makeMat({ color: 0x94a3b8, roughness: 0.22, metalness: 0.92 });
    const accentGlow = makeMat({ color: 0x3b82f6, emissive: 0x2563eb, emissiveIntensity: 0.9, roughness: 0.2 });

    // Main ATX PCB board (faces +X)
    const pcb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 2.75, 2.35), pcbMat);
    group.add(pcb);

    // Rear I/O aluminum shroud & VRM heatsinks
    const rearIoShroud = new THREE.Mesh(new THREE.BoxGeometry(0.38, 1.25, 0.36), vrmMat);
    rearIoShroud.position.set(0.22, 0.58, -0.92);
    const topVrmHeatsink = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.95), vrmMat);
    topVrmHeatsink.position.set(0.18, 1.12, -0.18);

    // Chipset (PCH) heatsink at lower-front
    const pchHeatsink = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.68), vrmMat);
    pchHeatsink.position.set(0.13, -0.78, 0.58);
    const pchStripe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.06, 0.52), accentGlow);
    pchStripe.position.set(0.14, -0.78, 0.58);
    pchStripe.userData.skipHighlight = true;

    // LGA CPU Socket base frame
    const socketFrame = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.62, 0.62), metalSlotMat);
    socketFrame.position.set(0.08, 0.52, -0.12);

    // 4 DDR5 DIMM slots
    for (let i = 0; i < 4; i++) {
      const dimmSlot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.06), slotMat);
      dimmSlot.position.set(0.09, 0.48, 0.42 + i * 0.13);
      group.add(dimmSlot);
    }

    // 2 Reinforced PCIe x16 slots
    const pcie1 = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 1.18), metalSlotMat);
    pcie1.position.set(0.1, -0.34, -0.22);
    const pcie2 = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 1.18), slotMat);
    pcie2.position.set(0.09, -0.92, -0.22);

    // CMOS lithium coin cell battery
    const cmos = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 20), metalSlotMat);
    cmos.rotation.z = Math.PI / 2;
    cmos.position.set(0.08, -0.62, -0.58);

    // 24-pin ATX power connector header
    const atxHeader = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.52, 0.14), slotMat);
    atxHeader.position.set(0.14, 0.35, 1.04);

    group.add(rearIoShroud, topVrmHeatsink, pchHeatsink, pchStripe, socketFrame, pcie1, pcie2, cmos, atxHeader);

    const homePos = new THREE.Vector3(-0.82, 2.95, -0.38);
    const explodedPos = new THREE.Vector3(-0.55, 2.95, -0.4);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'motherboard', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('motherboard', {
      id: 'motherboard',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(3.6, 0.5, 2.4),
      labelAnchorOffset: new THREE.Vector3(0.2, 1.55, -0.6),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 3. CPU (Central Processing Unit — LGA Silicon Package + Brushed IHS)
  // =========================================================================
  {
    const group = new THREE.Group();
    const substrateMat = makeMat({ color: 0x0f766e, roughness: 0.45, metalness: 0.3 });
    const ihsMat = makeMat({ map: cpuTex, color: 0xffffff, roughness: 0.22, metalness: 0.85 });
    const goldMat = makeMat({ color: 0xd97706, roughness: 0.25, metalness: 0.92 });

    const substrate = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.52, 0.52), substrateMat);
    const ihs = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.42, 0.42), ihsMat);
    ihs.position.set(0.05, 0, 0);
    const contactPadBack = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.46, 0.46), goldMat);
    contactPadBack.position.set(-0.03, 0, 0);

    group.add(substrate, ihs, contactPadBack);

    const homePos = new THREE.Vector3(-0.68, 3.47, -0.5);
    const explodedPos = new THREE.Vector3(0.75, 3.72, -0.6);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'cpu', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('cpu', {
      id: 'cpu',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(2.2, 0.3, 1.6),
      labelAnchorOffset: new THREE.Vector3(0.1, 0.42, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 4. CPU COOLER (Copper Heatpipe Tower Heatsink + 120mm PWM Fan)
  // =========================================================================
  {
    const group = new THREE.Group();
    const copperMat = makeMat({ color: 0xc26d3a, roughness: 0.25, metalness: 0.92 });
    const finMat = makeMat({ color: 0x94a3b8, roughness: 0.3, metalness: 0.86 });
    const topCapMat = makeMat({ color: 0x1e293b, roughness: 0.42, metalness: 0.65 });
    const fanFrameMat = makeMat({ color: 0x0f172a, roughness: 0.6, metalness: 0.25 });
    const fanBladeMat = makeMat({ color: 0x334155, roughness: 0.42, metalness: 0.4 });
    const accentMat = makeMat({ color: 0x14b8a6, emissive: 0x0d9488, emissiveIntensity: 0.65, roughness: 0.3 });

    // Copper cold plate
    const coldPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.46), copperMat);
    coldPlate.position.set(0, 0, 0);
    group.add(coldPlate);

    // 4 Copper heatpipes running from cold plate through aluminum fin stack
    for (let i = 0; i < 4; i++) {
      const zOff = -0.18 + i * 0.12;
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.98, 12), copperMat);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0.5, 0.14, zOff);
      group.add(pipe);

      const pipeLower = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.98, 12), copperMat);
      pipeLower.rotation.z = Math.PI / 2;
      pipeLower.position.set(0.5, -0.14, zOff);
      group.add(pipeLower);
    }

    // Aluminum fin stack (12 stacked cooling fins along X)
    const finGeo = new THREE.BoxGeometry(0.024, 0.95, 0.72);
    for (let i = 0; i < 12; i++) {
      const fin = new THREE.Mesh(finGeo, finMat);
      fin.position.set(0.2 + i * 0.068, 0, 0);
      group.add(fin);
    }

    // Anodized top cover plate on outer face (+X)
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.98, 0.76), topCapMat);
    cap.position.set(1.0, 0, 0);
    group.add(cap);

    // Tower PWM cooling fan clipped to the +Z intake side of the heatsink
    const towerFan = createAxialFanMesh(0.39, 0.16, fanFrameMat, fanBladeMat, accentMat, fanRotors);
    towerFan.position.set(0.58, 0, 0.45);
    group.add(towerFan);

    const homePos = new THREE.Vector3(-0.56, 3.47, -0.5);
    const explodedPos = new THREE.Vector3(2.15, 3.92, -0.62);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'cpu_cooler', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('cpu_cooler', {
      id: 'cpu_cooler',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(2.8, 0.5, 2.2),
      labelAnchorOffset: new THREE.Vector3(0.55, 0.65, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 5. RAM (Dual-Channel DDR5 Modules with Heatspreaders & Top Light Bar)
  // =========================================================================
  {
    const group = new THREE.Group();
    const spreaderMat = makeMat({ color: 0x1e293b, roughness: 0.32, metalness: 0.82 });
    const goldEdgeMat = makeMat({ color: 0xeab308, roughness: 0.28, metalness: 0.9 });
    const diffuserMat = makeMat({
      color: 0xa78bfa,
      emissive: 0x7c3aed,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    });

    // 2 Dual-Channel sticks positioned in slots A2 and B2
    for (const zOffset of [0, 0.26]) {
      const stick = new THREE.Group();
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.06, 0.065), spreaderMat);
      const pins = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.0, 0.03), goldEdgeMat);
      pins.position.set(-0.17, 0, 0);
      const diffuser = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.04, 0.055), diffuserMat);
      diffuser.position.set(0.17, 0, 0);
      diffuser.userData.skipHighlight = true;

      stick.add(body, pins, diffuser);
      stick.position.set(0, 0, zOffset);
      group.add(stick);
    }

    const homePos = new THREE.Vector3(-0.55, 3.43, 0.17);
    const explodedPos = new THREE.Vector3(1.45, 3.85, 0.95);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'ram', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('ram', {
      id: 'ram',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(2.4, 0.4, 1.9),
      labelAnchorOffset: new THREE.Vector3(0.12, 0.7, 0.13),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 6. NVMe M.2 SSD (Solid-State Drive with Thermal Shield)
  // =========================================================================
  {
    const group = new THREE.Group();
    const ssdPcbMat = makeMat({ color: 0x0f172a, roughness: 0.55, metalness: 0.25 });
    const shieldMat = makeMat({ color: 0x334155, roughness: 0.26, metalness: 0.85 });
    const accentStripe = makeMat({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.9, roughness: 0.2 });
    const goldEdge = makeMat({ color: 0xf59e0b, roughness: 0.25, metalness: 0.92 });

    const board = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.82), ssdPcbMat);
    const shield = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.22, 0.7), shieldMat);
    shield.position.set(0.04, 0, -0.02);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.04, 0.52), accentStripe);
    stripe.position.set(0.045, 0.04, -0.02);
    stripe.userData.skipHighlight = true;
    const mKey = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.2, 0.08), goldEdge);
    mKey.position.set(0, 0, 0.42);

    group.add(board, shield, stripe, mKey);

    const homePos = new THREE.Vector3(-0.72, 2.86, -0.45);
    const explodedPos = new THREE.Vector3(0.85, 2.75, 0.65);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'ssd', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('ssd', {
      id: 'ssd',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(2.3, 0.3, 1.8),
      labelAnchorOffset: new THREE.Vector3(0.1, 0.26, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 7. GPU (Graphics Processing Unit — Dual-Fan Flagship Card)
  // =========================================================================
  {
    const group = new THREE.Group();
    const shroudMat = makeMat({ color: 0x1e2536, roughness: 0.36, metalness: 0.72 });
    const backplateMat = makeMat({ color: 0x334155, roughness: 0.28, metalness: 0.86 });
    const heatsinkMat = makeMat({ color: 0x94a3b8, roughness: 0.34, metalness: 0.82 });
    const fanFrameMat = makeMat({ color: 0x0f172a, roughness: 0.55, metalness: 0.3 });
    const fanBladeMat = makeMat({ color: 0x475569, roughness: 0.35, metalness: 0.5 });
    const gpuGlow = makeMat({ color: 0x818cf8, emissive: 0x6366f1, emissiveIntensity: 1.1, roughness: 0.2 });

    // Card extends along X (width out from motherboard = 1.38) and Z (length = 2.45)
    const backplate = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.06, 2.42), backplateMat);
    backplate.position.set(0.68, 0.22, 0);

    const finCore = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.32, 2.28), heatsinkMat);
    finCore.position.set(0.66, 0.03, 0);

    const shroud = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.38, 2.46), shroudMat);
    shroud.position.set(0.69, 0.0, 0);

    // Illuminated edge accent strip on the visible +X side
    const edgeLight = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 1.55), gpuGlow);
    edgeLight.position.set(1.4, 0.08, 0.1);
    edgeLight.userData.skipHighlight = true;

    // Rear metal I/O DisplayPort bracket (-Z end)
    const ioBracket = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.44, 0.06), heatsinkMat);
    ioBracket.position.set(0.69, 0.02, -1.24);

    // 2 Bottom-mounted axial cooling fans facing downward (-Y)
    for (const zFan of [-0.58, 0.58]) {
      const fan = createAxialFanMesh(0.42, 0.08, fanFrameMat, fanBladeMat, gpuGlow, fanRotors);
      fan.rotation.x = Math.PI / 2;
      fan.position.set(0.7, -0.2, zFan);
      group.add(fan);
    }

    group.add(backplate, finCore, shroud, edgeLight, ioBracket);

    const homePos = new THREE.Vector3(-0.7, 2.52, -0.62);
    const explodedPos = new THREE.Vector3(1.85, 2.05, -0.45);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'gpu', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('gpu', {
      id: 'gpu',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(3.4, 0.6, 2.6),
      labelAnchorOffset: new THREE.Vector3(0.75, 0.45, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 8. PSU (Power Supply Unit in Lower Shroud Chamber)
  // =========================================================================
  {
    const group = new THREE.Group();
    const bodyMat = makeMat({ color: 0x111827, roughness: 0.45, metalness: 0.68 });
    const labelMat = makeMat({ map: psuTex, color: 0xffffff, roughness: 0.4, metalness: 0.2 });
    const socketMat = makeMat({ color: 0x334155, roughness: 0.55, metalness: 0.4 });
    const amberSwitch = makeMat({ color: 0xf59e0b, roughness: 0.35, metalness: 0.3 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.88, 1.56), bodyMat);
    const sideLabel = new THREE.Mesh(new THREE.PlaneGeometry(1.32, 0.66), labelMat);
    sideLabel.rotation.y = Math.PI / 2;
    sideLabel.position.set(0.765, 0, 0);

    // Modular cable connector sockets on +Z face
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const port = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.16, 0.06), socketMat);
        port.position.set(-0.36 + c * 0.36, -0.14 + r * 0.28, 0.79);
        group.add(port);
      }
    }

    // Rear AC power switch (-Z)
    const acSwitch = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.08), amberSwitch);
    acSwitch.position.set(-0.35, 0.12, -0.79);

    group.add(chassis, sideLabel, acSwitch);

    const homePos = new THREE.Vector3(-0.22, 0.76, -1.16);
    const explodedPos = new THREE.Vector3(0.65, 0.76, -2.55);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'psu', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('psu', {
      id: 'psu',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(3.1, 0.7, 2.2),
      labelAnchorOffset: new THREE.Vector3(0, 0.68, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 9. HDD (3.5-inch Mechanical Hard Disk Drive in Lower Front Drive Cage)
  // =========================================================================
  {
    const group = new THREE.Group();
    const hddBodyMat = makeMat({ color: 0x1f2937, roughness: 0.5, metalness: 0.6 });
    const lidMat = makeMat({ color: 0x94a3b8, roughness: 0.28, metalness: 0.88 });
    const discOutlineMat = makeMat({ color: 0x475569, roughness: 0.35, metalness: 0.8 });

    const housing = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.28, 1.34), hddBodyMat);
    const topLid = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.04, 1.24), lidMat);
    topLid.position.set(0, 0.15, 0);
    // Embossed platter contour ring on top cover
    const platterRing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.045, 24), discOutlineMat);
    platterRing.position.set(0, 0.155, -0.14);
    const spindleHub = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), lidMat);
    spindleHub.position.set(0, 0.16, -0.14);

    // Lower cage mounting brackets
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 1.38), hddBodyMat);
    railL.position.set(-0.55, 0, 0);
    const railR = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 1.38), hddBodyMat);
    railR.position.set(0.55, 0, 0);

    group.add(housing, topLid, platterRing, spindleHub, railL, railR);

    const homePos = new THREE.Vector3(-0.18, 0.68, 0.96);
    const explodedPos = new THREE.Vector3(1.55, 0.68, 1.85);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'hdd', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('hdd', {
      id: 'hdd',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(2.8, 0.8, 2.0),
      labelAnchorOffset: new THREE.Vector3(0, 0.42, 0),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  // =========================================================================
  // 10. CASE COOLING FANS (2× Front Intake + 1× Rear Exhaust 120mm Fans)
  // =========================================================================
  {
    const group = new THREE.Group();
    const frameMat = makeMat({ color: 0x0f172a, roughness: 0.55, metalness: 0.35 });
    const bladeMat = makeMat({ color: 0x334155, roughness: 0.4, metalness: 0.45 });
    const ringGlow = makeMat({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.95, roughness: 0.25 });

    // Front Upper Intake Fan
    const frontTopFan = createAxialFanMesh(0.54, 0.18, frameMat, bladeMat, ringGlow, fanRotors);
    frontTopFan.position.set(0.05, 3.68, 1.86);

    // Front Lower Intake Fan
    const frontMidFan = createAxialFanMesh(0.54, 0.18, frameMat, bladeMat, ringGlow, fanRotors);
    frontMidFan.position.set(0.05, 2.34, 1.86);

    // Rear Exhaust Fan
    const rearExhaustFan = createAxialFanMesh(0.52, 0.18, frameMat, bladeMat, ringGlow, fanRotors);
    rearExhaustFan.position.set(0.05, 3.62, -1.86);

    group.add(frontTopFan, frontMidFan, rearExhaustFan);

    const homePos = new THREE.Vector3(0, 0, 0);
    const explodedPos = new THREE.Vector3(0.45, 0.22, 1.55);
    group.position.copy(homePos);

    const highlightMaterials: THREE.MeshStandardMaterial[] = [];
    const baseEmissiveHex: number[] = [];
    registerPartMeshes(group, 'cooling_fan', interactableMeshes, highlightMaterials, baseEmissiveHex);
    root.add(group);
    parts.set('cooling_fan', {
      id: 'cooling_fan',
      group,
      homePos,
      explodedPos,
      focusOffset: new THREE.Vector3(3.2, 0.8, 3.4),
      labelAnchorOffset: new THREE.Vector3(0.05, 4.45, 1.86),
      highlightMaterials,
      baseEmissiveHex,
    });
  }

  const dispose = () => {
    const geometries = new Set<THREE.BufferGeometry>();
    const materials = new Set<THREE.Material>();
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        geometries.add(obj.geometry);
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => materials.add(m));
        } else {
          materials.add(obj.material);
        }
      }
    });
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
    textures.forEach((t) => t.dispose());
  };

  return { root, parts, interactableMeshes, fanRotors, dispose };
}
