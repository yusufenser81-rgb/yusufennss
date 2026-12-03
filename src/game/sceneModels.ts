import * as THREE from 'three';
import { ARENAS } from './data';
import { TARGET_CENTER_Y, TARGET_RADIUS } from './physics';
import { ArenaId, BowSpec, OutfitSpec, WeatherId } from './types';

export function createTargetFaceTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.48;

  ctx.fillStyle = '#f3ebd8';
  ctx.fillRect(0, 0, size, size);

  // 10 rings from outermost (1) to innermost (10)
  // Standard FITA colors: 1-2 White, 3-4 Black, 5-6 Blue, 7-8 Red, 9-10 Yellow
  const ringColors = [
    '#f8fafc', // 1
    '#f1f5f9', // 2
    '#18181b', // 3
    '#27272a', // 4
    '#0284c7', // 5
    '#0ea5e9', // 6
    '#dc2626', // 7
    '#ef4444', // 8
    '#facc15', // 9
    '#fde047', // 10
  ];

  for (let i = 0; i < 10; i++) {
    const r = outerR * ((10 - i) / 10);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = ringColors[i];
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = i === 2 || i === 3 ? '#52525b' : '#1e293b';
    ctx.stroke();
  }

  // Inner X ring (half of 10 ring)
  ctx.beginPath();
  ctx.arc(cx, cy, outerR * 0.05, 0, Math.PI * 2);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#92400e';
  ctx.stroke();

  // Center X cross
  ctx.strokeStyle = '#78350f';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(cx - 8, cy);
  ctx.lineTo(cx + 8, cy);
  ctx.moveTo(cx, cy - 8);
  ctx.lineTo(cx, cy + 8);
  ctx.stroke();

  // Subtle paper grain
  ctx.fillStyle = 'rgba(0,0,0,0.03)';
  for (let i = 0; i < 900; i++) {
    const gx = Math.random() * size;
    const gy = Math.random() * size;
    ctx.fillRect(gx, gy, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createGroundTexture(arenaId: ArenaId, maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const arena = ARENAS[arenaId];

  ctx.fillStyle = arena.groundColor;
  ctx.fillRect(0, 0, size, size);

  // Organic turf/sand/snow variation
  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const w = 2 + Math.random() * 6;
    const h = 2 + Math.random() * 10;
    ctx.fillStyle = i % 2 === 0 ? arena.groundSecondary : 'rgba(255,255,255,0.06)';
    ctx.globalAlpha = 0.25 + Math.random() * 0.25;
    ctx.fillRect(x, y, w, h);
  }
  ctx.globalAlpha = 1;

  // Mowed lane stripes for forest and olympic arenas
  if (arenaId === 'forest' || arenaId === 'olympic') {
    ctx.fillStyle = 'rgba(255,255,255,0.04)';
    ctx.fillRect(0, 0, size / 2, size);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(28, 60);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSkyDome(arenaId: ArenaId, weatherId: WeatherId): THREE.Mesh {
  const arena = ARENAS[arenaId];
  const top = new THREE.Color(arena.skyTop);
  const bottom = new THREE.Color(arena.skyBottom);

  if (weatherId === 'cloudy') {
    top.lerp(new THREE.Color('#64748b'), 0.55);
    bottom.lerp(new THREE.Color('#94a3b8'), 0.55);
  } else if (weatherId === 'rainy') {
    top.lerp(new THREE.Color('#334155'), 0.72);
    bottom.lerp(new THREE.Color('#64748b'), 0.72);
  } else if (weatherId === 'stormy') {
    top.lerp(new THREE.Color('#1e293b'), 0.85);
    bottom.lerp(new THREE.Color('#475569'), 0.82);
  } else if (weatherId === 'foggy') {
    top.lerp(new THREE.Color('#cbd5e1'), 0.75);
    bottom.lerp(new THREE.Color('#e2e8f0'), 0.8);
  } else if (weatherId === 'snowy') {
    top.lerp(new THREE.Color('#64748b'), 0.45);
    bottom.lerp(new THREE.Color('#e2e8f0'), 0.65);
  }

  const geo = new THREE.SphereGeometry(280, 24, 16);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: top },
      bottomColor: { value: bottom },
    },
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t = pow(max(h, 0.0), 0.55);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });

  return new THREE.Mesh(geo, mat);
}

export interface TargetAssembly {
  root: THREE.Group;
  wobbleGroup: THREE.Group;
  embeddedLayer: THREE.Group;
  triggerWobble: (localHitX: number, localHitY: number, impactSpeed: number) => void;
  update: (dt: number) => void;
  clearArrows: () => void;
}

export function createTargetStand(maxAnisotropy: number): TargetAssembly {
  const root = new THREE.Group();

  const woodMat = new THREE.MeshStandardMaterial({
    color: '#6e4726',
    roughness: 0.82,
    metalness: 0.04,
  });
  const bracketMat = new THREE.MeshStandardMaterial({
    color: '#334155',
    roughness: 0.38,
    metalness: 0.78,
  });

  // 3 tripod legs grounded cleanly at y = 0
  const legGeo = new THREE.BoxGeometry(0.08, 2.05, 0.08);
  const legLeft = new THREE.Mesh(legGeo, woodMat);
  legLeft.position.set(-0.46, 0.98, -0.05);
  legLeft.rotation.z = -0.22;
  legLeft.rotation.x = 0.08;
  legLeft.castShadow = true;

  const legRight = new THREE.Mesh(legGeo, woodMat);
  legRight.position.set(0.46, 0.98, -0.05);
  legRight.rotation.z = 0.22;
  legRight.rotation.x = 0.08;
  legRight.castShadow = true;

  const legBack = new THREE.Mesh(new THREE.BoxGeometry(0.075, 2.15, 0.075), woodMat);
  legBack.position.set(0, 0.98, -0.58);
  legBack.rotation.x = -0.46;
  legBack.castShadow = true;

  const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.07, 0.09), woodMat);
  crossBar.position.set(0, 0.56, 0.05);
  crossBar.castShadow = true;

  const hingeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.16, 12), bracketMat);
  hingeCap.rotation.z = Math.PI / 2;
  hingeCap.position.set(0, 1.98, -0.06);

  root.add(legLeft, legRight, legBack, crossBar, hingeCap);

  // Wobble pivot centered at target center
  const wobbleGroup = new THREE.Group();
  wobbleGroup.position.set(0, TARGET_CENTER_Y, 0.06);
  root.add(wobbleGroup);

  // Straw target boss
  const bossGeo = new THREE.CylinderGeometry(TARGET_RADIUS + 0.06, TARGET_RADIUS + 0.06, 0.22, 40);
  bossGeo.rotateX(Math.PI / 2);
  const bossMat = new THREE.MeshStandardMaterial({
    color: '#c9a66b',
    roughness: 0.92,
    metalness: 0.0,
  });
  const bossMesh = new THREE.Mesh(bossGeo, bossMat);
  bossMesh.position.z = -0.11;
  bossMesh.castShadow = true;
  bossMesh.receiveShadow = true;
  wobbleGroup.add(bossMesh);

  // Target face disc
  const faceTex = createTargetFaceTexture(maxAnisotropy);
  const faceGeo = new THREE.CircleGeometry(TARGET_RADIUS + 0.02, 48);
  const faceMat = new THREE.MeshStandardMaterial({
    map: faceTex,
    roughness: 0.65,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const faceMesh = new THREE.Mesh(faceGeo, faceMat);
  faceMesh.position.z = 0.005;
  faceMesh.receiveShadow = true;
  wobbleGroup.add(faceMesh);

  // Rim band
  const rimGeo = new THREE.TorusGeometry(TARGET_RADIUS + 0.06, 0.028, 10, 40);
  const rimMat = new THREE.MeshStandardMaterial({
    color: '#7c582b',
    roughness: 0.88,
  });
  const rimMesh = new THREE.Mesh(rimGeo, rimMat);
  rimMesh.position.z = -0.01;
  wobbleGroup.add(rimMesh);

  // Embedded arrows layer
  const embeddedLayer = new THREE.Group();
  wobbleGroup.add(embeddedLayer);

  // Spring wobble state
  let rotX = 0;
  let rotY = 0;
  let velX = 0;
  let velY = 0;

  return {
    root,
    wobbleGroup,
    embeddedLayer,
    triggerWobble(localHitX: number, localHitY: number, impactSpeed: number) {
      const impulse = Math.min(2.6, Math.max(0.8, impactSpeed / 40));
      velX -= (0.9 + localHitY * 1.1) * impulse;
      velY += localHitX * 1.4 * impulse;
    },
    update(dt: number) {
      const stiffness = 140;
      const damping = 9.5;
      velX += (-stiffness * rotX - damping * velX) * dt;
      velY += (-stiffness * rotY - damping * velY) * dt;
      rotX += velX * dt;
      rotY += velY * dt;
      wobbleGroup.rotation.x = rotX;
      wobbleGroup.rotation.y = rotY;
    },
    clearArrows() {
      while (embeddedLayer.children.length > 0) {
        embeddedLayer.remove(embeddedLayer.children[0]);
      }
    },
  };
}

export function createArrowMesh(shaftColor: string, fletchingColor: string): THREE.Group {
  const arrow = new THREE.Group();
  const shaftLength = 0.78;

  // Shaft aligned along -Z (tip at z = -shaftLength/2, nock at z = +shaftLength/2)
  const shaftGeo = new THREE.CylinderGeometry(0.006, 0.006, shaftLength, 8);
  shaftGeo.rotateX(Math.PI / 2);
  const shaftMat = new THREE.MeshStandardMaterial({
    color: shaftColor,
    roughness: 0.32,
    metalness: 0.55,
  });
  const shaft = new THREE.Mesh(shaftGeo, shaftMat);
  shaft.castShadow = true;
  arrow.add(shaft);

  // Steel broadhead tip
  const tipGeo = new THREE.ConeGeometry(0.014, 0.055, 8);
  tipGeo.rotateX(-Math.PI / 2);
  const tipMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    roughness: 0.2,
    metalness: 0.9,
  });
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.z = -shaftLength / 2 - 0.025;
  arrow.add(tip);

  // 3 Fletching vanes near nock
  const vaneGeo = new THREE.BoxGeometry(0.002, 0.028, 0.1);
  const vaneMat = new THREE.MeshStandardMaterial({
    color: fletchingColor,
    roughness: 0.5,
    metalness: 0.08,
  });
  for (let i = 0; i < 3; i++) {
    const vane = new THREE.Mesh(vaneGeo, vaneMat);
    const angle = (i * Math.PI * 2) / 3;
    vane.position.set(Math.sin(angle) * 0.015, Math.cos(angle) * 0.015, shaftLength / 2 - 0.075);
    vane.rotation.z = -angle;
    arrow.add(vane);
  }

  // Nock
  const nockGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.02, 8);
  nockGeo.rotateX(Math.PI / 2);
  const nockMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const nock = new THREE.Mesh(nockGeo, nockMat);
  nock.position.z = shaftLength / 2 + 0.01;
  arrow.add(nock);

  return arrow;
}

export interface ArcherRig {
  root: THREE.Group;
  upperBody: THREE.Group;
  bowGroup: THREE.Group;
  nockedArrow: THREE.Group;
  updatePose: (aimYaw: number, aimPitch: number, drawAmount: number, time: number) => void;
  setAppearance: (outfit: OutfitSpec, bow: BowSpec, shaftColor: string, fletchingColor: string) => void;
}

export function createArcherRig(
  initialOutfit: OutfitSpec,
  initialBow: BowSpec,
  shaftColor: string,
  fletchingColor: string
): ArcherRig {
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: '#d6a47e', roughness: 0.65 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: initialOutfit.tunicColor, roughness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: initialOutfit.trimColor, roughness: 0.42, metalness: 0.35 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: initialOutfit.pantsColor, roughness: 0.78 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#1c1917', roughness: 0.55 });
  const bowPrimaryMat = new THREE.MeshStandardMaterial({
    color: initialBow.primaryColor,
    roughness: 0.35,
    metalness: initialBow.style === 'wooden' ? 0.08 : 0.65,
  });
  const bowAccentMat = new THREE.MeshStandardMaterial({
    color: initialBow.accentColor,
    roughness: 0.25,
    metalness: 0.75,
  });

  // Lower body (grounded at y = 0)
  const legGeo = new THREE.CapsuleGeometry(0.085, 0.58, 6, 10);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.14, 0.44, 0);
  leftLeg.rotation.z = 0.06;
  leftLeg.castShadow = true;

  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.14, 0.44, 0.08);
  rightLeg.rotation.z = -0.06;
  rightLeg.castShadow = true;

  const bootGeo = new THREE.BoxGeometry(0.12, 0.14, 0.24);
  const leftBoot = new THREE.Mesh(bootGeo, bootMat);
  leftBoot.position.set(-0.16, 0.07, -0.02);
  leftBoot.castShadow = true;
  const rightBoot = new THREE.Mesh(bootGeo, bootMat);
  rightBoot.position.set(0.16, 0.07, 0.06);
  rightBoot.castShadow = true;

  root.add(leftLeg, rightLeg, leftBoot, rightBoot);

  // Upper body pivot (waist at y = 0.88)
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.88, 0);
  root.add(upperBody);

  // Torso slightly angled in athletic archery stance
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.16, 0.54, 12), tunicMat);
  torso.position.set(0, 0.27, 0);
  torso.castShadow = true;
  upperBody.add(torso);

  // Chest guard & belt trim
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.175, 0.06, 12), trimMat);
  belt.position.set(0, 0.04, 0);
  const chestStrap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.46, 0.34), trimMat);
  chestStrap.position.set(-0.04, 0.29, 0);
  chestStrap.rotation.z = 0.26;
  upperBody.add(belt, chestStrap);

  // Quiver on back
  const quiver = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.45, 10), bootMat);
  quiver.position.set(0.14, 0.34, 0.16);
  quiver.rotation.z = -0.35;
  quiver.rotation.x = 0.18;
  upperBody.add(quiver);

  for (let i = 0; i < 3; i++) {
    const qFletch = new THREE.Mesh(
      new THREE.BoxGeometry(0.02, 0.07, 0.02),
      new THREE.MeshStandardMaterial({ color: fletchingColor, roughness: 0.5 })
    );
    qFletch.position.set(0.2 + i * 0.02, 0.56, 0.21);
    upperBody.add(qFletch);
  }

  // Head + visor cap
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.125, 14, 12), skinMat);
  head.position.set(0, 0.68, 0);
  head.castShadow = true;
  const capCrown = new THREE.Mesh(
    new THREE.SphereGeometry(0.132, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
    tunicMat
  );
  capCrown.position.set(0, 0.7, 0);
  const capVisor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 0.13), trimMat);
  capVisor.position.set(0, 0.71, -0.14);
  upperBody.add(head, capCrown, capVisor);

  // Left arm (bow arm extending toward target -Z)
  const bowShoulder = new THREE.Group();
  bowShoulder.position.set(-0.22, 0.48, -0.02);
  upperBody.add(bowShoulder);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.44, 6, 8), tunicMat);
  leftArm.rotation.x = Math.PI / 2;
  leftArm.position.set(0.12, 0, -0.24);
  leftArm.rotation.z = 0.25;
  leftArm.castShadow = true;
  bowShoulder.add(leftArm);

  // Bow assembly held in left hand
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0.22, 0.04, -0.48);
  bowShoulder.add(bowGroup);

  const riser = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.46, 0.065), bowPrimaryMat);
  riser.castShadow = true;
  bowGroup.add(riser);

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.14, 0.075), trimMat);
  grip.position.y = -0.02;
  bowGroup.add(grip);

  // Upper & lower limbs that flex on draw
  const upperLimbPivot = new THREE.Group();
  upperLimbPivot.position.set(0, 0.22, 0);
  bowGroup.add(upperLimbPivot);
  const upperLimb = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.045), bowAccentMat);
  upperLimb.position.set(0, 0.25, 0.06);
  upperLimb.rotation.x = -0.22;
  upperLimb.castShadow = true;
  upperLimbPivot.add(upperLimb);

  const lowerLimbPivot = new THREE.Group();
  lowerLimbPivot.position.set(0, -0.22, 0);
  bowGroup.add(lowerLimbPivot);
  const lowerLimb = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.54, 0.045), bowAccentMat);
  lowerLimb.position.set(0, -0.25, 0.06);
  lowerLimb.rotation.x = 0.22;
  lowerLimb.castShadow = true;
  lowerLimbPivot.add(lowerLimb);

  // Stabilizer rod & sight ring
  const stabilizer = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.42, 8), bowAccentMat);
  stabilizer.rotation.x = Math.PI / 2;
  stabilizer.position.set(0, -0.1, -0.22);
  bowGroup.add(stabilizer);

  const sightPin = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.004, 8, 16), trimMat);
  sightPin.position.set(-0.04, 0.12, -0.05);
  bowGroup.add(sightPin);

  // Dynamic bowstring
  const stringGeo = new THREE.BufferGeometry();
  const stringPositions = new Float32Array([0, 0.7, 0.16, 0, 0.02, 0.16, 0, -0.7, 0.16]);
  stringGeo.setAttribute('position', new THREE.BufferAttribute(stringPositions, 3));
  const stringMat = new THREE.LineBasicMaterial({ color: '#f1f5f9' });
  const bowString = new THREE.Line(stringGeo, stringMat);
  bowGroup.add(bowString);

  // Nocked arrow inside bowGroup
  let nockedArrow = createArrowMesh(shaftColor, fletchingColor);
  nockedArrow.position.set(0, 0.02, -0.22);
  bowGroup.add(nockedArrow);

  // Right draw arm
  const drawShoulder = new THREE.Group();
  drawShoulder.position.set(0.22, 0.46, 0.04);
  upperBody.add(drawShoulder);

  const upperRightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.36, 6, 8), tunicMat);
  upperRightArm.rotation.z = Math.PI / 2;
  upperRightArm.position.set(0.14, 0.02, 0.05);
  upperRightArm.castShadow = true;
  drawShoulder.add(upperRightArm);

  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), skinMat);
  rightHand.position.set(0.02, 0.04, -0.15);
  drawShoulder.add(rightHand);

  return {
    root,
    upperBody,
    bowGroup,
    nockedArrow,
    updatePose(aimYaw: number, aimPitch: number, drawAmount: number, time: number) {
      const clampedDraw = Math.max(0, Math.min(1, drawAmount));
      const breath = Math.sin(time * 2.2) * 0.008;

      upperBody.rotation.y = -aimYaw;
      bowShoulder.rotation.x = aimPitch + breath;

      // Flex bow limbs slightly on draw
      upperLimbPivot.rotation.x = clampedDraw * 0.16;
      lowerLimbPivot.rotation.x = -clampedDraw * 0.16;

      // Pull string & nocked arrow back
      const pullZ = 0.15 + clampedDraw * 0.36;
      const topTipZ = 0.14 + clampedDraw * 0.08;
      const posAttr = bowString.geometry.getAttribute('position') as THREE.BufferAttribute;
      posAttr.setXYZ(0, 0, 0.72 - clampedDraw * 0.05, topTipZ);
      posAttr.setXYZ(1, 0, 0.02, pullZ);
      posAttr.setXYZ(2, 0, -0.72 + clampedDraw * 0.05, topTipZ);
      posAttr.needsUpdate = true;

      nockedArrow.position.z = -0.24 + clampedDraw * 0.36;
      drawShoulder.rotation.y = clampedDraw * 0.35;
      rightHand.position.set(-0.2 + clampedDraw * 0.05, 0.04, -0.3 + clampedDraw * 0.34);
    },
    setAppearance(outfit: OutfitSpec, bow: BowSpec, newShaftColor: string, newFletchColor: string) {
      tunicMat.color.set(outfit.tunicColor);
      trimMat.color.set(outfit.trimColor);
      pantsMat.color.set(outfit.pantsColor);
      bowPrimaryMat.color.set(bow.primaryColor);
      bowPrimaryMat.metalness = bow.style === 'wooden' ? 0.08 : 0.65;
      bowAccentMat.color.set(bow.accentColor);

      bowGroup.remove(nockedArrow);
      nockedArrow = createArrowMesh(newShaftColor, newFletchColor);
      nockedArrow.position.set(0, 0.02, -0.24);
      bowGroup.add(nockedArrow);
    },
  };
}

export interface WindFlag {
  group: THREE.Group;
  update: (windVx: number, windVz: number, speedKmh: number, time: number) => void;
}

export function createWindFlag(): WindFlag {
  const group = new THREE.Group();

  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.025, 0.035, 3.2, 8),
    new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.4, metalness: 0.6 })
  );
  pole.position.y = 1.6;
  pole.castShadow = true;
  group.add(pole);

  const finial = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 8, 8),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.3, metalness: 0.7 })
  );
  finial.position.y = 3.22;
  group.add(finial);

  const flagPivot = new THREE.Group();
  flagPivot.position.y = 2.95;
  group.add(flagPivot);

  const flagGeo = new THREE.PlaneGeometry(0.95, 0.36, 10, 2);
  flagGeo.translate(0.475, 0, 0);
  const flagMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    roughness: 0.65,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.castShadow = true;
  flagPivot.add(flagMesh);

  const basePos = flagGeo.attributes.position.array.slice() as Float32Array;

  return {
    group,
    update(windVx: number, windVz: number, speedKmh: number, time: number) {
      // Point flag in wind direction
      const targetAngle = Math.atan2(-windVz, windVx);
      flagPivot.rotation.y = targetAngle;

      const strength = Math.min(1, speedKmh / 28);
      const posAttr = flagGeo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < posAttr.count; i++) {
        const bx = basePos[i * 3];
        const by = basePos[i * 3 + 1];
        const normX = bx / 0.95;
        const droop = (1 - strength) * normX * -0.28;
        const wave = Math.sin(time * (4 + strength * 10) - normX * 5) * (0.04 + strength * 0.14) * normX;
        posAttr.setXYZ(i, bx, by + droop, wave);
      }
      posAttr.needsUpdate = true;
      flagGeo.computeVertexNormals();
    },
  };
}

export function buildArenaEnvironment(
  arenaId: ArenaId,
  weatherId: WeatherId,
  distance: number,
  maxAnisotropy: number
): { group: THREE.Group; flags: WindFlag[] } {
  const group = new THREE.Group();
  const arena = ARENAS[arenaId];

  // Sky dome
  group.add(createSkyDome(arenaId, weatherId));

  // Ground terrain extending far beyond playable zone
  const groundTex = createGroundTexture(arenaId, maxAnisotropy);
  const groundGeo = new THREE.PlaneGeometry(320, 420);
  groundGeo.rotateX(-Math.PI / 2);
  const groundMat = new THREE.MeshStandardMaterial({
    map: groundTex,
    roughness: arenaId === 'snow' ? 0.85 : 0.92,
    metalness: 0.02,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.position.set(0, 0, -110);
  ground.receiveShadow = true;
  group.add(ground);

  // Shooting platform pad under archer
  const padMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.85 });
  const pad = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 2.2), padMat);
  pad.position.set(0, 0.03, 0);
  pad.receiveShadow = true;
  group.add(pad);

  // Shooting line stripe
  const lineMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.5 });
  const shootLine = new THREE.Mesh(new THREE.BoxGeometry(16, 0.02, 0.09), lineMat);
  shootLine.position.set(0, 0.02, -0.5);
  group.add(shootLine);

  // Distance lane guide markers (every 10m up to distance)
  const markerMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.6 });
  for (let d = 10; d < distance; d += 10) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.02, 0.06), markerMat);
    strip.position.set(-2.1, 0.015, -d);
    group.add(strip);
    const stripR = strip.clone();
    stripR.position.x = 2.1;
    group.add(stripR);
  }

  // Side range fences
  const postMat = new THREE.MeshStandardMaterial({
    color: arenaId === 'olympic' ? '#e2e8f0' : '#6b4c30',
    roughness: 0.75,
  });
  for (let z = 0; z >= -125; z -= 10) {
    const postL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), postMat);
    postL.position.set(-7.5, 0.475, z);
    postL.castShadow = true;
    const postR = postL.clone();
    postR.position.x = 7.5;
    group.add(postL, postR);
  }

  // Wind flags placed cleanly visible along the range
  const flags: WindFlag[] = [];
  const flagPositions = [
    new THREE.Vector3(-4.2, 0, -Math.min(distance * 0.45, 22)),
    new THREE.Vector3(4.2, 0, -Math.max(distance - 4, 8)),
  ];
  flagPositions.forEach((pos) => {
    const wf = createWindFlag();
    wf.group.position.copy(pos);
    group.add(wf.group);
    flags.push(wf);
  });

  // Distant practice targets on flanking lanes so it looks like a real competition range
  const dummyStandMat = new THREE.MeshStandardMaterial({ color: '#78512a', roughness: 0.85 });
  const dummyFaceMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.7 });
  [-4.4, 4.4].forEach((laneX) => {
    const dummyStand = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.5, 0.2), dummyStandMat);
    dummyStand.position.set(laneX, 0.75, -distance);
    dummyStand.castShadow = true;
    const dummyDisc = new THREE.Mesh(new THREE.CircleGeometry(0.55, 20), dummyFaceMat);
    dummyDisc.position.set(laneX, 1.25, -distance + 0.12);
    group.add(dummyStand, dummyDisc);
  });

  // Arena-specific scenery using InstancedMesh for crisp performance
  if (arenaId === 'forest' || arenaId === 'snow') {
    const treeCount = 64;
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.2, 7);
    const trunkMat = new THREE.MeshStandardMaterial({ color: '#4d321c', roughness: 0.9 });
    const crownGeo = new THREE.ConeGeometry(1.45, 4.4, 7);
    const crownMat = new THREE.MeshStandardMaterial({
      color: arenaId === 'snow' ? '#cad8e3' : '#254f2b',
      roughness: 0.85,
    });

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCount);
    const crowns = new THREE.InstancedMesh(crownGeo, crownMat, treeCount);
    trunks.castShadow = true;
    crowns.castShadow = true;

    const dummy = new THREE.Object3D();
    const tint = new THREE.Color();
    for (let i = 0; i < treeCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (11 + (i % 7) * 5.5 + Math.sin(i * 3.1) * 2.5);
      const z = 8 - Math.floor(i / 2) * 5.4;
      const s = 0.85 + ((i * 17) % 10) * 0.045;

      dummy.position.set(x, 1.1 * s, z);
      dummy.scale.set(s, s, s);
      dummy.updateMatrix();
      trunks.setMatrixAt(i, dummy.matrix);

      dummy.position.set(x, 3.6 * s, z);
      dummy.updateMatrix();
      crowns.setMatrixAt(i, dummy.matrix);

      tint.set(arenaId === 'snow' ? '#d8e6f0' : '#2b5e30').offsetHSL(0, 0, ((i % 5) - 2) * 0.03);
      crowns.setColorAt(i, tint);
    }
    trunks.computeBoundingSphere();
    crowns.computeBoundingSphere();
    group.add(trunks, crowns);
  }

  if (arenaId === 'mountain' || arenaId === 'snow' || arenaId === 'forest') {
    const peakCount = 16;
    const peakGeo = new THREE.ConeGeometry(28, 42, 6);
    const peakMat = new THREE.MeshStandardMaterial({
      color: arenaId === 'snow' ? '#8ea6bc' : arenaId === 'mountain' ? '#58626e' : '#3a5743',
      roughness: 0.92,
      flatShading: true,
    });
    const peaks = new THREE.InstancedMesh(peakGeo, peakMat, peakCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < peakCount; i++) {
      const angle = (i / peakCount) * Math.PI * 1.3 - Math.PI * 0.65;
      const dist = 165 + (i % 3) * 22;
      const s = 0.8 + (i % 4) * 0.25;
      dummy.position.set(Math.sin(angle) * dist, 18 * s, -Math.cos(angle) * dist);
      dummy.scale.set(s * 1.2, s, s);
      dummy.rotation.y = i * 0.7;
      dummy.updateMatrix();
      peaks.setMatrixAt(i, dummy.matrix);
    }
    peaks.computeBoundingSphere();
    group.add(peaks);
  }

  if (arenaId === 'desert') {
    const rockCount = 34;
    const rockGeo = new THREE.DodecahedronGeometry(1.8, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: '#a86f3e', roughness: 0.9, flatShading: true });
    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, rockCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < rockCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const x = side * (12 + (i % 6) * 6);
      const z = 4 - Math.floor(i / 2) * 8;
      const s = 0.7 + (i % 5) * 0.55;
      dummy.position.set(x, s * 0.7, z);
      dummy.scale.set(s * 1.4, s * 0.9, s);
      dummy.rotation.set(i * 0.3, i * 0.8, 0);
      dummy.updateMatrix();
      rocks.setMatrixAt(i, dummy.matrix);
    }
    rocks.computeBoundingSphere();
    group.add(rocks);
  }

  if (arenaId === 'olympic') {
    // Stadium grandstands along left & right flanks + back banner wall
    const standMat = new THREE.MeshStandardMaterial({ color: '#1e3a5f', roughness: 0.65 });
    const tierMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.55 });
    [-14, 14].forEach((sx) => {
      const standBase = new THREE.Mesh(new THREE.BoxGeometry(5, 4.5, 130), standMat);
      standBase.position.set(sx, 2.25, -55);
      const roof = new THREE.Mesh(new THREE.BoxGeometry(6.5, 0.35, 132), tierMat);
      roof.position.set(sx, 6.2, -55);
      group.add(standBase, roof);
    });

    const backWall = new THREE.Mesh(
      new THREE.BoxGeometry(28, 3.2, 0.5),
      new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 })
    );
    backWall.position.set(0, 1.6, -distance - 10);
    group.add(backWall);

    // Floodlight towers
    const towerMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.3 });
    const lampMat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      emissive: '#fef08a',
      emissiveIntensity: 1.4,
    });
    [
      [-15, -20],
      [15, -20],
      [-15, -90],
      [15, -90],
    ].forEach(([tx, tz]) => {
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.4, 18, 8), towerMat);
      tower.position.set(tx, 9, tz);
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.2, 0.5), lampMat);
      lamp.position.set(tx, 18, tz);
      lamp.lookAt(0, 0, tz);
      group.add(tower, lamp);
    });
  }

  // Horizon color sync helper metadata
  group.userData.fogColor = arena.fogColor;

  return { group, flags };
}
