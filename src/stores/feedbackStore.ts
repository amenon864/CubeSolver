import { create } from 'zustand';
import { immer } from 'zustand/middleware/immer';
import type { FeedbackMessage } from '@/types/session';

interface FeedbackStore {
  messages: FeedbackMessage[];
  isStreaming: boolean;
  currentChunk: string;

  startStream: () => string; // returns new message id
  appendChunk: (id: string, chunk: string) => void;
  finalizeStream: (id: string) => void;
  reset: () => void;
}

export const useFeedbackStore = create<FeedbackStore>()(
  immer((set, get) => ({
    messages: [],
    isStreaming: false,
    currentChunk: '',

    startStream: () => {
      const id = crypto.randomUUID();
      set((s) => {
        s.messages.push({ id, content: '', isStreaming: true, timestamp: Date.now() });
        s.isStreaming = true;
      });
      return id;
    },

    appendChunk: (id, chunk) => set((s) => {
      const msg = s.messages.find((m) => m.id === id);
      if (msg) msg.content += chunk;
    }),

    finalizeStream: (id) => set((s) => {
      const msg = s.messages.find((m) => m.id === id);
      if (msg) msg.isStreaming = false;
      s.isStreaming = false;
    }),

    reset: () => set((s) => {
      s.messages = [];
      s.isStreaming = false;
      s.currentChunk = '';
    }),
  }))
);
