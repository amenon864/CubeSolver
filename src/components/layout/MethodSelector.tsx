'use client';
import type { SolvingMethod } from '@/types/method';

const METHODS: { value: SolvingMethod; label: string; description: string }[] = [
  {
    value: 'CFOP',
    label: 'CFOP (Fridrich)',
    description: 'Cross → F2L → OLL → PLL. The most popular speedsolving method.',
  },
  {
    value: 'Roux',
    label: 'Roux',
    description: 'Left Block → Right Block → CMLL → LSE. Block-building method.',
  },
  {
    value: 'ZZ',
    label: 'ZZ',
    description: 'EOLine → F2L → LL. Edge orientation first.',
  },
  {
    value: 'LBL',
    label: 'Beginner (LBL)',
    description: 'Layer by Layer. Start here if you\'re new to speedsolving.',
  },
];

interface MethodSelectorProps {
  selected: SolvingMethod | null;
  onChange: (method: SolvingMethod) => void;
}

export function MethodSelector({ selected, onChange }: MethodSelectorProps) {
  return (
    <div className="grid grid-cols-1 gap-3">
      {METHODS.map((m) => (
        <button
          key={m.value}
          onClick={() => onChange(m.value)}
          className={`text-left p-4 rounded-xl border-2 transition-all ${
            selected === m.value
              ? 'border-blue-500 bg-blue-500/10'
              : 'border-gray-700 hover:border-gray-500 bg-gray-900/50'
          }`}
        >
          <p className="font-semibold text-white">{m.label}</p>
          <p className="text-sm text-gray-400 mt-1">{m.description}</p>
        </button>
      ))}
    </div>
  );
}
