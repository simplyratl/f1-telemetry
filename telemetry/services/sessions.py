import fastf1


def _serialize_weather(weather_data):
    weather = []

    if weather_data is None:
        return weather

    for _, row in weather_data.iterrows():
        weather.append(
            {
                "time": str(row["Time"]),
                "airTemperature": row["AirTemp"],
                "trackTemperature": row["TrackTemp"],
                "humidity": row["Humidity"],
                "pressure": row["Pressure"],
                "rainfall": row["Rainfall"],
                "windDirection": row["WindDirection"],
                "windSpeed": row["WindSpeed"],
            }
        )

    return weather


def _serialize_results(session):
    results = []

    for _, row in session.results.iterrows():
        results.append(
            {
                "driver_number": str(row["DriverNumber"]),
                "position": int(row["Position"]),
                "laps": int(row["Laps"]),
                "time": str(row["Time"]),
                "code": str(row["Abbreviation"]),
                "name": f"{row['FirstName']} {row['LastName']}",
                "team": str(row["TeamName"]),
            }
        )

    return results


def _build_session_payload(session):
    weather = _serialize_weather(session.weather_data)
    results = _serialize_results(session)

    event = session.event
    round_number = event.get("RoundNumber")
    event_name = event.get("EventName")
    location = event.get("Location")
    country = event.get("Country")

    return {
        "results": results,
        "total_laps": session.total_laps,
        "weather": weather,
        "track": {
            "year": int(session.date.year) if session.date is not None else None,
            "round": int(round_number) if round_number is not None else None,
            "name": str(event_name) if event_name is not None else "",
            "location": str(location) if location is not None else "",
            "country": str(country) if country is not None else "",
        },
    }


def get_sessions(year: int, gp: str, type: str):
    session = fastf1.get_session(year, gp, type)
    session.load(telemetry=False, weather=True)

    return _build_session_payload(session)


def get_single_session(year: int, gp: str, type: str):
    session = fastf1.get_session(year, gp, type)
    session.load(telemetry=False, weather=True)

    return _build_session_payload(session)
