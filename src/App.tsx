import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Smartphone,
  MonitorSmartphone,
  Grid2x2,
  Undo2,
  Redo2,
  SlidersHorizontal,
  Crosshair,
  PencilRuler,
  Play,
} from 'lucide-react';
import {
  AppView,
  GameProfile,
  KeyMapNode,
  NodeType,
  Orientation,
  createDefaultNode,
  formatKeyDisplay,
} from './types/keymap';
import { INITIAL_PROFILES } from './data/presets';
import { TopBar } from './components/TopBar';
import { MappingNodeView } from './components/MappingNodeView';
import { OverlaySwipeBar } from './components/OverlaySwipeBar';
import { InspectorPanel } from './components/InspectorPanel';
import { ProfilesView } from './components/ProfilesView';
import { AndroidCodeView } from './components/AndroidCodeView';
import { SetupGuideView } from './components/SetupGuideView';

const STORAGE_PROFILES_KEY = 'keypulse_profiles_v1';
const STORAGE_ACTIVE_KEY = 'keypulse_active_profile_v1';

function loadProfiles(): GameProfile[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROFILES_KEY);
    if (!raw) return INITIAL_PROFILES;
    const parsed = JSON.parse(raw) as GameProfile[];
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
  } catch {
    // Fallback to presets
  }
  return INITIAL_PROFILES;
}

export default function App() {
  const [profiles, setProfiles] = useState<GameProfile[]>(loadProfiles);
  const [activeProfileId, setActiveProfileId] = useState<string>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_ACTIVE_KEY);
      if (saved) return saved;
    } catch {
      // ignore
    }
    return INITIAL_PROFILES[0].id;
  });
  const [activeView, setActiveView] = useState<AppView>('mapper');
  const [orientation, setOrientation] = useState<Orientation>(() => {
    const initial = loadProfiles();
    return initial[0]?.preferredOrientation ?? 'landscape';
  });
  const [isEditMode, setIsEditMode] = useState(true);
  const [isOverlayOpen, setIsOverlayOpen] = useState(true);
  const [snapToGrid, setSnapToGrid] = useState(true);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [activeKeys, setActiveKeys] = useState<Set<string>>(new Set());
  const [isMouseLocked, setIsMouseLocked] = useState(false);
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [lastSavedText, setLastSavedText] = useState<string | null>(null);

  // Undo/Redo history for active profile's current layout
  const [historyPast, setHistoryPast] = useState<KeyMapNode[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<KeyMapNode[][]>([]);

  const screenRef = useRef<HTMLDivElement | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeProfileId) ?? profiles[0],
    [profiles, activeProfileId]
  );

  const activeNodes = activeProfile.layouts[orientation];
  const selectedNode = useMemo(
    () => activeNodes.find((n) => n.id === selectedNodeId) ?? null,
    [activeNodes, selectedNodeId]
  );

  // Persist profiles automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROFILES_KEY, JSON.stringify(profiles));
      localStorage.setItem(STORAGE_ACTIVE_KEY, activeProfile.id);
    } catch {
      // Storage quota full
    }
  }, [profiles, activeProfile.id]);

  // Clear selection/history when switching profile or orientation
  const switchProfile = useCallback(
    (id: string) => {
      const target = profiles.find((p) => p.id === id);
      if (!target) return;
      setActiveProfileId(id);
      setOrientation(target.preferredOrientation);
      setSelectedNodeId(null);
      setHistoryPast([]);
      setHistoryFuture([]);
      setActiveView('mapper');
    },
    [profiles]
  );

  const switchOrientation = useCallback((next: Orientation) => {
    setOrientation(next);
    setSelectedNodeId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
  }, []);

  const flashSaved = useCallback((msg = 'Saved locally') => {
    setLastSavedText(msg);
    if (savedTimerRef.current) window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => setLastSavedText(null), 1800);
  }, []);

  const commitLayout = useCallback(
    (nextNodes: KeyMapNode[], pushUndo = true) => {
      if (pushUndo) {
        setHistoryPast((prev) => [...prev.slice(-24), activeNodes]);
        setHistoryFuture([]);
      }
      setProfiles((prev) =>
        prev.map((p) =>
          p.id === activeProfile.id
            ? {
                ...p,
                updatedAt: Date.now(),
                layouts: {
                  ...p.layouts,
                  [orientation]: nextNodes,
                },
              }
            : p
        )
      );
    },
    [activeNodes, activeProfile.id, orientation]
  );

  const handleUpdateNode = useCallback(
    (id: string, patch: Partial<KeyMapNode>, commitHistory = false) => {
      const next = activeNodes.map((n) => (n.id === id ? { ...n, ...patch } : n));
      commitLayout(next, commitHistory);
    },
    [activeNodes, commitLayout]
  );

  const handleAddNode = useCallback(
    (type: NodeType) => {
      const nextNode = createDefaultNode(type, activeNodes.length + 1);
      commitLayout([...activeNodes, nextNode], true);
      setSelectedNodeId(nextNode.id);
      flashSaved(`Added ${nextNode.label}`);
    },
    [activeNodes, commitLayout, flashSaved]
  );

  const handleDuplicateNode = useCallback(
    (id: string) => {
      const source = activeNodes.find((n) => n.id === id);
      if (!source) return;
      const copy: KeyMapNode = {
        ...source,
        id: `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`,
        x: Math.min(92, source.x + 5),
        y: Math.min(90, source.y + 5),
        label: `${source.label} 2`,
      };
      commitLayout([...activeNodes, copy], true);
      setSelectedNodeId(copy.id);
    },
    [activeNodes, commitLayout]
  );

  const handleDeleteNode = useCallback(
    (id: string) => {
      const next = activeNodes.filter((n) => n.id !== id);
      commitLayout(next, true);
      if (selectedNodeId === id) setSelectedNodeId(null);
    },
    [activeNodes, commitLayout, selectedNodeId]
  );

  const handleUndo = () => {
    if (historyPast.length === 0) return;
    const previous = historyPast[historyPast.length - 1];
    setHistoryPast((prev) => prev.slice(0, -1));
    setHistoryFuture((prev) => [activeNodes, ...prev.slice(0, 24)]);
    commitLayout(previous, false);
  };

  const handleRedo = () => {
    if (historyFuture.length === 0) return;
    const next = historyFuture[0];
    setHistoryFuture((prev) => prev.slice(1));
    setHistoryPast((prev) => [...prev.slice(-24), activeNodes]);
    commitLayout(next, false);
  };

  const handleSaveProfile = () => {
    setProfiles((prev) =>
      prev.map((p) =>
        p.id === activeProfile.id
          ? { ...p, preferredOrientation: orientation, updatedAt: Date.now() }
          : p
      )
    );
    flashSaved('Profile saved');
  };

  const handleExportProfile = useCallback((profile: GameProfile) => {
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${profile.name.toLowerCase().replace(/[^a-z0-9]+/g, '_')}_keypulse.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleCreateProfile = (created: GameProfile) => {
    setProfiles((prev) => [created, ...prev]);
    setActiveProfileId(created.id);
    setOrientation(created.preferredOrientation);
    setSelectedNodeId(null);
    setHistoryPast([]);
    setHistoryFuture([]);
    setActiveView('mapper');
    setIsEditMode(true);
    setIsOverlayOpen(true);
  };

  const handleDuplicateProfile = (id: string) => {
    const source = profiles.find((p) => p.id === id);
    if (!source) return;
    const dup: GameProfile = {
      ...source,
      id: `prof_${Date.now().toString(36)}`,
      name: `${source.name} Copy`,
      updatedAt: Date.now(),
      layouts: {
        landscape: source.layouts.landscape.map((n) => ({ ...n })),
        portrait: source.layouts.portrait.map((n) => ({ ...n })),
      },
    };
    setProfiles((prev) => [dup, ...prev]);
  };

  const handleDeleteProfile = (id: string) => {
    setProfiles((prev) => {
      if (prev.length <= 1) return prev;
      const next = prev.filter((p) => p.id !== id);
      if (activeProfileId === id) {
        setActiveProfileId(next[0].id);
        setOrientation(next[0].preferredOrientation);
      }
      return next;
    });
  };

  const handleImportProfile = (imported: GameProfile) => {
    setProfiles((prev) => [imported, ...prev]);
    setActiveProfileId(imported.id);
    setOrientation(imported.preferredOrientation ?? 'landscape');
    setActiveView('mapper');
  };

  // Toggle Mouse Lock (Pointer Lock API inside simulator screen)
  const toggleMouseLock = useCallback(() => {
    if (document.pointerLockElement === screenRef.current) {
      document.exitPointerLock?.();
      setIsMouseLocked(false);
    } else if (!isEditMode && screenRef.current?.requestPointerLock) {
      try {
        screenRef.current.requestPointerLock();
      } catch {
        setIsMouseLocked((v) => !v);
      }
    } else {
      setIsMouseLocked((v) => !v);
    }
  }, [isEditMode]);

  useEffect(() => {
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === screenRef.current;
      setIsMouseLocked(locked);
      if (!locked) setMouseOffset({ x: 0, y: 0 });
    };
    const onMouseMove = (e: MouseEvent) => {
      if (document.pointerLockElement === screenRef.current) {
        setMouseOffset((prev) => ({
          x: Math.max(-40, Math.min(40, prev.x * 0.65 + e.movementX * 0.65)),
          y: Math.max(-40, Math.min(40, prev.y * 0.65 + e.movementY * 0.65)),
        }));
      }
    };
    document.addEventListener('pointerlockchange', onPointerLockChange);
    document.addEventListener('mousemove', onMouseMove);
    return () => {
      document.removeEventListener('pointerlockchange', onPointerLockChange);
      document.removeEventListener('mousemove', onMouseMove);
    };
  }, []);

  // Real keyboard & mouse live test feedback in Play Test mode
  useEffect(() => {
    if (activeView !== 'mapper' || isEditMode) {
      setActiveKeys(new Set());
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      const lockNode = activeNodes.find((n) => n.type === 'mouse_lock');
      if (lockNode && e.code === lockNode.keyCode && !e.repeat) {
        e.preventDefault();
        toggleMouseLock();
        return;
      }
      setActiveKeys((prev) => {
        if (prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.add(e.code);
        return next;
      });
    };

    const onKeyUp = (e: KeyboardEvent) => {
      setActiveKeys((prev) => {
        if (!prev.has(e.code)) return prev;
        const next = new Set(prev);
        next.delete(e.code);
        return next;
      });
    };

    const onWindowBlur = () => setActiveKeys(new Set());

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [activeView, isEditMode, activeNodes, toggleMouseLock]);

  const handleScreenMouseDown = (e: React.MouseEvent) => {
    if (isEditMode) {
      if (e.target === screenRef.current) setSelectedNodeId(null);
      return;
    }
    const code = e.button === 0 ? 'MouseLeft' : e.button === 2 ? 'MouseRight' : 'MouseMiddle';
    setActiveKeys((prev) => {
      const next = new Set(prev);
      next.add(code);
      return next;
    });
  };

  const handleScreenMouseUp = (e: React.MouseEvent) => {
    if (isEditMode) return;
    const code = e.button === 0 ? 'MouseLeft' : e.button === 2 ? 'MouseRight' : 'MouseMiddle';
    setActiveKeys((prev) => {
      const next = new Set(prev);
      next.delete(code);
      return next;
    });
  };

  const activeBackdrop =
    orientation === 'portrait' ? activeProfile.backdropPortrait : activeProfile.backdropLandscape;

  const lockNode = activeNodes.find((n) => n.type === 'mouse_lock');

  return (
    <div className="min-h-screen flex flex-col bg-[#0c0e11] text-[#edf0f5]">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onExportActive={() => handleExportProfile(activeProfile)}
      />

      {activeView === 'mapper' && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Left main studio canvas */}
          <main className="flex-1 flex flex-col min-w-0 min-h-0">
            {/* Compact Studio Toolbar */}
            <div className="px-4 lg:px-6 py-2.5 border-b border-[#262c36] bg-[#111419]/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <label className="sr-only" htmlFor="profile-select">
                  Active Game Profile
                </label>
                <select
                  id="profile-select"
                  value={activeProfile.id}
                  onChange={(e) => switchProfile(e.target.value)}
                  className="max-w-[200px] sm:max-w-[240px] truncate px-3 py-1.5 rounded-md bg-[#14171c] border border-[#262c36] text-xs font-medium text-[#edf0f5] focus:outline-none focus:border-amber-500"
                >
                  {profiles.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                {/* Orientation segmented switch */}
                <div className="inline-flex items-center p-0.5 rounded-md bg-[#0c0e11] border border-[#262c36]">
                  <button
                    type="button"
                    onClick={() => switchOrientation('landscape')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      orientation === 'landscape'
                        ? 'bg-[#1b1f26] text-[#edf0f5]'
                        : 'text-[#98a2b3] hover:text-[#edf0f5]'
                    }`}
                  >
                    <MonitorSmartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Landscape</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchOrientation('portrait')}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      orientation === 'portrait'
                        ? 'bg-[#1b1f26] text-[#edf0f5]'
                        : 'text-[#98a2b3] hover:text-[#edf0f5]'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Portrait</span>
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {/* Mode switch */}
                <div className="inline-flex items-center p-0.5 rounded-md bg-[#0c0e11] border border-[#262c36]">
                  <button
                    type="button"
                    onClick={() => setIsEditMode(true)}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      isEditMode
                        ? 'bg-amber-500 text-[#0c0e11] font-semibold'
                        : 'text-[#98a2b3] hover:text-[#edf0f5]'
                    }`}
                  >
                    <PencilRuler className="w-3.5 h-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditMode(false);
                      setIsOverlayOpen(false);
                      setSelectedNodeId(null);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap ${
                      !isEditMode
                        ? 'bg-teal-500 text-[#0c0e11] font-semibold'
                        : 'text-[#98a2b3] hover:text-[#edf0f5]'
                    }`}
                  >
                    <Play className="w-3.5 h-3.5" />
                    Play Test
                  </button>
                </div>

                {isEditMode && (
                  <>
                    <button
                      type="button"
                      onClick={() => setSnapToGrid((v) => !v)}
                      title="Toggle snap to grid"
                      className={`p-1.5 rounded-md border transition-colors ${
                        snapToGrid
                          ? 'bg-[#1b1f26] border-amber-500/50 text-amber-400'
                          : 'bg-[#14171c] border-[#262c36] text-[#98a2b3] hover:text-[#edf0f5]'
                      }`}
                    >
                      <Grid2x2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleUndo}
                      disabled={historyPast.length === 0}
                      title="Undo"
                      className="p-1.5 rounded-md bg-[#14171c] border border-[#262c36] text-[#c7cfdb] hover:text-[#edf0f5] disabled:opacity-35"
                    >
                      <Undo2 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={handleRedo}
                      disabled={historyFuture.length === 0}
                      title="Redo"
                      className="p-1.5 rounded-md bg-[#14171c] border border-[#262c36] text-[#c7cfdb] hover:text-[#edf0f5] disabled:opacity-35"
                    >
                      <Redo2 className="w-4 h-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setIsOverlayOpen((v) => !v)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-medium transition-colors whitespace-nowrap ${
                    isOverlayOpen
                      ? 'bg-[#1b1f26] border-amber-500/50 text-amber-400'
                      : 'bg-[#14171c] border-[#262c36] text-[#c7cfdb] hover:text-[#edf0f5]'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Overlay Bar</span>
                </button>
              </div>
            </div>

            {/* Interactive Android Viewport Stage */}
            <div className="flex-1 overflow-auto p-4 sm:p-6 lg:p-8 flex flex-col items-center justify-center bg-[#0c0e11]">
              {/* Hardware Phone Bezel */}
              <div
                className={`relative rounded-[28px] bg-[#1a1e26] p-2.5 shadow-[0_24px_70px_rgba(0,0,0,0.65)] border border-[#2f3644] transition-all duration-300 ${
                  orientation === 'landscape'
                    ? 'w-full max-w-[920px] aspect-[19.5/9]'
                    : 'w-[min(360px,88vw)] aspect-[9/19.2]'
                }`}
              >
                {/* Punch-hole camera indicator */}
                <div
                  aria-hidden="true"
                  className={`pointer-events-none absolute z-30 rounded-full bg-[#090b0f] border border-[#2c3340] ${
                    orientation === 'landscape'
                      ? 'left-4 top-1/2 -translate-y-1/2 w-2.5 h-2.5'
                      : 'top-4 left-1/2 -translate-x-1/2 w-2.5 h-2.5'
                  }`}
                />

                {/* Screen Surface */}
                <div
                  ref={screenRef}
                  onContextMenu={(e) => e.preventDefault()}
                  onMouseDown={handleScreenMouseDown}
                  onMouseUp={handleScreenMouseUp}
                  className="relative w-full h-full rounded-[20px] overflow-hidden bg-[#0a0d12] select-none"
                >
                  {/* Game Backdrop Image */}
                  <img
                    src={activeBackdrop}
                    alt={`${activeProfile.name} ${orientation} game preview`}
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover pointer-events-none"
                  />

                  {/* Measured contrast scrim so key overlays pop cleanly */}
                  <div
                    className={`absolute inset-0 pointer-events-none transition-colors ${
                      isEditMode
                        ? 'bg-[#0b0e14]/45 edit-grid-pattern'
                        : 'bg-[#0b0e14]/15'
                    }`}
                  />

                  {/* Play Test live crosshair when Mouse Lock is active */}
                  {!isEditMode && isMouseLocked && (
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 flex items-center justify-center pointer-events-none z-30"
                    >
                      <div
                        className="text-teal-300 drop-shadow-[0_0_8px_rgba(20,184,166,0.75)] transition-transform duration-75"
                        style={{ transform: `translate(${mouseOffset.x}px, ${mouseOffset.y}px)` }}
                      >
                        <Crosshair className="w-7 h-7" />
                      </div>
                    </div>
                  )}

                  {/* Swipe-from-Left Overlaying Control Bar */}
                  <OverlaySwipeBar
                    isOpen={isOverlayOpen}
                    isEditMode={isEditMode}
                    orientation={orientation}
                    onToggleOpen={setIsOverlayOpen}
                    onToggleEditMode={(enabled) => {
                      setIsEditMode(enabled);
                      if (!enabled) setSelectedNodeId(null);
                    }}
                    onAddNode={handleAddNode}
                    onToggleOrientation={() =>
                      switchOrientation(orientation === 'landscape' ? 'portrait' : 'landscape')
                    }
                    onSaveProfile={handleSaveProfile}
                    lastSavedText={lastSavedText}
                  />

                  {/* Mapped Nodes */}
                  {activeNodes.map((node) => (
                    <MappingNodeView
                      key={node.id}
                      node={node}
                      isEditMode={isEditMode}
                      isSelected={node.id === selectedNodeId}
                      activeKeys={activeKeys}
                      isMouseLocked={isMouseLocked}
                      mouseOffset={mouseOffset}
                      snapToGrid={snapToGrid}
                      containerRef={screenRef}
                      onSelect={(id) => setSelectedNodeId(id || null)}
                      onUpdateNode={handleUpdateNode}
                      onTriggerTestPress={(pressed) => {
                        if (pressed.type === 'mouse_lock') toggleMouseLock();
                      }}
                    />
                  ))}

                  {/* Home gesture pill */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-1.5 left-1/2 -translate-x-1/2 w-24 h-1 rounded-full bg-white/35 z-30"
                  />
                </div>
              </div>

              {/* Quiet contextual caption beneath device */}
              <div className="mt-4 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-[#98a2b3]">
                <span>{isEditMode ? 'Edit Mode' : 'Play Test'}</span>
                <span aria-hidden="true">·</span>
                <span>
                  {orientation === 'landscape' ? 'Landscape layout' : 'Portrait layout'} (
                  <span className="font-mono tabular-nums">{activeNodes.length}</span> controls)
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {isEditMode
                    ? 'Swipe left edge for bar · Drag to move · Corner handle to resize'
                    : lockNode
                    ? `Press ${formatKeyDisplay(lockNode.keyCode)} to toggle Mouse Lock · ESC releases`
                    : 'Press mapped keys or click inside screen to test inputs'}
                </span>
              </div>
            </div>
          </main>

          {/* Right Element Inspector Panel */}
          <aside className="w-full lg:w-[296px] shrink-0 lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-0">
            <InspectorPanel
              nodes={activeNodes}
              selectedNode={selectedNode}
              isEditMode={isEditMode}
              onSelectNode={(id) => setSelectedNodeId(id || null)}
              onUpdateNode={handleUpdateNode}
              onDuplicateNode={handleDuplicateNode}
              onDeleteNode={handleDeleteNode}
            />
          </aside>
        </div>
      )}

      {activeView === 'profiles' && (
        <main className="flex-1 overflow-y-auto">
          <ProfilesView
            profiles={profiles}
            activeProfileId={activeProfile.id}
            onOpenProfile={switchProfile}
            onCreateProfile={handleCreateProfile}
            onDuplicateProfile={handleDuplicateProfile}
            onDeleteProfile={handleDeleteProfile}
            onExportProfile={handleExportProfile}
            onImportProfile={handleImportProfile}
          />
        </main>
      )}

      {activeView === 'android' && (
        <main className="flex-1 overflow-y-auto">
          <AndroidCodeView activeProfile={activeProfile} />
        </main>
      )}

      {activeView === 'guide' && (
        <main className="flex-1 overflow-y-auto">
          <SetupGuideView />
        </main>
      )}
    </div>
  );
}
