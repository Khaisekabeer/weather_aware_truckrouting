import { Fragment, useEffect, useMemo } from 'react'
import { MapContainer, TileLayer, Polyline, CircleMarker, Popup, useMap } from 'react-leaflet'
import { FALLBACK_COLOR, LEVEL_COLORS } from '../constants'

// Zooms the map so every route is visible.
function FitBounds({ positions }) {
  const map = useMap()
  useEffect(() => {
    if (positions.length > 0) map.fitBounds(positions, { padding: [30, 30] })
  }, [map, positions])
  return null
}
function routePieces(route, selectedHour){
  return route.checkpoints.map((checkpoint,i)=>{
    const next = route.checkpoints[i + 1]
    const start = checkpoint.geometry_index
    const end = next ? next.geometry_index + 1 : route.geometry.length
    return {
      key: checkpoint.distance_miles,
      positions: route.geometry.slice(start,end),
      level: checkpoint.hourly_levels?.[selectedHour],
    }
  })
}
export default function MapView({ routes, selectedRouteId, selectedHour, onSelectRoute }) {
  // All route points, used to fit the map. Recomputed only when routes change.
  const positions = useMemo(() => routes.flatMap((route) => route.geometry), [routes])

  return (
    <MapContainer center={[39.5, -98.35]} zoom={4} className="map">
      <TileLayer
        attribution="&copy; OpenStreetMap contributors"
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds positions={positions} />

      {routes.map((route) => {
        const selected = route.id === selectedRouteId
        return (
          <Fragment key={route.id}>
            {!selected && (
  <Polyline
    positions={route.geometry}
    pathOptions={{ color: '#9e9e9e', weight: 3, opacity: 0.5 }}
    eventHandlers={{ click: () => onSelectRoute(route.id) }}
  />
)}
           {selected &&
  routePieces(route, selectedHour).map((piece) => {
    const colour = LEVEL_COLORS[piece.level] ?? FALLBACK_COLOR
    return (
      <Fragment key={piece.key}>
        {/* Wide, soft band: the corridor. It ignores clicks. */}
        <Polyline
          positions={piece.positions}
          interactive={false}
          pathOptions={{ color: colour, weight: 18, opacity: 0.35 }}
        />
        {/* Thin, solid line on top: the road. Clicking it selects the route. */}
        <Polyline
          positions={piece.positions}
          pathOptions={{ color: colour, weight: 5, opacity: 1 }}
          eventHandlers={{ click: () => onSelectRoute(route.id) }}
        />
      </Fragment>
    )
  })}
            {selected &&
              route.checkpoints.map((checkpoint) => {
                const level = checkpoint.hourly_levels?.[selectedHour]
                return (
                  <CircleMarker
                    key={checkpoint.distance_miles}
                    center={[checkpoint.lat, checkpoint.lon]}
                    radius={8}
                    pathOptions={{
                      color: '#222',
                      fillColor: LEVEL_COLORS[level] ?? FALLBACK_COLOR,
                      fillOpacity: 1,
                    }}
                  >
                    <Popup>
                      Mile {checkpoint.distance_miles}
                      <br />
                      ETA: {new Date(checkpoint.eta).toLocaleString()}
                      <br />
                      Level at +{selectedHour} h: {level ?? 'n/a'}
                    </Popup>
                  </CircleMarker>
                )
              })}
          </Fragment>
        )
      })}
    </MapContainer>
  )
}
