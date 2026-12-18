export type Orientation = 'landscape' | 'portrait';

export type NodeType =
  | 'button'
  | 'joystick'
  | 'dpad'
  | 'mouse_lock'
  | 'fire'
  | 'aim';

export type ActivationMode = 'tap' | 'hold' | 'toggle' | 'rapid';

export interface DirectionKeys {
  up: string;
  down: string;
  left: string;
  right: string;
}

export interface KeyMapNode {
  id: string;
  type: NodeType;
  label: string;
  /** Primary key binding code (e.g., "Space", "KeyR", "MouseLeft", "Backquote") */
  keyCode: string;
  /** Optional directional keys for joystick and dpad nodes */
  directionKeys?: DirectionKeys;
  /** Normalized center position X in percentage (0 - 100) relative to screen width */
  x: number;
  /** Normalized center position Y in percentage (0 - 100) relative to screen height */
  y: number;
  /** Width in normalized percentage of shorter screen dimension (px-like scale) */
  width: number;
  /** Height in normalized percentage of shorter screen dimension */
  height: number;
  /** Opacity from 0.2 to 1.0 */
  opacity: number;
  /** Trigger behavior */
  mode: ActivationMode;
  /** Pointer / look sensitivity for mouse_lock and joystick (0.2 - 3.0) */
  sensitivity?: number;
  /** Rapid fire taps per second (for rapid mode) */
  rapidRate?: number;
  /** Lock axis or deadzone percentage for joystick */
  deadzone?: number;
}

export interface GameProfile {
  id: string;
  name: string;
  packageName: string;
  genre: string;
  preferredOrientation: Orientation;
  backdropLandscape: string;
  backdropPortrait: string;
  updatedAt: number;
  layouts: {
    landscape: KeyMapNode[];
    portrait: KeyMapNode[];
  };
}

export type AppView = 'mapper' | 'profiles' | 'android' | 'guide';

export function formatKeyDisplay(code: string): string {
  if (!code) return '—';
  const map: Record<string, string> = {
    MouseLeft: 'LMB',
    MouseRight: 'RMB',
    MouseMiddle: 'MMB',
    Mouse4: 'M4',
    Mouse5: 'M5',
    Space: 'SPC',
    ShiftLeft: 'L-SHF',
    ShiftRight: 'R-SHF',
    ControlLeft: 'CTRL',
    ControlRight: 'R-CTL',
    AltLeft: 'ALT',
    AltRight: 'R-ALT',
    Escape: 'ESC',
    Tab: 'TAB',
    Enter: 'ENT',
    Backquote: '~',
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Digit1: '1',
    Digit2: '2',
    Digit3: '3',
    Digit4: '4',
    Digit5: '5',
    Digit6: '6',
    Digit7: '7',
    Digit8: '8',
    Digit9: '9',
    Digit0: '0',
  };
  if (map[code]) return map[code];
  if (code.startsWith('Key')) return code.slice(3).toUpperCase();
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase().slice(0, 5);
}

export function getNodeTypeName(type: NodeType): string {
  switch (type) {
    case 'button':
      return 'Tap Button';
    case 'joystick':
      return 'Analog Joystick';
    case 'dpad':
      return 'D-Pad';
    case 'mouse_lock':
      return 'Mouse Lock';
    case 'fire':
      return 'Fire Trigger';
    case 'aim':
      return 'Aim / ADS';
  }
}

export function createDefaultNode(type: NodeType, index = 1): KeyMapNode {
  const id = `node_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  switch (type) {
    case 'joystick':
      return {
        id,
        type,
        label: 'Move',
        keyCode: 'WASD',
        directionKeys: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD' },
        x: 18,
        y: 72,
        width: 120,
        height: 120,
        opacity: 0.85,
        mode: 'hold',
        sensitivity: 1.0,
        deadzone: 12,
      };
    case 'dpad':
      return {
        id,
        type,
        label: 'D-Pad',
        keyCode: 'Arrows',
        directionKeys: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' },
        x: 20,
        y: 52,
        width: 112,
        height: 112,
        opacity: 0.85,
        mode: 'hold',
      };
    case 'mouse_lock':
      return {
        id,
        type,
        label: 'Look Lock',
        keyCode: 'Backquote',
        x: 68,
        y: 44,
        width: 72,
        height: 72,
        opacity: 0.9,
        mode: 'toggle',
        sensitivity: 1.2,
      };
    case 'fire':
      return {
        id,
        type,
        label: 'Fire',
        keyCode: 'MouseLeft',
        x: 84,
        y: 66,
        width: 74,
        height: 74,
        opacity: 0.92,
        mode: 'hold',
        rapidRate: 12,
      };
    case 'aim':
      return {
        id,
        type,
        label: 'Aim',
        keyCode: 'MouseRight',
        x: 87,
        y: 42,
        width: 62,
        height: 62,
        opacity: 0.9,
        mode: 'hold',
      };
    case 'button':
    default:
      return {
        id,
        type: 'button',
        label: `Key ${index}`,
        keyCode: 'KeyE',
        x: 50 + ((index % 5) - 2) * 5,
        y: 50 + ((index % 3) - 1) * 5,
        width: 54,
        height: 54,
        opacity: 0.88,
        mode: 'tap',
      };
  }
}
