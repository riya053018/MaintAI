import { Activity, Cpu, Loader2, Play } from 'lucide-react'
import { useEffect, useState } from 'react'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'
import {
  getMachines,
  predictFailureMlApi,
} from '../../services/api'

export default function FailurePredictionPage() {
  const [machines, setMachines] = useState([])
  const [selectedMachineId, setSelectedMachineId] = useState('')

  const [inputs, setInputs] = useState({
    machine_type: 'L',
    air_temperature: 298.2,
    process_temperature: 308.7,
    rotational_speed: 1551,
    torque: 42.8,
    tool_wear: 12,
  })
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [apiError, setApiError] = useState('')
  const [result, setResult] = useState(null)

  useEffect(() => {
    getMachines({ page: 1, page_size: 100 })
      .then((res) => {
        const items = res.items || []
        setMachines(items)
        if (items.length > 0) {
          setSelectedMachineId(String(items[0].id))
        }
      })
      .catch(() => {
        // Machine list is optional for standalone prediction
      })
  }, [])

  const validate = () => {
    const errs = {}
    ;['air_temperature', 'process_temperature', 'rotational_speed', 'torque', 'tool_wear'].forEach((key) => {
      if (inputs[key] === '' || Number.isNaN(Number(inputs[key]))) {
        errs[key] = 'Enter a valid numeric value.'
      }
    })
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!validate()) return
    setSubmitting(true)
    setApiError('')
    try {
      const payload = {
        machine_id: selectedMachineId ? Number(selectedMachineId) : null,
        machine_type: inputs.machine_type,
        air_temperature: Number(inputs.air_temperature),
        process_temperature: Number(inputs.process_temperature),
        rotational_speed: Number(inputs.rotational_speed),
        torque: Number(inputs.torque),
        tool_wear: Number(inputs.tool_wear),
        save_record: Boolean(selectedMachineId),
      }
      const data = await predictFailureMlApi(payload)
      setResult(data)
    } catch (err) {
      setApiError(err.response?.data?.detail || 'Prediction request failed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Failure Prediction"
        subtitle="Run real XGBoost failure classification and SHAP feature attribution on AI4I-compatible sensor inputs."
        badge="XGBoost + SHAP Connected"
      />

      {apiError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {apiError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleSubmit}
          className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4"
        >
          <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
            <Cpu className="h-4 w-4 text-blue-600" />
            <h3 className="text-sm font-semibold text-slate-900">
              Sensor Input Parameters
            </h3>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Target Machine (optional)
              </label>
              <select
                value={selectedMachineId}
                onChange={(e) => setSelectedMachineId(e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="">Standalone (do not save to DB)</option>
                {machines.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.machine_code} — {m.machine_name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Product Type (AI4I)
              </label>
              <select
                value={inputs.machine_type}
                onChange={(e) => setInputs({ ...inputs, machine_type: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              >
                <option value="L">L (Low)</option>
                <option value="M">M (Medium)</option>
                <option value="H">H (High)</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Air Temperature (K)
              </label>
              <input
                type="number"
                step="0.1"
                value={inputs.air_temperature}
                onChange={(e) => setInputs({ ...inputs, air_temperature: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.air_temperature && <p className="mt-1 text-xs text-rose-600">{errors.air_temperature}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Process Temperature (K)
              </label>
              <input
                type="number"
                step="0.1"
                value={inputs.process_temperature}
                onChange={(e) => setInputs({ ...inputs, process_temperature: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.process_temperature && <p className="mt-1 text-xs text-rose-600">{errors.process_temperature}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Rotational Speed (RPM)
              </label>
              <input
                type="number"
                step="1"
                value={inputs.rotational_speed}
                onChange={(e) => setInputs({ ...inputs, rotational_speed: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.rotational_speed && <p className="mt-1 text-xs text-rose-600">{errors.rotational_speed}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Torque (Nm)
              </label>
              <input
                type="number"
                step="0.1"
                value={inputs.torque}
                onChange={(e) => setInputs({ ...inputs, torque: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.torque && <p className="mt-1 text-xs text-rose-600">{errors.torque}</p>}
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Tool Wear (minutes)
              </label>
              <input
                type="number"
                step="1"
                value={inputs.tool_wear}
                onChange={(e) => setInputs({ ...inputs, tool_wear: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.tool_wear && <p className="mt-1 text-xs text-rose-600">{errors.tool_wear}</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
            {submitting ? 'Running XGBoost + SHAP...' : 'Run Prediction'}
          </button>
        </form>

        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Model Prediction Output
              </h3>
            </div>
            {result && (
              <StatusBadge
                status={result.risk_level}
                variant={
                  result.risk_level === 'High'
                    ? 'critical'
                    : result.risk_level === 'Medium'
                    ? 'warning'
                    : 'healthy'
                }
              />
            )}
          </div>

          {!result ? (
            <p className="text-xs text-slate-500">
              Submit sensor parameters on the left to compute a real failure probability and SHAP explanation from the saved Phase 6 XGBoost pipeline.
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Failure Probability</p>
                  <p className="mt-2 text-2xl font-bold text-slate-900">
                    {(result.failure_probability * 100).toFixed(2)}%
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Threshold: {result.threshold_used} · {result.model_name}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                  <p className="text-xs font-medium text-slate-500">Predicted Outcome</p>
                  <p className="mt-2 text-lg font-bold text-slate-900">
                    {result.failure_prediction === 1 ? 'Failure Likely (1)' : 'Normal Operation (0)'}
                  </p>
                  {result.saved_prediction_id && (
                    <p className="mt-1 text-[11px] text-emerald-700 font-medium">
                      Saved to MySQL (Prediction #{result.saved_prediction_id})
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-slate-800">
                    Top Contributing Features (SHAP — {result.shap_output_space})
                  </p>
                  <span className="text-[11px] font-mono text-slate-500">
                    Base value: {result.shap_base_value}
                  </span>
                </div>
                <div className="mt-2.5 space-y-1.5">
                  {result.feature_contributions.slice(0, 5).map((item) => (
                    <div key={item.feature} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700">{item.feature}</span>
                      <span
                        className={`font-mono font-semibold ${
                          item.shap_value >= 0 ? 'text-rose-600' : 'text-emerald-600'
                        }`}
                      >
                        {item.shap_value >= 0 ? '+' : ''}
                        {item.shap_value.toFixed(4)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="text-[11px] text-slate-500">{result.disclaimer}</p>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
