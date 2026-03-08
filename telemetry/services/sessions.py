import fastf1


def get_sessions(year: int, gp: str, type: str):
    session = fastf1.get_session(year, gp, type)

    session.load(telemetry=False, weather=True)

    total_laps = session.total_laps
    weather_data = session.weather_data
    results = []
    weather = []

    if weather_data is not None:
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

    return {"results": results, "total_laps": total_laps, "weather": weather}
