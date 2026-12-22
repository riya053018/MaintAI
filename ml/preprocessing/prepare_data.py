"""Scikit-learn preprocessing pipeline and train/test splitting for AI4I 2020."""

from typing import List, Tuple

import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

# Identifiers excluded from model features
IDENTIFIER_COLUMNS: List[str] = ["UDI", "Product ID"]

# Categorical and numeric input features (vibration is NOT part of AI4I 2020)
CATEGORICAL_FEATURES: List[str] = ["Type"]
NUMERIC_FEATURES: List[str] = [
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]
FEATURE_COLUMNS: List[str] = CATEGORICAL_FEATURES + NUMERIC_FEATURES

# Target and failure-mode indicator columns (excluded from X to prevent target leakage)
TARGET_COLUMN: str = "Machine failure"
FAILURE_MODE_COLUMNS: List[str] = ["TWF", "HDF", "PWF", "OSF", "RNF"]


def split_features_and_target(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """Separate safe input features from the binary target without target leakage."""
    X = df[FEATURE_COLUMNS].copy()
    y = df[TARGET_COLUMN].astype(int).copy()
    return X, y


def build_preprocessor() -> ColumnTransformer:
    """Build an unfitted ColumnTransformer for AI4I 2020 features.

    - Categorical (`Type`): most-frequent imputation + OneHotEncoder(handle_unknown="ignore").
    - Numeric sensors: median imputation + StandardScaler.
    """
    categorical_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="most_frequent")),
            ("encoder", OneHotEncoder(handle_unknown="ignore", sparse_output=False)),
        ]
    )

    numeric_pipeline = Pipeline(
        steps=[
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
        ]
    )

    return ColumnTransformer(
        transformers=[
            ("cat", categorical_pipeline, CATEGORICAL_FEATURES),
            ("num", numeric_pipeline, NUMERIC_FEATURES),
        ],
        remainder="drop",
    )


def split_dataset(
    df: pd.DataFrame,
    test_size: float = 0.2,
    random_state: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Series, pd.Series]:
    """Split AI4I 2020 dataset into stratified 80:20 train/test sets before any fitting."""
    X, y = split_features_and_target(df)
    return train_test_split(
        X,
        y,
        test_size=test_size,
        stratify=y,
        random_state=random_state,
    )
