import os
import tempfile

os.environ["DATABASE_URL"] = f"sqlite:///{tempfile.mktemp(suffix='.db')}"
os.environ["APP_ENV"] = "testing"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine, get_db
from app.main import app


@pytest.fixture(scope="session", autouse=True)
def create_tables():
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client():
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture()
def db_session():
    from app.database import SessionLocal

    db = SessionLocal()
    yield db
    db.close()


def valid_patient_payload(**overrides):
    payload = {
        "name": "Rahul Verma",
        "age": 30,
        "gender": "Male",
        "ward": "General Ward",
        "department": "Cardiology",
        "doctor": "Dr. Rohan Mehta",
        "admission_date": "2026-12-01",
        "status": "Admitted",
    }
    payload.update(overrides)
    return payload
