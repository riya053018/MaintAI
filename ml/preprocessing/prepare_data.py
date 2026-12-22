"""Basic preparation structure for Phase 5.

Full train/test splitting, encoding, scaling, and processed dataset export
will be implemented in Phase 6.
"""

from typing import List, Tuple

import pandas as pd

# Identifiers excluded from model features
IDENTIFIER_COLUMNS: List[str] = ["UDI", "Product ID"]

# Input features (note: vibration is NOT part of AI4I 2020)
FEATURE_COLUMNS: List[str] = [
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
]

# Target and failure-mode indicator columns (excluded from X to prevent target leakage)
TARGET_COLUMN: str = "Machine failure"
FAILURE_MODE_COLUMNS: List[str] = ["TWF", "HDF", "PWF", "OSF", "RNF"]


def split_features_and_target(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """Separate safe input features from the target variable without target leakage."""
    X = df[FEATURE_COLUMNS].copy()
    y = df[TARGET_COLUMN].copy()
    return X, y


def prepare_ai4i_dataset(df: pd.DataFrame) -> Tuple[pd.DataFrame, pd.Series]:
    """Phase 5 placeholder wrapper for future Phase 6 preprocessing pipeline."""
    return split_features_and_target(df)
