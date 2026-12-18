import { useEffect, useState } from 'react';
import { Copy, Trash2, Keyboard, MousePointerClick } from 'lucide-react';
import {
  ActivationMode,
  DirectionKeys,
  KeyMapNode,
  formatKeyDisplay,
  getNodeTypeName,
} from '../types/keymap';

interface InspectorPanelProps {
  nodes: KeyMapNode[];
  selectedNode: KeyMapNode | null;
  isEditMode: boolean;
  onSelectNode: (id: string) => void;
  onUpdateNode: (id: string, patch: Partial<KeyMapNode>, commitHistory?: boolean) => void;
  onDuplicateNode: (id: string) => void;
  onDeleteNode: (id: string) => void;
}

const MODES: { id: ActivationMode; label: string }[] = [
  { id: 'tap', label: 'Tap' },
  { id: 'hold', label: 'Hold' },
  { id: 'toggle', label: 'Toggle' },
  { id: 'rapid', label: 'Rapid' },
];

const MOUSE_BINDS = [
  { code: 'MouseLeft', label: 'LMB' },
  { code: 'MouseRight', label: 'RMB' },
  { code: 'MouseMiddle', label: 'MMB' },
  { code: 'Mouse4', label: 'M4' },
  { code: 'Mouse5', label: 'M5' },
];

export function InspectorPanel({
  nodes,
  selectedNode,
  isEditMode,
  onSelectNode,
  onUpdateNode,
  onDuplicateNode,
  onDeleteNode,
}: InspectorPanelProps) {
  const [capturingTarget, setCapturingTarget] = useState<'primary' | keyof DirectionKeys | null>(null);

  useEffect(() => {
    setCapturingTarget(null);
  }, [selectedNode?.id]);

  useEffect(() => {
    if (!capturingTarget || !selectedNode) return;
    const handleKey = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (capturingTarget === 'primary') {
        onUpdateNode(selectedNode.id, { keyCode: e.code }, true);
      } else {
        const nextDirs: DirectionKeys = {
          up: selectedNode.directionKeys?.up ?? 'KeyW',
          down: selectedNode.directionKeys?.down ?? 'KeyS',
          left: selectedNode.directionKeys?.left ?? 'KeyA',
          right: selectedNode.directionKeys?.right ?? 'KeyD',
          [capturingTarget]: e.code,
        };
        onUpdateNode(selectedNode.id, { directionKeys: nextDirs }, true);
      }
      setCapturingTarget(null);
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [capturingTarget, selectedNode, onUpdateNode]);

  if (!selectedNode) {
    return (
      <div className="h-full flex flex-col bg-[#14171c] border-l border-[#262c36]">
        <div className="px-4 py-3 border-b border-[#262c36] flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#edf0f5]">Elements</h2>
          <span className="text-xs font-mono text-[#98a2b3] tabular-nums">{nodes.length} mapped</span>
        </div>
        <div className="flex-1 overflow-y-auto p-3 space-y-1">
          {nodes.length === 0 ? (
            <p className="p-3 text-xs text-[#98a2b3] leading-relaxed">
              No controls in this orientation yet. Swipe from the left edge of the screen to open
              the overlay bar and add buttons, a joystick, or mouse lock.
            </p>
          ) : (
            nodes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNode(item.id)}
                className="w-full px-3 py-2.5 rounded-lg flex items-center justify-between gap-3 text-left hover:bg-[#1b1f26] transition-colors border border-transparent hover:border-[#262c36]"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium text-[#edf0f5] truncate">{item.label}</div>
                  <div className="text-xs text-[#6b7688] truncate">{getNodeTypeName(item.type)}</div>
                </div>
                <span className="text-xs font-mono font-medium text-amber-400 shrink-0 tabular-nums">
                  {formatKeyDisplay(item.keyCode)}
                </span>
              </button>
            ))
          )}
        </div>
        <div className="p-4 border-t border-[#262c36] text-xs text-[#98a2b3] leading-relaxed">
          {isEditMode
            ? 'Drag elements to reposition, drag the corner handle to resize, or click an element to bind keys.'
            : 'Play Test active. Press bound keys or right-click / left-click inside the screen to verify mappings.'}
        </div>
      </div>
    );
  }

  const isDirectional = selectedNode.type === 'joystick' || selectedNode.type === 'dpad';

  return (
    <div className="h-full flex flex-col bg-[#14171c] border-l border-[#262c36]">
      <div className="px-4 py-3 border-b border-[#262c36] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-[#edf0f5] truncate">
            {getNodeTypeName(selectedNode.type)}
          </h2>
          <p className="text-xs text-[#6b7688] font-mono tabular-nums">
            {selectedNode.x.toFixed(0)}%, {selectedNode.y.toFixed(0)}% · {selectedNode.width}px
          </p>
        </div>
        <button
          type="button"
          onClick={() => onSelectNode('')}
          className="text-xs text-[#98a2b3] hover:text-[#edf0f5] px-2 py-1 rounded hover:bg-[#1b1f26] transition-colors shrink-0"
        >
          All
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {/* Label */}
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#98a2b3]">Display Label</span>
          <input
            type="text"
            value={selectedNode.label}
            onChange={(e) => onUpdateNode(selectedNode.id, { label: e.target.value }, true)}
            className="w-full px-3 py-2 rounded-md bg-[#0c0e11] border border-[#262c36] text-sm text-[#edf0f5] focus:outline-none focus:border-amber-500"
          />
        </label>

        {/* Keybind capture */}
        {!isDirectional ? (
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#98a2b3]">Key / Mouse Binding</span>
            <button
              type="button"
              onClick={() => setCapturingTarget(capturingTarget === 'primary' ? null : 'primary')}
              className={`w-full px-3 py-2.5 rounded-md border flex items-center justify-between text-sm transition-colors ${
                capturingTarget === 'primary'
                  ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                  : 'bg-[#0c0e11] border-[#262c36] text-[#edf0f5] hover:border-[#37404f]'
              }`}
            >
              <span className="inline-flex items-center gap-2">
                <Keyboard className="w-4 h-4 text-[#98a2b3]" />
                {capturingTarget === 'primary' ? 'Press any key...' : 'Click to capture key'}
              </span>
              <span className="font-mono font-semibold text-amber-400">
                {formatKeyDisplay(selectedNode.keyCode)}
              </span>
            </button>

            <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span className="text-[11px] text-[#6b7688] inline-flex items-center gap-1 mr-1">
                <MousePointerClick className="w-3 h-3" />
                Mouse:
              </span>
              {MOUSE_BINDS.map((mb) => (
                <button
                  key={mb.code}
                  type="button"
                  onClick={() => onUpdateNode(selectedNode.id, { keyCode: mb.code }, true)}
                  className={`px-2 py-1 text-[11px] font-mono rounded border transition-colors ${
                    selectedNode.keyCode === mb.code
                      ? 'bg-amber-500 text-[#0c0e11] border-amber-400 font-semibold'
                      : 'bg-[#1b1f26] text-[#c7cfdb] border-[#262c36] hover:border-[#37404f]'
                  }`}
                >
                  {mb.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#98a2b3]">Directional Keys</span>
            <div className="grid grid-cols-2 gap-2">
              {(['up', 'down', 'left', 'right'] as const).map((dir) => (
                <button
                  key={dir}
                  type="button"
                  onClick={() => setCapturingTarget(capturingTarget === dir ? null : dir)}
                  className={`px-2.5 py-2 rounded-md border flex items-center justify-between text-xs transition-colors ${
                    capturingTarget === dir
                      ? 'bg-amber-500/15 border-amber-500 text-amber-300'
                      : 'bg-[#0c0e11] border-[#262c36] text-[#edf0f5] hover:border-[#37404f]'
                  }`}
                >
                  <span className="capitalize text-[#98a2b3]">{dir}</span>
                  <span className="font-mono font-semibold text-amber-400">
                    {capturingTarget === dir
                      ? '...'
                      : formatKeyDisplay(selectedNode.directionKeys?.[dir] || '')}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Activation Mode */}
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#98a2b3]">Trigger Mode</span>
          <div className="grid grid-cols-4 gap-1 p-1 rounded-md bg-[#0c0e11] border border-[#262c36]">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => onUpdateNode(selectedNode.id, { mode: m.id }, true)}
                className={`py-1.5 text-xs font-medium rounded transition-colors ${
                  selectedNode.mode === m.id
                    ? 'bg-[#1b1f26] text-amber-400 border border-[#37404f]'
                    : 'text-[#98a2b3] hover:text-[#edf0f5]'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Size & Opacity sliders */}
        <div className="space-y-3 pt-1 border-t border-[#262c36]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#98a2b3]">Size</span>
              <span className="font-mono text-[#edf0f5] tabular-nums">{selectedNode.width}px</span>
            </div>
            <input
              type="range"
              min={isDirectional ? 76 : 38}
              max={isDirectional ? 210 : 140}
              value={selectedNode.width}
              onChange={(e) => {
                const v = Number(e.target.value);
                onUpdateNode(selectedNode.id, { width: v, height: v }, false);
              }}
              onMouseUp={() =>
                onUpdateNode(
                  selectedNode.id,
                  { width: selectedNode.width, height: selectedNode.height },
                  true
                )
              }
              className="w-full accent-amber-500"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-[#98a2b3]">Overlay Opacity</span>
              <span className="font-mono text-[#edf0f5] tabular-nums">
                {Math.round(selectedNode.opacity * 100)}%
              </span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              value={Math.round(selectedNode.opacity * 100)}
              onChange={(e) =>
                onUpdateNode(selectedNode.id, { opacity: Number(e.target.value) / 100 }, false)
              }
              className="w-full accent-amber-500"
            />
          </div>

          {(selectedNode.type === 'mouse_lock' || selectedNode.type === 'joystick') && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#98a2b3]">Sensitivity</span>
                <span className="font-mono text-[#edf0f5] tabular-nums">
                  {(selectedNode.sensitivity ?? 1.0).toFixed(2)}×
                </span>
              </div>
              <input
                type="range"
                min={25}
                max={300}
                step={5}
                value={Math.round((selectedNode.sensitivity ?? 1.0) * 100)}
                onChange={(e) =>
                  onUpdateNode(
                    selectedNode.id,
                    { sensitivity: Number(e.target.value) / 100 },
                    false
                  )
                }
                className="w-full accent-teal-500"
              />
            </div>
          )}

          {selectedNode.mode === 'rapid' && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#98a2b3]">Rapid Rate</span>
                <span className="font-mono text-[#edf0f5] tabular-nums">
                  {selectedNode.rapidRate ?? 12} taps/s
                </span>
              </div>
              <input
                type="range"
                min={2}
                max={24}
                value={selectedNode.rapidRate ?? 12}
                onChange={(e) =>
                  onUpdateNode(selectedNode.id, { rapidRate: Number(e.target.value) }, false)
                }
                className="w-full accent-amber-500"
              />
            </div>
          )}
        </div>

        {/* Exact Position */}
        <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#262c36]">
          <label className="space-y-1">
            <span className="text-xs text-[#98a2b3]">X Position (%)</span>
            <input
              type="number"
              min={4}
              max={96}
              step={1}
              value={selectedNode.x}
              onChange={(e) =>
                onUpdateNode(
                  selectedNode.id,
                  { x: Math.max(4, Math.min(96, Number(e.target.value) || 50)) },
                  true
                )
              }
              className="w-full px-2.5 py-1.5 rounded bg-[#0c0e11] border border-[#262c36] font-mono text-xs text-[#edf0f5] tabular-nums"
            />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-[#98a2b3]">Y Position (%)</span>
            <input
              type="number"
              min={6}
              max={94}
              step={1}
              value={selectedNode.y}
              onChange={(e) =>
                onUpdateNode(
                  selectedNode.id,
                  { y: Math.max(6, Math.min(94, Number(e.target.value) || 50)) },
                  true
                )
              }
              className="w-full px-2.5 py-1.5 rounded bg-[#0c0e11] border border-[#262c36] font-mono text-xs text-[#edf0f5] tabular-nums"
            />
          </label>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="p-3 border-t border-[#262c36] grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onDuplicateNode(selectedNode.id)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-[#1b1f26] hover:bg-[#232833] border border-[#262c36] text-xs font-medium text-[#edf0f5] transition-colors"
        >
          <Copy className="w-3.5 h-3.5" />
          Duplicate
        </button>
        <button
          type="button"
          onClick={() => onDeleteNode(selectedNode.id)}
          className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-md bg-rose-500/12 hover:bg-rose-500/20 border border-rose-500/35 text-xs font-medium text-rose-300 transition-colors"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
}
