import React, { useRef } from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Plus,
  Gamepad2,
  Dices,
  Crosshair,
  Flame,
  Focus,
  SlidersHorizontal,
  Save,
  RotateCw,
} from 'lucide-react';
import { NodeType, Orientation } from '../types/keymap';

interface OverlaySwipeBarProps {
  isOpen: boolean;
  isEditMode: boolean;
  orientation: Orientation;
  onToggleOpen: (open: boolean) => void;
  onToggleEditMode: (enabled: boolean) => void;
  onAddNode: (type: NodeType) => void;
  onToggleOrientation: () => void;
  onSaveProfile: () => void;
  lastSavedText: string | null;
}

const TOOL_ITEMS: { type: NodeType; label: string; icon: React.ComponentType<{ className?: string }>; accent?: string }[] = [
  { type: 'button', label: 'Button', icon: Plus },
  { type: 'joystick', label: 'Joystick', icon: Gamepad2 },
  { type: 'dpad', label: 'D-Pad', icon: Dices },
  { type: 'mouse_lock', label: 'Mouse Lock', icon: Crosshair, accent: 'text-teal-400' },
  { type: 'fire', label: 'Fire', icon: Flame, accent: 'text-amber-400' },
  { type: 'aim', label: 'Aim', icon: Focus, accent: 'text-teal-400' },
];

export function OverlaySwipeBar({
  isOpen,
  isEditMode,
  orientation,
  onToggleOpen,
  onToggleEditMode,
  onAddNode,
  onToggleOrientation,
  onSaveProfile,
  lastSavedText,
}: OverlaySwipeBarProps) {
  const swipeStartX = useRef<number | null>(null);

  const onEdgePointerDown = (e: React.PointerEvent) => {
    swipeStartX.current = e.clientX;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const onEdgePointerMove = (e: React.PointerEvent) => {
    if (swipeStartX.current === null) return;
    if (e.clientX - swipeStartX.current > 28) {
      swipeStartX.current = null;
      onToggleOpen(true);
    }
  };

  const onEdgePointerUp = () => {
    swipeStartX.current = null;
  };

  const onDrawerPointerDown = (e: React.PointerEvent) => {
    // Only initiate close swipe when not pressing a button directly
    if ((e.target as HTMLElement).closest('button')) return;
    swipeStartX.current = e.clientX;
  };

  const onDrawerPointerMove = (e: React.PointerEvent) => {
    if (swipeStartX.current === null) return;
    if (swipeStartX.current - e.clientX > 40) {
      swipeStartX.current = null;
      onToggleOpen(false);
    }
  };

  return (
    <>
      {/* Left-edge invisible swipe zone + subtle tactile handle */}
      {!isOpen && (
        <div
          className="absolute inset-y-0 left-0 w-7 z-40 flex items-center cursor-ew-resize group"
          onPointerDown={onEdgePointerDown}
          onPointerMove={onEdgePointerMove}
          onPointerUp={onEdgePointerUp}
          onPointerCancel={onEdgePointerUp}
          title="Swipe right from left edge to open overlay bar"
        >
          <button
            type="button"
            onClick={() => onToggleOpen(true)}
            aria-label="Open overlay control bar"
            className="ml-1 w-4 h-20 rounded-full bg-[#14171c]/80 backdrop-blur-md border border-white/25 flex items-center justify-center text-white/80 group-hover:w-6 group-hover:bg-amber-500 group-hover:text-[#0c0e11] group-hover:border-amber-300 transition-all shadow-lg"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Slide-out overlaying control bar */}
      <aside
        aria-label="Overlay mapping controls"
        onPointerDown={onDrawerPointerDown}
        onPointerMove={onDrawerPointerMove}
        onPointerUp={onEdgePointerUp}
        className={`absolute inset-y-2 left-2 z-50 w-[184px] max-w-[78%] rounded-2xl bg-[#101318]/92 backdrop-blur-xl border border-white/15 shadow-2xl flex flex-col overflow-hidden transition-transform duration-200 ease-out ${
          isOpen ? 'translate-x-0 pointer-events-auto' : '-translate-x-[112%] pointer-events-none'
        }`}
      >
        {/* Header */}
        <div className="px-3 py-2.5 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#edf0f5] truncate">
            <SlidersHorizontal className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Overlay Bar</span>
          </div>
          <button
            type="button"
            onClick={() => onToggleOpen(false)}
            aria-label="Close overlay bar"
            className="w-7 h-7 rounded-md bg-white/8 hover:bg-white/15 flex items-center justify-center text-[#c7cfdb] transition-colors shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable actions */}
        <div className="flex-1 overflow-y-auto px-2.5 py-2.5 space-y-2.5">
          {/* Edit Mode switch */}
          <div className="p-2 rounded-lg bg-white/5 border border-white/10 flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#edf0f5]">Edit Mode</span>
            <button
              type="button"
              role="switch"
              aria-checked={isEditMode}
              onClick={() => onToggleEditMode(!isEditMode)}
              className={`relative w-10 h-5 rounded-full transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isEditMode ? 'bg-amber-500' : 'bg-[#2a313d]'
              }`}
            >
              <span
                className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                  isEditMode ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          {/* Add mapping controls */}
          <div className="space-y-1">
            <p className="px-1 text-[11px] font-medium text-[#98a2b3]">Add Element</p>
            <div className="grid grid-cols-2 gap-1.5">
              {TOOL_ITEMS.map(({ type, label, icon: Icon, accent }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    onAddNode(type);
                    if (!isEditMode) onToggleEditMode(true);
                  }}
                  className="flex flex-col items-center justify-center gap-1 py-2 px-1 rounded-lg bg-white/6 hover:bg-white/12 border border-white/10 hover:border-amber-400/50 text-[#edf0f5] transition-colors active:scale-[0.97]"
                >
                  <Icon className={`w-4 h-4 ${accent ?? 'text-[#edf0f5]'}`} />
                  <span className="text-[11px] font-medium leading-none whitespace-nowrap">
                    {label}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Screen orientation toggle inside overlay */}
          <button
            type="button"
            onClick={onToggleOrientation}
            className="w-full flex items-center justify-between px-2.5 py-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-medium text-[#edf0f5] transition-colors"
          >
            <span>Rotate Screen</span>
            <span className="inline-flex items-center gap-1 text-[11px] font-mono text-amber-400">
              <RotateCw className="w-3 h-3" />
              {orientation === 'landscape' ? 'LAND' : 'PORT'}
            </span>
          </button>
        </div>

        {/* Save footer */}
        <div className="p-2.5 border-t border-white/10 shrink-0 space-y-1.5">
          <button
            type="button"
            onClick={onSaveProfile}
            className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-500 hover:bg-amber-400 text-[#0c0e11] text-xs font-semibold transition-colors active:scale-[0.98]"
          >
            <Save className="w-3.5 h-3.5" />
            <span>Save Profile</span>
          </button>
          {lastSavedText && (
            <p className="text-center text-[10px] font-mono text-teal-400">{lastSavedText}</p>
          )}
        </div>
      </aside>
    </>
  );
}
