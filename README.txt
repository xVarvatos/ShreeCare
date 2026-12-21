SHREECARE BACKEND PACKAGE
=========================

CONTENTS
--------
ShreeCare_Backend_Package/
    Backend/
        main.py
        database.py
        .env.example
        requirements.txt
        routes/
            __init__.py
            areas.py
            hospitals.py
    database/
        schema.sql

IMPORTANT BEFORE COPYING
------------------------
1. This package contains the backend code for the current ShreeCare scope:
   read-only area and hospital retrieval APIs.
2. It does not contain your actual .env file or database password.
3. Keep your existing Backend/.env file. Do not replace it with .env.example.
4. Your existing MySQL database and hospital records are not included in this ZIP.
5. Do not rerun database/schema.sql on your populated database. It is a
   reference for the expected table structure.

HOW TO USE
----------
1. Extract the ZIP.
2. Copy the contents of the package's Backend folder into your existing
   ShreeCare/Backend folder, keeping your existing .env file.
3. Copy database/schema.sql only if you want to keep the schema reference
   alongside your existing ShreeCare/database/schema.sql. Do not overwrite
   your current schema file unless you have compared them.

INSTALL DEPENDENCIES
--------------------
Open CMD:

cd C:\Users\vikas\ShreeCare\Backend
venv\Scripts\activate
pip install -r requirements.txt

RUN SERVER
----------
uvicorn main:app --reload

OPEN API DOCUMENTATION
----------------------
http://127.0.0.1:8000/docs

ENDPOINTS
---------
GET /                       API welcome message
GET /health                 Database health check

GET /areas/                 List all areas
GET /areas/{area_id}        Get one area

GET /hospitals/             List hospitals
GET /hospitals/{hospital_id} Get one hospital

HOSPITAL FILTERS
----------------
area_id     Filter by area ID
search      Search hospital name
locality    Filter by locality
skip        Number of matching records to skip (default 0)
limit       Number of records (default 10, maximum 100)
sort_by     name_asc | name_desc | rating_desc | rating_asc

EXAMPLES
--------
/hospitals/?area_id=5
/hospitals/?search=Hospital
/hospitals/?locality=Misrod
/hospitals/?skip=10&limit=10
/hospitals/?area_id=5&skip=0&limit=5&sort_by=rating_desc

SCOPE
-----
All routes in this package are GET-only. There are no APIs to create,
update, or delete hospital or area records.
