
from fastapi import APIRouter, HTTPException, Query
from database import get_db_connection

router = APIRouter(
    prefix="/facilities",
    tags=["Healthcare Facilities"]
)

FACILITY_TYPE_ALIASES = {
    "hospital": "Hospital",
    "hospitals": "Hospital",
    "clinic": "Clinic",
    "clinics": "Clinic",
    "diagnostic centre": "Diagnostic Centre",
    "diagnostic centres": "Diagnostic Centre",
    "diagnostic center": "Diagnostic Centre",
    "diagnostic centers": "Diagnostic Centre"
}


@router.get("/")
def get_facilities(
    area_id: int | None = Query(None, ge=1),
    facility_type: str | None = None,
    search: str | None = None,
    locality: str | None = None,
    sort_by: str = "name_asc",
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = ["hf.is_active = TRUE"]
        params = []

        if area_id is not None:
            conditions.append("""
                EXISTS (
                    SELECT 1
                    FROM facility_areas fa
                    WHERE fa.facility_id = hf.facility_id
                    AND fa.area_id = %s
                )
            """)
            params.append(area_id)

        if facility_type:
            normalized_type = FACILITY_TYPE_ALIASES.get(
                facility_type.strip().lower()
            )

            if not normalized_type:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid facility type"
                )

            conditions.append("hf.facility_type = %s")
            params.append(normalized_type)

        if search:
            conditions.append("hf.name LIKE %s")
            params.append(f"%{search}%")

        if locality:
            conditions.append("hf.locality LIKE %s")
            params.append(f"%{locality}%")

        where_clause = " AND ".join(conditions)

        sort_options = {
            "name_asc": "hf.name ASC",
            "name_desc": "hf.name DESC",
            "rating_desc": "(hf.rating IS NULL) ASC, hf.rating DESC",
            "rating_asc": "(hf.rating IS NULL) ASC, hf.rating ASC"
        }

        if sort_by not in sort_options:
            raise HTTPException(
                status_code=400,
                detail="Invalid sort_by value"
            )

        cursor.execute(f"""
            SELECT COUNT(*) AS total
            FROM healthcare_facilities hf
            WHERE {where_clause}
        """, tuple(params))

        total = cursor.fetchone()["total"]

        cursor.execute(f"""
            SELECT
                hf.facility_id,
                hf.name,
                hf.facility_type,
                hf.address,
                hf.locality,
                hf.city,
                hf.phone,
                hf.email,
                hf.latitude,
                hf.longitude,
                hf.rating,
                GROUP_CONCAT(
                    DISTINCT a.area_name
                    ORDER BY a.area_name
                    SEPARATOR ', '
                ) AS area_names
            FROM healthcare_facilities hf
            LEFT JOIN facility_areas fa
                ON hf.facility_id = fa.facility_id
            LEFT JOIN areas a
                ON fa.area_id = a.area_id
            WHERE {where_clause}
            GROUP BY hf.facility_id
            ORDER BY {sort_options[sort_by]}
            LIMIT %s OFFSET %s
        """, tuple(params + [limit, skip]))

        facilities = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "area_id": area_id,
            "facility_type": facility_type,
            "facilities": facilities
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


@router.get("/{facility_id}")
def get_facility(facility_id: int):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute("""
            SELECT
                hf.facility_id,
                hf.name,
                hf.facility_type,
                hf.address,
                hf.locality,
                hf.city,
                hf.phone,
                hf.email,
                hf.latitude,
                hf.longitude,
                hf.rating,
                GROUP_CONCAT(
                    DISTINCT a.area_name
                    ORDER BY a.area_name
                    SEPARATOR ', '
                ) AS area_names
            FROM healthcare_facilities hf
            LEFT JOIN facility_areas fa
                ON hf.facility_id = fa.facility_id
            LEFT JOIN areas a
                ON fa.area_id = a.area_id
            WHERE hf.facility_id = %s
            AND hf.is_active = TRUE
            GROUP BY hf.facility_id
        """, (facility_id,))

        facility = cursor.fetchone()

        if not facility:
            raise HTTPException(
                status_code=404,
                detail="Healthcare facility not found"
            )

        return facility

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
