from tests.conftest import valid_patient_payload


def create_patient(client, **overrides):
    response = client.post("/api/patients", json=valid_patient_payload(**overrides))
    assert response.status_code == 201
    return response.json()["data"]


class TestHealthAndOptions:
    def test_root(self, client):
        response = client.get("/")
        assert response.status_code == 200
        assert response.json()["success"] is True

    def test_health(self, client):
        response = client.get("/api/health")
        assert response.status_code == 200
        assert response.json()["data"]["database"] == "connected"

    def test_options(self, client):
        response = client.get("/api/options")
        assert response.status_code == 200
        data = response.json()["data"]
        assert "Male" in data["genders"]
        assert "ICU" in data["wards"]
        assert "Cardiology" in data["departments"]
        assert "Dr. Rohan Mehta" in data["doctors_by_department"]["Cardiology"]


class TestPatientCreation:
    def test_create_valid_patient(self, client):
        patient = create_patient(client)
        assert patient["name"] == "Rahul Verma"
        assert patient["status"] == "Admitted"
        assert patient["id"] is not None

    def test_create_defaults_to_admitted(self, client):
        payload = valid_patient_payload()
        del payload["status"]
        response = client.post("/api/patients", json=payload)
        assert response.status_code == 201
        assert response.json()["data"]["status"] == "Admitted"

    def test_empty_name_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(name=""))
        assert response.status_code == 422
        assert response.json()["success"] is False

    def test_whitespace_name_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(name="   "))
        assert response.status_code == 422

    def test_name_with_numbers_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(name="Rahul2"))
        assert response.status_code == 422
        assert "letters and spaces" in str(response.json()["errors"])

    def test_name_with_special_chars_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(name="Rahul@Verma"))
        assert response.status_code == 422

    def test_name_trimmed(self, client):
        patient = create_patient(client, name="  Priya Sharma  ")
        assert patient["name"] == "Priya Sharma"

    def test_missing_age_rejected(self, client):
        payload = valid_patient_payload()
        del payload["age"]
        response = client.post("/api/patients", json=payload)
        assert response.status_code == 422

    def test_age_zero_accepted(self, client):
        patient = create_patient(client, age=0)
        assert patient["age"] == 0

    def test_age_120_accepted(self, client):
        patient = create_patient(client, age=120)
        assert patient["age"] == 120

    def test_negative_age_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(age=-1))
        assert response.status_code == 422

    def test_age_over_120_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(age=121))
        assert response.status_code == 422

    def test_decimal_age_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(age=30.5))
        assert response.status_code == 422

    def test_invalid_gender_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(gender="Unknown"))
        assert response.status_code == 422

    def test_invalid_ward_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(ward="Suite 101"))
        assert response.status_code == 422

    def test_invalid_department_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(department="Oncology"))
        assert response.status_code == 422

    def test_invalid_doctor_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(doctor="Dr. Nobody"))
        assert response.status_code == 422

    def test_doctor_department_mismatch_rejected(self, client):
        response = client.post(
            "/api/patients",
            json=valid_patient_payload(department="Cardiology", doctor="Dr. Vikram Singh"),
        )
        assert response.status_code == 422
        assert "department" in str(response.json()["errors"]).lower() or "doctor" in str(
            response.json()["errors"]
        ).lower()

    def test_missing_admission_date_rejected(self, client):
        payload = valid_patient_payload()
        del payload["admission_date"]
        response = client.post("/api/patients", json=payload)
        assert response.status_code == 422

    def test_future_admission_date_rejected(self, client):
        response = client.post(
            "/api/patients", json=valid_patient_payload(admission_date="2099-01-01")
        )
        assert response.status_code == 422

    def test_invalid_status_rejected(self, client):
        response = client.post("/api/patients", json=valid_patient_payload(status="Active"))
        assert response.status_code == 422


class TestPatientRetrieval:
    def test_list_patients(self, client):
        create_patient(client, name="Alpha One")
        create_patient(client, name="Beta Two")
        response = client.get("/api/patients")
        assert response.status_code == 200
        data = response.json()["data"]
        assert len(data["patients"]) >= 2
        assert data["pagination"]["total"] >= 2

    def test_get_existing_patient(self, client):
        patient = create_patient(client)
        response = client.get(f"/api/patients/{patient['id']}")
        assert response.status_code == 200
        assert response.json()["data"]["name"] == patient["name"]

    def test_get_nonexistent_patient(self, client):
        response = client.get("/api/patients/999999")
        assert response.status_code == 404

    def test_search_partial_name(self, client):
        create_patient(client, name="Rahul Sharma")
        create_patient(client, name="Sneha Iyer")
        response = client.get("/api/patients", params={"search": "rah"})
        names = [p["name"] for p in response.json()["data"]["patients"]]
        assert "Rahul Sharma" in names
        assert "Sneha Iyer" not in names

    def test_search_case_insensitive(self, client):
        create_patient(client, name="Meera Testcase")
        response = client.get("/api/patients", params={"search": "MEERA"})
        names = [p["name"] for p in response.json()["data"]["patients"]]
        assert "Meera Testcase" in names

    def test_filter_by_ward(self, client):
        create_patient(client, name="Ward Filter A", ward="ICU")
        create_patient(client, name="Ward Filter B", ward="Private Ward")
        response = client.get("/api/patients", params={"ward": "ICU"})
        wards = {p["ward"] for p in response.json()["data"]["patients"]}
        assert wards == {"ICU"}

    def test_filter_by_department(self, client):
        create_patient(client, name="Dept Filter A", department="Neurology", doctor="Dr. Vikram Singh")
        response = client.get("/api/patients", params={"department": "Neurology"})
        departments = {p["department"] for p in response.json()["data"]["patients"]}
        assert departments == {"Neurology"}

    def test_filter_by_doctor(self, client):
        create_patient(client, name="Doctor Filter A", doctor="Dr. Ananya Verma")
        response = client.get("/api/patients", params={"doctor": "Dr. Ananya Verma"})
        doctors = {p["doctor"] for p in response.json()["data"]["patients"]}
        assert doctors == {"Dr. Ananya Verma"}

    def test_filter_by_status(self, client):
        patient = create_patient(client, name="Status Filter A")
        client.patch(f"/api/patients/{patient['id']}/discharge")
        response = client.get("/api/patients", params={"status": "Discharged"})
        statuses = {p["status"] for p in response.json()["data"]["patients"]}
        assert statuses == {"Discharged"}

    def test_combined_search_and_filters(self, client):
        create_patient(client, name="Combo Search Alpha", ward="ICU", department="Cardiology", doctor="Dr. Rohan Mehta")
        create_patient(client, name="Combo Search Beta", ward="General Ward", department="Cardiology", doctor="Dr. Rohan Mehta")
        response = client.get(
            "/api/patients",
            params={"search": "combo", "ward": "ICU", "department": "Cardiology", "status": "Admitted"},
        )
        patients = response.json()["data"]["patients"]
        assert all(p["ward"] == "ICU" for p in patients)
        assert all("combo" in p["name"].lower() for p in patients)

    def test_pagination(self, client):
        for i in range(3):
            create_patient(client, name=f"Page Test Patient {chr(65 + i)}")
        response = client.get("/api/patients", params={"page": 1, "limit": 2})
        data = response.json()["data"]
        assert len(data["patients"]) == 2
        assert data["pagination"]["limit"] == 2
        assert data["pagination"]["total_pages"] >= 1

    def test_empty_results(self, client):
        response = client.get("/api/patients", params={"search": "zzzznonexistent"})
        assert response.status_code == 200
        assert response.json()["data"]["patients"] == []
        assert response.json()["data"]["pagination"]["total"] == 0


class TestPatientUpdates:
    def test_update_valid_patient(self, client):
        patient = create_patient(client)
        response = client.put(
            f"/api/patients/{patient['id']}",
            json=valid_patient_payload(name="Updated Name", age=40),
        )
        assert response.status_code == 200
        assert response.json()["data"]["name"] == "Updated Name"
        assert response.json()["data"]["age"] == 40

    def test_update_rejects_invalid_data(self, client):
        patient = create_patient(client)
        response = client.put(
            f"/api/patients/{patient['id']}",
            json=valid_patient_payload(age=200),
        )
        assert response.status_code == 422

    def test_update_nonexistent_patient(self, client):
        response = client.put("/api/patients/999999", json=valid_patient_payload())
        assert response.status_code == 404

    def test_status_change_sets_discharged_at(self, client):
        patient = create_patient(client)
        response = client.put(
            f"/api/patients/{patient['id']}",
            json=valid_patient_payload(status="Discharged"),
        )
        assert response.status_code == 200
        assert response.json()["data"]["discharged_at"] is not None

    def test_status_back_to_admitted_clears_discharged_at(self, client):
        patient = create_patient(client)
        client.patch(f"/api/patients/{patient['id']}/discharge")
        response = client.put(
            f"/api/patients/{patient['id']}",
            json=valid_patient_payload(status="Admitted"),
        )
        assert response.status_code == 200
        assert response.json()["data"]["discharged_at"] is None

    def test_partial_update(self, client):
        patient = create_patient(client)
        response = client.put(f"/api/patients/{patient['id']}", json={"age": 55})
        assert response.status_code == 200
        assert response.json()["data"]["age"] == 55
        assert response.json()["data"]["name"] == patient["name"]


class TestPatientDeletion:
    def test_delete_existing_patient(self, client):
        patient = create_patient(client, name="Delete Me Patient")
        response = client.delete(f"/api/patients/{patient['id']}")
        assert response.status_code == 200
        response = client.get(f"/api/patients/{patient['id']}")
        assert response.status_code == 404

    def test_delete_nonexistent_patient(self, client):
        response = client.delete("/api/patients/999999")
        assert response.status_code == 404


class TestPatientDischarge:
    def test_discharge_admitted_patient(self, client):
        patient = create_patient(client)
        response = client.patch(f"/api/patients/{patient['id']}/discharge")
        assert response.status_code == 200
        data = response.json()["data"]
        assert data["status"] == "Discharged"
        assert data["discharged_at"] is not None

    def test_discharge_already_discharged_patient(self, client):
        patient = create_patient(client)
        client.patch(f"/api/patients/{patient['id']}/discharge")
        response = client.patch(f"/api/patients/{patient['id']}/discharge")
        assert response.status_code == 422

    def test_discharge_nonexistent_patient(self, client):
        response = client.patch("/api/patients/999999/discharge")
        assert response.status_code == 404


class TestStats:
    def test_stats_reflect_all_records(self, client):
        create_patient(client, name="Stats One")
        patient = create_patient(client, name="Stats Two")
        client.patch(f"/api/patients/{patient['id']}/discharge")
        response = client.get("/api/patients/stats")
        assert response.status_code == 200
        stats = response.json()["data"]
        assert stats["total"] >= 2
        assert stats["admitted"] >= 1
        assert stats["discharged"] >= 1
        assert stats["todays_admissions"] >= 0
