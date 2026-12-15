from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.constants import DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE, STATUSES
from app.database import get_db
from app.schemas.patient import (
    PatientCreate,
    PatientListResponse,
    PatientResponse,
    PatientUpdate,
    PaginationMeta,
)
from app.services.patient_service import PatientService
from app.utils.exceptions import AppError, ValidationError

router = APIRouter(prefix="/api/patients", tags=["patients"])


def success_response(message: str, data) -> dict:
    return {"success": True, "message": message, "data": data}


def error_response(message: str, errors: dict | None = None, status_code: int = 400):
    from fastapi.responses import JSONResponse

    return JSONResponse(
        status_code=status_code,
        content={"success": False, "message": message, "errors": errors or {}},
    )


def handle_app_error(exc: AppError):
    return error_response(exc.message, getattr(exc, "errors", None), exc.status_code)


@router.get("/stats")
def get_stats(db: Session = Depends(get_db)):
    try:
        service = PatientService(db)
        stats = service.get_stats()
        return success_response("Statistics retrieved successfully", stats)
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to retrieve statistics", status_code=500)


@router.get("")
def list_patients(
    search: str | None = Query(default=None, max_length=120),
    ward: str | None = None,
    department: str | None = None,
    doctor: str | None = None,
    patient_status: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    limit: int = Query(default=DEFAULT_PAGE_SIZE, ge=1, le=MAX_PAGE_SIZE),
    db: Session = Depends(get_db),
):
    try:
        if patient_status and patient_status not in STATUSES:
            raise ValidationError("Validation failed", {"status": "Status must be Admitted or Discharged"})
        service = PatientService(db)
        patients, pagination = service.list_patients(
            search=search,
            ward=ward,
            department=department,
            doctor=doctor,
            status=patient_status,
            page=page,
            limit=limit,
        )
        data = PatientListResponse(
            patients=[PatientResponse.model_validate(p) for p in patients],
            pagination=PaginationMeta(**pagination),
        )
        return success_response("Patients retrieved successfully", data.model_dump(mode="json"))
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to retrieve patients", status_code=500)


@router.get("/{patient_id}")
def get_patient(patient_id: int, db: Session = Depends(get_db)):
    try:
        service = PatientService(db)
        patient = service.get_patient(patient_id)
        return success_response(
            "Patient retrieved successfully",
            PatientResponse.model_validate(patient).model_dump(mode="json"),
        )
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to retrieve patient", status_code=500)


@router.post("", status_code=status.HTTP_201_CREATED)
def create_patient(payload: PatientCreate, db: Session = Depends(get_db)):
    try:
        service = PatientService(db)
        patient = service.create_patient(payload)
        return success_response(
            "Patient created successfully",
            PatientResponse.model_validate(patient).model_dump(mode="json"),
        )
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to create patient", status_code=500)


@router.put("/{patient_id}")
def update_patient(patient_id: int, payload: PatientUpdate, db: Session = Depends(get_db)):
    try:
        service = PatientService(db)
        patient = service.update_patient(patient_id, payload)
        return success_response(
            "Patient updated successfully",
            PatientResponse.model_validate(patient).model_dump(mode="json"),
        )
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to update patient", status_code=500)


@router.delete("/{patient_id}")
def delete_patient(patient_id: int, db: Session = Depends(get_db)):
    try:
        service = PatientService(db)
        service.delete_patient(patient_id)
        return success_response("Patient deleted successfully", {"id": patient_id})
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to delete patient", status_code=500)


@router.patch("/{patient_id}/discharge")
def discharge_patient(patient_id: int, db: Session = Depends(get_db)):
    try:
        service = PatientService(db)
        patient = service.discharge_patient(patient_id)
        return success_response(
            "Patient discharged successfully",
            PatientResponse.model_validate(patient).model_dump(mode="json"),
        )
    except AppError as exc:
        return handle_app_error(exc)
    except Exception:
        return error_response("Failed to discharge patient", status_code=500)
