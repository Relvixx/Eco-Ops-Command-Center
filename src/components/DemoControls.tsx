// Demo controls — preview a sample session without touching real activity.
import { RotateCcw, PlaySquare, LogOut } from 'lucide-react';
import { useGameContext } from '../context/GameContext';
import { ACTIONS } from '../types';

export default function DemoControls() {
  const { dispatch, isDemoMode, enterDemo, exitDemo } = useGameContext();

  const handleReset = () => {
    if (window.confirm('Reset your base and delete saved activity history?')) {
      dispatch({ type: ACTIONS.RESET_BASE });
    }
  };

  return (
    <div className="flex items-center gap-2">
      {isDemoMode ? (
        <>
          <span className="hidden md:inline text-[12px] font-bold text-hp-threat uppercase tracking-wider">
            DEMO ACTIVE
          </span>
          <button
            onClick={exitDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-bg-input text-[12px] font-medium text-accent-teal border border-accent-teal/30 cursor-pointer"
            aria-label="Exit demo mode"
          >
            <LogOut size={14} />
            <span>EXIT DEMO</span>
          </button>
        </>
      ) : (
        <>
          <button
            onClick={enterDemo}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-bg-input hover:bg-bg-card text-[12px] font-medium text-accent-teal border border-accent-teal/30 transition-colors cursor-pointer"
            aria-label="Load demo mode"
            title="Preview sample data without changing your saved history"
          >
            <PlaySquare size={14} />
            <span className="hidden md:inline">DEMO MODE</span>
          </button>
          <button
            onClick={handleReset}
            className="flex items-center justify-center w-8 h-8 rounded bg-bg-input hover:bg-hp-critical/20 text-chrome-muted hover:text-hp-critical transition-colors cursor-pointer"
            aria-label="Reset saved base"
            title="Reset base and saved activity"
          >
            <RotateCcw size={16} />
          </button>
        </>
      )}
    </div>
  );
}
