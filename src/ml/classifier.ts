import fs from 'node:fs';
import path from 'node:path';

export interface DatasetRow {
  review: string;
  label: number; // 0 = Genuine, 1 = Fake
  category: string;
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

export interface ReviewAnalysis {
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

const STOPWORDS = new Set([
  'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your',
  'yours', 'yourself', 'yourselves', 'he', 'him', 'his', 'himself', 'she',
  'her', 'hers', 'herself', 'it', 'its', 'itself', 'they', 'them', 'their',
  'theirs', 'themselves', 'what', 'which', 'who', 'whom', 'this', 'that',
  'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'a', 'an',
  'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until', 'while', 'of',
  'at', 'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through',
  'during', 'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down',
  'in', 'out', 'on', 'off', 'over', 'under', 'again', 'further', 'then',
  'once', 'here', 'there', 'when', 'where', 'why', 'how', 'all', 'any',
  'both', 'each', 'few', 'more', 'most', 'other', 'some', 'such', 'no',
  'nor', 'not', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 's',
  't', 'can', 'will', 'just', 'don', 'should', 'now',
]);

export const SUSPICIOUS_TERMS = [
  'free',
  'best',
  'amazing',
  'guaranteed',
  '100%',
  'excellent',
  'limited offer',
  'highly recommended',
  'cheap',
  'instant',
  'buy now',
  'must buy',
  'unbelievable',
  'miracle',
  'life changing',
  'click here',
  'five stars',
  'order immediately',
  'discount',
  'perfect',
];

const POSITIVE_LEXICON = new Set([
  'good', 'great', 'solid', 'clean', 'fresh', 'smooth', 'helpful',
  'comfortable', 'reliable', 'friendly', 'nice', 'enjoyed', 'clear',
  'timely', 'best', 'amazing', 'excellent', 'perfect', 'satisfied',
  'worth', 'sharp', 'accurate', 'quiet', 'durable', 'practical',
]);

const NEGATIVE_LEXICON = new Set([
  'bad', 'poor', 'broken', 'late', 'cold', 'rude', 'slow', 'overpriced',
  'dated', 'noisy', 'damaged', 'blurry', 'grainy', 'unusable', 'disappointed',
  'returned', 'terrible', 'awful', 'worst', 'defective', 'throttles',
  'stiffer', 'rattled', 'crowded', 'lukewarm', 'salty', 'scuffed',
]);

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current);
  return result;
}

export function loadCsvDataset(csvPath: string): DatasetRow[] {
  const raw = fs.readFileSync(csvPath, 'utf-8');
  const lines = raw.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rows: DatasetRow[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length >= 2) {
      const review = cols[0].trim();
      const label = Number.parseInt(cols[1], 10);
      const category = (cols[2] || 'General').trim();
      if (review && (label === 0 || label === 1)) {
        rows.push({ review, label, category });
      }
    }
  }
  return rows;
}

export function preprocessTokens(text: string): string[] {
  const normalized = text
    .toLowerCase()
    .replace(/https?:\/\/\S+|www\.\S+/g, ' ')
    .replace(/[^\w\s]/g, ' ')
    .replace(/\d+/g, ' ');
  return normalized
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOPWORDS.has(w));
}

function extractNgrams(tokens: string[]): string[] {
  const ngrams = [...tokens];
  for (let i = 0; i < tokens.length - 1; i++) {
    ngrams.push(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return ngrams;
}

function sigmoid(z: number): number {
  if (z > 35) return 1;
  if (z < -35) return 0;
  return 1 / (1 + Math.exp(-z));
}

export class TfidfLogisticModel {
  private vocab: Map<string, number> = new Map();
  private idf: Float64Array = new Float64Array(0);
  private weights: Float64Array = new Float64Array(0);
  private bias = 0;
  public metrics: ModelMetrics;

  constructor(datasetPath: string) {
    const rows = loadCsvDataset(datasetPath);
    this.metrics = this.trainAndEvaluate(rows);
  }

  private vectorize(text: string): Map<number, number> {
    const tokens = extractNgrams(preprocessTokens(text));
    const counts = new Map<number, number>();
    for (const tok of tokens) {
      const idx = this.vocab.get(tok);
      if (idx !== undefined) {
        counts.set(idx, (counts.get(idx) ?? 0) + 1);
      }
    }
    let normSq = 0;
    const vec = new Map<number, number>();
    const total = Math.max(tokens.length, 1);
    for (const [idx, count] of counts.entries()) {
      const tf = count / total;
      const val = tf * this.idf[idx];
      vec.set(idx, val);
      normSq += val * val;
    }
    const norm = Math.sqrt(normSq);
    if (norm > 0) {
      for (const [idx, val] of vec.entries()) {
        vec.set(idx, val / norm);
      }
    }
    return vec;
  }

  private trainAndEvaluate(rows: DatasetRow[]): ModelMetrics {
    // Stratified 80/20 split
    const genuine = rows.filter((r) => r.label === 0);
    const fake = rows.filter((r) => r.label === 1);
    const splitG = Math.floor(genuine.length * 0.8);
    const splitF = Math.floor(fake.length * 0.8);

    const trainRows = [...genuine.slice(0, splitG), ...fake.slice(0, splitF)];
    const testRows = [...genuine.slice(splitG), ...fake.slice(splitF)];

    // Build vocabulary (max 3000 features by document frequency)
    const docFreq = new Map<string, number>();
    const trainTokens = trainRows.map((r) => extractNgrams(preprocessTokens(r.review)));
    for (const toks of trainTokens) {
      const unique = new Set(toks);
      for (const t of unique) {
        docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
      }
    }

    const sortedTerms = Array.from(docFreq.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3000);

    this.vocab = new Map();
    this.idf = new Float64Array(sortedTerms.length);
    const nDocs = trainRows.length;
    sortedTerms.forEach(([term, df], idx) => {
      this.vocab.set(term, idx);
      this.idf[idx] = Math.log((1 + nDocs) / (1 + df)) + 1;
    });

    const trainVecs = trainRows.map((r) => this.vectorize(r.review));
    const vocabSize = this.vocab.size;
    this.weights = new Float64Array(vocabSize);
    this.bias = 0;

    // Logistic Regression via gradient descent with L2 regularization
    const lr = 0.85;
    const reg = 0.0008;
    const epochs = 180;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const gradW = new Float64Array(vocabSize);
      let gradB = 0;
      for (let i = 0; i < trainVecs.length; i++) {
        const vec = trainVecs[i];
        const y = trainRows[i].label;
        let z = this.bias;
        for (const [idx, val] of vec.entries()) {
          z += this.weights[idx] * val;
        }
        const err = sigmoid(z) - y;
        gradB += err;
        for (const [idx, val] of vec.entries()) {
          gradW[idx] += err * val;
        }
      }
      const invN = 1 / trainVecs.length;
      this.bias -= lr * gradB * invN;
      for (let j = 0; j < vocabSize; j++) {
        this.weights[j] -= lr * (gradW[j] * invN + reg * this.weights[j]);
      }
    }

    // Evaluate on test set
    let tn = 0;
    let fp = 0;
    let fn = 0;
    let tp = 0;
    for (const row of testRows) {
      const fakeProb = this.predictFakeProbability(row.review);
      const pred = fakeProb >= 0.5 ? 1 : 0;
      if (row.label === 0 && pred === 0) tn++;
      else if (row.label === 0 && pred === 1) fp++;
      else if (row.label === 1 && pred === 0) fn++;
      else tp++;
    }

    const accuracy = Number((((tp + tn) / Math.max(testRows.length, 1)) * 100).toFixed(2));
    const precisionFake = Number(((tp / Math.max(tp + fp, 1)) * 100).toFixed(2));
    const recallFake = Number(((tp / Math.max(tp + fn, 1)) * 100).toFixed(2));
    const f1Fake = Number(
      ((2 * precisionFake * recallFake) / Math.max(precisionFake + recallFake, 0.001)).toFixed(2)
    );

    return {
      accuracy,
      totalSamples: rows.length,
      trainSamples: trainRows.length,
      testSamples: testRows.length,
      confusionMatrix: [
        [tn, fp],
        [fn, tp],
      ],
      precisionFake,
      recallFake,
      f1Fake,
      vocabularySize: vocabSize,
    };
  }

  public predictFakeProbability(text: string): number {
    const vec = this.vectorize(text);
    let z = this.bias;
    for (const [idx, val] of vec.entries()) {
      z += this.weights[idx] * val;
    }
    return sigmoid(z);
  }

  public analyzeReview(text: string): ReviewAnalysis {
    const trimmed = text.trim();
    const fakeProb = this.predictFakeProbability(trimmed);
    const genuineProb = 1 - fakeProb;

    // Detect suspicious terms
    const lower = trimmed.toLowerCase();
    const detectedTerms: string[] = [];
    for (const term of SUSPICIOUS_TERMS) {
      const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = /^[a-z0-9 ]+$/i.test(term)
        ? new RegExp(`\\b${escaped}\\b`, 'i')
        : new RegExp(escaped, 'i');
      if (regex.test(lower)) {
        detectedTerms.push(
          term === '100%'
            ? '100%'
            : term.replace(/\b\w/g, (c) => c.toUpperCase())
        );
      }
    }

    // Linguistic & spam signals
    const words = trimmed.toLowerCase().match(/\b[a-z0-9]+\b/g) || [];
    const wordCount = words.length;
    const charCount = trimmed.length;

    const freq = new Map<string, number>();
    for (const w of words) {
      freq.set(w, (freq.get(w) ?? 0) + 1);
    }
    const repeatedWords = Array.from(freq.entries())
      .filter(([w, c]) => c >= 3 && w.length > 2)
      .map(([w]) => w);
    const repeatedPenalty = Math.min(repeatedWords.length * 12, 25);

    const alphaChars = trimmed.match(/[a-zA-Z]/g) || [];
    const upperChars = trimmed.match(/[A-Z]/g) || [];
    const upperRatio = alphaChars.length > 0 ? upperChars.length / alphaChars.length : 0;
    const upperPenalty = upperRatio > 0.2 ? Math.min(Math.round(upperRatio * 60), 25) : 0;

    const emojiMatches = trimmed.match(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu) || [];
    const emojiCount = emojiMatches.length;
    const emojiPenalty = Math.min(emojiCount * 6, 15);

    const exclamationCount = (trimmed.match(/[!?]/g) || []).length;
    const punctuationPenalty = Math.min(Math.max(exclamationCount - 1, 0) * 5, 20);

    const phrasePenalty = Math.min(detectedTerms.length * 8, 35);
    const spamScore = Math.min(
      100,
      Number((repeatedPenalty + upperPenalty + emojiPenalty + punctuationPenalty + phrasePenalty).toFixed(1))
    );

    const isFake = fakeProb >= 0.5 || (spamScore >= 65 && fakeProb >= 0.35);
    const prediction: 'Fake Review' | 'Genuine Review' = isFake ? 'Fake Review' : 'Genuine Review';
    const confidence = Number(((isFake ? fakeProb : genuineProb) * 100).toFixed(1));

    // Trust Score (0 - 100)
    let lengthAdj = 2;
    if (wordCount < 5) lengthAdj = -18;
    else if (wordCount < 12) lengthAdj = -6;
    else if (wordCount <= 150) lengthAdj = 6;

    const upperRatioPct = Number((upperRatio * 100).toFixed(1));
    const trustPenalty =
      spamScore * 0.42 +
      repeatedWords.length * 5 +
      (upperRatioPct > 25 ? 10 : 0) +
      Math.min(Math.max(exclamationCount - 2, 0) * 3.5, 15);

    const trustScore = Math.max(
      0,
      Math.min(100, Number((genuineProb * 100 + lengthAdj - trustPenalty).toFixed(1)))
    );

    // Sentiment Analysis
    let posHits = 0;
    let negHits = 0;
    for (const w of words) {
      if (POSITIVE_LEXICON.has(w)) posHits++;
      if (NEGATIVE_LEXICON.has(w)) negHits++;
    }
    const polarity = (posHits - negHits) / Math.max(words.length, 1);
    let sentiment: 'Positive' | 'Negative' | 'Neutral' = 'Neutral';
    let sentimentEmoji = '😐';
    if (polarity > 0.04 || (posHits > negHits && posHits >= 2)) {
      sentiment = 'Positive';
      sentimentEmoji = '😊';
    } else if (polarity < -0.04 || (negHits > posHits && negHits >= 2)) {
      sentiment = 'Negative';
      sentimentEmoji = '😞';
    }

    // Reasons & Recommendation
    const reasons: string[] = [];
    if (detectedTerms.length > 0) {
      reasons.push(
        `Detected ${detectedTerms.length} promotional or high-hype phrase(s): ${detectedTerms.slice(0, 5).join(', ')}.`
      );
    }
    if (upperRatioPct > 20) {
      reasons.push(
        `High ratio of uppercase lettering (${upperRatioPct}%), commonly seen in synthetic marketing campaigns.`
      );
    }
    if (exclamationCount >= 3) {
      reasons.push(`Excessive punctuation emphasis (${exclamationCount} exclamation/question marks).`);
    }
    if (repeatedWords.length > 0) {
      reasons.push(`Repeated keywords detected (${repeatedWords.slice(0, 4).join(', ')}).`);
    }
    if (wordCount < 8) {
      reasons.push('Short review length provides limited verifiable product detail.');
    }
    if (reasons.length === 0) {
      reasons.push(
        prediction === 'Genuine Review'
          ? 'Balanced consumer phrasing, normal capitalization, and absence of aggressive advertising triggers.'
          : 'TF-IDF n-gram patterns closely match known deceptive promotional reviews in the training corpus.'
      );
    }

    let recommendation: string;
    if (prediction === 'Fake Review' || trustScore < 45) {
      recommendation =
        'Treat this review with caution. Cross-check verified buyer feedback featuring specific usage details, balanced pros/cons, and mid-range ratings before deciding.';
    } else if (trustScore < 70) {
      recommendation =
        'Moderately reliable review, though mild promotional cues are present. Compare against at least 2–3 additional detailed customer reviews.';
    } else {
      recommendation =
        'This review demonstrates natural consumer language and minimal spam signals. It is reliable to weigh in your evaluation.';
    }

    return {
      review: trimmed,
      prediction,
      confidence,
      trust_score: trustScore,
      spam_score: spamScore,
      sentiment,
      sentiment_emoji: sentimentEmoji,
      word_count: wordCount,
      char_count: charCount,
      detected_terms: detectedTerms,
      reason: reasons.join(' '),
      recommendation,
      signals: {
        repeated_words: repeatedWords,
        upper_ratio: upperRatioPct,
        emoji_count: emojiCount,
        exclamation_count: exclamationCount,
      },
    };
  }
}

export function createTrainedModel(): TfidfLogisticModel {
  const datasetPath = path.resolve(process.cwd(), 'fake_review_detector/dataset/reviews.csv');
  return new TfidfLogisticModel(datasetPath);
}
