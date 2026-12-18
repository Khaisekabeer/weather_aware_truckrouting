from enum import IntEnum 

class RiskLevel(IntEnum):
    LOW = 1
    MODERATE = 2
    HIGH = 3
    SEVERE = 4
    NO_TRAVEL = 5

def classify_wind(mph):
    if mph >= 55:
        return RiskLevel.NO_TRAVEL
    elif mph >= 45:
        return RiskLevel.SEVERE
    elif mph >= 35:
        return RiskLevel.HIGH
    elif mph >= 25:
        return RiskLevel.MODERATE
    return RiskLevel.LOW

def classify_rain(iph):
    if iph > 1.0 :
        return RiskLevel.NO_TRAVEL
    elif iph >= 0.5:
        return RiskLevel.SEVERE
    elif iph >= 0.25:
        return RiskLevel.HIGH
    if iph >= 0.1:
        return RiskLevel .MODERATE
    return RiskLevel.LOW

def classify_snow(iph):
    if iph > 3.0 :
        return RiskLevel.NO_TRAVEL
    elif iph >= 2.0:
        return RiskLevel.SEVERE
    elif iph >= 1.0:
        return RiskLevel.HIGH
    if iph >=0.5:
        return RiskLevel .MODERATE
    return RiskLevel.LOW 
def classify_load(wind_mph, load_lb):
    if wind_mph >= 55:
        return RiskLevel.NO_TRAVEL
    if wind_mph >= 45 and load_lb > 30000:
        return RiskLevel.NO_TRAVEL
    if wind_mph >= 35 and load_lb > 40000:
        return RiskLevel.SEVERE
    return RiskLevel.LOW

def risk_level(weather, load_lb):
   return max(
        classify_wind(weather["wind_mph"]),
        classify_rain(weather["rain_in_hr"]),
        classify_snow(weather["snow_in_hr"]),
        classify_load(weather["wind_mph"], load_lb),
    ) 

 