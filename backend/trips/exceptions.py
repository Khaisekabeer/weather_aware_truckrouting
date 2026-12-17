class ProviderError(Exception):
    """A routing, weather, or geocoding service failed."""


class TooFewRoutesError(ProviderError):
    """The routing service returned fewer than three routes."""


class WeatherUnavailableError(ProviderError):
    """A weather lookup failed or returned missing values."""


class TripTooLongError(Exception):
    """The trip is longer than the route-alternatives limit."""
