import { Activity, Cpu, Info, Play } from 'lucide-react'
import { useState } from 'react'
import DemoBanner from '../../components/common/DemoBanner'
import PageHeader from '../../components/common/PageHeader'
import StatusBadge from '../../components/common/StatusBadge'
import { useAppState } from '../../context/AppStateContext'

export default function FailurePredictionPage() {
  const { machines } = useAppState()
  const [selectedMachineId, setSelectedMachineId] = useState(machines[0]?.id || 'MCH-101')
  const selectedMachine = machines.find((m) => m.id === selectedMachineId) || machines[0]

  const [inputs, setInputs] = useState({
    airTemp: selectedMachine?.sensors.airTemp ?? 25.0,
    processTemp: selectedMachine?.sensors.processTemp ?? 35.5,
    rotationalSpeed: selectedMachine?.sensors.rotationalSpeed ?? 1500,
    torque: selectedMachine?.sensors.torque ?? 40.0,
    toolWear: selectedMachine?.sensors.toolWear ?? 50,
  })
  const [errors, setErrors] = useState({})
  const [previewTriggered, setPreviewTriggered] = useState(false)

  const handleMachineChange = (id) => {
    setSelectedMachineId(id)
    const m = machines.find((item) => item.id === id)
    if (m) {
      setInputs({ ...m.sensors })
    }
    setPreviewTriggered(false)
  }

  const validate = () => {
    const errs = {}
    Object.entries(inputs).forEach(([key, val]) => {
      if (val === '' || Number.isNaN(Number(val))) {
        errs[key] = 'Enter a valid numeric value.'
      }
    })
    setErrors(errs)
    return Object.keys(errs).length === 0
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    if (!validate()) return
    setPreviewTriggered(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Failure Prediction"
        subtitle="Submit AI4I-compatible sensor parameters to preview the future ML failure classification workflow."
        badge="ML Integration Pending"
      />

      <DemoBanner
        tone="amber"
        title="Preview State — ML Model Not Yet Connected"
        message="Trained failure classification models (Logistic Regression, Random Forest, XGBoost) will be connected in Phase 3. Submitting this form displays the reserved prediction layout without fabricating probabilities."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Input Form */}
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

          <div>
            <label className="block text-xs font-medium text-slate-700">
              Target Machine
            </label>
            <select
              value={selectedMachineId}
              onChange={(e) => handleMachineChange(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            >
              {machines.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.id} — {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Air Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={inputs.airTemp}
                onChange={(e) => setInputs({ ...inputs, airTemp: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.airTemp && <p className="mt-1 text-xs text-rose-600">{errors.airTemp}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Process Temperature (°C)
              </label>
              <input
                type="number"
                step="0.1"
                value={inputs.processTemp}
                onChange={(e) => setInputs({ ...inputs, processTemp: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.processTemp && <p className="mt-1 text-xs text-rose-600">{errors.processTemp}</p>}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Rotational Speed (RPM)
              </label>
              <input
                type="number"
                step="1"
                value={inputs.rotationalSpeed}
                onChange={(e) => setInputs({ ...inputs, rotationalSpeed: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.rotationalSpeed && (
                <p className="mt-1 text-xs text-rose-600">{errors.rotationalSpeed}</p>
              )}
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
                value={inputs.toolWear}
                onChange={(e) => setInputs({ ...inputs, toolWear: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
              {errors.toolWear && <p className="mt-1 text-xs text-rose-600">{errors.toolWear}</p>}
            </div>
          </div>

          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-700 cursor-pointer"
          >
            <Play className="h-4 w-4" />
            Run Prediction
          </button>
        </form>

        {/* Reserved Result Layout */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-blue-600" />
              <h3 className="text-sm font-semibold text-slate-900">
                Prediction Result Layout (Reserved)
              </h3>
            </div>
            <StatusBadge status="Preview" variant="info" />
          </div>

          {previewTriggered && (
            <div className="rounded-lg border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
              <div className="flex items-start gap-2">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                <span>
                  Preview validated for <strong>{selectedMachine?.id}</strong>. Live inference is disabled until Phase 3 ML model serving is integrated; no synthetic probability is generated.
                </span>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Failure Probability</p>
              <p className="mt-2 text-lg font-bold text-slate-700">
                Pending ML Model
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Awaiting Phase 3 classifier output
              </p>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="text-xs font-medium text-slate-500">Risk Classification</p>
              <div className="mt-2">
                <StatusBadge status="Awaiting Model" variant="info" />
              </div>
              <p className="mt-2 text-[11px] text-slate-500">
                Healthy / Warning / Critical tier
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-800">
              Prediction Explanation
            </p>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Once connected to the FastAPI inference endpoint, this section will summarize the model&apos;s classification decision and recommended maintenance action for the submitted sensor snapshot.
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <p className="text-xs font-semibold text-slate-800">
              Important Contributing Features (Reserved)
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
              <li>• Torque (Nm) — awaiting SHAP attribution</li>
              <li>• Process Temperature (°C) — awaiting SHAP attribution</li>
              <li>• Tool Wear (min) — awaiting SHAP attribution</li>
              <li>• Rotational Speed (RPM) — awaiting SHAP attribution</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
