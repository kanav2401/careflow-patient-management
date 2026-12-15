from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.config import settings
from app.database import Base, engine
from app.models import Patient
from app.routes import options_router, patients_router

app = FastAPI(
    title="CareFlow API",
    description="Patient Admission Management System API",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.CLIENT_URL],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError):
    errors = {}
    for error in exc.errors():
        loc = error.get("loc", [])
        field = loc[-1] if loc else "body"
        if isinstance(field, int):
            field = "body"
        errors[field] = error.get("msg", "Invalid value")
    return JSONResponse(
        status_code=422,
        content={
            "success": False,
            "message": "Validation failed",
            "errors": errors,
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={
            "success": False,
            "message": "An unexpected error occurred",
            "errors": {},
        },
    )


@app.get("/")
def root():
    return {
        "success": True,
        "message": "CareFlow Patient Admission Management API",
        "data": {
            "name": "CareFlow API",
            "version": "1.0.0",
            "docs": "/docs",
            "environment": settings.APP_ENV,
        },
    }


@app.get("/api/health")
def health_check():
    from sqlalchemy import text
    from app.database import SessionLocal

    try:
        db = SessionLocal()
        db.execute(text("SELECT 1"))
        db.close()
        database_status = "connected"
    except Exception:
        database_status = "disconnected"
    return {
        "success": True,
        "message": "Health check",
        "data": {
            "status": "ok",
            "database": database_status,
            "environment": settings.APP_ENV,
        },
    }


app.include_router(patients_router)
app.include_router(options_router)
