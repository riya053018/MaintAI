# MaintAI Phase 7 — Anomaly Detection Verification Report

## Summary Checklist (12 Verification Items)

| # | Verification Item | Status | Verified Evidence |
| --- | --- | --- | --- |
| 1 | Trained Isolation Forest artifact exists & loads | **PASS** | `ml/models/anomaly_detection/isolation_forest.joblib` and `metadata.json` exist and load cleanly via `joblib.load()` (`IsolationForest`, `n_estimators=200`, `contamination=0.05`, `random_state=42`). |
| 2 | Saved preprocessing scaler is used correctly | **PASS** | Saved `Pipeline` steps are `['imputer', 'scaler', 'model']` (`SimpleImputer(strategy='median')`, `StandardScaler`, `IsolationForest`). `StandardScaler` means (`[300.0054, 310.0061, 1539.3569, 40.0034, 107.685]`) are applied consistently at inference without refitting. |
| 3 | Correct 5 sensor features used | **PASS** | Exact `ANOMALY_FEATURES`: `['Air temperature [K]', 'Process temperature [K]', 'Rotational speed [rpm]', 'Torque [Nm]', 'Tool wear [min]']`. |
| 4 | `Machine failure` & failure-type labels not used in training | **PASS** | `ml/src/train_anomaly_model.py` trains `final_pipeline.fit(X_train)` using only `ANOMALY_FEATURES`. `y_posthoc` (`Machine failure`) is used strictly for stratification and post-hoc evaluation metrics. |
| 5 | Prediction output mapped correctly (`1 = Normal`, `-1 = Anomaly`) | **PASS** | `ml/src/detect_anomaly.py`: `raw_pred = int(pipeline.predict(input_df)[0])`, `anomaly_detected = (raw_pred == -1)`, `status = "Anomalous" if anomaly_detected else "Normal"`. |
| 6 | Anomaly score direction interpreted consistently | **PASS** | Uses `decision_function(input_df)` where values `< 0` indicate `Anomalous` outliers and values `>= 0` indicate `Normal` inliers; documented in `metadata.json`, API `score_interpretation`, and UI. |
| 7 | Backend endpoint loads actual saved model | **PASS** | `POST /api/ml/detect-anomaly` in `backend/app/routes/ml_routes.py` calls `detect_sensor_anomaly(sensor_input)` from `ml/src/detect_anomaly.py`, which loads `isolation_forest.joblib`. |
| 8 | Frontend sends sensor values to backend | **PASS** | `frontend/src/pages/AnomalyDetection/AnomalyDetectionPage.jsx` submits inputs via `detectAnomalyMlApi()` (`POST /api/ml/detect-anomaly`). |
| 9 | Frontend displays actual API response | **PASS** | Renders `detectResult.anomaly_score`, `detectResult.status`, `detectResult.score_interpretation`, and refreshes MySQL `anomalies` when `saved_anomaly_id` is returned. |
| 10 | No hardcoded or random anomaly results | **PASS** | Verified dynamic `predict()` and `decision_function()` outputs across 5 real AI4I test records with exact agreement between direct model inference and API responses. |
| 11 | Anomaly history saved to MySQL | **PASS** | Tested `POST /api/ml/detect-anomaly` with `save_record=true` on a temporary machine (`id=3`) for an anomalous reading (`REC_4`): returned `saved_anomaly_id: 2`, verified via `GET /api/anomalies/2` (`HTTP 200`, `score=-0.0237`, `severity='high'`, `status='open'`), then cleaned up the temporary test machine. |
| 12 | Error handling & invalid input validation | **PASS** | Negative torque (`-10.0`) and missing required fields both returned `HTTP 422` from `POST /api/ml/detect-anomaly`; `validate_anomaly_input()` also rejects non-numeric, `NaN`, `inf`, and negative values. |

---

## 5 Actual Sensor Records from AI4I 2020 Held-Out Test Set (`X_test`)

All 5 records were taken directly from the `2,000`-row held-out `X_test` (`random_state=42`) and tested both directly through `ml/models/anomaly_detection/isolation_forest.joblib` and through live `POST /api/ml/detect-anomaly`:

| Record | AI4I Row (`Machine failure`) | Inputs (`Air [K]`, `Proc [K]`, `RPM`, `Torque [Nm]`, `Wear [min]`) | Direct `predict()` / `decision_function()` | Live API (`POST /api/ml/detect-anomaly`) | Match |
| --- | --- | --- | --- | --- | --- |
| **REC_1** | `2997` (`0`) | `300.5`, `309.8`, `1345.0`, `62.7`, `153.0` | `1` (`Normal`), `0.075` | `200`, `anomaly_detected: false`, `status: "Normal"`, `anomaly_score: 0.075` | Exact |
| **REC_2** | `4871` (`0`) | `303.7`, `312.4`, `1513.0`, `40.1`, `135.0` | `1` (`Normal`), `0.0929` | `200`, `anomaly_detected: false`, `status: "Normal"`, `anomaly_score: 0.0929` | Exact |
| **REC_3** | `3858` (`0`) | `302.5`, `311.4`, `1559.0`, `37.6`, `209.0` | `1` (`Normal`), `0.1046` | `200`, `anomaly_detected: false`, `status: "Normal"`, `anomaly_score: 0.1046` | Exact |
| **REC_4** | `951` (`0`) | `295.6`, `306.3`, `1509.0`, `35.8`, `60.0` | `-1` (`Anomalous`), `-0.0237` | `200`, `anomaly_detected: true`, `status: "Anomalous"`, `anomaly_score: -0.0237` | Exact |
| **REC_5** | `2421` (`0`) | `298.9`, `308.2`, `2384.0`, `15.0`, `19.0` | `-1` (`Anomalous`), `-0.0659` | `200`, `anomaly_detected: true`, `status: "Anomalous"`, `anomaly_score: -0.0659` | Exact |

*Observation:* `REC_1` has high torque (`62.7 Nm`) and moderate-high tool wear (`153.0 min`) yet is classified as `Normal` (`0.075`), whereas `REC_4` (low temperatures `295.6 K` / `306.3 K`) and `REC_5` (high speed `2384.0 rpm`, low torque `15.0 Nm`) are classified as `Anomalous` by the trained Isolation Forest.

---

## MySQL Persistence Test Result — **PASS**

- Created temporary machine (`machine_code="TMP-ANOM-VERIFY"`, `id=3`) via `POST /api/machines` (`201`).
- Sent `REC_4` (`Anomalous`) to `POST /api/ml/detect-anomaly` with `machine_id=3, save_record=True`:
  - Response (`200`): `{"anomaly_detected": true, "status": "Anomalous", "anomaly_score": -0.0237, "saved_anomaly_id": 2, ...}`
- Verified via `GET /api/anomalies/2` (`200`):
  - `{"id": 2, "machine_id": 3, "sensor_reading_id": null, "anomaly_score": -0.0237, "severity": "high", "description": "Isolation Forest flagged anomalous reading (score=-0.0237).", "status": "open"}`
- Cleaned up temporary machine `#3` (and cascaded anomaly `#2`) from MySQL afterward.

---

## Anomaly Detection UI Audit — **PASS** (with Notes)

Inspected `frontend/src/pages/AnomalyDetection/AnomalyDetectionPage.jsx`:
- **Working Buttons & Loading States:** `Detect Anomaly` button submits the form, shows `<Loader2>` spinner while `submitting`, and disables duplicate clicks. `ErrorState` provides a working `onRetry={loadData}` button. `LoadingState` renders while fetching machines and anomalies; `EmptyState` renders when MySQL has 0 anomalies.
- **Tables & Cards:** Displays 3 `StatCard`s (`Latest Anomaly Score`, `Recorded Anomalies`, `Open Anomalies`) and the MySQL `Anomaly History` table (`Machine ID`, `Score`, `Description`, `Severity`, `Status`, `Detected`).
- **Error Handling:** Displays `ErrorState` on initial load failure and inline error banner (`detectError`) on API failure.
- **Note on Temperature Units:** `AnomalyDetectionPage.jsx` labels inputs as `Air Temp (°C)` and `Process Temp (°C)` with Celsius defaults (`25.0`, `36.0`). `backend/app/routes/ml_routes.py` applies `_to_kelvin()` (`+ 273.15` when `< 150.0`), so both Celsius UI inputs and Kelvin API inputs (`>= 150.0`) map to Kelvin before reaching `detect_sensor_anomaly()`. Live Chrome DevTools DOM inspection was not run (remote debugging is not enabled locally).
