# MaintAI — Intelligent Industrial Predictive Maintenance Platform

**MaintAI** (Intelligent Industrial Predictive Maintenance and Equipment Health Monitoring Platform) is a full-stack industrial monitoring, authentication, and predictive maintenance platform built with **React**, **FastAPI**, **MySQL**, **Scikit-learn**, **XGBoost**, **TensorFlow/Keras**, and **SHAP**.

---

## 1. Project Overview & Objectives

- **Problem Statement:** Unplanned industrial equipment failures cause costly downtime, safety risks, and reactive maintenance expenses.
- **Objectives:**
  - Monitor industrial machines and sensor readings via a responsive SaaS web interface.
  - Persist equipment, telemetry, predictions, anomalies, maintenance records, alerts, and user accounts in **MySQL**.
  - Secure all operational APIs with **JWT authentication** and **Admin/Operator RBAC**.
  - Train and evaluate ML/DL models for **Failure Prediction**, **Anomaly Detection**, **Remaining Useful Life (RUL)**, and **Explainable AI (SHAP)**.

---

## 2. Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, JavaScript, Tailwind CSS v4, React Router DOM v7, Axios, Recharts, Lucide React |
| **Backend** | Python 3.13, FastAPI, Uvicorn, SQLAlchemy 2, PyMySQL, Alembic, Pydantic Settings, Argon2 (`argon2-cffi`), PyJWT |
| **Database** | MySQL 8 (`maintai_db`) |
| **Machine Learning** | Pandas, NumPy, Scikit-learn, XGBoost, TensorFlow/Keras, SHAP, Matplotlib, Seaborn, Joblib |
| **Testing** | Pytest, HTTPX |

---

## 3. Phase-Wise Implementation Status

| Phase | Scope | Current Status |
| :--- | :--- | :--- |
| **Phase 1** | Project initialization, FastAPI `/api/health`, React/Vite shell | Complete |
| **Phase 2** | 13-page industrial SaaS UI/UX & reusable components | Complete (UI uses session demo data for domain pages until Phase 12 wiring) |
| **Phase 3** | MySQL schema (6 domain tables), Alembic migrations, REST APIs | Complete |
| **Phase 4** | Argon2 + JWT authentication, RBAC (`Admin`/`Operator`), User Management | Complete |
| **Phase 5** | UCI AI4I 2020 dataset validation, cleaning, and EDA notebook | Complete |
| **Phase 6** | Failure prediction (Logistic Regression, Random Forest, **XGBoost** best) | Complete |
| **Phase 7** | Unsupervised anomaly detection (**Isolation Forest**) | Complete |
| **Phase 8** | NASA C-MAPSS RUL prediction (Random Forest Regressor & LSTM) | Code ready; **blocked** awaiting official NASA `.txt` files |
| **Phase 9** | Production LSTM RUL inference pipeline (`ml/inference/`) | Code & unit tests complete; live NASA inference awaiting Phase 8 training |
| **Phase 10** | Explainable AI (**SHAP TreeExplainer** on Phase 6 XGBoost model) | Complete (offline ML module; FastAPI/UI wiring pending) |

---

## 4. Required Datasets & Artifacts

1. **UCI AI4I 2020 Dataset (Included):** `ml/datasets/raw/ai4i_2020/ai4i2020.csv` (10,000 rows × 14 columns; synthetic benchmark).
2. **NASA C-MAPSS Dataset (Manual Download Required for Phase 8/9):**
   - Download `CMAPSSData.zip` from https://data.nasa.gov/dataset/cmapss-jet-engine-simulated-data
   - Extract `train_FD001.txt`, `test_FD001.txt`, `RUL_FD001.txt` (and optionally `FD002`–`FD004`) into `ml/datasets/raw/nasa_cmapss/`.
3. **Saved Model Artifacts (Ignored in Git via `*.joblib` / `*.keras`):**
   - Reproduce Phase 6: `python -m ml.src.train_failure_models`
   - Reproduce Phase 7: `python -m ml.src.train_anomaly_model`
   - Reproduce Phase 8: `python -m ml.src.train_rul_models`
   - Reproduce Phase 10: `python -m ml.src.explain_failure`

---

## 5. Setup & Startup Instructions (Windows PowerShell)

### MySQL & Environment
```sql
CREATE DATABASE IF NOT EXISTS maintai_db;
```
Copy `backend/.env.example` to `backend/.env` and set `DB_PASSWORD` and `JWT_SECRET_KEY`.

### Terminal 1 — Backend (`D:\projects\p2\backend`)
```powershell
cd D:\projects\p2\backend
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
alembic upgrade head
.\venv\Scripts\python.exe -m app.utils.create_admin   # Optional: bootstrap first Admin
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```
- Swagger Docs: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

### Terminal 2 — Frontend (`D:\projects\p2\frontend`)
```powershell
cd D:\projects\p2\frontend
npm install
npm run dev
```
- Web App: `http://localhost:5173`

---

## 6. Testing Instructions

```powershell
# Backend tests (from D:\projects\p2\backend)
.\venv\Scripts\pytest.exe -v

# ML & Inference tests (from D:\projects\p2)
python -m pytest ml/tests/ -v

# Frontend production build (from D:\projects\p2\frontend)
npm run build
```

---

## 7. Limitations & Future Scope

- **Synthetic Datasets:** AI4I 2020 and NASA C-MAPSS are synthetic/simulated benchmarks; results do not guarantee real-world factory performance without live plant telemetry validation.
- **Pending Integration:** Connecting Phase 6/7/9/10 ML modules to FastAPI endpoints and wiring all Phase 2 dashboard pages from session demo data to live MySQL + ML APIs are reserved for upcoming integration phases.
