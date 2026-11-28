"""Flask app: serves the website and the prediction API."""
import json
import math
import os

import joblib
import pandas as pd
from flask import Flask, jsonify, render_template, request

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:
    pass

from ml.config import CONDITIONS, FEATURES, FURNISHING, LIMITS, LOCATIONS, all_locations

MODEL_PATH = os.getenv("MODEL_PATH", "models/house_price_model.joblib")
METRICS_PATH = os.getenv("METRICS_PATH", "models/metrics.json")

app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "change-me")

if os.getenv("CORS_ORIGINS"):
    try:
        from flask_cors import CORS
        CORS(app, origins=os.getenv("CORS_ORIGINS").split(","))
    except ImportError:
        pass


def load_artifacts():
    if not (os.path.exists(MODEL_PATH) and os.path.exists(METRICS_PATH)):
        print("Model not found - training one now (first run only)...")
        from ml.train import main as train
        train()
    with open(METRICS_PATH) as f:
        return joblib.load(MODEL_PATH), json.load(f)


MODEL, METRICS = load_artifacts()


class ValidationError(ValueError):
    pass


def parse_payload(data):
    """Validate user input and return a clean feature dict."""
    out = {}
    for key, (lo, hi) in LIMITS.items():
        try:
            value = float(data[key])
        except (KeyError, TypeError, ValueError):
            raise ValidationError(f"'{key}' is required and must be a number.")
        if not lo <= value <= hi:
            raise ValidationError(f"'{key}' must be between {lo} and {hi}.")
        out[key] = value
    choices = {"location": all_locations(), "condition": list(CONDITIONS), "furnishing": list(FURNISHING)}
    for key, allowed in choices.items():
        if data.get(key) not in allowed:
            raise ValidationError(f"'{key}' must be one of: {', '.join(allowed)}.")
        out[key] = data[key]
    return out


def predict_price(features):
    return float(MODEL.predict(pd.DataFrame([features])[FEATURES])[0])


def explain(features, price):
    """What-if explanation: how much each input moves the price vs. a typical home."""
    base = METRICS["baseline"]
    labels = {"area_sqft": "Area", "bhk": "Bedrooms", "balconies": "Balconies", "bathrooms": "Bathrooms", "location": "Location", "condition": "Condition",
              "age_years": "Property age", "furnishing": "Furnishing", "floor": "Floor"}
    impacts = []
    for key, label in labels.items():
        swapped = dict(features)
        swapped[key] = base[key]
        delta = price - predict_price(swapped)
        impacts.append({"factor": label, "impact_inr": round(delta, -3)})
    impacts.sort(key=lambda i: abs(i["impact_inr"]), reverse=True)
    return impacts


@app.get("/")
def index():
    return render_template("index.html")


@app.get("/api/health")
def health():
    return jsonify(status="ok", model=METRICS["model"])


@app.get("/api/meta")
def meta():
    return jsonify(
        cities=[{"city": c, "localities": list(l)} for c, l in LOCATIONS.items()],
        conditions=list(CONDITIONS),
        furnishing=list(FURNISHING),
        limits=LIMITS,
        metrics={k: METRICS[k] for k in ("model", "r2", "mae_inr", "mape_pct", "train_rows")},
    )


@app.post("/api/predict")
def predict():
    try:
        features = parse_payload(request.get_json(silent=True) or {})
    except ValidationError as err:
        return jsonify(error=str(err)), 400
    price = predict_price(features)
    spread = 1.28 * METRICS["log_resid_std"]  # ~80% likely range
    return jsonify(
        price_inr=round(price, -3),
        low_inr=round(price * math.exp(-spread), -3),
        high_inr=round(price * math.exp(spread), -3),
        price_per_sqft=round(price / features["area_sqft"]),
        factors=explain(features, price),
    )


if __name__ == "__main__":
    app.run(
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", 5000)),
        debug=os.getenv("FLASK_DEBUG", "0") == "1",
    )
