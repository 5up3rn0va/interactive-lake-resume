import React, { useEffect, useMemo, useRef } from 'react';
import { LandmarkId } from '../data/resumeData';
import { createCritterSystem, CritterSystemState, updateCritterSystem } from '../game/critterSystem';
import { generateLakeWorld, isInsideLake } from '../game/lakeGenerator';
import { renderLakeScene } from '../game/lakeRenderer';
import { BoatState, LakeTimeView, NavigationSnapshot, RippleRing, TargetWaypoint, WakePoint } from '../game/types';
import { INITIAL_BOAT_STATE, LANDMARKS, WORLD_HEIGHT, WORLD_WIDTH } from '../game/worldConfig';

interface LakeCanvasProps {
  viewMode: LakeTimeView;
  steerTargetRequest: { landmarkId: LandmarkId; nonce: number } | null;
  onActiveLandmarkChange: (id: LandmarkId | null) => void;
  onLandmarkClick: (id: LandmarkId) => void;
  onNavigationUpdate: (snapshot: NavigationSnapshot) => void;
  onWaterClick: () => void;
  onFirstMove: () => void;
}

function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}

export const LakeCanvas: React.FC<LakeCanvasProps> = ({
  viewMode,
  steerTargetRequest,
  onActiveLandmarkChange,
  onLandmarkClick,
  onNavigationUpdate,
  onWaterClick,
  onFirstMove,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const worldData = useMemo(() => generateLakeWorld(), []);

  // Mutable simulation state inside refs for zero-GC 60fps loop
  const boatRef = useRef<BoatState>({
    x: INITIAL_BOAT_STATE.x,
    y: INITIAL_BOAT_STATE.y,
    vx: 0,
    vy: 0,
    angle: INITIAL_BOAT_STATE.angle,
    angularVelocity: 0,
    oarPhase: 0,
    speed: 0,
  });

  const keysRef = useRef<Set<string>>(new Set());
  const waypointRef = useRef<TargetWaypoint | null>(null);
  const wakesRef = useRef<WakePoint[]>([]);
  const ripplesRef = useRef<RippleRing[]>([]);
  const cameraRef = useRef<{ x: number; y: number }>({
    x: INITIAL_BOAT_STATE.x - window.innerWidth / 2,
    y: INITIAL_BOAT_STATE.y - window.innerHeight / 2,
  });

  const illuminationsRef = useRef<Record<LandmarkId, number>>({
    about: 1,
    education: 0,
    experience: 0,
    projects: 0,
    skills: 0,
    contact: 0,
  });

  const visitedRef = useRef<Set<LandmarkId>>(new Set(['about']));
  const activeLandmarkRef = useRef<LandmarkId | null>('about');
  const hasMovedRef = useRef(false);
  const pointerDownRef = useRef(false);
  const viewModeRef = useRef<LakeTimeView>(viewMode);
  viewModeRef.current = viewMode;

  const critterSystemRef = useRef<CritterSystemState | null>(null);
  if (!critterSystemRef.current) {
    critterSystemRef.current = createCritterSystem(viewMode);
  }

  // Callback refs to prevent restarting rAF loop on prop changes
  const callbacksRef = useRef({
    onActiveLandmarkChange,
    onLandmarkClick,
    onNavigationUpdate,
    onWaterClick,
    onFirstMove,
  });
  callbacksRef.current = {
    onActiveLandmarkChange,
    onLandmarkClick,
    onNavigationUpdate,
    onWaterClick,
    onFirstMove,
  };

  // Handle external navigation requests (mini-map click / compass petal click)
  useEffect(() => {
    if (!steerTargetRequest) return;
    const lm = LANDMARKS.find((item) => item.id === steerTargetRequest.landmarkId);
    if (!lm) return;

    // Dock slightly off-center beside the landmark so boat sits serenely beside it
    const angleFromCenter = Math.atan2(
      boatRef.current.y - lm.y,
      boatRef.current.x - lm.x,
    );
    const approachAngle = Number.isFinite(angleFromCenter) ? angleFromCenter : Math.PI / 2;
    const targetX = lm.x + Math.cos(approachAngle) * 105;
    const targetY = lm.y + Math.sin(approachAngle) * 105;

    waypointRef.current = {
      x: targetX,
      y: targetY,
      landmarkId: lm.id,
      createdAt: performance.now(),
    };

    ripplesRef.current.push({
      x: targetX,
      y: targetY,
      radius: 6,
      maxRadius: 56,
      alpha: 0.72,
      color: 'rgba(255, 232, 165, {A})',
      lineWidth: 2,
    });

    if (!hasMovedRef.current) {
      hasMovedRef.current = true;
      callbacksRef.current.onFirstMove();
    }
  }, [steerTargetRequest]);

  // Keyboard listeners (WASD + Arrow keys)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
        keysRef.current.add(key);
        // Manual steering overrides click-to-sail autopilot
        waypointRef.current = null;
        if (!hasMovedRef.current) {
          hasMovedRef.current = true;
          callbacksRef.current.onFirstMove();
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.key.toLowerCase());
    };

    const handleBlur = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
    };
  }, []);

  // Main 60fps requestAnimationFrame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let viewportW = window.innerWidth;
    let viewportH = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      viewportW = window.innerWidth;
      viewportH = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(viewportW * dpr);
      canvas.height = Math.floor(viewportH * dpr);
      canvas.style.width = `${viewportW}px`;
      canvas.style.height = `${viewportH}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(document.body);

    let animId = 0;
    let lastTime = performance.now();
    let lastWakeSpawn = 0;
    let lastSternRipple = 0;
    let lastNavEmit = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      const timeSec = now / 1000;

      const boat = boatRef.current;
      const keys = keysRef.current;

      // 1. Compute steering & thrust inputs
      let thrust = 0;
      let turnInput = 0;

      const forwardKey = keys.has('w') || keys.has('arrowup');
      const backwardKey = keys.has('s') || keys.has('arrowdown');
      const leftKey = keys.has('a') || keys.has('arrowleft');
      const rightKey = keys.has('d') || keys.has('arrowright');

      if (forwardKey) thrust += 1;
      if (backwardKey) thrust -= 0.55;
      if (leftKey) turnInput -= 1;
      if (rightKey) turnInput += 1;

      // Click/Tap-to-sail autopilot steering
      if (waypointRef.current && thrust === 0 && turnInput === 0) {
        const dx = waypointRef.current.x - boat.x;
        const dy = waypointRef.current.y - boat.y;
        const dist = Math.hypot(dx, dy);

        if (dist < 24) {
          waypointRef.current = null;
        } else {
          const desiredAngle = Math.atan2(dy, dx);
          const angleDiff = normalizeAngle(desiredAngle - boat.angle);
          turnInput = Math.max(-1, Math.min(1, angleDiff * 2.1));

          // Smoothly slow down as the boat nears its destination
          const approachFactor = Math.min(1, dist / 140);
          const alignment = Math.max(0.2, Math.cos(angleDiff));
          thrust = Math.max(0.28, approachFactor) * alignment;
        }
      }

      // 2. Boat physics (inertia, angular damping, water drag)
      const turnAccel = 4.8;
      boat.angularVelocity += turnInput * turnAccel * dt;
      boat.angularVelocity *= Math.exp(-5.4 * dt);
      boat.angle = normalizeAngle(boat.angle + boat.angularVelocity * dt);

      const forwardAccel = 340;
      boat.vx += Math.cos(boat.angle) * thrust * forwardAccel * dt;
      boat.vy += Math.sin(boat.angle) * thrust * forwardAccel * dt;

      // Water hydrodynamic drag (stronger lateral drag so the hull tracks naturally)
      const cosA = Math.cos(boat.angle);
      const sinA = Math.sin(boat.angle);
      const forwardVel = boat.vx * cosA + boat.vy * sinA;
      const lateralVel = -boat.vx * sinA + boat.vy * cosA;

      const dampedForward = forwardVel * Math.exp(-1.55 * dt);
      const dampedLateral = lateralVel * Math.exp(-4.6 * dt);

      boat.vx = dampedForward * cosA - dampedLateral * sinA;
      boat.vy = dampedForward * sinA + dampedLateral * cosA;

      boat.x += boat.vx * dt;
      boat.y += boat.vy * dt;

      // Keep boat comfortably inside the organic lake basin
      const bounds = isInsideLake(boat.x, boat.y);
      if (!bounds.inside) {
        boat.x += bounds.pushX * 0.4;
        boat.y += bounds.pushY * 0.4;
        boat.vx *= 0.85;
        boat.vy *= 0.85;
      }

      boat.speed = Math.hypot(boat.vx, boat.vy);

      // Oar stroke animation tied to thrust & speed
      const rowingEffort = Math.abs(thrust) > 0.05 ? 5.6 : 1.1;
      boat.oarPhase += (rowingEffort + boat.speed * 0.015) * dt;

      // 3. Wake & water ripples
      if (boat.speed > 18 && now - lastWakeSpawn > 48) {
        lastWakeSpawn = now;
        const sternX = boat.x - Math.cos(boat.angle) * 24;
        const sternY = boat.y - Math.sin(boat.angle) * 24;
        wakesRef.current.push({
          x: sternX,
          y: sternY,
          angle: boat.angle,
          age: 0,
          maxAge: 1.5,
          speedRatio: Math.min(1, boat.speed / 190),
          width: 10,
        });
      }

      if ((boat.speed > 26 || Math.abs(thrust) > 0.2) && now - lastSternRipple > 240) {
        lastSternRipple = now;
        const sternX = boat.x - Math.cos(boat.angle) * 20;
        const sternY = boat.y - Math.sin(boat.angle) * 20;
        ripplesRef.current.push({
          x: sternX,
          y: sternY,
          radius: 7,
          maxRadius: 34 + Math.min(20, boat.speed * 0.12),
          alpha: 0.34,
          color: 'rgba(218, 245, 240, {A})',
          lineWidth: 1.4,
        });
      }

      // Advance wake points
      const wakes = wakesRef.current;
      for (let i = wakes.length - 1; i >= 0; i--) {
        wakes[i].age += dt;
        if (wakes[i].age >= wakes[i].maxAge) {
          wakes.splice(i, 1);
        }
      }

      // Advance critter system (dragonflies by day, fireflies by evening, plus surface ripples)
      const camForCritters = cameraRef.current;
      const critters = critterSystemRef.current!;
      updateCritterSystem(
        critters,
        dt,
        viewModeRef.current,
        ripplesRef.current,
        boat.x,
        boat.y,
        camForCritters.x,
        camForCritters.y,
        viewportW,
        viewportH,
      );

      // Advance expanding water ripples
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const r = ripples[i];
        r.radius += (r.expandSpeed ?? 42) * dt;
        const maxAlpha = r.maxAlpha ?? 0.55;
        r.alpha = Math.max(0, (1 - r.radius / r.maxRadius) * maxAlpha);
        if (r.radius >= r.maxRadius) {
          ripples.splice(i, 1);
        }
      }

      // 4. Advance underwater koi fish
      for (const k of worldData.koi) {
        k.turnPhase += dt * 0.65;
        k.angle += (Math.sin(k.turnPhase) * 0.35 + k.turnOffset) * dt;
        k.x += Math.cos(k.angle) * k.baseSpeed * dt;
        k.y += Math.sin(k.angle) * k.baseSpeed * dt;

        const koiBounds = isInsideLake(k.x, k.y);
        if (!koiBounds.inside) {
          const toCenter = Math.atan2(WORLD_HEIGHT / 2 - k.y, WORLD_WIDTH / 2 - k.x);
          k.angle = toCenter + (Math.random() - 0.5) * 0.6;
          k.x += koiBounds.pushX * 0.5;
          k.y += koiBounds.pushY * 0.5;
        }
      }

      // 5. Landmark proximity detection & illumination smoothing
      let closestId: LandmarkId | null = null;
      let closestDist = Infinity;

      for (const lm of LANDMARKS) {
        const dist = Math.hypot(boat.x - lm.x, boat.y - lm.y);
        const insideZone = dist <= lm.triggerRadius;
        const targetGlow = insideZone ? 1 : Math.max(0, 1 - (dist - lm.triggerRadius) / 140);
        illuminationsRef.current[lm.id] +=
          (targetGlow - illuminationsRef.current[lm.id]) * Math.min(1, dt * 4.5);

        if (insideZone && dist < closestDist) {
          closestDist = dist;
          closestId = lm.id;
        }
      }

      if (closestId !== activeLandmarkRef.current) {
        activeLandmarkRef.current = closestId;
        if (closestId) {
          visitedRef.current.add(closestId);
        }
        callbacksRef.current.onActiveLandmarkChange(closestId);
      }

      // 6. Smooth spring-follow camera
      const cam = cameraRef.current;
      const targetCamX = Math.max(0, Math.min(WORLD_WIDTH - viewportW, boat.x - viewportW / 2));
      const targetCamY = Math.max(0, Math.min(WORLD_HEIGHT - viewportH, boat.y - viewportH / 2));
      const camLerp = 1 - Math.exp(-5.2 * dt);
      cam.x += (targetCamX - cam.x) * camLerp;
      cam.y += (targetCamY - cam.y) * camLerp;

      // 7. Render the entire scene
      renderLakeScene(ctx, {
        time: timeSec,
        cameraX: cam.x,
        cameraY: cam.y,
        viewportW,
        viewportH,
        boat,
        waypoint: waypointRef.current,
        wakes: wakesRef.current,
        ripples: ripplesRef.current,
        dragonflies: critters.dragonflies,
        fireflies: critters.fireflies,
        world: worldData,
        illuminations: illuminationsRef.current,
        activeLandmarkId: activeLandmarkRef.current,
        visitedIds: visitedRef.current,
        viewMode: viewModeRef.current,
      });

      // 9. Throttled navigation telemetry for mini-map (~16Hz)
      if (now - lastNavEmit > 60) {
        lastNavEmit = now;
        callbacksRef.current.onNavigationUpdate({
          boatX: boat.x,
          boatY: boat.y,
          boatAngle: boat.angle,
          boatSpeed: boat.speed,
          cameraX: cam.x,
          cameraY: cam.y,
          viewportWidth: viewportW,
          viewportHeight: viewportH,
        });
      }

      animId = window.requestAnimationFrame(tick);
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      resizeObserver.disconnect();
    };
  }, [worldData]);

  // Pointer interactions: Click/tap-to-sail & drag steering
  const setDestinationFromClientPos = (clientX: number, clientY: number, emitRipple: boolean) => {
    const cam = cameraRef.current;
    const worldX = clientX + cam.x;
    const worldY = clientY + cam.y;

    // Check if click landed near a landmark center for clean docking
    let snappedLandmark: LandmarkId | undefined;
    let targetX = worldX;
    let targetY = worldY;

    for (const lm of LANDMARKS) {
      const hitCircle = Math.hypot(worldX - lm.x, worldY - lm.y) < 104;
      const hitLabel =
        Math.abs(worldX - lm.x) < 96 && worldY >= lm.y + 48 && worldY <= lm.y + 114;
      if (hitCircle || hitLabel) {
        snappedLandmark = lm.id;
        const angle = Math.atan2(boatRef.current.y - lm.y, boatRef.current.x - lm.x);
        targetX = lm.x + Math.cos(angle) * 95;
        targetY = lm.y + Math.sin(angle) * 95;
        break;
      }
    }

    waypointRef.current = {
      x: targetX,
      y: targetY,
      landmarkId: snappedLandmark,
      createdAt: performance.now(),
    };

    if (emitRipple) {
      ripplesRef.current.push({
        x: worldX,
        y: worldY,
        radius: 4,
        maxRadius: 52,
        alpha: 0.72,
        color: 'rgba(248, 238, 198, {A})',
        lineWidth: 1.8,
      });
      if (snappedLandmark) {
        callbacksRef.current.onLandmarkClick(snappedLandmark);
      } else {
        callbacksRef.current.onWaterClick();
      }
    }

    if (!hasMovedRef.current) {
      hasMovedRef.current = true;
      callbacksRef.current.onFirstMove();
    }
  };

  return (
    <canvas
      ref={canvasRef}
      aria-label="Interactive lake map for Sivakami Praveen's resume"
      className="block w-full h-full cursor-pointer select-none"
      onPointerDown={(e) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        pointerDownRef.current = true;
        setDestinationFromClientPos(e.clientX, e.clientY, true);
      }}
      onPointerMove={(e) => {
        if (!pointerDownRef.current) return;
        setDestinationFromClientPos(e.clientX, e.clientY, false);
      }}
      onPointerUp={() => {
        pointerDownRef.current = false;
      }}
      onPointerCancel={() => {
        pointerDownRef.current = false;
      }}
    />
  );
};
