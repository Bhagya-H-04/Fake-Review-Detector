import { Fragment } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Highlighter,
  History,
  Lightbulb,
} from 'lucide-react';
import type { AnalysisResult, AppPage } from '../types';

interface ResultViewProps {
  result: AnalysisResult;
  onNavigate: (page: AppPage) => void;
}

function renderHighlightedReview(review: string, terms: string[]) {
  if (terms.length === 0) {
    return <span>{review}</span>;
  }
  const escaped = terms
    .slice()
    .sort((a, b) => b.length - a.length)
    .map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const regex = new RegExp(`(${escaped.join('|')})`, 'gi');
  const parts = review.split(regex);

  return parts.map((part, idx) => {
    const isMatch = terms.some((t) => t.toLowerCase() === part.toLowerCase());
    if (isMatch) {
      return (
        <mark
          key={idx}
          className="bg-amber-200/80 dark:bg-amber-500/30 text-slate-900 dark:text-amber-100 px-1.5 py-0.5 rounded font-semibold"
        >
          {part}
        </mark>
      );
    }
    return <Fragment key={idx}>{part}</Fragment>;
  });
}

export default function ResultView({ result, onNavigate }: ResultViewProps) {
  const isFake = result.prediction === 'Fake Review';

  const trustBarColor =
    result.trust_score >= 70
      ? 'bg-emerald-600'
      : result.trust_score >= 45
        ? 'bg-amber-500'
        : 'bg-red-600';

  const spamBarColor =
    result.spam_score <= 25
      ? 'bg-emerald-600'
      : result.spam_score <= 55
        ? 'bg-amber-500'
        : 'bg-red-600';

  const trustTextColor =
    result.trust_score >= 70
      ? 'text-emerald-600 dark:text-emerald-400'
      : result.trust_score >= 45
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  const spamTextColor =
    result.spam_score <= 25
      ? 'text-emerald-600 dark:text-emerald-400'
      : result.spam_score <= 55
        ? 'text-amber-600 dark:text-amber-400'
        : 'text-red-600 dark:text-red-400';

  const sentimentColor =
    result.sentiment === 'Positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : result.sentiment === 'Negative'
        ? 'text-red-600 dark:text-red-400'
        : 'text-amber-600 dark:text-amber-400';

  return (
    <section className="py-12 animate-fade-slide">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
              AI Detection Report
            </h1>
            <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400 mt-1">
              Record #{result.id} · Analyzed {result.date}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('detect')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Analyze Another</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('history')}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <History className="w-4 h-4" />
              <span>View History</span>
            </button>
          </div>
        </div>

        {/* Verdict Summary Strip */}
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 mb-6">
          <div className="grid lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-7">
              <div className="flex items-center gap-3.5 mb-3">
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    isFake
                      ? 'bg-red-50 dark:bg-red-950/60 text-red-600 dark:text-red-400'
                      : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {isFake ? (
                    <AlertTriangle className="w-6 h-6" />
                  ) : (
                    <CheckCircle2 className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Model Prediction
                  </div>
                  <h2
                    className={`text-2xl font-bold ${
                      isFake
                        ? 'text-red-600 dark:text-red-400'
                        : 'text-emerald-600 dark:text-emerald-400'
                    }`}
                  >
                    {result.prediction}
                  </h2>
                </div>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                <span className="font-semibold text-slate-900 dark:text-white">
                  Reason of prediction:{' '}
                </span>
                {result.reason}
              </p>
            </div>

            <div className="lg:col-span-5 grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl py-4">
              <div className="px-3 text-center">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Confidence</div>
                <div
                  className={`text-2xl font-bold font-mono-tabular ${
                    isFake
                      ? 'text-red-600 dark:text-red-400'
                      : 'text-emerald-600 dark:text-emerald-400'
                  }`}
                >
                  {result.confidence}%
                </div>
              </div>
              <div className="px-3 text-center">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Trust Score</div>
                <div className={`text-2xl font-bold font-mono-tabular ${trustTextColor}`}>
                  {result.trust_score}
                </div>
              </div>
              <div className="px-3 text-center">
                <div className="text-xs text-slate-500 dark:text-slate-400 mb-1">Spam Score</div>
                <div className={`text-2xl font-bold font-mono-tabular ${spamTextColor}`}>
                  {result.spam_score}%
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Detail Split */}
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Left: AI Highlighted Analysis & Original Review */}
          <div className="lg:col-span-7 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col gap-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                <Highlighter className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  AI Highlighted Text
                </h3>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {renderHighlightedReview(result.review, result.detected_terms)}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                Original Review
              </h4>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {result.review}
              </p>
            </div>

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <h4 className="text-sm font-semibold text-slate-900 dark:text-white mb-2">
                Detected Suspicious Words
              </h4>
              {result.detected_terms.length > 0 ? (
                <p className="text-sm font-medium text-amber-700 dark:text-amber-300">
                  {result.detected_terms.join(' · ')}
                </p>
              ) : (
                <p className="text-sm text-emerald-600 dark:text-emerald-400">
                  No promotional trigger words detected.
                </p>
              )}
            </div>
          </div>

          {/* Right: Breakdown, Counts & Recommendation */}
          <div className="lg:col-span-5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between gap-6">
            <div className="space-y-5">
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Linguistic Metrics
              </h3>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Trust Score (0–100)</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                    {result.trust_score} / 100
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${trustBarColor}`}
                    style={{ width: `${result.trust_score}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1.5">
                  <span className="text-slate-600 dark:text-slate-300">Spam Score (0–100)</span>
                  <span className="font-mono-tabular font-semibold text-slate-900 dark:text-white">
                    {result.spam_score} / 100
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${spamBarColor}`}
                    style={{ width: `${result.spam_score}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 divide-x divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl py-3.5">
                <div className="px-3 text-center">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Sentiment</div>
                  <div className={`text-sm font-bold mt-1 ${sentimentColor}`}>
                    {result.sentiment} {result.sentiment_emoji}
                  </div>
                </div>
                <div className="px-3 text-center">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Word Count</div>
                  <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white mt-1">
                    {result.word_count}
                  </div>
                </div>
                <div className="px-3 text-center">
                  <div className="text-xs text-slate-500 dark:text-slate-400">Characters</div>
                  <div className="text-base font-bold font-mono-tabular text-slate-900 dark:text-white mt-1">
                    {result.char_count}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs text-slate-600 dark:text-slate-300 pt-2">
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span>Uppercase Ratio</span>
                  <span className="font-mono-tabular font-semibold">{result.signals.upper_ratio}%</span>
                </div>
                <div className="flex justify-between border-b border-slate-100 dark:border-slate-800 pb-2">
                  <span>Exclamation Marks</span>
                  <span className="font-mono-tabular font-semibold">
                    {result.signals.exclamation_count}
                  </span>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white mb-1.5">
                <Lightbulb className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>Recommendation</span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {result.recommendation}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
