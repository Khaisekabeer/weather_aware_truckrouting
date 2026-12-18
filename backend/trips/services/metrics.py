
# Calculate route summaries and recommend the best route.

from trips.services.risk import RiskLevel


def segment_miles(checkpoint_miles, route_miles):
    # Each checkpoint represents the road up to the next checkpoint.
    # For the last checkpoint, use the end of the route.

    distances = []

    for i in range(len(checkpoint_miles)):
        start = checkpoint_miles[i]

        if i + 1 < len(checkpoint_miles):
            end = checkpoint_miles[i + 1]
        else:
            end = route_miles

        distance = end - start
        distances.append(distance)

    return distances


def summarize(levels, miles):
    # Work out how many miles have high or severe weather risk.
    # Also calculate the average risk across the whole route.

    total_miles = sum(miles)

    severe_miles = 0
    high_miles = 0
    weighted_risk = 0

    for level, distance in zip(levels, miles):

        # Severe and no-travel sections are both counted here.
        if level >= RiskLevel.SEVERE:
            severe_miles += distance

        if level == RiskLevel.HIGH:
            high_miles += distance

        # Longer sections should have a bigger effect on the average.
        weighted_risk += level * distance

    average_risk = 0

    if total_miles > 0:
        average_risk = weighted_risk / total_miles

    return {
        "severe_miles": round(severe_miles, 2),
        "high_miles": round(high_miles, 2),
        "avg_risk": round(average_risk, 2),
    }


def ranking_key(route):
    # Compare routes by safety first.
    # Travel time is only considered if the risk scores are tied.

    return (
        route["severe_miles"],
        route["high_miles"],
        route["avg_risk"],
        route["duration_hours"],
    )


def recommended_route_id(routes):
    # There is nothing to recommend if no routes were found.
    if not routes:
        raise ValueError("No routes available for recommendation.")

    # Pick the route with the lowest ranking values.
    best_route = min(routes, key=ranking_key)

    return best_route["id"]
