import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'CubeSolver — Real-time Rubik\'s Cube Coach',
  description: 'Solve a Rubik\'s cube on webcam and get instant feedback on your technique.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
