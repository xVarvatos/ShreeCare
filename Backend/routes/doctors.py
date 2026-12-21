
from fastapi import APIRouter, HTTPException, Query
from database import get_db_connection

router = APIRouter(tags=["Doctors"])


# 1. Get all doctors with optional filters
@router.get("/doctors/")
def get_doctors(
    search: str | None = None,
    specialty_id: int | None = Query(None, gt=0),
    facility_id: int | None = Query(None, gt=0),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = ["d.is_active = TRUE"]
        params = []

        if search:
            conditions.append("d.name LIKE %s")
            params.append(f"%{search.strip()}%")

        if specialty_id is not None:
            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM doctor_specialties ds
                    WHERE ds.doctor_id = d.doctor_id
                    AND ds.specialty_id = %s
                )
            """)
            params.append(specialty_id)

        if facility_id is not None:
            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM doctor_facilities df
                    WHERE df.doctor_id = d.doctor_id
                    AND df.facility_id = %s
                    AND df.is_active = TRUE
                )
            """)
            params.append(facility_id)

        where_clause = " AND ".join(conditions)

        # Count matching doctors
        cursor.execute(
            f"""
            SELECT COUNT(*) AS total
            FROM doctors d
            WHERE {where_clause}
            """,
            tuple(params)
        )

        total = cursor.fetchone()["total"]

        # Retrieve doctors
        query = f"""
            SELECT
                d.doctor_id,
                d.name,
                d.qualification,
                d.experience_years,
                d.phone,

                (
                    SELECT GROUP_CONCAT(
                        DISTINCT s.specialty_name
                        ORDER BY s.specialty_name
                        SEPARATOR ', '
                    )
                    FROM doctor_specialties ds
                    JOIN specialties s
                        ON ds.specialty_id = s.specialty_id
                    WHERE ds.doctor_id = d.doctor_id
                ) AS specialties,

                (
                    SELECT GROUP_CONCAT(
                        DISTINCT hf.name
                        ORDER BY hf.name
                        SEPARATOR ', '
                    )
                    FROM doctor_facilities df
                    JOIN healthcare_facilities hf
                        ON df.facility_id = hf.facility_id
                    WHERE df.doctor_id = d.doctor_id
                    AND df.is_active = TRUE
                ) AS facilities

            FROM doctors d
            WHERE {where_clause}
            ORDER BY d.name ASC
            LIMIT %s OFFSET %s
        """

        cursor.execute(query, tuple(params + [limit, skip]))
        doctors = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "doctors": doctors
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 2. Get details of one doctor
@router.get("/doctors/{doctor_id}")
def get_doctor(doctor_id: int):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                d.doctor_id,
                d.name,
                d.qualification,
                d.experience_years,
                d.phone
            FROM doctors d
            WHERE d.doctor_id = %s
            AND d.is_active = TRUE
        """, (doctor_id,))

        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(
                status_code=404,
                detail="Doctor not found"
            )

        # Get doctor's specialties
        cursor.execute("""
            SELECT
                s.specialty_id,
                s.specialty_name
            FROM doctor_specialties ds
            JOIN specialties s
                ON ds.specialty_id = s.specialty_id
            WHERE ds.doctor_id = %s
            ORDER BY s.specialty_name
        """, (doctor_id,))

        doctor["specialties"] = cursor.fetchall()

        # Get facilities where doctor works
        cursor.execute("""
            SELECT
                hf.facility_id,
                hf.name AS facility_name,
                hf.facility_type,
                hf.address,
                df.consultation_fee
            FROM doctor_facilities df
            JOIN healthcare_facilities hf
                ON df.facility_id = hf.facility_id
            WHERE df.doctor_id = %s
            AND df.is_active = TRUE
            AND hf.is_active = TRUE
            ORDER BY hf.name
        """, (doctor_id,))

        doctor["facilities"] = cursor.fetchall()

        return doctor

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 3. Get all medical specialties
@router.get("/specialties/")
def get_specialties():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                specialty_id,
                specialty_name,
                description
            FROM specialties
            ORDER BY specialty_name
        """)

        return {
            "total": cursor.rowcount,
            "specialties": cursor.fetchall()
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 4. Get doctors associated with a particular facility
@router.get("/facilities/{facility_id}/doctors")
def get_facility_doctors(
    facility_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT COUNT(*) AS total
            FROM doctor_facilities df
            JOIN doctors d
                ON df.doctor_id = d.doctor_id
            JOIN healthcare_facilities hf
                ON df.facility_id = hf.facility_id
            WHERE df.facility_id = %s
            AND df.is_active = TRUE
            AND d.is_active = TRUE
            AND hf.is_active = TRUE
        """, (facility_id,))

        total = cursor.fetchone()["total"]

        cursor.execute("""
            SELECT
                d.doctor_id,
                d.name,
                d.qualification,
                d.experience_years,
                df.consultation_fee
            FROM doctor_facilities df
            JOIN doctors d
                ON df.doctor_id = d.doctor_id
            JOIN healthcare_facilities hf
                ON df.facility_id = hf.facility_id
            WHERE df.facility_id = %s
            AND df.is_active = TRUE
            AND d.is_active = TRUE
            AND hf.is_active = TRUE
            ORDER BY d.name
            LIMIT %s OFFSET %s
        """, (facility_id, limit, skip))

        doctors = cursor.fetchall()

        return {
            "facility_id": facility_id,
            "total": total,
            "skip": skip,
            "limit": limit,
            "doctors": doctors
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
