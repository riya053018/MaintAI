from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes.health import router as health_router

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description="Intelligent Industrial Predictive Maintenance and Equipment Health Monitoring Platform API",
    debug=settings.DEBUG,
)

# Configure CORS for the React frontend
allowed_origins = [origin.strip() for origin in settings.FRONTEND_URL.split(",") if origin.strip()]
if "http://localhost:5173" not in allowed_origins:
    allowed_origins.append("http://localhost:5173")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router)


@app.get("/", tags=["Root"])
def root():
    """Confirm that the MaintAI API is running."""
    return {
        "message": f"{settings.APP_NAME} API is running",
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs_url": "/docs",
    }
