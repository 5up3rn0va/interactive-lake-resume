import { LandmarkId } from '../data/resumeData';
import { LANDMARKS, LandmarkNode, WORLD_HEIGHT, WORLD_WIDTH } from './worldConfig';
import {
  BoatState,
  DragonflyCritter,
  FireflyCritter,
  KoiFish,
  LakeTimeView,
  LakeWorldData,
  LilyPad,
  RippleRing,
  TargetWaypoint,
  WakePoint,
} from './types';

export interface RenderContextState {
  time: number;
  cameraX: number;
  cameraY: number;
  viewportW: number;
  viewportH: number;
  boat: BoatState;
  waypoint: TargetWaypoint | null;
  wakes: WakePoint[];
  ripples: RippleRing[];
  dragonflies: DragonflyCritter[];
  fireflies: FireflyCritter[];
  world: LakeWorldData;
  illuminations: Record<LandmarkId, number>;
  activeLandmarkId: LandmarkId | null;
  visitedIds: Set<LandmarkId>;
  viewMode: LakeTimeView;
}

const PAD_PALETTE: Record<LilyPad['tone'], { fill: string; edge: string; vein: string }> = {
  sage: { fill: '#578A62', edge: '#3A6345', vein: 'rgba(182, 222, 179, 0.25)' },
  moss: { fill: '#487654', edge: '#2F533A', vein: 'rgba(164, 208, 166, 0.22)' },
  emerald: { fill: '#64986B', edge: '#416B48', vein: 'rgba(202, 234, 195, 0.26)' },
};

const LOTUS_PALETTE: Record<LilyPad['lotusColor'], { outer: string; inner: string }> = {
  blush: { outer: '#F3B4C2', inner: '#FCE6EB' },
  ivory: { outer: '#F5EFE2', inner: '#FFFDF8' },
  coral: { outer: '#EB97A6', inner: '#FAD8DE' },
};

export function renderLakeScene(ctx: CanvasRenderingContext2D, state: RenderContextState): void {
  const { viewportW, viewportH, cameraX, cameraY, time, world, viewMode } = state;
  const isDay = viewMode === 'day';

  // 1. Lake water base gradient (sunlit cerulean-teal in day, deep serene teal in evening)
  const bgGrad = ctx.createLinearGradient(0, 0, viewportW, viewportH);
  if (isDay) {
    bgGrad.addColorStop(0, '#2A848F');
    bgGrad.addColorStop(0.5, '#37999E');
    bgGrad.addColorStop(1, '#257B85');
  } else {
    bgGrad.addColorStop(0, '#0D333B');
    bgGrad.addColorStop(0.5, '#13464E');
    bgGrad.addColorStop(1, '#103B42');
  }
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, viewportW, viewportH);

  ctx.save();
  ctx.translate(-cameraX, -cameraY);

  // 2. Subtle depth contour & shoreline bank outside the lake polygon
  drawShorelineAndShallows(ctx, world, cameraX, cameraY, viewportW, viewportH, isDay);

  // 3. Gentle sunlit caustics & sparkles shimmering across visible water
  drawWaterCaustics(ctx, world, time, cameraX, cameraY, viewportW, viewportH, isDay);

  // 4. Underwater koi fish (semi-transparent beneath water surface)
  drawKoiSchool(ctx, world.koi, time, cameraX, cameraY, viewportW, viewportH, isDay);

  // 5. Boat V-shaped wake & expanding ripples
  drawWakeAndRipples(ctx, state.wakes, state.ripples, state.waypoint, time);

  // 6. Lily pads & lotus blossoms (glowing gently near illuminated landmarks)
  drawLilyPads(
    ctx,
    world.lilies,
    time,
    state.illuminations,
    cameraX,
    cameraY,
    viewportW,
    viewportH,
  );

  // 7. Landmarks (docks, pavilion, wharf, lantern islands, workshop raft, lighthouse)
  for (const lm of LANDMARKS) {
    if (
      lm.x < cameraX - 360 ||
      lm.x > cameraX + viewportW + 360 ||
      lm.y < cameraY - 360 ||
      lm.y > cameraY + viewportH + 360
    ) {
      continue;
    }
    const glow = state.illuminations[lm.id] ?? 0;
    const isVisited = state.visitedIds.has(lm.id);
    drawLandmark(ctx, lm, time, glow, isVisited, state.activeLandmarkId === lm.id);
  }

  // 8. Hero wooden rowboat & passenger
  drawRowboatAndPassenger(ctx, state.boat, time);

  // 8b. Skimming dragonflies by day, glowing fireflies by evening
  if (isDay) {
    drawDragonflies(ctx, state.dragonflies, time, cameraX, cameraY, viewportW, viewportH, isDay);
  } else {
    drawFireflies(ctx, state.fireflies, time, cameraX, cameraY, viewportW, viewportH);
  }

  // 9. Overhanging lakeside tree canopies & drifting golden pollen motes
  drawShoreTrees(ctx, world.shoreTrees, time, cameraX, cameraY, viewportW, viewportH, isDay);
  drawPollenMotes(ctx, world.motes, time, cameraX, cameraY, viewportW, viewportH);

  ctx.restore();

  // 10. Atmospheric daylight sunbeam or evening framing vignette
  if (isDay) {
    const sunGlow = ctx.createRadialGradient(
      viewportW * 0.18,
      viewportH * 0.14,
      20,
      viewportW * 0.25,
      viewportH * 0.2,
      Math.max(viewportW, viewportH) * 0.85,
    );
    sunGlow.addColorStop(0, 'rgba(255, 250, 224, 0.16)');
    sunGlow.addColorStop(0.55, 'rgba(244, 250, 232, 0.04)');
    sunGlow.addColorStop(1, 'rgba(14, 54, 60, 0.12)');
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 0, viewportW, viewportH);
  } else {
    const vignette = ctx.createRadialGradient(
      viewportW * 0.5,
      viewportH * 0.48,
      Math.min(viewportW, viewportH) * 0.34,
      viewportW * 0.5,
      viewportH * 0.5,
      Math.max(viewportW, viewportH) * 0.78,
    );
    vignette.addColorStop(0, 'rgba(255, 248, 224, 0.03)');
    vignette.addColorStop(0.7, 'rgba(8, 26, 30, 0)');
    vignette.addColorStop(1, 'rgba(6, 20, 24, 0.36)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, viewportW, viewportH);
  }
}

function drawShorelineAndShallows(
  ctx: CanvasRenderingContext2D,
  world: LakeWorldData,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
  isDay: boolean,
): void {
  const pts = world.shorePoints;
  if (pts.length === 0) return;

  // Outer mossy meadow backdrop outside the lake
  ctx.save();
  ctx.fillStyle = isDay ? '#3B6E4B' : '#1E392E';
  ctx.beginPath();
  ctx.rect(camX - 100, camY - 100, vpW + 200, vpH + 200);

  // Carve inner lake opening using even-odd fill
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const midX = (prev.x + curr.x) * 0.5;
    const midY = (prev.y + curr.y) * 0.5;
    ctx.quadraticCurveTo(prev.x, prev.y, midX, midY);
  }
  ctx.closePath();
  ctx.fill('evenodd');

  // Soft sandy-teal shallow water rim hugging the shoreline
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) {
    const prev = pts[i - 1];
    const curr = pts[i];
    ctx.quadraticCurveTo(prev.x, prev.y, (prev.x + curr.x) * 0.5, (prev.y + curr.y) * 0.5);
  }
  ctx.closePath();
  ctx.lineWidth = 68;
  ctx.strokeStyle = isDay ? 'rgba(116, 198, 184, 0.36)' : 'rgba(72, 134, 126, 0.24)';
  ctx.stroke();

  ctx.lineWidth = 18;
  ctx.strokeStyle = isDay ? 'rgba(182, 206, 148, 0.45)' : 'rgba(138, 166, 126, 0.32)';
  ctx.stroke();
  ctx.restore();
}

function drawWaterCaustics(
  ctx: CanvasRenderingContext2D,
  world: LakeWorldData,
  time: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
  isDay: boolean,
): void {
  ctx.save();
  for (let idx = 0; idx < world.caustics.length; idx++) {
    const c = world.caustics[idx];
    const driftX = c.x + Math.sin(time * 0.28 + c.phase) * 28;
    const driftY = c.y + Math.cos(time * 0.22 + c.phase) * 18;
    if (
      driftX < camX - 240 ||
      driftX > camX + vpW + 240 ||
      driftY < camY - 240 ||
      driftY > camY + vpH + 240
    ) {
      continue;
    }

    const basePulse = isDay ? 0.11 : 0.045;
    const pulse = basePulse + Math.sin(time * 0.9 + c.phase) * (isDay ? 0.045 : 0.025);
    ctx.save();
    ctx.translate(driftX, driftY);
    ctx.rotate(c.rotation + Math.sin(time * 0.15 + c.phase) * 0.12);
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, c.rx);
    grad.addColorStop(0, isDay ? `rgba(224, 252, 245, ${pulse})` : `rgba(176, 236, 224, ${pulse})`);
    grad.addColorStop(0.6, isDay ? `rgba(182, 240, 230, ${pulse * 0.45})` : `rgba(140, 212, 202, ${pulse * 0.45})`);
    grad.addColorStop(1, 'rgba(140, 212, 202, 0)');
    ctx.fillStyle = grad;
    ctx.scale(1, c.ry / c.rx);
    ctx.beginPath();
    ctx.arc(0, 0, c.rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Subtle sunlit water sparkle glints in daytime view
    if (isDay && idx % 2 === 0) {
      const glint = Math.max(0, Math.sin(time * 2.2 + c.phase * 1.7));
      if (glint > 0.35) {
        const gAlpha = (glint - 0.35) * 0.55;
        ctx.fillStyle = `rgba(255, 253, 236, ${gAlpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(driftX + 18, driftY - 10, 2.2 + glint * 1.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  ctx.restore();
}

function drawKoiSchool(
  ctx: CanvasRenderingContext2D,
  koiList: KoiFish[],
  time: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
  isDay: boolean,
): void {
  for (const k of koiList) {
    if (
      k.x < camX - 100 ||
      k.x > camX + vpW + 100 ||
      k.y < camY - 100 ||
      k.y > camY + vpH + 100
    ) {
      continue;
    }

    ctx.save();
    // Koi swim gracefully beneath the surface -> clearer in sunlit daytime water
    ctx.globalAlpha = isDay ? 0.72 : 0.56;

    const segCount = 7;
    const segStep = k.length / segCount;

    // Soft shadow beneath koi
    ctx.fillStyle = 'rgba(5, 22, 26, 0.25)';
    ctx.beginPath();
    ctx.ellipse(
      k.x + 5,
      k.y + 6,
      k.length * 0.48,
      k.length * 0.18,
      k.angle,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    const bodyColor =
      k.variant === 'kohaku'
        ? '#E8734A'
        : k.variant === 'yamabuki'
          ? '#E9B958'
          : '#98C4CA';
    const accentColor =
      k.variant === 'kohaku'
        ? '#FAF4EA'
        : k.variant === 'yamabuki'
          ? '#FBE29D'
          : '#E0EFEF';

    // Draw undulating fish segments from tail to head
    for (let s = segCount - 1; s >= 0; s--) {
      const t = s / (segCount - 1); // 0 = head, 1 = tail
      const wave = Math.sin(time * 5.2 + k.swimPhase - s * 0.62) * (1.2 + t * 5.2);
      const sx = k.x - Math.cos(k.angle) * (s * segStep) - Math.sin(k.angle) * wave;
      const sy = k.y - Math.sin(k.angle) * (s * segStep) + Math.cos(k.angle) * wave;
      const radius = k.length * 0.16 * (1 - t * 0.72) + (s === 1 ? 1.5 : 0);

      // Pectoral fins near segment 1
      if (s === 1) {
        ctx.fillStyle = 'rgba(255, 245, 230, 0.45)';
        ctx.beginPath();
        ctx.ellipse(
          sx - Math.sin(k.angle) * radius * 1.45,
          sy + Math.cos(k.angle) * radius * 1.45,
          radius * 1.1,
          radius * 0.45,
          k.angle + 0.7,
          0,
          Math.PI * 2,
        );
        ctx.ellipse(
          sx + Math.sin(k.angle) * radius * 1.45,
          sy - Math.cos(k.angle) * radius * 1.45,
          radius * 1.1,
          radius * 0.45,
          k.angle - 0.7,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      // Tail fin fan at last segment
      if (s === segCount - 1) {
        ctx.fillStyle = accentColor;
        ctx.beginPath();
        ctx.ellipse(
          sx - Math.cos(k.angle) * 5,
          sy - Math.sin(k.angle) * 5,
          6.5,
          2.6,
          k.angle + Math.sin(time * 5.2 + k.swimPhase) * 0.35,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      }

      ctx.fillStyle = s % 3 === 1 ? accentColor : bodyColor;
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(1.5, radius), 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawWakeAndRipples(
  ctx: CanvasRenderingContext2D,
  wakes: WakePoint[],
  ripples: RippleRing[],
  waypoint: TargetWaypoint | null,
  time: number,
): void {
  // V-shaped boat wake lines + soft foam trail
  if (wakes.length > 1) {
    ctx.save();
    for (let i = 1; i < wakes.length; i++) {
      const w0 = wakes[i - 1];
      const w1 = wakes[i];
      const life = 1 - w1.age / w1.maxAge;
      if (life <= 0) continue;

      const spread0 = 8 + w0.age * 24;
      const spread1 = 8 + w1.age * 24;

      const nx0 = -Math.sin(w0.angle);
      const ny0 = Math.cos(w0.angle);
      const nx1 = -Math.sin(w1.angle);
      const ny1 = Math.cos(w1.angle);

      const alpha = Math.pow(life, 1.4) * 0.36 * Math.min(1, w1.speedRatio + 0.15);
      ctx.strokeStyle = `rgba(218, 245, 240, ${alpha})`;
      ctx.lineWidth = 1.6 + life * 1.4;
      ctx.lineCap = 'round';

      // Left V-wake arm
      ctx.beginPath();
      ctx.moveTo(w0.x + nx0 * spread0, w0.y + ny0 * spread0);
      ctx.lineTo(w1.x + nx1 * spread1, w1.y + ny1 * spread1);
      ctx.stroke();

      // Right V-wake arm
      ctx.beginPath();
      ctx.moveTo(w0.x - nx0 * spread0, w0.y - ny0 * spread0);
      ctx.lineTo(w1.x - nx1 * spread1, w1.y - ny1 * spread1);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Concentric ripples (stern ripples, oar dips, click-to-sail)
  ctx.save();
  for (const r of ripples) {
    if (r.alpha <= 0.01) continue;
    ctx.strokeStyle = r.color.replace('{A}', r.alpha.toFixed(3));
    ctx.lineWidth = r.lineWidth;
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Active click-to-sail destination marker
  if (waypoint) {
    const pulse = 0.65 + Math.sin(time * 4.5) * 0.35;
    ctx.save();
    ctx.strokeStyle = `rgba(248, 232, 186, ${0.55 * pulse})`;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(waypoint.x, waypoint.y, 11 + Math.sin(time * 4.5) * 3, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 246, 214, 0.85)';
    ctx.beginPath();
    ctx.arc(waypoint.x, waypoint.y, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawLilyPads(
  ctx: CanvasRenderingContext2D,
  lilies: LilyPad[],
  time: number,
  illuminations: Record<LandmarkId, number>,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
): void {
  for (const pad of lilies) {
    const bx = pad.x + Math.sin(time * 0.7 + pad.bobPhase) * 2.2;
    const by = pad.y + Math.cos(time * 0.6 + pad.bobPhase) * 1.8;

    if (
      bx < camX - 60 ||
      bx > camX + vpW + 60 ||
      by < camY - 60 ||
      by > camY + vpH + 60
    ) {
      continue;
    }

    const palette = PAD_PALETTE[pad.tone];
    const glow = pad.landmarkId ? (illuminations[pad.landmarkId] ?? 0) : 0;

    ctx.save();
    ctx.translate(bx, by);
    ctx.rotate(pad.rotation + Math.sin(time * 0.4 + pad.bobPhase) * 0.05);

    // Subtle underwater shadow beneath lily pad
    ctx.fillStyle = 'rgba(5, 20, 24, 0.34)';
    ctx.beginPath();
    ctx.arc(4, 5, pad.radius, pad.notchAngle + 0.24, pad.notchAngle + Math.PI * 2 - 0.24);
    ctx.lineTo(4, 5);
    ctx.closePath();
    ctx.fill();

    // Soft proximity luminescence around landmark lilies
    if (glow > 0.04) {
      const aura = ctx.createRadialGradient(0, 0, pad.radius * 0.4, 0, 0, pad.radius * 1.8);
      aura.addColorStop(0, `rgba(255, 232, 168, ${0.26 * glow})`);
      aura.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.fillStyle = aura;
      ctx.beginPath();
      ctx.arc(0, 0, pad.radius * 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Main lily pad leaf
    ctx.fillStyle = palette.fill;
    ctx.strokeStyle = palette.edge;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, pad.radius, pad.notchAngle + 0.22, pad.notchAngle + Math.PI * 2 - 0.22);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Delicate radial leaf veins
    ctx.strokeStyle = palette.vein;
    ctx.lineWidth = 1;
    for (let v = 0; v < 5; v++) {
      const va = pad.notchAngle + 0.7 + v * 1.05;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(va) * pad.radius * 0.76, Math.sin(va) * pad.radius * 0.76);
      ctx.stroke();
    }

    // Optional blooming lotus flower
    if (pad.hasLotus) {
      drawLotusBlossom(ctx, pad.lotusColor, pad.lotusScale, glow, time + pad.bobPhase);
    }

    ctx.restore();
  }
}

function drawLotusBlossom(
  ctx: CanvasRenderingContext2D,
  color: LilyPad['lotusColor'],
  scale: number,
  glow: number,
  phase: number,
): void {
  const pal = LOTUS_PALETTE[color];
  const r = 9.5 * scale;
  const open = 1 + Math.sin(phase * 0.8) * 0.04;

  ctx.save();
  ctx.scale(open, open);

  // Outer petals (8)
  ctx.fillStyle = pal.outer;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 0.56, 0, r * 0.55, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Inner petals (6)
  ctx.fillStyle = pal.inner;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    ctx.save();
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(r * 0.34, 0, r * 0.38, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Warm golden stamen center
  ctx.fillStyle = glow > 0.2 ? '#FFE08A' : '#F2C063';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawLandmark(
  ctx: CanvasRenderingContext2D,
  lm: LandmarkNode,
  time: number,
  glow: number,
  isVisited: boolean,
  isActive: boolean,
): void {
  ctx.save();
  ctx.translate(lm.x, lm.y);

  // Calm interactive ring on water surface
  const baseAuraRadius = lm.triggerRadius * (0.72 + glow * 0.2);
  const aura = ctx.createRadialGradient(0, 0, 24, 0, 0, baseAuraRadius);
  aura.addColorStop(0, `rgba(255, 226, 158, ${0.14 + glow * 0.26})`);
  aura.addColorStop(0.65, `rgba(180, 232, 218, ${0.06 + glow * 0.1})`);
  aura.addColorStop(1, 'rgba(180, 232, 218, 0)');
  ctx.fillStyle = aura;
  ctx.beginPath();
  ctx.arc(0, 0, baseAuraRadius, 0, Math.PI * 2);
  ctx.fill();

  // Gentle water ripple ring around landmark
  const ringPulse = (Math.sin(time * 1.4 + lm.x * 0.01) + 1) * 0.5;
  ctx.strokeStyle = isActive
    ? 'rgba(255, 230, 165, 0.45)'
    : `rgba(216, 240, 232, ${0.12 + ringPulse * 0.1})`;
  ctx.lineWidth = isActive ? 2 : 1.2;
  ctx.setLineDash([7, 9]);
  ctx.beginPath();
  ctx.arc(0, 0, 108 + glow * 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  switch (lm.kind) {
    case 'dock':
      drawOriginDock(ctx, time, glow);
      break;
    case 'pavilion':
      drawScholarPavilion(ctx, time, glow);
      break;
    case 'pier':
      drawTimberWharf(ctx, time, glow);
      break;
    case 'archipelago':
      drawLanternArchipelago(ctx, time, glow);
      break;
    case 'workshop':
      drawBotanicalWorkshop(ctx, time, glow);
      break;
    case 'lighthouse':
      drawLighthouseIslet(ctx, time, glow);
      break;
  }

  // Floating subtle landmark nameplate below structure
  drawLandmarkLabel(ctx, lm, glow, isVisited, isActive);

  ctx.restore();
}

function drawWarmLantern(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  glow: number,
  phase: number,
): void {
  const flicker = 0.92 + Math.sin(phase) * 0.08;
  const lightR = radius * (4.2 + glow * 3.4) * flicker;
  const grad = ctx.createRadialGradient(x, y, 1, x, y, lightR);
  grad.addColorStop(0, `rgba(255, 240, 185, ${0.88})`);
  grad.addColorStop(0.35, `rgba(247, 188, 92, ${0.38 + glow * 0.25})`);
  grad.addColorStop(1, 'rgba(247, 188, 92, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, lightR, 0, Math.PI * 2);
  ctx.fill();

  // Paper lantern top-down rim
  ctx.fillStyle = '#FFE4A3';
  ctx.strokeStyle = '#6E4222';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFFDF2';
  ctx.beginPath();
  ctx.arc(x, y, radius * 0.45, 0, Math.PI * 2);
  ctx.fill();
}

function drawOriginDock(ctx: CanvasRenderingContext2D, time: number, glow: number): void {
  // Underwater pilings shadow
  ctx.fillStyle = 'rgba(5, 18, 22, 0.36)';
  ctx.fillRect(-38, -44, 86, 118);

  // Wooden pier planks
  ctx.fillStyle = '#8B5A36';
  ctx.strokeStyle = '#4F3019';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-42, -52, 84, 114, 6);
  ctx.fill();
  ctx.stroke();

  // Plank grooves
  ctx.strokeStyle = 'rgba(56, 32, 16, 0.42)';
  ctx.lineWidth = 1.2;
  for (let py = -40; py < 56; py += 12) {
    ctx.beginPath();
    ctx.moveTo(-40, py);
    ctx.lineTo(40, py);
    ctx.stroke();
  }

  // Timber mooring posts at the corners
  const posts = [
    [-36, -46],
    [36, -46],
    [-36, 48],
    [36, 48],
  ];
  for (const [px, py] of posts) {
    ctx.fillStyle = '#5C371C';
    ctx.beginPath();
    ctx.arc(px, py, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#A67249';
    ctx.beginPath();
    ctx.arc(px, py, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Coiled mooring rope
  ctx.strokeStyle = '#D5BC91';
  ctx.lineWidth = 2;
  for (let r = 4; r <= 10; r += 3) {
    ctx.beginPath();
    ctx.arc(-18, -22, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Cozy straw sunhat / satchel resting on dock bench
  ctx.fillStyle = '#6D4325';
  ctx.fillRect(-20, 12, 40, 14);
  ctx.fillStyle = '#E5C687';
  ctx.beginPath();
  ctx.arc(14, 19, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#D17A8C';
  ctx.beginPath();
  ctx.arc(14, 19, 4.5, 0, Math.PI * 2);
  ctx.fill();

  // Warm post lantern at tip of pier
  drawWarmLantern(ctx, 28, -42, 7.5, glow, time * 2.4);
}

function drawScholarPavilion(ctx: CanvasRenderingContext2D, time: number, glow: number): void {
  // Shadow
  ctx.fillStyle = 'rgba(5, 18, 22, 0.4)';
  ctx.beginPath();
  ctx.arc(8, 10, 62, 0, Math.PI * 2);
  ctx.fill();

  // Lower octagonal wooden deck
  ctx.fillStyle = '#7E5130';
  ctx.strokeStyle = '#4B2E1A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rx = Math.cos(a) * 62;
    const ry = Math.sin(a) * 62;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Shoji warm interior glow leaking onto deck
  const innerGlow = ctx.createRadialGradient(0, 0, 10, 0, 0, 56);
  innerGlow.addColorStop(0, `rgba(255, 222, 140, ${0.42 + glow * 0.35})`);
  innerGlow.addColorStop(1, 'rgba(255, 222, 140, 0)');
  ctx.fillStyle = innerGlow;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.fill();

  // Terracotta / slate-green tiled octagonal roof
  ctx.fillStyle = '#335954';
  ctx.strokeStyle = '#1E3835';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const rx = Math.cos(a) * 46;
    const ry = Math.sin(a) * 46;
    if (i === 0) ctx.moveTo(rx, ry);
    else ctx.lineTo(rx, ry);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Roof ridge ribs
  ctx.strokeStyle = 'rgba(244, 226, 184, 0.35)';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
    ctx.stroke();
  }

  // Brass finial
  ctx.fillStyle = '#EBC06D';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();

  // Four corner lanterns
  drawWarmLantern(ctx, -44, -44, 6.2, glow, time * 2.1);
  drawWarmLantern(ctx, 44, -44, 6.2, glow, time * 2.1 + 1.3);
  drawWarmLantern(ctx, -44, 44, 6.2, glow, time * 2.1 + 2.6);
  drawWarmLantern(ctx, 44, 44, 6.2, glow, time * 2.1 + 3.9);
}

function drawTimberWharf(ctx: CanvasRenderingContext2D, time: number, glow: number): void {
  // Shadow
  ctx.fillStyle = 'rgba(5, 18, 22, 0.38)';
  ctx.fillRect(-62, -32, 134, 78);
  ctx.fillRect(-14, -68, 52, 114);

  // L-shaped timber wharf
  ctx.fillStyle = '#895835';
  ctx.strokeStyle = '#4B2E18';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-66, -38, 132, 76, 5);
  ctx.fill();
  ctx.stroke();

  ctx.beginPath();
  ctx.roundRect(-18, -74, 48, 112, 5);
  ctx.fill();
  ctx.stroke();

  // Plank lines
  ctx.strokeStyle = 'rgba(54, 30, 14, 0.42)';
  ctx.lineWidth = 1.2;
  for (let x = -54; x <= 54; x += 13) {
    ctx.beginPath();
    ctx.moveTo(x, -36);
    ctx.lineTo(x, 36);
    ctx.stroke();
  }

  // Wooden crates & rolled blueprints
  ctx.fillStyle = '#A87447';
  ctx.strokeStyle = '#563519';
  ctx.lineWidth = 1.4;
  ctx.fillRect(-52, -24, 22, 22);
  ctx.strokeRect(-52, -24, 22, 22);

  ctx.fillStyle = '#97633B';
  ctx.fillRect(-46, 4, 18, 18);
  ctx.strokeRect(-46, 4, 18, 18);

  // Warm deck lanterns
  drawWarmLantern(ctx, 52, -26, 6.8, glow, time * 2.5);
  drawWarmLantern(ctx, 6, -62, 6.8, glow, time * 2.5 + 1.8);
}

function drawLanternArchipelago(ctx: CanvasRenderingContext2D, time: number, glow: number): void {
  // Cluster of 3 mossy stepping-stone islets
  const stones = [
    { x: -34, y: -18, rx: 32, ry: 24, rot: 0.3 },
    { x: 30, y: -26, rx: 26, ry: 22, rot: -0.4 },
    { x: 4, y: 28, rx: 34, ry: 25, rot: 0.15 },
  ];

  for (const s of stones) {
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);

    ctx.fillStyle = 'rgba(5, 18, 22, 0.35)';
    ctx.beginPath();
    ctx.ellipse(5, 6, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#5E6B63';
    ctx.strokeStyle = '#36413B';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Lush moss patch on stone
    ctx.fillStyle = '#58895C';
    ctx.beginPath();
    ctx.ellipse(-4, -3, s.rx * 0.58, s.ry * 0.5, 0.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // Drifting floating paper lanterns in a gentle constellation
  const lanterns = [
    { x: -10, y: -56, phase: 0.2 },
    { x: 56, y: 6, phase: 1.4 },
    { x: -54, y: 26, phase: 2.7 },
    { x: 6, y: -4, phase: 3.9 },
    { x: 32, y: 48, phase: 5.1 },
  ];
  for (const l of lanterns) {
    const lx = l.x + Math.sin(time * 0.8 + l.phase) * 4;
    const ly = l.y + Math.cos(time * 0.7 + l.phase) * 3.5;
    drawWarmLantern(ctx, lx, ly, 6.5, glow + 0.18, time * 2.2 + l.phase);
  }
}

function drawBotanicalWorkshop(ctx: CanvasRenderingContext2D, time: number, glow: number): void {
  // Shadow
  ctx.fillStyle = 'rgba(5, 18, 22, 0.36)';
  ctx.beginPath();
  ctx.roundRect(-52, -40, 112, 88, 12);
  ctx.fill();

  // Artisan bamboo/cedar floating raft
  ctx.fillStyle = '#976942';
  ctx.strokeStyle = '#52341D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-56, -44, 112, 88, 10);
  ctx.fill();
  ctx.stroke();

  // Bamboo lashings
  ctx.strokeStyle = '#D7BE8E';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-48, -32);
  ctx.lineTo(48, -32);
  ctx.moveTo(-48, 32);
  ctx.lineTo(48, 32);
  ctx.stroke();

  // Inlaid brass compass rose in center of raft
  ctx.strokeStyle = 'rgba(244, 212, 134, 0.75)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#E8BE6B';
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(4, 0);
    ctx.lineTo(-4, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Potted botanical ferns & scroll chest
  ctx.fillStyle = '#4B7D56';
  ctx.beginPath();
  ctx.arc(-34, -18, 11, 0, Math.PI * 2);
  ctx.arc(36, 16, 10, 0, Math.PI * 2);
  ctx.fill();

  drawWarmLantern(ctx, 36, -24, 6.5, glow, time * 2.0);
  drawWarmLantern(ctx, -36, 22, 6.0, glow, time * 2.0 + 1.9);
}

function drawLighthouseIslet(ctx: CanvasRenderingContext2D, time: number, glow: number): void {
  // Rotating lighthouse golden beam sweeping serenely across the lake
  const beamAngle = time * 0.42;
  ctx.save();
  ctx.rotate(beamAngle);
  const beamGrad = ctx.createRadialGradient(0, 0, 12, 0, 0, 340);
  beamGrad.addColorStop(0, `rgba(255, 236, 168, ${0.38 + glow * 0.25})`);
  beamGrad.addColorStop(0.5, `rgba(255, 224, 140, ${0.14 + glow * 0.1})`);
  beamGrad.addColorStop(1, 'rgba(255, 224, 140, 0)');
  ctx.fillStyle = beamGrad;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, 340, -0.26, 0.26);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Rocky islet shadow
  ctx.fillStyle = 'rgba(5, 18, 22, 0.42)';
  ctx.beginPath();
  ctx.ellipse(8, 10, 68, 56, 0.2, 0, Math.PI * 2);
  ctx.fill();

  // Stone islet
  ctx.fillStyle = '#6E7971';
  ctx.strokeStyle = '#3F4842';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 66, 54, 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Grassy tuft
  ctx.fillStyle = '#4B7854';
  ctx.beginPath();
  ctx.ellipse(-18, 10, 26, 18, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Lighthouse base & copper lantern dome (top-down concentric architecture)
  ctx.fillStyle = '#F2EDE2';
  ctx.strokeStyle = '#4A4E4D';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Terracotta walkway gallery
  ctx.fillStyle = '#C96E5B';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();

  // Warm glowing beacon glass
  ctx.fillStyle = '#FFE99D';
  ctx.beginPath();
  ctx.arc(0, 0, 14, 0, Math.PI * 2);
  ctx.fill();

  // Copper cupola cap
  ctx.fillStyle = '#4A8C7E';
  ctx.strokeStyle = '#2B594F';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#FFF7D1';
  ctx.beginPath();
  ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function drawLandmarkLabel(
  ctx: CanvasRenderingContext2D,
  lm: LandmarkNode,
  glow: number,
  isVisited: boolean,
  isActive: boolean,
): void {
  const yOffset = lm.kind === 'lighthouse' ? 84 : 80;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const label = lm.title;
  const sub = isActive ? `Click to open · ${lm.landmarkName}` : lm.landmarkName;

  ctx.font = '600 16px "Fraunces", Georgia, serif';
  const titleW = ctx.measureText(label).width;
  ctx.font = '600 12px "Plus Jakarta Sans", sans-serif';
  const subW = ctx.measureText(sub).width;
  const boxW = Math.max(titleW, subW) + 34;
  const boxH = 48;

  // High-contrast badge shadow over water & lily pads
  ctx.shadowColor = 'rgba(3, 12, 16, 0.58)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 4;

  ctx.fillStyle = isActive
    ? 'rgba(249, 246, 240, 0.97)'
    : `rgba(12, 26, 31, ${0.86 + glow * 0.08})`;
  ctx.strokeStyle = isActive
    ? 'rgba(218, 168, 92, 0.95)'
    : isVisited
      ? 'rgba(158, 217, 190, 0.65)'
      : 'rgba(230, 197, 126, 0.48)';
  ctx.lineWidth = 1.5;

  ctx.beginPath();
  ctx.roundRect(-boxW / 2, yOffset - boxH / 2, boxW, boxH, 12);
  ctx.fill();

  // Clear shadow before crisp border & text
  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.stroke();

  ctx.font = '600 16px "Fraunces", Georgia, serif';
  ctx.fillStyle = isActive ? '#132429' : '#FAF8F2';
  ctx.fillText(label, 0, yOffset - 8);

  ctx.font = '600 11.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillStyle = isActive ? '#3D575B' : '#CBE0D9';
  ctx.fillText(sub, 0, yOffset + 10);

  ctx.restore();
}

function drawRowboatAndPassenger(
  ctx: CanvasRenderingContext2D,
  boat: BoatState,
  time: number,
): void {
  const bob = Math.sin(time * 2.1) * 1.4;
  const roll = Math.sin(time * 1.6) * 0.025;

  ctx.save();
  ctx.translate(boat.x, boat.y + bob);
  ctx.rotate(boat.angle + roll);

  // Soft underwater boat shadow
  ctx.fillStyle = 'rgba(4, 18, 22, 0.42)';
  ctx.beginPath();
  ctx.moveTo(31, 6);
  ctx.quadraticCurveTo(10, 21, -24, 15);
  ctx.lineTo(-27, -7);
  ctx.quadraticCurveTo(10, -13, 31, 6);
  ctx.closePath();
  ctx.fill();

  // Animated wooden oars (left & right)
  const oarSweep = Math.sin(boat.oarPhase) * (0.18 + Math.min(0.45, boat.speed * 0.0025));
  drawOar(ctx, -2, -13, -Math.PI / 2 - 0.35 + oarSweep, 1);
  drawOar(ctx, -2, 13, Math.PI / 2 + 0.35 - oarSweep, -1);

  // Outer hull (warm cedar wood)
  ctx.fillStyle = '#8C5732';
  ctx.strokeStyle = '#4B2B15';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(30, 0); // Bow
  ctx.quadraticCurveTo(12, 16, -24, 11); // Starboard curve
  ctx.lineTo(-26, -11); // Transom stern
  ctx.quadraticCurveTo(12, -16, 30, 0); // Port curve
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // Inner hull floor planks
  ctx.fillStyle = '#B88356';
  ctx.beginPath();
  ctx.moveTo(24, 0);
  ctx.quadraticCurveTo(10, 12, -21, 8.5);
  ctx.lineTo(-22, -8.5);
  ctx.quadraticCurveTo(10, -12, 24, 0);
  ctx.closePath();
  ctx.fill();

  // Plank seam lines inside hull
  ctx.strokeStyle = 'rgba(72, 42, 20, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-21, 0);
  ctx.moveTo(12, 5);
  ctx.lineTo(-21, 4.5);
  ctx.moveTo(12, -5);
  ctx.lineTo(-21, -4.5);
  ctx.stroke();

  // Bow deck cap & stern bench
  ctx.fillStyle = '#734424';
  ctx.beginPath();
  ctx.moveTo(26, 0);
  ctx.quadraticCurveTo(18, 7, 15, 7);
  ctx.lineTo(15, -7);
  ctx.quadraticCurveTo(18, -7, 26, 0);
  ctx.closePath();
  ctx.fill();

  // Middle rowing thwart (bench)
  ctx.fillStyle = '#7C4B28';
  ctx.fillRect(-6, -10.5, 7, 21);
  // Stern seat
  ctx.fillRect(-20, -9, 6, 18);

  // Small warm brass lantern at bow of the boat
  const bowGlow = ctx.createRadialGradient(19, 0, 1, 19, 0, 34);
  bowGlow.addColorStop(0, 'rgba(255, 232, 165, 0.65)');
  bowGlow.addColorStop(1, 'rgba(255, 232, 165, 0)');
  ctx.fillStyle = bowGlow;
  ctx.beginPath();
  ctx.arc(19, 0, 34, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFE8A6';
  ctx.strokeStyle = '#5E3B1F';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(19, 0, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Female passenger sitting gracefully on the center thwart
  // Soft sage-ivory linen skirt & shawl
  ctx.fillStyle = '#E5DFD2';
  ctx.strokeStyle = '#536862';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(-1, 0, 7.2, 8.8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Cozy sage shawl draped across shoulders
  ctx.fillStyle = '#5F8C7C';
  ctx.beginPath();
  ctx.ellipse(-2.5, 0, 5.2, 7.6, 0, 0, Math.PI * 2);
  ctx.fill();

  // Arms reaching gently toward the oars
  ctx.strokeStyle = '#D9A78A';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-1, -6.5);
  ctx.lineTo(2, -9.5);
  ctx.moveTo(-1, 6.5);
  ctx.lineTo(2, 9.5);
  ctx.stroke();

  // Head & flowing dark chestnut hair with subtle breeze sway
  const hairSway = Math.sin(time * 2.5) * 1.4;
  ctx.fillStyle = '#2A1D1B';
  ctx.beginPath();
  ctx.arc(-3.5, hairSway * 0.4, 5.2, 0, Math.PI * 2);
  ctx.fill();

  // Hair tail flowing slightly aft
  ctx.beginPath();
  ctx.ellipse(-8.5, hairSway, 5.4, 3.4, 0.1 * hairSway, 0, Math.PI * 2);
  ctx.fill();

  // Soft ivory ribbon clip in hair
  ctx.fillStyle = '#F2C6CE';
  ctx.beginPath();
  ctx.arc(-6, hairSway * 0.5, 1.8, 0, Math.PI * 2);
  ctx.fill();

  // Face / forehead peek facing forward
  ctx.fillStyle = '#DFAF92';
  ctx.beginPath();
  ctx.arc(-1.2, 0, 3.4, -Math.PI * 0.45, Math.PI * 0.45);
  ctx.fill();

  ctx.restore();
}

function drawOar(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  angle: number,
  _side: number,
): void {
  ctx.save();
  ctx.translate(ox, oy);
  ctx.rotate(angle);

  // Brass oarlock pin
  ctx.fillStyle = '#D7B265';
  ctx.beginPath();
  ctx.arc(0, 0, 2.2, 0, Math.PI * 2);
  ctx.fill();

  // Wooden shaft extending outward
  ctx.strokeStyle = '#9E6B40';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(-4, 0);
  ctx.lineTo(20, 0);
  ctx.stroke();

  // Oar blade
  ctx.fillStyle = '#B88254';
  ctx.strokeStyle = '#5C381C';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(23, 0, 5.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
}

function drawShoreTrees(
  ctx: CanvasRenderingContext2D,
  trees: LakeWorldData['shoreTrees'],
  time: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
  isDay: boolean,
): void {
  const dayTones = ['#437C52', '#52915D', '#61A166', '#386B46', '#6CAE6D'];
  for (let i = 0; i < trees.length; i++) {
    const t = trees[i];
    if (
      t.x < camX - t.radius - 20 ||
      t.x > camX + vpW + t.radius + 20 ||
      t.y < camY - t.radius - 20 ||
      t.y > camY + vpH + t.radius + 20
    ) {
      continue;
    }

    const sx = t.x + Math.sin(time * 0.65 + t.swayPhase) * 3;
    const sy = t.y + Math.cos(time * 0.5 + t.swayPhase) * 2.2;

    // Soft tree shadow on shoreline/water
    ctx.fillStyle = isDay ? 'rgba(14, 48, 42, 0.24)' : 'rgba(7, 21, 18, 0.34)';
    ctx.beginPath();
    ctx.arc(sx + 10, sy + 12, t.radius * 0.96, 0, Math.PI * 2);
    ctx.fill();

    // Canopy base
    ctx.fillStyle = isDay ? dayTones[i % dayTones.length] : t.tone;
    ctx.beginPath();
    ctx.arc(sx, sy, t.radius, 0, Math.PI * 2);
    ctx.fill();

    // Sunlit upper-left foliage highlight
    ctx.fillStyle = isDay ? 'rgba(218, 244, 168, 0.32)' : 'rgba(136, 186, 128, 0.22)';
    ctx.beginPath();
    ctx.arc(sx - t.radius * 0.24, sy - t.radius * 0.24, t.radius * 0.64, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPollenMotes(
  ctx: CanvasRenderingContext2D,
  motes: LakeWorldData['motes'],
  time: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
): void {
  ctx.save();
  for (const m of motes) {
    const mx = ((m.x + time * m.vx) % WORLD_WIDTH + WORLD_WIDTH) % WORLD_WIDTH;
    const my = ((m.y + time * m.vy) % WORLD_HEIGHT + WORLD_HEIGHT) % WORLD_HEIGHT;

    if (mx < camX - 20 || mx > camX + vpW + 20 || my < camY - 20 || my > camY + vpH + 20) {
      continue;
    }

    const alpha = 0.22 + (Math.sin(time * 1.8 + m.alphaPhase) + 1) * 0.22;
    ctx.fillStyle = `rgba(255, 245, 206, ${alpha})`;
    ctx.beginPath();
    ctx.arc(mx, my, m.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

const DRAGONFLY_PALETTE: Record<
  DragonflyCritter['hue'],
  { body: string; tail: string; wing: string }
> = {
  azure: {
    body: '#3C9DC4',
    tail: '#74D2EE',
    wing: 'rgba(232, 248, 255, 0.56)',
  },
  emerald: {
    body: '#48A878',
    tail: '#86DFB0',
    wing: 'rgba(236, 255, 244, 0.54)',
  },
  amber: {
    body: '#CE8C3E',
    tail: '#F2C478',
    wing: 'rgba(255, 248, 228, 0.56)',
  },
};

function drawDragonflies(
  ctx: CanvasRenderingContext2D,
  dragonflies: DragonflyCritter[],
  time: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
  isDay: boolean,
): void {
  if (dragonflies.length === 0) return;

  for (const d of dragonflies) {
    if (
      d.x < camX - 40 ||
      d.x > camX + vpW + 40 ||
      d.y < camY - 40 ||
      d.y > camY + vpH + 40
    ) {
      continue;
    }

    const fadeIn = Math.min(1, d.age / 0.65);
    const fadeOut = Math.min(1, Math.max(0, (d.maxAge - d.age) / 0.9));
    const lifeAlpha = fadeIn * fadeOut;
    if (lifeAlpha <= 0.02) continue;

    const bob = Math.sin(time * 5.4 + d.id * 1.3) * 1.4;
    const palette = DRAGONFLY_PALETTE[d.hue];
    const flutter = Math.sin(d.wingPhase);
    const wingSpread = 0.72 + Math.abs(flutter) * 0.28;

    ctx.save();
    ctx.globalAlpha = lifeAlpha * (isDay ? 0.96 : 0.88);

    // Subtle hovering shadow projected onto water below
    ctx.save();
    ctx.translate(d.x + 9, d.y + 12);
    ctx.rotate(d.angle);
    ctx.scale(d.scale, d.scale);
    ctx.fillStyle = isDay ? 'rgba(6, 28, 32, 0.22)' : 'rgba(4, 14, 18, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-2, 0, 8.5, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Dragonfly body & shimmering wings
    ctx.translate(d.x, d.y + bob);
    ctx.rotate(d.angle);
    ctx.scale(d.scale, d.scale);

    // 4 translucent fluttering wings (forewings + hindwings)
    ctx.fillStyle = palette.wing;
    ctx.strokeStyle = isDay ? 'rgba(255, 255, 255, 0.55)' : 'rgba(214, 240, 236, 0.42)';
    ctx.lineWidth = 0.6;

    const wingDefs = [
      { ox: 2.2, len: 10.5, wid: 2.3, baseAng: -1.18 },
      { ox: 2.2, len: 10.5, wid: 2.3, baseAng: 1.18 },
      { ox: -0.6, len: 9.0, wid: 2.1, baseAng: -1.52 },
      { ox: -0.6, len: 9.0, wid: 2.1, baseAng: 1.52 },
    ];

    for (const w of wingDefs) {
      const sign = w.baseAng < 0 ? -1 : 1;
      ctx.save();
      ctx.translate(w.ox, sign * 1.2);
      ctx.rotate(w.baseAng + flutter * 0.16 * sign);
      ctx.beginPath();
      ctx.ellipse(w.len * 0.5, 0, w.len * 0.52, w.wid * wingSpread, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // Slender segmented tail/abdomen
    ctx.strokeStyle = palette.body;
    ctx.lineWidth = 2.1;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-10.5, 0);
    ctx.stroke();

    ctx.strokeStyle = palette.tail;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-2.5, 0);
    ctx.lineTo(-9.5, 0);
    ctx.stroke();

    // Thorax & head
    ctx.fillStyle = palette.body;
    ctx.beginPath();
    ctx.ellipse(2.2, 0, 2.8, 1.8, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#183238';
    ctx.beginPath();
    ctx.arc(4.8, -1.0, 0.95, 0, Math.PI * 2);
    ctx.arc(4.8, 1.0, 0.95, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }
}

const FIREFLY_PALETTE: Record<
  FireflyCritter['hue'],
  { halo: string; core: string; reflection: string }
> = {
  gold: {
    halo: 'rgba(255, 224, 120, {A})',
    core: '#FFF7D1',
    reflection: 'rgba(255, 214, 108, {A})',
  },
  amber: {
    halo: 'rgba(255, 192, 92, {A})',
    core: '#FFEDBD',
    reflection: 'rgba(255, 184, 88, {A})',
  },
  lime: {
    halo: 'rgba(218, 245, 118, {A})',
    core: '#F8FFD6',
    reflection: 'rgba(208, 238, 114, {A})',
  },
};

function drawFireflies(
  ctx: CanvasRenderingContext2D,
  fireflies: FireflyCritter[],
  time: number,
  camX: number,
  camY: number,
  vpW: number,
  vpH: number,
): void {
  if (fireflies.length === 0) return;

  ctx.save();
  for (const f of fireflies) {
    if (
      f.x < camX - 45 ||
      f.x > camX + vpW + 45 ||
      f.y < camY - 45 ||
      f.y > camY + vpH + 45
    ) {
      continue;
    }

    const fadeIn = Math.min(1, f.age / 0.8);
    const fadeOut = Math.min(1, Math.max(0, (f.maxAge - f.age) / 1.1));
    const lifeAlpha = fadeIn * fadeOut;
    if (lifeAlpha <= 0.02) continue;

    const pulseWave = Math.pow((Math.sin(f.pulsePhase) + 1) * 0.5, 1.35);
    const glow = (0.18 + pulseWave * 0.82) * lifeAlpha;
    const bob = Math.sin(time * 2.8 + f.id * 1.7) * 3.2;
    const fx = f.x;
    const fy = f.y + bob;
    const palette = FIREFLY_PALETTE[f.hue];

    // Subtle shimmering reflection on the evening water surface below
    const reflGrad = ctx.createRadialGradient(fx, fy + 11, 0.5, fx, fy + 11, f.size * 3.8);
    reflGrad.addColorStop(0, palette.reflection.replace('{A}', (glow * 0.24).toFixed(3)));
    reflGrad.addColorStop(1, palette.reflection.replace('{A}', '0'));
    ctx.fillStyle = reflGrad;
    ctx.beginPath();
    ctx.ellipse(fx, fy + 11, f.size * 3.4, f.size * 1.7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Warm bioluminescent outer halo
    const haloRadius = f.size * (4.6 + pulseWave * 3.2);
    const haloGrad = ctx.createRadialGradient(fx, fy, 0.4, fx, fy, haloRadius);
    haloGrad.addColorStop(0, palette.halo.replace('{A}', (glow * 0.72).toFixed(3)));
    haloGrad.addColorStop(0.42, palette.halo.replace('{A}', (glow * 0.28).toFixed(3)));
    haloGrad.addColorStop(1, palette.halo.replace('{A}', '0'));

    ctx.fillStyle = haloGrad;
    ctx.beginPath();
    ctx.arc(fx, fy, haloRadius, 0, Math.PI * 2);
    ctx.fill();

    // Bright lantern-like core
    ctx.globalAlpha = Math.min(1, glow * 1.1);
    ctx.fillStyle = palette.core;
    ctx.beginPath();
    ctx.arc(fx, fy, f.size * (0.65 + pulseWave * 0.35), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  ctx.restore();
}



