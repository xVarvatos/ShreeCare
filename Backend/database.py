import os

import mysql.connector
from dotenv import load_dotenv
from mysql.connector import pooling

load_dotenv()

DB_CONFIG = {
    "host": os.getenv("DB_HOST", "localhost"),
    "port": int(os.getenv("DB_PORT", "3306")),
    "user": os.getenv("DB_USER", "root"),
    "password": os.getenv("DB_PASSWORD", ""),
    "database": os.getenv("DB_NAME", "shreecare_db"),
}

connection_pool = pooling.MySQLConnectionPool(
    pool_name="shreecare_pool",
    pool_size=5,
    pool_reset_session=True,
    **DB_CONFIG,
)


def get_db_connection():
    """Get a connection from the MySQL connection pool."""
    return connection_pool.get_connection()


def check_database_connection():
    """Return True when a simple database query succeeds."""
    connection = None
    cursor = None

    try:
        connection = get_db_connection()
        cursor = connection.cursor()
        cursor.execute("SELECT 1")
        result = cursor.fetchone()
        return result[0] == 1
    finally:
        if cursor:
            cursor.close()
        if connection and connection.is_connected():
            connection.close()
