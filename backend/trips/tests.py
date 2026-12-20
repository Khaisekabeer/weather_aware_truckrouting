from unittest.mock import patch

from django.test import SimpleTestCase
from rest_framework.test import APIClient

from trips.exceptions import (
    ProviderError,
    TooFewRoutesError,
    TripTooLongError,
    WeatherUnavailableError,
)
from trips.services import metrics, risk
from trips.services.risk import RiskLevel


class RiskClassificationTests(SimpleTestCase):
    def test_wind_boundaries(self):
        self.assertEqual(risk.classify_wind(24.9), RiskLevel.LOW)
        self.assertEqual(risk.classify_wind(25), RiskLevel.MODERATE)
        self.assertEqual(risk.classify_wind(35), RiskLevel.HIGH)
        self.assertEqual(risk.classify_wind(45), RiskLevel.SEVERE)
        self.assertEqual(risk.classify_wind(55), RiskLevel.NO_TRAVEL)

    def test_rain_boundaries(self):
        self.assertEqual(risk.classify_rain(0.09), RiskLevel.LOW)
        self.assertEqual(risk.classify_rain(0.1), RiskLevel.MODERATE)
        self.assertEqual(risk.classify_rain(0.25), RiskLevel.HIGH)
        self.assertEqual(risk.classify_rain(0.5), RiskLevel.SEVERE)
        self.assertEqual(risk.classify_rain(1.0), RiskLevel.SEVERE)
        self.assertEqual(risk.classify_rain(1.01), RiskLevel.NO_TRAVEL)

    def test_snow_boundaries(self):
        self.assertEqual(risk.classify_snow(0.49), RiskLevel.LOW)
        self.assertEqual(risk.classify_snow(0.5), RiskLevel.MODERATE)
        self.assertEqual(risk.classify_snow(1.0), RiskLevel.HIGH)
        self.assertEqual(risk.classify_snow(2.0), RiskLevel.SEVERE)
        self.assertEqual(risk.classify_snow(3.0), RiskLevel.SEVERE)
        self.assertEqual(risk.classify_snow(3.01), RiskLevel.NO_TRAVEL)

    def test_load_weight_overrides(self):
        self.assertEqual(risk.classify_load(45, 30000), RiskLevel.LOW)
        self.assertEqual(risk.classify_load(45, 30001), RiskLevel.NO_TRAVEL)
        self.assertEqual(risk.classify_load(35, 40000), RiskLevel.LOW)
        self.assertEqual(risk.classify_load(35, 40001), RiskLevel.SEVERE)
        self.assertEqual(risk.classify_load(55, 10000), RiskLevel.NO_TRAVEL)

    def test_risk_level_picks_worst_condition(self):
        weather = {"wind_mph": 36, "rain_in_hr": 0.0, "snow_in_hr": 0.0}
        self.assertEqual(risk.risk_level(weather, 45000), RiskLevel.SEVERE)


class MetricsAndRankingTests(SimpleTestCase):
    def test_segment_miles(self):
        self.assertEqual(metrics.segment_miles([0, 25, 50], 60), [25, 25, 10])

    def test_summarize_includes_no_travel_in_severe_and_weights_average(self):
        levels = [RiskLevel.LOW, RiskLevel.HIGH, RiskLevel.NO_TRAVEL]
        miles = [25, 25, 10]
        summary = metrics.summarize(levels, miles)

        self.assertEqual(summary["severe_miles"], 10)
        self.assertEqual(summary["high_miles"], 25)
        self.assertEqual(summary["avg_risk"], round((1 * 25 + 3 * 25 + 5 * 10) / 60, 2))

    def test_ranking_prefers_safety_before_speed(self):
        routes = [
            {"id": 1, "severe_miles": 10, "high_miles": 0, "avg_risk": 1.5, "duration_hours": 1.0},
            {"id": 2, "severe_miles": 0, "high_miles": 25, "avg_risk": 2.0, "duration_hours": 1.8},
        ]
        self.assertEqual(metrics.recommended_route_id(routes), 2)

    def test_ranking_tie_breakers(self):
        by_high = [
            {"id": 1, "severe_miles": 0, "high_miles": 25, "avg_risk": 1.5, "duration_hours": 1.0},
            {"id": 2, "severe_miles": 0, "high_miles": 10, "avg_risk": 2.0, "duration_hours": 1.5},
        ]
        self.assertEqual(metrics.recommended_route_id(by_high), 2)

        by_avg = [
            {"id": 1, "severe_miles": 0, "high_miles": 0, "avg_risk": 1.5, "duration_hours": 1.0},
            {"id": 2, "severe_miles": 0, "high_miles": 0, "avg_risk": 1.2, "duration_hours": 1.4},
        ]
        self.assertEqual(metrics.recommended_route_id(by_avg), 2)

        by_time = [
            {"id": 1, "severe_miles": 0, "high_miles": 0, "avg_risk": 1.0, "duration_hours": 1.4},
            {"id": 2, "severe_miles": 0, "high_miles": 0, "avg_risk": 1.0, "duration_hours": 1.1},
        ]
        self.assertEqual(metrics.recommended_route_id(by_time), 2)

        full_tie = [
            {"id": 1, "severe_miles": 0, "high_miles": 0, "avg_risk": 1.0, "duration_hours": 1.0},
            {"id": 2, "severe_miles": 0, "high_miles": 0, "avg_risk": 1.0, "duration_hours": 1.0},
        ]
        self.assertEqual(metrics.recommended_route_id(full_tie), 1)

    def test_empty_routes_raises(self):
        with self.assertRaises(ValueError):
            metrics.recommended_route_id([])


class TripPlanApiTests(SimpleTestCase):
    def setUp(self):
        self.client = APIClient()
        self.valid_payload = {
            "origin": "Denver, CO",
            "destination": "Boulder, CO",
            "departure_time": "2026-12-19T14:30",
            "load_weight_lb": 35000,
        }

    def test_rejects_zero_load_weight(self):
        payload = {**self.valid_payload, "load_weight_lb": 0}
        response = self.client.post("/api/plan/", payload, format="json")
        self.assertEqual(response.status_code, 400)

    def test_rejects_same_origin_and_destination(self):
        payload = {**self.valid_payload, "destination": "denver, co"}
        response = self.client.post("/api/plan/", payload, format="json")
        self.assertEqual(response.status_code, 400)

    @patch("trips.views.plan_trip")
    def test_returns_200_on_success(self, mock_plan):
        mock_plan.return_value = {"recommended_route_id": 1, "routes": []}
        response = self.client.post("/api/plan/", self.valid_payload, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json()["recommended_route_id"], 1)

    @patch("trips.views.plan_trip", side_effect=TripTooLongError("Too long"))
    def test_returns_422_when_trip_too_long(self, _mock_plan):
        response = self.client.post("/api/plan/", self.valid_payload, format="json")
        self.assertEqual(response.status_code, 422)

    @patch("trips.views.plan_trip", side_effect=TooFewRoutesError("Only 1 route"))
    def test_returns_422_when_too_few_routes(self, _mock_plan):
        response = self.client.post("/api/plan/", self.valid_payload, format="json")
        self.assertEqual(response.status_code, 422)

    @patch("trips.views.plan_trip", side_effect=WeatherUnavailableError("Weather down"))
    def test_returns_503_when_weather_unavailable(self, _mock_plan):
        response = self.client.post("/api/plan/", self.valid_payload, format="json")
        self.assertEqual(response.status_code, 503)

    @patch("trips.views.plan_trip", side_effect=ProviderError("Routing failed"))
    def test_returns_502_on_provider_error(self, _mock_plan):
        response = self.client.post("/api/plan/", self.valid_payload, format="json")
        self.assertEqual(response.status_code, 502)
