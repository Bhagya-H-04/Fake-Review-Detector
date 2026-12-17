export type AppPage = 'home' | 'detect' | 'result' | 'dashboard' | 'history' | 'about' | 'notfound';

export interface AnalysisResult {
  id: number;
  date: string;
  review: string;
  prediction: 'Fake Review' | 'Genuine Review';
  confidence: number;
  trust_score: number;
  spam_score: number;
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  sentiment_emoji: string;
  word_count: number;
  char_count: number;
  detected_terms: string[];
  reason: string;
  recommendation: string;
  signals: {
    repeated_words: string[];
    upper_ratio: number;
    emoji_count: number;
    exclamation_count: number;
  };
}

export interface HistoryRecord {
  id: number;
  review: string;
  prediction: string;
  confidence: number;
  trust_score: number;
  sentiment: string;
  spam_score: number;
  date: string;
}

export interface ModelMetrics {
  accuracy: number;
  totalSamples: number;
  trainSamples: number;
  testSamples: number;
  confusionMatrix: [[number, number], [number, number]];
  precisionFake: number;
  recallFake: number;
  f1Fake: number;
  vocabularySize: number;
}

export interface DashboardStats {
  totalReviews: number;
  fakeReviews: number;
  genuineReviews: number;
  avgTrustScore: number;
  avgConfidence: number;
  daily: Array<{
    date: string;
    genuine: number;
    fake: number;
  }>;
  modelMetrics: ModelMetrics;
}
