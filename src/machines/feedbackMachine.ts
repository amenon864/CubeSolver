import { setup, assign, fromPromise } from 'xstate';
import type { SessionState } from '@/types/session';

export interface FeedbackContext {
  sessionSnapshot: SessionState | null;
  streamedText: string;
  error: string | null;
}

export type FeedbackEvent =
  | { type: 'FETCH'; session: SessionState }
  | { type: 'CHUNK'; text: string }
  | { type: 'COMPLETE' }
  | { type: 'ERROR'; message: string }
  | { type: 'RESET' };

export const feedbackMachine = setup({
  types: {} as {
    context: FeedbackContext;
    events: FeedbackEvent;
  },
  actions: {
    setSession: assign(({ event }) => {
      if (event.type !== 'FETCH') return {};
      return { sessionSnapshot: event.session, streamedText: '', error: null };
    }),
    appendChunk: assign(({ context, event }) => {
      if (event.type !== 'CHUNK') return {};
      return { streamedText: context.streamedText + event.text };
    }),
    setError: assign(({ event }) => {
      if (event.type !== 'ERROR') return {};
      return { error: event.message };
    }),
    reset: assign(() => ({
      sessionSnapshot: null,
      streamedText: '',
      error: null,
    })),
  },
}).createMachine({
  id: 'feedback',
  initial: 'idle',
  context: {
    sessionSnapshot: null,
    streamedText: '',
    error: null,
  },
  states: {
    idle: {
      on: {
        FETCH: { actions: 'setSession', target: 'streaming' },
      },
    },
    streaming: {
      on: {
        CHUNK: { actions: 'appendChunk' },
        COMPLETE: 'done',
        ERROR: { actions: 'setError', target: 'error' },
        RESET: { actions: 'reset', target: 'idle' },
      },
    },
    done: {
      on: { RESET: { actions: 'reset', target: 'idle' } },
    },
    error: {
      on: { RESET: { actions: 'reset', target: 'idle' } },
    },
  },
});
