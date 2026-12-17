import type { AppPage } from '../types';

interface NotFoundViewProps {
  onNavigate: (page: AppPage) => void;
}

export default function NotFoundView({ onNavigate }: NotFoundViewProps) {
  return (
    <section className="py-20 animate-fade-slide">
      <div className="max-w-lg mx-auto px-4 text-center">
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-10">
          <div className="text-5xl font-bold font-mono-tabular text-blue-600 dark:text-blue-400 mb-3">
            404
          </div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white mb-2">
            Page Not Found
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mb-6">
            The requested view does not exist. Return home or launch the AI Review Detector.
          </p>
          <div className="flex justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
            >
              Go Home
            </button>
            <button
              type="button"
              onClick={() => onNavigate('detect')}
              className="px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Open Detector
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
