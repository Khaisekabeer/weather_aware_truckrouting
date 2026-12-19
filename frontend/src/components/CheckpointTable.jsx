import { useState } from 'react'
import { FALLBACK_COLOR, LEVEL_COLORS } from '../constants'

function formatEta(isoString) {
  return new Date(isoString).toLocaleString([], {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function CheckpointTable({ route }) {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <div className="eta-section">
      <div className="eta-header">
        <div>
          <h2>{route.name} &middot; ETA &amp; Weather</h2>
          <p className="eta-sub">
            {route.distance_miles} mi &middot; {route.duration_hours} h &middot;{' '}
            {route.checkpoints.length} checkpoints
          </p>
        </div>

        <button
          type="button"
          className="eta-toggle"
          onClick={() => setCollapsed((prev) => !prev)}
        >
          {collapsed ? 'Show' : 'Hide'}
        </button>
      </div>

      {!collapsed && (
        <div className="table-scroll">
          <table className="checkpoint-table">
            <thead>
              <tr>
                <th>Mile</th>
                <th>ETA</th>
                <th>
                  Wind
                  <span>mph</span>
                </th>
                <th>
                  Rain
                  <span>in/h</span>
                </th>
                <th>
                  Snow
                  <span>in/h</span>
                </th>
                <th>Risk</th>
              </tr>
            </thead>
            <tbody>
              {route.checkpoints.map((checkpoint) => {
                const dotColor = LEVEL_COLORS[checkpoint.level] ?? FALLBACK_COLOR
                return (
                  <tr key={checkpoint.distance_miles}>
                    <td>{checkpoint.distance_miles}</td>
                    <td>{formatEta(checkpoint.eta)}</td>
                    <td>{checkpoint.wind_mph}</td>
                    <td>{checkpoint.rain_in_hr}</td>
                    <td>{checkpoint.snow_in_hr}</td>
                    <td>
                      <span className="risk-pill">
                        <span className="swatch" style={{ background: dotColor }} />
                        {checkpoint.level.replace('_', ' ')}
                      </span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
