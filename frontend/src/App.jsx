import { useState } from 'react'
import TripForm from './components/TripForm'
import MapView from './components/MapView'
import RouteCards from './components/RouteCards'
import CheckpointTable from './components/CheckpointTable'
import HourSlider from './components/HourSlider'
import { usePlanTrip } from './hooks/usePlanTrip'
import { LEVEL_COLORS, LEVEL_ORDER } from './constants'

export default function App() {
  const { data, loading, error, run } = usePlanTrip()
  const [selectedRouteId, setSelectedRouteId] = useState(null)
  const [selectedHour, setSelectedHour] = useState(0)

  const routes = data?.routes ?? []

  // Use the user's choice if that route exists in the current plan; otherwise the recommended one.
  const activeRouteId = routes.some((route) => route.id === selectedRouteId)
    ? selectedRouteId
    : data?.recommended_route_id ?? null
  const activeRoute = routes.find((route) => route.id === activeRouteId)

  return (
    <main className="app">
      <h1>Weather-Aware Truck Routing</h1>

      <TripForm onSubmit={run} disabled={loading} />

      {loading && <p>Planning routes...</p>}
      {error && <p className="error">Error: {error}</p>}
      {!data && !loading && !error && <p>Enter a trip to see routes.</p>}

      {data && (
        <>
          <HourSlider value={selectedHour} onChange={setSelectedHour} />

          <ul className="legend">
            {LEVEL_ORDER.map((level) => (
              <li key={level}>
                <span className="swatch" style={{ background: LEVEL_COLORS[level] }} /> {level}
              </li>
            ))}
          </ul>

          <div className="layout">
            <MapView
              routes={routes}
              selectedRouteId={activeRouteId}
              selectedHour={selectedHour}
              onSelectRoute={setSelectedRouteId}
            />

            <div>
              <RouteCards
                routes={routes}
                recommendedId={data.recommended_route_id}
                selectedRouteId={activeRouteId}
                onSelect={setSelectedRouteId}
              />
              {activeRoute && <CheckpointTable route={activeRoute} />}
            </div>
          </div>
        </>
      )}
    </main>
  )
}
