from datetime import date, datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.constants import DEPARTMENTS, DOCTORS_BY_DEPARTMENT, GENDERS, STATUSES, WARDS


class PatientBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    age: int = Field(..., ge=0, le=120)
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: Literal["Admitted", "Discharged"] = "Admitted"

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Name is required")
        if not all(char.isalpha() or char.isspace() for char in trimmed):
            raise ValueError("Name must contain letters and spaces only")
        return trimmed

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, value: str) -> str:
        if value not in GENDERS:
            raise ValueError(f"Gender must be one of: {', '.join(GENDERS)}")
        return value

    @field_validator("ward")
    @classmethod
    def validate_ward(cls, value: str) -> str:
        if value not in WARDS:
            raise ValueError(f"Ward must be one of: {', '.join(WARDS)}")
        return value

    @field_validator("department")
    @classmethod
    def validate_department(cls, value: str) -> str:
        if value not in DEPARTMENTS:
            raise ValueError(f"Department must be one of: {', '.join(DEPARTMENTS)}")
        return value

    @field_validator("doctor")
    @classmethod
    def validate_doctor(cls, value: str) -> str:
        all_doctors = [d for docs in DOCTORS_BY_DEPARTMENT.values() for d in docs]
        if value not in all_doctors:
            raise ValueError("Selected doctor is not valid")
        return value

    @field_validator("admission_date")
    @classmethod
    def validate_admission_date(cls, value: date) -> date:
        from app.utils.datetime_utils import ist_today

        if value > ist_today():
            raise ValueError("Admission date cannot be a future date")
        return value

    @model_validator(mode="after")
    def validate_doctor_department(self):
        allowed = DOCTORS_BY_DEPARTMENT.get(self.department, [])
        if self.doctor not in allowed:
            raise ValueError("Selected doctor does not belong to the selected department")
        return self


class PatientCreate(PatientBase):
    pass


class PatientUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    age: int | None = Field(default=None, ge=0, le=120)
    gender: str | None = None
    ward: str | None = None
    department: str | None = None
    doctor: str | None = None
    admission_date: date | None = None
    status: Literal["Admitted", "Discharged"] | None = None

    @field_validator("name")
    @classmethod
    def validate_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Name is required")
        if not all(char.isalpha() or char.isspace() for char in trimmed):
            raise ValueError("Name must contain letters and spaces only")
        return trimmed

    @field_validator("gender")
    @classmethod
    def validate_gender(cls, value: str | None) -> str | None:
        if value is not None and value not in GENDERS:
            raise ValueError(f"Gender must be one of: {', '.join(GENDERS)}")
        return value

    @field_validator("ward")
    @classmethod
    def validate_ward(cls, value: str | None) -> str | None:
        if value is not None and value not in WARDS:
            raise ValueError(f"Ward must be one of: {', '.join(WARDS)}")
        return value

    @field_validator("department")
    @classmethod
    def validate_department(cls, value: str | None) -> str | None:
        if value is not None and value not in DEPARTMENTS:
            raise ValueError(f"Department must be one of: {', '.join(DEPARTMENTS)}")
        return value

    @field_validator("doctor")
    @classmethod
    def validate_doctor(cls, value: str | None) -> str | None:
        if value is not None:
            all_doctors = [d for docs in DOCTORS_BY_DEPARTMENT.values() for d in docs]
            if value not in all_doctors:
                raise ValueError("Selected doctor is not valid")
        return value

    @field_validator("admission_date")
    @classmethod
    def validate_admission_date(cls, value: date | None) -> date | None:
        if value is not None:
            from app.utils.datetime_utils import ist_today

            if value > ist_today():
                raise ValueError("Admission date cannot be a future date")
        return value


class PatientResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    age: int
    gender: str
    ward: str
    department: str
    doctor: str
    admission_date: date
    status: str
    discharged_at: datetime | None
    created_at: datetime
    updated_at: datetime


class PaginationMeta(BaseModel):
    page: int
    limit: int
    total: int
    total_pages: int


class PatientListResponse(BaseModel):
    patients: list[PatientResponse]
    pagination: PaginationMeta
