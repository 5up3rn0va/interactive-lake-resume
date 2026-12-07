import React from 'react';
import { Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { LandmarkId } from '../data/resumeData';
import { LakeTimeView, NavigationSnapshot } from '../game/types';
import { LANDMARKS, WORLD_HEIGHT, WORLD_WIDTH } from '../game/worldConfig';

interface LakeMiniMapProps {
  nav: NavigationSnapshot;
  activeLandmarkId: LandmarkId | null;
  visitedIds: Set<LandmarkId>;
  soundEnabled: boolean;
  viewMode: LakeTimeView;
  hasOpenCard: boolean;
  onToggleSound: () => void;
  onToggleViewMode: () => void;
  onSelectLandmark: (id: LandmarkId) => void;
}

const MAP_W = 180;
const MAP_H = 136;

export const LakeMiniMap: React.FC<LakeMiniMapProps> = ({
  nav,
  activeLandmarkId,
  visitedIds,
  soundEnabled,
  viewMode,
  hasOpenCard,
  onToggleSound,
  onToggleViewMode,
  onSelectLandmark,
}) => {
  const boatMapX = (nav.boatX / WORLD_WIDTH) * MAP_W;
  const boatMapY = (nav.boatY / WORLD_HEIGHT) * MAP_H;
  const boatDeg = (nav.boatAngle * 180) / Math.PI;

  return (
    <div
      className={`fixed left-4 z-30 flex flex-col gap-2.5 pointer-events-none ${
        hasOpenCard ? 'top-20 md:top-auto md:bottom-5' : 'bottom-5'
      }`}
    >
      {/* Mini-map chart */}
      <div className="pointer-events-auto rounded-2xl bg-[rgba(12,24,28,0.88)] backdrop-blur-md border border-[#E6F2ED]/25 shadow-[0_14px_34px_rgba(3,12,16,0.5)] p-3 hidden sm:block">
        <div className="flex items-center justify-between mb-2 px-0.5 text-xs">
          <span className="font-bold tracking-wide text-[#FAF8F2]">Lake Chart</span>
          <span className="font-mono font-semibold tabular-nums text-[#CDE5DD]">
            {visitedIds.size}/{LANDMARKS.length}
          </span>
        </div>

        <div className="relative" style={{ width: MAP_W, height: MAP_H }}>
          <svg
            width={MAP_W}
            height={MAP_H}
            viewBox={`0 0 ${MAP_W} ${MAP_H}`}
            className="rounded-xl bg-[#081F24] border border-[#D8EAE4]/22 overflow-visible"
            aria-label="Interactive mini-map of the lake"
          >
            {/* Subtle elliptical lake basin contour */}
            <ellipse
              cx={MAP_W / 2}
              cy={MAP_H / 2}
              rx={MAP_W * 0.43}
              ry={MAP_H * 0.41}
              fill={viewMode === 'day' ? '#247680' : '#13454D'}
              stroke="rgba(186, 230, 218, 0.38)"
              strokeWidth="1.2"
            />

            {/* Crisp compass cardinal markers */}
            <text
              x={MAP_W / 2}
              y={11}
              textAnchor="middle"
              className="fill-[#E5EFEA] text-[9px] font-mono font-bold"
            >
              N
            </text>
            <text
              x={MAP_W - 8}
              y={MAP_H / 2 + 3}
              textAnchor="middle"
              className="fill-[#B4D3CA]/75 text-[8px] font-mono font-semibold"
            >
              E
            </text>
            <text
              x={MAP_W / 2}
              y={MAP_H - 5}
              textAnchor="middle"
              className="fill-[#B4D3CA]/75 text-[8px] font-mono font-semibold"
            >
              S
            </text>
            <text
              x={8}
              y={MAP_H / 2 + 3}
              textAnchor="middle"
              className="fill-[#B4D3CA]/75 text-[8px] font-mono font-semibold"
            >
              W
            </text>

            {/* Landmark markers */}
            {LANDMARKS.map((lm) => {
              const lx = (lm.x / WORLD_WIDTH) * MAP_W;
              const ly = (lm.y / WORLD_HEIGHT) * MAP_H;
              const isActive = activeLandmarkId === lm.id;
              const isVisited = visitedIds.has(lm.id);

              return (
                <g
                  key={lm.id}
                  onClick={() => onSelectLandmark(lm.id)}
                  className="cursor-pointer group"
                >
                  <title>{`${lm.title} — ${lm.landmarkName}`}</title>
                  <circle cx={lx} cy={ly} r={11} fill="transparent" />
                  {isActive && (
                    <circle
                      cx={lx}
                      cy={ly}
                      r={8}
                      fill="rgba(245, 214, 142, 0.18)"
                      stroke="#F5D68E"
                      strokeWidth="1.5"
                    />
                  )}
                  <circle
                    cx={lx}
                    cy={ly}
                    r={isActive ? 4.6 : 3.8}
                    fill={isActive ? '#FFE4A3' : isVisited ? '#98DDBF' : '#F2F5F2'}
                    stroke="#07191D"
                    strokeWidth="1.2"
                  />
                </g>
              );
            })}

            {/* Live rowboat position & heading chevron */}
            <g transform={`translate(${boatMapX}, ${boatMapY}) rotate(${boatDeg})`}>
              <path
                d="M 7 0 L -4.5 -4.2 L -2.2 0 L -4.5 4.2 Z"
                fill="#FFF9EB"
                stroke="#0B2226"
                strokeWidth="1"
              />
            </g>
          </svg>
        </div>
      </div>

      {/* Bottom-left HUD controls: Soundscape & Day/Evening View */}
      <div className="pointer-events-auto flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={onToggleSound}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[rgba(12,24,28,0.88)] hover:bg-[rgba(18,38,44,0.96)] backdrop-blur-md border text-[13px] font-bold text-[#FAF8F2] shadow-[0_10px_24px_rgba(3,12,16,0.45)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D68E] cursor-pointer whitespace-nowrap ${
            soundEnabled
              ? 'border-[#9ED9BE]/60'
              : 'border-[#E6C57E]/50 hover:border-[#F5D68E]'
          }`}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? 'Mute ambient lake audio' : 'Play ambient lake audio'}
        >
          {soundEnabled ? (
            <Volume2 className="w-4 h-4 text-[#9ED9BE] shrink-0" aria-hidden="true" />
          ) : (
            <VolumeX className="w-4 h-4 text-[#F5D07E] shrink-0" aria-hidden="true" />
          )}
          <span>{soundEnabled ? 'Lake Audio On' : 'Lake Audio Off'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleViewMode}
          className={`inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl bg-[rgba(12,24,28,0.88)] hover:bg-[rgba(18,38,44,0.96)] backdrop-blur-md border text-[13px] font-bold text-[#FAF8F2] shadow-[0_10px_24px_rgba(3,12,16,0.45)] transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D68E] cursor-pointer whitespace-nowrap ${
            viewMode === 'evening'
              ? 'border-[#F5D68E]/60 hover:border-[#F5D68E]'
              : 'border-[#9ED9BE]/50 hover:border-[#9ED9BE]'
          }`}
          aria-label={viewMode === 'evening' ? 'Switch to daytime lake view' : 'Switch to evening lake view'}
        >
          {viewMode === 'evening' ? (
            <Sun className="w-4 h-4 text-[#F5D68E] shrink-0" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[#A9D9CE] shrink-0" aria-hidden="true" />
          )}
          <span>{viewMode === 'evening' ? 'Day View' : 'Evening View'}</span>
        </button>
      </div>
    </div>
  );
};
