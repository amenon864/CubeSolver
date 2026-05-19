'use client';
import { useRef, useEffect } from 'react';
import type { MoveRecord } from '@/types/cube';
import { useCubeStore } from '@/stores/cubeStore';

const PHASE_COLORS: Record<string, string> = {
  CrossBottom: '#3b82f6',
  BottomCross: '#3b82f6',
  F2L: '#8b5cf6',
  BottomCorners: '#8b5cf6',
  MiddleLayer: '#f59e0b',
  OLL: '#10b981',
  TopCross: '#10b981',
  PLL: '#ef4444',
  TopCorners: '#ef4444',
  LeftBlock: '#06b6d4',
  RightBlock: '#0ea5e9',
  CMLL: '#d946ef',
  LSE: '#f43f5e',
  EOLine: '#84cc16',
  ZZF2L: '#a3e635',
  LL: '#fbbf24',
  unknown: '#6b7280',
};

function MoveChip({ record, index }: { record: MoveRecord; index: number }) {
  const color = PHASE_COLORS[record.phaseAtTime] ?? PHASE_COLORS.unknown;
  return (
    <div
      className="flex flex-col items-center shrink-0"
      title={`${record.move} — ${record.phaseAtTime}`}
    >
      <span
        className="text-xs font-mono px-2 py-1 rounded font-bold"
        style={{ background: color + '22', color, border: `1px solid ${color}55` }}
      >
        {record.move}
      </span>
      <span className="text-[9px] text-gray-600 mt-0.5">{index + 1}</span>
    </div>
  );
}

export function MoveTimeline() {
  const moveHistory = useCubeStore((s) => s.moveHistory);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to end on new moves
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [moveHistory.length]);

  if (moveHistory.length === 0) {
    return (
      <div className="flex items-center justify-center h-16 text-gray-600 text-sm">
        Moves will appear here during the solve
      </div>
    );
  }

  // Group by phase to show phase markers
  type TimelineItem = { type: 'move'; record: MoveRecord; index: number } | { type: 'phase'; phase: string };
  const items: TimelineItem[] = [];
  let lastPhase = '';
  moveHistory.forEach((r, i) => {
    if (r.phaseAtTime !== lastPhase) {
      items.push({ type: 'phase', phase: r.phaseAtTime });
      lastPhase = r.phaseAtTime;
    }
    items.push({ type: 'move', record: r, index: i });
  });

  return (
    <div
      ref={scrollRef}
      className="timeline-scroll flex items-end gap-2 overflow-x-auto px-4 py-2 h-16"
    >
      {items.map((item, i) =>
        item.type === 'phase' ? (
          <div key={`phase-${i}`} className="flex items-center shrink-0 gap-1">
            <div className="h-8 w-px bg-gray-700" />
            <span
              className="text-[9px] text-gray-500 rotate-[-90deg] origin-center"
              style={{ writingMode: 'vertical-rl' }}
            >
              {item.phase}
            </span>
          </div>
        ) : (
          <MoveChip key={`move-${item.index}`} record={item.record} index={item.index} />
        )
      )}
    </div>
  );
}
