
from fastapi import APIRouter, HTTPException, Query
from database import get_db_connection

router = APIRouter(tags=["Treatments"])


@router.get("/treatments/")
def get_treatments(
    search: str | None = None,
    category: str | None = None,
    age_group: str | None = None,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100)
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = ["is_active = TRUE"]
        params = []

        if search:
            conditions.append("treatment_name LIKE %s")
            params.append(f"%{search.strip()}%")

        if category:
            conditions.append("category LIKE %s")
            params.append(f"%{category.strip()}%")

        if age_group:
            conditions.append("age_group = %s")
            params.append(age_group.strip())

        where_clause = "WHERE " + " AND ".join(conditions)

        # Get total matching treatments
        cursor.execute(
            f"""
            SELECT COUNT(*) AS total
            FROM treatments
            {where_clause}
            """,
            tuple(params)
        )

        total = cursor.fetchone()["total"]

        # Get treatment records
        cursor.execute(
            f"""
            SELECT
                treatment_id,
                treatment_name,
                description,
                category,
                age_group,
                age_range
            FROM treatments
            {where_clause}
            ORDER BY treatment_name
            LIMIT %s OFFSET %s
            """,
            tuple(params + [limit, skip])
        )

        treatments = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "treatments": treatments
        }

    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

    finally:
        if cursor:
            cursor.close()

        if connection and connection.is_connected():
            connection.close()
