import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  Bot,
  Database,
  Megaphone,
  ShieldCheck,
  Smile,
  Zap,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import type { AppPage } from '../types';

interface HomeViewProps {
  onNavigate: (page: AppPage) => void;
  onQuickAnalyze: (sampleText: string) => void;
}

const TYPING_PHRASES = [
  'TF-IDF Vectorization + Logistic Regression',
  'Real-Time Trust Score & Spam Detection',
  'Suspicious Phrase Highlighting & Sentiment Analysis',
];

const FEATURES = [
  {
    icon: Bot,
    title: 'AI Detection',
    description:
      'Classifies reviews using TF-IDF n-gram vectorization and Logistic Regression trained across 10 marketplace and service categories.',
  },
  {
    icon: ShieldCheck,
    title: 'Trust Score',
    description:
      'Computes a calibrated 0–100 reliability index from classifier confidence, word depth, repetition, and formatting patterns.',
  },
  {
    icon: Megaphone,
    title: 'Spam Analysis',
    description:
      'Flags promotional phrases, excessive uppercase lettering, repeated keywords, emoji bursts, and punctuation spikes.',
  },
  {
    icon: Smile,
    title: 'Sentiment Analysis',
    description:
      'Identifies emotional polarity as Positive, Negative, or Neutral so deceptive praise is separated from genuine feedback.',
  },
  {
    icon: Database,
    title: 'Review History',
    description:
      'Persists every inspection in SQLite with instant keyword search, row deletion, and one-click CSV reporting.',
  },
  {
    icon: Zap,
    title: 'Fast Prediction',
    description:
      'Delivers sub-second inference with detailed prediction reasoning, highlighted triggers, and buyer recommendations.',
  },
];

export default function HomeView({ onNavigate, onQuickAnalyze }: HomeViewProps) {
  const [phraseIdx, setPhraseIdx] = useState(0);
  const [charIdx, setCharIdx] = useState(0);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const current = TYPING_PHRASES[phraseIdx];
    const delay = !deleting && charIdx === current.length ? 1800 : deleting ? 28 : 44;

    const timer = window.setTimeout(() => {
      if (!deleting) {
        if (charIdx < current.length) {
          setCharIdx((c) => c + 1);
        } else {
          setDeleting(true);
        }
      } else {
        if (charIdx > 0) {
          setCharIdx((c) => c - 1);
        } else {
          setDeleting(false);
          setPhraseIdx((p) => (p + 1) % TYPING_PHRASES.length);
        }
      }
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phraseIdx, charIdx, deleting]);

  const typedText = TYPING_PHRASES[phraseIdx].slice(0, charIdx);

  return (
    <div className="animate-fade-slide">
      {/* Hero Section */}
      <section className="py-14 lg:py-20 border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-center">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500 dark:text-slate-400 mb-4">
                <span>Supervised NLP Pipeline</span>
                <span aria-hidden="true">·</span>
                <span>10 Product &amp; Service Sectors</span>
                <span aria-hidden="true">·</span>
                <span>SQLite Audit Trail</span>
              </div>

              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.12] [text-wrap:balance] max-w-2xl mb-5">
                AI-Based Fake Review Detection System
              </h1>

              <p className="text-lg text-slate-600 dark:text-slate-300 max-w-xl leading-relaxed mb-3">
                Identify fake product and service reviews using Artificial Intelligence.
              </p>

              <p className="h-6 text-sm font-semibold text-blue-600 dark:text-blue-400 font-mono-tabular mb-8">
                {typedText}
                <span className="inline-block w-0.5 h-4 bg-blue-600 dark:bg-blue-400 ml-1 align-middle" />
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('detect')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Start Detection</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <BarChart3 className="w-4 h-4" />
                  <span>View Dashboard</span>
                </button>
              </div>
            </div>

            {/* Interactive Comparison Mechanism Card */}
            <div className="lg:col-span-5 flex flex-col justify-center">
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-slate-200 dark:border-slate-800">
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    Sample Screening Output
                  </span>
                  <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                    Click a sample to test
                  </span>
                </div>

                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  <button
                    type="button"
                    onClick={() =>
                      onQuickAnalyze(
                        'BEST wireless mouse EVER!! 100% AMAZING quality and FREE shipping!! Buy now before limited offer ends, highly recommended to everyone!!'
                      )
                    }
                    className="w-full text-left py-4 group cursor-pointer"
                  >
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed mb-2.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      &ldquo;BEST wireless mouse EVER!! 100% AMAZING quality and FREE shipping!! Buy now before limited offer ends!!&rdquo;
                    </p>
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-red-600 dark:text-red-400">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        Fake Review
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Spam Signals · Excessive Caps &amp; Hype
                      </span>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      onQuickAnalyze(
                        'Bought this wireless mouse for my home office last month. Tracking is crisp on wood and clicks stay quiet, though the charging cable is slightly short.'
                      )
                    }
                    className="w-full text-left pt-4 group cursor-pointer"
                  >
                    <p className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed mb-2.5 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                      &ldquo;Bought this wireless mouse for my home office last month. Tracking is crisp on wood and clicks stay quiet, though the cable is slightly short.&rdquo;
                    </p>
                    <div className="flex items-center justify-between text-xs font-mono-tabular">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Genuine Review
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        Balanced Detail · High Trust
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Section */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl mb-10">
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight mb-2">
              Six-Layer Linguistic Verification
            </h2>
            <p className="text-slate-600 dark:text-slate-300">
              Every review passes through supervised classification, spam heuristics, sentiment scoring, and audit logging.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map((feature) => {
              const Icon = feature.icon;
              return (
                <div
                  key={feature.title}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 transition-transform duration-150 hover:-translate-y-1"
                >
                  <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-white mb-2">
                    {feature.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {feature.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
