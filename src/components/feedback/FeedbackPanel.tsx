'use client';
import { useEffect, useRef } from 'react';
import { useFeedbackStore } from '@/stores/feedbackStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useFeedback } from '@/hooks/useFeedback';
import { useCubeStore } from '@/stores/cubeStore';

function MethodBadge() {
  const { declaredMethod, detectedMethod } = useSessionStore();
  if (!detectedMethod) return null;

  const label = detectedMethod.isHybrid
    ? `Hybrid: ${detectedMethod.primary} + ${detectedMethod.secondaryMethod}`
    : detectedMethod.primary;
  const pct = Math.round(detectedMethod.overallConfidence * 100);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <span className="px-2 py-0.5 rounded-full text-xs bg-blue-500/20 text-blue-300 border border-blue-500/30">
        {label}
      </span>
      <span className="text-xs text-gray-500">{pct}% confidence</span>
      {declaredMethod && declaredMethod !== detectedMethod.primary && !detectedMethod.isHybrid && (
        <span className="text-xs text-yellow-500">declared: {declaredMethod}</span>
      )}
    </div>
  );
}

function ScoreBar({ label, score, color }: { label: string; score: number; color: string }) {
  return (
    <div className="space-y-0.5">
      <div className="flex justify-between text-xs">
        <span className="text-gray-400">{label}</span>
        <span style={{ color }}>{Math.round(score * 100)}%</span>
      </div>
      <div className="h-1.5 bg-gray-800 rounded-full overflow-hidden">
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{ width: `${score * 100}%`, background: color }}
        />
      </div>
    </div>
  );
}

const LEVEL_STYLE: Record<string, string> = {
  good: 'text-green-400',
  warn: 'text-yellow-400',
  tip:  'text-blue-300',
};

export function FeedbackPanel() {
  const { messages, isStreaming } = useFeedbackStore();
  const { detectedMethod, currentPhase } = useSessionStore();
  const moveCount = useCubeStore((s) => s.moveHistory.length);
  const { runFeedback } = useFeedback();
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Build per-method confidence bars
  const methodScores: { label: string; score: number; color: string }[] = [];
  if (detectedMethod) {
    const grouped = new Map<string, number[]>();
    detectedMethod.phaseScores.forEach((p) => {
      const list = grouped.get(p.method) ?? [];
      list.push(p.confidence);
      grouped.set(p.method, list);
    });
    const colors: Record<string, string> = {
      CFOP: '#3b82f6', Roux: '#8b5cf6', ZZ: '#10b981', LBL: '#f59e0b',
    };
    grouped.forEach((scores, method) => {
      const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
      methodScores.push({ label: method, score: avg, color: colors[method] ?? '#6b7280' });
    });
    methodScores.sort((a, b) => b.score - a.score);
  }

  return (
    <div className="flex flex-col h-full gap-4 overflow-hidden">
      {/* Method detection section */}
      <div className="shrink-0">
        <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
          Method Detection
        </h2>
        <MethodBadge />
        {methodScores.length > 0 && (
          <div className="mt-3 space-y-2">
            {methodScores.map((s) => (
              <ScoreBar key={s.label} {...s} />
            ))}
          </div>
        )}
        {currentPhase && (
          <p className="text-xs text-gray-500 mt-2">
            Phase: <span className="text-gray-300">{currentPhase}</span>
          </p>
        )}
      </div>

      {/* Feedback section */}
      <div className="flex flex-col flex-1 min-h-0">
        <div className="flex items-center justify-between mb-2 shrink-0">
          <h2 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
            Feedback
            {isStreaming && (
              <span className="ml-2 inline-block w-1.5 h-1.5 bg-blue-400 rounded-full animate-pulse align-middle" />
            )}
          </h2>
          {moveCount > 0 && messages.length === 0 && !isStreaming && (
            <button
              onClick={runFeedback}
              className="text-xs px-2 py-1 bg-blue-600 hover:bg-blue-500 text-white rounded transition-colors"
            >
              Analyze
            </button>
          )}
        </div>

        <div ref={scrollRef} className="flex-1 overflow-y-auto space-y-2 text-sm">
          {messages.length === 0 ? (
            <p className="text-gray-600 text-sm">
              {moveCount > 0
                ? 'Click Analyze to get feedback on your solve.'
                : 'Complete your solve to receive personalized feedback.'}
            </p>
          ) : (
            messages.map((msg) => (
              <div key={msg.id} className="whitespace-pre-wrap leading-relaxed text-gray-300">
                {msg.content}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
