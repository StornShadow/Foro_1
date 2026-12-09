import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from presentation.controllers.database_resources_controller import (
    catalogs_router,
    planning_router,
)
from presentation.controllers.users_controller import router as users_router


app = FastAPI(
    title="Scrum Planning API",
    version="1.0.0"
)

cors_origins = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ALLOWED_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173"
    ).split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(users_router)
app.include_router(catalogs_router)
app.include_router(planning_router)