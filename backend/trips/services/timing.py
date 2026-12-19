# Travel times at the fixed truck speed.

from datetime import timedelta

from trips.constants import FORECAST_HOURS, TRUCK_SPEED_MPH


def travel_hours(miles):
    return miles / TRUCK_SPEED_MPH


def arrival_time(departure, miles):
    return departure + timedelta(hours=travel_hours(miles))


def forecast_index(arrival, forecast_start):
    # Position of the forecast hour nearest to arrival, kept inside 0..FORECAST_HOURS
    hours = (arrival - forecast_start) / timedelta(hours=1)
    return min(max(round(hours), 0), FORECAST_HOURS)
