import { useEffect, useState } from 'react'
import TripForm from './components/TripForm'
import MapView from './components/MapView'
import RouteCards from './components/RouteCards'
import CheckpointTable from './components/CheckpointTable'
import HourSlider from './components/HourSlider'
import DocsPage from './components/DocsPage'
import { usePlanTrip } from './hooks/usePlanTrip'
import { LEVEL_COLORS, LEVEL_ORDER } from './constants'

function isDocsPath() {
  return window.location.pathname.replace(/\/+$/, '') === '/doc'
}

export default function App() {
  const [showDocs, setShowDocs] = useState(isDocsPath)
  const { data, loading, error, run } = usePlanTrip()
  const [selectedRouteId, setSelectedRouteId] = useState(null)
  const [selectedHour, setSelectedHour] = useState(0)

  useEffect(() => {
    const handlePopState = () => setShowDocs(isDocsPath())
    window.addEventListener('popstate', handlePopState)
    return () => window.removeEventListener('popstate', handlePopState)
  }, [])

  function openMap() {
    window.history.pushState({}, '', '/')
    setShowDocs(false)
  }

  if (showDocs) {
    return <DocsPage onBack={openMap} />
  }

  const routes = data?.routes ?? []

  // Use the user's choice if that route exists in the current plan; otherwise the recommended one.
  const activeRouteId = routes.some((route) => route.id === selectedRouteId)
    ? selectedRouteId
    : data?.recommended_route_id ?? null
  const activeRoute = routes.find((route) => route.id === activeRouteId)

  return (
    <main className="app">
      <MapView
        routes={routes}
        selectedRouteId={activeRouteId}
        selectedHour={selectedHour}
        onSelectRoute={setSelectedRouteId}
      />

      <aside className="planner-panel glass">
        <header className="header">
          <div className="brand">
            <span className="brand-dot" />
            <h1>Truck Route Weather</h1>
          </div>
          <p>Compare 3 truck routes by corridor weather risk</p>
        </header>

        <TripForm onSubmit={run} disabled={loading} />

        {loading && <p className="status">Planning routes...</p>}
        {error && <p className="error">Error: {error}</p>}
        {!data && !loading && !error && (
          <p className="status">Enter a trip to compare routes on the map.</p>
        )}
      </aside>

      {data && (
        <section className="routes-bar" aria-label="Route recommendations">
          <RouteCards
            routes={routes}
            recommendedId={data.recommended_route_id}
            selectedRouteId={activeRouteId}
            onSelect={setSelectedRouteId}
          />
        </section>
      )}

      {activeRoute && (
        <aside className="eta-panel glass">
          <CheckpointTable route={activeRoute} />
        </aside>
      )}

      {data && (
        <ul className="legend glass" aria-label="Weather risk levels">
          {LEVEL_ORDER.map((level) => (
            <li key={level}>
              <span className="swatch" style={{ background: LEVEL_COLORS[level] }} />
              {level.replace('_', ' ')}
            </li>
          ))}
        </ul>
      )}

      {data && (
        <div className="map-slider glass">
          <HourSlider value={selectedHour} onChange={setSelectedHour} />
        </div>
      )}
    </main>
  )
}
