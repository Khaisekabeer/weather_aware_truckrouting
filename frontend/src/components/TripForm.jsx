import { useState } from 'react'

const EMPTY_FORM = { origin: '', destination: '', departure: '', loadWeight: '' }

export default function TripForm({ onSubmit, disabled }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  function handleChange(event) {
    const { name, value } = event.target
    setForm((previous) => ({ ...previous, [name]: value }))
  }

  function validate() {
    const next = {}
    const origin = form.origin.trim()
    const destination = form.destination.trim()

    if (!origin) next.origin = 'Origin is required'
    if (!destination) next.destination = 'Destination is required'
    if (origin && destination && origin.toLowerCase() === destination.toLowerCase()) {
      next.destination = 'Destination must be different from origin'
    }
    if (!form.departure) next.departure = 'Departure time is required'

    const weight = Number(form.loadWeight)
    if (!form.loadWeight || !(weight > 0)) {
      next.loadWeight = 'Load weight must be a positive number'
    }
    return next
  }

  function handleSubmit(event) {
    event.preventDefault()
    const next = validate()
    setErrors(next)
    if (Object.keys(next).length > 0) return

    onSubmit({
      origin: form.origin.trim(),
      destination: form.destination.trim(),
      departure_time: form.departure,
      load_weight_lb: Number(form.loadWeight),
    })
  }

  return (
    <form className="trip-form" onSubmit={handleSubmit} noValidate>
      <label>
        Origin
        <input
          name="origin"
          placeholder="e.g. Denver, CO"
          value={form.origin}
          onChange={handleChange}
          disabled={disabled}
        />
        {errors.origin && <span className="error">{errors.origin}</span>}
      </label>

      <label>
        Destination
        <input
          name="destination"
          placeholder="e.g. Boulder, CO"
          value={form.destination}
          onChange={handleChange}
          disabled={disabled}
        />
        {errors.destination && <span className="error">{errors.destination}</span>}
      </label>

      <label>
        Departure (origin local time)
        <input
          type="datetime-local"
          name="departure"
          value={form.departure}
          onChange={handleChange}
          disabled={disabled}
        />
        {errors.departure && <span className="error">{errors.departure}</span>}
      </label>

      <label>
        Load weight (lb)
        <input
          type="number"
          min="1"
          placeholder="e.g. 35000"
          name="loadWeight"
          value={form.loadWeight}
          onChange={handleChange}
          disabled={disabled}
        />
        {errors.loadWeight && <span className="error">{errors.loadWeight}</span>}
      </label>

      <button type="submit" disabled={disabled}>
        {disabled ? 'Planning...' : 'Plan Trip'}
      </button>
    </form>
  )
}
