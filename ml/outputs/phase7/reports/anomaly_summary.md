# Phase 7 — Isolation Forest Anomaly Detection Report

- **Dataset:** UCI AI4I 2020 (`8000` train rows, `2000` test rows)
- **Features Used:** Air temperature [K], Process temperature [K], Rotational speed [rpm], Torque [Nm], Tool wear [min]
- **Selected Contamination:** `0.05`
- **Test Predictions:** `1899` Normal (0), `101` Anomalous (1) (`5.05%`)

## Post-Hoc Comparison Against Machine Failure Label
> **Disclaimer:** Machine failure labels were NOT used during training. An anomaly can occur without failure, and failure can occur without a strong anomaly score.

- **Precision:** 0.0891
- **Recall:** 0.1324
- **F1-score:** 0.1065
- **ROC-AUC:** 0.8162
- **PR-AUC:** 0.1244