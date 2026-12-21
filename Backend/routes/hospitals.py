from typing import Literal

from fastapi import APIRouter, HTTPException, Query
from mysql.connector import Error

from database import get_db_connection

router = APIRouter(
    prefix="/hospitals",
    tags=["Hospitals"],
)

SortOption = Literal[
    "name_asc",
    "name_desc",
    "rating_desc",
    "rating_asc",
]

SORT_SQL = {
    "name_asc": "h.name ASC, h.hospital_id ASC",
    "name_desc": "h.name DESC, h.hospital_id ASC",
    # Put unrated hospitals last for both rating sort directions.
    "rating_desc": "(h.rating IS NULL) ASC, h.rating DESC, h.name ASC",
    "rating_asc": "(h.rating IS NULL) ASC, h.rating ASC, h.name ASC",
}

HOSPITAL_SELECT = """
    SELECT
        h.hospital_id,
        h.name,
        h.address,
        h.locality,
        h.city,
        h.phone,
        h.email,
        h.rating,
        h.facilities,
        h.hospital_type,
        h.created_at,
        (
            SELECT GROUP_CONCAT(
                DISTINCT a.area_name
                ORDER BY a.area_name
                SEPARATOR ', '
            )
            FROM hospital_areas ha
            JOIN areas a ON ha.area_id = a.area_id
            WHERE ha.hospital_id = h.hospital_id
        ) AS area_names
    FROM hospitals h
"""


@router.get("/")
def get_all_hospitals(
    area_id: int | None = Query(default=None, ge=1),
    search: str | None = Query(default=None, min_length=1, max_length=150),
    locality: str | None = Query(default=None, min_length=1, max_length=100),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=10, ge=1, le=100),
    sort_by: SortOption = Query(default="name_asc"),
):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        conditions = []
        values = []

        if area_id is not None:
            conditions.append(
                """
                EXISTS (
                    SELECT 1
                    FROM hospital_areas ha_filter
                    WHERE ha_filter.hospital_id = h.hospital_id
                    AND ha_filter.area_id = %s
                )
                """
            )
            values.append(area_id)

        if search:
            conditions.append("h.name LIKE %s")
            values.append(f"%{search}%")

        if locality:
            conditions.append("h.locality LIKE %s")
            values.append(f"%{locality}%")

        where_clause = ""
        if conditions:
            where_clause = " WHERE " + " AND ".join(conditions)

        # Count matching hospitals before applying LIMIT and OFFSET.
        count_query = "SELECT COUNT(*) AS total FROM hospitals h" + where_clause
        cursor.execute(count_query, tuple(values))
        total = cursor.fetchone()["total"]

        query = HOSPITAL_SELECT + where_clause
        query += f" ORDER BY {SORT_SQL[sort_by]} LIMIT %s OFFSET %s"

        query_values = values + [limit, skip]
        cursor.execute(query, tuple(query_values))
        hospitals = cursor.fetchall()

        return {
            "total": total,
            "skip": skip,
            "limit": limit,
            "area_id": area_id,
            "sort_by": sort_by,
            "hospitals": hospitals,
        }

    except Error as error:
        print(f"Database error in get_all_hospitals: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve hospitals",
        )

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


@router.get("/{hospital_id}")
def get_hospital_by_id(hospital_id: int):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        query = HOSPITAL_SELECT + " WHERE h.hospital_id = %s"
        cursor.execute(query, (hospital_id,))
        hospital = cursor.fetchone()

        if hospital is None:
            raise HTTPException(
                status_code=404,
                detail="Hospital not found",
            )

        return hospital

    except Error as error:
        print(f"Database error in get_hospital_by_id: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve hospital",
        )

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
