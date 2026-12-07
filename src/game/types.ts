import { LandmarkId } from '../data/resumeData';

export type LakeTimeView = 'day' | 'evening';

export interface BoatState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  angularVelocity: number;
  oarPhase: number;
  speed: number;
}

export interface TargetWaypoint {
  x: number;
  y: number;
  landmarkId?: LandmarkId;
  createdAt: number;
}

export interface WakePoint {
  x: number;
  y: number;
  angle: number;
  age: number;
  maxAge: number;
  speedRatio: number;
  width: number;
}

export interface RippleRing {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
  color: string;
  lineWidth: number;
  expandSpeed?: number;
  maxAlpha?: number;
}

export interface DragonflyCritter {
  id: number;
  landmarkId: LandmarkId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  angle: number;
  targetX: number;
  targetY: number;
  wingPhase: number;
  hoverTimer: number;
  age: number;
  maxAge: number;
  scale: number;
  hue: 'azure' | 'emerald' | 'amber';
  didSkimRipple: boolean;
}

export interface FireflyCritter {
  id: number;
  landmarkId: LandmarkId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  wanderAngle: number;
  pulsePhase: number;
  pulseSpeed: number;
  age: number;
  maxAge: number;
  size: number;
  hue: 'gold' | 'amber' | 'lime';
}

export interface LilyPad {
  x: number;
  y: number;
  radius: number;
  rotation: number;
  notchAngle: number;
  bobPhase: number;
  tone: 'sage' | 'moss' | 'emerald';
  hasLotus: boolean;
  lotusColor: 'blush' | 'ivory' | 'coral';
  lotusScale: number;
  landmarkId?: LandmarkId;
}

export interface KoiFish {
  x: number;
  y: number;
  angle: number;
  baseSpeed: number;
  turnOffset: number;
  turnPhase: number;
  length: number;
  swimPhase: number;
  variant: 'kohaku' | 'yamabuki' | 'asagi';
}

export interface PollenMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alphaPhase: number;
}

export interface ShoreTree {
  x: number;
  y: number;
  radius: number;
  tone: string;
  swayPhase: number;
}

export interface CausticPatch {
  x: number;
  y: number;
  rx: number;
  ry: number;
  rotation: number;
  phase: number;
}

export interface LakeWorldData {
  lilies: LilyPad[];
  koi: KoiFish[];
  motes: PollenMote[];
  shoreTrees: ShoreTree[];
  caustics: CausticPatch[];
  shorePoints: Array<{ x: number; y: number }>;
}

export interface NavigationSnapshot {
  boatX: number;
  boatY: number;
  boatAngle: number;
  boatSpeed: number;
  cameraX: number;
  cameraY: number;
  viewportWidth: number;
  viewportHeight: number;
}
