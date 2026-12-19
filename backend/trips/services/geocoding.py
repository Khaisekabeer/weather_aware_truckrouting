"""Convert a place name into latitude and longitude."""

import os

import requests

from trips.constants import GEOCODING_TIMEOUT_SECONDS
from trips.exceptions import ProviderError

NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"


def geocode_place(name: str) -> tuple[float, float]:
    """Find the coordinates of a place."""

    user_agent = os.getenv("NOMINATIM_USER_AGENT")

    if not user_agent:
        raise ProviderError("Nominatim configuration is missing.")

    try:
        response = requests.get(
            NOMINATIM_URL,
            params={
                "q": name,
                "format": "json",
                "limit": 1,
            },
            headers={"User-Agent": user_agent},
            timeout=GEOCODING_TIMEOUT_SECONDS,
        )

        response.raise_for_status()
        results = response.json()

    except (requests.RequestException, ValueError) as error:
        raise ProviderError("Could not connect to the geocoding service.") from error

    if not results:
        raise ProviderError(f"No location found for '{name}'.")

    location = results[0]

    try:
        latitude = float(location["lat"])
        longitude = float(location["lon"])
    except (KeyError, TypeError, ValueError) as error:
        raise ProviderError("Invalid location data received.") from error

    return latitude, longitude
