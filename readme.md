# Weather-Aware Truck Routing

A web application that helps truck drivers compare routes based on weather conditions and choose a safer option.

Enter the starting point, destination, departure time and truck load. The application finds three possible truck routes, checks the weather along each route and recommends the one with the lowest weather-related risk.

## Project Links

- Live app: https://weather-aware-truckrouting-fntu.vercel.app
- Documentation page: https://weather-aware-truckrouting-fntu.vercel.app/doc
- Backend API: https://weather-aware-truckrouting.vercel.app/api/plan/
- Demo video: <Loom link>

## Features

- Find three alternative routes for a truck journey.
- View all routes on an interactive 2D/3D map with a weather-risk corridor heatmap.
- Check weather conditions at different points along each route.
- See checkpoint details such as estimated arrival time, wind, rain, snowfall and risk level.
- Compare routes using distance, travel time and weather risk.
- Get a recommended route based on the risk calculations.
- Use the 0–48 hour slider to see how weather risk changes when the departure time changes.

## How It Works

The application takes the trip details and processes them through a few steps.

1. **Location lookup:** The starting point and destination are converted into latitude and longitude using OpenStreetMap Nominatim.

2. **Route generation:** OpenRouteService is used to find three alternative routes using its Heavy Goods Vehicle (HGV) routing profile.

3. **Weather checkpoints:** Each route is divided into checkpoints at 25-mile intervals. The coordinates are calculated using the route geometry and Haversine distance formula.

4. **Arrival time:** The application estimates when the truck reaches each checkpoint using a fixed average speed of 50 mph.

5. **Weather forecast:** Open-Meteo provides hourly wind, rain and snowfall forecasts for all checkpoints, covering the next 48 hours.

6. **Risk calculation:** The forecast closest to the estimated arrival time is used to calculate the risk at each checkpoint.

7. **Route recommendation:** The routes are compared based on their risk summaries, and the best-ranked route is recommended.

```mermaid
flowchart TD
    A["Trip Request (Origin, Destination, Departure, Load)"] --> B["DRF Validation (400 on bad input)"]
    B --> C["Nominatim Geocoding"]
    C --> D["OpenRouteService HGV"]
    D -->|"> 100 km or < 3 routes"| E["HTTP 422"]
    D -->|"3 alternative routes"| F["25-mile Haversine Checkpoints & 50 mph ETA"]
    F --> G["Single Batched Open-Meteo Forecast (49 h)"]
    G --> H["Risk Engine: max(Wind, Rain, Snow, Load)"]
    H --> I["Safety-First Ranking (Severe -> High -> Avg -> Time)"]
    I --> J["MapLibre GL 2D/3D UI + 0-48 h Slider"]
```

## Weather Risk Levels

Each checkpoint is assigned a risk level based on wind speed, rainfall and snowfall. The highest risk from these conditions is used as the final checkpoint risk.

| Risk level | Wind (mph) | Rain (in/hr) | Snow (in/hr) |
|---|---:|---:|---:|
| Low | Below 25 | Below 0.10 | Below 0.5 |
| Moderate | 25–34 | 0.10–below 0.25 | 0.5–below 1.0 |
| High | 35–44 | 0.25–below 0.50 | 1.0–below 2.0 |
| Severe | 45–54 | 0.50–1.00 | 2.0–3.0 |
| No Travel | 55 or above | Above 1.00 | Above 3.0 |

The truck load is also considered when calculating risk:

- Wind of 55 mph or more results in No Travel, regardless of load.
- Wind of 45 mph or more with a load above 30,000 lb results in No Travel.
- Wind of 35 mph or more with a load above 40,000 lb results in Severe risk.

The final risk is always the worst level among the weather and load conditions.

## How Routes Are Compared

The application does not simply recommend the shortest route. It prioritizes safety first.

Each checkpoint represents the section of road from that point to the next checkpoint. The last checkpoint represents the remaining distance to the destination.

Routes are ranked in this order:

1. Fewer Severe-risk miles.
2. Fewer High-risk miles.
3. Lower average risk across the route.
4. Shorter travel time.

Average risk is weighted by distance, so longer road sections have a greater influence on the result.

If two routes have the same ranking values, the first route returned by the routing service is selected.

## Technical Decisions

A few values and implementation choices were not specified in the original requirements, so I made the following decisions:

- **Average truck speed:** I used 50 mph to estimate arrival times. This is configurable in the backend constants file.
- **Checkpoint interval:** Checkpoints are placed every 25 miles. The interval can be changed to 10, 25 or 50 miles.
- **Weather data:** The application uses Open-Meteo's `rain`, `snowfall` and `wind_speed_10m` fields.
- **Risk calculation:** No Travel miles are included in Severe miles because they represent an even higher level of risk.
- **Forecast selection:** Each checkpoint uses the hourly forecast closest to its estimated arrival time.
- **Departure time:** The departure time is treated as the origin's local time. The forecast starts from the departure hour and includes the next 48 hours.
- **Route distance limit:** Trips are limited to approximately 100 km because of the alternative-routing constraints used by the current OpenRouteService integration.

These are working assumptions for this project. The risk thresholds and fixed-speed model would need further validation before being used for real-world transport decisions.

## Technologies and Services

| Technology / Service | Purpose |
|---|---|
| Python | Backend logic |
| Django REST Framework | API development |
| React | Frontend |
| Vite | Frontend development |
| MapLibre GL & OpenFreeMap | Interactive 2D/3D vector maps |
| OpenStreetMap Nominatim | Location search |
| OpenRouteService | Truck route generation |
| Open-Meteo | Weather forecasts |
| Requests | External API integration |

## Project Structure

```text
backend/
  config/
  trips/
    views.py
    serializers.py
    constants.py
    exceptions.py
    services/
      geocoding.py
      routing.py
      weather.py
      geometry.py
      timing.py
      risk.py
      metrics.py
      trip_planner.py

frontend/
  src/
    components/
```

The backend is organised into separate services. Each module handles one part of the application, such as routing, weather, geometry or risk calculation.

The API views handle incoming requests and responses, while the actual trip-planning logic stays inside the services. This makes the code easier to understand, maintain and test.

## Running Locally

### Backend

The backend uses Python and Django REST Framework.

```bash
cd backend

python -m venv .backendvenv
```

Activate the environment on Windows:

```powershell
.backendvenv\Scripts\activate
```

Install the dependencies:

```bash
pip install -r requirements.txt
```

Create a `.env` file inside the backend directory:

```env
ORS_API_KEY=your_openrouteservice_key
NOMINATIM_USER_AGENT=YourAppName/1.0
DJANGO_SECRET_KEY=your_django_secret_key
DJANGO_DEBUG=True
```

See `backend/.env.example` for all supported environment variables. You can get an API key from [OpenRouteService](https://openrouteservice.org/dev/#/signup).

Start the backend:

```bash
python manage.py runserver
```

Run backend unit tests:

```bash
python manage.py test
```

The API will be available at:

`http://127.0.0.1:8000/api/plan/`

### Frontend

Open another terminal:

```bash
cd frontend

npm install
npm run dev
```

Open the application at:

`http://localhost:5173`

By default, the frontend connects to the local backend. You can change the API address using the `VITE_API_URL` environment variable.

## API Usage

**Endpoint:** `POST /api/plan/`

Example request:

```json
{
  "origin": "Denver, Colorado",
  "destination": "Boulder, Colorado",
  "departure_time": "2026-12-18T14:30",
  "load_weight_lb": 35000
}
```

The response contains the recommended route and the details of all three alternatives, including their geometry, checkpoints, weather information, estimated arrival times and risk summaries.

### Error Responses

| Status | Description |
|---|---|
| 400 | Invalid or missing input |
| 422 | Trip exceeds the supported distance or fewer than three routes are available |
| 502 | Location or routing service failed |
| 503 | Weather service is unavailable |

## Current Limitations and Future Improvements

There are a few areas I would like to improve:

- **Longer journeys:** The current routing setup has a 100 km limit for alternative routes. A different routing provider would be needed to support longer trips.
- **Better arrival estimates:** The current model uses a fixed speed of 50 mph. Using road-level travel times and traffic information would make the estimates more realistic.
- **Weather accuracy:** Weather forecasts do not directly represent actual road conditions. Adding road-condition information would improve the risk assessment.
- **Automated testing:** Add more tests for risk classification, route ranking and API failure scenarios.
- **Weather caching:** Cache forecast responses to avoid unnecessary API requests.
- **Checkpoint settings:** Allow users to choose between 10, 25 and 50-mile checkpoint intervals.

## About the Project

I built this project to explore how external APIs, geographical data, weather forecasts and backend processing can work together in a practical application.

The main focus was to keep the application modular, make the route-risk calculations understandable and provide a clear comparison instead of simply returning the shortest route.

It is a prototype, and the risk thresholds and travel-time assumptions are intended for demonstration rather than operational truck-safety decisions.
