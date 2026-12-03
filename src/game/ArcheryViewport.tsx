import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ARENAS, ARROWS, BOWS, OUTFITS, TRAILS, WEATHERS } from './data';
import {
  RELEASE_ORIGIN,
  SimulationStepResult,
  TARGET_CENTER_Y,
  TARGET_RADIUS,
  solveAimForTarget,
} from './physics';
import {
  ArcherRig,
  TargetAssembly,
  WindFlag,
  buildArenaEnvironment,
  createArcherRig,
  createArrowMesh,
  createTargetStand,
} from './sceneModels';
import {
  ArenaId,
  BotProfile,
  TrailEffectId,
  TurnPhase,
  WeatherId,
  WindState,
} from './types';
import { soundEngine } from './audio';

export interface ActiveFlightData {
  simulation: SimulationStepResult;
  shaftColor: string;
  fletchingColor: string;
  trailId: TrailEffectId;
  shooterName: string;
  isPlayer: boolean;
  onComplete: (sim: SimulationStepResult) => void;
}

export interface ViewportStateBridge {
  arenaId: ArenaId;
  weatherId: WeatherId;
  distance: number;
  turnPhase: TurnPhase;
  wind: WindState;
  playerBowId: string;
  playerArrowId: string;
  playerOutfitId: string;
  playerTrailId: TrailEffectId;
  activeBot: BotProfile | null;
  botTargetAim: { yaw: number; pitch: number; draw: number } | null;
  drawPower: number;
  aimYaw: number;
  aimPitch: number;
  activeFlight: ActiveFlightData | null;
  clearArrowsSignal: number;
}

interface ArcheryViewportProps {
  bridgeRef: React.MutableRefObject<ViewportStateBridge>;
  onAimChange: (deltaYaw: number, deltaPitch: number) => void;
  onReticleProject?: (screenX: number, screenY: number, swayX: number, swayY: number) => void;
  interactive: boolean;
}

const ZERO_WIND: WindState = {
  speedKmh: 0,
  angleDeg: 0,
  vx: 0,
  vz: 0,
  label: '',
  strengthLabel: '',
};

// Reusable math objects to avoid GC in animation loop
const _vecA = new THREE.Vector3();
const _vecB = new THREE.Vector3();
const _vecC = new THREE.Vector3();
const _camPosTarget = new THREE.Vector3();
const _camLookTarget = new THREE.Vector3();
const _camLookCurrent = new THREE.Vector3(0, 1.35, -30);

export const ArcheryViewport: React.FC<ArcheryViewportProps> = ({
  bridgeRef,
  onAimChange,
  onReticleProject,
  interactive,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const onAimChangeRef = useRef(onAimChange);
  const onReticleProjectRef = useRef(onReticleProject);
  const interactiveRef = useRef(interactive);

  onAimChangeRef.current = onAimChange;
  onReticleProjectRef.current = onReticleProject;
  interactiveRef.current = interactive;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    // Software WebGL detection
    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 480);
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();

    // Studio IBL environment
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 450);
    camera.position.set(0.55, 1.72, 1.55);

    // 3-point outdoor lighting rig
    const hemiLight = new THREE.HemisphereLight('#bfe0ff', '#4b5539', 0.72);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff4de', 1.75);
    sunLight.position.set(22, 34, 18);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(1024, 1024);
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 160;
    sunLight.shadow.camera.left = -25;
    sunLight.shadow.camera.right = 25;
    sunLight.shadow.camera.top = 25;
    sunLight.shadow.camera.bottom = -25;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#93c5fd', 0.45);
    rimLight.position.set(-14, 12, -40);
    scene.add(rimLight);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy();

    // Initial models
    const targetAssembly: TargetAssembly = createTargetStand(maxAnisotropy);
    scene.add(targetAssembly.root);

    const initialOutfit = OUTFITS[0];
    const initialBow = BOWS[0];
    const initialArrow = ARROWS[0];
    const archerRig: ArcherRig = createArcherRig(
      initialOutfit,
      initialBow,
      initialArrow.shaftColor,
      initialArrow.fletchingColor
    );
    archerRig.root.position.set(0, 0, 0);
    scene.add(archerRig.root);

    // Arena container
    let arenaGroup: THREE.Group | null = null;
    let windFlags: WindFlag[] = [];
    let builtArenaKey = '';

    // Weather particles
    const weatherCount = 450;
    const weatherGeo = new THREE.BufferGeometry();
    const weatherPos = new Float32Array(weatherCount * 3);
    for (let i = 0; i < weatherCount; i++) {
      weatherPos[i * 3] = (Math.random() - 0.5) * 26;
      weatherPos[i * 3 + 1] = Math.random() * 14;
      weatherPos[i * 3 + 2] = -Math.random() * 65 + 4;
    }
    weatherGeo.setAttribute('position', new THREE.BufferAttribute(weatherPos, 3));
    const weatherMat = new THREE.PointsMaterial({
      color: '#e2e8f0',
      size: 0.09,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    });
    const weatherPoints = new THREE.Points(weatherGeo, weatherMat);
    weatherPoints.frustumCulled = false;
    scene.add(weatherPoints);

    // Active flying arrow & trail
    let flyingArrowMesh: THREE.Group | null = null;
    let currentFlightRef: ActiveFlightData | null = null;
    let flightElapsed = 0;
    let lastClearSignal = -1;
    let lastAppearanceKey = '';
    let lastZeroKey = '';
    let cachedZeroPitch = 0.02;
    let lightningTimer = 5.0;
    let lightningFlash = 0;

    const trailMax = 48;
    const trailPositions = new Float32Array(trailMax * 3);
    const trailGeo = new THREE.BufferGeometry();
    trailGeo.setAttribute('position', new THREE.BufferAttribute(trailPositions, 3));
    const trailMat = new THREE.PointsMaterial({
      color: '#fde047',
      size: 0.08,
      transparent: true,
      opacity: 0.85,
      depthWrite: false,
    });
    const trailPoints = new THREE.Points(trailGeo, trailMat);
    trailPoints.visible = false;
    trailPoints.frustumCulled = false;
    scene.add(trailPoints);
    let trailIndex = 0;

    // Resize observer
    const handleResize = () => {
      if (!container) return;
      const w = Math.max(container.clientWidth, 240);
      const h = Math.max(container.clientHeight, 360);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    const resizeObs = new ResizeObserver(handleResize);
    resizeObs.observe(container);

    // Pointer drag aiming directly on canvas
    let activePointerId: number | null = null;
    let lastClientX = 0;
    let lastClientY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if (!interactiveRef.current) return;
      soundEngine.unlock();
      activePointerId = e.pointerId;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!interactiveRef.current || activePointerId !== e.pointerId) return;
      const dx = e.clientX - lastClientX;
      const dy = e.clientY - lastClientY;
      lastClientX = e.clientX;
      lastClientY = e.clientY;

      const bridge = bridgeRef.current;
      // Scale sensitivity inversely with zoom/distance so long-range fine aim is silky smooth
      const zoomFactor = bridge.turnPhase === 'player_drawing' ? 0.52 : 0.85;
      const distScale = Math.max(0.25, 18 / Math.max(10, bridge.distance));
      const sensitivity = 0.00055 * zoomFactor * Math.min(1.4, distScale + 0.35);

      onAimChangeRef.current(dx * sensitivity, -dy * sensitivity);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (activePointerId === e.pointerId) {
        activePointerId = null;
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('pointercancel', onPointerUp);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    let frameId = 0;
    let disposed = false;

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
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function syncArenaAndAppearance(bridge: ViewportStateBridge) {
      const arenaKey = `${bridge.arenaId}_${bridge.weatherId}_${bridge.distance}`;
      if (arenaKey !== builtArenaKey) {
        builtArenaKey = arenaKey;
        if (arenaGroup) {
          scene.remove(arenaGroup);
        }
        const built = buildArenaEnvironment(
          bridge.arenaId,
          bridge.weatherId,
          bridge.distance,
          maxAnisotropy
        );
        arenaGroup = built.group;
        windFlags = built.flags;
        scene.add(arenaGroup);

        targetAssembly.root.position.set(0, 0, -bridge.distance);

        const weather = WEATHERS[bridge.weatherId];
        const arena = ARENAS[bridge.arenaId];
        const fogCol = new THREE.Color(arena.fogColor).lerp(
          new THREE.Color(weather.skyTint),
          0.35
        );
        scene.fog = new THREE.FogExp2(fogCol.getHex(), weather.fogDensity);
        hemiLight.intensity = weather.ambientIntensity;
        sunLight.intensity = weather.sunIntensity;
        sunLight.target.position.set(0, 0, -bridge.distance * 0.5);
        scene.add(sunLight.target);
      }

      if (bridge.clearArrowsSignal !== lastClearSignal) {
        lastClearSignal = bridge.clearArrowsSignal;
        targetAssembly.clearArrows();
      }

      // Update archer appearance for player vs active bot
      const isBotTurn =
        bridge.turnPhase === 'bot_prepare' ||
        bridge.turnPhase === 'bot_aiming' ||
        (bridge.activeFlight && !bridge.activeFlight.isPlayer);

      const appearanceKey = isBotTurn && bridge.activeBot
        ? `bot_${bridge.activeBot.id}`
        : `player_${bridge.playerOutfitId}_${bridge.playerBowId}_${bridge.playerArrowId}`;

      if (appearanceKey !== lastAppearanceKey) {
        lastAppearanceKey = appearanceKey;
        if (isBotTurn && bridge.activeBot) {
          const botBow =
            BOWS.find((b) => b.primaryColor === bridge.activeBot!.bowColor) ?? BOWS[1];
          archerRig.setAppearance(
            {
              id: bridge.activeBot.id,
              name: bridge.activeBot.name,
              price: 0,
              tunicColor: bridge.activeBot.tunicColor,
              trimColor: bridge.activeBot.trimColor,
              pantsColor: '#1e293b',
            },
            botBow,
            '#cbd5e1',
            bridge.activeBot.trimColor
          );
        } else {
          const outfit = OUTFITS.find((o) => o.id === bridge.playerOutfitId) ?? OUTFITS[0];
          const bow = BOWS.find((b) => b.id === bridge.playerBowId) ?? BOWS[0];
          const arrow = ARROWS.find((a) => a.id === bridge.playerArrowId) ?? ARROWS[0];
          archerRig.setAppearance(outfit, bow, arrow.shaftColor, arrow.fletchingColor);
        }
      }

      // Compute calm zero sight pitch for current bow + arrow + distance + weather
      const zeroKey = `${bridge.distance}_${bridge.weatherId}_${bridge.playerBowId}_${bridge.playerArrowId}`;
      if (zeroKey !== lastZeroKey) {
        lastZeroKey = zeroKey;
        const bow = BOWS.find((b) => b.id === bridge.playerBowId) ?? BOWS[0];
        const arrow = ARROWS.find((a) => a.id === bridge.playerArrowId) ?? ARROWS[0];
        const weather = WEATHERS[bridge.weatherId];
        cachedZeroPitch = solveAimForTarget(
          bridge.distance,
          bow.baseSpeed + arrow.speedBonus,
          ZERO_WIND,
          weather,
          bow.windCut + arrow.windCutBonus,
          0,
          0,
          1
        ).aimPitch;
      }
    }

    function updateWeatherParticles(weatherId: WeatherId, wind: WindState, dt: number) {
      const showParticles =
        weatherId === 'rainy' || weatherId === 'stormy' || weatherId === 'snowy';
      weatherPoints.visible = showParticles;
      if (!showParticles) return;

      const isSnow = weatherId === 'snowy';
      weatherMat.color.set(isSnow ? '#f8fafc' : '#cbd5e1');
      weatherMat.size = isSnow ? 0.14 : 0.085;
      weatherMat.opacity = isSnow ? 0.85 : 0.55;

      const fallSpeed = isSnow ? 2.4 : weatherId === 'stormy' ? 22 : 16;
      const posAttr = weatherGeo.getAttribute('position') as THREE.BufferAttribute;
      for (let i = 0; i < weatherCount; i++) {
        let x = posAttr.getX(i) + wind.vx * dt * (isSnow ? 0.45 : 0.25);
        let y = posAttr.getY(i) - fallSpeed * dt;
        let z = posAttr.getZ(i) + wind.vz * dt * 0.2;

        if (y < 0) {
          y = 14;
          x = (Math.random() - 0.5) * 26;
          z = -Math.random() * 65 + 4;
        }
        if (x > 13) x -= 26;
        if (x < -13) x += 26;
        posAttr.setXYZ(i, x, y, z);
      }
      posAttr.needsUpdate = true;

      if (weatherId === 'stormy') {
        lightningTimer -= dt;
        if (lightningTimer <= 0) {
          lightningTimer = 4 + Math.random() * 7;
          lightningFlash = 1.0;
          soundEngine.playThunder();
        }
        if (lightningFlash > 0) {
          lightningFlash = Math.max(0, lightningFlash - dt * 3.8);
          sunLight.intensity = WEATHERS.stormy.sunIntensity + lightningFlash * 4.5;
        }
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();
      const bridge = bridgeRef.current;

      syncArenaAndAppearance(bridge);

      // Update fluttering wind flags
      for (let i = 0; i < windFlags.length; i++) {
        windFlags[i].update(bridge.wind.vx, bridge.wind.vz, bridge.wind.speedKmh, elapsed);
      }

      targetAssembly.update(dt);
      updateWeatherParticles(bridge.weatherId, bridge.wind, dt);

      // Breathing sway during player draw
      const bow = BOWS.find((b) => b.id === bridge.playerBowId) ?? BOWS[0];
      const swayAmp =
        bridge.turnPhase === 'player_drawing'
          ? (1 - bow.stability) * 0.012 * (0.4 + bridge.drawPower * 0.8)
          : 0;
      const swayX = Math.sin(elapsed * 2.7) * swayAmp;
      const swayY = Math.cos(elapsed * 3.4) * swayAmp * 0.8;

      // Update archer pose
      if (bridge.turnPhase === 'bot_aiming' && bridge.botTargetAim) {
        archerRig.nockedArrow.visible = true;
        archerRig.updatePose(
          bridge.botTargetAim.yaw,
          bridge.botTargetAim.pitch,
          bridge.botTargetAim.draw,
          elapsed
        );
      } else if (bridge.turnPhase === 'arrow_flight' || bridge.turnPhase === 'impact_view') {
        archerRig.nockedArrow.visible = false;
        archerRig.updatePose(bridge.aimYaw, cachedZeroPitch + bridge.aimPitch, 0, elapsed);
      } else {
        archerRig.nockedArrow.visible = true;
        archerRig.updatePose(
          bridge.aimYaw + swayX,
          cachedZeroPitch + bridge.aimPitch + swayY,
          bridge.drawPower,
          elapsed
        );
      }

      // Handle active arrow flight
      if (bridge.activeFlight && bridge.activeFlight !== currentFlightRef) {
        currentFlightRef = bridge.activeFlight;
        flightElapsed = 0;
        if (flyingArrowMesh) {
          scene.remove(flyingArrowMesh);
        }
        flyingArrowMesh = createArrowMesh(
          currentFlightRef.shaftColor,
          currentFlightRef.fletchingColor
        );
        scene.add(flyingArrowMesh);

        const trailSpec = TRAILS.find((t) => t.id === currentFlightRef!.trailId) ?? TRAILS[0];
        trailMat.color.set(trailSpec.color);
        trailPoints.visible = true;
        trailIndex = 0;
        for (let i = 0; i < trailMax * 3; i++) {
          trailPositions[i] = 9999;
        }
        trailGeo.attributes.position.needsUpdate = true;
      }

      let desiredFov = 44;

      if (bridge.turnPhase === 'arrow_flight' && currentFlightRef && flyingArrowMesh) {
        const sim = currentFlightRef.simulation;
        flightElapsed += dt;

        // Sample simulated trajectory at flightElapsed
        const pts = sim.points;
        let sample = pts[pts.length - 1];
        const finished = flightElapsed >= sim.flightTime;

        if (!finished) {
          for (let i = 1; i < pts.length; i++) {
            if (pts[i].t >= flightElapsed) {
              const a = pts[i - 1];
              const b = pts[i];
              const f = (flightElapsed - a.t) / (b.t - a.t || 1e-5);
              sample = {
                x: a.x + (b.x - a.x) * f,
                y: a.y + (b.y - a.y) * f,
                z: a.z + (b.z - a.z) * f,
                vx: a.vx + (b.vx - a.vx) * f,
                vy: a.vy + (b.vy - a.vy) * f,
                vz: a.vz + (b.vz - a.vz) * f,
                t: flightElapsed,
              };
              break;
            }
          }
        }

        flyingArrowMesh.position.set(sample.x, sample.y, sample.z);
        _vecA.set(sample.x + sample.vx, sample.y + sample.vy, sample.z + sample.vz);
        flyingArrowMesh.lookAt(_vecA);

        // Append trail particle
        trailPositions[trailIndex * 3] = sample.x;
        trailPositions[trailIndex * 3 + 1] = sample.y;
        trailPositions[trailIndex * 3 + 2] = sample.z;
        trailIndex = (trailIndex + 1) % trailMax;
        trailGeo.attributes.position.needsUpdate = true;

        // Follow camera behind and slightly above-right of the flying arrow
        const distRemaining = Math.abs(-bridge.distance - sample.z);
        const followOffset = Math.min(2.6, 1.3 + distRemaining * 0.04);
        _camPosTarget.set(
          sample.x + 0.32,
          Math.max(0.75, sample.y + 0.28),
          sample.z + followOffset
        );
        _camLookTarget.set(sample.x * 0.6, Math.max(0.6, sample.y * 0.7 + 0.35), Math.min(sample.z - 6, -bridge.distance));
        desiredFov = 38;

        if (finished) {
          // Arrow arrived: embed into target if hitTargetPlane!
          scene.remove(flyingArrowMesh);
          flyingArrowMesh = null;
          trailPoints.visible = false;

          if (sim.hitTargetPlane) {
            const stuck = createArrowMesh(
              currentFlightRef.shaftColor,
              currentFlightRef.fletchingColor
            );
            stuck.position.set(sim.hitX, sim.hitY - TARGET_CENTER_Y, 0.24);
            _vecB.set(
              sim.hitX + sim.impactVel.x,
              sim.hitY - TARGET_CENTER_Y + sim.impactVel.y,
              0.24 + sim.impactVel.z
            );
            stuck.lookAt(_vecB);
            targetAssembly.embeddedLayer.add(stuck);
            targetAssembly.triggerWobble(
              sim.hitX,
              sim.hitY - TARGET_CENTER_Y,
              Math.hypot(sim.impactVel.x, sim.impactVel.y, sim.impactVel.z)
            );
          }

          soundEngine.playHit(sim.score);
          const doneCb = currentFlightRef.onComplete;
          const completedSim = sim;
          bridge.turnPhase = 'impact_view';
          bridge.activeFlight = null;
          doneCb(completedSim);
        }
      } else if (bridge.turnPhase === 'impact_view' && currentFlightRef) {
        const sim = currentFlightRef.simulation;
        const focusX = sim.hitTargetPlane ? sim.hitX * 0.5 : 0;
        const focusY = sim.hitTargetPlane
          ? THREE.MathUtils.clamp(sim.hitY, 0.5, 2.2)
          : TARGET_CENTER_Y;
        // Dramatic target close-up angle
        _camPosTarget.set(focusX + 0.65, focusY + 0.25, -bridge.distance + 2.35);
        _camLookTarget.set(focusX, focusY, -bridge.distance);
        desiredFov = 34;
      } else if (bridge.turnPhase === 'menu') {
        // Gentle scenic orbit behind archer looking over the range
        const swayOrbit = Math.sin(elapsed * 0.35) * 0.45;
        _camPosTarget.set(1.35 + swayOrbit, 1.95, 2.45);
        _camLookTarget.set(0, 1.35, -Math.min(bridge.distance, 28));
        desiredFov = 46;
      } else if (bridge.turnPhase === 'bot_prepare' || bridge.turnPhase === 'bot_aiming') {
        _camPosTarget.set(-0.95, 1.65, 1.95);
        _camLookTarget.set(0, 1.35, -Math.min(bridge.distance, 25));
        desiredFov = 40;
      } else {
        // Player aiming or drawing: over-the-shoulder portrait view with distance-adaptive zoom
        const isDrawing = bridge.turnPhase === 'player_drawing';
        const zoomRatio = isDrawing ? 0.45 + bridge.drawPower * 0.55 : 0.35;
        const baseZoomFov = Math.max(11, 36 - bridge.distance * 0.24);
        desiredFov = THREE.MathUtils.lerp(42, baseZoomFov, zoomRatio);

        const targetX = Math.sin(bridge.aimYaw + swayX) * bridge.distance;
        const targetY = TARGET_CENTER_Y + Math.sin(bridge.aimPitch + swayY) * bridge.distance;

        _camPosTarget.set(
          isDrawing ? 0.38 : 0.58,
          isDrawing ? 1.62 : 1.72,
          isDrawing ? 1.05 : 1.55
        );
        _camLookTarget.set(targetX * 0.72, THREE.MathUtils.lerp(1.4, targetY, 0.8), -bridge.distance);
      }

      // Smooth exponential camera damping
      const camLambda = bridge.turnPhase === 'arrow_flight' ? 14 : 7.5;
      camera.position.x = THREE.MathUtils.damp(camera.position.x, _camPosTarget.x, camLambda, dt);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, _camPosTarget.y, camLambda, dt);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, _camPosTarget.z, camLambda, dt);

      _camLookCurrent.x = THREE.MathUtils.damp(_camLookCurrent.x, _camLookTarget.x, camLambda, dt);
      _camLookCurrent.y = THREE.MathUtils.damp(_camLookCurrent.y, _camLookTarget.y, camLambda, dt);
      _camLookCurrent.z = THREE.MathUtils.damp(_camLookCurrent.z, _camLookTarget.z, camLambda, dt);
      camera.lookAt(_camLookCurrent);

      if (Math.abs(camera.fov - desiredFov) > 0.02) {
        camera.fov = THREE.MathUtils.damp(camera.fov, desiredFov, 7.5, dt);
        camera.updateProjectionMatrix();
      }

      // Project exact aim reticle onto 2D viewport coordinates
      if (
        onReticleProjectRef.current &&
        (bridge.turnPhase === 'player_aim' || bridge.turnPhase === 'player_drawing')
      ) {
        const rx = Math.sin(bridge.aimYaw + swayX) * bridge.distance;
        const ry = TARGET_CENTER_Y + Math.sin(bridge.aimPitch + swayY) * bridge.distance;
        _vecC.set(rx, ry, -bridge.distance).project(camera);
        const sx = (_vecC.x * 0.5 + 0.5) * 100; // percentage 0..100
        const sy = (-_vecC.y * 0.5 + 0.5) * 100;
        onReticleProjectRef.current(sx, sy, swayX, swayY);
      }

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObs.disconnect();
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('pointercancel', onPointerUp);
      dom.removeEventListener('webglcontextlost', handleContextLost);
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
      renderer.dispose();
    };
  }, [bridgeRef]);

  return (
    <div
      ref={mountRef}
      className="absolute inset-0 w-full h-full touch-none select-none cursor-crosshair"
      aria-label="3D Okçuluk Sahası"
    />
  );
};

export { RELEASE_ORIGIN, TARGET_RADIUS };
