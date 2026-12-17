import { useEffect, useMemo, useState } from 'react';
import { Download, Plus, Search, Trash2, AlertTriangle, CheckCircle2, FolderOpen } from 'lucide-react';
import type { AppPage, HistoryRecord } from '../types';

interface HistoryViewProps {
  onNavigate: (page: AppPage) => void;
}

export default function HistoryView({ onNavigate }: HistoryViewProps) {
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'Fake Review' | 'Genuine Review'>('all');
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchHistory = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch('/api/history');
      if (!res.ok) throw new Error('Failed to load prediction history');
      const data = (await res.json()) as { records: HistoryRecord[] };
      setRecords(data.records || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchHistory();
  }, []);

  const handleDelete = async (id: number) => {
    try {
      setDeletingId(id);
      const res = await fetch(`/api/history/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Failed to delete record');
      setRecords((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete record');
    } finally {
      setDeletingId(null);
    }
  };

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return records.filter((row) => {
      if (filterType !== 'all' && row.prediction !== filterType) return false;
      if (!q) return true;
      return (
        row.review.toLowerCase().includes(q) ||
        row.prediction.toLowerCase().includes(q) ||
        row.date.toLowerCase().includes(q) ||
        String(row.id).includes(q)
      );
    });
  }, [records, searchQuery, filterType]);

  return (
    <section className="py-12 animate-fade-slide">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              Prediction History
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
              Search, audit, manage, or export stored review predictions from SQLite.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <a
              href="/api/download"
              download="fake_review_history.csv"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-emerald-600/30 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-4 h-4" />
              <span>Download CSV</span>
            </a>

            <button
              type="button"
              onClick={() => onNavigate('detect')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Analyze Review</span>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 p-4 text-sm text-red-700 dark:text-red-300">
            {error}
          </div>
        )}

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
          {/* Toolbar */}
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search review text, verdict, or date..."
                className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800">
                {(['all', 'Genuine Review', 'Fake Review'] as const).map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilterType(tab)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      filterType === tab
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {tab === 'all' ? 'All' : tab === 'Genuine Review' ? 'Genuine' : 'Fake'}
                  </button>
                ))}
              </div>

              <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                {filteredRecords.length} record(s)
              </span>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-11 rounded-lg bg-slate-100 dark:bg-slate-800 animate-pulse" />
              ))}
            </div>
          ) : filteredRecords.length === 0 ? (
            <div className="py-16 px-6 text-center">
              <FolderOpen className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-slate-900 dark:text-white mb-1">
                No Matching Predictions Found
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-300 mb-5">
                {records.length === 0
                  ? 'Run your first review inspection to populate prediction history.'
                  : 'Try clearing your search filter or switching tabs.'}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('detect')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer"
              >
                Start Detection
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-slate-50/70 dark:bg-slate-950/60">
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Review</th>
                    <th className="py-3 px-4">Prediction</th>
                    <th className="py-3 px-4 text-right">Confidence</th>
                    <th className="py-3 px-4 text-right">Trust Score</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-sm">
                  {filteredRecords.map((row) => {
                    const isFake = row.prediction === 'Fake Review';
                    return (
                      <tr
                        key={row.id}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          #{row.id}
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          <p
                            className="text-slate-800 dark:text-slate-200 line-clamp-2"
                            title={row.review}
                          >
                            {row.review}
                          </p>
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 font-semibold text-xs ${
                              isFake
                                ? 'text-red-600 dark:text-red-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {isFake ? (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            )}
                            {row.prediction}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-slate-900 dark:text-white whitespace-nowrap">
                          {row.confidence}%
                        </td>
                        <td className="py-3 px-4 text-right font-mono-tabular text-slate-900 dark:text-white whitespace-nowrap">
                          {row.trust_score}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {row.date}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void handleDelete(row.id)}
                            disabled={deletingId === row.id}
                            aria-label={`Delete record ${row.id}`}
                            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/50 disabled:opacity-50 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
