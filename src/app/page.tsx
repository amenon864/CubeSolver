'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { MethodSelector } from '@/components/layout/MethodSelector';
import { useSessionStore } from '@/stores/sessionStore';
import type { SolvingMethod } from '@/types/method';

export default function HomePage() {
  const [selected, setSelected] = useState<SolvingMethod | null>(null);
  const setDeclaredMethod = useSessionStore((s) => s.setDeclaredMethod);
  const router = useRouter();

  function handleStart() {
    if (!selected) return;
    setDeclaredMethod(selected);
    router.push('/solve');
  }

  return (
    <main className="min-h-screen flex items-center justify-center bg-gray-950 px-4">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold text-white tracking-tight">CubeSolver</h1>
          <p className="mt-3 text-gray-400">
            Hold your Rubik&apos;s cube up to your webcam. We&apos;ll track your solve and
            give you feedback on your technique.
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-semibold text-gray-400 uppercase tracking-wider">
            Which method are you using?
          </h2>
          <MethodSelector selected={selected} onChange={setSelected} />
        </div>

        <button
          onClick={handleStart}
          disabled={!selected}
          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-gray-800 disabled:text-gray-600 text-white font-semibold text-lg transition-colors"
        >
          Start Solving
        </button>

        <p className="text-center text-xs text-gray-600">
          The app will ask for camera access when you start. Nothing is uploaded — all processing happens in your browser.
        </p>
      </div>
    </main>
  );
}
