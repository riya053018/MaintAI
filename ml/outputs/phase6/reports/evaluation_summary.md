# Phase 6 — Machine Failure Prediction Evaluation Report

## Model Comparison Table (Untouched 20% Test Set)

| Model               |   Accuracy |   Precision |   Recall |   F1-score |   ROC-AUC |   PR-AUC |
|:--------------------|-----------:|------------:|---------:|-----------:|----------:|---------:|
| Logistic Regression |     0.947  |      0.339  |   0.5882 |     0.4301 |    0.907  |   0.3818 |
| Random Forest       |     0.979  |      0.7407 |   0.5882 |     0.6557 |    0.9699 |   0.7575 |
| XGBoost             |     0.9815 |      0.7123 |   0.7647 |     0.7376 |    0.9658 |   0.814  |


## Best Model Selection

- **Selected Best Model:** XGBoost

- **Selection Rationale:** XGBoost achieved the highest PR-AUC (0.8140) and F1-score (0.7376) with Recall=0.7647 and Precision=0.7123 at validation-tuned threshold 0.75, providing the strongest balance between detecting rare failures and limiting false alarms.
