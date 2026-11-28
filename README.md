# 🏡 Nestimate – House Price Predictor

A supervised-learning project that estimates a home's price from its **area, BHK, location and condition** (plus balconies, bathrooms, age, floor, furnishing and parking). It ships with a trained regression model, a Flask API and an interactive, animated pastel website.

![stack](https://img.shields.io/badge/python-3.10%2B-blue) ![ml](https://img.shields.io/badge/scikit--learn-regression-orange) ![license](https://img.shields.io/badge/license-MIT-green)

## Features

**Website**
- Custom bedrooms (1–10), bathrooms and balconies: use the +/− buttons or type any number.
- Live price: the estimate updates as you change any detail (no submit button).
- Animated house illustration that reflects your inputs: windows = bedrooms, railed balconies = balconies, size = area, wall colour and repair marks = condition, glowing windows = furnishing, garage = parking.
- Count-up price with a likely range (about 80%) and price per sq ft.
- "What shaped this price" chart: how much each input moved the estimate versus a typical home.
- Save up to four estimates and click one to restore it.
- 12 localities across 6 cities, prices in ₹ (Lakh / Crore).
- Responsive, keyboard-accessible, respects reduced-motion settings.

**Machine learning**
- Compares Ridge regression, Random Forest and Gradient Boosting with 5-fold cross-validation and keeps the best.
- Predicts log(price), so errors behave like percentages.
- Reports R², MAE, RMSE and MAPE on a held-out 20% test set.
- Input validation on the API; model trains automatically on first run if missing.

## Technology stack

| Layer | Tools |
|---|---|
| Model | Python, scikit-learn (Pipeline, ColumnTransformer, GradientBoostingRegressor), pandas, NumPy, joblib |
| API | Flask, python-dotenv, Flask-CORS (optional) |
| Frontend | HTML, CSS, vanilla JavaScript, inline SVG, Google Fonts (Bricolage Grotesque, Figtree) |
| Tests | pytest |

## Project structure

```
├── app.py              Flask app + prediction API
├── ml/
│   ├── config.py       locations, categories, feature schema
│   ├── generate_data.py  synthetic dataset generator
│   └── train.py        train, compare, evaluate, save model
├── templates/index.html
├── static/             style.css, app.js
├── data/               housing.csv (generated)
├── models/             trained model + metrics (generated)
├── tests/test_api.py
├── .env.example        placeholder environment variables
└── requirements.txt
```

## Setup

```bash
# 1. Clone and enter the project
git clone https://github.com/<your-username>/house-price-predictor.git
cd house-price-predictor

# 2. Create a virtual environment
python -m venv .venv
source .venv/bin/activate        # Windows: .venv\Scripts\activate

# 3. Install dependencies
pip install -r requirements.txt

# 4. Configure environment variables
cp .env.example .env             # then edit the values

# 5. (Optional) generate data and train; the app does this automatically if skipped
python -m ml.generate_data
python -m ml.train

# 6. Run the website
python app.py
```

Open <http://127.0.0.1:5000>.

Run the tests with `pytest`.

## Environment variables

Copy `.env.example` to `.env`. Never commit `.env`.

| Variable | Purpose | Default |
|---|---|---|
| `HOST` | Server host | `127.0.0.1` |
| `PORT` | Server port | `5000` |
| `FLASK_DEBUG` | `1` enables debug mode | `0` |
| `SECRET_KEY` | Flask secret (placeholder, change it) | `change-me` |
| `CORS_ORIGINS` | Comma-separated origins allowed to call the API | empty |
| `DATA_PATH` | Training CSV | `data/housing.csv` |
| `MODEL_PATH` | Saved model file | `models/house_price_model.joblib` |
| `METRICS_PATH` | Saved metrics file | `models/metrics.json` |
| `RANDOM_SEED` | Reproducibility | `42` |

## API

`GET /api/meta` returns cities, localities, options and model metrics.

`POST /api/predict`

```json
{
  "area_sqft": 1200, "bhk": 3, "bathrooms": 2, "balconies": 1, "age_years": 5, "floor": 3, "parking": 1,
  "location": "Malviya Nagar", "condition": "Good", "furnishing": "Semi-furnished"
}
```

`bhk` accepts 1–10, `balconies` 0–6 and `bathrooms` 1–6.

Returns `price_inr`, `low_inr`, `high_inr`, `price_per_sqft` and `factors`. Invalid input returns HTTP 400 with an `error` message.

## About the data and accuracy

The bundled dataset is **synthetic**: generated from per-locality price rates adjusted for condition, age, floor, furnishing, area and parking, with random market noise. That makes the project runnable out of the box, but the high R² (about 0.99) reflects how the data was generated, not real-market accuracy. For real estimates, replace `data/housing.csv` with real listings (a Kaggle housing dataset works) using the same columns, update `ml/config.py` for your locations, and run `python -m ml.train`.

Estimates are indicative and are not a professional valuation.

## Ideas for next steps

- Train on real listings and add more localities.
- Add an interactive map for location selection.
- Add SHAP values for richer explanations.
- Deploy with Gunicorn on Render, Railway or Fly.io.

## License

MIT, see [LICENSE](LICENSE).
