"""Configuration and logging setup for Phase 9 LSTM RUL production inference."""

import logging
from pathlib import Path
from typing import List

PROJECT_ROOT = Path(__file__).resolve().parent.parent.parent
ML_ROOT = PROJECT_ROOT / "ml"

LSTM_MODELS_DIR = ML_ROOT / "models" / "rul_prediction" / "lstm"
DEFAULT_MODEL_PATH = LSTM_MODELS_DIR / "model.keras"
DEFAULT_SCALER_PATH = LSTM_MODELS_DIR / "scaler.joblib"
DEFAULT_METADATA_PATH = LSTM_MODELS_DIR / "metadata.json"

PHASE9_OUTPUTS_DIR = ML_ROOT / "outputs" / "phase9"
PHASE9_LOGS_DIR = PHASE9_OUTPUTS_DIR / "logs"
PHASE9_REPORTS_DIR = PHASE9_OUTPUTS_DIR / "reports"

CMAPSS_RAW_DIR = ML_ROOT / "datasets" / "raw" / "nasa_cmapss"

REQUIRED_SETTING_COLUMNS: List[str] = [f"operational_setting_{i}" for i in range(1, 4)]
REQUIRED_SENSOR_COLUMNS: List[str] = [f"sensor_{i}" for i in range(1, 22)]
REQUIRED_INPUT_COLUMNS: List[str] = (
    ["engine_id", "time_in_cycles"] + REQUIRED_SETTING_COLUMNS + REQUIRED_SENSOR_COLUMNS
)


def get_inference_logger(name: str = "maintai.rul_inference") -> logging.Logger:
    """Return a configured logger writing to console and ml/outputs/phase9/logs/rul_inference.log."""
    logger = logging.getLogger(name)
    if logger.handlers:
        return logger

    logger.setLevel(logging.INFO)
    formatter = logging.Formatter(
        "%(asctime)s | %(levelname)s | %(name)s | %(message)s"
    )

    PHASE9_LOGS_DIR.mkdir(parents=True, exist_ok=True)
    file_handler = logging.FileHandler(
        PHASE9_LOGS_DIR / "rul_inference.log", encoding="utf-8"
    )
    file_handler.setFormatter(formatter)
    logger.addHandler(file_handler)

    stream_handler = logging.StreamHandler()
    stream_handler.setFormatter(formatter)
    logger.addHandler(stream_handler)

    return logger
