import { useState, type FormEvent } from 'react';
import { Loader2, SearchCheck, RotateCcw, AlertCircle } from 'lucide-react';

interface DetectorViewProps {
  initialText?: string;
  onAnalyze: (reviewText: string) => Promise<void>;
  isLoading: boolean;
  error: string | null;
}

const SAMPLE_REVIEWS = [
  {
    label: 'Amazon Electronics (Genuine)',
    text: 'The USB-C hub arrived two days after ordering and works quietly on my desk. Build quality is solid plastic, though the power cable could be slightly longer.',
  },
  {
    label: 'Promotional Spam (Fake)',
    text: 'BEST PRODUCT EVER!! 100% AMAZING quality and FREE bonus gift!! Limited offer, guaranteed instant perfection, highly recommended to everyone!! BUY NOW!!',
  },
  {
    label: 'Hotel Stay (Genuine)',
    text: 'Stayed three nights in the deluxe room. Bed linens were clean and street noise was minimal on the fourth floor. Wi-Fi slowed down slightly at night.',
  },
  {
    label: 'Food Delivery (Fake)',
    text: 'WOW FASTEST BEST DELIVERY EVER!! 100% HOT biryani order!! Free delivery coupon, instant arrival, cheap prices, order right now limited offer!!',
  },
];

export default function DetectorView({
  initialText = '',
  onAnalyze,
  isLoading,
  error,
}: DetectorViewProps) {
  const [text, setText] = useState(initialText);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = text.trim();
    if (trimmed.length < 5) {
      setValidationError('Please enter at least 5 characters before analyzing.');
      return;
    }
    setValidationError(null);
    await onAnalyze(trimmed);
  };

  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  return (
    <section className="py-12 animate-fade-slide">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
            AI Review Authenticity Detector
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Paste an online product or service review to evaluate genuineness, trust score, spam triggers, and sentiment.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 shadow-sm">
          {(error || validationError) && (
            <div
              role="alert"
              className="mb-6 flex items-center gap-2.5 rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-700 dark:text-red-300"
            >
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError || error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="mb-4">
              <div className="flex items-center justify-between mb-2">
                <label
                  htmlFor="review-textarea"
                  className="text-sm font-semibold text-slate-900 dark:text-white"
                >
                  Review Text
                </label>
                <span className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                  {wordCount} words · {text.length} chars
                </span>
              </div>

              <textarea
                id="review-textarea"
                rows={7}
                value={text}
                onChange={(e) => {
                  setText(e.target.value);
                  if (validationError && e.target.value.trim().length >= 5) {
                    setValidationError(null);
                  }
                }}
                placeholder="Paste review here..."
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 px-4 py-3.5 text-base text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-transparent transition-shadow"
              />
            </div>

            <div className="mb-6">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2.5">
                Quick Sample Presets
              </div>
              <div className="flex flex-wrap gap-2">
                {SAMPLE_REVIEWS.map((sample) => (
                  <button
                    key={sample.label}
                    type="button"
                    onClick={() => {
                      setText(sample.text);
                      setValidationError(null);
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {sample.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={isLoading}
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Analyzing Review...</span>
                  </>
                ) : (
                  <>
                    <SearchCheck className="w-4 h-4" />
                    <span>Analyze Review</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setText('');
                  setValidationError(null);
                }}
                disabled={isLoading}
                className="inline-flex items-center gap-2 px-4 py-3 rounded-xl text-sm font-medium border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Clear</span>
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
