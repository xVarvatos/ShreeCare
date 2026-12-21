
from typing import Optional

from fastapi import APIRouter, HTTPException, Query
from mysql.connector import Error

from database import get_db_connection


router = APIRouter(
    tags=["Treatment Price Benchmarks"]
)


# GET /treatment-benchmarks/
# Retrieve all treatment price benchmarks.
@router.get("/treatment-benchmarks/")
def get_treatment_benchmarks(
    treatment_id: Optional[int] = Query(None, gt=0),
    verification_status: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(100, ge=1, le=500)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = []
        params = []

        if treatment_id is not None:
            conditions.append("b.treatment_id = %s")
            params.append(treatment_id)

        if verification_status is not None:
            allowed_statuses = [
                "published_reference",
                "planning_estimate",
                "verified"
            ]

            if verification_status not in allowed_statuses:
                raise HTTPException(
                    status_code=400,
                    detail="Invalid verification status."
                )

            conditions.append("b.verification_status = %s")
            params.append(verification_status)

        where_clause = (
            "WHERE " + " AND ".join(conditions)
            if conditions else ""
        )

        count_query = f"""
            SELECT COUNT(*) AS total
            FROM treatment_price_benchmarks b
            JOIN treatments t
                ON b.treatment_id = t.treatment_id
            {where_clause}
        """

        cursor.execute(count_query, tuple(params))
        total = cursor.fetchone()["total"]

        query = f"""
            SELECT
                b.benchmark_id,
                b.treatment_id,
                t.treatment_name,
                t.category,
                b.min_cost,
                b.max_cost,
                b.price_unit,
                b.verification_status,
                b.source_note,
                b.benchmark_as_of

            FROM treatment_price_benchmarks b

            JOIN treatments t
                ON b.treatment_id = t.treatment_id

            {where_clause}

            ORDER BY b.treatment_id ASC

            LIMIT %s OFFSET %s
        """

        cursor.execute(
            query,
            tuple(params + [limit, skip])
        )

        benchmarks = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "benchmarks": benchmarks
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


# GET /treatments/{treatment_id}/benchmark
# Retrieve the benchmark for one treatment.
@router.get("/treatments/{treatment_id}/benchmark")
def get_treatment_benchmark(treatment_id: int):

    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = """
            SELECT
                t.treatment_id,
                t.treatment_name,
                t.category,
                t.age_group,
                b.benchmark_id,
                b.min_cost,
                b.max_cost,
                b.price_unit,
                b.verification_status,
                b.source_note,
                b.benchmark_as_of

            FROM treatments t

            LEFT JOIN treatment_price_benchmarks b
                ON t.treatment_id = b.treatment_id

            WHERE t.treatment_id = %s
        """

        cursor.execute(query, (treatment_id,))
        result = cursor.fetchone()

        if not result:
            raise HTTPException(
                status_code=404,
                detail="Treatment not found."
            )

        benchmark = None

        if result["benchmark_id"] is not None:
            benchmark = {
                "benchmark_id": result["benchmark_id"],
                "min_cost": result["min_cost"],
                "max_cost": result["max_cost"],
                "price_unit": result["price_unit"],
                "verification_status": result["verification_status"],
                "source_note": result["source_note"],
                "benchmark_as_of": result["benchmark_as_of"]
            }

        return {
            "treatment": {
                "treatment_id": result["treatment_id"],
                "treatment_name": result["treatment_name"],
                "category": result["category"],
                "age_group": result["age_group"]
            },
            "benchmark": benchmark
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
