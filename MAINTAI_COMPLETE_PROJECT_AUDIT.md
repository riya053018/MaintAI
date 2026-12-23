# MaintAI — Complete Project Audit, End-to-End Testing & Refinement Report (Phases 1–10)

**Audit Date:** 2026-12-23  
**Project Root:** `D:\projects\p2`

---

## 1. Project Architecture

MaintAI is organized into three cleanly separated layers:
- **Frontend (`frontend/`):** React 18 + Vite 6 + Tailwind CSS v4 + React Router DOM v7 + Axios + Recharts + Lucide React.
- **Backend (`backend/`):** Python 3.13 + FastAPI + Uvicorn + SQLAlchemy 2 + PyMySQL + Alembic + Pydantic Settings + Argon2 (`argon2-cffi`) + PyJWT.
- **Database (`maintai_db` on MySQL 8):** 7 application tables (`machines`, `sensor_readings`, `predictions`, `anomalies`, `maintenance_records`, `alerts`, `users`) + `alembic_version`.
- **Machine Learning (`ml/`):** Scikit-learn, XGBoost, TensorFlow/Keras 2.22.1, SHAP 0.54.1, Joblib, Pandas, NumPy, Matplotlib, Seaborn.

---

## 2. Phase-Wise Verification

| Phase | Module | Status | Actual Test | Remaining Issues |
| :--- | :--- | :--- | :--- | :--- |
| 1 | Initialization | **PASS** | `GET /`, `GET /api/health` (`200`, MySQL `connected`), `http://localhost:5173/` (`200`), `.gitignore` & `.env.example` verified. | None. |
| 2 | Frontend UI/UX | **PARTIAL** | `npm run build` (`2,103` modules, `4.63s`, 0 errors); all 16 frontend routes returned `200 OK`; `SettingsPage.jsx` updated to show live authenticated user profile. | Domain pages (`/dashboard`, `/machines`, `/sensors`, `/maintenance`, `/history`, `/reports`) and ML preview pages use local session demonstration state / preview placeholders until backend-ML-frontend integration phase. |
| 3 | Backend and MySQL | **PASS** | `maintai_db` connected (`SELECT 1`), Alembic `0002_add_users_table (head)`, all 7 tables verified, `16/16` backend pytest tests passed (`3.32s`), `/docs` & `/redoc` `200 OK`. | None. |
| 4 | Authentication | **PASS** | Argon2 hashing, PyJWT, `/api/auth/register` (`201`), `/api/auth/login` (`200`), `/api/auth/me` (`200`), `/api/users` RBAC (`403` for Operator, `200` for Admin), `ProtectedRoute` & `AdminRoute` verified. | None. |
| 5 | Dataset and preprocessing | **PASS** | `ml/datasets/raw/ai4i_2020/ai4i2020.csv` (`10,000 x 14`, `0` missing, `0` duplicates), `load_data.py`, `clean_data.py`, `prepare_data.py`, `phase5_eda_preprocessing.ipynb` executed cleanly. | Duplicate root `ai4i2020.csv` preserved untouched at project root. |
| 6 | Failure prediction | **PASS** | Stratified 80:20 split, `ColumnTransformer + Pipeline`, LR/RF/XGBoost trained & evaluated on untouched test set; `best_model.joblib` (XGBoost, `PR-AUC=0.8140`) loaded & verified; `6/6` tests passed. | Offline ML module; FastAPI/React integration pending future phase. |
| 7 | Anomaly detection | **PASS** | Unsupervised `StandardScaler + IsolationForest` (`contamination=0.05`, `101/2,000` test anomalies = `5.05%`), `detect_anomaly.py`, plots, and `4/4` tests passed. | Offline ML module; FastAPI/React integration pending future phase. |
| 8 | RUL prediction | **BLOCKED** | `rul_data.py`, `train_rul_models.py`, `predict_rul.py`, TensorFlow `2.22.1`, and `5/5` unit tests passed (RUL cap, engine-wise split, sequence boundary checks). | **Missing official NASA C-MAPSS files** (`train_FD001.txt`, `test_FD001.txt`, `RUL_FD001.txt`) in `ml/datasets/raw/nasa_cmapss/`; automated NASA download URLs returned `403`/`404`. |
| 9 | RUL inference | **PARTIAL** | `ml/inference/` (`config.py`, `model_loader.py`, `input_validator.py`, `preprocessing.py`, `sequence_builder.py`, `rul_predictor.py`) verified with `15/15` unit tests on controlled fixtures. | `test_integration_real_phase8_artifacts` skipped (`1 skipped`) and `demo_rul_inference.py` cannot run live NASA predictions until Phase 8 files are provided and trained. |
| 10 | Explainable AI | **PASS** | `shap==0.54.1` installed; `ml/src/explain_failure.py` (`TreeExplainer` on Phase 6 XGBoost `best_model.joblib`), global plots/JSON (`2,000` test samples), local explanations, and `4/4` tests passed. | Offline ML module; FastAPI/React SHAP integration pending future phase. |

---

## 3. Frontend Page Checklist

| Page / Route | Opens (`200`) | Auth Guard | Data Source | Status |
| :--- | :---: | :---: | :--- | :--- |
| `/login` | Yes | `PublicOnlyRoute` | Live `/api/auth/login` | **PASS** |
| `/register` | Yes | `PublicOnlyRoute` | Live `/api/auth/register` | **PASS** |
| `/dashboard` | Yes | `ProtectedRoute` | Live `/api/health` + labelled Demo metrics | **PARTIAL** (demo metrics) |
| `/machines` | Yes | `ProtectedRoute` | Session Demo State (CRUD, search, filter, sort, pagination) | **PARTIAL** (demo state) |
| `/machines/:id` | Yes | `ProtectedRoute` | Session Demo State + Recharts | **PARTIAL** (demo state) |
| `/sensors` | Yes | `ProtectedRoute` | Session Demo State + CSV client validation | **PARTIAL** (demo state) |
| `/failure-prediction` | Yes | `ProtectedRoute` | Reserved preview state (no fake ML probabilities) | **PARTIAL** (awaiting API) |
| `/anomaly-detection` | Yes | `ProtectedRoute` | Reserved preview state (no fake Isolation Forest) | **PARTIAL** (awaiting API) |
| `/rul` | Yes | `ProtectedRoute` | Reserved C-MAPSS preview state | **PARTIAL** (awaiting API) |
| `/explainability` | Yes | `ProtectedRoute` | Reserved SHAP layout (no fake SHAP values) | **PARTIAL** (awaiting API) |
| `/maintenance` | Yes | `ProtectedRoute` | Session Demo State (CRUD, filters, modal) | **PARTIAL** (demo state) |
| `/history` | Yes | `ProtectedRoute` | Demo history + filters + pagination | **PARTIAL** (demo state) |
| `/reports` | Yes | `ProtectedRoute` | Demo summary + genuine CSV export | **PARTIAL** (demo state) |
| `/model-performance` | Yes | `ProtectedRoute` | Reserved metrics layout (no invented scores) | **PARTIAL** (awaiting API) |
| `/users` | Yes | `AdminRoute` | Live `/api/users` (MySQL) | **PASS** |
| `/settings` | Yes | `ProtectedRoute` | Live `/api/auth/me` + `/api/health` + local UI prefs | **PASS** |

---

## 4–9. Backend, Database, Auth, ML, Integration & Security Audits

- **Backend & Database:** SQLAlchemy 2 + PyMySQL connected to `maintai_db` (`localhost:3306`), Alembic at `0002_add_users_table (head)`, all 7 tables present with proper FKs, cascades, and indexes.
- **Authentication:** Argon2id (`argon2-cffi`) password hashing, HS256 JWT tokens (`PyJWT`), `Admin`/`Operator` RBAC enforced on backend (`401`/`403`) and frontend (`ProtectedRoute`/`AdminRoute`). Public registration always assigns `Operator`.
- **ML & Integration:** Phases 6, 7, and 10 models are trained, saved, and verified via CLI/Pytest; FastAPI ML serving integration is deferred to the future integration phase.
- **Security:** `backend/.env` excluded via `.gitignore`, `.env.example` contains placeholders only, no hardcoded DB passwords or JWT secrets, passwords never logged or returned in API responses.

---

## 10. Testing Results

- **Backend Pytest (`backend\venv\Scripts\pytest.exe -v`):** **16 passed** in `3.32s`.
- **ML & Inference Pytest (`python -m pytest ml/tests/ -v`):** **34 passed, 1 skipped** in `12.22s`.
- **Frontend Production Build (`npm run build`):** Exited with code `0` (`2,103` modules, `4.63s`).
- **Live Route & Health Check:** All 16 frontend routes returned `200 OK`; `/docs` (`200`), `/redoc` (`200`), `/api/health` (`200`, `healthy`, `connected`).

---

## 11 & 12. Bugs Found and Fixed

1. **`backend/app/services/sensor_service.py` & `alert_service.py`:** Replaced deprecated `datetime.utcnow()` with `datetime.now(timezone.utc).replace(tzinfo=None)` (verified by `16/16` backend pytest pass).
2. **`ml/src/explain_failure.py` & `test_phase10_shap.py`:** Implemented Phase 10 SHAP explainability (`shap==0.54.1`) for the trained Phase 6 XGBoost pipeline (`4/4` tests pass).
3. **`frontend/src/pages/Settings/SettingsPage.jsx`:** Replaced stale Phase 2 demo profile fields and "Auth not implemented" text with live `useAuth()` user profile (`full_name`, `email`, `role`, `is_active`) and Admin User Management link (verified by `npm run build`).
4. **`ml/inference/rul_predictor.py`:** Updated `model.predict()` scalar extraction to `np.asarray(...).reshape(-1)[0]`.

---

## 13 & 14. Remaining Issues & Required Manual Actions

1. **NASA C-MAPSS Dataset (Blocks Phase 8 Training & Phase 9 Live Inference):**
   - Download `CMAPSSData.zip` from https://data.nasa.gov/dataset/cmapss-jet-engine-simulated-data and extract `train_FD001.txt`, `test_FD001.txt`, and `RUL_FD001.txt` into `D:\projects\p2\ml\datasets\raw\nasa_cmapss\`.
   - Run `python -m ml.src.train_rul_models` and `python -m ml.src.demo_rul_inference`.
2. **Bootstrap Admin Account:** Run `.\venv\Scripts\python.exe -m app.utils.create_admin` inside `D:\projects\p2\backend`.
3. **Future Integration Phase:** Wire Phase 6/7/9/10 ML models to FastAPI endpoints and connect Phase 2 domain pages to live MySQL APIs.

---

## 15. Final Acceptance Criteria & Readiness Assessment

- **Working now:** Frontend (`http://localhost:5173`), Backend (`http://127.0.0.1:8000`), MySQL (`maintai_db`), Auth/RBAC, AI4I Failure Prediction (Phase 6), Isolation Forest Anomaly Detection (Phase 7), SHAP Explainability (Phase 10), Production Frontend Build, and all unit/API test suites (`16/16` backend, `34/35` ML with `1` skipped for missing NASA data).
- **Blocked / Pending:** Phase 8 RUL training & Phase 9 live NASA RUL inference (blocked solely on manual placement of NASA C-MAPSS `.txt` files), and Phase 12 full frontend-to-ML/CRUD API wiring.
- **College Demonstration Readiness:** **Ready** for demonstrating the full-stack React + FastAPI + MySQL + Auth platform and the AI4I ML/Anomaly/SHAP pipelines; to also demonstrate live NASA C-MAPSS RUL training/inference, extract `CMAPSSData.zip` into `ml/datasets/raw/nasa_cmapss/` and run `python -m ml.src.train_rul_models`.
