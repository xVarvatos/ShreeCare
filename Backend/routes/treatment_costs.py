
from typing import Optional

from database import get_db_connection
from fastapi import APIRouter, HTTPException, Query
from mysql.connector import Error

from database import get_db_connection


router = APIRouter(
    tags=["Hospital Treatment Costs"]
)

# GET /treatment-costs/
# Retrieve hospital-specific treatment costs.
@router.get("/")
def get_treatment_costs(
    treatment_id: Optional[int] = Query(None, gt=0),
    hospital_id: Optional[int] = Query(None, gt=0),
    facility_id: Optional[int] = Query(None, gt=0),
    verified_only: bool = Query(False),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = ["hf.is_active = TRUE"]
        params = []

        if treatment_id is not None:
            conditions.append("tc.treatment_id = %s")
            params.append(treatment_id)

        if hospital_id is not None:
            conditions.append("tc.hospital_id = %s")
            params.append(hospital_id)

        if facility_id is not None:
            conditions.append("hf.facility_id = %s")
            params.append(facility_id)

        if verified_only:
            conditions.append("tc.is_verified = TRUE")

        where_clause = "WHERE " + " AND ".join(conditions)

        base_query = """
            FROM treatment_costs tc

            JOIN hospitals h
                ON tc.hospital_id = h.hospital_id

            JOIN healthcare_facilities hf
                ON hf.legacy_hospital_id = h.hospital_id

            JOIN treatments t
                ON tc.treatment_id = t.treatment_id
        """

        cursor.execute(
            f"SELECT COUNT(*) AS total {base_query} {where_clause}",
            tuple(params)
        )

        total = cursor.fetchone()["total"]

        query = f"""
            SELECT
                tc.cost_id,
                tc.hospital_id,
                hf.facility_id,
                hf.name AS hospital_name,
                tc.treatment_id,
                t.treatment_name,

                tc.consultation_cost,
                tc.procedure_cost,
                tc.medicine_cost,
                tc.diagnostic_cost,
                tc.room_cost,
                tc.other_cost,

                tc.currency,
                tc.data_source,
                tc.is_verified,
                tc.last_updated

            {base_query}

            {where_clause}

            ORDER BY hf.name ASC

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

    except Error as e:
        raise HTTPException(
            status_code=500,
            detail=f"Database error: {str(e)}"
        )

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()


# GET /treatments/{treatment_id}/costs
# Retrieve hospital costs for a particular treatment.
@router.get("/treatments/{treatment_id}/costs")
def get_treatment_costs(
    treatment_id: int,
    verified_only: bool = Query(False)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        treatment_query = """
            SELECT treatment_id, treatment_name
            FROM treatments
            WHERE treatment_id = %s
              AND is_active = TRUE
        """

        cursor.execute(treatment_query, (treatment_id,))
        treatment = cursor.fetchone()

        if not treatment:
            raise HTTPException(
                status_code=404,
                detail="Treatment not found."
            )

        conditions = ["tc.treatment_id = %s", "hf.is_active = TRUE"]
        params = [treatment_id]

        if verified_only:
            conditions.append("tc.is_verified = TRUE")

        where_clause = "WHERE " + " AND ".join(conditions)

        query = f"""
            SELECT
                tc.cost_id,
                tc.hospital_id,
                hf.facility_id,
                hf.name AS hospital_name,

                tc.consultation_cost,
                tc.procedure_cost,
                tc.medicine_cost,
                tc.diagnostic_cost,
                tc.room_cost,
                tc.other_cost,

                tc.currency,
                tc.data_source,
                tc.is_verified,
                tc.last_updated

            FROM treatment_costs tc

            JOIN hospitals h
                ON tc.hospital_id = h.hospital_id

            JOIN healthcare_facilities hf
                ON hf.legacy_hospital_id = h.hospital_id

            {where_clause}

            ORDER BY hf.name ASC
        """

        cursor.execute(query, tuple(params))
        costs = cursor.fetchall()

        return {
            "treatment": treatment,
            "total": len(costs),
            "costs": costs
        }

    except HTTPException:
        raise

    except Error as e:
        raise HTTPException(
            status_code=500,
            detail=f"Database error: {str(e)}"
        )

    finally:
        if cursor:
            cursor.close()

        if connection:
            connection.close()
