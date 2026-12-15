GENDERS = ["Male", "Female", "Other"]

WARDS = ["General Ward", "ICU", "Emergency Ward", "Private Ward", "Pediatric Ward"]

DEPARTMENTS = ["General Medicine", "Cardiology", "Neurology", "Orthopedics", "Pediatrics"]

DOCTORS_BY_DEPARTMENT = {
    "General Medicine": ["Dr. Aarav Sharma", "Dr. Meera Kapoor"],
    "Cardiology": ["Dr. Rohan Mehta", "Dr. Ananya Verma"],
    "Neurology": ["Dr. Vikram Singh", "Dr. Priya Malhotra"],
    "Orthopedics": ["Dr. Arjun Gupta", "Dr. Neha Bansal"],
    "Pediatrics": ["Dr. Karan Sethi", "Dr. Riya Khanna"],
}

STATUSES = ["Admitted", "Discharged"]

ALL_DOCTORS = [doctor for doctors in DOCTORS_BY_DEPARTMENT.values() for doctor in doctors]

PAGE_SIZE_OPTIONS = [5, 10, 20]
DEFAULT_PAGE_SIZE = 10
MAX_PAGE_SIZE = 100
