import { useEffect, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import { Plus, RefreshCw } from 'lucide-react';
import type { AppPage, DashboardStats } from '../types';

interface DashboardViewProps {
  isDark: boolean;
  onNavigate: (page: AppPage) => void;
}

function AnimatedCounter({ value, suffix = '' }: { value: number; suffix?: string }) {
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (value === 0) {
      setDisplay(0);
      return;
    }
    let current = 0;
    const isFloat = !Number.isInteger(value);
    const steps = 18;
    const increment = value / steps;
    const timer = window.setInterval(() => {
      current += increment;
      if (current >= value) {
        setDisplay(value);
        window.clearInterval(timer);
      } else {
        setDisplay(isFloat ? Number(current.toFixed(1)) : Math.round(current));
      }
    }, 22);
    return () => window.clearInterval(timer);
  }, [value]);

  return (
    <span className="font-mono-tabular">
      {display}
      {suffix}
    </span>
  );
}

export default function DashboardView({ isDark, onNavigate }: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const pieCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const barCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const pieChartRef = useRef<Chart | null>(null);
  const barChartRef = useRef<Chart | null>(null);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/dashboard');
      if (!res.ok) throw new Error('Failed to load analytics');
      const data: DashboardStats = await res.json();
      setStats(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to fetch dashboard metrics');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDashboard();
  }, []);

  useEffect(() => {
    if (!stats) return;

    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';

    if (pieChartRef.current) {
      pieChartRef.current.destroy();
    }
    if (barChartRef.current) {
      barChartRef.current.destroy();
    }

    if (pieCanvasRef.current) {
      pieChartRef.current = new Chart(pieCanvasRef.current, {
        type: 'pie',
        data: {
          labels: ['Genuine Reviews', 'Fake Reviews'],
          datasets: [
            {
              data: [stats.genuineReviews, stats.fakeReviews],
              backgroundColor: ['#16a34a', '#dc2626'],
              borderColor: isDark ? '#0f172a' : '#ffffff',
              borderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, padding: 16 },
            },
          },
        },
      });
    }

    if (barCanvasRef.current) {
      barChartRef.current = new Chart(barCanvasRef.current, {
        type: 'bar',
        data: {
          labels: stats.daily.length ? stats.daily.map((d) => d.date) : ['Today'],
          datasets: [
            {
              label: 'Genuine',
              data: stats.daily.length ? stats.daily.map((d) => d.genuine) : [0],
              backgroundColor: '#16a34a',
              borderRadius: 6,
            },
            {
              label: 'Fake',
              data: stats.daily.length ? stats.daily.map((d) => d.fake) : [0],
              backgroundColor: '#dc2626',
              borderRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            x: {
              ticks: { color: textColor },
              grid: { display: false },
            },
            y: {
              beginAtZero: true,
              ticks: { color: textColor, precision: 0 },
              grid: { color: gridColor },
            },
          },
          plugins: {
            legend: {
              position: 'bottom',
              labels: { color: textColor, padding: 16 },
            },
          },
        },
      });
    }

    return () => {
      pieChartRef.current?.destroy();
      barChartRef.current?.destroy();
    };
  }, [stats, isDark]);

  return (
    <section className="py-12 animate-fade-slide">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Analytics Dashboard
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Real-time review classification metrics stored in SQLite.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => void loadDashboard()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('detect')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>New Detection</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        {loading && !stats ? (
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={i}
                className="h-28 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 animate-pulse"
              />
            ))}
          </div>
        ) : stats ? (
          <>
            {/* 5 Statistics Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-8">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Total Reviews
                </div>
                <div className="text-3xl font-bold text-slate-900 dark:text-white">
                  <AnimatedCounter value={stats.totalReviews} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Fake Reviews
                </div>
                <div className="text-3xl font-bold text-red-600 dark:text-red-400">
                  <AnimatedCounter value={stats.fakeReviews} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Genuine Reviews
                </div>
                <div className="text-3xl font-bold text-emerald-600 dark:text-emerald-400">
                  <AnimatedCounter value={stats.genuineReviews} />
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Average Trust Score
                </div>
                <div className="text-3xl font-bold text-blue-600 dark:text-blue-400">
                  <AnimatedCounter value={stats.avgTrustScore} />
                </div>
              </div>

              <div className="col-span-2 sm:col-span-1 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-2">
                  Average Confidence
                </div>
                <div className="text-3xl font-bold text-slate-900 dark:text-white">
                  <AnimatedCounter value={stats.avgConfidence} suffix="%" />
                </div>
              </div>
            </div>

            {/* Chart.js Row */}
            <div className="grid lg:grid-cols-12 gap-6 mb-8">
              <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                  Fake vs Genuine
                </h2>
                <div className="relative h-72 w-full">
                  <canvas ref={pieCanvasRef} />
                </div>
              </div>

              <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <h2 className="text-base font-bold text-slate-900 dark:text-white mb-4">
                  Daily Predictions
                </h2>
                <div className="relative h-72 w-full">
                  <canvas ref={barCanvasRef} />
                </div>
              </div>
            </div>

            {/* Model Benchmark Summary */}
            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800 mb-4">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  TF-IDF + Logistic Regression Evaluation ({stats.modelMetrics.totalSamples}-Review Corpus)
                </h2>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  {stats.modelMetrics.vocabularySize} n-gram features · 80/20 stratified split
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-6 text-sm">
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Test Accuracy</div>
                  <div className="text-xl font-bold font-mono-tabular text-emerald-600 dark:text-emerald-400">
                    {stats.modelMetrics.accuracy}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Precision (Fake)</div>
                  <div className="text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {stats.modelMetrics.precisionFake}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Recall (Fake)</div>
                  <div className="text-xl font-bold font-mono-tabular text-slate-900 dark:text-white">
                    {stats.modelMetrics.recallFake}%
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">
                    Confusion Matrix [TN/FP · FN/TP]
                  </div>
                  <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white">
                    [{stats.modelMetrics.confusionMatrix[0][0]}, {stats.modelMetrics.confusionMatrix[0][1]}] · [
                    {stats.modelMetrics.confusionMatrix[1][0]}, {stats.modelMetrics.confusionMatrix[1][1]}]
                  </div>
                </div>
              </div>
            </div>
          </>
        ) : null}
      </div>
    </section>
  );
}
