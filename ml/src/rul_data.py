"""NASA C-MAPSS data loading, RUL labeling, engine-wise splitting, and sequence generation."""

from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
CMAPSS_RAW_DIR = PROJECT_ROOT / "ml" / "datasets" / "raw" / "nasa_cmapss"

CMAPSS_COLUMNS: List[str] = (
    ["unit_number", "time_in_cycles"]
    + [f"operational_setting_{i}" for i in range(1, 4)]
    + [f"sensor_{i}" for i in range(1, 22)]
)

SUPPORTED_SUBSETS = ("FD001", "FD002", "FD003", "FD004")


def get_missing_cmapss_files(subset: str = "FD001", data_dir: Path = CMAPSS_RAW_DIR) -> List[Path]:
    """Return list of missing required NASA C-MAPSS files for the given subset."""
    if subset not in SUPPORTED_SUBSETS:
        raise ValueError(f"Unsupported subset '{subset}'. Choose from {SUPPORTED_SUBSETS}.")
    expected = [
        data_dir / f"train_{subset}.txt",
        data_dir / f"test_{subset}.txt",
        data_dir / f"RUL_{subset}.txt",
    ]
    return [p for p in expected if not p.exists()]


def load_cmapss_subset(
    subset: str = "FD001",
    data_dir: Path = CMAPSS_RAW_DIR,
) -> Tuple[pd.DataFrame, pd.DataFrame, pd.Series]:
    """Load train, test, and ground-truth RUL files for a NASA C-MAPSS subset."""
    missing = get_missing_cmapss_files(subset=subset, data_dir=data_dir)
    if missing:
        missing_names = [p.name for p in missing]
        raise FileNotFoundError(
            f"Missing NASA C-MAPSS files in '{data_dir}': {missing_names}. "
            "Download CMAPSSData.zip from the NASA Open Data Portal "
            "(https://data.nasa.gov/dataset/cmapss-jet-engine-simulated-data) "
            "and extract the .txt files into ml/datasets/raw/nasa_cmapss/."
        )

    train_df = pd.read_csv(
        data_dir / f"train_{subset}.txt",
        sep=r"\s+",
        header=None,
        names=CMAPSS_COLUMNS,
    )
    test_df = pd.read_csv(
        data_dir / f"test_{subset}.txt",
        sep=r"\s+",
        header=None,
        names=CMAPSS_COLUMNS,
    )
    rul_series = pd.read_csv(
        data_dir / f"RUL_{subset}.txt",
        sep=r"\s+",
        header=None,
        names=["RUL"],
    )["RUL"].astype(float)

    return train_df, test_df, rul_series


def add_training_rul_labels(train_df: pd.DataFrame, rul_cap: int = 125) -> pd.DataFrame:
    """Compute piecewise-linear capped RUL labels for run-to-failure training engines."""
    df = train_df.copy()
    max_cycles = df.groupby("unit_number")["time_in_cycles"].transform("max")
    raw_rul = max_cycles - df["time_in_cycles"]
    df["RUL"] = np.minimum(raw_rul, rul_cap).astype(float)
    return df


def get_test_last_cycle_targets(
    test_df: pd.DataFrame,
    rul_series: pd.Series,
    rul_cap: int = 125,
) -> pd.DataFrame:
    """Extract the final observed row per test engine and align official ground-truth RUL."""
    last_rows = (
        test_df.sort_values(["unit_number", "time_in_cycles"])
        .groupby("unit_number", as_index=False)
        .last()
    )
    if len(last_rows) != len(rul_series):
        raise ValueError(
            f"Mismatch between test engines ({len(last_rows)}) and RUL labels ({len(rul_series)})."
        )
    last_rows["RUL"] = np.minimum(rul_series.values, rul_cap).astype(float)
    return last_rows


def split_engines_train_val(
    train_df: pd.DataFrame,
    val_size: float = 0.2,
    random_state: int = 42,
) -> Tuple[pd.DataFrame, pd.DataFrame]:
    """Split training data strictly by engine ID (`unit_number`) to prevent leakage."""
    engine_ids = np.sort(train_df["unit_number"].unique())
    train_ids, val_ids = train_test_split(
        engine_ids, test_size=val_size, random_state=random_state
    )
    tr_df = train_df[train_df["unit_number"].isin(train_ids)].copy()
    va_df = train_df[train_df["unit_number"].isin(val_ids)].copy()
    return tr_df, va_df


def select_informative_features(
    train_df: pd.DataFrame,
    variance_threshold: float = 1e-6,
) -> List[str]:
    """Select operational settings and non-constant sensors based strictly on training data."""
    candidate_cols = [
        c for c in CMAPSS_COLUMNS if c.startswith("operational_setting_") or c.startswith("sensor_")
    ]
    variances = train_df[candidate_cols].var()
    return [col for col in candidate_cols if float(variances[col]) > variance_threshold]


def create_engine_sequences(
    df: pd.DataFrame,
    feature_cols: List[str],
    seq_length: int = 30,
    target_col: str = "RUL",
) -> Tuple[np.ndarray, np.ndarray]:
    """Generate chronological fixed-length windows per engine without crossing engine boundaries."""
    sequences: List[np.ndarray] = []
    targets: List[float] = []

    for _, eng_df in df.sort_values(["unit_number", "time_in_cycles"]).groupby("unit_number"):
        values = eng_df[feature_cols].to_numpy(dtype=np.float32)
        labels = eng_df[target_col].to_numpy(dtype=np.float32)
        n_rows = len(values)

        if n_rows < seq_length:
            pad_count = seq_length - n_rows
            padded = np.vstack([np.repeat(values[:1], pad_count, axis=0), values])
            sequences.append(padded)
            targets.append(float(labels[-1]))
        else:
            for start in range(0, n_rows - seq_length + 1):
                end = start + seq_length
                sequences.append(values[start:end])
                targets.append(float(labels[end - 1]))

    return np.array(sequences, dtype=np.float32), np.array(targets, dtype=np.float32)


def create_test_final_sequences(
    test_df: pd.DataFrame,
    feature_cols: List[str],
    seq_length: int = 30,
) -> np.ndarray:
    """Construct the latest `seq_length` window for each test engine in unit_number order."""
    sequences: List[np.ndarray] = []
    for _, eng_df in test_df.sort_values(["unit_number", "time_in_cycles"]).groupby("unit_number"):
        values = eng_df[feature_cols].to_numpy(dtype=np.float32)
        if len(values) < seq_length:
            pad_count = seq_length - len(values)
            seq = np.vstack([np.repeat(values[:1], pad_count, axis=0), values])
        else:
            seq = values[-seq_length:]
        sequences.append(seq)
    return np.array(sequences, dtype=np.float32)
