import { LandmarkId } from '../data/resumeData';

export type LandmarkKind =
  | 'dock'
  | 'pavilion'
  | 'pier'
  | 'archipelago'
  | 'workshop'
  | 'lighthouse';

export interface LandmarkNode {
  id: LandmarkId;
  title: string;
  landmarkName: string;
  shortLabel: string;
  subtitle: string;
  kind: LandmarkKind;
  x: number;
  y: number;
  triggerRadius: number;
  accentColor: string;
  glowColor: string;
}

export const WORLD_WIDTH = 3200;
export const WORLD_HEIGHT = 2400;

// Start gently moored beside the Dock of Origin so the scene opens serenely
export const INITIAL_BOAT_STATE = {
  x: 1600,
  y: 1610,
  angle: -Math.PI / 2, // Facing north into the open lake
};

export const LANDMARKS: LandmarkNode[] = [
  {
    id: 'about',
    title: 'About Me',
    landmarkName: 'Dock of Origin',
    shortLabel: 'Origin',
    subtitle: 'Sivakami Praveen · Introduction',
    kind: 'dock',
    x: 1600,
    y: 1710,
    triggerRadius: 205,
    accentColor: '#D97B8C',
    glowColor: 'rgba(244, 184, 196, 0.55)',
  },
  {
    id: 'education',
    title: 'Education',
    landmarkName: "Scholar's Pavilion",
    shortLabel: 'Education',
    subtitle: 'EURECOM · Trento · Amrita',
    kind: 'pavilion',
    x: 780,
    y: 860,
    triggerRadius: 215,
    accentColor: '#E5A95C',
    glowColor: 'rgba(245, 194, 107, 0.58)',
  },
  {
    id: 'experience',
    title: 'Experience',
    landmarkName: 'Timber Wharf',
    shortLabel: 'Experience',
    subtitle: 'Blackbuck · RLHF · Amadeus',
    kind: 'pier',
    x: 2420,
    y: 820,
    triggerRadius: 220,
    accentColor: '#E5955C',
    glowColor: 'rgba(245, 178, 107, 0.58)',
  },
  {
    id: 'projects',
    title: 'Projects',
    landmarkName: 'Lantern Archipelago',
    shortLabel: 'Projects',
    subtitle: '8 Featured Works & Research',
    kind: 'archipelago',
    x: 2480,
    y: 1680,
    triggerRadius: 225,
    accentColor: '#E6B86E',
    glowColor: 'rgba(255, 212, 130, 0.62)',
  },
  {
    id: 'skills',
    title: 'Skills & Interests',
    landmarkName: 'Botanical Raft',
    shortLabel: 'Skills',
    subtitle: 'Skills · Languages · Interests',
    kind: 'workshop',
    x: 720,
    y: 1650,
    triggerRadius: 210,
    accentColor: '#72B088',
    glowColor: 'rgba(134, 207, 162, 0.55)',
  },
  {
    id: 'contact',
    title: 'Contact',
    landmarkName: 'Harbor Lighthouse',
    shortLabel: 'Contact',
    subtitle: 'Beacon · Links & Reach Out',
    kind: 'lighthouse',
    x: 1600,
    y: 440,
    triggerRadius: 225,
    accentColor: '#F2C166',
    glowColor: 'rgba(255, 224, 150, 0.65)',
  },
];
