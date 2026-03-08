import fastf1


def get_event_schedule(year: int):
    schedule = fastf1.get_event_schedule(year=year)
    schedules = []

    for _, event in schedule.iterrows():
        schedules.append(
            {
                "round": int(event["RoundNumber"]),
                "name": str(event["EventName"]),
                "location": str(event["Location"]),
                "date": str(event["EventDate"]),
                "canWatch": bool(event["F1ApiSupport"]),
            }
        )

    return schedules


def get_single_event(year: int, round: int):
    schedule = fastf1.get_event_schedule(year=year)
    event = schedule[schedule["RoundNumber"] == round].iloc[0]
    return {
        "round": int(event["RoundNumber"]),
        "name": str(event["EventName"]),
        "location": str(event["Location"]),
        "date": str(event["EventDate"]),
        "canWatch": bool(event["F1ApiSupport"]),
    }
