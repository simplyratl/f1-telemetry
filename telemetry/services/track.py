from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import fastf1
import numpy as np


DATA_DIR = Path(__file__).resolve().parent.parent / "data" / "tracks"


def rotate(xy: np.ndarray | list[float], *, angle: float) -> np.ndarray:
    rot_mat = np.array(
        [
            [np.cos(angle), np.sin(angle)],
            [-np.sin(angle), np.cos(angle)],
        ]
    )
    return np.matmul(xy, rot_mat)


def _ensure_data_dir() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)


def _track_cache_path(year: int, round_number: int, session_type: str) -> Path:
    return DATA_DIR / f"{year}-{round_number}-{session_type.upper()}.json"


def _sanitize_number(value: Any) -> float | int | None:
    if value is None:
        return None

    try:
        if np.isnan(value):
            return None
    except TypeError:
        pass

    if isinstance(value, (np.integer, int)):
        return int(value)

    if isinstance(value, (np.floating, float)):
        return float(value)

    try:
        return float(value)
    except (TypeError, ValueError):
        return None


def _sanitize_text(value: Any) -> str:
    if value is None:
        return ""

    text = str(value)
    return "" if text == "nan" else text


def _build_track_payload(year: int, round_number: int, session_type: str) -> dict[str, Any]:
    session = fastf1.get_session(year, round_number, session_type)
    session.load()

    lap = session.laps.pick_fastest()
    if lap is None:
        raise ValueError("No fastest lap available for this session.")

    pos = lap.get_pos_data()
    if pos is None or pos.empty:
        raise ValueError("No position data available for the selected lap.")

    circuit_info = session.get_circuit_info()
    if circuit_info is None:
        raise ValueError("No circuit information available for this session.")

    track = pos.loc[:, ("X", "Y")].to_numpy()
    track_angle = float(circuit_info.rotation) / 180 * np.pi
    rotated_track = rotate(track, angle=track_angle)

    track_points = [
        {
            "x": float(point[0]),
            "y": float(point[1]),
        }
        for point in rotated_track
    ]

    corners: list[dict[str, Any]] = []
    offset_vector = np.array([500, 0])

    for _, corner in circuit_info.corners.iterrows():
        number = _sanitize_number(corner.get("Number"))
        letter = _sanitize_text(corner.get("Letter"))
        angle_deg = _sanitize_number(corner.get("Angle"))
        corner_x = _sanitize_number(corner.get("X"))
        corner_y = _sanitize_number(corner.get("Y"))

        if number is None or angle_deg is None or corner_x is None or corner_y is None:
            continue

        label = f"{int(number)}{letter}"

        offset_angle = float(angle_deg) / 180 * np.pi
        offset_x, offset_y = rotate(offset_vector, angle=offset_angle)

        text_x = float(corner_x) + float(offset_x)
        text_y = float(corner_y) + float(offset_y)

        rotated_text_x, rotated_text_y = rotate([text_x, text_y], angle=track_angle)
        rotated_corner_x, rotated_corner_y = rotate([float(corner_x), float(corner_y)], angle=track_angle)

        corners.append(
            {
                "number": int(number),
                "letter": letter,
                "label": label,
                "angle": float(angle_deg),
                "track": {
                    "x": float(rotated_corner_x),
                    "y": float(rotated_corner_y),
                },
                "labelPosition": {
                    "x": float(rotated_text_x),
                    "y": float(rotated_text_y),
                },
            }
        )

    event = getattr(session, "event", None)
    event_name = _sanitize_text(event["EventName"]) if event is not None and "EventName" in event else ""
    location = _sanitize_text(event["Location"]) if event is not None and "Location" in event else ""

    fastest_driver = _sanitize_text(getattr(lap, "Driver", ""))
    fastest_lap_time = _sanitize_text(getattr(lap, "LapTime", ""))

    xs = [point["x"] for point in track_points]
    ys = [point["y"] for point in track_points]

    payload: dict[str, Any] = {
        "year": year,
        "round": round_number,
        "sessionType": session_type.upper(),
        "eventName": event_name,
        "location": location,
        "rotation": float(track_angle),
        "fastestLap": {
            "driver": fastest_driver,
            "lapTime": fastest_lap_time,
        },
        "track": track_points,
        "corners": corners,
        "bounds": {
            "minX": min(xs) if xs else 0.0,
            "maxX": max(xs) if xs else 0.0,
            "minY": min(ys) if ys else 0.0,
            "maxY": max(ys) if ys else 0.0,
        },
    }

    return payload


def get_track(year: int, round_number: int, session_type: str) -> dict[str, Any]:
    _ensure_data_dir()
    cache_path = _track_cache_path(year, round_number, session_type)

    if cache_path.exists():
        with cache_path.open("r", encoding="utf-8") as file:
            payload = json.load(file)

        payload["source"] = "cache"
        return payload

    payload = _build_track_payload(year, round_number, session_type)

    with cache_path.open("w", encoding="utf-8") as file:
        json.dump(payload, file, ensure_ascii=False, indent=2)

    payload["source"] = "fastf1"
    return payload
