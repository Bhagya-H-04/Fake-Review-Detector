import { useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import HomeView from './components/HomeView';
import DetectorView from './components/DetectorView';
import ResultView from './components/ResultView';
import DashboardView from './components/DashboardView';
import HistoryView from './components/HistoryView';
import AboutView from './components/AboutView';
import NotFoundView from './components/NotFoundView';
import type { AnalysisResult, AppPage } from './types';

function resolvePageFromHash(): AppPage {
  const raw = window.location.hash.replace(/^#\/?/, '').trim().toLowerCase();
  if (!raw || raw === 'home') return 'home';
  if (raw === 'detect') return 'detect';
  if (raw === 'dashboard') return 'dashboard';
  if (raw === 'history') return 'history';
  if (raw === 'about') return 'about';
  return 'notfound';
}

export default function App() {
  const [currentPage, setCurrentPage] = useState<AppPage>(() => resolvePageFromHash());
  const [isDark, setIsDark] = useState<boolean>(() => {
    const saved = localStorage.getItem('verireview_theme');
    return saved === 'dark';
  });

  const [prefillText, setPrefillText] = useState('');
  const [latestResult, setLatestResult] = useState<AnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [detectError, setDetectError] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
      localStorage.setItem('verireview_theme', 'dark');
    } else {
      root.classList.remove('dark');
      localStorage.setItem('verireview_theme', 'light');
    }
  }, [isDark]);

  useEffect(() => {
    const onHashChange = () => {
      const next = resolvePageFromHash();
      setCurrentPage(next);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: AppPage) => {
    setCurrentPage(page);
    if (page !== 'result') {
      window.location.hash = page === 'home' ? '' : `#/${page}`;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAnalyze = async (reviewText: string) => {
    try {
      setIsAnalyzing(true);
      setDetectError(null);
      const res = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ review: reviewText }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to analyze review');
      }
      setLatestResult(data as AnalysisResult);
      setPrefillText(reviewText);
      setCurrentPage('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setDetectError(err instanceof Error ? err.message : 'Analysis failed');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleQuickAnalyze = (sampleText: string) => {
    setPrefillText(sampleText);
    void handleAnalyze(sampleText);
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        currentPage={currentPage}
        onNavigate={navigate}
        isDark={isDark}
        onToggleTheme={() => setIsDark((d) => !d)}
      />

      <main className="flex-1">
        {currentPage === 'home' && (
          <HomeView onNavigate={navigate} onQuickAnalyze={handleQuickAnalyze} />
        )}
        {currentPage === 'detect' && (
          <DetectorView
            key={prefillText}
            initialText={prefillText}
            onAnalyze={handleAnalyze}
            isLoading={isAnalyzing}
            error={detectError}
          />
        )}
        {currentPage === 'result' && latestResult && (
          <ResultView result={latestResult} onNavigate={navigate} />
        )}
        {currentPage === 'result' && !latestResult && (
          <DetectorView
            initialText={prefillText}
            onAnalyze={handleAnalyze}
            isLoading={isAnalyzing}
            error={detectError}
          />
        )}
        {currentPage === 'dashboard' && (
          <DashboardView isDark={isDark} onNavigate={navigate} />
        )}
        {currentPage === 'history' && <HistoryView onNavigate={navigate} />}
        {currentPage === 'about' && <AboutView />}
        {currentPage === 'notfound' && <NotFoundView onNavigate={navigate} />}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>&copy; 2026 AI-Based Fake Review Detection System.</p>
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => navigate('detect')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Detector
            </button>
            <button
              type="button"
              onClick={() => navigate('dashboard')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              Dashboard
            </button>
            <button
              type="button"
              onClick={() => navigate('history')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              History
            </button>
            <button
              type="button"
              onClick={() => navigate('about')}
              className="hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
            >
              About
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
