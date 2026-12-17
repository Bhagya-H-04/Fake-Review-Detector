# AI-Based Fake Review Detection System

An end-to-end Machine Learning and Full-Stack Python Flask web application designed to detect suspicious, deceptive, or promotional online product and service reviews.

## Project Overview

Online marketplaces, hospitality platforms, and service portals are frequently targeted by automated or incentivized fake reviews. This system uses Natural Language Processing (TF-IDF Vectorization) and Supervised Machine Learning (Logistic Regression) combined with linguistic spam heuristics to evaluate review authenticity in real time.

## Features

- **AI Review Classification**: Classifies reviews as **Genuine Review** or **Fake Review** with confidence percentages.
- **Trust Score Engine (0–100)**: Combines model probability, review length, spam trigger frequency, capitalization ratio, repetition, and punctuation spikes.
- **Suspicious Phrase Highlighting**: Automatically flags and highlights promotional triggers (e.g., *Free, Best, Amazing, Guaranteed, 100%, Limited Offer, Instant*).
- **Sentiment Analysis**: Detects Positive 😊, Negative 😞, or Neutral 😐 tone.
- **Interactive Analytics Dashboard**: Visualizes Fake vs. Genuine distributions and daily prediction trends with Chart.js.
- **SQLite History & CSV Export**: Logs every prediction into `reviews.db` with instant client-side search, record deletion, and one-click CSV export.
- **Modern Glassmorphism UI**: Responsive Bootstrap 5 layout with dark mode toggle, animated counters, and smooth transitions.

## Requirements

- Python 3.9+
- pip

## Installation

1. Navigate into the project directory:
   ```bash
   cd fake_review_detector
   ```
2. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## How to Train the Model

Run the training script to generate the 600-review dataset (`dataset/reviews.csv`), preprocess text, train TF-IDF + Logistic Regression, view Accuracy, Confusion Matrix, and Classification Report, and save `model.pkl` and `vectorizer.pkl`:

```bash
python train.py
```

## How to Run

Start the Flask server:

```bash
python app.py
```

Open your browser at:

```
http://127.0.0.1:5000/
```

## Folder Structure

```
fake_review_detector/
├── app.py
├── train.py
├── requirements.txt
├── README.md
├── reviews.db
├── model.pkl
├── vectorizer.pkl
├── dataset/
│   └── reviews.csv
├── templates/
│   ├── base.html
│   ├── index.html
│   ├── detect.html
│   ├── result.html
│   ├── dashboard.html
│   ├── history.html
│   ├── about.html
│   └── 404.html
└── static/
    ├── css/
    │   └── style.css
    ├── js/
    │   └── script.js
    └── images/
```

## Future Scope

- Transformer-based contextual models (BERT / RoBERTa) for subtle sarcasm and AI-generated review detection.
- Browser extension integration for live e-commerce product pages.
- Reviewer behavioral graph analysis (account age, burst posting velocity, and verified-purchase metadata).
- Multilingual fake review detection support.
