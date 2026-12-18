export default function RouteCards({ routes, recommendedId, selectedRouteId, onSelect }) {
  return (
    <div className="route-cards">
      {routes.map((route) => {
        const selected = route.id === selectedRouteId
        return (
          <button
            key={route.id}
            type="button"
            className={selected ? 'route-card selected' : 'route-card'}
            onClick={() => onSelect(route.id)}
          >
            <strong>{route.name}</strong>
            {route.id === recommendedId && <span className="badge">Recommended</span>}
            <div>Distance: {route.distance_miles} mi</div>
            <div>Duration: {route.duration_hours} h</div>
            <div>Severe miles: {route.severe_miles}</div>
            <div>High miles: {route.high_miles}</div>
            <div>Average risk: {route.avg_risk}</div>
          </button>
        )
      })}
    </div>
  )
}
