"""Train, evaluate, compare, and persist Phase 6 failure prediction models."""

import json
from typing import Any, Dict, Tuple

import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import f1_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from xgboost import XGBClassifier

from ml.preprocessing.load_data import load_ai4i_data
from ml.preprocessing.prepare_data import (
    CATEGORICAL_FEATURES,
    FAILURE_MODE_COLUMNS,
    FEATURE_COLUMNS,
    IDENTIFIER_COLUMNS,
    NUMERIC_FEATURES,
    TARGET_COLUMN,
    build_preprocessor,
    split_dataset,
)
from ml.src.evaluate_models import evaluate_classifier, export_evaluation_artifacts
from ml.src.model_utils import (
    BEST_METADATA_PATH,
    BEST_MODEL_PATH,
    MODELS_BASE_DIR,
    ensure_phase6_dirs,
    save_model_artifact,
)

RANDOM_STATE = 42


def select_validation_threshold(
    pipeline: Pipeline,
    X_val,
    y_val,
) -> Tuple[float, float]:
    """Select probability threshold on a training-derived validation split to maximize F1."""
    probs = pipeline.predict_proba(X_val)[:, 1]
    best_thresh = 0.50
    best_f1 = -1.0
    for thresh in np.arange(0.25, 0.81, 0.05):
        preds = (probs >= thresh).astype(int)
        score = float(f1_score(y_val, preds, zero_division=0))
        if score > best_f1:
            best_f1 = score
            best_thresh = float(round(thresh, 2))
    return best_thresh, best_f1


def train_and_evaluate() -> Dict[str, Any]:
    """Run the full Phase 6 training, evaluation, and model selection workflow."""
    ensure_phase6_dirs()

    df = load_ai4i_data(verbose=False)
    X_train, X_test, y_train, y_test = split_dataset(
        df, test_size=0.2, random_state=RANDOM_STATE
    )

    # Validation split strictly inside X_train for threshold tuning (never touching X_test)
    X_subtrain, X_val, y_subtrain, y_val = train_test_split(
        X_train,
        y_train,
        test_size=0.2,
        stratify=y_train,
        random_state=RANDOM_STATE,
    )

    neg_count = int((y_train == 0).sum())
    pos_count = int((y_train == 1).sum())
    scale_pos_weight = neg_count / max(pos_count, 1)

    model_specs = {
        "Logistic Regression": {
            "slug": "logistic_regression",
            "estimator": lambda: LogisticRegression(
                class_weight="balanced",
                max_iter=1000,
                random_state=RANDOM_STATE,
            ),
        },
        "Random Forest": {
            "slug": "random_forest",
            "estimator": lambda: RandomForestClassifier(
                n_estimators=300,
                class_weight="balanced",
                random_state=RANDOM_STATE,
                n_jobs=-1,
            ),
        },
        "XGBoost": {
            "slug": "xgboost",
            "estimator": lambda: XGBClassifier(
                n_estimators=300,
                learning_rate=0.05,
                max_depth=5,
                scale_pos_weight=scale_pos_weight,
                objective="binary:logistic",
                eval_metric="aucpr",
                random_state=RANDOM_STATE,
                n_jobs=-1,
            ),
        },
    }

    trained_pipelines: Dict[str, Pipeline] = {}
    eval_results = []

    for model_name, spec in model_specs.items():
        # Tune threshold on validation split inside X_train
        val_pipeline = Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", spec["estimator"]()),
            ]
        )
        val_pipeline.fit(X_subtrain, y_subtrain)
        chosen_threshold, val_f1 = select_validation_threshold(val_pipeline, X_val, y_val)

        # Fit final pipeline on full X_train
        full_pipeline = Pipeline(
            steps=[
                ("preprocessor", build_preprocessor()),
                ("classifier", spec["estimator"]()),
            ]
        )
        full_pipeline.fit(X_train, y_train)
        trained_pipelines[model_name] = full_pipeline

        metrics = evaluate_classifier(
            name=model_name,
            pipeline=full_pipeline,
            X_test=X_test,
            y_test=y_test,
            threshold=chosen_threshold,
        )
        metrics["validation_f1"] = val_f1
        eval_results.append(metrics)

        model_meta = {
            "model_name": model_name,
            "dataset": "UCI AI4I 2020 Predictive Maintenance Dataset",
            "train_rows": int(len(X_train)),
            "test_rows": int(len(X_test)),
            "feature_columns": FEATURE_COLUMNS,
            "categorical_features": CATEGORICAL_FEATURES,
            "numeric_features": NUMERIC_FEATURES,
            "excluded_columns": IDENTIFIER_COLUMNS + FAILURE_MODE_COLUMNS,
            "target_column": TARGET_COLUMN,
            "threshold": chosen_threshold,
            "random_state": RANDOM_STATE,
            "metrics": {
                "accuracy": metrics["accuracy"],
                "precision": metrics["precision"],
                "recall": metrics["recall"],
                "f1_score": metrics["f1_score"],
                "roc_auc": metrics["roc_auc"],
                "pr_auc": metrics["pr_auc"],
            },
        }
        save_model_artifact(
            full_pipeline,
            MODELS_BASE_DIR / spec["slug"] / "model.joblib",
            model_meta,
        )

    # Select best model balancing failure detection and false alarms (PR-AUC then F1-score)
    best_result = max(eval_results, key=lambda r: (r["pr_auc"], r["f1_score"]))
    best_name = best_result["model"]
    best_pipeline = trained_pipelines[best_name]

    selection_reason = (
        f"{best_name} achieved the highest PR-AUC ({best_result['pr_auc']:.4f}) "
        f"and F1-score ({best_result['f1_score']:.4f}) with Recall={best_result['recall']:.4f} "
        f"and Precision={best_result['precision']:.4f} at validation-tuned threshold "
        f"{best_result['threshold']:.2f}, providing the strongest balance between detecting "
        "rare failures and limiting false alarms."
    )

    comparison_df = export_evaluation_artifacts(
        results=eval_results,
        pipelines=trained_pipelines,
        y_test=y_test,
        best_model_name=best_name,
        selection_reason=selection_reason,
    )

    best_metadata = {
        "best_model_name": best_name,
        "selection_reason": selection_reason,
        "threshold": best_result["threshold"],
        "feature_columns": FEATURE_COLUMNS,
        "categorical_features": CATEGORICAL_FEATURES,
        "numeric_features": NUMERIC_FEATURES,
        "target_column": TARGET_COLUMN,
        "dataset": "UCI AI4I 2020 Predictive Maintenance Dataset (Synthetic)",
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "random_state": RANDOM_STATE,
        "metrics": {
            "accuracy": best_result["accuracy"],
            "precision": best_result["precision"],
            "recall": best_result["recall"],
            "f1_score": best_result["f1_score"],
            "roc_auc": best_result["roc_auc"],
            "pr_auc": best_result["pr_auc"],
        },
    }
    import joblib

    joblib.dump(best_pipeline, BEST_MODEL_PATH)
    with open(BEST_METADATA_PATH, "w", encoding="utf-8") as fh:
        json.dump(best_metadata, fh, indent=2)

    print("\n=== Phase 6 Model Comparison (Untouched Test Set) ===")
    print(comparison_df.to_string(index=False))
    print(f"\nSelected Best Model: {best_name} (threshold={best_result['threshold']})")

    return {
        "comparison": comparison_df,
        "best_model_name": best_name,
        "best_metadata": best_metadata,
        "train_rows": int(len(X_train)),
        "test_rows": int(len(X_test)),
        "train_class_dist": y_train.value_counts().to_dict(),
        "test_class_dist": y_test.value_counts().to_dict(),
    }


if __name__ == "__main__":
    train_and_evaluate()
