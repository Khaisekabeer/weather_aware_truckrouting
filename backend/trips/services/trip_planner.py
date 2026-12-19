from bisect import bisect_left
from datetime import timedelta, timezone

from trips.constants import DEFAULT_CHECKPOINT_INTERVAL_MILES
from trips.services import geometry, metrics, risk, timing
from trips.services.geocoding import geocode_place
from trips.services.routing import fetch_alternative_routes
from trips.services.weather import fetch_hourly_weather


def plan_trip(trip):
    origin = geocode_place(trip["origin"])
    destination = geocode_place(trip["destination"])

    routes = []

    for points in fetch_alternative_routes(origin, destination):
        routes.append(_sample_route(points))

    # Departure is in the origin's local time, as the user typed it.
    departure = trip["departure_time"].replace(tzinfo=None)

    # Weather forecasts are hourly, so start from the beginning of the hour.
    forecast_start = departure.replace(
        minute=0,
        second=0,
        microsecond=0,
    )

    # One weather request for the checkpoints of all routes.
    all_points = []

    for route in routes:
        all_points.extend(route["points"])

    forecasts = iter(fetch_hourly_weather(all_points, forecast_start))

    results = []

    for number, route in enumerate(routes, start=1):
        route_forecasts = [next(forecasts) for _ in route["points"]]

        route_result = _build_route(
            number,
            route,
            route_forecasts,
            departure,
            forecast_start,
            trip["load_weight_lb"],
        )

        results.append(route_result)

    recommended_id = metrics.recommended_route_id(results)

    return {
        "recommended_route_id": recommended_id,
        "routes": results,
    }


def _sample_route(points):
    totals = geometry.cumulative_miles(points)

    route_length = totals[-1]

    checkpoint_miles = geometry.checkpoint_miles(
        route_length,
        DEFAULT_CHECKPOINT_INTERVAL_MILES,
    )

    checkpoint_points = [
        geometry.point_at_mile(points, totals, mile) for mile in checkpoint_miles
    ]
    # Index of the road point where each checkpoint sits, used to colour map segments.
    checkpoint_indexes = [
        min(bisect_left(totals, mile), len(points) - 1) for mile in checkpoint_miles
    ]
    return {
        "geometry": points,
        "length": route_length,
        "miles": checkpoint_miles,
        "points": checkpoint_points,
        "indexes": checkpoint_indexes,
    }


def _build_route(number, route, forecasts, departure, forecast_start, load_lb):
    # Every checkpoint on this route shares the origin's time zone (e.g. UTC-7 for Denver).
    zone = timezone(timedelta(seconds=forecasts[0]["utc_offset_seconds"]))
    checkpoints = []
    levels = []

    for mile, (lat, lon), index, forecast in zip(
        route["miles"], route["points"], route["indexes"], forecasts
    ):
        arrival = timing.arrival_time(departure, mile)
        weather = forecast["hours"][timing.forecast_index(arrival, forecast_start)]

        level = risk.risk_level(weather, load_lb)
        levels.append(level)

        checkpoints.append(
            {
                "distance_miles": round(mile, 2),
                "lat": lat,
                "lon": lon,
                "eta": arrival.replace(tzinfo=zone).isoformat(timespec="minutes"),
                **weather,
                "level": level.name,
                "geometry_index": index,
                # One level per forecast hour, for the 0-48 h slider on the map.
                "hourly_levels": [
                    risk.risk_level(hour, load_lb).name for hour in forecast["hours"]
                ],
            }
        )

    route_miles = route["length"]
    summary = metrics.summarize(
        levels, metrics.segment_miles(route["miles"], route_miles)
    )

    return {
        "id": number,
        "name": f"Route {number}",
        "distance_miles": round(route_miles, 2),
        "duration_hours": round(timing.travel_hours(route_miles), 2),
        **summary,
        "geometry": route["geometry"],
        "checkpoints": checkpoints,
    }
