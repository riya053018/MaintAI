"""Dataset loading and schema validation utilities for the AI4I 2020 dataset."""

from pathlib import Path
from typing import Optional

import pandas as pd

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
DEFAULT_RAW_PATH = PROJECT_ROOT / "ml" / "datasets" / "raw" / "ai4i_2020" / "ai4i2020.csv"

REQUIRED_COLUMNS = [
    "UDI",
    "Product ID",
    "Type",
    "Air temperature [K]",
    "Process temperature [K]",
    "Rotational speed [rpm]",
    "Torque [Nm]",
    "Tool wear [min]",
    "Machine failure",
    "TWF",
    "HDF",
    "PWF",
    "OSF",
    "RNF",
]


def load_ai4i_data(file_path: Optional[Path | str] = None, verbose: bool = True) -> pd.DataFrame:
    """Load and validate the raw AI4I 2020 CSV dataset.

    Args:
        file_path: Optional custom path to the CSV file. Defaults to
            ml/datasets/raw/ai4i_2020/ai4i2020.csv relative to project root.
        verbose: When True, prints shape, columns, and missing-value counts.

    Returns:
        Validated pandas DataFrame.
    """
    target_path = Path(file_path) if file_path is not None else DEFAULT_RAW_PATH

    if not target_path.exists():
        raise FileNotFoundError(
            f"AI4I 2020 dataset not found at '{target_path}'. "
            "Ensure ai4i2020.csv is placed in ml/datasets/raw/ai4i_2020/."
        )

    if not target_path.is_file():
        raise ValueError(f"Expected a CSV file at '{target_path}', but found a directory.")

    try:
        df = pd.read_csv(target_path)
    except Exception as exc:
        raise RuntimeError(f"Failed to read CSV file '{target_path}': {exc}") from exc

    missing_columns = [col for col in REQUIRED_COLUMNS if col not in df.columns]
    if missing_columns:
        raise ValueError(
            f"Dataset at '{target_path}' is missing required AI4I 2020 columns: {missing_columns}"
        )

    if verbose:
        print(f"Loaded dataset from: {target_path}")
        print(f"Dataset shape: {df.shape[0]} rows x {df.shape[1]} columns")
        print(f"Columns ({len(df.columns)}): {list(df.columns)}")
        print("\nMissing values per column:")
        print(df.isnull().sum().to_string())

    return df


if __name__ == "__main__":
    load_ai4i_data()
