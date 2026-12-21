
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from routes import facilities, doctors, services, costs, availability, treatments, treatmen_cost_benchmark, treatment_costs
from database import check_database_connection
from routes.areas import router as areas_router
from routes.hospitals import router as hospitals_router

app = FastAPI(
    title="ShreeCare API",
    description="Read-only APIs for ShreeCare areas and hospitals.",
    version="1.0.0",
)

# Add or remove frontend origins here when your frontend setup changes.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5500",
        "http://127.0.0.1:5500",
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/", tags=["General"])
def root():
    return {"message": "Welcome to ShreeCare API"}


@app.get("/health", tags=["General"])
def health_check():
    try:
        connected = check_database_connection()
        return {
            "status": "healthy" if connected else "unhealthy",
            "database": "connected" if connected else "disconnected",
        }
    except Exception:
        return {
            "status": "unhealthy",
            "database": "disconnected",
        }


app.include_router(areas_router)
app.include_router(hospitals_router)
app.include_router(facilities.router)
app.include_router(doctors.router)
app.include_router(services.router)
app.include_router(costs.router)
app.include_router(availability.router)
app.include_router(treatments.router)
app.include_router(treatment_costs.router)
app.include_router(treatmen_cost_benchmark.router)
