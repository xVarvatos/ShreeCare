
from fastapi import APIRouter, HTTPException, Query
from database import get_db_connection

router = APIRouter(tags=["Healthcare Costs"])


# 1. Get healthcare costs with optional filters
@router.get("/costs/")
def get_costs(
    facility_id: int | None = Query(None, gt=0),
    service_id: int | None = Query(None, gt=0),
    cost_type: str | None = None,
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

        if facility_id is not None:
            conditions.append("fc.facility_id = %s")
            params.append(facility_id)

        if service_id is not None:
            conditions.append("fc.service_id = %s")
            params.append(service_id)

        if cost_type:
            conditions.append("fc.cost_type LIKE %s")
            params.append(f"%{cost_type.strip()}%")

        where_clause = " AND ".join(conditions)

        # Count matching cost records
        count_query = f"""
            SELECT COUNT(*) AS total
            FROM facility_costs fc
            JOIN healthcare_facilities hf
                ON fc.facility_id = hf.facility_id
            WHERE {where_clause}
        """

        cursor.execute(count_query, tuple(params))
        total = cursor.fetchone()["total"]

        # Retrieve cost details
        query = f"""
            SELECT
                fc.cost_id,
                fc.facility_id,
                hf.name AS facility_name,
                hf.facility_type,
                fc.service_id,
                s.service_name,
                fc.cost_type,
                fc.min_cost,
                fc.max_cost,
                fc.currency,
                fc.last_verified

            FROM facility_costs fc

            JOIN healthcare_facilities hf
                ON fc.facility_id = hf.facility_id

            LEFT JOIN services s
                ON fc.service_id = s.service_id

            WHERE {where_clause}

            ORDER BY hf.name, fc.cost_type

            LIMIT %s OFFSET %s
        """

        cursor.execute(
            query,
            tuple(params + [limit, skip])
        )

        costs = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "costs": costs
        }

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()


# 2. Get all costs for a particular healthcare facility
@router.get("/facilities/{facility_id}/costs")
def get_facility_costs(facility_id: int):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        # Check whether facility exists
        cursor.execute("""
            SELECT facility_id, name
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

        # Retrieve facility costs
        cursor.execute("""
            SELECT
                fc.cost_id,
                fc.service_id,
                s.service_name,
                fc.cost_type,
                fc.min_cost,
                fc.max_cost,
                fc.currency,
                fc.last_verified

            FROM facility_costs fc

            LEFT JOIN services s
                ON fc.service_id = s.service_id

            WHERE fc.facility_id = %s

            ORDER BY fc.cost_type
        """, (facility_id,))

        costs = cursor.fetchall()

        return {
            "facility_id": facility_id,
            "facility_name": facility["name"],
            "total": len(costs),
            "costs": costs
        }

    except HTTPException:
        raise

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e)
        )

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
