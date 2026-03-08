from datetime import datetime

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from routes.schedule import router as schedule_router
from routes.session import router as session_router
from routes.track import router as track_router

app = FastAPI()

app.include_router(schedule_router)
app.include_router(session_router)
app.include_router(track_router)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def root():
    return {"message": "F1 API running"}
