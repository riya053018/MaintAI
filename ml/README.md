# MaintAI Machine Learning Workspace

This directory houses all datasets, exploratory notebooks, preprocessing pipelines, training scripts, evaluation outputs, and saved model artifacts for **MaintAI**.

---

## Phase 6 — Machine Failure Prediction (UCI AI4I 2020)

- **Task:** Binary classification (`Machine failure`: `0` vs `1`) using `Type`, `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, `Tool wear [min]`.
- **Selected Best Model:** **XGBoost** (`PR-AUC = 0.8140`, `F1-score = 0.7376`, `Recall = 0.7647`, `Precision = 0.7123` on untouched 2,000-row test set at validation-tuned threshold `0.75`).
- **Artifacts:** `ml/models/failure_prediction/best_model.joblib`, `ml/outputs/phase6/`
- **Run:** `python -m ml.src.train_failure_models` and `python -m ml.src.predict_failure`

---

## Phase 7 — Anomaly Detection (Isolation Forest on AI4I 2020)

- **What Anomaly Detection Does:** Identifies unusual sensor operating patterns unsupervised without using failure labels during training.
- **How Isolation Forest Works:** Randomly partitions feature space with isolation trees; outlier readings require fewer splits (shorter path lengths) and receive negative `decision_function` scores (`< 0` = `Anomalous (1)`, `>= 0` = `Normal (0)`).
- **Features Used:** `Air temperature [K]`, `Process temperature [K]`, `Rotational speed [rpm]`, `Torque [Nm]`, `Tool wear [min]` (`8,000` train / `2,000` test).
- **Contamination Setting:** `0.05` (selected from `[0.02, 0.035, 0.05]` via validation split inside `X_train`), yielding `101` anomalous (`5.05%`) and `1,899` normal test records.
- **Artifacts:** `ml/models/anomaly_detection/isolation_forest.joblib`, `ml/outputs/phase7/`
- **Run:** `python -m ml.src.train_anomaly_model`, `python -m ml.src.detect_anomaly`, `ml/notebooks/phase7_anomaly_detection.ipynb`

---

## Phase 8 — Remaining Useful Life (RUL) Prediction (NASA C-MAPSS)

- **What RUL Means:** Remaining Useful Life estimates how many operating cycles remain before an engine reaches its defined end-of-life condition (regression task).
- **Why AI4I and NASA C-MAPSS Are Separate:** AI4I 2020 models instantaneous machining failure on single snapshots, whereas NASA C-MAPSS models run-to-failure turbofan engine degradation trajectories over time (`FD001`–`FD004`).
- **Why Engine-Wise Splitting Matters:** Splitting by `unit_number` ensures validation engines are completely unseen during training, preventing temporal data leakage.
- **Algorithms & Configuration:**
  - **Random Forest Regressor** (tabular cycle + informative sensor features) → `ml/models/rul_prediction/random_forest/`
  - **LSTM Neural Network** (TensorFlow/Keras, `seq_length=30`, `RUL_CAP=125`, `EarlyStopping`) → `ml/models/rul_prediction/lstm/`
- **Evaluation Metrics:** `MAE`, `RMSE`, `R²`, and the **NASA asymmetric scoring function** (penalizes late predictions more heavily than early ones).
- **Dataset Placement:** Place `train_FD001.txt`, `test_FD001.txt`, `RUL_FD001.txt` (and optionally `FD002`–`FD004`) inside `ml/datasets/raw/nasa_cmapss/`.
- **Run:** `python -m ml.src.train_rul_models` and `ml/notebooks/phase8_rul_prediction.ipynb`
- **Dataset Limitation:** NASA C-MAPSS simulates commercial turbofan engine degradation; RUL estimates from this dataset must **not** be interpreted directly as real-world industrial factory machine lifetimes.

---

## Phase 9 — Production LSTM RUL Inference Architecture

Phase 9 provides a modular, production-ready inference package under `ml/inference/` without modifying the Phase 8 weights or connecting to FastAPI yet.

### Architecture (`ml/inference/`)

- `config.py`: Artifact paths, required C-MAPSS input schema (`engine_id`, `time_in_cycles`, `operational_setting_1..3`, `sensor_1..21`), and file/console logging (`ml/outputs/phase9/logs/rul_inference.log`).
- `model_loader.py`: Version-aware cached loader (`load_rul_artifacts`) that validates `model.keras`, `scaler.joblib`, `metadata.json`, feature count, and Keras input shape.
- `input_validator.py`: Strict validation for required fields, finite numeric types, single engine ID, duplicate cycles, and chronological cycle ordering.
- `preprocessing.py`: Inference-only `StandardScaler.transform` preserving exact Phase 8 feature order (never refits).
- `sequence_builder.py`: Sorts by `time_in_cycles`, selects latest `seq_length` cycles, left-pads short histories with the earliest reading, and returns `(1, seq_length, num_features)`.
- `rul_predictor.py`: `RULPredictor` class providing `predict_single()` and `predict_batch()` (independent per-engine validation and error isolation), ensuring non-negative RUL in operating cycles.

### How to Run Phase 9 (Windows PowerShell)

```powershell
# Run Phase 9 inference tests
python -m pytest ml/tests/test_rul_inference.py -v

# Run Phase 9 demonstration script (requires Phase 8 trained artifacts & NASA FD001 test data)
python -m ml.src.demo_rul_inference
```
