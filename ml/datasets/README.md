# MaintAI Datasets Documentation

## AI4I 2020 Predictive Maintenance Dataset

- **Dataset Name:** AI4I 2020 Predictive Maintenance Dataset
- **Original Source:** UCI Machine Learning Repository
- **Official URL:** https://archive.ics.uci.edu/dataset/601/ai4i+2020+predictive+maintenance+dataset
- **Raw Dataset Location:** `ml/datasets/raw/ai4i_2020/ai4i2020.csv`
- **Processed Dataset Location:** `ml/datasets/processed/ai4i_2020/` (populated in Phase 6+)

### Dataset Description

The AI4I 2020 dataset contains **10,000** synthetic industrial milling/machining records across **14** columns, simulating operational sensor measurements alongside binary machine failure outcomes and five specific failure modes.

### Important Columns

| Column | Role | Description |
| :--- | :--- | :--- |
| `UDI` | Identifier | Unique row identifier (1 to 10,000) |
| `Product ID` | Identifier | Product quality variant + serial number (`L`, `M`, `H` prefix) |
| `Type` | Feature (Categorical) | Product quality variant (`L` = Low, `M` = Medium, `H` = High) |
| `Air temperature [K]` | Feature (Numeric) | Ambient air temperature in Kelvin |
| `Process temperature [K]` | Feature (Numeric) | Process temperature in Kelvin |
| `Rotational speed [rpm]` | Feature (Numeric) | Spindle rotational speed in RPM |
| `Torque [Nm]` | Feature (Numeric) | Applied torque in Newton-meters |
| `Tool wear [min]` | Feature (Numeric) | Accumulated tool wear in minutes |
| `Machine failure` | **Target Variable** | Binary failure label (`0` = No Failure, `1` = Failure) |
| `TWF`, `HDF`, `PWF`, `OSF`, `RNF` | Failure Mode Labels | Tool Wear, Heat Dissipation, Power, Overstrain, and Random failure flags (must be excluded from input features `X` to avoid target leakage) |

### Dataset Limitations

- **Synthetic Data:** AI4I 2020 is a synthetic benchmark dataset generated to reflect industrial predictive maintenance patterns. Model evaluation results on AI4I 2020 should **not** be treated as direct proof of real-world factory performance without validation on actual plant telemetry.
- **No Vibration Channel:** Vibration is not a feature in the AI4I 2020 dataset.
- **Separate RUL Task:** Remaining Useful Life (RUL) estimation in future phases will use the separate **NASA C-MAPSS** dataset rather than AI4I 2020.
