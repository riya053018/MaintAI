# MaintAI Failure Prediction & Explainable AI Verification Report

## 12-Point Final Verification Checklist

| # | Check | Status | Verified Evidence |
| --- | --- | --- | --- |
| 1 | Saved XGBoost model loaded from actual Phase 6 artifact | **PASS** | `ml/models/failure_prediction/best_model.joblib` has identical SHA-256 prefix (`e0954340c493d59b`) to `ml/models/failure_prediction/xgboost/model.joblib` and loads as `XGBClassifier` (`classes_ = [0, 1]`). |
| 2 | Failure Prediction & SHAP use exact same model and preprocessing pipeline | **PASS** | `ml/src/explain_failure.py` (`explain_single_prediction` and `generate_global_shap_outputs`) loads `load_best_model_and_metadata()` (`best_model.joblib`) and extracts `pipeline.named_steps["preprocessor"]` (`ColumnTransformer`) and `pipeline.named_steps["classifier"]` (`XGBClassifier`). |
| 3 | Displayed `0.06%` probability comes from actual `predict_proba()` | **PASS** | For the default input (`Type=L`, `298.2 K`, `308.7 K`, `1551 RPM`, `42.8 Nm`, `12 min`), `pipeline.predict_proba(sample_df)[0, 1] = 0.0006088054506108165`, rounded to `0.0006`, and rendered by `FailurePredictionPage.jsx` as `(result.failure_probability * 100).toFixed(2)%` = `0.06%`. |
| 4 | `0.75` threshold configured consistently and used for predicted class | **PASS** | `threshold = 0.75` is stored in `ml/models/failure_prediction/best_model_metadata.json`, read by `explain_single_prediction()` (`prediction = int(prob >= threshold)`), returned as `threshold_used: 0.75`, and displayed in `FailurePredictionPage.jsx`. |
| 5 | SHAP base value and feature contributions match model output in raw-margin space | **PASS** | `shap_base_value = 0.002016`; sum of all 8 SHAP values = `-7.405416`; `0.002016 + (-7.405416) = -7.4034`; `sigmoid(-7.4034) = 0.000609`, matching `predict_proba()[0, 1] = 0.0006088...`. |
| 6 | All encoded features (`cat__Type_L`, `cat__Type_M`, `cat__Type_H`) included in full SHAP calculation | **PASS** | `POST /api/ml/predict-failure` returns all 8 features (`num__Torque [Nm]`, `num__Tool wear [min]`, `num__Rotational speed [rpm]`, `num__Air temperature [K]`, `num__Process temperature [K]`, `cat__Type_M`, `cat__Type_L`, `cat__Type_H`), and `ExplainabilityPage.jsx` displays all 8. Note: `FailurePredictionPage.jsx` renders the top 5 (`feature_contributions.slice(0, 5)`) in its local summary card. |
| 7 | Global mean absolute SHAP values calculated from exactly 2,000 held-out test samples | **PASS** | `ml/outputs/phase10/metrics/global_shap_importance.json` reports `test_samples_evaluated: 2000`. Live recomputation of `np.mean(np.abs(shap_values), axis=0)` on `X_test` (`2000` rows from `split_dataset(df, test_size=0.2, random_state=42)`) matched all 8 saved `mean_abs_shap` values to 6 decimal places (`ALL_GLOBAL_SHAP_MATCH: True`). |
| 8 | 2,000 test samples were not used to train the model or select hyperparameters | **PASS** | `ml/src/train_failure_models.py` splits `8000` train / `2000` test rows (`split_dataset`), tunes thresholds strictly inside `X_train` (`X_subtrain`, `X_val`), fits the final pipeline only on `X_train`, and reserves `X_test` strictly for final evaluation and global SHAP. |
| 9 | Displayed feature importance table and chart use actual SHAP calculations | **PASS** | `ExplainabilityPage.jsx` fetches `getGlobalShapApi()` -> `GET /api/ml/explainability/global`, serving `global_shap_importance.json` directly into both the Recharts `BarChart` and the Global SHAP Feature Table. |
| 10 | Full trace: Frontend -> Axios -> FastAPI -> preprocessing -> model -> SHAP -> response rendering | **PARTIAL** | End-to-end code path and live FastAPI endpoints (`POST /api/ml/predict-failure` -> `200`, `GET /api/ml/explainability/global` -> `200`) and Vite production build (`npm run build`, `0` errors) are verified. Live browser DOM inspection via Chrome DevTools was not run because Chrome remote debugging is not enabled locally. |
| 11 | Direct saved-model test vs live API test comparison | **PASS** | Direct `best_model.joblib`: `0.0006088...` (`0.06%`), pred `0`. Live `POST /api/ml/predict-failure`: `0.0006` (`0.06%`), pred `0`, threshold `0.75`. Exact match (plus Tests B & C below). |
| 12 | Kelvin values used consistently during training and inference | **PASS** | Training `StandardScaler` means (`300.00545` K, `310.0060625` K), `ml/src/explain_failure.py`, `backend/app/schemas/ml_schema.py`, `backend/app/routes/ml_routes.py`, and `FailurePredictionPage.jsx` all use Kelvin directly without Celsius conversion. |

---

## Global SHAP Verification (`2,000` Held-Out Test Samples) — **PASS**

Verified via live recomputation against `ml/outputs/phase10/metrics/global_shap_importance.json` and `GET /api/ml/explainability/global` (`HTTP 200`):

| Feature | Saved `mean_abs_shap` | Recomputed `mean_abs_shap` | Match |
| --- | ---: | ---: | --- |
| `num__Torque [Nm]` | `2.084336` | `2.084336` | Exact |
| `num__Tool wear [min]` | `1.906274` | `1.906274` | Exact |
| `num__Rotational speed [rpm]` | `1.27765` | `1.27765` | Exact |
| `num__Air temperature [K]` | `0.903212` | `0.903212` | Exact |
| `num__Process temperature [K]` | `0.509812` | `0.509812` | Exact |
| `cat__Type_L` | `0.069778` | `0.069778` | Exact |
| `cat__Type_M` | `0.068984` | `0.068984` | Exact |
| `cat__Type_H` | `0.022772` | `0.022772` | Exact |

---

## Direct Model vs Live API Test Results (Tests A, B, C) — **PASS**

### Test A (Default UI Input)
- **Inputs:** `Type = L`, `Air temperature [K] = 298.2`, `Process temperature [K] = 308.7`, `Rotational speed [rpm] = 1551`, `Torque [Nm] = 42.8`, `Tool wear [min] = 12`
- **Direct Model (`best_model.joblib`):** `0.0006088054506108165` (`0.06%`), predicted class `0`
- **Live API (`POST /api/ml/predict-failure`):** `0.0006` (`0.06%`), predicted class `0`, `risk_level: "Low"`, `threshold_used: 0.75`
- **SHAP (`log-odds (raw margin)`):** `shap_base_value = 0.002016`, `sum(shap_values) = -7.405416`, `margin = -7.4034`, `sigmoid(margin) = 0.000609`
- **All 8 Returned Features:** `num__Torque [Nm]` (`-2.882377`), `num__Tool wear [min]` (`-1.923644`), `num__Rotational speed [rpm]` (`-1.39662`), `num__Air temperature [K]` (`-0.886623`), `num__Process temperature [K]` (`-0.31279`), `cat__Type_M` (`-0.009443`), `cat__Type_L` (`0.0076`), `cat__Type_H` (`-0.00152`)

### Test B
- **Inputs:** `Type = M`, `Air temperature [K] = 300.8`, `Process temperature [K] = 311.6`, `Rotational speed [rpm] = 1050`, `Torque [Nm] = 62.4`, `Tool wear [min] = 235`
- **Direct Model vs Live API:** `0.9951` vs `0.9951` (`99.51%`), predicted class `1`, `risk_level: "High"`, `threshold_used: 0.75`, `sigmoid = 0.995139`

### Test C
- **Inputs:** `Type = H`, `Air temperature [K] = 301.2`, `Process temperature [K] = 312.0`, `Rotational speed [rpm] = 980`, `Torque [Nm] = 67.5`, `Tool wear [min] = 245`
- **Direct Model vs Live API:** `0.9835` vs `0.9835` (`98.35%`), predicted class `1`, `risk_level: "High"`, `threshold_used: 0.75`, `sigmoid = 0.983469`

---

## Remaining Limitations

- **Live Browser DOM Check (`PARTIAL` on Check 10):** Automated Chrome DevTools DOM inspection was not run because Chrome remote debugging is not enabled locally.
- **Dataset Scope:** The model is trained on the synthetic UCI AI4I 2020 dataset (`8,000` train / `2,000` test rows).
