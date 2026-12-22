"""Data quality inspection utilities for the AI4I 2020 dataset.

This module inspects missing values, duplicates, and domain-range anomalies
without mutating the raw dataset or introducing target leakage.
"""

from typing import Any, Dict

import pandas as pd

EXPECTED_TYPES = {"L", "M", "H"}
BINARY_COLUMNS = ["Machine failure", "TWF", "HDF", "PWF", "OSF", "RNF"]


def inspect_data_quality(df: pd.DataFrame, verbose: bool = True) -> Dict[str, Any]:
    """Inspect missing values, duplicates, and unexpected values without altering raw data.

    Note: Machine failure labels and failure-mode indicators (TWF, HDF, PWF, OSF, RNF)
    are inspected for label validity only and must NEVER be used as input features.
    """
    missing_counts = df.isnull().sum().to_dict()
    total_missing = int(sum(missing_counts.values()))
    duplicate_rows = int(df.duplicated().sum())
    duplicate_udi = int(df["UDI"].duplicated().sum()) if "UDI" in df.columns else 0

    unexpected_values: Dict[str, Any] = {}

    if "Type" in df.columns:
        invalid_types = set(df["Type"].dropna().unique()) - EXPECTED_TYPES
        if invalid_types:
            unexpected_values["Type"] = sorted(invalid_types)

    for col, min_val in [
        ("Air temperature [K]", 0.0),
        ("Process temperature [K]", 0.0),
        ("Rotational speed [rpm]", 0.0),
        ("Torque [Nm]", 0.0),
        ("Tool wear [min]", 0.0),
    ]:
        if col in df.columns:
            invalid_count = int((df[col] < min_val).sum())
            if invalid_count > 0:
                unexpected_values[col] = f"{invalid_count} values < {min_val}"

    for col in BINARY_COLUMNS:
        if col in df.columns:
            invalid_vals = set(df[col].dropna().unique()) - {0, 1}
            if invalid_vals:
                unexpected_values[col] = sorted(invalid_vals)

    report = {
        "row_count": int(len(df)),
        "column_count": int(len(df.columns)),
        "total_missing_values": total_missing,
        "missing_by_column": missing_counts,
        "duplicate_rows": duplicate_rows,
        "duplicate_udi": duplicate_udi,
        "unexpected_values": unexpected_values,
    }

    if verbose:
        print("=== AI4I 2020 Data Quality Inspection ===")
        print(f"Rows: {report['row_count']} | Columns: {report['column_count']}")
        print(f"Total missing values: {report['total_missing_values']}")
        print(f"Duplicate rows: {report['duplicate_rows']} | Duplicate UDI: {report['duplicate_udi']}")
        print(f"Unexpected values: {report['unexpected_values'] or 'None detected'}")

    return report


if __name__ == "__main__":
    from ml.preprocessing.load_data import load_ai4i_data

    raw_df = load_ai4i_data(verbose=False)
    inspect_data_quality(raw_df, verbose=True)
