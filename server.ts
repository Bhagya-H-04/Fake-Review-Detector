import express from 'express';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { createServer as createViteServer } from 'vite';
import { createTrainedModel } from './src/ml/classifier.ts';

const PORT = 3000;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Initialize SQLite database (reviews.db)
  const dbPath = path.resolve(process.cwd(), 'reviews.db');
  const db = new DatabaseSync(dbPath);
  db.exec(`
    CREATE TABLE IF NOT EXISTS predictions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      review TEXT NOT NULL,
      prediction TEXT NOT NULL,
      confidence REAL NOT NULL,
      trust_score REAL NOT NULL,
      sentiment TEXT NOT NULL,
      spam_score REAL NOT NULL,
      date TEXT NOT NULL
    )
  `);

  // Train TF-IDF + Logistic Regression model on the 600-review dataset
  const mlModel = createTrainedModel();

  // Seed initial records only if table is empty so Dashboard & History render real SQLite rows
  const countRow = db.prepare('SELECT COUNT(*) as total FROM predictions').get() as { total: number };
  if (countRow.total === 0) {
    const seedSamples = [
      {
        text: 'Bought this wireless mouse for my home office last month. Tracking is crisp on wood and clicks stay quiet, though the charging cable is slightly short.',
        daysAgo: 3,
      },
      {
        text: 'BEST PRODUCT EVER!! 100% AMAZING quality and FREE shipping!! Limited offer, guaranteed perfection, BUY NOW!!',
        daysAgo: 3,
      },
      {
        text: 'Stayed three nights near the central station. Bedding was spotless and front desk check-in took five minutes, though street noise picked up around 11 PM.',
        daysAgo: 2,
      },
      {
        text: 'UNBELIEVABLE HOTEL DEAL!! 100% LUXURY suite guaranteed, free upgrades, instant check-in, highly recommended to everyone!!',
        daysAgo: 2,
      },
      {
        text: 'Ordered butter chicken and naan for dinner. Food arrived warm in thirty-five minutes and portions were fair, though extra napkins were missing.',
        daysAgo: 1,
      },
      {
        text: 'WOW FASTEST DELIVERY EVER!! 100% HOT food, cheap prices, free extras, order right now limited offer!!',
        daysAgo: 1,
      },
      {
        text: 'Using this ultrabook for Python development and spreadsheets. Battery averages eight hours on medium brightness, while the webcam looks average indoors.',
        daysAgo: 0,
      },
      {
        text: 'AMAZING LAPTOP 100% GUARANTEED FASTEST SPEED!! Best deal in history, instant delivery, must buy immediately!!',
        daysAgo: 0,
      },
    ];

    const insertStmt = db.prepare(`
      INSERT INTO predictions (review, prediction, confidence, trust_score, sentiment, spam_score, date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    for (const sample of seedSamples) {
      const result = mlModel.analyzeReview(sample.text);
      const dt = new Date(Date.now() - sample.daysAgo * 86400_000);
      const formattedDate = dt.toISOString().replace('T', ' ').slice(0, 19);
      insertStmt.run(
        result.review,
        result.prediction,
        result.confidence,
        result.trust_score,
        `${result.sentiment} ${result.sentiment_emoji}`,
        result.spam_score,
        formattedDate
      );
    }
  }

  // POST /api/detect -> Run ML prediction + save to SQLite
  app.post('/api/detect', (req, res) => {
    const reviewText = typeof req.body?.review === 'string' ? req.body.review.trim() : '';
    if (reviewText.length < 5) {
      return res.status(400).json({ error: 'Please enter a review with at least 5 characters.' });
    }

    const analysis = mlModel.analyzeReview(reviewText);
    const now = new Date().toISOString().replace('T', ' ').slice(0, 19);

    const insert = db.prepare(`
      INSERT INTO predictions (review, prediction, confidence, trust_score, sentiment, spam_score, date)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const info = insert.run(
      analysis.review,
      analysis.prediction,
      analysis.confidence,
      analysis.trust_score,
      `${analysis.sentiment} ${analysis.sentiment_emoji}`,
      analysis.spam_score,
      now
    );

    return res.json({
      id: Number(info.lastInsertRowid),
      date: now,
      ...analysis,
    });
  });

  // GET /api/dashboard -> Aggregate stats + chart datasets + model evaluation
  app.get('/api/dashboard', (_req, res) => {
    const rows = db
      .prepare('SELECT id, prediction, confidence, trust_score, spam_score, date FROM predictions ORDER BY id DESC')
      .all() as Array<{
      id: number;
      prediction: string;
      confidence: number;
      trust_score: number;
      spam_score: number;
      date: string;
    }>;

    const totalReviews = rows.length;
    const fakeReviews = rows.filter((r) => r.prediction === 'Fake Review').length;
    const genuineReviews = rows.filter((r) => r.prediction === 'Genuine Review').length;
    const avgTrustScore =
      totalReviews > 0
        ? Number((rows.reduce((sum, r) => sum + r.trust_score, 0) / totalReviews).toFixed(1))
        : 0;
    const avgConfidence =
      totalReviews > 0
        ? Number((rows.reduce((sum, r) => sum + r.confidence, 0) / totalReviews).toFixed(1))
        : 0;

    const dailyMap = new Map<string, { genuine: number; fake: number }>();
    for (const row of rows) {
      const day = row.date.split(' ')[0];
      const entry = dailyMap.get(day) || { genuine: 0, fake: 0 };
      if (row.prediction === 'Fake Review') entry.fake += 1;
      else entry.genuine += 1;
      dailyMap.set(day, entry);
    }

    const sortedDays = Array.from(dailyMap.keys()).sort().slice(-7);
    const daily = sortedDays.map((day) => ({
      date: day,
      genuine: dailyMap.get(day)?.genuine ?? 0,
      fake: dailyMap.get(day)?.fake ?? 0,
    }));

    res.json({
      totalReviews,
      fakeReviews,
      genuineReviews,
      avgTrustScore,
      avgConfidence,
      daily,
      modelMetrics: mlModel.metrics,
    });
  });

  // GET /api/history -> All predictions with optional search
  app.get('/api/history', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const rows = db
      .prepare('SELECT * FROM predictions ORDER BY id DESC')
      .all() as Array<{
      id: number;
      review: string;
      prediction: string;
      confidence: number;
      trust_score: number;
      sentiment: string;
      spam_score: number;
      date: string;
    }>;

    const filtered = q
      ? rows.filter(
          (r) =>
            r.review.toLowerCase().includes(q) ||
            r.prediction.toLowerCase().includes(q) ||
            r.date.toLowerCase().includes(q)
        )
      : rows;

    res.json({ records: filtered });
  });

  // DELETE /api/history/:id -> Delete prediction
  app.delete('/api/history/:id', (req, res) => {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isFinite(id)) {
      return res.status(400).json({ error: 'Invalid record ID' });
    }
    db.prepare('DELETE FROM predictions WHERE id = ?').run(id);
    return res.json({ deleted: id });
  });

  // GET /api/download -> Download CSV of prediction history
  app.get('/api/download', (_req, res) => {
    const rows = db.prepare('SELECT * FROM predictions ORDER BY id DESC').all() as Array<{
      id: number;
      review: string;
      prediction: string;
      confidence: number;
      trust_score: number;
      sentiment: string;
      spam_score: number;
      date: string;
    }>;

    const escapeCsv = (val: string | number) => {
      const str = String(val);
      return `"${str.replace(/"/g, '""')}"`;
    };

    const header = ['ID', 'Review', 'Prediction', 'Confidence (%)', 'Trust Score', 'Sentiment', 'Spam Score', 'Date'];
    const lines = [
      header.join(','),
      ...rows.map((r) =>
        [
          r.id,
          escapeCsv(r.review),
          escapeCsv(r.prediction),
          r.confidence,
          r.trust_score,
          escapeCsv(r.sentiment),
          r.spam_score,
          escapeCsv(r.date),
        ].join(',')
      ),
    ];

    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="fake_review_history.csv"');
    res.send(lines.join('\n'));
  });

  // Mount Vite middleware in development or static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT} (Model Accuracy: ${mlModel.metrics.accuracy}%)`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
