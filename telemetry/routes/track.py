from fastapi import APIRouter

from services.track import get_track

router = APIRouter(prefix="/track", tags=["Track"])


@router.get("/{year}/{round}/{type}")
def get_track_data(year: int, round: int, type: str):
    return get_track(year, round, type)
