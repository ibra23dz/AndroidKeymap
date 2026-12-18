import { Download } from 'lucide-react';
import { AppView } from '../types/keymap';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onExportActive: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'mapper', label: 'Mapper' },
  { id: 'profiles', label: 'Profiles' },
  { id: 'android', label: 'Android Code' },
  { id: 'guide', label: 'Setup Guide' },
];

export function TopBar({ activeView, onSelectView, onExportActive }: TopBarProps) {
  return (
    <header className="h-14 w-full border-b border-[#262c36] bg-[#111419] px-5 lg:px-7 flex items-center justify-between gap-8 shrink-0">
      <button
        type="button"
        onClick={() => onSelectView('mapper')}
        className="font-display text-lg font-semibold tracking-tight text-[#edf0f5] whitespace-nowrap shrink-0 hover:text-amber-400 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-sm"
      >
        KeyPulse
      </button>

      <nav aria-label="Primary" className="flex items-center gap-5 sm:gap-7 overflow-x-auto no-scrollbar">
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-4 text-sm font-medium whitespace-nowrap shrink-0 transition-colors focus-visible:outline-none focus-visible:text-amber-400 ${
                isActive ? 'text-[#edf0f5]' : 'text-[#98a2b3] hover:text-[#edf0f5]'
              }`}
            >
              {item.label}
              {isActive && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-amber-500" />
              )}
            </button>
          );
        })}
      </nav>

      <button
        type="button"
        onClick={onExportActive}
        className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0c0e11] bg-amber-500 hover:bg-amber-400 active:scale-[0.98] rounded-md transition-all whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
      >
        <Download className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">Export Config</span>
        <span className="sm:hidden">Export</span>
      </button>
    </header>
  );
}
