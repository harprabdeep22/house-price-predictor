"""Shared constants: locations, categories and the feature schema."""

# base price per sq ft (INR) for an average-condition home in each locality
LOCATIONS = {
    "Jaipur": {
        "C-Scheme": 12000,
        "Malviya Nagar": 8500,
        "Vaishali Nagar": 7000,
        "Tonk Road": 6000,
        "Mansarovar": 5500,
        "Jagatpura": 5200,
    },
    "Mumbai": {"Andheri West": 24000, "Powai": 21000},
    "Delhi NCR": {"Dwarka": 11000, "Noida Sector 62": 8200},
    "Bengaluru": {"Whitefield": 9000, "Indiranagar": 15000},
    "Pune": {"Hinjewadi": 7500, "Kothrud": 11500},
    "Hyderabad": {"Gachibowli": 9500, "Kondapur": 8200},
}

# value multiplier per condition (shown on the website as "condition")
CONDITIONS = {
    "Needs repair": 0.80,
    "Average": 0.93,
    "Good": 1.00,
    "Like new": 1.12,
}

FURNISHING = {"Unfurnished": 1.00, "Semi-furnished": 1.04, "Fully furnished": 1.09}

NUMERIC = ["area_sqft", "bhk", "bathrooms", "balconies", "age_years", "floor", "parking"]
CATEGORICAL = ["location", "condition", "furnishing"]
FEATURES = NUMERIC + CATEGORICAL
TARGET = "price_inr"

LIMITS = {
    "area_sqft": (300, 5000),
    "bhk": (1, 10),
    "bathrooms": (1, 6),
    "balconies": (0, 6),
    "age_years": (0, 40),
    "floor": (0, 25),
    "parking": (0, 3),
}


def all_locations():
    return [loc for city in LOCATIONS.values() for loc in city]


def location_rate(location):
    for city in LOCATIONS.values():
        if location in city:
            return city[location]
    raise KeyError(location)
