import { Brain, Cpu, Layers, Rocket, Target } from 'lucide-react';

export default function AboutView() {
  return (
    <section className="py-12 animate-fade-slide">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl mb-10">
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white mb-2">
            About the System
          </h1>
          <p className="text-slate-600 dark:text-slate-300">
            Architecture, machine learning methodology, and roadmap behind the AI-Based Fake Review Detection System.
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-6 mb-6">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <Target className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Problem Statement
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Consumers depend on online reviews across e-commerce, restaurants, hotels, healthcare, and electronics.
              Incentivized praise and automated spam campaigns distort product ratings and mislead buyers.
              This application detects deceptive reviews by combining supervised NLP classification with transparent linguistic heuristics.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <Layers className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Objectives
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300 list-disc pl-5">
              <li>Classify reviews accurately into Genuine Review or Fake Review in real time.</li>
              <li>Compute a calibrated 0–100 Trust Score and 0–100 Spam Score for every inspection.</li>
              <li>Highlight promotional trigger words and evaluate review sentiment.</li>
              <li>Maintain a persistent SQLite audit log with search and CSV export.</li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <Cpu className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Technology Stack
              </h2>
            </div>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-300">
              <li>
                <strong className="text-slate-900 dark:text-white">Live Interactive App:</strong> React, TypeScript, Tailwind CSS, Chart.js, Node/Express, SQLite
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Python Flask Project:</strong> Flask, Bootstrap 5, Chart.js, Scikit-Learn, Pandas, NumPy, Joblib, NLTK, TextBlob
              </li>
              <li>
                <strong className="text-slate-900 dark:text-white">Database:</strong> SQLite (<span className="font-mono-tabular">reviews.db</span>)
              </li>
            </ul>
          </div>

          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <Brain className="w-5 h-5 text-amber-600 dark:text-amber-400" />
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Machine Learning Algorithm
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-3">
              Submitted text undergoes lowercasing, URL/punctuation stripping, and stopword removal before being encoded via{' '}
              <strong className="text-slate-900 dark:text-white">TF-IDF Vectorization</strong> (unigrams and bigrams).
            </p>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              A <strong className="text-slate-900 dark:text-white">Logistic Regression</strong> model trained on 600 labeled reviews across Amazon, Restaurant, Hotel, Mobile, Laptop, Movie, Food Delivery, Hospital, Travel, and Shopping domains outputs calibrated class probabilities.
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex items-center gap-2.5 mb-4">
            <Rocket className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">Future Scope</h2>
          </div>
          <div className="grid sm:grid-cols-3 gap-6 text-sm text-slate-600 dark:text-slate-300">
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                Transformer Models
              </h3>
              <p>Integrate BERT/RoBERTa embeddings for subtle sarcasm and LLM-authored review detection.</p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                Browser Extension
              </h3>
              <p>Audit live product pages on marketplaces directly inside the shopper&rsquo;s browser.</p>
            </div>
            <div>
              <h3 className="font-semibold text-slate-900 dark:text-white mb-1">
                Reviewer Behavior Graphs
              </h3>
              <p>Incorporate posting burst velocity, account age, and verified-purchase signals.</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
