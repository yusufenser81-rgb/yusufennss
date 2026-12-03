import { BotDifficulty, WeatherSpec, WindState } from './types';

export const GRAVITY = 9.81;
export const TARGET_CENTER_Y = 1.35;
export const TARGET_RADIUS = 0.72; // 10 rings (7.2cm per ring)
export const RELEASE_ORIGIN = { x: 0, y: 1.48, z: -0.45 };

export interface BallisticParams {
  aimYaw: number; // radians (+ right, - left)
  aimPitch: number; // radians (+ up, - down)
  initialSpeed: number; // m/s
  wind: WindState;
  weather: WeatherSpec;
  windCut: number; // 0..0.45 reduces crosswind influence
  distance: number; // meters (target at z = -distance)
}

export interface SimulationStepResult {
  points: Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number }>;
  hitTargetPlane: boolean;
  hitGround: boolean;
  hitX: number; // world X at impact
  hitY: number; // world Y at impact
  hitZ: number; // world Z at impact
  impactVel: { x: number; y: number; z: number };
  flightTime: number;
  score: number;
  isInnerX: boolean;
  isBullseye: boolean;
  missed: boolean;
}

export function generateWind(weather: WeatherSpec, distance: number): WindState {
  // Base range 2..26 km/h scaled by weather and slightly higher challenge at longer distances
  const distScale = 0.75 + Math.min(distance / 100, 1) * 0.45;
  const rawKmh = (2 + Math.random() * 20) * weather.windMultiplier * distScale;
  const speedKmh = Math.round(Math.min(42, Math.max(0, rawKmh)) * 10) / 10;

  // Choose varied wind angles including crosswind, headwind, tailwind, diagonal
  const angleDeg = Math.round(Math.random() * 360) % 360;
  const angleRad = (angleDeg * Math.PI) / 180;
  const speedMs = speedKmh / 3.6;

  // Convention:
  // angleDeg = 0 -> wind blows forward (-Z, tailwind)
  // angleDeg = 90 -> wind blows left-to-right (+X)
  // angleDeg = 180 -> wind blows backward (+Z, headwind)
  // angleDeg = 270 -> wind blows right-to-left (-X)
  const vx = Math.sin(angleRad) * speedMs;
  const vz = -Math.cos(angleRad) * speedMs;

  const label = describeWindDirection(angleDeg);
  const strengthLabel =
    speedKmh < 6
      ? 'Hafif'
      : speedKmh < 15
        ? 'Orta'
        : speedKmh < 25
          ? 'Güçlü'
          : 'Çok Şiddetli';

  return {
    speedKmh,
    angleDeg,
    vx,
    vz,
    label,
    strengthLabel,
  };
}

export function describeWindDirection(angleDeg: number): string {
  const a = ((angleDeg % 360) + 360) % 360;
  if (a >= 337.5 || a < 22.5) return 'Arkadan esiyor';
  if (a >= 22.5 && a < 67.5) return 'Sol arkadan sağa';
  if (a >= 67.5 && a < 112.5) return 'Soldan sağa';
  if (a >= 112.5 && a < 157.5) return 'Sol önden sağa';
  if (a >= 157.5 && a < 202.5) return 'Önden esiyor';
  if (a >= 202.5 && a < 247.5) return 'Sağ önden sola';
  if (a >= 247.5 && a < 292.5) return 'Sağdan sola';
  return 'Sağ arkadan sola';
}

export function scoreFromLocalHit(localX: number, localY: number): {
  score: number;
  isInnerX: boolean;
  isBullseye: boolean;
  missed: boolean;
} {
  const r = Math.hypot(localX, localY);
  if (r > TARGET_RADIUS + 0.012) {
    return { score: 0, isInnerX: false, isBullseye: false, missed: true };
  }
  const normalized = Math.min(0.9999, Math.max(0, r / TARGET_RADIUS));
  const ringIndex = Math.floor(normalized * 10); // 0..9
  const score = Math.max(1, 10 - ringIndex);
  const isBullseye = score === 10;
  const isInnerX = r <= TARGET_RADIUS * 0.05;
  return { score, isInnerX, isBullseye, missed: false };
}

export function simulateArrowFlight(params: BallisticParams): SimulationStepResult {
  const { aimYaw, aimPitch, initialSpeed, wind, weather, windCut, distance } = params;

  const cosPitch = Math.cos(aimPitch);
  let vx = Math.sin(aimYaw) * cosPitch * initialSpeed;
  let vy = Math.sin(aimPitch) * initialSpeed;
  let vz = -Math.cos(aimYaw) * cosPitch * initialSpeed;

  let x = RELEASE_ORIGIN.x;
  let y = RELEASE_ORIGIN.y;
  let z = RELEASE_ORIGIN.z;

  const targetZ = -distance;
  const dt = 1 / 120;
  const maxTime = 6.0;
  const dragCoeff = 0.0022 * weather.dragMultiplier;
  const windCoeff = 0.24 * (1 - Math.min(0.45, windCut));

  const points: SimulationStepResult['points'] = [{ x, y, z, vx, vy, vz, t: 0 }];

  let t = 0;
  let hitTargetPlane = false;
  let hitGround = false;
  let hitX = x;
  let hitY = y;
  let hitZ = z;

  while (t < maxTime) {
    const prevX = x;
    const prevY = y;
    const prevZ = z;

    // Gust modulation during flight (stormy weather fluctuates wind smoothly)
    const gustWave = 1 + Math.sin(t * 4.3 + distance * 0.1) * weather.gustiness;
    const wx = wind.vx * gustWave;
    const wz = wind.vz * gustWave;

    // Relative velocity against air mass
    const relVx = vx - wx;
    const relVy = vy;
    const relVz = vz - wz;
    const relSpeed = Math.hypot(relVx, relVy, relVz);

    // Aerodynamic drag + lateral/depth wind coupling
    const ax = -dragCoeff * relSpeed * relVx + windCoeff * wx;
    const ay = -GRAVITY - dragCoeff * relSpeed * relVy;
    const az = -dragCoeff * relSpeed * relVz + windCoeff * wz * 0.65;

    vx += ax * dt;
    vy += ay * dt;
    vz += az * dt;

    x += vx * dt;
    y += vy * dt;
    z += vz * dt;
    t += dt;

    // Check target plane crossing (z moves from > targetZ to <= targetZ)
    if (prevZ > targetZ && z <= targetZ) {
      const frac = (targetZ - prevZ) / (z - prevZ || -1e-6);
      hitX = prevX + (x - prevX) * frac;
      hitY = prevY + (y - prevY) * frac;
      hitZ = targetZ;
      t = t - dt + dt * frac;
      points.push({ x: hitX, y: hitY, z: hitZ, vx, vy, vz, t });

      // Check if arrow actually hits the circular board or passes through air outside it
      const localX = hitX;
      const localY = hitY - TARGET_CENTER_Y;
      const radial = Math.hypot(localX, localY);
      if (radial <= TARGET_RADIUS + 0.03) {
        hitTargetPlane = true;
        break;
      } else {
        // Missed the board: let it keep flying past target for 0.45s or until ground
        // We continue simulation so the player sees it fly past and stick in the turf behind!
        hitTargetPlane = false;
      }
    }

    if (y <= 0.03) {
      const frac = (0.03 - prevY) / (y - prevY || -1e-6);
      hitX = prevX + (x - prevX) * frac;
      hitY = 0.03;
      hitZ = prevZ + (z - prevZ) * frac;
      hitGround = true;
      points.push({ x: hitX, y: hitY, z: hitZ, vx, vy, vz, t });
      break;
    }

    // Stop if it flew well past target without hitting ground yet
    if (z <= targetZ - 14) {
      hitX = x;
      hitY = y;
      hitZ = z;
      points.push({ x, y, z, vx, vy, vz, t });
      break;
    }

    points.push({ x, y, z, vx, vy, vz, t });
  }

  if (hitTargetPlane) {
    const localX = hitX;
    const localY = hitY - TARGET_CENTER_Y;
    const scored = scoreFromLocalHit(localX, localY);
    return {
      points,
      hitTargetPlane: true,
      hitGround: false,
      hitX,
      hitY,
      hitZ,
      impactVel: { x: vx, y: vy, z: vz },
      flightTime: t,
      score: scored.score,
      isInnerX: scored.isInnerX,
      isBullseye: scored.isBullseye,
      missed: scored.missed,
    };
  }

  return {
    points,
    hitTargetPlane: false,
    hitGround,
    hitX,
    hitY,
    hitZ,
    impactVel: { x: vx, y: vy, z: vz },
    flightTime: t,
    score: 0,
    isInnerX: false,
    isBullseye: false,
    missed: true,
  };
}

/**
 * Solves the ideal (aimYaw, aimPitch) that lands on (desiredOffsetX, desiredOffsetY) on the target plane
 * under the exact simulation engine. Used both for sight zeroing and genuine physics-driven bot AI!
 */
export function solveAimForTarget(
  distance: number,
  initialSpeed: number,
  wind: WindState,
  weather: WeatherSpec,
  windCut: number,
  desiredOffsetX = 0,
  desiredOffsetY = 0,
  windAwareness = 1.0 // 0 = ignores wind completely, 1 = reads wind accurately
): { aimYaw: number; aimPitch: number } {
  const effectiveWind: WindState = {
    ...wind,
    vx: wind.vx * windAwareness,
    vz: wind.vz * windAwareness,
  };

  let yaw = Math.atan2(desiredOffsetX, distance);
  let pitch = Math.atan2(TARGET_CENTER_Y + desiredOffsetY - RELEASE_ORIGIN.y, distance) + distance * 0.0012;

  for (let iter = 0; iter < 12; iter++) {
    const sim = simulateArrowFlight({
      aimYaw: yaw,
      aimPitch: pitch,
      initialSpeed,
      wind: effectiveWind,
      weather,
      windCut,
      distance,
    });

    // Find point closest to targetZ
    const pt = sim.points[sim.points.length - 1];
    const targetZ = -distance;
    let evalX = pt.x;
    let evalY = pt.y;

    // Look for exact targetZ crossing in points if it passed targetZ
    for (let i = 1; i < sim.points.length; i++) {
      const a = sim.points[i - 1];
      const b = sim.points[i];
      if (a.z >= targetZ && b.z <= targetZ) {
        const f = (targetZ - a.z) / (b.z - a.z || -1e-6);
        evalX = a.x + (b.x - a.x) * f;
        evalY = a.y + (b.y - a.y) * f;
        break;
      }
    }

    const errX = desiredOffsetX - evalX;
    const errY = TARGET_CENTER_Y + desiredOffsetY - evalY;

    if (Math.hypot(errX, errY) < 0.005) break;

    yaw += Math.atan2(errX, distance) * 0.85;
    pitch += Math.atan2(errY, distance) * 0.85;
  }

  return { aimYaw: yaw, aimPitch: pitch };
}

/**
 * Generates a realistic bot shot using the exact same ballistic physics engine.
 */
export function computeBotShot(
  difficulty: BotDifficulty,
  distance: number,
  wind: WindState,
  weather: WeatherSpec
): { aimYaw: number; aimPitch: number; initialSpeed: number; drawPower: number } {
  const specs: Record<
    BotDifficulty,
    {
      speed: number;
      windAwareness: number;
      spreadMeters: number;
      powerJitter: number;
    }
  > = {
    easy: { speed: 58, windAwareness: 0.25, spreadMeters: 0.72, powerJitter: 0.14 },
    medium: { speed: 62, windAwareness: 0.58, spreadMeters: 0.36, powerJitter: 0.08 },
    hard: { speed: 66, windAwareness: 0.84, spreadMeters: 0.18, powerJitter: 0.04 },
    pro: { speed: 69, windAwareness: 0.95, spreadMeters: 0.085, powerJitter: 0.02 },
  };

  const cfg = specs[difficulty];
  const drawPower = Math.max(0.75, Math.min(1, 0.96 - Math.random() * cfg.powerJitter));
  const initialSpeed = cfg.speed * (0.45 + 0.55 * drawPower);

  // Gaussian-like spread around center
  const angle = Math.random() * Math.PI * 2;
  const radius = ((Math.random() + Math.random()) * 0.5) * cfg.spreadMeters;
  const desiredOffsetX = Math.cos(angle) * radius;
  const desiredOffsetY = Math.sin(angle) * radius;

  // Bot calculates its aim using its own imperfect wind awareness
  const solved = solveAimForTarget(
    distance,
    initialSpeed,
    wind,
    weather,
    0.1,
    desiredOffsetX,
    desiredOffsetY,
    cfg.windAwareness
  );

  return {
    aimYaw: solved.aimYaw,
    aimPitch: solved.aimPitch,
    initialSpeed,
    drawPower,
  };
}
