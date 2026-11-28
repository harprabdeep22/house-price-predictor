"""Train, compare and save the house price model.

Usage:  python -m ml.train
Compares three supervised regressors with cross-validation, keeps the best one,
evaluates it on a held-out test set and saves the model plus its metrics.
"""
import json
import os

import joblib
import numpy as np
import pandas as pd
from sklearn.compose import ColumnTransformer, TransformedTargetRegressor
from sklearn.ensemble import GradientBoostingRegressor, RandomForestRegressor
from sklearn.linear_model import Ridge
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

from ml.config import CATEGORICAL, FEATURES, NUMERIC, TARGET
from ml.generate_data import generate

try:
    from dotenv import load_dotenv
    load_dotenv()
except ImportError:  # python-dotenv is optional
    pass

DATA_PATH = os.getenv("DATA_PATH", "data/housing.csv")
MODEL_PATH = os.getenv("MODEL_PATH", "models/house_price_model.joblib")
METRICS_PATH = os.getenv("METRICS_PATH", "models/metrics.json")
SEED = int(os.getenv("RANDOM_SEED", 42))


def build_pipeline(regressor):
    pre = ColumnTransformer([
        ("num", StandardScaler(), NUMERIC),
        ("cat", OneHotEncoder(handle_unknown="ignore"), CATEGORICAL),
    ])
    # predict log(price): errors become percentages and prices can't go negative
    model = TransformedTargetRegressor(regressor=regressor, func=np.log1p, inverse_func=np.expm1)
    return Pipeline([("prep", pre), ("model", model)])


def candidates():
    return {
        "Ridge regression": Ridge(alpha=1.0),
        "Random forest": RandomForestRegressor(n_estimators=150, min_samples_leaf=2, n_jobs=-1, random_state=SEED),
        "Gradient boosting": GradientBoostingRegressor(n_estimators=400, learning_rate=0.06, max_depth=4, random_state=SEED),
    }


def main():
    if not os.path.exists(DATA_PATH):
        print(f"{DATA_PATH} not found - generating synthetic data")
        os.makedirs(os.path.dirname(DATA_PATH) or ".", exist_ok=True)
        generate(12000, SEED).to_csv(DATA_PATH, index=False)

    df = pd.read_csv(DATA_PATH).dropna()
    X, y = df[FEATURES], df[TARGET]
    X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=SEED)

    print("Cross-validated R2 (5-fold):")
    scores = {}
    for name, reg in candidates().items():
        s = cross_val_score(build_pipeline(reg), X_tr, y_tr, cv=5, scoring="r2").mean()
        scores[name] = float(s)
        print(f"  {name:<18} {s:.4f}")

    best = max(scores, key=scores.get)
    print(f"Best model: {best}")
    pipe = build_pipeline(candidates()[best]).fit(X_tr, y_tr)

    pred = pipe.predict(X_te)
    log_resid = np.log1p(y_te.values) - np.log1p(pred)
    metrics = {
        "model": best,
        "train_rows": int(len(X_tr)),
        "test_rows": int(len(X_te)),
        "r2": float(r2_score(y_te, pred)),
        "mae_inr": float(mean_absolute_error(y_te, pred)),
        "rmse_inr": float(np.sqrt(mean_squared_error(y_te, pred))),
        "mape_pct": float(np.mean(np.abs((y_te - pred) / y_te)) * 100),
        "log_resid_std": float(np.std(log_resid)),
        "cv_r2": scores,
        # typical home, used by the "what moved the price" explanation
        "baseline": {
            **{c: float(X[c].median()) for c in NUMERIC},
            **{c: str(X[c].mode()[0]) for c in CATEGORICAL},
        },
    }
    os.makedirs(os.path.dirname(MODEL_PATH) or ".", exist_ok=True)
    joblib.dump(pipe, MODEL_PATH)
    with open(METRICS_PATH, "w") as f:
        json.dump(metrics, f, indent=2)
    print(f"Test R2={metrics['r2']:.4f}  MAE=Rs {metrics['mae_inr']:,.0f}  MAPE={metrics['mape_pct']:.2f}%")
    print(f"Saved {MODEL_PATH} and {METRICS_PATH}")


if __name__ == "__main__":
    main()
