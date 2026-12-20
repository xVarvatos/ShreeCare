# ShreeCare frontend

A vanilla HTML/CSS/JavaScript multi-page prototype for healthcare navigation in Bhopal.

## Run locally

Open `frontend/index.html` in a browser, or serve the project from a local static server. The Leaflet map requires an internet connection for OpenStreetMap tiles. API calls use the existing `/api` paths and fall back to clearly labelled demo data when the API is unavailable.

## Demo authentication

Login and signup are browser-only demonstration flows. Accounts are stored in `localStorage` under `sc_users`; the session is stored under `sc_sess`. Do not use real passwords or sensitive personal information. This is not production authentication and does not provide server-side access control.

## Data and map notes

Hospital profiles and treatment costs currently come from local sample data and must not be represented as verified hospital listings or quotes. The map initially displays approximate locality markers only. `Map_.renderHospitals(records)` is exposed for future API-supplied records containing valid `lat` and `lng`. OpenStreetMap attribution is included.

## Future backend

The frontend expects `GET /api/hospitals`, `GET /api/treatments`, and `POST /api/chat`. No backend or database is included in this update.
