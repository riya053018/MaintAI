from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.routes.alert_routes import router as alert_router
from app.routes.anomaly_routes import router as anomaly_router
from app.routes.auth_routes import router as auth_router
from app.routes.dashboard_routes import router as dashboard_router
from app.routes.health import router as health_router
from app.routes.machine_routes import router as machine_router
from app.routes.maintenance_routes import router as maintenance_router
from app.routes.ml_routes import router as ml_router
from app.routes.prediction_routes import router as prediction_router
from app.routes.sensor_routes import router as sensor_router
from app.routes.user_routes import router as user_router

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
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)

app.include_router(health_router)
app.include_router(auth_router)
app.include_router(user_router)
app.include_router(machine_router)
app.include_router(sensor_router)
app.include_router(prediction_router)
app.include_router(anomaly_router)
app.include_router(maintenance_router)
app.include_router(alert_router)
app.include_router(dashboard_router)
app.include_router(ml_router)


@app.get("/", tags=["Root"])
def root():
    """Confirm that the MaintAI API is running."""
    return {
        "message": f"{settings.APP_NAME} API is running",
        "application": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "docs_url": "/docs",
        "redoc_url": "/redoc",
    }
