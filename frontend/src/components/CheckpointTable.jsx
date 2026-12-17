export default function CheckpointTable({ route }) {
  return (
    <table className="checkpoint-table">
      <thead>
        <tr>
          <th>Mile</th>
          <th>ETA</th>
          <th>Wind (mph)</th>
          <th>Rain (in/hr)</th>
          <th>Snow (in/hr)</th>
          <th>Level</th>
        </tr>
      </thead>
      <tbody>
        {route.checkpoints.map((checkpoint) => (
          <tr key={checkpoint.distance_miles}>
            <td>{checkpoint.distance_miles}</td>
            <td>{new Date(checkpoint.eta).toLocaleString()}</td>
            <td>{checkpoint.wind_mph}</td>
            <td>{checkpoint.rain_in_hr}</td>
            <td>{checkpoint.snow_in_hr}</td>
            <td>{checkpoint.level}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
