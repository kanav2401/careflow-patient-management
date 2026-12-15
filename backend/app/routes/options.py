from fastapi import APIRouter

from app.constants import DEPARTMENTS, DOCTORS_BY_DEPARTMENT, GENDERS, STATUSES, WARDS

router = APIRouter(prefix="/api/options", tags=["options"])


@router.get("")
def get_options():
    return {
        "success": True,
        "message": "Options retrieved successfully",
        "data": {
            "genders": GENDERS,
            "wards": WARDS,
            "departments": DEPARTMENTS,
            "doctors_by_department": DOCTORS_BY_DEPARTMENT,
            "statuses": STATUSES,
        },
    }
