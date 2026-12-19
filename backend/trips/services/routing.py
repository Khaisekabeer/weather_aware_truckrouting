"""Fetch alternative truck routes from OpenRouteService."""

import os

import requests

from trips.constants import MAX_ALTERNATIVE_ROUTE_KM, ROUTING_TIMEOUT_SECONDS
from trips.exceptions import ProviderError, TooFewRoutesError, TripTooLongError

ROUTING_URL = (
    "https://api.heigit.org/openrouteservice/v2/directions/driving-hgv/geojson"
)

ALTERNATIVE_OPTIONS = {
    "target_count": 3,
    "share_factor": 0.6,
    "weight_factor": 1.6,
}

ROUTES_NEEDED = 3


def _post(body):
    # Send a routing request using our API key.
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
        raise ProviderError("Unable to fetch routes.") from error


def _features(data):
    # Get the available routes from the API response.
    try:
        return data["features"]
    except (KeyError, TypeError) as error:
        raise ProviderError("Invalid routing response.") from error


def _points(feature):
    # Convert (longitude, latitude) into (latitude, longitude).
    try:
        return [(lat, lon) for lon, lat in feature["geometry"]["coordinates"]]
    except (KeyError, TypeError, ValueError) as error:
        raise ProviderError("Invalid route coordinates.") from error


def fetch_alternative_routes(origin, destination):
    # OpenRouteService expects coordinates in longitude-latitude order.
    coordinates = [
        [origin[1], origin[0]],
        [destination[1], destination[0]],
    ]

    # Check the trip distance before requesting alternative routes.
    data = _post({"coordinates": coordinates})
    features = _features(data)

    try:
        distance_meters = features[0]["properties"]["summary"]["distance"]
    except (IndexError, KeyError, TypeError) as error:
        raise ProviderError("Could not determine trip distance.") from error

    distance_km = distance_meters / 1000

    if distance_km > MAX_ALTERNATIVE_ROUTE_KM:
        raise TripTooLongError(
            f"Trip distance is approximately {distance_km:.0f} km. "
            f"Maximum supported distance is {MAX_ALTERNATIVE_ROUTE_KM} km."
        )

    # Request three alternative routes.
    data = _post(
        {
            "coordinates": coordinates,
            "alternative_routes": ALTERNATIVE_OPTIONS,
        }
    )

    features = _features(data)

    if len(features) < ROUTES_NEEDED:
        raise TooFewRoutesError(f"Only {len(features)} routes were returned.")

    # Return the routes as latitude-longitude coordinate lists.
    return [_points(feature) for feature in features[:ROUTES_NEEDED]]
