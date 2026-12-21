from fastapi import APIRouter, HTTPException
from mysql.connector import Error

from database import get_db_connection

router = APIRouter(
    prefix="/areas",
    tags=["Areas"],
)


@router.get("/")
def get_all_areas():
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT area_id, area_name, city, description
            FROM areas
            ORDER BY area_name
            """
        )
        areas = cursor.fetchall()

        return {
            "total": len(areas),
            "areas": areas,
        }

    except Error as error:
        print(f"Database error in get_all_areas: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve areas",
        )

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()


@router.get("/{area_id}")
def get_area_by_id(area_id: int):
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor(dictionary=True)

        cursor.execute(
            """
            SELECT area_id, area_name, city, description
            FROM areas
            WHERE area_id = %s
            """,
            (area_id,),
        )
        area = cursor.fetchone()

        if area is None:
            raise HTTPException(
                status_code=404,
                detail="Area not found",
            )

        return area

    except Error as error:
        print(f"Database error in get_area_by_id: {error}")
        raise HTTPException(
            status_code=500,
            detail="Unable to retrieve area",
        )

    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
