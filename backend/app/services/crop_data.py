LITERS_PER_MM_PER_ACRE = 4046.86
CROPS_DB = {
    "wheat": {
        "name": "Wheat",
        "total_duration_days": 120,
        "sensitivity": 1.3,
        "ideal_irrigation_gap_days": 7,
        "stages": [
            ("Germination", 0, 15, 3.0, 0.7),
            ("Crown Root / Vegetative", 16, 45, 4.0, 0.8),
            ("Flowering (Heading)", 46, 75, 5.5, 1.0),
            ("Grain Filling", 76, 100, 4.5, 0.9),
            ("Maturity / Harvest", 101, 120, 2.0, 0.3),
        ],
    },
    "rice": {
        "name": "Rice (Paddy)",
        "total_duration_days": 135,
        "sensitivity": 1.8,
        "ideal_irrigation_gap_days": 3,
        "stages": [
            ("Nursery / Transplanting", 0, 20, 6.0, 0.8),
            ("Tillering", 21, 50, 7.0, 0.85),
            ("Panicle Initiation / Flowering", 51, 85, 8.5, 1.0),
            ("Grain Filling / Milk", 86, 115, 7.0, 0.9),
            ("Ripening / Harvest", 116, 135, 3.0, 0.3),
        ],
    },
    "sugarcane": {
        "name": "Sugarcane",
        "total_duration_days": 300,
        "sensitivity": 1.7,
        "ideal_irrigation_gap_days": 5,
        "stages": [
            ("Germination", 0, 35, 4.5, 0.75),
            ("Tillering", 36, 100, 6.0, 0.85),
            ("Grand Growth", 101, 220, 7.5, 1.0),
            ("Maturity", 221, 300, 3.5, 0.4),
        ],
    },
    "cotton": {
        "name": "Cotton",
        "total_duration_days": 160,
        "sensitivity": 1.4,
        "ideal_irrigation_gap_days": 8,
        "stages": [
            ("Germination / Seedling", 0, 25, 3.0, 0.6),
            ("Vegetative", 26, 60, 4.5, 0.7),
            ("Flowering / Square Formation", 61, 105, 6.0, 1.0),
            ("Boll Development", 106, 140, 5.0, 0.9),
            ("Maturity / Picking", 141, 160, 2.0, 0.25),
        ],
    },
    "soybean": {
        "name": "Soybean",
        "total_duration_days": 100,
        "sensitivity": 1.2,
        "ideal_irrigation_gap_days": 7,
        "stages": [
            ("Emergence", 0, 15, 3.0, 0.6),
            ("Vegetative", 16, 40, 4.0, 0.7),
            ("Flowering", 41, 65, 5.5, 1.0),
            ("Pod Filling", 66, 85, 5.0, 0.9),
            ("Maturity", 86, 100, 2.0, 0.25),
        ],
    },
    "onion": {
        "name": "Onion",
        "total_duration_days": 110,
        "sensitivity": 1.6,
        "ideal_irrigation_gap_days": 4,
        "stages": [
            ("Transplanting / Establishment", 0, 20, 3.5, 0.8),
            ("Vegetative Leaf Growth", 21, 50, 4.5, 0.85),
            ("Bulb Formation", 51, 85, 5.5, 1.0),
            ("Bulb Maturation", 86, 110, 2.5, 0.35),
        ],
    },
    "maize": {
        "name": "Maize (Corn)",
        "total_duration_days": 105,
        "sensitivity": 1.5,
        "ideal_irrigation_gap_days": 6,
        "stages": [
            ("Germination", 0, 15, 3.0, 0.65),
            ("Vegetative", 16, 45, 4.5, 0.8),
            ("Tasseling / Silking (Flowering)", 46, 70, 6.5, 1.0),
            ("Grain Filling", 71, 90, 5.0, 0.85),
            ("Maturity", 91, 105, 2.5, 0.3),
        ],
    },
    "tomato": {
        "name": "Tomato",
        "total_duration_days": 95,
        "sensitivity": 1.7,
        "ideal_irrigation_gap_days": 3,
        "stages": [
            ("Transplanting", 0, 15, 3.5, 0.8),
            ("Vegetative", 16, 35, 4.5, 0.75),
            ("Flowering", 36, 55, 6.0, 1.0),
            ("Fruiting", 56, 80, 6.5, 0.95),
            ("Harvest", 81, 95, 3.0, 0.4),
        ],
    },
}


def get_crop_profile(crop_type: str) -> dict:
    """Return crop profile (case-insensitive). Defaults to wheat if unknown."""
    key = crop_type.strip().lower()
    if key in CROPS_DB:
        return CROPS_DB[key]
    raise ValueError(
        f"Unsupported crop '{crop_type}'. Available crops: {', '.join(CROPS_DB.keys())}"
    )
