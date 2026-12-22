"""Train, evaluate, and persist Phase 7 Isolation Forest anomaly detection pipeline."""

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
from sklearn.ensemble import IsolationForest
from sklearn.impute import SimpleImputer
from sklearn.metrics import (
    average_precision_score,
    confusion_matrix,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import StandardScaler

from ml.preprocessing.load_data import load_ai4i_data

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ML_ROOT = PROJECT_ROOT / "ml"

ANOMALY_MODEL_DIR = ML_ROOT / "models" / "anomaly_detection"
ANOMALY_MODEL_PATH = ANOMALY_MODEL_DIR / "isolation_forest.joblib"
ANOMALY_METADATA_PATH = ANOMALY_MODEL_DIR / "metadata.json"

PHASE7_DIR = ML_ROOT / "outputs" / "phase7"
PHASE7_PLOTS_DIR = PHASE7_DIR / "plots"
PHASE7_METRICS_DIR = PHASE7_DIR / "metrics"
PHASE7_REPORTS_DIR = PHASE7_DIR / "reports"

ANOMALY_FEATURES: List[str] = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]
RANDOM_STATE = 42


def build_isolation_forest_pipeline(
    contamination: float = 0.035,
    n_estimators: int = 200,
    max_samples: str | int = "auto",
    random_state: int = RANDOM_STATE,
) -> Pipeline:
    """Create an unfitted preprocessing + Isolation Forest pipeline."""
    return Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            (
                "model",
                IsolationForest(
                    n_estimators=n_estimators,
                    contamination=contamination,
                    max_samples=max_samples,
                    random_state=random_state,
                    n_jobs=-1,
                ),
            ),
        ]
    )


def train_and_evaluate_anomaly_detector() -> Dict[str, Any]:
    """Train Isolation Forest unsupervised on AI4I sensors and run post-hoc analysis."""
    for d in [ANOMALY_MODEL_DIR, PHASE7_PLOTS_DIR, PHASE7_METRICS_DIR, PHASE7_REPORTS_DIR]:
        d.mkdir(parents=True, exist_ok=True)

    df = load_ai4i_data(verbose=False)
    X = df[ANOMALY_FEATURES].copy()
    y_posthoc = df["Machine failure"].astype(int).copy()

    # 80:20 split; y_posthoc is used ONLY for stratification & post-hoc comparison, NEVER training
    X_train, X_test, y_train_posthoc, y_test_posthoc = train_test_split(
        X, y_posthoc, test_size=0.2, stratify=y_posthoc, random_state=RANDOM_STATE
    )

    # Compare contamination settings on an internal validation split inside X_train
    X_subtrain, X_val, _, y_val_posthoc = train_test_split(
        X_train,
        y_train_posthoc,
        test_size=0.2,
        stratify=y_train_posthoc,
        random_state=RANDOM_STATE,
    )

    contamination_candidates = [0.02, 0.035, 0.05]
    contamination_results = []
    for contam in contamination_candidates:
        pipe = build_isolation_forest_pipeline(contamination=contam)
        pipe.fit(X_subtrain)
        val_raw = pipe.predict(X_val)
        val_anom = np.where(val_raw == -1, 1, 0)
        val_scores = -pipe.decision_function(X_val)
        contamination_results.append(
            {
                "contamination": contam,
                "val_anomaly_rate": float(val_anom.mean()),
                "posthoc_f1": float(f1_score(y_val_posthoc, val_anom, zero_division=0)),
                "posthoc_recall": float(recall_score(y_val_posthoc, val_anom, zero_division=0)),
                "posthoc_precision": float(precision_score(y_val_posthoc, val_anom, zero_division=0)),
                "posthoc_pr_auc": float(average_precision_score(y_val_posthoc, val_scores)),
            }
        )

    best_cfg = max(contamination_results, key=lambda r: r["posthoc_f1"])
    selected_contamination = best_cfg["contamination"]

    # Fit final unsupervised pipeline on full X_train (labels never passed to fit)
    final_pipeline = build_isolation_forest_pipeline(contamination=selected_contamination)
    final_pipeline.fit(X_train)

    # Predict on untouched X_test: -1 -> 1 (Anomalous), 1 -> 0 (Normal)
    raw_preds = final_pipeline.predict(X_test)
    anom_preds = np.where(raw_preds == -1, 1, 0)
    decision_scores = final_pipeline.decision_function(X_test)
    outlier_strength = -decision_scores  # Higher = stronger anomaly for ROC/PR-AUC

    normal_count = int((anom_preds == 0).sum())
    anomalous_count = int((anom_preds == 1).sum())
    anomaly_pct = float((anomalous_count / len(anom_preds)) * 100.0)

    # Post-hoc comparison against Machine failure label (imperfect proxy)
    cm = confusion_matrix(y_test_posthoc, anom_preds).tolist()
    metrics = {
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "selected_contamination": selected_contamination,
        "contamination_comparison": contamination_results,
        "normal_count": normal_count,
        "anomalous_count": anomalous_count,
        "anomaly_percentage": round(anomaly_pct, 2),
        "posthoc_comparison_against_machine_failure": {
            "note": (
                "Post-hoc analysis only: Isolation Forest was trained without labels. "
                "Machine failure is an imperfect proxy for abnormal sensor behavior."
            ),
            "confusion_matrix": cm,
            "precision": float(precision_score(y_test_posthoc, anom_preds, zero_division=0)),
            "recall": float(recall_score(y_test_posthoc, anom_preds, zero_division=0)),
            "f1_score": float(f1_score(y_test_posthoc, anom_preds, zero_division=0)),
            "roc_auc": float(roc_auc_score(y_test_posthoc, outlier_strength)),
            "pr_auc": float(average_precision_score(y_test_posthoc, outlier_strength)),
        },
    }

    with open(PHASE7_METRICS_DIR / "anomaly_metrics.json", "w", encoding="utf-8") as fh:
        json.dump(metrics, fh, indent=2)

    # Save visualizations
    _generate_phase7_plots(X_test, anom_preds, decision_scores, cm)

    # Save report
    posthoc = metrics["posthoc_comparison_against_machine_failure"]
    report_lines = [
        "# Phase 7 — Isolation Forest Anomaly Detection Report\n",
        f"- **Dataset:** UCI AI4I 2020 (`{len(X_train)}` train rows, `{len(X_test)}` test rows)",
        f"- **Features Used:** {', '.join(ANOMALY_FEATURES)}",
        f"- **Selected Contamination:** `{selected_contamination}`",
        f"- **Test Predictions:** `{normal_count}` Normal (0), `{anomalous_count}` Anomalous (1) (`{anomaly_pct:.2f}%`)\n",
        "## Post-Hoc Comparison Against Machine Failure Label",
        "> **Disclaimer:** Machine failure labels were NOT used during training. An anomaly can occur without failure, and failure can occur without a strong anomaly score.\n",
        f"- **Precision:** {posthoc['precision']:.4f}",
        f"- **Recall:** {posthoc['recall']:.4f}",
        f"- **F1-score:** {posthoc['f1_score']:.4f}",
        f"- **ROC-AUC:** {posthoc['roc_auc']:.4f}",
        f"- **PR-AUC:** {posthoc['pr_auc']:.4f}",
    ]
    with open(PHASE7_REPORTS_DIR / "anomaly_summary.md", "w", encoding="utf-8") as fh:
        fh.write("\n".join(report_lines))

    # Save model pipeline & metadata
    joblib.dump(final_pipeline, ANOMALY_MODEL_PATH)
    metadata = {
        "model_name": "Isolation Forest",
        "feature_columns": ANOMALY_FEATURES,
        "contamination": selected_contamination,
        "n_estimators": 200,
        "random_state": RANDOM_STATE,
        "score_convention": "decision_function: < 0 indicates Anomalous (1), >= 0 indicates Normal (0)",
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "metrics": metrics,
    }
    with open(ANOMALY_METADATA_PATH, "w", encoding="utf-8") as fh:
        json.dump(metadata, fh, indent=2)

    print(
        f"Phase 7 Isolation Forest trained | contamination={selected_contamination} | "
        f"test anomalies={anomalous_count}/{len(X_test)} ({anomaly_pct:.2f}%)"
    )
    return metrics


def _generate_phase7_plots(
    X_test: pd.DataFrame,
    anom_preds: np.ndarray,
    decision_scores: np.ndarray,
    cm: List[List[int]],
) -> None:
    plot_df = X_test.copy()
    plot_df["Status"] = np.where(anom_preds == 1, "Anomalous", "Normal")
    plot_df["Anomaly Score"] = decision_scores

    # 1. Normal vs Anomalous count
    fig, ax = plt.subplots(figsize=(5.5, 4))
    sns.countplot(data=plot_df, x="Status", hue="Status", palette={"Normal": "#10b981", "Anomalous": "#ef4444"}, legend=False, ax=ax)
    ax.set_title("Normal vs Anomalous Readings (Test Set)")
    plt.tight_layout()
    plt.savefig(PHASE7_PLOTS_DIR / "normal_vs_anomalous_distribution.png", dpi=150)
    plt.close(fig)

    # 2. Anomaly score distribution
    fig, ax = plt.subplots(figsize=(7, 4.5))
    sns.histplot(data=plot_df, x="Anomaly Score", hue="Status", bins=40, kde=True, palette={"Normal": "#10b981", "Anomalous": "#ef4444"}, ax=ax)
    ax.axvline(0.0, color="black", linestyle="--", linewidth=1, label="Decision Boundary (0.0)")
    ax.set_title("Isolation Forest Decision Function Score Distribution")
    ax.legend()
    plt.tight_layout()
    plt.savefig(PHASE7_PLOTS_DIR / "anomaly_score_distribution.png", dpi=150)
    plt.close(fig)

    # 3. Sensor feature distributions
    fig, axes = plt.subplots(2, 3, figsize=(13, 7))
    for idx, col in enumerate(ANOMALY_FEATURES):
        r, c = divmod(idx, 3)
        sns.kdeplot(data=plot_df, x=col, hue="Status", common_norm=False, palette={"Normal": "#2563eb", "Anomalous": "#ef4444"}, ax=axes[r][c])
        axes[r][c].set_title(col)
    axes[1][2].axis("off")
    plt.suptitle("Sensor Feature Distributions: Normal vs Anomalous", y=1.01)
    plt.tight_layout()
    plt.savefig(PHASE7_PLOTS_DIR / "sensor_distributions_by_anomaly.png", dpi=150)
    plt.close(fig)

    # 4. Sensor scatter plot highlighting anomalies
    fig, ax = plt.subplots(figsize=(7, 5))
    sns.scatterplot(
        data=plot_df,
        x="Rotational speed [rpm]",
        y="Torque [Nm]",
        hue="Status",
        palette={"Normal": "#64748b", "Anomalous": "#ef4444"},
        alpha=0.7,
        ax=ax,
    )
    ax.set_title("Torque vs Rotational Speed — Detected Anomalies")
    plt.tight_layout()
    plt.savefig(PHASE7_PLOTS_DIR / "sensor_scatter_anomalies.png", dpi=150)
    plt.close(fig)

    # 5. Post-hoc confusion matrix
    fig, ax = plt.subplots(figsize=(5.5, 4.5))
    sns.heatmap(
        np.array(cm),
        annot=True,
        fmt="d",
        cmap="Oranges",
        cbar=False,
        xticklabels=["Pred Normal (0)", "Pred Anomaly (1)"],
        yticklabels=["No Failure (0)", "Failure (1)"],
        ax=ax,
    )
    ax.set_title("Post-Hoc Comparison: Anomalies vs Machine Failure")
    plt.tight_layout()
    plt.savefig(PHASE7_PLOTS_DIR / "posthoc_confusion_matrix.png", dpi=150)
    plt.close(fig)


if __name__ == "__main__":
    train_and_evaluate_anomaly_detector()
