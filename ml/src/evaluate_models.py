"""Evaluation metrics, plots, and comparison reports for Phase 6 failure models."""

import json
from pathlib import Path
from typing import Any, Dict, List

import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd
import seaborn as sns
from sklearn.metrics import (
    accuracy_score,
    average_precision_score,
    classification_report,
    confusion_matrix,
    f1_score,
    precision_recall_curve,
    precision_score,
    recall_score,
    roc_auc_score,
    roc_curve,
)

from ml.src.model_utils import METRICS_DIR, PLOTS_DIR, REPORTS_DIR


def evaluate_classifier(
    name: str,
    pipeline: Any,
    X_test: pd.DataFrame,
    y_test: pd.Series,
    threshold: float = 0.50,
) -> Dict[str, Any]:
    """Compute binary classification metrics on the untouched test dataset."""
    y_prob = pipeline.predict_proba(X_test)[:, 1]
    y_pred = (y_prob >= threshold).astype(int)

    cm = confusion_matrix(y_test, y_pred)
    report = classification_report(y_test, y_pred, zero_division=0, output_dict=True)

    return {
        "model": name,
        "threshold": float(threshold),
        "accuracy": float(accuracy_score(y_test, y_pred)),
        "precision": float(precision_score(y_test, y_pred, zero_division=0)),
        "recall": float(recall_score(y_test, y_pred, zero_division=0)),
        "f1_score": float(f1_score(y_test, y_pred, zero_division=0)),
        "roc_auc": float(roc_auc_score(y_test, y_prob)),
        "pr_auc": float(average_precision_score(y_test, y_prob)),
        "confusion_matrix": cm.tolist(),
        "classification_report": report,
        "y_prob": y_prob,
        "y_pred": y_pred,
    }


def save_confusion_matrix_plot(
    model_name: str,
    cm: List[List[int]],
    output_path: Path,
) -> None:
    """Save a confusion matrix heatmap PNG for a single model."""
    fig, ax = plt.subplots(figsize=(5.5, 4.5))
    sns.heatmap(
        np.array(cm),
        annot=True,
        fmt="d",
        cmap="Blues",
        cbar=False,
        xticklabels=["No Failure (0)", "Failure (1)"],
        yticklabels=["No Failure (0)", "Failure (1)"],
        ax=ax,
    )
    ax.set_title(f"Confusion Matrix — {model_name}")
    ax.set_xlabel("Predicted Label")
    ax.set_ylabel("True Label")
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close(fig)


def save_roc_curves_plot(
    results: List[Dict[str, Any]],
    y_test: pd.Series,
    output_path: Path,
) -> None:
    """Save overlaid ROC curves comparing all models."""
    fig, ax = plt.subplots(figsize=(7, 5.5))
    for res in results:
        fpr, tpr, _ = roc_curve(y_test, res["y_prob"])
        ax.plot(fpr, tpr, linewidth=2, label=f"{res['model']} (AUC = {res['roc_auc']:.4f})")
    ax.plot([0, 1], [0, 1], "k--", linewidth=1, label="Random Baseline")
    ax.set_title("ROC Curve Comparison — AI4I 2020 Test Set")
    ax.set_xlabel("False Positive Rate")
    ax.set_ylabel("True Positive Rate (Recall)")
    ax.legend(loc="lower right")
    ax.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close(fig)


def save_pr_curves_plot(
    results: List[Dict[str, Any]],
    y_test: pd.Series,
    output_path: Path,
) -> None:
    """Save overlaid Precision-Recall curves comparing all models."""
    fig, ax = plt.subplots(figsize=(7, 5.5))
    baseline = float(y_test.mean())
    for res in results:
        precision_vals, recall_vals, _ = precision_recall_curve(y_test, res["y_prob"])
        ax.plot(
            recall_vals,
            precision_vals,
            linewidth=2,
            label=f"{res['model']} (PR-AUC = {res['pr_auc']:.4f})",
        )
    ax.axhline(baseline, color="gray", linestyle="--", linewidth=1, label=f"Positive Rate ({baseline:.3f})")
    ax.set_title("Precision-Recall Curve Comparison — AI4I 2020 Test Set")
    ax.set_xlabel("Recall")
    ax.set_ylabel("Precision")
    ax.legend(loc="lower left")
    ax.grid(alpha=0.3)
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close(fig)


def save_model_comparison_plot(
    comparison_df: pd.DataFrame,
    output_path: Path,
) -> None:
    """Save grouped bar chart comparing Precision, Recall, F1-score, ROC-AUC, and PR-AUC."""
    metrics_to_plot = ["Precision", "Recall", "F1-score", "ROC-AUC", "PR-AUC"]
    melted = comparison_df.melt(
        id_vars="Model",
        value_vars=metrics_to_plot,
        var_name="Metric",
        value_name="Score",
    )
    fig, ax = plt.subplots(figsize=(9, 5))
    sns.barplot(data=melted, x="Metric", y="Score", hue="Model", ax=ax)
    ax.set_ylim(0, 1.08)
    ax.set_title("Model Performance Comparison (Test Set)")
    ax.grid(axis="y", alpha=0.3)
    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close(fig)


def save_tree_feature_importance_plot(
    pipelines: Dict[str, Any],
    output_path: Path,
) -> None:
    """Plot feature importances for Random Forest and XGBoost."""
    tree_models = [
        (label, pipe)
        for label, pipe in pipelines.items()
        if hasattr(pipe.named_steps["classifier"], "feature_importances_")
    ]
    if not tree_models:
        return

    fig, axes = plt.subplots(1, len(tree_models), figsize=(6.5 * len(tree_models), 5))
    if len(tree_models) == 1:
        axes = [axes]

    for ax, (label, pipe) in zip(axes, tree_models):
        feature_names = pipe.named_steps["preprocessor"].get_feature_names_out()
        importances = pipe.named_steps["classifier"].feature_importances_
        order = np.argsort(importances)
        ax.barh(np.array(feature_names)[order], importances[order], color="#2563eb")
        ax.set_title(f"Feature Importance — {label}")
        ax.set_xlabel("Importance")

    plt.tight_layout()
    plt.savefig(output_path, dpi=150)
    plt.close(fig)


def export_evaluation_artifacts(
    results: List[Dict[str, Any]],
    pipelines: Dict[str, Any],
    y_test: pd.Series,
    best_model_name: str,
    selection_reason: str,
) -> pd.DataFrame:
    """Generate and save all Phase 6 metrics JSON/CSV, plots, and summary report."""
    METRICS_DIR.mkdir(parents=True, exist_ok=True)
    PLOTS_DIR.mkdir(parents=True, exist_ok=True)
    REPORTS_DIR.mkdir(parents=True, exist_ok=True)

    rows = []
    serializable_metrics = {}
    slug_map = {
        "Logistic Regression": "logistic_regression",
        "Random Forest": "random_forest",
        "XGBoost": "xgboost",
    }

    for res in results:
        rows.append(
            {
                "Model": res["model"],
                "Accuracy": round(res["accuracy"], 4),
                "Precision": round(res["precision"], 4),
                "Recall": round(res["recall"], 4),
                "F1-score": round(res["f1_score"], 4),
                "ROC-AUC": round(res["roc_auc"], 4),
                "PR-AUC": round(res["pr_auc"], 4),
            }
        )
        slug = slug_map.get(res["model"], res["model"].lower().replace(" ", "_"))
        save_confusion_matrix_plot(
            res["model"],
            res["confusion_matrix"],
            PLOTS_DIR / f"confusion_matrix_{slug}.png",
        )
        serializable_metrics[res["model"]] = {
            "threshold": res["threshold"],
            "accuracy": res["accuracy"],
            "precision": res["precision"],
            "recall": res["recall"],
            "f1_score": res["f1_score"],
            "roc_auc": res["roc_auc"],
            "pr_auc": res["pr_auc"],
            "confusion_matrix": res["confusion_matrix"],
            "classification_report": res["classification_report"],
        }

    comparison_df = pd.DataFrame(rows)
    comparison_df.to_csv(METRICS_DIR / "model_comparison.csv", index=False)

    with open(METRICS_DIR / "evaluation_metrics.json", "w", encoding="utf-8") as fh:
        json.dump(serializable_metrics, fh, indent=2)

    save_roc_curves_plot(results, y_test, PLOTS_DIR / "roc_curves_comparison.png")
    save_pr_curves_plot(results, y_test, PLOTS_DIR / "pr_curves_comparison.png")
    save_model_comparison_plot(comparison_df, PLOTS_DIR / "model_performance_comparison.png")
    save_tree_feature_importance_plot(pipelines, PLOTS_DIR / "tree_feature_importance.png")

    report_md = [
        "# Phase 6 — Machine Failure Prediction Evaluation Report\n",
        "## Model Comparison Table (Untouched 20% Test Set)\n",
        comparison_df.to_markdown(index=False),
        "\n\n## Best Model Selection\n",
        f"- **Selected Best Model:** {best_model_name}\n",
        f"- **Selection Rationale:** {selection_reason}\n",
    ]
    with open(REPORTS_DIR / "evaluation_summary.md", "w", encoding="utf-8") as fh:
        fh.write("\n".join(report_md))

    return comparison_df
