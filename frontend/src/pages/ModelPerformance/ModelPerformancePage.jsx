import { Info } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/common/PageHeader'
import { ErrorState, LoadingState } from '../../components/common/States'
import StatusBadge from '../../components/common/StatusBadge'
import { getModelPerformanceApi } from '../../services/api'

function MetricBox({ label, value }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 text-center">
      <p className="text-[11px] font-medium text-slate-500">{label}</p>
      <p className="mt-1 text-sm font-bold text-slate-900">
        {typeof value === 'number' ? value.toFixed(4) : value || 'Pending'}
      </p>
    </div>
  )
}

export default function ModelPerformancePage() {
  const [perf, setPerf] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    getModelPerformanceApi()
      .then(setPerf)
      .catch((err) => setError(err.response?.data?.detail || 'Failed to load model metrics.'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <LoadingState message="Loading real ML evaluation metrics..." />
  if (error) return <ErrorState title="Metrics Load Error" message={error} />

  const fcModels = perf?.failure_classification?.models || {}
  const bestName = perf?.failure_classification?.best_model?.best_model_name
  const anomPosthoc = perf?.anomaly_detection?.metrics?.posthoc_comparison_against_machine_failure
  const rulMetrics = perf?.rul_estimation?.metrics

  return (
    <div className="space-y-6">
      <PageHeader
        title="Model Performance"
        subtitle="Actual evaluation metrics from trained Phase 6 and Phase 7 models."
        badge="Live Evaluation Artifacts"
      />

      {/* Failure Classification (AI4I) */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Failure Classification Models (AI4I 2020 Test Set — 2,000 Rows)
            </h3>
            <p className="text-xs text-slate-500">
              Selected Best Model: <strong>{bestName || '—'}</strong>
            </p>
          </div>
          <StatusBadge status="Trained & Evaluated" variant="healthy" />
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {['Logistic Regression', 'Random Forest', 'XGBoost'].map((name) => {
            const m = fcModels[name]
            return (
              <div key={name} className="rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-900">{name}</h4>
                  {name === bestName && <StatusBadge status="Best Model" variant="healthy" />}
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <MetricBox label="Accuracy" value={m?.accuracy} />
                  <MetricBox label="Precision" value={m?.precision} />
                  <MetricBox label="Recall" value={m?.recall} />
                  <MetricBox label="F1-score" value={m?.f1_score} />
                  <MetricBox label="ROC-AUC" value={m?.roc_auc} />
                  <MetricBox label="PR-AUC" value={m?.pr_auc} />
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Anomaly Detection */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Anomaly Detection — Isolation Forest (Post-Hoc Proxy Evaluation)
            </h3>
            <p className="text-xs text-slate-500">
              Contamination: {perf?.anomaly_detection?.metrics?.selected_contamination} · Detected {perf?.anomaly_detection?.metrics?.anomalous_count}/{perf?.anomaly_detection?.metrics?.test_rows} ({perf?.anomaly_detection?.metrics?.anomaly_percentage}%)
            </p>
          </div>
          <StatusBadge status="Trained & Evaluated" variant="healthy" />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <MetricBox label="Precision (Post-hoc)" value={anomPosthoc?.precision} />
          <MetricBox label="Recall (Post-hoc)" value={anomPosthoc?.recall} />
          <MetricBox label="F1-score (Post-hoc)" value={anomPosthoc?.f1_score} />
          <MetricBox label="ROC-AUC" value={anomPosthoc?.roc_auc} />
          <MetricBox label="PR-AUC" value={anomPosthoc?.pr_auc} />
        </div>
      </section>

      {/* RUL Estimation */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-base font-semibold text-slate-900">
              Remaining Useful Life (RUL) Estimation (NASA C-MAPSS)
            </h3>
            <p className="text-xs text-slate-500">
              Separate regression and sequence modeling task
            </p>
          </div>
          <StatusBadge
            status={rulMetrics ? 'Trained' : 'Awaiting NASA C-MAPSS Data'}
            variant={rulMetrics ? 'healthy' : 'warning'}
          />
        </div>

        {!rulMetrics && (
          <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <span>
              Place <code>train_FD001.txt</code>, <code>test_FD001.txt</code>, and <code>RUL_FD001.txt</code> in <code>ml/datasets/raw/nasa_cmapss/</code> and run <code>python -m ml.src.train_rul_models</code> to populate Random Forest Regressor &amp; LSTM metrics.
            </span>
          </div>
        )}
      </section>
    </div>
  )
}
