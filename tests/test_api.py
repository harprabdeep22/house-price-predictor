import pytest

from app import app

GOOD = {"area_sqft": 1200, "bhk": 3, "bathrooms": 2, "balconies": 1, "age_years": 5, "floor": 3, "parking": 1,
        "location": "Malviya Nagar", "condition": "Good", "furnishing": "Semi-furnished"}


@pytest.fixture
def client():
    return app.test_client()


def test_health(client):
    assert client.get("/api/health").json["status"] == "ok"


def test_predict_ok(client):
    res = client.post("/api/predict", json=GOOD)
    assert res.status_code == 200
    body = res.json
    assert body["low_inr"] < body["price_inr"] < body["high_inr"]
    assert 5e6 < body["price_inr"] < 2e7


def test_better_condition_costs_more(client):
    poor = client.post("/api/predict", json={**GOOD, "condition": "Needs repair"}).json["price_inr"]
    new = client.post("/api/predict", json={**GOOD, "condition": "Like new"}).json["price_inr"]
    assert new > poor


def test_bigger_area_costs_more(client):
    small = client.post("/api/predict", json={**GOOD, "area_sqft": 900}).json["price_inr"]
    big = client.post("/api/predict", json={**GOOD, "area_sqft": 1800}).json["price_inr"]
    assert big > small


def test_invalid_input(client):
    assert client.post("/api/predict", json={**GOOD, "area_sqft": 10}).status_code == 400
    assert client.post("/api/predict", json={**GOOD, "location": "Nowhere"}).status_code == 400
    assert client.post("/api/predict", json={}).status_code == 400


def test_custom_bedrooms_and_balconies(client):
    few = client.post("/api/predict", json={**GOOD, "area_sqft": 4000, "bhk": 4}).json["price_inr"]
    many = client.post("/api/predict", json={**GOOD, "area_sqft": 4000, "bhk": 8}).json["price_inr"]
    assert many > few
    none = client.post("/api/predict", json={**GOOD, "balconies": 0}).json["price_inr"]
    lots = client.post("/api/predict", json={**GOOD, "balconies": 4}).json["price_inr"]
    assert lots > none
    assert client.post("/api/predict", json={**GOOD, "bhk": 11}).status_code == 400
