"""Train and evaluate Phase 8 RUL models (Random Forest Regressor & LSTM) on NASA C-MAPSS."""

import json
from pathlib import Path
from typing import Any, Dict, List

import joblib
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from ml.src.rul_data import (
    add_training_rul_labels,
    create_engine_sequences,
    create_test_final_sequences,
    get_test_last_cycle_targets,
    load_cmapss_subset,
    select_informative_features,
    split_engines_train_val,
)

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ML_ROOT = PROJECT_ROOT / "ml"

RUL_MODELS_DIR = ML_ROOT / "models" / "rul_prediction"
RF_RUL_DIR = RUL_MODELS_DIR / "random_forest"
LSTM_RUL_DIR = RUL_MODELS_DIR / "lstm"

PHASE8_DIR = ML_ROOT / "outputs" / "phase8"
PHASE8_PLOTS_DIR = PHASE8_DIR / "plots"
PHASE8_METRICS_DIR = PHASE8_DIR / "metrics"
PHASE8_REPORTS_DIR = PHASE8_DIR / "reports"

RANDOM_STATE = 42


def nasa_scoring_function(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    """Compute NASA C-MAPSS asymmetric scoring function (lower is better).

    Late predictions (d = y_pred - y_true >= 0) are penalized more heavily than early ones.
    """
    diff = y_pred - y_true
    scores = np.where(diff < 0, np.exp(-diff / 13.0) - 1.0, np.exp(diff / 10.0) - 1.0)
    return float(np.sum(scores))


def compute_regression_metrics(y_true: np.ndarray, y_pred: np.ndarray) -> Dict[str, float]:
    """Compute MAE, RMSE, R2, and NASA score."""
    mae = float(mean_absolute_error(y_true, y_pred))
    rmse = float(np.sqrt(mean_squared_error(y_true, y_pred)))
    r2 = float(r2_score(y_true, y_pred))
    nasa = nasa_scoring_function(y_true, y_pred)
    return {"mae": mae, "rmse": rmse, "r2": r2, "nasa_score": nasa}


def train_and_evaluate_rul(
    subset: str = "FD001",
    rul_cap: int = 125,
    seq_length: int = 30,
) -> Dict[str, Any]:
    """Train Random Forest and LSTM RUL regressors and evaluate on the official test set."""
    import tensorflow as tf
    from tensorflow.keras import callbacks, layers, models, optimizers

    tf.random.set_seed(RANDOM_STATE)
    np.random.seed(RANDOM_STATE)

    for d in [RF_RUL_DIR, LSTM_RUL_DIR, PHASE8_PLOTS_DIR, PHASE8_METRICS_DIR, PHASE8_REPORTS_DIR]:
        d.mkdir(parents=True, exist_ok=True)

    train_raw, test_raw, rul_series = load_cmapss_subset(subset=subset)
    train_labeled = add_training_rul_labels(train_raw, rul_cap=rul_cap)
    test_targets_df = get_test_last_cycle_targets(test_raw, rul_series, rul_cap=rul_cap)
    y_test = test_targets_df["RUL"].to_numpy(dtype=np.float32)

    # Engine-wise train/validation split (zero engine overlap)
    tr_df, val_df = split_engines_train_val(train_labeled, val_size=0.2, random_state=RANDOM_STATE)
    feature_cols = select_informative_features(tr_df)

    # --- Model 1: Random Forest Regressor (tabular cycle-level features + time_in_cycles) ---
    rf_features = ["time_in_cycles"] + feature_cols
    X_tr_rf, y_tr_rf = tr_df[rf_features], tr_df["RUL"].to_numpy()
    X_val_rf, y_val_rf = val_df[rf_features], val_df["RUL"].to_numpy()
    X_test_rf = test_targets_df[rf_features]

    rf_candidates = [
        {"n_estimators": 150, "max_depth": 12, "min_samples_leaf": 3},
        {"n_estimators": 200, "max_depth": 16, "min_samples_leaf": 2},
    ]
    best_rf_cfg = rf_candidates[0]
    best_rf_val_rmse = float("inf")
    for cfg in rf_candidates:
        cand = Pipeline([("scaler", StandardScaler()), ("rf", RandomForestRegressor(**cfg, random_state=RANDOM_STATE, n_jobs=-1))])
        cand.fit(X_tr_rf, y_tr_rf)
        val_pred = np.clip(cand.predict(X_val_rf), 0, None)
        val_rmse = float(np.sqrt(mean_squared_error(y_val_rf, val_pred)))
        if val_rmse < best_rf_val_rmse:
            best_rf_val_rmse = val_rmse
            best_rf_cfg = cfg

    # Fit final RF on full training engines
    rf_pipeline = Pipeline([("scaler", StandardScaler()), ("rf", RandomForestRegressor(**best_rf_cfg, random_state=RANDOM_STATE, n_jobs=-1))])
    rf_pipeline.fit(train_labeled[rf_features], train_labeled["RUL"].to_numpy())
    rf_test_pred = np.clip(rf_pipeline.predict(X_test_rf), 0, None)
    rf_metrics = compute_regression_metrics(y_test, rf_test_pred)

    joblib.dump(rf_pipeline, RF_RUL_DIR / "model.joblib")
    with open(RF_RUL_DIR / "metadata.json", "w", encoding="utf-8") as fh:
        json.dump(
            {
                "model_name": "Random Forest Regressor",
                "dataset": f"NASA C-MAPSS {subset}",
                "rul_cap": rul_cap,
                "feature_columns": rf_features,
                "best_params": best_rf_cfg,
                "test_metrics": rf_metrics,
            },
            fh,
            indent=2,
        )

    # --- Model 2: LSTM Neural Network (sequential windows per engine) ---
    lstm_scaler = StandardScaler()
    tr_scaled = tr_df.copy()
    val_scaled = val_df.copy()
    test_scaled = test_raw.copy()

    tr_scaled[feature_cols] = lstm_scaler.fit_transform(tr_df[feature_cols])
    val_scaled[feature_cols] = lstm_scaler.transform(val_df[feature_cols])
    test_scaled[feature_cols] = lstm_scaler.transform(test_raw[feature_cols])

    X_tr_seq, y_tr_seq = create_engine_sequences(tr_scaled, feature_cols, seq_length=seq_length)
    X_val_seq, y_val_seq = create_engine_sequences(val_scaled, feature_cols, seq_length=seq_length)
    X_test_seq = create_test_final_sequences(test_scaled, feature_cols, seq_length=seq_length)

    lstm_model = models.Sequential(
        [
            layers.Input(shape=(seq_length, len(feature_cols))),
            layers.LSTM(64, return_sequences=True),
            layers.Dropout(0.2),
            layers.LSTM(32),
            layers.Dropout(0.2),
            layers.Dense(16, activation="relu"),
            layers.Dense(1),
        ]
    )
    lstm_model.compile(optimizer=optimizers.Adam(learning_rate=1e-3), loss="mse", metrics=["mae"])
    early_stop = callbacks.EarlyStopping(monitor="val_loss", patience=5, restore_best_weights=True)

    history = lstm_model.fit(
        X_tr_seq,
        y_tr_seq,
        validation_data=(X_val_seq, y_val_seq),
        epochs=30,
        batch_size=64,
        callbacks=[early_stop],
        verbose=1,
    )

    lstm_test_pred = np.clip(lstm_model.predict(X_test_seq, verbose=0).flatten(), 0, None)
    lstm_metrics = compute_regression_metrics(y_test, lstm_test_pred)

    lstm_model.save(LSTM_RUL_DIR / "model.keras")
    joblib.dump(lstm_scaler, LSTM_RUL_DIR / "scaler.joblib")
    with open(LSTM_RUL_DIR / "metadata.json", "w", encoding="utf-8") as fh:
        json.dump(
            {
                "model_name": "LSTM",
                "dataset": f"NASA C-MAPSS {subset}",
                "rul_cap": rul_cap,
                "seq_length": seq_length,
                "feature_columns": feature_cols,
                "epochs_trained": len(history.history["loss"]),
                "test_metrics": lstm_metrics,
            },
            fh,
            indent=2,
        )

    best_rul_model = "LSTM" if lstm_metrics["rmse"] <= rf_metrics["rmse"] else "Random Forest Regressor"

    comparison_df = pd.DataFrame(
        [
            {"Model": "Random Forest Regressor", **{k.upper(): round(v, 4) for k, v in rf_metrics.items()}},
            {"Model": "LSTM", **{k.upper(): round(v, 4) for k, v in lstm_metrics.items()}},
        ]
    )
    comparison_df.to_csv(PHASE8_METRICS_DIR / f"rul_comparison_{subset}.csv", index=False)

    summary_payload = {
        "subset": subset,
        "rul_cap": rul_cap,
        "seq_length": seq_length,
        "train_engines": int(tr_df["unit_number"].nunique()),
        "val_engines": int(val_df["unit_number"].nunique()),
        "test_engines": int(test_targets_df["unit_number"].nunique()),
        "best_model": best_rul_model,
        "random_forest": rf_metrics,
        "lstm": lstm_metrics,
    }
    with open(PHASE8_METRICS_DIR / f"rul_metrics_{subset}.json", "w", encoding="utf-8") as fh:
        json.dump(summary_payload, fh, indent=2)

    _generate_phase8_plots(y_test, rf_test_pred, lstm_test_pred, comparison_df, subset)
    return summary_payload


def _generate_phase8_plots(
    y_test: np.ndarray,
    rf_pred: np.ndarray,
    lstm_pred: np.ndarray,
    comparison_df: pd.DataFrame,
    subset: str,
) -> None:
    # 1. Actual vs Predicted Scatter
    fig, axes = plt.subplots(1, 2, figsize=(11, 5))
    for ax, pred, name in [(axes[0], rf_pred, "Random Forest"), (axes[1], lstm_pred, "LSTM")]:
        ax.scatter(y_test, pred, alpha=0.7, color="#2563eb")
        lim = max(float(y_test.max()), float(pred.max())) + 5
        ax.plot([0, lim], [0, lim], "r--", linewidth=1)
        ax.set_title(f"Actual vs Predicted RUL — {name} ({subset})")
        ax.set_xlabel("Actual RUL (cycles)")
        ax.set_ylabel("Predicted RUL (cycles)")
    plt.tight_layout()
    plt.savefig(PHASE8_PLOTS_DIR / f"actual_vs_predicted_{subset}.png", dpi=150)
    plt.close(fig)

    # 2. Error Distribution
    fig, ax = plt.subplots(figsize=(7, 4.5))
    sns.histplot(rf_pred - y_test, kde=True, label="Random Forest", color="#f59e0b", alpha=0.5, ax=ax)
    sns.histplot(lstm_pred - y_test, kde=True, label="LSTM", color="#2563eb", alpha=0.5, ax=ax)
    ax.axvline(0, color="black", linestyle="--")
    ax.set_title(f"RUL Prediction Error Distribution ({subset})")
    ax.set_xlabel("Prediction Error (Predicted - Actual cycles)")
    ax.legend()
    plt.tight_layout()
    plt.savefig(PHASE8_PLOTS_DIR / f"error_distribution_{subset}.png", dpi=150)
    plt.close(fig)

    # 3. Model Comparison Bar Chart
    fig, ax = plt.subplots(figsize=(7, 4.5))
    melted = comparison_df.melt(id_vars="Model", value_vars=["MAE", "RMSE"], var_name="Metric", value_name="Cycles")
    sns.barplot(data=melted, x="Metric", y="Cycles", hue="Model", ax=ax)
    ax.set_title(f"Random Forest vs LSTM Error Comparison ({subset})")
    plt.tight_layout()
    plt.savefig(PHASE8_PLOTS_DIR / f"rf_vs_lstm_comparison_{subset}.png", dpi=150)
    plt.close(fig)


if __name__ == "__main__":
    train_and_evaluate_rul()
