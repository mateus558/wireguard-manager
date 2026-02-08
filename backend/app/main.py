from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1 import peers, status
from app.db.session import engine, Base

# Create tables on startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title="WireGuard Manager API", version="1.0.0")

# CORS Configuration
origins = [
    "http://localhost:3000",
    "http://localhost:8000",
    "*", # For development convenience
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(peers.router, prefix="/api/v1/peers", tags=["peers"])
app.include_router(status.router, prefix="/api/v1/status", tags=["status"])

@app.get("/")
async def root():
    return {"message": "WireGuard Manager API is running"}
