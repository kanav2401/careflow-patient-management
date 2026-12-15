import math
from datetime import date

from sqlalchemy import and_, func, or_
from sqlalchemy.orm import Session

from app.constants import DOCTORS_BY_DEPARTMENT, MAX_PAGE_SIZE
from app.models.patient import Patient
from app.schemas.patient import PatientCreate, PatientUpdate
from app.utils.datetime_utils import ist_start_of_day, ist_today
from app.utils.exceptions import NotFoundError, ValidationError


class PatientService:
    def __init__(self, db: Session):
        self.db = db

    def create_patient(self, payload: PatientCreate) -> Patient:
        patient = Patient(**payload.model_dump())
        self.db.add(patient)
        self.db.commit()
        self.db.refresh(patient)
        return patient

    def list_patients(
        self,
        search: str | None = None,
        ward: str | None = None,
        department: str | None = None,
        doctor: str | None = None,
        status: str | None = None,
        page: int = 1,
        limit: int = 10,
    ) -> tuple[list[Patient], dict]:
        query = self.db.query(Patient)

        if search and search.strip():
            term = f"%{search.strip()}%"
            query = query.filter(func.lower(Patient.name).like(func.lower(term)))
        if ward:
            query = query.filter(Patient.ward == ward)
        if department:
            query = query.filter(Patient.department == department)
        if doctor:
            query = query.filter(Patient.doctor == doctor)
        if status:
            query = query.filter(Patient.status == status)

        total = query.count()
        total_pages = math.ceil(total / limit) if total else 0
        patients = (
            query.order_by(Patient.created_at.desc(), Patient.id.desc())
            .offset((page - 1) * limit)
            .limit(limit)
            .all()
        )
        pagination = {
            "page": page,
            "limit": limit,
            "total": total,
            "total_pages": total_pages,
        }
        return patients, pagination

    def get_patient(self, patient_id: int) -> Patient:
        patient = self.db.query(Patient).filter(Patient.id == patient_id).first()
        if not patient:
            raise NotFoundError("Patient not found")
        return patient

    def update_patient(self, patient_id: int, payload: PatientUpdate) -> Patient:
        patient = self.get_patient(patient_id)
        data = payload.model_dump(exclude_unset=True)

        new_department = data.get("department", patient.department)
        new_doctor = data.get("doctor", patient.doctor)
        if "doctor" in data or "department" in data:
            allowed = DOCTORS_BY_DEPARTMENT.get(new_department, [])
            if new_doctor not in allowed:
                raise ValidationError(
                    "Validation failed",
                    {"doctor": "Selected doctor does not belong to the selected department"},
                )

        for field, value in data.items():
            setattr(patient, field, value)

        if "status" in data:
            if data["status"] == "Discharged" and patient.discharged_at is None:
                from app.utils.datetime_utils import ist_now

                patient.discharged_at = ist_now()
            elif data["status"] == "Admitted":
                patient.discharged_at = None

        self.db.commit()
        self.db.refresh(patient)
        return patient

    def delete_patient(self, patient_id: int) -> None:
        patient = self.get_patient(patient_id)
        self.db.delete(patient)
        self.db.commit()

    def discharge_patient(self, patient_id: int) -> Patient:
        patient = self.get_patient(patient_id)
        if patient.status == "Discharged":
            raise ValidationError("Patient is already discharged")
        from app.utils.datetime_utils import ist_now

        patient.status = "Discharged"
        patient.discharged_at = ist_now()
        self.db.commit()
        self.db.refresh(patient)
        return patient

    def get_stats(self) -> dict:
        today = ist_today()
        today_start = ist_start_of_day(today)
        total = self.db.query(func.count(Patient.id)).scalar() or 0
        admitted = (
            self.db.query(func.count(Patient.id))
            .filter(Patient.status == "Admitted")
            .scalar()
            or 0
        )
        discharged = (
            self.db.query(func.count(Patient.id))
            .filter(Patient.status == "Discharged")
            .scalar()
            or 0
        )
        todays_admissions = (
            self.db.query(func.count(Patient.id))
            .filter(Patient.admission_date == today)
            .scalar()
            or 0
        )
        return {
            "total": total,
            "admitted": admitted,
            "discharged": discharged,
            "todays_admissions": todays_admissions,
        }
