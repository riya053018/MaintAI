import { BarChart3, Info } from 'lucide-react'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'

const CLASSIFICATION_MODELS = [
  { name: 'Logistic Regression', dataset: 'AI4I 2020' },
  { name: 'Random Forest', dataset: 'AI4I 2020' },
  { name: 'XGBoost', dataset: 'AI4I 2020' },
]

const ANOMALY_MODELS = [{ name: 'Isolation Forest', dataset: 'AI4I / Sensor Streams' }]

const RUL_MODELS = [
  { name: 'Random Forest Regressor', dataset: 'NASA C-MAPSS' },
  { name: 'XGBoost Regressor', dataset: 'NASA C-MAPSS' },
  { name: 'LSTM', dataset: 'NASA C-MAPSS' },
]

function MetricPlaceholder({ label }) {
  return (
    <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50/70 p-3 text-center">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-semibold text-slate-400">Pending</p>
    </div>
  )
}

function VisualPlaceholder({ title }) {
  return (
    <div className="flex h-44 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center">
      <BarChart3 className="h-6 w-6 text-slate-400" />
      <p className="mt-2 text-xs font-semibold text-slate-700">{title}</p>
      <p className="mt-1 text-[11px] text-slate-500">
        Awaiting Phase 3 model evaluation artifacts
      </p>
    </div>
  )
}

export default function ModelPerformancePage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Performance"
        subtitle="Reserved evaluation workspace for failure classification, anomaly detection, and RUL estimation models."
        badge="Awaiting Phase 3 ML"
      />

      <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
        <Info className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" />
        <p className="font-medium">
          Model training and evaluation results will appear here after completion of the ML development phases.
        </p>
      </div>

      {/* Failure Classification (AI4I) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Failure Classification Models (AI4I 2020 Dataset)
            </h3>
            <p className="text-xs text-slate-500">
              Binary / multi-mode failure classification benchmark
            </p>
          </div>
          <StatusBadge status="Pending Training" variant="info" />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {CLASSIFICATION_MODELS.map((m) => (
            <div key={m.name} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">{m.name}</h4>
                <span className="text-[11px] text-slate-500">{m.dataset}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                <MetricPlaceholder label="Precision" />
                <MetricPlaceholder label="Recall" />
                <MetricPlaceholder label="F1-score" />
                <MetricPlaceholder label="ROC-AUC" />
                <MetricPlaceholder label="PR-AUC" />
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <VisualPlaceholder title="Confusion Matrix" />
          <VisualPlaceholder title="ROC Curve" />
          <VisualPlaceholder title="Precision-Recall Curve" />
        </div>
      </section>

      {/* Anomaly Detection */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Anomaly Detection
            </h3>
            <p className="text-xs text-slate-500">
              Unsupervised outlier &amp; drift detection
            </p>
          </div>
          <StatusBadge status="Pending Training" variant="info" />
        </div>

        {ANOMALY_MODELS.map((m) => (
          <div key={m.name} className="rounded-xl border border-slate-200 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-slate-900">{m.name}</h4>
              <span className="text-[11px] text-slate-500">{m.dataset}</span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <MetricPlaceholder label="Precision" />
              <MetricPlaceholder label="Recall" />
              <MetricPlaceholder label="F1-score" />
              <MetricPlaceholder label="PR-AUC" />
            </div>
          </div>
        ))}
      </section>

      {/* RUL Estimation (NASA C-MAPSS) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Remaining Useful Life (RUL) Estimation (NASA C-MAPSS Dataset)
            </h3>
            <p className="text-xs text-slate-500">
              Separate regression and sequence modeling task — independent from AI4I failure classification
            </p>
          </div>
          <StatusBadge status="Pending Training" variant="info" />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {RUL_MODELS.map((m) => (
            <div key={m.name} className="rounded-xl border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-semibold text-slate-900">{m.name}</h4>
                <span className="text-[11px] text-slate-500">{m.dataset}</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <MetricPlaceholder label="MAE" />
                <MetricPlaceholder label="RMSE" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  )
}
