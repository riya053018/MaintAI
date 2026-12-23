import { Gauge, Info } from 'lucide-react'
import DemoBanner from '../../components/common/DemoBanner'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'

export default function RulPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Remaining Useful Life (RUL)"
        subtitle="Estimate remaining operating cycles before end-of-life using the NASA C-MAPSS turbofan dataset."
        badge="Awaiting NASA C-MAPSS Dataset"
      />

      <DemoBanner
        tone="amber"
        title="NASA C-MAPSS Dataset Required"
        message="Phase 8/9 RUL pipelines (Random Forest Regressor & LSTM) are implemented in ml/src/ and ml/inference/, but training cannot run until train_FD001.txt, test_FD001.txt, and RUL_FD001.txt are placed in ml/datasets/raw/nasa_cmapss/."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Gauge className="h-5 w-5 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                What RUL Means
              </h3>
            </div>
            <StatusBadge status="Blocked on Dataset" variant="warning" />
          </div>
          <p className="text-xs leading-relaxed text-slate-600">
            Remaining Useful Life (RUL) estimates how many operating cycles an engine or asset can safely continue operating before reaching its end-of-life threshold. It uses the separate <strong>NASA C-MAPSS</strong> time-series dataset (not the AI4I 2020 failure classification dataset).
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <div className="flex items-center gap-2">
            <Info className="h-5 w-5 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              How to Enable Live RUL Predictions
            </h3>
          </div>
          <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600">
            <li>
              Download <code>CMAPSSData.zip</code> from{' '}
              <a
                href="https://data.nasa.gov/dataset/cmapss-jet-engine-simulated-data"
                target="_blank"
                rel="noreferrer"
                className="font-medium text-blue-600 hover:underline"
              >
                NASA Open Data Portal
              </a>.
            </li>
            <li>
              Extract <code>train_FD001.txt</code>, <code>test_FD001.txt</code>, and{' '}
              <code>RUL_FD001.txt</code> into <code>ml/datasets/raw/nasa_cmapss/</code>.
            </li>
            <li>
              Run <code>python -m ml.src.train_rul_models</code> from the project root.
            </li>
          </ol>
        </div>
      </div>
    </div>
  )
}
