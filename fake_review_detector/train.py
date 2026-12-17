"""
train.py
--------
Generates a balanced 600-review dataset across 10 product & service categories,
preprocesses review text, trains a TF-IDF + Logistic Regression classifier,
prints evaluation metrics, and saves model.pkl and vectorizer.pkl using Joblib.
"""

import os
import re
import random
import string
import joblib
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, confusion_matrix, classification_report

# Ensure NLTK stopwords are available with a safe offline fallback
try:
    import nltk
    from nltk.corpus import stopwords
    try:
        STOPWORDS = set(stopwords.words("english"))
    except LookupError:
        nltk.download("stopwords", quiet=True)
        STOPWORDS = set(stopwords.words("english"))
except Exception:
    STOPWORDS = {
        "i", "me", "my", "myself", "we", "our", "ours", "ourselves", "you", "your",
        "yours", "yourself", "yourselves", "he", "him", "his", "himself", "she",
        "her", "hers", "herself", "it", "its", "itself", "they", "them", "their",
        "theirs", "themselves", "what", "which", "who", "whom", "this", "that",
        "these", "those", "am", "is", "are", "was", "were", "be", "been", "being",
        "have", "has", "had", "having", "do", "does", "did", "doing", "a", "an",
        "the", "and", "but", "if", "or", "because", "as", "until", "while", "of",
        "at", "by", "for", "with", "about", "against", "between", "into", "through",
        "during", "before", "after", "above", "below", "to", "from", "up", "down",
        "in", "out", "on", "off", "over", "under", "again", "further", "then",
        "once", "here", "there", "when", "where", "why", "how", "all", "any",
        "both", "each", "few", "more", "most", "other", "some", "such", "no",
        "nor", "not", "only", "own", "same", "so", "than", "too", "very", "s",
        "t", "can", "will", "just", "don", "should", "now"
    }

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATASET_DIR = os.path.join(BASE_DIR, "dataset")
DATASET_PATH = os.path.join(DATASET_DIR, "reviews.csv")
MODEL_PATH = os.path.join(BASE_DIR, "model.pkl")
VECTORIZER_PATH = os.path.join(BASE_DIR, "vectorizer.pkl")


def preprocess_text(text: str) -> str:
    """
    Preprocess review text:
    1. Lowercase
    2. Remove URLs and punctuation
    3. Remove stopwords and extra whitespace
    """
    if not isinstance(text, str):
        return ""
    text = text.lower()
    text = re.sub(r"http\S+|www\S+", " ", text)
    text = text.translate(str.maketrans("", "", string.punctuation))
    text = re.sub(r"\d+", " ", text)
    tokens = text.split()
    cleaned = [word for word in tokens if word not in STOPWORDS and len(word) > 1]
    return " ".join(cleaned)


def generate_dataset(output_path: str = DATASET_PATH, total_per_class: int = 300) -> pd.DataFrame:
    """
    Generates a balanced dataset of 600 reviews (300 Genuine = 0, 300 Fake = 1)
    covering 10 categories:
    Amazon, Restaurant, Hotel, Mobile, Laptop, Movie, Food delivery, Hospital, Travel, Shopping.
    """
    random.seed(42)
    os.makedirs(os.path.dirname(output_path), exist_ok=True)

    categories = {
        "Amazon": {
            "items": ["wireless mouse", "coffee maker", "USB-C hub", "desk lamp", "air purifier", "mechanical keyboard"],
            "genuine_pos": [
                "The {item} arrived two days after ordering and works quietly on my desk. Build quality is solid plastic, though the power cable could be slightly longer.",
                "Bought this {item} for my home office last month. Setup took five minutes and daily performance has been reliable without any overheating.",
                "Packaging was intact and the {item} matches the product photos. Not the cheapest option, yet the buttons feel durable after three weeks of use."
            ],
            "genuine_neg": [
                "Used the {item} for ten days before returning it. The material feels lightweight and the instructions in the box were unclear.",
                "Delivery was fine, however the {item} stopped holding a charge properly after two weeks. Customer support offered a replacement."
            ],
            "fake": [
                "BEST {item_upper} EVER!! 100% AMAZING quality and FREE shipping!! Buy now before limited offer ends, highly recommended to everyone!!",
                "UNBELIEVABLE {item_upper}!! Instant results, 100% guaranteed perfection, best deal on Amazon! Must buy now, five stars guaranteed!!",
                "Wow amazing amazing {item}! Best product in the world, cheap price, instant delivery, 100% satisfied! Click and buy immediately!!"
            ]
        },
        "Restaurant": {
            "items": ["pasta", "grilled salmon", "wood-fired pizza", "butter chicken", "ramen bowl", "tacos"],
            "genuine_pos": [
                "Ordered the {item} on Friday evening. Wait time was around twenty minutes because it was busy, but the flavors were fresh and portions were fair.",
                "Clean dining room and attentive staff. Our {item} came out hot, though the dessert menu had only three options.",
                "Visited with family for dinner. The {item} was well seasoned and prices were reasonable for the neighborhood."
            ],
            "genuine_neg": [
                "The {item} tasted decent, though it arrived lukewarm and our waiter seemed overwhelmed with too many tables.",
                "Nice atmosphere inside, but the {item} was overly salty for my taste and parking nearby took fifteen minutes."
            ],
            "fake": [
                "BEST RESTAURANT IN TOWN!! Amazing {item} 100% guaranteed delicious!! Free drinks vibe, excellent chef, must visit today limited offer!!",
                "OMG BEST {item_upper} EVER!! 100% perfect food, cheap prices, instant service, highly recommended to the entire universe!!",
                "Amazing amazing place! Best {item} guaranteed! Everything is 100% excellent, free parking, best experience of my entire life!!"
            ]
        },
        "Hotel": {
            "items": ["deluxe room", "ocean suite", "standard room", "breakfast buffet", "check-in desk", "king room"],
            "genuine_pos": [
                "Stayed three nights in the {item}. Bed linens were clean and street noise was minimal on the fourth floor. Wi-Fi slowed down slightly at night.",
                "Front desk checked us in smoothly at 3 PM. The {item} had good water pressure and walking distance to the train station.",
                "Practical hotel for a weekend conference. The {item} was tidy and housekeeping replenished towels each morning."
            ],
            "genuine_neg": [
                "Location was convenient, but the {item} felt dated and the air conditioning unit rattled during the night.",
                "Booked the {item} for two nights. Photos looked brighter online and the elevator waited quite long at checkout."
            ],
            "fake": [
                "BEST HOTEL IN THE WORLD!! 100% LUXURY {item_upper}!! Free upgrades, amazing staff, guaranteed satisfaction, book right now limited offer!!",
                "EXCELLENT AMAZING STAY!! Best {item} ever, 100% spotless, cheap rates, instant check-in, highly recommended!!",
                "Unbelievable {item}! Best hotel guaranteed! 100% five stars, free breakfast, amazing views, must book today!!"
            ]
        },
        "Mobile": {
            "items": ["smartphone", "5G phone", "OLED display", "camera phone", "battery", "fingerprint sensor"],
            "genuine_pos": [
                "Upgraded to this {item} after three years. Daylight photos are sharp and battery easily lasts from morning until 10 PM with moderate use.",
                "Screen brightness is easy to read outdoors and call clarity is solid. Charging takes roughly seventy minutes from twenty percent.",
                "Smooth scrolling and clean software without many preinstalled apps. The {item} gets slightly warm during long video calls."
            ],
            "genuine_neg": [
                "Design looks sleek, yet the {item} drains faster than advertised when 5G is enabled and low-light photos look grainy.",
                "Good display, however the {item} feels slippery without a case and there is no charger included in the box."
            ],
            "fake": [
                "BEST PHONE EVER!! 100% AMAZING {item_upper}!! Fastest device guaranteed, free case inside, cheap price, buy now limited offer!!",
                "WOW UNBELIEVABLE {item_upper}!! Instant speed, 100% best camera on earth, highly recommended, must buy immediately!!",
                "Amazing amazing {item}! Best mobile phone guaranteed! 100% perfection, zero flaws, buy today before stock finishes!!"
            ]
        },
        "Laptop": {
            "items": ["ultrabook", "gaming laptop", "workstation", "trackpad", "16GB RAM model", "matte screen"],
            "genuine_pos": [
                "Using this {item} for Python coding and spreadsheets. Keyboard travel is comfortable and fan noise stays quiet during normal browsing.",
                "Weighs under three pounds so carrying the {item} to class is effortless. Battery averages around eight hours on medium brightness.",
                "Solid aluminum chassis and crisp text rendering on the {item}. Speakers are average, so I mostly use headphones."
            ],
            "genuine_neg": [
                "Performance is fine for documents, though the {item} throttles under heavy video rendering and only includes two USB ports.",
                "The {item} boots quickly, but the webcam looks washed out indoors and the charger brick is bulky."
            ],
            "fake": [
                "BEST LAPTOP EVER!! 100% AMAZING {item_upper}!! Instant boot, guaranteed fastest speed, free software, cheap deal buy now!!",
                "EXCELLENT {item_upper}!! Best computer in history, 100% powerful, limited offer, highly recommended to every student!!",
                "Unbelievable {item}! Best laptop 100% guaranteed! Amazing battery forever, instant performance, order immediately!!"
            ]
        },
        "Movie": {
            "items": ["cinematography", "second act", "lead performance", "soundtrack", "dialogue", "ending"],
            "genuine_pos": [
                "Watched the premiere on Saturday. The {item} stood out and kept the pacing steady, even though a few side characters felt underdeveloped.",
                "Strong visual storytelling and restrained score. The {item} dragged slightly in the middle, yet the payoff felt earned.",
                "Enjoyed the theater experience. The {item} was grounded and avoided cheap clichés."
            ],
            "genuine_neg": [
                "Great trailer, but the {item} felt predictable and the runtime could have been trimmed by twenty minutes.",
                "Decent acting from the cast, though the {item} left several plot threads unresolved."
            ],
            "fake": [
                "BEST MOVIE OF ALL TIME!! 100% MASTERPIECE {item_upper}!! Amazing direction, guaranteed Oscar, must watch immediately!!",
                "UNBELIEVABLE FILM!! Best {item} ever seen, 100% emotional, highly recommended to everyone, watch now!!",
                "Amazing amazing movie! Best {item} 100% guaranteed! Instant classic, five stars forever, go buy tickets now!!"
            ]
        },
        "Food delivery": {
            "items": ["biryani order", "salad bowl", "sushi box", "burger combo", "noodle soup", "sandwich"],
            "genuine_pos": [
                "Courier arrived in thirty-two minutes and followed the gate instructions. My {item} was sealed well with zero spills.",
                "Food reached hot despite light rain outside. The {item} portion matched the restaurant menu, though extra napkins were missing.",
                "Accurate order tracking on the app. The {item} tasted fresh and packaging kept fries reasonably crisp."
            ],
            "genuine_neg": [
                "Took fifty-five minutes to arrive and my {item} was cold by the time it got here. Support issued a partial credit.",
                "Driver was polite, yet the restaurant forgot the dipping sauce for my {item} and the bag was slightly torn."
            ],
            "fake": [
                "FASTEST BEST DELIVERY EVER!! 100% HOT {item_upper}!! Free delivery coupon, instant arrival, highly recommended app!!",
                "AMAZING {item_upper}!! Best food delivery guaranteed, 100% fresh, cheap prices, order right now limited offer!!",
                "Wow instant delivery! Best {item} 100% guaranteed! Amazing taste, free extras, must order every single day!!"
            ]
        },
        "Hospital": {
            "items": ["outpatient clinic", "lab testing", "emergency triage", "orthopedic department", "nursing team", "reception desk"],
            "genuine_pos": [
                "Visited the {item} for a scheduled morning checkup. Registration took ten minutes and the doctor explained test results clearly.",
                "Clean hallways and organized queue display at the {item}. Parking validation helped, though the pharmacy line moved slowly.",
                "The {item} staff answered all our post-surgery care questions patiently and provided printed follow-up instructions."
            ],
            "genuine_neg": [
                "Doctors were knowledgeable, however the {item} waiting area was crowded and my appointment started forty minutes late.",
                "Billing statement from the {item} took two phone calls to clarify, even though the medical consultation itself was thorough."
            ],
            "fake": [
                "BEST HOSPITAL IN THE COUNTRY!! 100% INSTANT CURE {item_upper}!! Amazing doctors, guaranteed zero wait, free checkup offer!!",
                "EXCELLENT {item_upper}!! Best treatment 100% guaranteed, cheap fees, highly recommended miracle facility!!",
                "Unbelievable {item}! Best hospital ever! 100% instant recovery, amazing staff, visit immediately!!"
            ]
        },
        "Travel": {
            "items": ["guided city tour", "airport shuttle", "mountain excursion", "ferry transfer", "museum pass", "day trip"],
            "genuine_pos": [
                "Booked the {item} for Tuesday morning. Our guide shared helpful historical context and gave us enough time for photos.",
                "Pickup started on schedule at 8:30 AM. The {item} bus had working AC, though the lunch stop felt a bit rushed.",
                "Clear meeting point instructions by email. The {item} saved us from waiting in the regular ticket line."
            ],
            "genuine_neg": [
                "Scenic route overall, but the {item} audio headset crackled frequently and group size felt larger than expected.",
                "The {item} was delayed thirty minutes due to traffic, leaving less time at the final stop."
            ],
            "fake": [
                "BEST TRAVEL PACKAGE EVER!! 100% AMAZING {item_upper}!! Free upgrades, cheap price, guaranteed unforgettable trip book now!!",
                "WOW INSTANT BOOKING!! Best {item} in the world, 100% luxury, limited offer, highly recommended!!",
                "Amazing amazing {item}! Best travel deal guaranteed! 100% perfection, free tickets, reserve immediately!!"
            ]
        },
        "Shopping": {
            "items": ["cotton jacket", "running shoes", "leather backpack", "ceramic mug set", "linen shirt", "sunglasses"],
            "genuine_pos": [
                "Ordered a medium {item} and the sizing chart on the site was accurate. Stitching looks neat after the first wash.",
                "Color is slightly darker in person than on screen, yet the {item} fabric feels breathable for daily wear.",
                "The {item} fits comfortably out of the box. Zippers glide smoothly and return policy was clearly printed on the receipt."
            ],
            "genuine_neg": [
                "Nice style on the {item}, though the sole feels stiffer than my previous pair and scuffed on day two.",
                "Exchange process took a week because the {item} ran half a size smaller than labeled."
            ],
            "fake": [
                "BEST {item_upper} ON SALE!! 100% AMAZING quality, cheap price, free gift inside, limited offer buy now!!",
                "EXCELLENT {item_upper}!! Best shopping site 100% guaranteed, instant shipping, highly recommended must buy!!",
                "Unbelievable {item}! Best price guaranteed! 100% luxury, amazing discount, order right now!!"
            ]
        }
    }

    rows = []
    cat_names = list(categories.keys())
    per_cat = total_per_class // len(cat_names)  # 30 per category per class

    genuine_suffixes = [
        "Overall a practical purchase for the price.",
        "Would consider buying again if needed.",
        "Sharing this after two weeks of regular use.",
        "Worth checking the specs before ordering.",
        "Met my expectations without surprises.",
        "Helpful option if you need something straightforward."
    ]

    fake_suffixes = [
        "FIVE STARS!! BEST EVER!!",
        "BUY NOW 100% GUARANTEED!!",
        "LIMITED OFFER DO NOT MISS!!",
        "HIGHLY RECOMMENDED TO EVERYONE!!",
        "BEST DEAL FREE SHIPPING!!",
        "INSTANT SATISFACTION GUARANTEED!!"
    ]

    for cat in cat_names:
        cfg = categories[cat]
        # 30 Genuine reviews
        for i in range(per_cat):
            item = random.choice(cfg["items"])
            pool = cfg["genuine_pos"] if i % 3 != 0 else cfg["genuine_neg"]
            base_text = random.choice(pool).format(item=item, item_upper=item.upper())
            if i % 2 == 0:
                base_text = f"{base_text} {random.choice(genuine_suffixes)}"
            rows.append({"review": base_text, "label": 0, "category": cat})

        # 30 Fake reviews
        for i in range(per_cat):
            item = random.choice(cfg["items"])
            base_text = random.choice(cfg["fake"]).format(item=item, item_upper=item.upper())
            if i % 2 == 0:
                base_text = f"{base_text} {random.choice(fake_suffixes)}"
            rows.append({"review": base_text, "label": 1, "category": cat})

    random.shuffle(rows)
    df = pd.DataFrame(rows)
    df.to_csv(output_path, index=False)
    print(f"[DATASET] Generated {len(df)} reviews ({(df['label']==0).sum()} Genuine, {(df['label']==1).sum()} Fake) -> {output_path}")
    return df


def train_model():
    """Load dataset, preprocess text, train TF-IDF + Logistic Regression, evaluate, and save artifacts."""
    if not os.path.exists(DATASET_PATH):
        df = generate_dataset(DATASET_PATH)
    else:
        df = pd.read_csv(DATASET_PATH)
        if len(df) < 500:
            df = generate_dataset(DATASET_PATH)

    df["cleaned_review"] = df["review"].apply(preprocess_text)

    X_train, X_test, y_train, y_test = train_test_split(
        df["cleaned_review"],
        df["label"],
        test_size=0.2,
        random_state=42,
        stratify=df["label"],
    )

    vectorizer = TfidfVectorizer(max_features=3000, ngram_range=(1, 2))
    X_train_tfidf = vectorizer.fit_transform(X_train)
    X_test_tfidf = vectorizer.transform(X_test)

    model = LogisticRegression(max_iter=1000, random_state=42, C=1.5)
    model.fit(X_train_tfidf, y_train)

    y_pred = model.predict(X_test_tfidf)
    acc = accuracy_score(y_test, y_pred)
    cm = confusion_matrix(y_test, y_pred)
    report = classification_report(y_test, y_pred, target_names=["Genuine (0)", "Fake (1)"])

    print("\n================ MODEL EVALUATION ================")
    print(f"Accuracy: {acc * 100:.2f}%")
    print("\nConfusion Matrix:")
    print(cm)
    print("\nClassification Report:")
    print(report)
    print("==================================================\n")

    joblib.dump(model, MODEL_PATH)
    joblib.dump(vectorizer, VECTORIZER_PATH)
    print(f"[SAVED] Model -> {MODEL_PATH}")
    print(f"[SAVED] Vectorizer -> {VECTORIZER_PATH}")


if __name__ == "__main__":
    train_model()
