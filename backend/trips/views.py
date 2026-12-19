from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from trips.exceptions import (
    ProviderError,
    TooFewRoutesError,
    TripTooLongError,
    WeatherUnavailableError,
)
from trips.serializers import TripRequestSerializer
from trips.services.trip_planner import plan_trip


class TripPlanView(APIView):
    def post(self, request):
        serializer = TripRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        try:
            result = plan_trip(serializer.validated_data)
        except TripTooLongError as error:
            return Response(
                {"detail": str(error)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY
            )
        except TooFewRoutesError as error:
            return Response(
                {"detail": str(error)}, status=status.HTTP_422_UNPROCESSABLE_ENTITY
            )
        except WeatherUnavailableError as error:
            return Response(
                {"detail": str(error)}, status=status.HTTP_503_SERVICE_UNAVAILABLE
            )
        except ProviderError as error:
            return Response({"detail": str(error)}, status=status.HTTP_502_BAD_GATEWAY)

        return Response(result, status=status.HTTP_200_OK)
