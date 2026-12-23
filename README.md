<div align="center">

# MaintAI — Intelligent Industrial Predictive Maintenance Platform

**End-to-End Equipment Health Monitoring, Failure Prediction, Anomaly Detection, RUL Estimation & Explainable AI**

[![Repository](https://img.shields.io/badge/GitHub-riya053018%2FMaintAI-181717?style=for-the-badge&logo=github)](https://github.com/riya053018/MaintAI)
[![React](https://img.shields.io/badge/React-18.3-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?style=for-the-badge&logo=vite&logoColor=white)](https://vitejs.dev/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=for-the-badge&logo=mysql&logoColor=white)](https://www.mysql.com/)
[![XGBoost](https://img.shields.io/badge/XGBoost-2.1+-EC5800?style=for-the-badge)](https://xgboost.readthedocs.io/)
[![SHAP](https://img.shields.io/badge/Explainable%20AI-SHAP-7C3AED?style=for-the-badge)](https://shap.readthedocs.io/)

</div>

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Problem Statement](#2-problem-statement)
3. [Project Objectives](#3-project-objectives)
4. [Key Features](#4-key-features)
5. [System Architecture](#5-system-architecture)
6. [Technology Stack](#6-technology-stack)
7. [Machine Learning & Explainable AI](#7-machine-learning--explainable-ai)
8. [Dataset Information](#8-dataset-information)
9. [Detailed Project Workflow](#9-detailed-project-workflow)
10. [Project Folder Structure](#10-project-folder-structure)
11. [Database Architecture & Tables](#11-database-architecture--tables)
12. [API Endpoints](#12-api-endpoints)
13. [Installation & Setup (Windows PowerShell)](#13-installation--setup-windows-powershell)
14. [Environment Variables](#14-environment-variables)
15. [Authentication & Security](#15-authentication--security)
16. [Model Evaluation Metrics](#16-model-evaluation-metrics)
17. [Testing & Verification](#17-testing--verification)
18. [Project Development Phases (Phase 1 – Phase 10)](#18-project-development-phases-phase-1--phase-10)
19. [Screenshots / Demo](#19-screenshots--demo)
20. [Limitations & Future Enhancements](#20-limitations--future-enhancements)
21. [Contributors & License](#21-contributors--license)

---

## 1. Project Overview

**MaintAI** is a full-stack industrial predictive maintenance and equipment health monitoring platform designed to help reliability engineers and plant operators monitor machine telemetry, detect abnormal sensor behavior, predict machine failures, estimate Remaining Useful Life (RUL), and inspect transparent **SHAP** explanations behind every prediction.

The platform pairs a **React + Vite + Tailwind CSS** SaaS dashboard with a modular **FastAPI** backend, **MySQL** persistence via **SQLAlchemy + Alembic**, **Argon2 + JWT** role-based authentication, and reproducible **Scikit-learn / XGBoost / TensorFlow / SHAP** pipelines.

---

## 2. Problem Statement

Unplanned industrial equipment failures cause costly production downtime, secondary asset damage, safety hazards, and reactive maintenance expenses. Traditional time-based preventive schedules either replace healthy components too early or fail to catch sudden degradation between inspections. MaintAI addresses this by combining structured asset/telemetry management with machine learning failure classification, unsupervised anomaly detection, sequential RUL estimation, and explainable feature attributions.

---

## 3. Project Objectives

- Centralize industrial machine inventory, sensor readings, alerts, and maintenance workflows in **MySQL**.
- Secure operational endpoints and user management with **Argon2** password hashing, **JWT** authentication, and **Admin / Operator** role-based access control.
- Train and evaluate failure prediction classifiers (**Logistic Regression**, **Random Forest**, **XGBoost**) without target leakage.
- Detect abnormal operating patterns unsupervised using **Isolation Forest** and persist flagged anomalies to MySQL.
- Provide a production-ready sequential **LSTM** RUL inference pipeline (`ml/inference/`) for **NASA C-MAPSS** engine data.
- Deliver global and per-prediction **SHAP** explanations directly in the FastAPI API and React dashboard.

---

## 4. Key Features

- **Real-Time Fleet & Operations Dashboard:** Live MySQL-backed KPIs, health distribution, alert summaries, and backend/database health checks.
- **Machine & Sensor Management:** Full CRUD for industrial assets, sensor reading ingestion, CSV telemetry upload, and per-machine detail views.
- **ML Failure Prediction (`/failure-prediction`):** Live `XGBoost` inference (`predict_proba()`) using Kelvin temperatures (`Air temperature [K]`, `Process temperature [K]`), `Rotational speed [rpm]`, `Torque [Nm]`, `Tool wear [min]`, and `Type` (`L`/`M`/`H`), with a validation-tuned `0.75` threshold and optional MySQL logging.
- **Unsupervised Anomaly Detection (`/anomaly-detection`):** Live `Isolation Forest` outlier detection with `decision_function()` scoring and automatic MySQL persistence for flagged anomalies.
- **Explainable AI (`/explainability`):** Global mean `|SHAP|` feature importance across 2,000 held-out test samples plus local `log-odds (raw margin)` explanations per prediction.
- **Maintenance, Alerts, History & Reports:** Complete maintenance ticketing, alert lifecycle management, prediction history, and model performance comparison views.
- **Role-Based Access Control:** Admin-only user management (`/users`) and protected operational routes for Operators and Admins.

---

## 5. System Architecture

```mermaid
flowchart LR
    User["Plant Operator / Admin"] --> UI["React 18 + Vite Frontend<br/>(Axios, Recharts, Tailwind CSS)"]
    UI -->|"JWT Bearer Token + JSON"| API["FastAPI Backend<br/>(Uvicorn + Pydantic)"]

    subgraph Backend_Core["Backend Services"]
        Auth["Auth & RBAC<br/>(Argon2 + PyJWT)"]
        DBLayer["SQLAlchemy ORM + Alembic"]
    end

    subgraph ML_Layer["ML & Explainability Pipelines"]
        FP["Failure Prediction<br/>(ColumnTransformer + XGBoost)"]
        AD["Anomaly Detection<br/>(StandardScaler + Isolation Forest)"]
        XAI["Explainable AI<br/>(SHAP TreeExplainer)"]
        RUL["RUL Inference Package<br/>(ml/inference/ LSTM Pipeline)"]
    end

    API --> Auth
    API --> DBLayer
    DBLayer <--> MySQL[("MySQL 8<br/>maintai_db")]

    API --> FP
    API --> AD
    API --> XAI
    FP --> XAI
    FP -->|"Save Prediction"| DBLayer
    AD -->|"Save Flagged Anomaly"| DBLayer
    RUL -.->|"Awaiting NASA C-MAPSS Weights"| API

    API -->|"JSON Predictions, SHAP & Fleet Data"| UI
```

---

## 6. Technology Stack

| Layer | Technologies & Libraries |
| :--- | :--- |
| **Frontend** | React `18.3.1`, Vite `6.0.7`, JavaScript (ES Modules), Tailwind CSS `4.0.0`, React Router DOM `7.1.1`, Axios `1.7.9`, Recharts `2.15.0`, Lucide React `0.468.0` |
| **Backend** | Python, FastAPI, Uvicorn, SQLAlchemy `2.x`, PyMySQL, Alembic, Pydantic `2.x`, Pydantic Settings, `python-dotenv`, `argon2-cffi`, `PyJWT`, `email-validator` |
| **Database** | MySQL (`maintai_db`) |
| **Machine Learning** | Pandas, NumPy, Scikit-learn, XGBoost, TensorFlow / Keras, SHAP, Matplotlib, Seaborn, Joblib |
| **Testing** | Pytest, HTTPX |

---

## 7. Machine Learning & Explainable AI

### Failure Prediction (Supervised Classification)
- **Algorithms Evaluated:** **Logistic Regression**, **Random Forest**, and **XGBoost** (`ml/src/train_failure_models.py`).
- **Inputs:** `Type` (`L`, `M`, `H` via `OneHotEncoder`) and 5 numeric sensors (`Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, `Tool wear [min]` via `StandardScaler` inside a `ColumnTransformer`).
- **Leakage Prevention:** Identifiers (`UDI`, `Product ID`) and failure-mode indicators (`TWF`, `HDF`, `PWF`, `OSF`, `RNF`) are strictly excluded from model inputs. Probability thresholds are tuned on a validation split strictly inside `X_train` (8,000 rows), leaving `X_test` (2,000 rows) untouched.
- **Selected Model:** **XGBoost** (`ml/models/failure_prediction/best_model.joblib`) with threshold `0.75`.

### Anomaly Detection (Unsupervised)
- **Algorithm:** **Isolation Forest** (`ml/src/train_anomaly_model.py`, `ml/src/detect_anomaly.py`) trained **without failure labels** on the 5 numeric sensor features (`SimpleImputer(median)` + `StandardScaler` + `IsolationForest(n_estimators=200, contamination=0.05, random_state=42)`).
- **Output Mapping & Score Interpretation:** `predict() == -1` maps to `Anomalous` (`anomaly_detected: true`) and `1` maps to `Normal` (`anomaly_detected: false`). `decision_function()` values `< 0` indicate anomalous outliers and `>= 0` indicate normal inliers.
- **Persistence:** When `save_record=true` and a `machine_id` is supplied to `POST /api/ml/detect-anomaly`, detected anomalies are automatically stored in the MySQL `anomalies` table.

### Remaining Useful Life (RUL) Prediction
- **Algorithms:** **Random Forest Regressor** and **LSTM** neural network (`ml/src/train_rul_models.py`, `ml/src/rul_data.py`).
- **Production Inference Package (`ml/inference/`):** Includes `model_loader.py`, `input_validator.py`, `preprocessing.py`, `sequence_builder.py`, `rul_predictor.py`, and `config.py` for chronological multi-cycle sequence inference on NASA C-MAPSS turbofan engine readings.

### Explainable AI (SHAP)
- **Method:** `shap.TreeExplainer` (`ml/src/explain_failure.py`) attached to the exact trained `XGBClassifier` and `ColumnTransformer` from `best_model.joblib`.
- **Global Importance:** Mean `|SHAP|` computed across the **2,000** held-out AI4I test samples (`ml/outputs/phase10/metrics/global_shap_importance.json`).
- **Local Attribution:** Per-prediction contributions across all 8 encoded features (`cat__Type_H`, `cat__Type_L`, `cat__Type_M`, plus the 5 scaled numeric sensors) returned in `log-odds (raw margin)` space alongside `shap_base_value`.

---

## 8. Dataset Information

| Dataset | Purpose | Location | Status | Source |
| :--- | :--- | :--- | :--- | :--- |
| **UCI AI4I 2020 Predictive Maintenance Dataset** | Failure Prediction (Phase 6), Anomaly Detection (Phase 7), SHAP (Phase 10) | `ml/datasets/raw/ai4i_2020/ai4i2020.csv` | **Included** (10,000 rows × 14 columns) | [UCI ML Repository](https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset) |
| **NASA C-MAPSS Turbofan Degradation Dataset** | RUL Regression & LSTM Sequence Inference (Phases 8–9) | `ml/datasets/raw/nasa_cmapss/` | **Manual Download Required** | [NASA Open Data Portal](https://data.nasa.gov/dataset/cmapss-jet-engine-simulated-data) |

> [!NOTE]
> Both **AI4I 2020** and **NASA C-MAPSS** are synthetic/simulated benchmark datasets. Model predictions are decision-support estimates and should not be treated as guaranteed real-world plant performance without calibration on live equipment telemetry.

---

## 9. Detailed Project Workflow

1. **Data Validation & Preprocessing:** `ml/preprocessing/load_data.py` and `prepare_data.py` validate schemas and perform a stratified 80:20 split (`8,000` train / `2,000` test, `random_state=42`).
2. **Model Training & Artifact Persistence:** Training scripts fit pipelines on `X_train`, evaluate on untouched `X_test`, and save `.joblib` artifacts + JSON metadata under `ml/models/`.
3. **Backend API & MySQL Integration:** FastAPI initializes CORS, SQLAlchemy sessions (`maintai_db`), Alembic migrations, JWT auth dependencies, and ML inference routes (`/api/ml/*`).
4. **Frontend Interaction:** Users authenticate via `/login` or `/register`, manage machines/sensors/maintenance in MySQL, run live XGBoost + SHAP or Isolation Forest checks, and inspect global SHAP charts.

---

## 10. Project Folder Structure

```text
MaintAI/
├── backend/
│   ├── alembic/                      # Database migration scripts
│   ├── app/
│   │   ├── database/                 # SQLAlchemy engine, base, session dependency
│   │   ├── models/                   # 7 ORM models (user, machine, sensor_reading, prediction, anomaly, maintenance, alert)
│   │   ├── routes/                   # 11 FastAPI routers (health, auth, users, machines, sensors, predictions, anomalies, maintenance, alerts, dashboard, ml)
│   │   ├── schemas/                  # Pydantic v2 request/response schemas
│   │   ├── services/                 # Business logic & DB queries
│   │   └── utils/                    # Argon2, JWT, RBAC dependencies, admin bootstrap
│   ├── tests/                        # Pytest suite (conftest.py, test_api.py, test_auth.py, test_health.py)
│   ├── main.py                       # FastAPI entry point
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/               # Reusable layout, charts, common UI & machine modals
│   │   ├── context/                  # AuthContext (JWT session & RBAC state)
│   │   ├── layouts/                  # Main sidebar + topbar application shell
│   │   ├── pages/                    # 15 page modules (Dashboard, Machines, MachineDetails, Sensors, FailurePrediction, AnomalyDetection, RUL, Explainability, Maintenance, History, Reports, ModelPerformance, Settings, Users, Auth)
│   │   └── services/api.js           # Axios client & API wrappers
│   └── package.json
├── ml/
│   ├── datasets/                     # Raw & processed dataset directories + README
│   ├── inference/                    # Phase 9 production LSTM RUL inference package
│   ├── models/                       # Saved .joblib models & metadata.json
│   ├── notebooks/                    # Phase 5–8 Jupyter notebooks
│   ├── outputs/                      # Phase 5–10 metrics, plots & evaluation reports
│   ├── preprocessing/                # AI4I 2020 loading, cleaning & splitting
│   ├── src/                          # Training, evaluation, prediction & SHAP scripts
│   ├── tests/                        # ML & RUL inference tests (5 test modules)
│   └── requirements.txt
├── ANOMALY_DETECTION_VERIFICATION.md
├── FAILURE_PREDICTION_VERIFICATION.md
├── MAINTAI_COMPLETE_PROJECT_AUDIT.md
└── README.md
```

---

## 11. Database Architecture & Tables

Managed in MySQL (`maintai_db`) via **SQLAlchemy ORM** and **Alembic** migrations:

| Table | Purpose | Key Relationships |
| :--- | :--- | :--- |
| `users` | Registered platform accounts (`full_name`, `email`, `hashed_password`, `role` [`Admin`/`Operator`], `is_active`) | Standalone auth/RBAC entity |
| `machines` | Industrial asset registry (`machine_code`, `machine_name`, `machine_type`, `location`, `installation_date`, `operational_status`) | Parent to readings, predictions, anomalies, maintenance, alerts |
| `sensor_readings` | Time-series equipment telemetry (`air_temperature`, `process_temperature`, `rotational_speed`, `torque`, `tool_wear`, optional `vibration`) | `machine_id` -> `machines.id` |
| `predictions` | Stored failure/RUL prediction records (`prediction_type`, `predicted_result`, `failure_probability`, `risk_category`, `model_name`) | `machine_id` -> `machines.id` |
| `anomalies` | Unsupervised outlier detections (`anomaly_score`, `severity`, `description`, `status`) | `machine_id` -> `machines.id`, optional `sensor_reading_id` |
| `maintenance_records` | Corrective/preventive work orders (`issue_description`, `maintenance_type`, `priority`, `assigned_to`, `due_date`, `status`) | `machine_id` -> `machines.id` |
| `alerts` | Operational alerts (`alert_type`, `severity`, `message`, `status`, `resolved_at`) | `machine_id` -> `machines.id` |

---

## 12. API Endpoints

Interactive Swagger UI is available at `http://127.0.0.1:8000/docs` and ReDoc at `http://127.0.0.1:8000/redoc`.

| Group | Method & Path | Description | Auth |
| :--- | :--- | :--- | :--- |
| **Root & Health** | `GET /`, `GET /api/health` | API status and live MySQL `SELECT 1` health check | Public |
| **Auth** | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `POST /api/auth/logout` | Operator registration, JWT login, profile, stateless logout | Public (`register`/`login`) / JWT |
| **Users** | `GET /api/users`, `GET /api/users/{user_id}`, `PATCH /api/users/{user_id}/role`, `PATCH /api/users/{user_id}/status` | List users, update roles, activate/deactivate accounts | **Admin Only** |
| **Machines** | `GET / POST /api/machines`, `GET / PUT / DELETE /api/machines/{machine_id}` | Asset inventory CRUD (`DELETE` restricted to Admin) | JWT |
| **Sensors** | `GET / POST /api/sensors`, `GET /api/sensors/machine/{machine_id}`, `.../latest`, `.../trends`, `.../summary` | Telemetry ingestion, latest snapshot & trends | JWT |
| **ML & XAI** | `POST /api/ml/predict-failure`, `POST /api/ml/detect-anomaly`, `GET /api/ml/explainability/global`, `GET /api/ml/model-performance` | Live XGBoost+SHAP inference, Isolation Forest detection, global SHAP & model metrics | JWT |
| **Predictions** | `GET / POST /api/predictions`, `GET /api/predictions/machine/{machine_id}`, `GET /api/predictions/{prediction_id}` | Prediction history storage & retrieval | JWT |
| **Anomalies** | `GET / POST /api/anomalies`, `GET /api/anomalies/machine/{machine_id}`, `GET /api/anomalies/{anomaly_id}`, `PATCH /api/anomalies/{anomaly_id}/status` | Anomaly history & workflow status updates | JWT |
| **Maintenance** | `GET / POST /api/maintenance`, `GET /api/maintenance/machine/{machine_id}`, `PUT /api/maintenance/{record_id}`, `PATCH /api/maintenance/{record_id}/status`, `DELETE /api/maintenance/{record_id}` | Work-order management | JWT |
| **Alerts** | `GET / POST /api/alerts`, `GET /api/alerts/{alert_id}`, `PATCH /api/alerts/{alert_id}/status` | Alert listing & resolution | JWT |
| **Dashboard** | `GET /api/dashboard/summary`, `.../health-distribution`, `.../recent-alerts`, `.../recent-activity` | Live MySQL fleet KPIs & activity feeds | JWT |

---

## 13. Installation & Setup (Windows PowerShell)

### Prerequisites
- **Python 3.11+** (tested with Python 3.13)
- **Node.js 18+** & **npm**
- **MySQL Server 8.x**

### 1. Clone Repository
```powershell
git clone https://github.com/riya053018/MaintAI.git
cd MaintAI
```

### 2. MySQL Database Creation
Run in MySQL Workbench or the MySQL CLI:
```sql
CREATE DATABASE IF NOT EXISTS maintai_db;
```

### 3. Backend Setup & Startup
```powershell
cd backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
# Edit backend\.env to set DB_PASSWORD and JWT_SECRET_KEY
alembic upgrade head
.\venv\Scripts\python.exe -m app.utils.create_admin   # Optional: create first Admin user
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

### 4. Frontend Setup & Startup
Open a second terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### 5. Machine Learning Training & Inference (Optional / Reproducibility)
From the repository root (`MaintAI/`):
```powershell
pip install -r ml/requirements.txt
python -m ml.src.train_failure_models     # Phase 6: trains LR, RF, XGBoost -> best_model.joblib
python -m ml.src.train_anomaly_model      # Phase 7: trains Isolation Forest -> isolation_forest.joblib
python -m ml.src.explain_failure          # Phase 10: generates global SHAP metrics & plots
```
For **Phase 8–9 RUL (NASA C-MAPSS)**, download `CMAPSSData.zip` from NASA Open Data, extract `train_FD001.txt`, `test_FD001.txt`, and `RUL_FD001.txt` into `ml/datasets/raw/nasa_cmapss/`, and run:
```powershell
python -m ml.src.train_rul_models
python -m ml.src.demo_rul_inference
```

---

## 14. Environment Variables

Configure `backend/.env` based on `backend/.env.example` (never commit `.env`):

| Variable | Example / Placeholder | Description |
| :--- | :--- | :--- |
| `APP_NAME` | `MaintAI` | FastAPI application title |
| `APP_VERSION` | `1.0.0` | API version |
| `DEBUG` | `True` | FastAPI debug flag |
| `DB_HOST` | `localhost` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | `your_mysql_password` | Local MySQL password |
| `DB_NAME` | `maintai_db` | Target MySQL database |
| `FRONTEND_URL` | `http://localhost:5173` | Allowed CORS origin(s) |
| `JWT_SECRET_KEY` | `replace_with_a_long_random_secret` | HS256 signing secret |
| `JWT_ALGORITHM` | `HS256` | JWT signing algorithm |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Access token lifetime (minutes) |

---

## 15. Authentication & Security

- **Password Hashing:** Passwords are hashed using **Argon2** (`argon2-cffi`) before database insertion and never returned in API responses.
- **Stateless JWT:** `POST /api/auth/login` issues HS256-signed JWTs containing user ID and role claims with configurable expiration.
- **Role-Based Access Control (RBAC):** Public registration (`POST /api/auth/register`) always assigns the `Operator` role; `Admin` accounts are created via `app.utils.create_admin` or promoted by an existing Admin via `PATCH /api/users/{user_id}/role`.

---

## 16. Model Evaluation Metrics

All metrics below are taken directly from saved evaluation artifacts evaluated on the **2,000** held-out AI4I 2020 test samples (`random_state=42`):

### Phase 6 — Failure Prediction (`ml/outputs/phase6/metrics/evaluation_metrics.json`)

| Model | Threshold | Accuracy | Precision | Recall | F1-Score | ROC-AUC | PR-AUC |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Logistic Regression | `0.80` | `0.9470` | `0.3390` | `0.5882` | `0.4301` | `0.9070` | `0.3818` |
| Random Forest | `0.55` | `0.9790` | `0.7407` | `0.5882` | `0.6557` | `0.9699` | `0.7575` |
| **XGBoost (Selected Best)** | **`0.75`** | **`0.9815`** | **`0.7123`** | **`0.7647`** | **`0.7376`** | **`0.9658`** | **`0.8140`** |

### Phase 7 — Isolation Forest Anomaly Detection (`ml/models/anomaly_detection/metadata.json`)
- **Test Split (2,000 samples):** `1,899` Normal (`>= 0`), `101` Anomalous (`< 0`, `5.05%` anomaly rate at `contamination=0.05`).
- **Post-hoc Comparison vs `Machine failure` (imperfect proxy):** ROC-AUC `0.8162`, PR-AUC `0.1244`, Precision `0.0891`, Recall `0.1324`, F1-Score `0.1065`.

### Phase 10 — Global SHAP Feature Importance (`ml/outputs/phase10/metrics/global_shap_importance.json`)
Evaluated across `2,000` held-out test samples:
1. `num__Torque [Nm]` (`2.084336`)
2. `num__Tool wear [min]` (`1.906274`)
3. `num__Rotational speed [rpm]` (`1.277650`)
4. `num__Air temperature [K]` (`0.903212`)
5. `num__Process temperature [K]` (`0.509812`)
6. `cat__Type_L` (`0.069778`), `cat__Type_M` (`0.068984`), `cat__Type_H` (`0.022772`)

---

## 17. Testing & Verification

```powershell
# Backend API, Auth & Health tests
cd backend
.\venv\Scripts\pytest.exe -v

# ML & RUL Inference tests (from repo root)
python -m pytest ml/tests/ -v

# Frontend production build check
cd frontend
npm run build
```

Detailed verification reports are included in the repository:
- [MAINTAI_COMPLETE_PROJECT_AUDIT.md](MAINTAI_COMPLETE_PROJECT_AUDIT.md)
- [FAILURE_PREDICTION_VERIFICATION.md](FAILURE_PREDICTION_VERIFICATION.md)
- [ANOMALY_DETECTION_VERIFICATION.md](ANOMALY_DETECTION_VERIFICATION.md)

---

## 18. Project Development Phases (Phase 1 – Phase 10)

| Phase | Milestone | Status |
| :--- | :--- | :--- |
| **Phase 1** | Project structure, FastAPI `/api/health`, React + Vite initialization | Complete |
| **Phase 2** | Industrial SaaS UI/UX across 15 page modules | Complete |
| **Phase 3** | MySQL schema (6 domain tables), Alembic migrations, REST APIs | Complete |
| **Phase 4** | Argon2 + JWT authentication, RBAC (`Admin`/`Operator`), User Management | Complete |
| **Phase 5** | UCI AI4I 2020 dataset placement, validation, cleaning & EDA notebook | Complete |
| **Phase 6** | Failure Prediction (LR, RF, XGBoost) & live FastAPI/UI integration | Complete |
| **Phase 7** | Isolation Forest Anomaly Detection, live API/UI & MySQL persistence | Complete |
| **Phase 8** | NASA C-MAPSS RUL training pipeline (RF Regressor & LSTM) | Code ready; awaiting manual NASA dataset files |
| **Phase 9** | Production LSTM RUL inference package (`ml/inference/`) & unit tests | Code & tests complete; awaiting Phase 8 weights |
| **Phase 10** | Global & Local SHAP Explainability (`TreeExplainer`) + live API/UI | Complete |

---

## 19. Screenshots / Demo

> *Screenshots can be added to a `docs/screenshots/` folder and embedded below.*

- **Overview Dashboard (`/dashboard`):** *[Placeholder — Fleet KPIs, health distribution & live MySQL/FastAPI status]*
- **Failure Prediction (`/failure-prediction`):** *[Placeholder — Kelvin sensor form, XGBoost probability & SHAP log-odds breakdown]*
- **Anomaly Detection (`/anomaly-detection`):** *[Placeholder — Isolation Forest score & MySQL anomaly history table]*
- **Explainable AI (`/explainability`):** *[Placeholder — Global SHAP bar chart & feature table across 2,000 test samples]*

---

## 20. Limitations & Future Enhancements

### Current Limitations
- **Synthetic Training Data:** AI4I 2020 is synthetic; real-world deployment requires retraining on plant-specific telemetry.
- **NASA C-MAPSS Weights Pending:** Phase 8 RUL training and live LSTM inference require manually placing the official NASA C-MAPSS `.txt` files in `ml/datasets/raw/nasa_cmapss/`.
- **Anomaly Detection UI Units:** `AnomalyDetectionPage.jsx` displays `°C` labels and converts values `< 150` to Kelvin via `_to_kelvin()` in `ml_routes.py`, whereas `FailurePredictionPage.jsx` uses Kelvin directly.

### Planned Enhancements
- Complete Phase 8 NASA C-MAPSS training (`FD001`–`FD004`) and wire `/rul` to `ml/inference/RULPredictor`.
- Add live streaming/MQTT telemetry ingestion and automated alert triggers.
- Containerize the stack with Docker Compose for one-command deployment.

---

## 21. Contributors & License

- **Author:** Riya Tiwari — [GitHub (@riya053018)](https://github.com/riya053018)
- **License:** Provided for educational, portfolio, and research demonstration purposes. Add a `LICENSE` file (e.g., MIT) if distributing publicly.
