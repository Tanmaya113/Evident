import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Evident — Evidence-Based Claim Verification',
};

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-slate-950 text-white relative overflow-hidden font-sans">
      {/* Background gradients */}
      <div className="absolute top-0 right-0 -mt-20 -mr-20 w-80 h-80 rounded-full bg-violet-600/10 blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none"></div>

      <div className="text-center max-w-2xl px-6 relative z-10 space-y-6">
        <div className="inline-flex h-12 w-12 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-600 items-center justify-center font-extrabold text-2xl text-white shadow-xl shadow-violet-500/15 mx-auto">
          E
        </div>

        <h1 className="text-5xl md:text-6xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          Evident
        </h1>

        <p className="text-base md:text-lg text-slate-400 max-w-md mx-auto leading-relaxed">
          AI-powered evidence-based claim verification platform for live conversations, videos,
          podcasts, and transcripts.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
          <Link
            href="/dashboard"
            className="w-full sm:w-auto px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 text-white font-semibold rounded-xl text-sm transition-all shadow-lg shadow-violet-600/25 flex items-center justify-center space-x-2"
          >
            <span>Enter Dashboard</span>
            <span>→</span>
          </Link>

          <Link
            href="/settings"
            className="w-full sm:w-auto px-6 py-3 bg-slate-900 border border-slate-800 hover:bg-slate-850 hover:border-slate-700 text-slate-300 font-medium rounded-xl text-sm transition-colors"
          >
            Manage Settings
          </Link>
        </div>

        <div className="pt-8">
          <div className="inline-flex items-center space-x-2 rounded-full border border-slate-800 bg-slate-900/60 backdrop-blur px-4 py-1.5 text-xs text-slate-400 shadow-inner">
            <span className="inline-block h-2 w-2 rounded-full bg-violet-500 animate-pulse" />
            <span>Sprint 2 — Identity Foundation Live</span>
          </div>
        </div>
      </div>
    </main>
  );
}
