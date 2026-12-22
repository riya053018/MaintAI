# MaintAI Machine Learning Workspace

This directory houses all datasets, exploratory notebooks, preprocessing modules, training pipelines, evaluation scripts, and saved model artifacts for **MaintAI**.

## Folder Structure

- `datasets/raw/ai4i_2020/ai4i2020.csv`: Immutable raw AI4I 2020 dataset.
- `datasets/processed/ai4i_2020/`: Processed train/validation/test artifacts (Phase 6+).
- `notebooks/phase5_eda_preprocessing.ipynb`: Phase 5 data validation and exploratory analysis notebook.
- `preprocessing/`: Modular Python scripts (`load_data.py`, `clean_data.py`, `prepare_data.py`).
- `outputs/phase5/`: Generated EDA charts and summaries.
- `training/`, `evaluation/`, `saved_models/`: Reserved for Phase 6+ model development.

## Current Status

- **Phase 5 Complete:** Dataset placement, schema validation, preprocessing skeleton, and initial EDA notebook setup.
- **Not Yet Implemented:** Model training (Logistic Regression, Random Forest, XGBoost, Isolation Forest, RUL/LSTM) and SHAP explainability are scheduled for Phase 6+.
