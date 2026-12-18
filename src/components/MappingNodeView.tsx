import React, { useRef } from 'react';
import {
  Crosshair,
  Flame,
  Focus,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  MoveDiagonal2,
} from 'lucide-react';
import { KeyMapNode, formatKeyDisplay } from '../types/keymap';

interface MappingNodeViewProps {
  node: KeyMapNode;
  isEditMode: boolean;
  isSelected: boolean;
  activeKeys: Set<string>;
  isMouseLocked: boolean;
  mouseOffset: { x: number; y: number };
  snapToGrid: boolean;
  containerRef: React.RefObject<HTMLDivElement | null>;
  onSelect: (id: string) => void;
  onUpdateNode: (id: string, patch: Partial<KeyMapNode>, commitHistory?: boolean) => void;
  onTriggerTestPress?: (node: KeyMapNode) => void;
}

export function MappingNodeView({
  node,
  isEditMode,
  isSelected,
  activeKeys,
  isMouseLocked,
  mouseOffset,
  snapToGrid,
  containerRef,
  onSelect,
  onUpdateNode,
  onTriggerTestPress,
}: MappingNodeViewProps) {
  const dragStateRef = useRef<{
    kind: 'move' | 'resize';
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  const isDirActive = (dir: 'up' | 'down' | 'left' | 'right') => {
    const k = node.directionKeys?.[dir];
    return k ? activeKeys.has(k) : false;
  };

  const isPrimaryActive = activeKeys.has(node.keyCode);

  const joyVec = (() => {
    if (node.type !== 'joystick') return { dx: 0, dy: 0 };
    let dx = 0;
    let dy = 0;
    if (isDirActive('up')) dy -= 1;
    if (isDirActive('down')) dy += 1;
    if (isDirActive('left')) dx -= 1;
    if (isDirActive('right')) dx += 1;
    const mag = Math.hypot(dx, dy);
    if (mag > 0) {
      dx /= mag;
      dy /= mag;
    }
    return { dx, dy };
  })();

  const handlePointerDown = (e: React.PointerEvent, kind: 'move' | 'resize') => {
    if (!isEditMode) {
      if (kind === 'move' && onTriggerTestPress) {
        onTriggerTestPress(node);
      }
      return;
    }
    e.stopPropagation();
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    onSelect(node.id);
    dragStateRef.current = {
      kind,
      startX: e.clientX,
      startY: e.clientY,
      origX: node.x,
      origY: node.y,
      origW: node.width,
      origH: node.height,
    };
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    const state = dragStateRef.current;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!state || !rect || !isEditMode) return;
    e.stopPropagation();

    const dxPx = e.clientX - state.startX;
    const dyPx = e.clientY - state.startY;

    if (state.kind === 'move') {
      let nextX = state.origX + (dxPx / rect.width) * 100;
      let nextY = state.origY + (dyPx / rect.height) * 100;
      if (snapToGrid) {
        nextX = Math.round(nextX / 2) * 2;
        nextY = Math.round(nextY / 2) * 2;
      }
      nextX = Math.max(4, Math.min(96, Number(nextX.toFixed(1))));
      nextY = Math.max(6, Math.min(94, Number(nextY.toFixed(1))));
      onUpdateNode(node.id, { x: nextX, y: nextY }, false);
    } else {
      const delta = Math.max(dxPx, dyPx);
      let size = state.origW + delta * 1.4;
      if (snapToGrid) {
        size = Math.round(size / 4) * 4;
      }
      const minSize = node.type === 'joystick' || node.type === 'dpad' ? 76 : 38;
      const maxSize = node.type === 'joystick' || node.type === 'dpad' ? 210 : 140;
      size = Math.max(minSize, Math.min(maxSize, Math.round(size)));
      onUpdateNode(node.id, { width: size, height: size }, false);
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (!dragStateRef.current) return;
    e.stopPropagation();
    const state = dragStateRef.current;
    dragStateRef.current = null;
    if (isEditMode) {
      onUpdateNode(
        node.id,
        state.kind === 'move'
          ? { x: node.x, y: node.y }
          : { width: node.width, height: node.height },
        true
      );
    }
  };

  const renderNodeBody = () => {
    switch (node.type) {
      case 'joystick': {
        const puckOffset = (node.width * 0.24);
        const moving = joyVec.dx !== 0 || joyVec.dy !== 0;
        return (
          <div className="relative w-full h-full rounded-full bg-[#0f131a]/65 backdrop-blur-[3px] border-2 border-white/40 flex items-center justify-center shadow-lg">
            {/* Cardinal indicators */}
            <span
              className={`absolute top-1.5 text-[10px] font-mono font-semibold leading-none ${
                isDirActive('up') ? 'text-amber-400' : 'text-white/75'
              }`}
            >
              {formatKeyDisplay(node.directionKeys?.up || 'KeyW')}
            </span>
            <span
              className={`absolute bottom-1.5 text-[10px] font-mono font-semibold leading-none ${
                isDirActive('down') ? 'text-amber-400' : 'text-white/75'
              }`}
            >
              {formatKeyDisplay(node.directionKeys?.down || 'KeyS')}
            </span>
            <span
              className={`absolute left-2 text-[10px] font-mono font-semibold leading-none ${
                isDirActive('left') ? 'text-amber-400' : 'text-white/75'
              }`}
            >
              {formatKeyDisplay(node.directionKeys?.left || 'KeyA')}
            </span>
            <span
              className={`absolute right-2 text-[10px] font-mono font-semibold leading-none ${
                isDirActive('right') ? 'text-amber-400' : 'text-white/75'
              }`}
            >
              {formatKeyDisplay(node.directionKeys?.right || 'KeyD')}
            </span>
            {/* Inner guide ring */}
            <div className="w-[54%] h-[54%] rounded-full border border-dashed border-white/25" />
            {/* Movable thumbstick puck */}
            <div
              className={`absolute w-[36%] h-[36%] rounded-full border transition-transform duration-75 flex items-center justify-center ${
                moving
                  ? 'bg-amber-500/85 border-amber-200 shadow-[0_0_16px_rgba(245,158,11,0.5)]'
                  : 'bg-white/25 border-white/60'
              }`}
              style={{
                transform: `translate(${joyVec.dx * puckOffset}px, ${joyVec.dy * puckOffset}px)`,
              }}
            >
              <div className="w-2 h-2 rounded-full bg-white/80" />
            </div>
          </div>
        );
      }

      case 'dpad': {
        return (
          <div className="relative w-full h-full grid grid-cols-3 grid-rows-3 gap-0.5 p-1 rounded-2xl bg-[#0f131a]/65 backdrop-blur-[3px] border border-white/30">
            <div />
            <div
              className={`rounded-t-md flex items-center justify-center border transition-colors ${
                isDirActive('up')
                  ? 'bg-amber-500 text-[#0c0e11] border-amber-300'
                  : 'bg-white/15 text-white/90 border-white/25'
              }`}
            >
              <ArrowUp className="w-3.5 h-3.5" />
            </div>
            <div />
            <div
              className={`rounded-l-md flex items-center justify-center border transition-colors ${
                isDirActive('left')
                  ? 'bg-amber-500 text-[#0c0e11] border-amber-300'
                  : 'bg-white/15 text-white/90 border-white/25'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
            </div>
            <div className="rounded-sm bg-black/35 flex items-center justify-center text-[9px] font-mono text-white/60">
              {node.label.slice(0, 3).toUpperCase()}
            </div>
            <div
              className={`rounded-r-md flex items-center justify-center border transition-colors ${
                isDirActive('right')
                  ? 'bg-amber-500 text-[#0c0e11] border-amber-300'
                  : 'bg-white/15 text-white/90 border-white/25'
              }`}
            >
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
            <div />
            <div
              className={`rounded-b-md flex items-center justify-center border transition-colors ${
                isDirActive('down')
                  ? 'bg-amber-500 text-[#0c0e11] border-amber-300'
                  : 'bg-white/15 text-white/90 border-white/25'
              }`}
            >
              <ArrowDown className="w-3.5 h-3.5" />
            </div>
            <div />
          </div>
        );
      }

      case 'mouse_lock': {
        return (
          <div
            className={`relative w-full h-full rounded-full backdrop-blur-[3px] border-2 flex flex-col items-center justify-center transition-all ${
              isMouseLocked
                ? 'bg-teal-500/25 border-teal-400 shadow-[0_0_20px_rgba(20,184,166,0.35)]'
                : 'bg-[#0f131a]/70 border-teal-400/70'
            }`}
          >
            <Crosshair
              className={`w-5 h-5 transition-transform duration-75 ${
                isMouseLocked ? 'text-teal-300' : 'text-teal-200/90'
              }`}
              style={{
                transform: isMouseLocked
                  ? `translate(${Math.max(-8, Math.min(8, mouseOffset.x * 0.25))}px, ${Math.max(
                      -8,
                      Math.min(8, mouseOffset.y * 0.25)
                    )}px)`
                  : undefined,
              }}
            />
            <span className="mt-0.5 text-[10px] font-mono font-semibold text-white">
              {formatKeyDisplay(node.keyCode)}
            </span>
          </div>
        );
      }

      case 'fire': {
        return (
          <div
            className={`relative w-full h-full rounded-full backdrop-blur-[3px] border-2 flex flex-col items-center justify-center transition-transform duration-75 ${
              isPrimaryActive
                ? 'bg-amber-500 border-amber-200 text-[#0c0e11] scale-95 shadow-[0_0_22px_rgba(245,158,11,0.55)]'
                : 'bg-amber-500/28 border-amber-400/85 text-white hover:bg-amber-500/38'
            }`}
          >
            <Flame className="w-5 h-5" />
            <span className="mt-0.5 text-[10px] font-mono font-semibold">
              {formatKeyDisplay(node.keyCode)}
            </span>
            {isPrimaryActive && (
              <span className="absolute inset-0 rounded-full border-2 border-amber-300 animate-ripple pointer-events-none" />
            )}
          </div>
        );
      }

      case 'aim': {
        return (
          <div
            className={`relative w-full h-full rounded-full backdrop-blur-[3px] border-2 flex flex-col items-center justify-center transition-transform duration-75 ${
              isPrimaryActive
                ? 'bg-teal-500 border-teal-200 text-[#0c0e11] scale-95 shadow-[0_0_18px_rgba(20,184,166,0.5)]'
                : 'bg-teal-500/25 border-teal-400/80 text-white hover:bg-teal-500/35'
            }`}
          >
            <Focus className="w-4 h-4" />
            <span className="mt-0.5 text-[10px] font-mono font-semibold">
              {formatKeyDisplay(node.keyCode)}
            </span>
          </div>
        );
      }

      case 'button':
      default: {
        return (
          <div
            className={`relative w-full h-full rounded-full backdrop-blur-[3px] border-2 flex flex-col items-center justify-center transition-transform duration-75 ${
              isPrimaryActive
                ? 'bg-amber-500 text-[#0c0e11] border-amber-200 scale-95 shadow-[0_0_18px_rgba(245,158,11,0.45)]'
                : 'bg-[#0f131a]/72 text-white border-white/50 hover:border-white/80'
            }`}
          >
            <span className="text-xs font-mono font-semibold leading-none">
              {formatKeyDisplay(node.keyCode)}
            </span>
            {node.width >= 48 && (
              <span className="mt-0.5 text-[9px] text-white/75 leading-none max-w-[85%] truncate">
                {node.label}
              </span>
            )}
            {isPrimaryActive && (
              <span className="absolute inset-0 rounded-full border-2 border-amber-300 animate-ripple pointer-events-none" />
            )}
          </div>
        );
      }
    }
  };

  return (
    <div
      className={`mapper-node absolute -translate-x-1/2 -translate-y-1/2 select-none ${
        isEditMode ? 'cursor-grab active:cursor-grabbing z-20' : 'cursor-pointer z-10'
      } ${isSelected && isEditMode ? 'z-30' : ''}`}
      style={{
        left: `${node.x}%`,
        top: `${node.y}%`,
        width: `${node.width}px`,
        height: `${node.height}px`,
        opacity: isEditMode ? Math.max(0.55, node.opacity) : node.opacity,
      }}
      onPointerDown={(e) => handlePointerDown(e, 'move')}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      role="button"
      tabIndex={0}
      aria-label={`${node.label} bound to ${formatKeyDisplay(node.keyCode)}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          onSelect(node.id);
        }
      }}
    >
      {renderNodeBody()}

      {/* Edit Mode selection frame, coordinates, and free resize handle */}
      {isEditMode && (
        <>
          <div
            className={`absolute -inset-1 rounded-xl border border-dashed pointer-events-none transition-colors ${
              isSelected ? 'border-amber-400 bg-amber-400/5' : 'border-white/30'
            }`}
          />
          {isSelected && (
            <>
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#0c0e11]/95 border border-amber-500/60 text-[10px] font-mono text-amber-300 whitespace-nowrap pointer-events-none tabular-nums">
                {node.x.toFixed(0)}%, {node.y.toFixed(0)}% · {node.width}px
              </div>
              <button
                type="button"
                aria-label={`Resize ${node.label}`}
                title="Drag to resize"
                className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-md bg-amber-500 text-[#0c0e11] border border-[#0c0e11] shadow-md flex items-center justify-center cursor-nwse-resize hover:bg-amber-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                onPointerDown={(e) => handlePointerDown(e, 'resize')}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
              >
                <MoveDiagonal2 className="w-3.5 h-3.5" />
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
