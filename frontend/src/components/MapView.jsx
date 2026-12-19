import { useEffect, useRef, useState } from 'react'
import maplibregl from 'maplibre-gl'
import { FALLBACK_COLOR, LEVEL_COLORS } from '../constants'

// Free OpenFreeMap Liberty vector style (no API key, includes 3D buildings).
const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty'
const EMPTY_COLLECTION = { type: 'FeatureCollection', features: [] }

function toLngLat([lat, lon]) {
  return [lon, lat]
}

function formatPopupEta(isoString) {
  return new Date(isoString).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

function buildUnselectedGeoJson(routes, selectedRouteId) {
  const features = routes
    .filter((route) => route.id !== selectedRouteId && route.geometry.length >= 2)
    .map((route) => ({
      type: 'Feature',
      properties: { routeId: route.id },
      geometry: {
        type: 'LineString',
        coordinates: route.geometry.map(toLngLat),
      },
    }))
  return { type: 'FeatureCollection', features }
}

function buildSelectedPiecesGeoJson(route, selectedHour) {
  if (!route) return EMPTY_COLLECTION

  const features = route.checkpoints
    .map((checkpoint, i) => {
      const next = route.checkpoints[i + 1]
      const start = checkpoint.geometry_index
      const end = next ? next.geometry_index + 1 : route.geometry.length
      const coords = route.geometry.slice(start, end).map(toLngLat)
      const level = checkpoint.hourly_levels?.[selectedHour]

      return {
        type: 'Feature',
        properties: { color: LEVEL_COLORS[level] ?? FALLBACK_COLOR },
        geometry: { type: 'LineString', coordinates: coords },
      }
    })
    .filter((feature) => feature.geometry.coordinates.length >= 2)

  return { type: 'FeatureCollection', features }
}

function buildCheckpointsGeoJson(route, selectedHour) {
  if (!route) return EMPTY_COLLECTION

  const features = route.checkpoints.map((checkpoint) => {
    const level = checkpoint.hourly_levels?.[selectedHour]
    return {
      type: 'Feature',
      properties: {
        color: LEVEL_COLORS[level] ?? FALLBACK_COLOR,
        distance: checkpoint.distance_miles,
        eta: formatPopupEta(checkpoint.eta),
        level: level ? level.replace('_', ' ') : 'n/a',
        hour: selectedHour,
      },
      geometry: {
        type: 'Point',
        coordinates: [checkpoint.lon, checkpoint.lat],
      },
    }
  })

  return { type: 'FeatureCollection', features }
}

function syncMapData(map, { routes, selectedRouteId, selectedHour }) {
  const selectedRoute = routes.find((route) => route.id === selectedRouteId)

  map.getSource('unselected-routes')?.setData(buildUnselectedGeoJson(routes, selectedRouteId))
  map.getSource('selected-pieces')?.setData(buildSelectedPiecesGeoJson(selectedRoute, selectedHour))
  map.getSource('checkpoints')?.setData(buildCheckpointsGeoJson(selectedRoute, selectedHour))
}

function fitRoutes(map, routes) {
  const bounds = new maplibregl.LngLatBounds()
  let count = 0

  for (const route of routes) {
    for (const point of route.geometry) {
      bounds.extend(toLngLat(point))
      count += 1
    }
  }
  if (count === 0) return

  const isWide = window.innerWidth > 1180
  map.fitBounds(bounds, {
    padding: isWide
      ? { top: 110, right: 370, bottom: 95, left: 330 }
      : { top: 40, right: 40, bottom: 40, left: 40 },
    duration: 750,
    maxZoom: 13,
  })
}

export default function MapView({ routes, selectedRouteId, selectedHour, onSelectRoute }) {
  const containerRef = useRef(null)
  const mapRef = useRef(null)
  const readyRef = useRef(false)
  const onSelectRef = useRef(onSelectRoute)
  const latestDataRef = useRef({ routes, selectedRouteId, selectedHour })
  const [is3D, setIs3D] = useState(false)

  useEffect(() => {
    onSelectRef.current = onSelectRoute
  }, [onSelectRoute])

  // Initialize MapLibre map once on mount.
  useEffect(() => {
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: MAP_STYLE,
      center: [-98.35, 39.5],
      zoom: 3.6,
      pitch: 0,
      bearing: 0,
    })
    mapRef.current = map

    map.on('load', () => {
      map.addSource('unselected-routes', { type: 'geojson', data: EMPTY_COLLECTION })
      map.addSource('selected-pieces', { type: 'geojson', data: EMPTY_COLLECTION })
      map.addSource('checkpoints', { type: 'geojson', data: EMPTY_COLLECTION })

      // Clickable grey lines for non-selected routes.
      map.addLayer({
        id: 'unselected-routes-layer',
        type: 'line',
        source: 'unselected-routes',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#94a3b8', 'line-width': 5, 'line-opacity': 0.7 },
      })

      // Soft wide weather corridor heatmap band.
      map.addLayer({
        id: 'corridor-glow',
        type: 'line',
        source: 'selected-pieces',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: {
          'line-color': ['get', 'color'],
          'line-width': 24,
          'line-opacity': 0.28,
          'line-blur': 6,
        },
      })

      // Solid colored road line on top of the corridor band.
      map.addLayer({
        id: 'selected-road',
        type: 'line',
        source: 'selected-pieces',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': 5, 'line-opacity': 1 },
      })

      // Checkpoint markers colored by the forecast hour risk level.
      map.addLayer({
        id: 'checkpoints-layer',
        type: 'circle',
        source: 'checkpoints',
        paint: {
          'circle-radius': 7,
          'circle-color': ['get', 'color'],
          'circle-stroke-color': '#ffffff',
          'circle-stroke-width': 2.5,
        },
      })

      map.on('click', 'unselected-routes-layer', (event) => {
        const routeId = event.features?.[0]?.properties?.routeId
        if (routeId != null) onSelectRef.current(routeId)
      })

      map.on('click', 'checkpoints-layer', (event) => {
        const feature = event.features?.[0]
        if (!feature) return
        const [lon, lat] = feature.geometry.coordinates
        const { distance, eta, level, hour } = feature.properties

        const box = document.createElement('div')
        box.className = 'map-popup'

        const title = document.createElement('strong')
        title.textContent = `Mile ${distance}`
        box.appendChild(title)

        const etaLine = document.createElement('div')
        etaLine.textContent = `ETA: ${eta}`
        box.appendChild(etaLine)

        const riskLine = document.createElement('div')
        riskLine.textContent = `Risk at +${hour} h: ${level}`
        box.appendChild(riskLine)

        new maplibregl.Popup({ offset: 12 }).setLngLat([lon, lat]).setDOMContent(box).addTo(map)
      })

      for (const layerId of ['unselected-routes-layer', 'checkpoints-layer']) {
        map.on('mouseenter', layerId, () => {
          map.getCanvas().style.cursor = 'pointer'
        })
        map.on('mouseleave', layerId, () => {
          map.getCanvas().style.cursor = ''
        })
      }

      readyRef.current = true
      syncMapData(map, latestDataRef.current)
      if (latestDataRef.current.routes.length > 0) {
        fitRoutes(map, latestDataRef.current.routes)
      }
    })

    return () => {
      readyRef.current = false
      map.remove()
      mapRef.current = null
    }
  }, [])

  // Update route colors & checkpoints smoothly when route or hour changes.
  useEffect(() => {
    latestDataRef.current = { routes, selectedRouteId, selectedHour }
    if (mapRef.current && readyRef.current) {
      syncMapData(mapRef.current, latestDataRef.current)
    }
  }, [routes, selectedRouteId, selectedHour])

  // Reframe the camera only when a new trip's routes arrive.
  useEffect(() => {
    if (mapRef.current && readyRef.current && routes.length > 0) {
      fitRoutes(mapRef.current, routes)
    }
  }, [routes])

  function switchView(enable3D) {
    setIs3D(enable3D)
    mapRef.current?.easeTo({
      pitch: enable3D ? 55 : 0,
      bearing: enable3D ? -20 : 0,
      duration: 650,
    })
  }

  return (
    <div className="map-wrap">
      <div ref={containerRef} className="map" />

      {/* Top-right liquid-glass map controls: 2D/3D toggle + zoom */}
      <div className="map-controls">
        <div className="view-toggle glass" role="group" aria-label="Map view mode">
          <button
            type="button"
            className={!is3D ? 'active' : ''}
            onClick={() => switchView(false)}
          >
            2D
          </button>
          <button
            type="button"
            className={is3D ? 'active' : ''}
            onClick={() => switchView(true)}
          >
            3D
          </button>
        </div>

        <div className="zoom-controls glass">
          <button
            type="button"
            aria-label="Zoom in"
            onClick={() => mapRef.current?.zoomIn({ duration: 250 })}
          >
            +
          </button>
          <button
            type="button"
            aria-label="Zoom out"
            onClick={() => mapRef.current?.zoomOut({ duration: 250 })}
          >
            &minus;
          </button>
        </div>
      </div>
    </div>
  )
}
