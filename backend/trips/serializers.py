from rest_framework import serializers


class TripRequestSerializer(serializers.Serializer):
    origin = serializers.CharField(max_length=200)
    destination = serializers.CharField(max_length=200)
    departure_time = serializers.DateTimeField()
    load_weight_lb = serializers.FloatField()

    def validate_load_weight_lb(self, value):
        if value <= 0:
            raise serializers.ValidationError("Load weight must be greater than zero.")
        return value

    def validate(self, data):
        if data["origin"].lower() == data["destination"].lower():
            raise serializers.ValidationError(
                "Destination must be different from origin."
            )
        return data
