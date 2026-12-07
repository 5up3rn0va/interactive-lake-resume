import { LandmarkId } from '../data/resumeData';
import { DragonflyCritter, FireflyCritter, LakeTimeView, RippleRing } from './types';
import { LANDMARKS, LandmarkNode } from './worldConfig';

export interface CritterSystemState {
  dragonflies: DragonflyCritter[];
  fireflies: FireflyCritter[];
  lastViewMode: LakeTimeView;
  spawnTimer: number;
  rippleTimer: number;
  nextId: number;
}

const MAX_DRAGONFLIES = 9;
const MAX_FIREFLIES = 16;
const MAX_RIPPLES = 48;
const DRAGONFLY_HUES: Array<DragonflyCritter['hue']> = ['azure', 'emerald', 'amber'];
const FIREFLY_HUES: Array<FireflyCritter['hue']> = ['gold', 'amber', 'lime'];

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}

function pickLandmarkForSpawn(
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
): LandmarkNode {
  const visible = LANDMARKS.filter(
    (lm) =>
      lm.x >= camX - 280 &&
      lm.x <= camX + vpW + 280 &&
      lm.y >= camY - 280 &&
      lm.y <= camY + vpH + 280,
  );

  // Bias toward landmarks near or inside the player's current view so life is noticeable
  if (visible.length > 0 && Math.random() < 0.72) {
    return visible[Math.floor(Math.random() * visible.length)];
  }
  return LANDMARKS[Math.floor(Math.random() * LANDMARKS.length)];
}

function randomPointAroundLandmark(lm: LandmarkNode, minR: number, maxR: number): { x: number; y: number } {
  const angle = Math.random() * Math.PI * 2;
  const dist = randRange(minR, maxR);
  return {
    x: lm.x + Math.cos(angle) * dist,
    y: lm.y + Math.sin(angle) * dist,
  };
}

function spawnDragonflyAtLandmark(state: CritterSystemState, lm: LandmarkNode): DragonflyCritter {
  const start = randomPointAroundLandmark(lm, 85, 225);
  const nextStop = randomPointAroundLandmark(lm, 70, 210);
  const angle = Math.atan2(nextStop.y - start.y, nextStop.x - start.x);

  const critter: DragonflyCritter = {
    id: state.nextId++,
    landmarkId: lm.id,
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    angle,
    targetX: nextStop.x,
    targetY: nextStop.y,
    wingPhase: Math.random() * Math.PI * 2,
    hoverTimer: randRange(0.5, 1.4),
    age: 0,
    maxAge: randRange(9, 16),
    scale: randRange(0.85, 1.18),
    hue: DRAGONFLY_HUES[Math.floor(Math.random() * DRAGONFLY_HUES.length)],
    didSkimRipple: false,
  };

  state.dragonflies.push(critter);
  return critter;
}

function spawnFireflyAtLandmark(state: CritterSystemState, lm: LandmarkNode): FireflyCritter {
  const start = randomPointAroundLandmark(lm, 65, 240);
  const critter: FireflyCritter = {
    id: state.nextId++,
    landmarkId: lm.id,
    x: start.x,
    y: start.y,
    vx: 0,
    vy: 0,
    wanderAngle: Math.random() * Math.PI * 2,
    pulsePhase: Math.random() * Math.PI * 2,
    pulseSpeed: randRange(1.7, 2.9),
    age: 0,
    maxAge: randRange(10, 18),
    size: randRange(2.1, 3.3),
    hue: FIREFLY_HUES[Math.floor(Math.random() * FIREFLY_HUES.length)],
  };

  state.fireflies.push(critter);
  return critter;
}

function seedActiveCritters(
  state: CritterSystemState,
  viewMode: LakeTimeView,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
): void {
  if (viewMode === 'day') {
    state.fireflies = [];
    for (let i = 0; i < 4; i++) {
      const lm = pickLandmarkForSpawn(camX, camY, vpW, vpH);
      const df = spawnDragonflyAtLandmark(state, lm);
      df.age = randRange(0.6, 2.4);
    }
  } else {
    state.dragonflies = [];
    for (let i = 0; i < 8; i++) {
      const lm = pickLandmarkForSpawn(camX, camY, vpW, vpH);
      const ff = spawnFireflyAtLandmark(state, lm);
      ff.age = randRange(0.6, 2.8);
    }
  }
}

function spawnSurfaceRippleNearLandmark(ripples: RippleRing[], lm: LandmarkNode): void {
  if (ripples.length >= MAX_RIPPLES) return;

  const pt = randomPointAroundLandmark(lm, 75, 230);
  const maxRadius = randRange(24, 42);
  const isWarmHighlight = Math.random() < 0.35;

  ripples.push({
    x: pt.x,
    y: pt.y,
    radius: 3,
    maxRadius,
    alpha: 0.36,
    color: isWarmHighlight ? 'rgba(246, 240, 212, {A})' : 'rgba(210, 244, 238, {A})',
    lineWidth: randRange(1.0, 1.45),
    expandSpeed: randRange(20, 29),
    maxAlpha: randRange(0.32, 0.42),
  });

  // Occasional secondary concentric ring like a rising bubble or water strider step
  if (Math.random() < 0.45 && ripples.length < MAX_RIPPLES) {
    ripples.push({
      x: pt.x,
      y: pt.y,
      radius: 0.5,
      maxRadius: maxRadius * 0.68,
      alpha: 0.28,
      color: 'rgba(218, 245, 240, {A})',
      lineWidth: 1.0,
      expandSpeed: randRange(16, 23),
      maxAlpha: 0.28,
    });
  }
}

export function createCritterSystem(initialViewMode: LakeTimeView = 'day'): CritterSystemState {
  const state: CritterSystemState = {
    dragonflies: [],
    fireflies: [],
    lastViewMode: initialViewMode,
    spawnTimer: 1.4,
    rippleTimer: 0.9,
    nextId: 1,
  };

  if (initialViewMode === 'day') {
    const initialIds: LandmarkId[] = ['about', 'about', 'skills', 'projects'];
    for (const id of initialIds) {
      const lm = LANDMARKS.find((item) => item.id === id);
      if (lm) {
        const df = spawnDragonflyAtLandmark(state, lm);
        df.age = randRange(0.8, 3.0);
      }
    }
  } else {
    const initialIds: LandmarkId[] = ['about', 'about', 'about', 'skills', 'projects', 'education'];
    for (const id of initialIds) {
      const lm = LANDMARKS.find((item) => item.id === id);
      if (lm) {
        const ff = spawnFireflyAtLandmark(state, lm);
        ff.age = randRange(0.8, 3.0);
      }
    }
  }

  return state;
}

export function updateCritterSystem(
  state: CritterSystemState,
  dt: number,
  viewMode: LakeTimeView,
  ripples: RippleRing[],
  boatX: number,
  boatY: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
): void {
  // Switch cleanly between daytime dragonflies and evening fireflies when viewMode changes
  if (state.lastViewMode !== viewMode) {
    state.lastViewMode = viewMode;
    state.spawnTimer = 0.8;
    seedActiveCritters(state, viewMode, camX, camY, vpW, vpH);
  }

  // 1. Periodic critter spawning near landmark regions (dragonflies by day, fireflies by evening)
  state.spawnTimer -= dt;
  if (state.spawnTimer <= 0) {
    if (viewMode === 'day') {
      state.spawnTimer = randRange(1.8, 3.4);
      if (state.dragonflies.length < MAX_DRAGONFLIES) {
        const lm = pickLandmarkForSpawn(camX, camY, vpW, vpH);
        spawnDragonflyAtLandmark(state, lm);
      }
    } else {
      state.spawnTimer = randRange(0.9, 2.0);
      if (state.fireflies.length < MAX_FIREFLIES) {
        const lm = pickLandmarkForSpawn(camX, camY, vpW, vpH);
        spawnFireflyAtLandmark(state, lm);
      }
    }
  }

  // 2. Periodic gentle water-surface ripples near landmark regions
  state.rippleTimer -= dt;
  if (state.rippleTimer <= 0) {
    state.rippleTimer = randRange(1.1, 2.3);
    const lm = pickLandmarkForSpawn(camX, camY, vpW, vpH);
    spawnSurfaceRippleNearLandmark(ripples, lm);
  }

  // 3. Advance daytime dragonflies (hover -> dart -> skim water -> hover)
  for (let i = state.dragonflies.length - 1; i >= 0; i--) {
    const d = state.dragonflies[i];
    d.age += dt;
    if (d.age >= d.maxAge) {
      state.dragonflies.splice(i, 1);
      continue;
    }

    const home = LANDMARKS.find((lm) => lm.id === d.landmarkId) ?? LANDMARKS[0];

    const speed = Math.hypot(d.vx, d.vy);
    d.wingPhase += (44 + speed * 0.25) * dt;

    // Gentle shyness: if rowboat glides very close, dart to a new spot around the landmark
    const distToBoat = Math.hypot(d.x - boatX, d.y - boatY);
    if (distToBoat < 68 && d.hoverTimer > 0) {
      d.hoverTimer = 0;
      const escape = randomPointAroundLandmark(home, 110, 235);
      d.targetX = escape.x;
      d.targetY = escape.y;
    }

    if (d.hoverTimer > 0) {
      d.hoverTimer -= dt;
      d.vx *= Math.exp(-7.5 * dt);
      d.vy *= Math.exp(-7.5 * dt);
      d.x += d.vx * dt + Math.sin(d.age * 3.1 + d.id) * 6 * dt;
      d.y += d.vy * dt + Math.cos(d.age * 2.6 + d.id) * 6 * dt;

      if (!d.didSkimRipple && d.hoverTimer < 0.25 && Math.random() < 0.45 && ripples.length < MAX_RIPPLES) {
        d.didSkimRipple = true;
        ripples.push({
          x: d.x,
          y: d.y,
          radius: 2,
          maxRadius: randRange(20, 30),
          alpha: 0.34,
          color: 'rgba(232, 248, 242, {A})',
          lineWidth: 1.05,
          expandSpeed: 24,
          maxAlpha: 0.34,
        });
      }
    } else {
      const dx = d.targetX - d.x;
      const dy = d.targetY - d.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 16) {
        d.hoverTimer = randRange(1.0, 2.4);
        d.didSkimRipple = false;
        const nextStop = randomPointAroundLandmark(home, 65, 225);
        d.targetX = nextStop.x;
        d.targetY = nextStop.y;
      } else {
        const desiredAngle = Math.atan2(dy, dx);
        const angleDiff = normalizeAngle(desiredAngle - d.angle);
        d.angle = normalizeAngle(d.angle + angleDiff * Math.min(1, dt * 8.5));

        const targetSpeed = Math.min(135, Math.max(55, dist * 1.45));
        const accel = 420;
        d.vx += (Math.cos(d.angle) * targetSpeed - d.vx) * Math.min(1, dt * (accel / 100));
        d.vy += (Math.sin(d.angle) * targetSpeed - d.vy) * Math.min(1, dt * (accel / 100));
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
    }
  }

  // 4. Advance evening fireflies (lazy meandering drift & bioluminescent pulsing)
  for (let i = state.fireflies.length - 1; i >= 0; i--) {
    const f = state.fireflies[i];
    f.age += dt;
    if (f.age >= f.maxAge) {
      state.fireflies.splice(i, 1);
      continue;
    }

    const home = LANDMARKS.find((lm) => lm.id === f.landmarkId) ?? LANDMARKS[0];
    f.pulsePhase += f.pulseSpeed * dt;

    // Gentle meandering curve around landmark perimeter
    f.wanderAngle += (Math.sin(f.age * 1.4 + f.id) * 1.3 + (Math.random() - 0.5) * 1.2) * dt;

    // Soft pull back toward home landmark if drifting too far
    const dxHome = home.x - f.x;
    const dyHome = home.y - f.y;
    const distHome = Math.hypot(dxHome, dyHome);
    if (distHome > 250) {
      const homeAngle = Math.atan2(dyHome, dxHome);
      const diff = normalizeAngle(homeAngle - f.wanderAngle);
      f.wanderAngle = normalizeAngle(f.wanderAngle + diff * Math.min(1, dt * 2.4));
    }

    // Gentle drift away from passing boat
    const dxBoat = f.x - boatX;
    const dyBoat = f.y - boatY;
    const distBoat = Math.hypot(dxBoat, dyBoat);
    if (distBoat < 72 && distBoat > 1) {
      const awayAngle = Math.atan2(dyBoat, dxBoat);
      const diff = normalizeAngle(awayAngle - f.wanderAngle);
      f.wanderAngle = normalizeAngle(f.wanderAngle + diff * Math.min(1, dt * 5.0));
    }

    const cruiseSpeed = 16 + Math.sin(f.age * 0.9 + f.id) * 6;
    const targetVx = Math.cos(f.wanderAngle) * cruiseSpeed;
    const targetVy = Math.sin(f.wanderAngle) * cruiseSpeed;

    f.vx += (targetVx - f.vx) * Math.min(1, dt * 3.0);
    f.vy += (targetVy - f.vy) * Math.min(1, dt * 3.0);
    f.x += f.vx * dt;
    f.y += f.vy * dt;
  }
}
