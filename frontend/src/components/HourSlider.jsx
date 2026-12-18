export default function HourSlider({ value, onChange }) {
  return (
    <label className="hour-slider">
      Forecast hour: +{value} h
      <input
        type="range"
        min="0"
        max="48"
        step="1"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}
