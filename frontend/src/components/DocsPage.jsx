import { LEVEL_COLORS } from '../constants'

const RISK_ROWS = [
  { level: 'LOW', wind: '< 25', rain: '< 0.10', snow: '< 0.5' },
  { level: 'MODERATE', wind: '25 – 34', rain: '0.10 – 0.24', snow: '0.5 – 0.99' },
  { level: 'HIGH', wind: '35 – 44', rain: '0.25 – 0.49', snow: '1.0 – 1.99' },
  { level: 'SEVERE', wind: '45 – 54', rain: '0.50 – 1.00', snow: '2.0 – 3.0' },
  { level: 'NO_TRAVEL', wind: '≥ 55', rain: '> 1.00', snow: '> 3.0' },
]

const SAMPLE_REQUEST = `{
  "origin": "Denver, CO",
  "destination": "Boulder, CO",
  "departure_time": "2026-12-19T14:30",
  "load_weight_lb": 35000
}`

const SAMPLE_RESPONSE = `{
  "recommended_route_id": 1,
  "routes": [
    {
      "id": 1,
      "name": "Route 1",
      "distance_miles": 28.4,
      "duration_hours": 0.57,
      "severe_miles": 0,
      "high_miles": 0,
      "avg_risk": 1.0,
      "geometry": [[39.7392, -104.9903], "..."],
      "checkpoints": [
        {
          "distance_miles": 0,
          "eta": "2026-12-19T14:30-07:00",
          "wind_mph": 8.4,
          "rain_in_hr": 0.0,
          "snow_in_hr": 0.0,
          "level": "LOW",
          "geometry_index": 0,
          "hourly_levels": ["LOW", "LOW", "... (49 hours)"]
        }
      ]
    }
  ]
}`

export default function DocsPage({ onBack }) {
  return (
    <div className="docs-page">
      <div className="docs-container">
        <header className="docs-topbar glass">
          <div>
            <div className="brand">
              <span className="brand-dot" />
              <h1>Weather-Aware Truck Routing &middot; Documentation</h1>
            </div>
            <p className="docs-subtitle">
              Architecture, weather risk model, ranking rules, and API reference
            </p>
          </div>

          <button type="button" className="docs-back" onClick={onBack}>
            &larr; Back to Map
          </button>
        </header>

        <section className="docs-card glass">
          <h2>System Architecture Flowchart</h2>
          <p className="docs-lead">
            End-to-end flow from a trip request to the interactive 2D/3D corridor map.
          </p>

          <div className="flowchart">
            <div className="flow-node flow-start">
              <strong>1. Trip Request (React UI)</strong>
              <span>Origin, destination, departure time, load weight (lb) &rarr; POST /api/plan/</span>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-node">
              <strong>2. Input Validation (DRF Serializer)</strong>
              <span>Checks required fields, positive weight, origin &ne; destination (400 if invalid)</span>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-node">
              <strong>3. Geocoding (OpenStreetMap Nominatim)</strong>
              <span>Converts origin and destination place names to (lat, lon) coordinates</span>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-branch-row">
              <div className="flow-node">
                <strong>4. Route Generation (OpenRouteService HGV)</strong>
                <span>Checks trip distance first, then requests 3 alternative truck routes</span>
              </div>
              <div className="flow-side-arrow">&rarr;</div>
              <div className="flow-node flow-warn">
                <strong>Distance Guard</strong>
                <span>&gt; 100 km or &lt; 3 routes &rarr; HTTP 422</span>
              </div>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-node">
              <strong>5. Checkpoint Sampling &amp; ETA (Haversine + 50 mph)</strong>
              <span>
                Places checkpoints every 25 miles, records road geometry index, estimates arrival time
              </span>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-node">
              <strong>6. Batched Weather Forecast (Open-Meteo)</strong>
              <span>
                Single request for all checkpoints across all 3 routes &rarr; 49 hourly values +
                origin timezone
              </span>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-factors">
              <div className="flow-mini">Wind (mph)</div>
              <div className="flow-mini">Rain (in/h)</div>
              <div className="flow-mini">Snow (in/h)</div>
              <div className="flow-mini">Wind &times; Load (lb)</div>
            </div>

            <div className="flow-arrow">&darr; max() &mdash; worst hazard wins</div>

            <div className="flow-node">
              <strong>7. Risk Summary &amp; Safety-First Ranking</strong>
              <span>
                Computes Severe miles, High miles, distance-weighted Avg risk &rarr; picks best route
              </span>
            </div>

            <div className="flow-arrow">&darr;</div>

            <div className="flow-node flow-end">
              <strong>8. Interactive Map UI (MapLibre GL 2D/3D)</strong>
              <span>
                Renders corridor heatmap, route cards, ETA table, and instant 0&ndash;48 h slider
                (no extra API calls)
              </span>
            </div>
          </div>
        </section>

        <section className="docs-card glass">
          <h2>External APIs &amp; Fixed Assumptions</h2>
          <div className="docs-grid">
            <div className="docs-box">
              <h3>APIs Used</h3>
              <ul>
                <li>
                  <strong>Nominatim (OSM):</strong> place-name geocoding (no API key, custom
                  User-Agent).
                </li>
                <li>
                  <strong>OpenRouteService (HGV):</strong> truck-specific alternative routing (API
                  key in backend <code>.env</code>).
                </li>
                <li>
                  <strong>Open-Meteo:</strong> hourly wind, rain, and snowfall for 49 hours (no API
                  key).
                </li>
                <li>
                  <strong>OpenFreeMap Liberty:</strong> vector map tiles with 3D buildings (no API
                  key).
                </li>
              </ul>
            </div>

            <div className="docs-box">
              <h3>Key Assumptions</h3>
              <ul>
                <li>
                  <strong>Truck speed:</strong> fixed at <code>50 mph</code> for checkpoint ETAs.
                </li>
                <li>
                  <strong>Checkpoint interval:</strong> every <code>25 miles</code> (10 and 50 also
                  configured in constants).
                </li>
                <li>
                  <strong>Trip cap:</strong> limited to <code>100 km</code> because ORS alternative
                  routing rejects longer trips.
                </li>
                <li>
                  <strong>Timezone:</strong> departure time is treated as origin local time using
                  Open-Meteo&apos;s <code>utc_offset_seconds</code>.
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="docs-card glass">
          <h2>Weather &amp; Load Risk Scoring</h2>
          <p className="docs-lead">
            Every checkpoint is rated from 1 (Low) to 5 (No Travel) across wind, rain, snow, and
            load sensitivity. The highest level becomes the checkpoint&apos;s final risk.
          </p>

          <table className="docs-table">
            <thead>
              <tr>
                <th>Risk Level</th>
                <th>Wind (mph)</th>
                <th>Rain (in/hr)</th>
                <th>Snow (in/hr)</th>
              </tr>
            </thead>
            <tbody>
              {RISK_ROWS.map((row) => (
                <tr key={row.level}>
                  <td>
                    <span className="risk-pill">
                      <span className="swatch" style={{ background: LEVEL_COLORS[row.level] }} />
                      {row.level.replace('_', ' ')}
                    </span>
                  </td>
                  <td>{row.wind}</td>
                  <td>{row.rain}</td>
                  <td>{row.snow}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="docs-note">
            <strong>Load weight overrides:</strong> Wind &ge; 55 mph is always <em>No Travel</em>;
            wind &ge; 45 mph with load &gt; 30,000 lb is <em>No Travel</em>; wind &ge; 35 mph with
            load &gt; 40,000 lb is at least <em>Severe</em>.
          </div>
        </section>

        <section className="docs-card glass">
          <h2>Route Recommendation Order</h2>
          <p className="docs-lead">
            Each checkpoint covers the road segment up to the next checkpoint (or the route end),
            so longer segments carry proportionally more weight. Routes are compared strictly in
            this order:
          </p>
          <ol className="docs-steps">
            <li>
              <strong>Fewest Severe miles</strong> (includes both Severe and No Travel segments).
            </li>
            <li>
              <strong>Fewest High-risk miles.</strong>
            </li>
            <li>
              <strong>Lowest distance-weighted average risk</strong> (1.0 = all Low, 5.0 = all No
              Travel).
            </li>
            <li>
              <strong>Shortest travel duration</strong> (only breaks ties when weather risk is
              equal).
            </li>
          </ol>
        </section>

        <section className="docs-card glass">
          <h2>API Reference</h2>
          <p className="docs-lead">
            Single endpoint: <code>POST /api/plan/</code>
          </p>

          <div className="docs-grid">
            <div>
              <h3>Request Body</h3>
              <pre className="docs-code">{SAMPLE_REQUEST}</pre>
            </div>
            <div>
              <h3>Response Shape (200 OK)</h3>
              <pre className="docs-code">{SAMPLE_RESPONSE}</pre>
            </div>
          </div>

          <h3>Status Codes</h3>
          <table className="docs-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Meaning</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>200</code></td>
                <td>Routes planned, weather scored, and recommended route selected.</td>
              </tr>
              <tr>
                <td><code>400</code></td>
                <td>Missing or invalid fields (e.g., weight &le; 0 or same origin/destination).</td>
              </tr>
              <tr>
                <td><code>422</code></td>
                <td>Trip exceeds the 100 km alternatives limit or fewer than 3 routes found.</td>
              </tr>
              <tr>
                <td><code>502</code></td>
                <td>Geocoding (Nominatim) or routing (OpenRouteService) failed.</td>
              </tr>
              <tr>
                <td><code>503</code></td>
                <td>Open-Meteo weather forecast service unavailable or incomplete.</td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  )
}
