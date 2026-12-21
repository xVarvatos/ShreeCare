
from fastapi import APIRouter, HTTPException, Query
from database import get_db_connection

router = APIRouter(tags=["Services"])


# 1. Get all services with optional search and category filters
@router.get("/services/")
def get_services(
    search: str | None = None,
    category: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = []
        params = []

        if search:
            conditions.append("service_name LIKE %s")
            params.append(f"%{search.strip()}%")

        if category:
            conditions.append("category LIKE %s")
            params.append(f"%{category.strip()}%")

        where_clause = (
            "WHERE " + " AND ".join(conditions)
            if conditions else ""
        )

        cursor.execute(
            f"""
            SELECT COUNT(*) AS total
            FROM services
            {where_clause}
            """,
            tuple(params)
        )

        total = cursor.fetchone()["total"]

        query = f"""
            SELECT
                service_id,
                service_name,
                category,
                description
            FROM services
            {where_clause}
            ORDER BY service_name
            LIMIT %s OFFSET %s
        """

        cursor.execute(
            query,
            tuple(params + [limit, skip])
        )

        services = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "services": services
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 2. Get services offered by a particular facility
@router.get("/facilities/{facility_id}/services")
def get_facility_services(facility_id: int):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether facility exists and is active
        cursor.execute("""
            SELECT facility_id
            FROM healthcare_facilities
            WHERE facility_id = %s
            AND is_active = TRUE
        """, (facility_id,))

        facility = cursor.fetchone()

        if not facility:
            raise HTTPException(
                status_code=404,
                detail="Healthcare facility not found"
            )

        cursor.execute("""
            SELECT
                s.service_id,
                s.service_name,
                s.category,
                s.description
            FROM facility_services fs
            JOIN services s
                ON fs.service_id = s.service_id
            WHERE fs.facility_id = %s
            ORDER BY s.service_name
        """, (facility_id,))

        services = cursor.fetchall()

        return {
            "facility_id": facility_id,
            "total": len(services),
            "services": services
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
