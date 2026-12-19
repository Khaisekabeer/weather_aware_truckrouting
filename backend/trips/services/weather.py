"""Fetch hourly weather forecasts for route checkpoints."""

from datetime import timedelta

import requests

from trips.constants import FORECAST_HOURS, WEATHER_TIMEOUT_SECONDS
from trips.exceptions import WeatherUnavailableError

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"


def fetch_hourly_weather(points, start):
    """Fetch weather forecasts for all route points."""

    end = start + timedelta(hours=FORECAST_HOURS)

    latitudes = [f"{lat:.4f}" for lat, lon in points]
    longitudes = [f"{lon:.4f}" for lat, lon in points]

    params = {
        "latitude": ",".join(latitudes),
        "longitude": ",".join(longitudes),
        "hourly": "wind_speed_10m,rain,snowfall",
        "wind_speed_unit": "mph",
        "precipitation_unit": "inch",
        "timezone": "auto",
        "start_hour": start.strftime("%Y-%m-%dT%H:%M"),
        "end_hour": end.strftime("%Y-%m-%dT%H:%M"),
    }

    try:
        response = requests.get(
            OPEN_METEO_URL,
            params=params,
            timeout=WEATHER_TIMEOUT_SECONDS,
        )
        response.raise_for_status()
        data = response.json()

    except (requests.RequestException, ValueError) as error:
        raise WeatherUnavailableError("Unable to fetch weather forecasts.") from error

    # Convert a single location response into a list.
    if isinstance(data, dict):
        locations = [data]
    else:
        locations = data

    # Basic validation.
    if not isinstance(locations, list) or len(locations) != len(points):
        raise WeatherUnavailableError("Weather service returned unexpected data.")

    forecasts = []

    for location in locations:
        try:
            hourly = location["hourly"]

            wind = hourly["wind_speed_10m"]
            rain = hourly["rain"]
            snow = hourly["snowfall"]

            if not (len(wind) == len(rain) == len(snow)):
                raise WeatherUnavailableError("Weather data has inconsistent lengths.")

            hours = []

            for w, r, s in zip(wind, rain, snow):
                if w is None or r is None or s is None:
                    raise WeatherUnavailableError(
                        "Weather data contains missing values."
                    )

                hours.append(
                    {
                        "wind_mph": w,
                        "rain_in_hr": r,
                        "snow_in_hr": s,
                    }
                )

            forecasts.append(
                {
                    "utc_offset_seconds": location["utc_offset_seconds"],
                    "hours": hours,
                }
            )

        except (KeyError, TypeError) as error:
            raise WeatherUnavailableError(
                "Weather response is missing required data."
            ) from error

    return forecasts
