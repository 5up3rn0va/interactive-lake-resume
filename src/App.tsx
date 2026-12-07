import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText } from 'lucide-react';
import { AmbientLakeAudio } from './audio/ambientAudio';
import { LakeCanvas } from './components/LakeCanvas';
import { LakeMiniMap } from './components/LakeMiniMap';
import { LandmarkCard } from './components/LandmarkCard';
import { QuickViewResumeModal } from './components/QuickViewResumeModal';
import { LandmarkId } from './data/resumeData';
import { LakeTimeView, NavigationSnapshot } from './game/types';
import { INITIAL_BOAT_STATE } from './game/worldConfig';

const NAV_LANDMARKS: Array<{ id: LandmarkId; label: string }> = [
  { id: 'education', label: 'Education' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'contact', label: 'Contact' },
];

export default function App() {
  const audioRef = useRef<AmbientLakeAudio | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [viewMode, setViewMode] = useState<LakeTimeView>('evening');

  const [activeLandmarkId, setActiveLandmarkId] = useState<LandmarkId | null>('about');
  const activeLandmarkRef = useRef<LandmarkId | null>('about');
  const [openCardId, setOpenCardId] = useState<LandmarkId | null>(null);
  const [visitedIds, setVisitedIds] = useState<Set<LandmarkId>>(() => new Set(['about']));
  const [steerRequest, setSteerRequest] = useState<{
    landmarkId: LandmarkId;
    nonce: number;
  } | null>(null);

  const [showHint, setShowHint] = useState(true);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  const [navSnapshot, setNavSnapshot] = useState<NavigationSnapshot>({
    boatX: INITIAL_BOAT_STATE.x,
    boatY: INITIAL_BOAT_STATE.y,
    boatAngle: INITIAL_BOAT_STATE.angle,
    boatSpeed: 0,
    cameraX: 0,
    cameraY: 0,
    viewportWidth: typeof window !== 'undefined' ? window.innerWidth : 1440,
    viewportHeight: typeof window !== 'undefined' ? window.innerHeight : 900,
  });

  useEffect(() => {
    audioRef.current = new AmbientLakeAudio();
    return () => {
      audioRef.current?.destroy();
      audioRef.current = null;
    };
  }, []);

  // Global 'R' keyboard shortcut to toggle Quick View Resume modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setQuickViewOpen((prev) => !prev);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleToggleSound = useCallback(() => {
    if (!audioRef.current) return;
    const next = audioRef.current.toggle();
    setSoundEnabled(next);
  }, []);

  const handleToggleViewMode = useCallback(() => {
    setViewMode((prev) => (prev === 'day' ? 'evening' : 'day'));
  }, []);

  const handleWaterClick = useCallback(() => {
    audioRef.current?.playRipplePlink();
  }, []);

  const handleFirstMove = useCallback(() => {
    setShowHint(false);
  }, []);

  const handleActiveLandmarkChange = useCallback((id: LandmarkId | null) => {
    activeLandmarkRef.current = id;
    setActiveLandmarkId(id);
    if (id !== null) {
      setVisitedIds((prev) => {
        if (prev.has(id)) return prev;
        const next = new Set(prev);
        next.add(id);
        return next;
      });
      audioRef.current?.playLandmarkChime();
    } else {
      // Close card when sailing away from the landmark
      setOpenCardId(null);
    }
  }, []);

  // Only open the resume card if the boat has already reached the landmark;
  // otherwise steer the boat there first so the user can click it upon arrival.
  const handleSelectLandmark = useCallback((id: LandmarkId) => {
    setShowHint(false);
    if (activeLandmarkRef.current === id) {
      setOpenCardId(id);
    } else {
      setOpenCardId(null);
      setSteerRequest((prev) => ({
        landmarkId: id,
        nonce: (prev?.nonce ?? 0) + 1,
      }));
    }
  }, []);

  return (
    <div
      className={`relative w-full h-full overflow-hidden transition-colors duration-300 ${
        viewMode === 'day' ? 'bg-[#1E6C76]' : 'bg-[#0B2A30]'
      }`}
    >
      {/* Full-viewport 2D HTML5 Canvas exploration lake */}
      <LakeCanvas
        viewMode={viewMode}
        steerTargetRequest={steerRequest}
        onActiveLandmarkChange={handleActiveLandmarkChange}
        onLandmarkClick={handleSelectLandmark}
        onNavigationUpdate={setNavSnapshot}
        onWaterClick={handleWaterClick}
        onFirstMove={handleFirstMove}
      />

      {/* Top Navigation Bar (3-zone contract) */}
      <header className="fixed top-0 left-0 right-0 z-30 flex items-center justify-between gap-8 px-4 sm:px-7 py-3.5 bg-[rgba(15,28,32,0.75)] backdrop-blur-[8px] border-b border-white/12 shadow-[0_4px_24px_rgba(4,14,18,0.28)]">
        {/* Zone 1: Brand wordmark (clicking sails to Origin Dock, or opens if docked) */}
        <button
          type="button"
          onClick={() => handleSelectLandmark('about')}
          className="font-serif text-xl sm:text-[22px] font-semibold tracking-tight text-[#FAF7EE] hover:text-[#F5D68E] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D68E]"
        >
          Sivakami Praveen
        </button>

        {/* Zone 2: Clean unboxed text navigation links */}
        <nav
          aria-label="Resume landmarks"
          className="hidden md:flex items-center gap-7 text-[15px] font-semibold tracking-wide text-[#EAF3EE] pointer-events-auto"
        >
          {NAV_LANDMARKS.map((item) => {
            const isActive = activeLandmarkId === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleSelectLandmark(item.id)}
                className={`relative py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D68E] ${
                  isActive
                    ? 'text-[#F5D68E] underline underline-offset-6 decoration-2 decoration-[#F5D68E]'
                    : 'hover:text-[#F5D68E]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action with Keyboard Shortcut Tooltip */}
        <div className="relative group shrink-0">
          <button
            type="button"
            onClick={() => setQuickViewOpen(true)}
            aria-keyshortcuts="R"
            className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[42px] rounded-xl bg-[#F4E6C3] hover:bg-[#FAF0D6] text-[#0E262A] text-xs sm:text-sm font-bold shadow-[0_4px_14px_rgba(0,0,0,0.28)] border border-[#FFF7E2]/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5D68E]"
          >
            <FileText className="w-4 h-4 text-[#143D39] shrink-0" aria-hidden="true" />
            <span>Quick View Resume</span>
            <kbd className="hidden sm:inline-flex items-center justify-center px-1.5 py-0.5 text-[11px] font-mono font-semibold leading-none rounded bg-[#0E262A]/12 text-[#0E262A] border border-[#0E262A]/20">
              R
            </kbd>
          </button>

          {/* Keyboard shortcut tooltip */}
          <div
            role="tooltip"
            className="pointer-events-none opacity-0 group-hover:opacity-100 group-focus-within:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-2 px-3 py-1.5 rounded-lg bg-[rgba(12,24,28,0.92)] backdrop-blur-md border border-[#E6F2ED]/20 text-xs font-medium text-[#FAF8F2] shadow-xl whitespace-nowrap"
          >
            Press <kbd className="font-mono font-bold text-[#F5D68E]">R</kbd> anytime to toggle Quick View
          </div>
        </div>
      </header>

      {/* Bottom-left Mini-Map & Ambient Controls */}
      <LakeMiniMap
        nav={navSnapshot}
        activeLandmarkId={activeLandmarkId}
        visitedIds={visitedIds}
        soundEnabled={soundEnabled}
        viewMode={viewMode}
        hasOpenCard={Boolean(openCardId)}
        onToggleSound={handleToggleSound}
        onToggleViewMode={handleToggleViewMode}
        onSelectLandmark={handleSelectLandmark}
      />

      {/* Gentle initial sailing instruction (fades smoothly once boat moves) */}
      {showHint && (
        <div
          className="pointer-events-none fixed top-20 md:top-auto md:bottom-6 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-xl bg-[rgba(12,24,28,0.86)] backdrop-blur-md border border-[#E6F2ED]/25 text-xs sm:text-sm font-medium text-[#FAF8F2] shadow-[0_8px_24px_rgba(3,12,16,0.45)] whitespace-nowrap"
          role="status"
        >
          Sail to a landmark and click it to read · Press{' '}
          <kbd className="font-mono font-semibold text-[#F5D68E]">R</kbd> for Quick View
        </div>
      )}

      {/* Frosted-Glass Floating Resume Card (only opens when docked and clicked) */}
      {openCardId && (
        <LandmarkCard
          landmarkId={openCardId}
          onClose={() => setOpenCardId(null)}
          onNavigateNext={handleSelectLandmark}
        />
      )}

      {/* Recruiter Quick View Traditional Resume Modal */}
      <QuickViewResumeModal
        isOpen={quickViewOpen}
        onClose={() => setQuickViewOpen(false)}
      />
    </div>
  );
}
