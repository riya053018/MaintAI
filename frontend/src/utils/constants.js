export const NAV_ITEMS = [
  {
    id: 'overview',
    label: 'Platform Overview',
    path: '/',
    status: 'active',
  },
  {
    id: 'equipment',
    label: 'Equipment Fleet',
    path: '#equipment',
    status: 'planned',
  },
  {
    id: 'sensors',
    label: 'Sensor Telemetry',
    path: '#sensors',
    status: 'planned',
  },
  {
    id: 'predictions',
    label: 'Failure Prediction',
    path: '#predictions',
    status: 'planned',
  },
  {
    id: 'anomalies',
    label: 'Anomaly Detection',
    path: '#anomalies',
    status: 'planned',
  },
  {
    id: 'rul',
    label: 'RUL Estimation',
    path: '#rul',
    status: 'planned',
  },
]

export const PLANNED_MODULES = [
  {
    title: 'Equipment & Sensor Ingestion',
    phase: 'Phase 2',
    description:
      'Structured asset registry, industrial sensor schemas, and MySQL persistence for time-series telemetry.',
  },
  {
    title: 'Predictive ML & RUL Models',
    phase: 'Phase 3',
    description:
      'Scikit-learn, XGBoost, and TensorFlow/Keras pipelines for failure classification and Remaining Useful Life estimation.',
  },
  {
    title: 'Explainable AI & Live Analytics',
    phase: 'Phase 4',
    description:
      'SHAP feature attribution, real-time anomaly alerts, and interactive Recharts equipment health visualizations.',
  },
]
