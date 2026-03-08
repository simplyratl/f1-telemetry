from fastapi import APIRouter

from services.schedules import get_event_schedule, get_single_event

router = APIRouter(prefix="/schedule", tags=["Schedule"])


@router.get("/{year}")
def get_schedule(year: int):
    schedules = get_event_schedule(year)
    return schedules


@router.get("/{year}/{round}")
def get_one_event(year: int, round: int):
    event = get_single_event(year, round)
    return event
