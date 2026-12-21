
from fastapi import APIRouter, HTTPException, Query
from database import get_db_connection

router = APIRouter(tags=["Doctor Availability"])


# 1. Get all doctors with their availability
@router.get("/availability/")
def get_availability(
    doctor_id: int | None = Query(None, gt=0),
    hospital_id: int | None = Query(None, gt=0),
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = ["d.availability IS NOT NULL", "d.availability != ''"]
        params = []

        if doctor_id is not None:
            conditions.append("d.doctor_id = %s")
            params.append(doctor_id)

        if hospital_id is not None:
            conditions.append("d.hospital_id = %s")
            params.append(hospital_id)

        where_clause = " AND ".join(conditions)

        cursor.execute(f"""
            SELECT COUNT(*) AS total
            FROM doctors d
            WHERE {where_clause}
        """, tuple(params))

        total = cursor.fetchone()["total"]

        cursor.execute(f"""
            SELECT
                d.doctor_id,
                d.name AS doctor_name,
                d.hospital_id,
                h.name AS hospital_name,
                d.availability
            FROM doctors d
            JOIN hospitals h
                ON d.hospital_id = h.hospital_id
            WHERE {where_clause}
            ORDER BY d.name
            LIMIT %s OFFSET %s
        """, tuple(params + [limit, skip]))

        schedules = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "availability": schedules
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


# 2. Get availability of a particular doctor
@router.get("/doctors/{doctor_id}/availability")
def get_doctor_availability(doctor_id: int):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                d.doctor_id,
                d.name AS doctor_name,
                h.hospital_id,
                h.name AS hospital_name,
                d.availability
            FROM doctors d
            JOIN hospitals h
                ON d.hospital_id = h.hospital_id
            WHERE d.doctor_id = %s
        """, (doctor_id,))

        doctor = cursor.fetchone()

        if not doctor:
            raise HTTPException(
                status_code=404,
                detail="Doctor not found"
            )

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


# 3. Get availability of doctors at a particular hospital
@router.get("/hospitals/{hospital_id}/availability")
def get_hospital_availability(hospital_id: int):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT hospital_id, name
            FROM hospitals
            WHERE hospital_id = %s
        """, (hospital_id,))

        hospital = cursor.fetchone()

        if not hospital:
            raise HTTPException(
                status_code=404,
                detail="Hospital not found"
            )

        cursor.execute("""
            SELECT
                doctor_id,
                name AS doctor_name,
                availability
            FROM doctors
            WHERE hospital_id = %s
            AND availability IS NOT NULL
            AND availability != ''
            ORDER BY name
        """, (hospital_id,))

        schedules = cursor.fetchall()

        return {
            "hospital_id": hospital_id,
            "hospital_name": hospital["name"],
            "total": len(schedules),
            "availability": schedules
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
