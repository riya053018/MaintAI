"""Phase 9 Demonstration Script — Single & Batch RUL Inference on NASA C-MAPSS Test Data."""

from ml.inference.config import CMAPSS_RAW_DIR
from ml.inference.rul_predictor import RULPredictor
from ml.src.rul_data import load_cmapss_subset


def _df_to_engine_readings(df, engine_id: int):
    eng_df = df[df["unit_number"] == engine_id].sort_values("time_in_cycles").copy()
    eng_df = eng_df.rename(columns={"unit_number": "engine_id"})
    return eng_df.to_dict(orient="records")


def main() -> None:
    try:
        predictor = RULPredictor()
    except FileNotFoundError as exc:
        print(f"[Phase 9 Demo] Model artifacts not available yet: {exc}")
        return

    try:
        _, test_df, _ = load_cmapss_subset("FD001", data_dir=CMAPSS_RAW_DIR)
    except FileNotFoundError as exc:
        print(f"[Phase 9 Demo] NASA C-MAPSS dataset not available yet: {exc}")
        return

    # Single-engine prediction on actual test engine 1
    engine_1_readings = _df_to_engine_readings(test_df, engine_id=1)
    single_result = predictor.predict_single(engine_1_readings)
    print("\n=== Single-Engine RUL Prediction ===")
    print(single_result)

    # Batch prediction on actual test engines 1, 2, and 3
    batch_inputs = [
        _df_to_engine_readings(test_df, engine_id=eid) for eid in (1, 2, 3)
    ]
    batch_result = predictor.predict_batch(batch_inputs)
    print("\n=== Batch RUL Prediction ===")
    print(batch_result)


if __name__ == "__main__":
    main()
