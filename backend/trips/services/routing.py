"""Route alternatives from OpenRouteService, using the truck (HGV) profile."""

import os

import requests

from trips.constants import MAX_ALTERNATIVE_ROUTE_KM, ROUTING_TIMEOUT_SECONDS
from trips.exceptions import ProviderError, TooFewRoutesError, TripTooLongError

ROUTING_URL = "https://api.heigit.org/openrouteservice/v2/directions/driving-hgv/geojson"
ALTERNATIVE_OPTIONS = {"target_count": 3, "share_factor": 0.6, "weight_factor": 1.6}
ROUTES_NEEDED = 3


def _post(body):
    api_key = os.environ.get("ORS_API_KEY")
    if not api_key:
        raise ProviderError("OpenRouteService API key is not configured.")
    try:
        response = requests.post(
            ROUTING_URL,
            json=body,
            headers={"Authorization": api_key},
            timeout=ROUTING_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        return response.json()
    except (requests.RequestException, ValueError) as error:
        raise ProviderError(f"Routing request failed: {error}") from error


def _features(data):
    try:
        return data["features"]
    except (KeyError, TypeError) as error:
        raise ProviderError("Routing response had no route features.") from error


def _points(feature):
    # GeoJSON stores [longitude, latitude]. We return (latitude, longitude).
    try:
        return [(lat, lon) for lon, lat in feature["geometry"]["coordinates"]]
    except (KeyError, TypeError, ValueError) as error:
        raise ProviderError("Routing response had malformed geometry.") from error


def fetch_alternative_routes(origin, destination):
    """Return three routes between two (latitude, longitude) points.

    Each route is a list of (latitude, longitude) points.

    Raises TripTooLongError if the trip is over the alternatives limit, and
    TooFewRoutesError if the service returns fewer than three routes.
    """
    coordinates = [[origin[1], origin[0]], [destination[1], destination[0]]]

    # One plain request first, so an over-limit trip gets a clear message
    # instead of a generic 400 from the alternatives request.
    plain_features = _features(_post({"coordinates": coordinates}))
    try:
        length_meters = plain_features[0]["properties"]["summary"]["distance"]
    except (IndexError, KeyError, TypeError) as error:
        raise ProviderError("Routing response had no trip distance.") from error

    limit_meters = MAX_ALTERNATIVE_ROUTE_KM * 1000
    if length_meters > limit_meters:
        raise TripTooLongError(
            f"This trip is about {length_meters / 1000:.0f} km. "
            f"Route alternatives are only supported for trips up to {MAX_ALTERNATIVE_ROUTE_KM} km."
        )

    features = _features(
        _post({"coordinates": coordinates, "alternative_routes": ALTERNATIVE_OPTIONS})
    )
    if len(features) < ROUTES_NEEDED:
        raise TooFewRoutesError(
            f"Routing service returned {len(features)} routes; {ROUTES_NEEDED} are needed."
        )
    return [_points(feature) for feature in features[:ROUTES_NEEDED]]
