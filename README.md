# ShreeCare — Your Healthcare Companion

An AI-powered healthcare navigation and cost-estimation platform designed for **Bhopal, Madhya Pradesh**. ShreeCare brings hospital discovery, indicative treatment cost estimates, side-by-side comparison, personal care planning, and a bilingual (English/Hindi) navigation assistant into one cohesive web application.

> **Disclaimer:** Hospital profiles, ratings, facilities, and treatment costs in this frontend prototype are **sample/demo data** for demonstration only. ShreeCare does not provide medical advice or diagnoses. **In a medical emergency, call 112 or 108 immediately.**

---

## Features

- **Homepage (`index.html`)** — Interactive Three.js hero visual, *Why ShreeCare* overview, and a responsive feature grid (3 columns on desktop, 2 on tablet, 1 on mobile) including two planned *Coming soon* cards (*Doctor availability* and *Insurance & scheme checker*).
- **Hospital Discovery (`pages/hospitals.html`)** — Search by hospital name, locality, or specialty; filter by specialty and locality chips; save hospitals to your profile; and explore an interactive Leaflet map with 6 approximate Bhopal locality markers (*Shyamla Hills, Kolar Road, New Market, Arera Colony, BHEL, Hoshangabad Road*).
- **Indicative Cost Estimator (`pages/estimator.html`)** — Select a treatment and hospital to view an indicative cost range with an animated 4-part breakdown (Consultation, Diagnostics, Procedure / stay, Medicines). Supports `?hospital=ID` and `?treatment=ID` URL parameters and saving plans to the Planner.
- **Hospital Comparison (`pages/comparison.html`)** — Compare up to three hospitals side by side for a chosen treatment across indicative cost, rating, beds, facilities, and insurance notes, with a *Lowest est.* indicator.
- **Healthcare Planner (`pages/planner.html`)** — Protected page for logged-in users to manage appointments, upcoming reminders, saved hospitals, saved cost plans, and a monthly healthcare budget progress bar. Supports `?hospital=ID` preselection.
- **AI Healthcare Navigation Assistant (`pages/assistant.html` + floating widget on all pages)** — Bilingual (English/Hindi) hybrid assistant that handles:
  - Instant local **112 / 108** emergency guardrails.
  - Symptom-to-specialty guidance **without providing a definitive diagnosis**.
  - Clickable navigation links to ShreeCare pages and quick-reply chips.
  - Live AI responses via FastAPI `POST /api/chat` with automatic offline fallback.
- **Demo Authentication (`pages/login.html`, `pages/signup.html`)** — 10-digit Indian mobile number validation, password confirmation, show/hide password toggle, salted SHA-256 hashing, session persistence, protected-page redirects (`next=` return URL), and per-user data separation.
  - *Demo login only. Do not use real passwords.*

---

## Tech Stack & Where Each Technology Is Used

| Layer | Technology | Where & Why It Is Used |
| :--- | :--- | :--- |
| **Structure** | HTML5 | Multi-page layout (`index.html` and `pages/*.html`) with semantic tags and accessibility attributes (`aria-label`, `role`, `aria-live`). |
| **Styling** | CSS3 | Single shared stylesheet (`css/style.css`) implementing a light-mode-only glassmorphism design (`#183B56` navy, `#20A99A` teal, `#EAF3FA` soft blue, white), responsive grid/flex layouts, animations, and `prefers-reduced-motion` support. |
| **Fonts** | Google Fonts (`Fraunces`, `Plus Jakarta Sans`) | Display headings (`Fraunces`) and clean body/UI text (`Plus Jakarta Sans`). |
| **Frontend Logic** | Vanilla JavaScript (ES6+) | Zero-framework, zero-build-step scripts in `frontend/js/` — one file per feature, sharing helpers through `main.js`. |
| **3D Hero Visual** | Three.js `r128` (`0.128.0`, CDN) | Floating healthcare-themed WebGL visual strictly on the homepage hero (`hero3d()` in `main.js`), with reduced-motion handling. |
| **Interactive Maps** | Leaflet.js `1.9.4` (CDN) + OpenStreetMap | Renders the Bhopal locality map in `js/map.js` with OpenStreetMap attribution and `Map_.renderHospitals(records)` for future API-supplied coordinates. |
| **Client-Side Auth & Storage** | `localStorage` + Web Crypto API (`crypto.subtle`) | Stores demo users (`sc_users`) with random 16-byte salted SHA-256 hashes (plus a pure-JS SHA-256 fallback for `file://` previews), active session (`sc_sess`), and per-user planner data (`sc_ap`, `sc_saved`, `sc_plans`, `sc_bud`). |
| **API Communication** | `fetch()` + `AbortController` | `Data.api()` in `js/main.js` calls `/api/*` with a 2.5-second timeout and automatically falls back to local demo data when the backend is offline. |
| **Backend (Integration)** | Python FastAPI + Pydantic + `StaticFiles` | Serves `/api/hospitals`, `/api/treatments`, and `/api/chat`, and can mount `frontend/` as static files. |
| **AI Assistant (Optional)** | `google-genai` (`gemini-2.5-flash`) | Server-side LLM hook in `backend/chat_router.py` (reads `GEMINI_API_KEY` from `.env` so API keys are never exposed in frontend code). |
| **Database (Planned)** | MySQL | Managed on the backend to replace demo hospital, treatment, and user records with live data. |

---

## Project Structure

```text
ShreeCare/
├── README.md
├── backend/                     # Optional FastAPI backend integration
│   └── chat_router.py           # POST /api/chat endpoint (emergency guardrail + LLM + fallback)
└── frontend/
    ├── index.html               # Homepage with Three.js hero & feature cards
    ├── css/
    │   └── style.css            # Shared light-mode design system
    ├── js/
    │   ├── main.js              # Demo data, Data.api(), helpers, i18n, nav, Three.js hero
    │   ├── auth.js              # Demo auth, salted SHA-256, session & protected redirects
    │   ├── hospitals.js         # Search, specialty/locality filters, save toggle
    │   ├── map.js               # Leaflet 1.9.4 + OSM map & Bhopal locality markers
    │   ├── estimator.js         # Indicative cost calculator & breakdown bar
    │   ├── comparison.js        # Up to 3-hospital side-by-side comparison
    │   ├── planner.js           # Appointments, reminders, saved hospitals & budget bar
    │   └── assistant.js         # Bilingual navigation & symptom-to-specialty chatbot
    └── pages/
        ├── hospitals.html       # Discover hospitals + map
        ├── estimator.html       # Cost estimator
        ├── comparison.html      # Compare hospitals
        ├── planner.html         # Protected healthcare planner
        ├── assistant.html       # Assistant landing page
        ├── login.html           # Demo login
        └── signup.html          # Demo signup
