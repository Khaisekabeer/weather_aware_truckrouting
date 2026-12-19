# Distances along a route and points at a given distance.

import math
from bisect import bisect_left

from trips.constants import EARTH_RADIUS_MILES


def haversine_miles(start, end):
    # Straight-line distance in miles between two (latitude, longitude) points.
    lat1, lon1 = map(math.radians, start)
    lat2, lon2 = map(math.radians, end)
    a = (
        math.sin((lat2 - lat1) / 2) ** 2
        + math.cos(lat1) * math.cos(lat2) * math.sin((lon2 - lon1) / 2) ** 2
    )
    return 2 * EARTH_RADIUS_MILES * math.asin(math.sqrt(a))


def cumulative_miles(points):
    # Miles from the start of the route to each point.
    totals = [0.0]
    for previous, current in zip(points, points[1:]):
        totals.append(totals[-1] + haversine_miles(previous, current))
    return totals


def point_at_mile(points, totals, mile):
    # The (latitude, longitude) found `mile` miles along the route.
    if mile <= 0:
        return points[0]
    if mile >= totals[-1]:
        return points[-1]

    # totals[i - 1] < mile <= totals[i], so the point lies between points i-1 and i.
    i = bisect_left(totals, mile)
    fraction = (mile - totals[i - 1]) / (totals[i] - totals[i - 1])
    (lat1, lon1), (lat2, lon2) = points[i - 1], points[i]
    return lat1 + fraction * (lat2 - lat1), lon1 + fraction * (lon2 - lon1)


def checkpoint_miles(route_miles, interval_miles):
    # 0, interval, 2 x interval, ... up to (not including) the route's end.
    count = math.ceil(route_miles / interval_miles)
    return [step * interval_miles for step in range(max(count, 1))]
