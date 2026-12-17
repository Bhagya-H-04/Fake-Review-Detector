"""
app.py
------
Flask web application for the AI-Based Fake Review Detection System.
Routes:
  /            -> Home landing page
  /detect      -> Review submission & AI prediction result
  /dashboard   -> Analytics dashboard with Chart.js charts
  /history     -> Stored prediction history with search
  /about       -> Project overview, ML pipeline & future scope
  /download    -> Export prediction history as CSV
  /delete/<id> -> Delete a prediction record
"""

import os
import re
import io
import csv
import html
import sqlite3
from datetime import datetime
from collections import Counter

import joblib
from flask import Flask, render_template, request, redirect, url_for, Response
from textblob import TextBlob

from train import preprocess_text, train_model, MODEL_PATH, VECTORIZER_PATH

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "reviews.db")

app = Flask(__name__)

# Suspicious promotional & spam trigger terms
SUSPICIOUS_TERMS = [
    "free", "best", "amazing", "guaranteed", "100%", "excellent",
    "limited offer", "highly recommended", "cheap", "instant",
    "buy now", "must buy", "unbelievable", "miracle", "life changing",
    "click here", "five stars", "order immediately", "discount", "perfect"
]

POSITIVE_WORDS = {
    "good", "great", "solid", "clean", "fresh", "smooth", "helpful",
    "comfortable", "reliable", "friendly", "nice", "enjoyed", "clear",
    "timely", "best", "amazing", "excellent", "perfect", "satisfied", "worth"
}

NEGATIVE_WORDS = {
    "bad", "poor", "broken", "late", "cold", "rude", "slow", "overpriced",
    "dated", "noisy", "damaged", "blurry", "grainy", "unusable", "disappointed",
    "returned", "terrible", "awful", "worst", "defective"
}


def init_db():
    """Create the SQLite reviews database and predictions table if not present."""
    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute("""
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
    """)
    conn.commit()
    conn.close()


def load_ml_artifacts():
    """Load model.pkl and vectorizer.pkl; train automatically if missing."""
    if not os.path.exists(MODEL_PATH) or not os.path.exists(VECTORIZER_PATH):
        train_model()
    model = joblib.load(MODEL_PATH)
    vectorizer = joblib.load(VECTORIZER_PATH)
    return model, vectorizer


init_db()
ml_model, ml_vectorizer = load_ml_artifacts()


def analyze_sentiment(text: str) -> dict:
    """Determine sentiment (Positive, Negative, Neutral) with an emoji."""
    try:
        polarity = TextBlob(text).sentiment.polarity
    except Exception:
        tokens = re.findall(r"[a-zA-Z]+", text.lower())
        pos_hits = sum(1 for t in tokens if t in POSITIVE_WORDS)
        neg_hits = sum(1 for t in tokens if t in NEGATIVE_WORDS)
        polarity = (pos_hits - neg_hits) / max(len(tokens), 1)

    if polarity > 0.12:
        return {"label": "Positive", "emoji": "😊", "color": "success"}
    elif polarity < -0.12:
        return {"label": "Negative", "emoji": "😞", "color": "danger"}
    return {"label": "Neutral", "emoji": "😐", "color": "warning"}


def detect_suspicious_words(text: str) -> list:
    """Return sorted unique suspicious words/phrases found in the review."""
    lower_text = text.lower()
    found = []
    for term in SUSPICIOUS_TERMS:
        pattern = r"\b" + re.escape(term) + r"\b" if term.replace(" ", "").isalnum() else re.escape(term)
        if re.search(pattern, lower_text):
            found.append(term.title() if term != "100%" else "100%")
    return found


def highlight_suspicious_text(text: str, detected_terms: list) -> str:
    """Safely HTML-escape the review and wrap suspicious terms in <mark> highlights."""
    escaped = html.escape(text)
    if not detected_terms:
        return escaped
    sorted_terms = sorted(detected_terms, key=len, reverse=True)
    for term in sorted_terms:
        escaped_term = re.escape(html.escape(term))
        pattern = re.compile(rf"({escaped_term})", re.IGNORECASE)
        escaped = pattern.sub(r'<mark class="suspicious-highlight">\1</mark>', escaped)
    return escaped


def analyze_spam_signals(text: str, detected_terms: list) -> dict:
    """Compute spam score (0-100) and detailed heuristic breakdown."""
    words = re.findall(r"\b\w+\b", text.lower())
    word_count = len(words)
    char_count = len(text)

    # 1. Repeated words
    freq = Counter(words)
    repeated_words = [w for w, c in freq.items() if c >= 3 and len(w) > 2]
    repeated_penalty = min(len(repeated_words) * 12, 25)

    # 2. Excessive uppercase letters
    alpha_chars = [c for c in text if c.isalpha()]
    upper_chars = [c for c in alpha_chars if c.isupper()]
    upper_ratio = (len(upper_chars) / len(alpha_chars)) if alpha_chars else 0.0
    upper_penalty = min(round(upper_ratio * 60), 25) if upper_ratio > 0.2 else 0

    # 3. Excessive emojis
    emoji_pattern = re.compile(
        "["
        "\U0001F300-\U0001F9FF"
        "\U00002600-\U000027BF"
        "]+",
        flags=re.UNICODE
    )
    emoji_count = len(emoji_pattern.findall(text))
    emoji_penalty = min(emoji_count * 6, 15)

    # 4. Too many exclamation / question marks
    exclamation_count = text.count("!") + text.count("?")
    punctuation_penalty = min(max(exclamation_count - 1, 0) * 5, 20)

    # 5. Advertising / suspicious phrases
    phrase_penalty = min(len(detected_terms) * 8, 35)

    spam_score = min(
        100.0,
        round(repeated_penalty + upper_penalty + emoji_penalty + punctuation_penalty + phrase_penalty, 1)
    )

    return {
        "spam_score": spam_score,
        "word_count": word_count,
        "char_count": char_count,
        "repeated_words": repeated_words,
        "upper_ratio": round(upper_ratio * 100, 1),
        "emoji_count": emoji_count,
        "exclamation_count": exclamation_count,
    }


def calculate_trust_score(
    genuine_prob: float,
    spam_score: float,
    word_count: int,
    repeated_count: int,
    upper_ratio: float,
    exclamation_count: int,
) -> float:
    """
    Calculate Trust Score (0-100) using:
    - Model genuine confidence
    - Spam words penalty
    - Review length quality
    - Repeated words
    - Capital letters ratio
    - Excessive exclamation marks
    """
    base_score = genuine_prob * 100.0

    # Review length bonus/penalty
    if word_count < 5:
        length_adjustment = -18.0
    elif word_count < 12:
        length_adjustment = -6.0
    elif 15 <= word_count <= 150:
        length_adjustment = 6.0
    else:
        length_adjustment = 2.0

    penalty = (
        (spam_score * 0.42)
        + (repeated_count * 5.0)
        + (10.0 if upper_ratio > 25 else 0.0)
        + (min(max(exclamation_count - 2, 0) * 3.5, 15.0))
    )

    trust = max(0.0, min(100.0, round(base_score + length_adjustment - penalty, 1)))
    return trust


def build_reasons_and_recommendation(
    prediction: str,
    trust_score: float,
    signals: dict,
    detected_terms: list,
) -> tuple:
    """Generate human-readable reasoning and actionable recommendation."""
    reasons = []
    if detected_terms:
        reasons.append(f"Detected {len(detected_terms)} promotional or high-hype phrase(s): {', '.join(detected_terms[:5])}.")
    if signals["upper_ratio"] > 20:
        reasons.append(f"High ratio of uppercase lettering ({signals['upper_ratio']}%), common in spam campaigns.")
    if signals["exclamation_count"] >= 3:
        reasons.append(f"Excessive punctuation emphasis ({signals['exclamation_count']} exclamation/question marks).")
    if signals["repeated_words"]:
        reasons.append(f"Repeated keywords detected ({', '.join(signals['repeated_words'][:4])}).")
    if signals["word_count"] < 8:
        reasons.append("Very short review length provides limited verifiable product detail.")

    if not reasons:
        if prediction == "Genuine Review":
            reasons.append("Balanced natural phrasing, normal capitalization, and absence of aggressive advertising triggers.")
        else:
            reasons.append("TF-IDF linguistic patterns closely match known synthetic promotional reviews.")

    if prediction == "Fake Review" or trust_score < 45:
        recommendation = (
            "Treat this review with caution. Cross-check verified buyer reviews with specific product photos, "
            "balanced pros/cons, and mid-range (3-4 star) ratings before purchasing."
        )
    elif trust_score < 70:
        recommendation = (
            "Moderately reliable review, though mild promotional cues are present. Compare with at least 2-3 other "
            "detailed customer reviews for confirmation."
        )
    else:
        recommendation = (
            "This review demonstrates natural, detailed consumer language and low spam signals. It is suitable to "
            "include in your purchasing decision."
        )

    return " ".join(reasons), recommendation


@app.route("/")
def index():
    """Render the landing page."""
    return render_template("index.html")


@app.route("/detect", methods=["GET", "POST"])
def detect():
    """Render the review input page or run AI prediction on POST."""
    if request.method == "GET":
        return render_template("detect.html")

    review_text = request.form.get("review", "").strip()
    if not review_text or len(review_text) < 5:
        return render_template("detect.html", error="Please enter a review with at least 5 characters to analyze.")

    cleaned = preprocess_text(review_text)
    features = ml_vectorizer.transform([cleaned])
    probs = ml_model.predict_proba(features)[0]
    genuine_prob = float(probs[0])
    fake_prob = float(probs[1])

    detected_terms = detect_suspicious_words(review_text)
    signals = analyze_spam_signals(review_text, detected_terms)

    # Combine ML classifier with strong spam overrides if clearly promotional spam
    is_fake = (fake_prob >= 0.5) or (signals["spam_score"] >= 65 and fake_prob >= 0.35)
    prediction = "Fake Review" if is_fake else "Genuine Review"
    confidence = round((fake_prob if is_fake else genuine_prob) * 100.0, 1)

    trust_score = calculate_trust_score(
        genuine_prob=genuine_prob,
        spam_score=signals["spam_score"],
        word_count=signals["word_count"],
        repeated_count=len(signals["repeated_words"]),
        upper_ratio=signals["upper_ratio"],
        exclamation_count=signals["exclamation_count"],
    )

    sentiment = analyze_sentiment(review_text)
    highlighted_html = highlight_suspicious_text(review_text, detected_terms)
    reason, recommendation = build_reasons_and_recommendation(prediction, trust_score, signals, detected_terms)
    timestamp = datetime.now().strftime("%Y-%m-%d %H:%M:%S")

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()
    cursor.execute(
        """
        INSERT INTO predictions (review, prediction, confidence, trust_score, sentiment, spam_score, date)
        VALUES (?, ?, ?, ?, ?, ?, ?)
        """,
        (
            review_text,
            prediction,
            confidence,
            trust_score,
            f"{sentiment['label']} {sentiment['emoji']}",
            signals["spam_score"],
            timestamp,
        ),
    )
    conn.commit()
    conn.close()

    return render_template(
        "result.html",
        review=review_text,
        highlighted_html=highlighted_html,
        prediction=prediction,
        confidence=confidence,
        trust_score=trust_score,
        spam_score=signals["spam_score"],
        sentiment=sentiment,
        word_count=signals["word_count"],
        char_count=signals["char_count"],
        detected_terms=detected_terms,
        reason=reason,
        recommendation=recommendation,
        date=timestamp,
    )


@app.route("/dashboard")
def dashboard():
    """Render the analytics dashboard with summary KPIs and Chart.js data."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    rows = conn.execute("SELECT * FROM predictions ORDER BY id DESC").fetchall()
    conn.close()

    total_reviews = len(rows)
    fake_reviews = sum(1 for r in rows if r["prediction"] == "Fake Review")
    genuine_reviews = sum(1 for r in rows if r["prediction"] == "Genuine Review")
    avg_trust = round(sum(r["trust_score"] for r in rows) / total_reviews, 1) if total_reviews else 0.0
    avg_confidence = round(sum(r["confidence"] for r in rows) / total_reviews, 1) if total_reviews else 0.0

    # Daily prediction counts for Bar Chart
    daily_counts = {}
    for r in rows:
        day = r["date"].split(" ")[0]
        if day not in daily_counts:
            daily_counts[day] = {"genuine": 0, "fake": 0}
        if r["prediction"] == "Fake Review":
            daily_counts[day]["fake"] += 1
        else:
            daily_counts[day]["genuine"] += 1

    sorted_days = sorted(daily_counts.keys())[-7:]
    daily_labels = sorted_days if sorted_days else [datetime.now().strftime("%Y-%m-%d")]
    daily_genuine = [daily_counts[d]["genuine"] for d in sorted_days] if sorted_days else [0]
    daily_fake = [daily_counts[d]["fake"] for d in sorted_days] if sorted_days else [0]

    return render_template(
        "dashboard.html",
        total_reviews=total_reviews,
        fake_reviews=fake_reviews,
        genuine_reviews=genuine_reviews,
        avg_trust=avg_trust,
        avg_confidence=avg_confidence,
        daily_labels=daily_labels,
        daily_genuine=daily_genuine,
        daily_fake=daily_fake,
    )


@app.route("/history")
def history():
    """Render prediction history table."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    records = conn.execute("SELECT * FROM predictions ORDER BY id DESC").fetchall()
    conn.close()
    return render_template("history.html", records=records)


@app.route("/delete/<int:record_id>", methods=["POST", "GET"])
def delete_record(record_id: int):
    """Delete a specific prediction record by ID."""
    conn = sqlite3.connect(DB_PATH)
    conn.execute("DELETE FROM predictions WHERE id = ?", (record_id,))
    conn.commit()
    conn.close()
    return redirect(url_for("history"))


@app.route("/download")
def download_csv():
    """Export all prediction records as a downloadable CSV file."""
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    records = conn.execute("SELECT * FROM predictions ORDER BY id DESC").fetchall()
    conn.close()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["ID", "Review", "Prediction", "Confidence (%)", "Trust Score", "Sentiment", "Spam Score", "Date"])
    for r in records:
        writer.writerow([
            r["id"],
            r["review"],
            r["prediction"],
            r["confidence"],
            r["trust_score"],
            r["sentiment"],
            r["spam_score"],
            r["date"],
        ])

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={"Content-Disposition": "attachment; filename=fake_review_history.csv"},
    )


@app.route("/about")
def about():
    """Render the About page."""
    return render_template("about.html")


@app.errorhandler(404)
def page_not_found(error):
    """Render custom 404 error page."""
    return render_template("404.html"), 404


if __name__ == "__main__":
    app.run(debug=True, host="127.0.0.1", port=5000)
