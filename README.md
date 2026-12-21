# ShreeCare — Your Healthcare Companion

**ShreeCare** is a healthcare navigation and cost-transparency web platform designed for **Bhopal, Madhya Pradesh**. It brings hospital discovery, treatment-cost exploration, hospital comparison, personal care planning, and bilingual healthcare navigation into one place.

🌐 **Live application:** https://shreecare.vercel.app  
📦 **Source code:** https://github.com/xVarvatos/ShreeCare

---

## Overview

Finding healthcare information can involve searching multiple sources to understand available hospitals, services, and likely expenses. ShreeCare aims to make this process easier through a single, accessible interface.

The current prototype brings together the following capabilities:

- Discover hospitals and explore Bhopal localities.
- Browse available treatment and service information.
- Explore indicative treatment costs and cost breakdowns.
- Compare hospitals across available information.
- Organise appointments, reminders, saved hospitals, and care plans.
- Navigate the platform in English or Hindi.
- Access a healthcare navigation assistant with emergency guidance and specialty-navigation suggestions.

> **Healthcare disclaimer:** ShreeCare is an information and navigation platform, not a substitute for professional medical advice, diagnosis, or treatment. The assistant does not diagnose medical conditions. In an emergency, call **112** or **108**.

---

## Current Prototype Features

### 1. Homepage
- Healthcare-focused landing page introducing the platform.
- Interactive Three.js visualisation.
- Feature overview and navigation to the main modules.
- Responsive layout for desktop and mobile screens.

### 2. Hospital Discovery
- Search hospitals by name, locality, or specialty.
- Filter hospital listings using locality and specialty options.
- Explore Bhopal localities through an interactive map.
- Save hospitals for later reference.
- Leaflet map supports rendering hospital markers when geographic coordinates are available.

### 3. Treatment Cost Estimator
- Select a treatment and explore its available cost information.
- View cost ranges and available cost components.
- Navigate to the estimator with selected hospital or treatment context.

### 4. Hospital Comparison
- Compare up to three hospitals side by side.
- Review available cost, rating, bed, facility, and insurance information.
- Identify the lowest available estimated cost for the selected comparison.

### 5. Healthcare Planner
- Organise appointments and reminders.
- Keep saved hospitals and cost plans together.
- Track a personal monthly healthcare budget.
- Access the planner through the account interface.

### 6. Bilingual Healthcare Navigation Assistant
- English and Hindi interaction.
- Helps users navigate ShreeCare features and discover relevant specialties based on symptoms.
- Provides emergency guidance, including 112 and 108.
- Does not provide medical diagnoses.

### 7. Account Interface
- Sign-up and login screens with Indian mobile-number validation.
- Password confirmation and show/hide password controls.
- Browser-based session and user-specific planner storage.

### 8. Upcoming Modules
- Doctor availability and appointment booking.
- Insurance and government healthcare scheme checker.

---

## Technology Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend structure | HTML5 | Multi-page application structure and semantic markup |
| Styling | CSS3 | Responsive layouts, visual design, and animations |
| Frontend logic | Vanilla JavaScript (ES6+) | UI interactions, application logic, and page functionality |
| 3D visualisation | Three.js r128 | Interactive 3D homepage visual |
| Interactive maps | Leaflet.js 1.9.4 + OpenStreetMap | Bhopal locality map and hospital marker rendering |
| Backend | Python + FastAPI | REST API and backend services |
| API communication | JavaScript Fetch API | HTTP communication between frontend and backend |
| Database | MySQL | Structured hospital, facility, doctor, service, and treatment-cost records |
| Browser storage | localStorage + Web Crypto API | Browser-side session and personal planner storage |
| Version control | Git + GitHub | Source control and team collaboration |
| Frontend hosting | Vercel | Hosting the live web application |

---

## Backend API

The FastAPI backend is organised into route modules for the platform's healthcare data domains.

Current route groups include:

- Areas
- Hospitals
- Facilities
- Doctors
- Services
- Costs
- Availability
- Treatments
- Treatment costs
- Treatment cost benchmarks

General endpoints:

| Method | Endpoint | Purpose |
| --- | --- | --- |
| GET | `/` | API welcome response |
| GET | `/health` | Backend and database connectivity check |
| GET | `/docs` | Interactive API documentation provided by FastAPI |

The backend is configured to connect to MySQL through environment variables. The API and database are currently set up for local development; the public deployment currently serves the frontend.

---

## Live Application

**Try ShreeCare:** https://shreecare.vercel.app

The frontend is deployed on **Vercel**. The FastAPI backend and MySQL database are not yet deployed as public production services.

---

## Project Structure

```text
ShreeCare/
├── README.md
├── Backend/
│   ├── main.py
│   ├── database.py
│   ├── requirements.txt
│   └── routes/
│       ├── areas.py
│       ├── availability.py
│       ├── costs.py
│       ├── doctors.py
│       ├── facilities.py
│       ├── hospitals.py
│       ├── services.py
│       ├── treatments.py
│       ├── treatment_costs.py
│       └── treatmen_cost_benchmark.py
└── frontend/
    ├── index.html
    ├── css/
    │   └── style.css
    ├── js/
    │   ├── main.js
    │   ├── auth.js
    │   ├── hospitals.js
    │   ├── map.js
    │   ├── estimator.js
    │   ├── comparison.js
    │   ├── planner.js
    │   └── assistant.js
    └── pages/
        ├── hospitals.html
        ├── estimator.html
        ├── comparison.html
        ├── planner.html
        ├── assistant.html
        ├── login.html
        └── signup.html
```

---

## Running the Project Locally

### Frontend
1. Clone the repository:
   ```bash
   git clone https://github.com/xVarvatos/ShreeCare.git
   cd ShreeCare
   ```
2. Open the `frontend/` directory with a local development server.
3. Open the local URL provided by the server.

### Backend
1. Open a terminal in the `Backend/` directory.
2. Create and activate a Python virtual environment.
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Configure the database connection using the environment variables below.
5. Start the API:
   ```bash
   uvicorn main:app --reload
   ```
6. Visit `http://127.0.0.1:8000/docs` to explore the API.

### Backend Environment Variables

Create a `.env` file in the `Backend/` directory and configure:

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=shreecare_db
```

Keep database credentials private and never commit the `.env` file.

---

## Future Scope

- Deploy the FastAPI backend and managed MySQL database.
- Integrate verified, regularly updated hospital and treatment information.
- Add real-time doctor availability and appointment workflows.
- Expand map-based discovery with verified hospital coordinates and distance-based search.
- Introduce insurance coverage and government scheme eligibility assistance.
- Develop secure server-side authentication and patient accounts.
- Expand the healthcare assistant with carefully scoped AI capabilities and reliable healthcare information sources.

---

## Team & Project

**Project:** ShreeCare — Your Healthcare Companion  
**Focus:** Healthcare navigation, hospital discovery, and cost transparency  
**Location:** Bhopal, Madhya Pradesh, India

---

*Built to make healthcare easier to find, understand, compare, and plan.*
