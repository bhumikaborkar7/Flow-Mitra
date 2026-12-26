import requests

FALLBACK_WEATHER = {
    "source": "fallback_default",
    "temperature_max_c": 32.0,
    "temperature_avg_c": 27.0,
    "rainfall_next_24h_mm": 0.0,
    "rainfall_next_3d_mm": 0.0,
    "note": "Live weather unavailable; using safe seasonal fallback values.",
}


def get_weather_forecast(lat: float = 19.0760, lon: float = 72.8777) -> dict:
    """
    Fetch 3-day daily weather forecast for given latitude/longitude.
    Default coordinates: Mumbai (19.0760, 72.8777) — replace with village coordinates.
    Returns a standardized dict even if the network or API fails.
    """
    url = "https://api.open-meteo.com/v1/forecast"
    params = {
        "latitude": lat,
        "longitude": lon,
        "daily": "temperature_2m_max,temperature_2m_min,precipitation_sum",
        "timezone": "auto",
        "forecast_days": 3,
    }

    try:
        response = requests.get(url, params=params, timeout=5)
        response.raise_for_status()
        data = response.json()

        daily = data.get("daily", {})
        temps_max = daily.get("temperature_2m_max", [])
        temps_min = daily.get("temperature_2m_min", [])
        rain = daily.get("precipitation_sum", [])

        if not temps_max or not rain:
            return dict(FALLBACK_WEATHER)

        t_max = float(temps_max[0])
        t_min = float(temps_min[0]) if temps_min else t_max - 8.0
        t_avg = round((t_max + t_min) / 2.0, 1)
        rain_24h = round(float(rain[0]), 1)
        rain_3d = round(sum(float(r) for r in rain[:3]), 1)

        return {
            "source": "open-meteo-live",
            "temperature_max_c": round(t_max, 1),
            "temperature_avg_c": t_avg,
            "rainfall_next_24h_mm": rain_24h,
            "rainfall_next_3d_mm": rain_3d,
            "note": "Live forecast fetched successfully from Open-Meteo.",
        }

    except Exception as exc:
        fallback = dict(FALLBACK_WEATHER)
        fallback["note"] = f"Weather API failed ({type(exc).__name__}); using fallback values."
        return fallback
