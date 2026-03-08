from fastapi import APIRouter

from services.sessions import get_sessions

router = APIRouter(prefix="/sessions", tags=["Sessions"])


@router.get("/{year}/{gp}/{type}")
def get_all_session(year: int, gp: str, type: str):
    session = get_sessions(year, gp, type)
    return session
