"""Create a synthetic but realistic housing dataset.

Replace data/housing.csv with real listings (same columns) to train on real data.
Usage:  python -m ml.generate_data --rows 12000
"""
import argparse
import os

import numpy as np
import pandas as pd

from ml.config import CONDITIONS, FURNISHING, LIMITS, LOCATIONS, location_rate

AREA_BY_BHK = {1: (350, 750), 2: (750, 1250), 3: (1150, 1900), 4: (1800, 2900), 5: (2800, 4200),
               6: (3400, 4800), 7: (3800, 5000), 8: (4200, 5000), 9: (4400, 5000), 10: (4600, 5000)}


def generate(rows=12000, seed=42):
    rng = np.random.default_rng(seed)
    locs = [l for city in LOCATIONS.values() for l in city]
    data = []
    for _ in range(rows):
        bhk = int(rng.choice(range(1, 11), p=[0.10, 0.30, 0.30, 0.15, 0.07, 0.04, 0.02, 0.01, 0.005, 0.005]))
        lo, hi = AREA_BY_BHK[bhk]
        area = int(rng.uniform(lo, hi))
        baths = int(np.clip(bhk + rng.integers(-1, 2), 1, LIMITS["bathrooms"][1]))
        balconies = int(np.clip(round(bhk * 0.6 + rng.normal(0, 1)), 0, LIMITS["balconies"][1]))
        location = str(rng.choice(locs))
        condition = str(rng.choice(list(CONDITIONS), p=[0.12, 0.35, 0.38, 0.15]))
        furnishing = str(rng.choice(list(FURNISHING), p=[0.40, 0.38, 0.22]))
        age = int(np.clip(rng.gamma(2.0, 4.5), 0, 40))
        floor = int(np.clip(rng.gamma(1.6, 3.0), 0, 25))
        parking = int(min(rng.choice([0, 1, 2, 3], p=[0.2, 0.5, 0.25, 0.05]), bhk))

        rate = location_rate(location)
        rate *= CONDITIONS[condition] * FURNISHING[furnishing]
        rate *= max(0.68, 1 - 0.0065 * age)               # depreciation
        rate *= 1 + 0.006 * min(floor, 12)                 # higher floors cost more
        rate *= (area / 1200) ** -0.06                     # bigger homes: slightly cheaper per sq ft
        rate *= float(np.clip(1 + 0.015 * (bhk - np.clip(area / 480, 1, 10)), 0.9, 1.1))  # more bedrooms for the same area
        price = area * rate + parking * 250000 + (baths - bhk) * 150000 + balconies * 100000
        price *= rng.lognormal(0, 0.05)                    # market noise
        data.append((area, bhk, baths, balconies, age, floor, parking, location, condition, furnishing, round(price, -3)))

    cols = ["area_sqft", "bhk", "bathrooms", "balconies", "age_years", "floor", "parking",
            "location", "condition", "furnishing", "price_inr"]
    return pd.DataFrame(data, columns=cols)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--rows", type=int, default=12000)
    ap.add_argument("--seed", type=int, default=int(os.getenv("RANDOM_SEED", 42)))
    ap.add_argument("--out", default=os.getenv("DATA_PATH", "data/housing.csv"))
    args = ap.parse_args()
    os.makedirs(os.path.dirname(args.out) or ".", exist_ok=True)
    df = generate(args.rows, args.seed)
    df.to_csv(args.out, index=False)
    print(f"Wrote {len(df)} rows to {args.out}")
