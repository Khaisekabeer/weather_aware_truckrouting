from trips.services.risk import RiskLevel


def segment_miles(checkpoint_miles, route_miles):
    # Each checkpoint covers the road up to the next one (or the route's end).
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
    total_miles = sum(miles)

    severe_miles = 0
    high_miles = 0
    weighted_risk = 0

    for level, distance in zip(levels, miles):
        # No Travel counts as severe too.
        if level >= RiskLevel.SEVERE:
            severe_miles += distance

        if level == RiskLevel.HIGH:
            high_miles += distance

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
    # Safety first; travel time only breaks ties.
    return (
        route["severe_miles"],
        route["high_miles"],
        route["avg_risk"],
        route["duration_hours"],
    )


def recommended_route_id(routes):
    if not routes:
        raise ValueError("No routes available for recommendation.")

    best_route = min(routes, key=ranking_key)

    return best_route["id"]
