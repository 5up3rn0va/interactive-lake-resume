import { LANDMARKS, WORLD_HEIGHT, WORLD_WIDTH } from './worldConfig';
import {
  CausticPatch,
  KoiFish,
  LakeWorldData,
  LilyPad,
  PollenMote,
  ShoreTree,
} from './types';

function createRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generateLakeWorld(): LakeWorldData {
  const rng = createRng(20260418);

  // 1. Organic shoreline polygon around the outer edge of the lake
  const shorePoints: Array<{ x: number; y: number }> = [];
  const centerX = WORLD_WIDTH / 2;
  const centerY = WORLD_HEIGHT / 2;
  const rx = WORLD_WIDTH * 0.455;
  const ry = WORLD_HEIGHT * 0.445;
  const segments = 96;

  for (let i = 0; i < segments; i++) {
    const theta = (i / segments) * Math.PI * 2;
    const cove =
      Math.sin(theta * 3 + 0.4) * 58 +
      Math.cos(theta * 5 - 1.1) * 34 +
      Math.sin(theta * 9) * 16;
    const px = centerX + Math.cos(theta) * (rx + cove);
    const py = centerY + Math.sin(theta) * (ry + cove * 0.85);
    shorePoints.push({ x: px, y: py });
  }

  // 2. Overhanging lakeside tree canopies along and outside the shore
  const shoreTrees: ShoreTree[] = [];
  const treeTones = ['#28493A', '#315843', '#3E6B4B', '#234033', '#49734F'];
  for (let i = 0; i < shorePoints.length; i++) {
    const pt = shorePoints[i];
    const outAngle = Math.atan2(pt.y - centerY, pt.x - centerX);
    const layers = i % 2 === 0 ? 3 : 2;
    for (let l = 0; l < layers; l++) {
      const distOut = 28 + l * 65 + rng() * 48;
      const jitter = (rng() - 0.5) * 55;
      shoreTrees.push({
        x: pt.x + Math.cos(outAngle) * distOut + Math.cos(outAngle + 1.57) * jitter,
        y: pt.y + Math.sin(outAngle) * distOut + Math.sin(outAngle + 1.57) * jitter,
        radius: 46 + rng() * 52,
        tone: treeTones[Math.floor(rng() * treeTones.length)],
        swayPhase: rng() * Math.PI * 2,
      });
    }
  }

  // 3. Lily pad clusters around landmarks + serene open-water clusters
  const lilies: LilyPad[] = [];
  const padTones: Array<LilyPad['tone']> = ['sage', 'moss', 'emerald'];
  const lotusColors: Array<LilyPad['lotusColor']> = ['blush', 'ivory', 'coral'];

  // Landmark-adjacent glowing lily gardens
  for (const lm of LANDMARKS) {
    const count = lm.kind === 'archipelago' ? 18 : 11;
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 + (rng() - 0.5) * 0.45;
      const dist = 78 + rng() * 115;
      const lx = lm.x + Math.cos(angle) * dist;
      const ly = lm.y + Math.sin(angle) * dist;
      lilies.push({
        x: lx,
        y: ly,
        radius: 17 + rng() * 18,
        rotation: rng() * Math.PI * 2,
        notchAngle: rng() * Math.PI * 2,
        bobPhase: rng() * Math.PI * 2,
        tone: padTones[Math.floor(rng() * padTones.length)],
        hasLotus: rng() > 0.48,
        lotusColor: lotusColors[Math.floor(rng() * lotusColors.length)],
        lotusScale: 0.8 + rng() * 0.45,
        landmarkId: lm.id,
      });
    }
  }

  // Ambient scattered lily clusters across the lake
  for (let c = 0; c < 22; c++) {
    const cx = 360 + rng() * (WORLD_WIDTH - 720);
    const cy = 320 + rng() * (WORLD_HEIGHT - 640);
    // Keep clear of boat spawn path directly in front of Origin Dock
    const nearSpawn = Math.hypot(cx - 1600, cy - 1560) < 150;
    if (nearSpawn) continue;

    const clusterSize = 3 + Math.floor(rng() * 5);
    for (let k = 0; k < clusterSize; k++) {
      lilies.push({
        x: cx + (rng() - 0.5) * 110,
        y: cy + (rng() - 0.5) * 95,
        radius: 14 + rng() * 16,
        rotation: rng() * Math.PI * 2,
        notchAngle: rng() * Math.PI * 2,
        bobPhase: rng() * Math.PI * 2,
        tone: padTones[Math.floor(rng() * padTones.length)],
        hasLotus: rng() > 0.65,
        lotusColor: lotusColors[Math.floor(rng() * lotusColors.length)],
        lotusScale: 0.75 + rng() * 0.35,
      });
    }
  }

  // 4. Underwater Koi fish
  const koi: KoiFish[] = [];
  const variants: Array<KoiFish['variant']> = ['kohaku', 'yamabuki', 'asagi'];
  for (let i = 0; i < 16; i++) {
    koi.push({
      x: 420 + rng() * (WORLD_WIDTH - 840),
      y: 360 + rng() * (WORLD_HEIGHT - 720),
      angle: rng() * Math.PI * 2,
      baseSpeed: 24 + rng() * 20,
      turnOffset: (rng() - 0.5) * 0.45,
      turnPhase: rng() * Math.PI * 2,
      length: 34 + rng() * 18,
      swimPhase: rng() * Math.PI * 2,
      variant: variants[i % variants.length],
    });
  }

  // 5. Floating pollen / sunlit breeze motes
  const motes: PollenMote[] = [];
  for (let i = 0; i < 85; i++) {
    motes.push({
      x: rng() * WORLD_WIDTH,
      y: rng() * WORLD_HEIGHT,
      vx: 6 + rng() * 10,
      vy: -3 + (rng() - 0.5) * 8,
      size: 1.4 + rng() * 2.2,
      alphaPhase: rng() * Math.PI * 2,
    });
  }

  // 6. Soft sunlit water caustics
  const caustics: CausticPatch[] = [];
  for (let i = 0; i < 42; i++) {
    caustics.push({
      x: 240 + rng() * (WORLD_WIDTH - 480),
      y: 220 + rng() * (WORLD_HEIGHT - 440),
      rx: 80 + rng() * 130,
      ry: 40 + rng() * 70,
      rotation: rng() * Math.PI,
      phase: rng() * Math.PI * 2,
    });
  }

  return {
    lilies,
    koi,
    motes,
    shoreTrees,
    caustics,
    shorePoints,
  };
}

export function isInsideLake(x: number, y: number): { inside: boolean; pushX: number; pushY: number } {
  const cx = WORLD_WIDTH / 2;
  const cy = WORLD_HEIGHT / 2;
  const rx = WORLD_WIDTH * 0.42;
  const ry = WORLD_HEIGHT * 0.41;
  const dx = (x - cx) / rx;
  const dy = (y - cy) / ry;
  const distSq = dx * dx + dy * dy;

  if (distSq <= 1) {
    return { inside: true, pushX: 0, pushY: 0 };
  }

  const dist = Math.sqrt(distSq);
  const clampedX = cx + (dx / dist) * rx;
  const clampedY = cy + (dy / dist) * ry;
  return {
    inside: false,
    pushX: clampedX - x,
    pushY: clampedY - y,
  };
}
