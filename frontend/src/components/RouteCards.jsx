export default function RouteCards({ routes, recommendedId, selectedRouteId, onSelect }) {
  return (
    <div className="route-cards">
      {routes.map((route) => {
        const selected = route.id === selectedRouteId
        return (
          <button
            key={route.id}
            type="button"
            className={selected ? 'route-card glass selected' : 'route-card glass'}
            onClick={() => onSelect(route.id)}
          >
            <div className="route-card-top">
              <strong>{route.name}</strong>
              {route.id === recommendedId && <span className="badge">Recommended</span>}
            </div>
            <div className="route-card-main">
              {route.distance_miles} mi &middot; {route.duration_hours} h
            </div>
            <div className="route-card-meta">
              Sev {route.severe_miles} mi &middot; High {route.high_miles} mi &middot; Avg{' '}
              {route.avg_risk}
            </div>
          </button>
        )
      })}
    </div>
  )
}
