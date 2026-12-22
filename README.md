# MaintAI — Intelligent Industrial Predictive Maintenance Platform

**MaintAI** (Intelligent Industrial Predictive Maintenance and Equipment Health Monitoring Platform) is an end-to-end industrial monitoring and predictive analytics platform.

> **Current Status — Phase 1 (Project Initialization & Environment Setup):**  
> This repository currently contains the foundational project structure, FastAPI backend skeleton with MySQL health-check integration, and the React + Vite + Tailwind CSS frontend shell. **Machine learning models, authentication, real-time sensor ingestion, and analytics dashboards are planned for future phases and are not yet implemented.**

---

## 1. Project Objective

MaintAI is designed to monitor industrial machines, analyze sensor readings, predict potential machine failures, detect abnormal machine behavior, and estimate Remaining Useful Life (RUL). By combining structured telemetry storage, traditional machine learning, deep learning, explainable AI, and an interactive web dashboard, MaintAI aims to help engineering teams reduce unplanned downtime and optimize maintenance schedules.

---

## 2. Key Planned Features

- **Equipment Fleet & Sensor Telemetry:** Centralized asset registry and structured ingestion of industrial sensor readings.
- **Failure Prediction:** Classification models to predict imminent equipment failures.
- **Anomaly Detection:** Identification of abnormal machine operating patterns before faults escalate.
- **Remaining Useful Life (RUL) Estimation:** Regression and sequence models to estimate remaining operational hours/cycles.
- **Explainable AI (XAI):** SHAP-based feature attribution explaining why a model flagged an asset or predicted a failure.
- **Interactive SaaS Dashboard:** Real-time equipment health visualization, alerts, and trend charts.

---

## 3. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js, Vite, JavaScript, Tailwind CSS, React Router DOM, Axios, Recharts, Lucide React |
| **Backend** | Python, FastAPI, Uvicorn, SQLAlchemy, Pydantic, PyMySQL, python-dotenv |
| **Database** | MySQL |
| **Machine Learning (Planned)** | Pandas, NumPy, Scikit-learn, XGBoost, TensorFlow/Keras, SHAP, Matplotlib, Seaborn, Joblib |
| **Tooling** | Git, GitHub, Python Virtual Environment (`venv`), Pytest |

---

## 4. Project Folder Structure

```text
MaintAI/
├── frontend/                  # React + Vite + Tailwind CSS web application
│   ├── src/
│   │   ├── assets/            # Static assets
│   │   ├── components/        # Reusable UI components
│   │   ├── layouts/           # Page layout shells
│   │   ├── pages/             # Route-level pages
│   │   ├── services/          # Axios API clients
│   │   ├── hooks/             # Custom React hooks
│   │   ├── utils/             # Constants and helper utilities
│   │   ├── App.jsx            # Root router component
│   │   ├── main.jsx           # Application entry point
│   │   └── index.css          # Tailwind CSS entry
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── backend/                   # FastAPI application & database configuration
│   ├── app/
│   │   ├── routes/            # API route handlers
│   │   ├── models/            # SQLAlchemy ORM models (Phase 2+)
│   │   ├── schemas/           # Pydantic schemas (Phase 2+)
│   │   ├── services/          # Business logic services (Phase 2+)
│   │   ├── database/          # SQLAlchemy engine & connection test
│   │   ├── utils/             # Utility helpers
│   │   └── config.py          # Environment & settings loader
│   ├── tests/                 # Pytest test suite
│   ├── main.py                # FastAPI entrypoint & CORS setup
│   ├── requirements.txt       # Phase 1 Python dependencies
│   ├── .env.example           # Environment variable template
│   └── .gitignore
│
├── ml/                        # Machine learning workspace (Planned for Phase 3+)
│   ├── datasets/
│   ├── notebooks/
│   ├── preprocessing/
│   ├── training/
│   ├── evaluation/
│   └── saved_models/
│
├── docs/                      # Architecture and technical documentation
├── .gitignore
└── README.md
```

---

## 5. Prerequisites

- **Node.js** (v18+ recommended) and **npm**
- **Python** (3.10+ recommended)
- **MySQL Server** (8.0+ recommended, optional for initial Phase 1 API startup, required for `connected` database status)
- **Git**

---

## 6. Frontend Setup Instructions

```powershell
cd frontend
npm install
```

---

## 7. Backend Setup Instructions

```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

*(On macOS/Linux, activate with `source venv/bin/activate`.)*

---

## 8. MySQL Configuration Instructions

1. Ensure MySQL Server is running locally.
2. Create the target database in MySQL:
   ```sql
   CREATE DATABASE IF NOT EXISTS maintai_db;
   ```
3. Copy `backend/.env.example` to `backend/.env`:
   ```powershell
   cd backend
   Copy-Item .env.example .env
   ```
4. Edit `backend/.env` and replace `your_mysql_password` (and any other values) with your actual local MySQL credentials:
   ```env
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=your_actual_password
   DB_NAME=maintai_db
   ```

> **Note:** Never commit `backend/.env` to version control. If `.env` is not created or still uses the placeholder password, `GET /api/health` will accurately report `"database": "not_configured"`.

---

## 9. How to Run the Project Locally

Open two terminal windows from the project root:

**Terminal 1 — Backend (FastAPI):**
```powershell
cd backend
.\venv\Scripts\Activate.ps1
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
- API Root: `http://localhost:8000/`
- Health Check: `http://localhost:8000/api/health`
- Interactive Docs: `http://localhost:8000/docs`

**Terminal 2 — Frontend (Vite + React):**
```powershell
cd frontend
npm run dev
```
- Web Application: `http://localhost:5173`

---

## 10. Current Development Phase

**Phase 1: Project Initialization and Environment Setup (Completed)**
- Monorepo folder structure (`frontend/`, `backend/`, `ml/`, `docs/`).
- React + Vite + Tailwind CSS v4 frontend with Axios health-check integration.
- FastAPI backend with CORS, root endpoint (`/`), and real MySQL health-check endpoint (`/api/health`).
- Environment variable configuration via `.env.example` and `pydantic-settings`.
- Git initialization and security `.gitignore` rules.

---

## 11. Planned Future Development Phases

- **Phase 2:** Database schema design, SQLAlchemy models, equipment & sensor CRUD APIs, and authentication.
- **Phase 3:** Exploratory data analysis, preprocessing pipelines, and ML/DL model training (Scikit-learn, XGBoost, TensorFlow/Keras) for failure prediction, anomaly detection, and RUL estimation.
- **Phase 4:** Model serving integration, SHAP explainable AI endpoints, and full interactive analytics dashboards in React.
- **Phase 5:** End-to-end testing, performance tuning, and deployment readiness.
