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
            <Polyline
              positions={route.geometry}
              pathOptions={{
                color: selected ? '#1565c0' : '#9e9e9e',
                weight: selected ? 6 : 3,
                opacity: selected ? 1 : 0.5,
              }}
              eventHandlers={{ click: () => onSelectRoute(route.id) }}
            />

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
