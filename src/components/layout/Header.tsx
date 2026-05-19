'use client';
import { useSessionStore } from '@/stores/sessionStore';
import { useCubeStore } from '@/stores/cubeStore';

function Timer({ startTime }: { startTime: number }) {
  const elapsed = Math.floor((Date.now() - startTime) / 1000);
  const mins = Math.floor(elapsed / 60);
  const secs = elapsed % 60;
  return (
    <span className="font-mono tabular-nums">
      {mins > 0 && `${mins}:`}{String(secs).padStart(2, '0')}s
    </span>
  );
}

interface HeaderProps {
  onReset?: () => void;
}

export function Header({ onReset }: HeaderProps) {
  const { declaredMethod, detectedMethod, currentPhase, solveStartTime, isSolving } = useSessionStore();
  const moveCount = useCubeStore((s) => s.moveHistory.length);

  return (
    <header className="flex items-center justify-between px-4 py-3 bg-gray-900/80 border-b border-gray-800 backdrop-blur">
      <div className="flex items-center gap-3">
        <span className="font-bold text-white text-lg tracking-tight">CubeSolver</span>
        {declaredMethod && (
          <span className="px-2 py-0.5 bg-gray-800 text-gray-300 text-xs rounded-full">
            {declaredMethod}
          </span>
        )}
        {detectedMethod?.isHybrid && (
          <span className="px-2 py-0.5 bg-purple-900/50 text-purple-300 text-xs rounded-full border border-purple-700/50">
            Hybrid
          </span>
        )}
      </div>

      <div className="flex items-center gap-4 text-sm text-gray-400">
        {currentPhase && (
          <span className="text-blue-400">{currentPhase}</span>
        )}
        {moveCount > 0 && (
          <span>{moveCount} moves</span>
        )}
        {isSolving && solveStartTime && (
          <span className="text-green-400 font-mono">
            {(() => {
              const elapsed = Math.floor((Date.now() - solveStartTime) / 1000);
              const mins = Math.floor(elapsed / 60);
              const secs = elapsed % 60;
              return mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`;
            })()}
          </span>
        )}
        {onReset && (
          <button
            onClick={onReset}
            className="px-3 py-1 rounded bg-gray-800 hover:bg-gray-700 text-gray-300 text-xs transition-colors"
          >
            Reset
          </button>
        )}
      </div>
    </header>
  );
}
