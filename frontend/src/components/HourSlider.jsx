export default function HourSlider({ value, onChange }) {
  return (
    <label className="hour-slider">
      <span className="hour-label">Forecast</span>
      <input
        type="range"
        min="0"
        max="48"
        step="1"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <strong className="hour-value">+{value} h</strong>
    </label>
  )
}
