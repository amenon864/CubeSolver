import { useCallback } from 'react';
import { useCubeStore } from '@/stores/cubeStore';
import { useSessionStore } from '@/stores/sessionStore';
import { useFeedbackStore } from '@/stores/feedbackStore';
import { generateFeedback } from '@/lib/feedback/feedbackEngine';

export function useFeedback() {
  const moveHistory = useCubeStore((s) => s.moveHistory);
  const { detectedMethod, declaredMethod } = useSessionStore();
  const { startStream, appendChunk, finalizeStream } = useFeedbackStore();

  const runFeedback = useCallback(() => {
    if (!detectedMethod) return;

    const items = generateFeedback(moveHistory, detectedMethod, declaredMethod);
    const id = startStream();

    // Simulate progressive reveal so the panel feels responsive
    let delay = 0;
    for (const item of items) {
      const icon = item.level === 'good' ? '✓' : item.level === 'warn' ? '⚠' : '→';
      const prefix = item.phase ? `[${item.phase}] ` : '';
      const line = `${icon} ${prefix}${item.message}\n\n`;
      setTimeout(() => appendChunk(id, line), delay);
      delay += 120;
    }
    setTimeout(() => finalizeStream(id), delay + 50);
  }, [moveHistory, detectedMethod, declaredMethod, startStream, appendChunk, finalizeStream]);

  return { runFeedback };
}
