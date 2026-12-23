import {
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  Flame,
  Gauge,
  Plus,
  RotateCw,
  Thermometer,
  Upload,
  Wrench,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import ChartCard from '../../components/charts/ChartCard'
import FilterDropdown from '../../components/common/FilterDropdown'
import Modal from '../../components/common/Modal'
import PageHeader from '../../components/common/PageHeader'
import { EmptyState, ErrorState, LoadingState } from '../../components/common/States'
import SensorCard from '../../components/machines/SensorCard'
import {
  createSensorReading,
  getMachines,
  getMachineSensorHistory,
} from '../../services/api'

const SENSOR_OPTIONS = [
  { value: 'process_temperature', label: 'Process Temperature', color: '#2563eb' },
  { value: 'air_temperature', label: 'Air Temperature', color: '#0ea5e9' },
  { value: 'rotational_speed', label: 'Rotational Speed (RPM)', color: '#10b981' },
  { value: 'torque', label: 'Torque (Nm)', color: '#f59e0b' },
  { value: 'tool_wear', label: 'Tool Wear (min)', color: '#ef4444' },
  { value: 'vibration', label: 'Vibration (Optional)', color: '#8b5cf6' },
]

export default function SensorsPage() {
  const [machines, setMachines] = useState([])
  const [selectedMachineId, setSelectedMachineId] = useState('')
  const [selectedSensor, setSelectedSensor] = useState('process_temperature')
  const [readings, setReadings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [form, setForm] = useState({
    air_temperature: 25.0,
    process_temperature: 36.0,
    rotational_speed: 1500,
    torque: 40.0,
    tool_wear: 45,
    vibration: '',
  })
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState('')

  const [csvFile, setCsvFile] = useState(null)
  const [csvError, setCsvError] = useState('')
  const [csvPreview, setCsvPreview] = useState('')

  useEffect(() => {
    getMachines({ page: 1, page_size: 100 })
      .then((res) => {
        const items = res.items || []
        setMachines(items)
        if (items.length > 0) {
          setSelectedMachineId(String(items[0].id))
        } else {
          setLoading(false)
        }
      })
      .catch((err) => {
        setError(err.response?.data?.detail || 'Failed to load machines.')
        setLoading(false)
      })
  }, [])

  const loadHistory = useCallback(async () => {
    if (!selectedMachineId) return
    setLoading(true)
    setError('')
    try {
      const res = await getMachineSensorHistory(selectedMachineId, {
        page: 1,
        page_size: 50,
      })
      setReadings((res.items || []).slice().reverse())
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to load sensor readings.')
    } finally {
      setLoading(false)
    }
  }, [selectedMachineId])

  useEffect(() => {
    loadHistory()
  }, [loadHistory])

  const handleRecordSubmit = async (e) => {
    e.preventDefault()
    if (!selectedMachineId) return
    setSaving(true)
    setFormError('')
    try {
      await createSensorReading({
        machine_id: Number(selectedMachineId),
        air_temperature: Number(form.air_temperature),
        process_temperature: Number(form.process_temperature),
        rotational_speed: Number(form.rotational_speed),
        torque: Number(form.torque),
        tool_wear: Number(form.tool_wear),
        vibration: form.vibration === '' ? null : Number(form.vibration),
      })
      setModalOpen(false)
      await loadHistory()
    } catch (err) {
      setFormError(err.response?.data?.detail || 'Failed to save sensor reading.')
    } finally {
      setSaving(false)
    }
  }

  const handleFileChange = (e) => {
    const file = e.target.files?.[0]
    setCsvError('')
    setCsvPreview('')
    if (!file) {
      setCsvFile(null)
      return
    }
    if (!file.name.toLowerCase().endsWith('.csv')) {
      setCsvFile(null)
      setCsvError('Invalid file type. Please select a .csv file.')
      return
    }
    if (file.size === 0) {
      setCsvFile(null)
      setCsvError('The selected CSV file is empty.')
      return
    }
    setCsvFile(file)
    const reader = new FileReader()
    reader.onload = (evt) => {
      const text = String(evt.target?.result || '')
      setCsvPreview(text.split(/\r?\n/).slice(0, 3).join('\n'))
    }
    reader.readAsText(file.slice(0, 2048))
  }

  const latest = readings.length > 0 ? readings[readings.length - 1] : null
  const activeSensorMeta =
    SENSOR_OPTIONS.find((s) => s.value === selectedSensor) || SENSOR_OPTIONS[0]

  const chartData = readings.map((r) => ({
    time: new Date(r.recorded_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...r,
  }))

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sensor Monitoring"
        subtitle="Inspect stored industrial sensor channels and record new telemetry into MySQL."
        actions={
          selectedMachineId && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Record Reading
            </button>
          )
        }
      />

      {error && <ErrorState title="Sensor Load Error" message={error} onRetry={loadHistory} />}

      {machines.length === 0 && !loading ? (
        <EmptyState
          title="No machines registered"
          description="Register a machine in Machine Management before recording sensor telemetry."
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <FilterDropdown
              label="Machine"
              value={selectedMachineId}
              onChange={setSelectedMachineId}
              options={machines.map((m) => ({
                value: String(m.id),
                label: `${m.machine_code} — ${m.machine_name}`,
              }))}
            />
            <FilterDropdown
              label="Chart Sensor"
              value={selectedSensor}
              onChange={setSelectedSensor}
              options={SENSOR_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
            />
          </div>

          {loading ? (
            <LoadingState message="Loading sensor readings from MySQL..." />
          ) : !latest ? (
            <EmptyState
              title="No readings recorded for this machine"
              description="Click 'Record Reading' to store a sensor reading in MySQL."
            />
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <SensorCard
                  label="Air Temperature"
                  value={latest.air_temperature}
                  unit="°C / K"
                  icon={Thermometer}
                />
                <SensorCard
                  label="Process Temperature"
                  value={latest.process_temperature}
                  unit="°C / K"
                  icon={Flame}
                />
                <SensorCard
                  label="Rotational Speed"
                  value={latest.rotational_speed}
                  unit="RPM"
                  icon={RotateCw}
                />
                <SensorCard
                  label="Torque"
                  value={latest.torque}
                  unit="Nm"
                  icon={Gauge}
                />
                <SensorCard
                  label="Tool Wear"
                  value={latest.tool_wear}
                  unit="minutes"
                  icon={Wrench}
                />
                <SensorCard
                  label="Vibration"
                  value={latest.vibration ?? '—'}
                  unit="mm/s"
                  icon={Activity}
                  simulatedNote="Optional sensor (not in AI4I dataset)"
                />
              </div>

              <ChartCard
                title={`Historical Trend — ${activeSensorMeta.label}`}
                subtitle={`${readings.length} recorded reading(s) in MySQL`}
              >
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="time" tick={{ fontSize: 12, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 12, fill: '#64748b' }} />
                      <Tooltip />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey={activeSensorMeta.value}
                        name={activeSensorMeta.label}
                        stroke={activeSensorMeta.color}
                        strokeWidth={2.5}
                        dot={{ r: 3 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </ChartCard>
            </>
          )}
        </>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Sensor CSV Format Validator
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Select a `.csv` file to validate format and inspect headers client-side.
            </p>
            <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-4 w-4 text-blue-600" />
                Choose CSV File
                <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
              </label>
              {csvFile && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {csvFile.name} ({(csvFile.size / 1024).toFixed(2)} KB)
                </span>
              )}
            </div>
            {csvError && <p className="mt-2 text-xs font-medium text-rose-600">{csvError}</p>}
            {csvPreview && (
              <pre className="mt-3 overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                {csvPreview}
              </pre>
            )}
          </div>
        </div>
      </section>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title="Record Sensor Reading">
        <form onSubmit={handleRecordSubmit} className="space-y-4">
          {formError && <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">{formError}</p>}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">Air Temp (°C)</label>
              <input type="number" step="0.1" value={form.air_temperature} onChange={(e) => setForm({ ...form, air_temperature: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Process Temp (°C)</label>
              <input type="number" step="0.1" value={form.process_temperature} onChange={(e) => setForm({ ...form, process_temperature: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Rotational Speed (RPM)</label>
              <input type="number" step="1" value={form.rotational_speed} onChange={(e) => setForm({ ...form, rotational_speed: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Torque (Nm)</label>
              <input type="number" step="0.1" value={form.torque} onChange={(e) => setForm({ ...form, torque: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Tool Wear (min)</label>
              <input type="number" step="1" value={form.tool_wear} onChange={(e) => setForm({ ...form, tool_wear: e.target.value })} className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700">Vibration (Optional)</label>
              <input type="number" step="0.1" value={form.vibration} onChange={(e) => setForm({ ...form, vibration: e.target.value })} placeholder="Optional" className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            </div>
          </div>
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 cursor-pointer">Cancel</button>
            <button type="submit" disabled={saving} className="rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
              {saving ? 'Saving...' : 'Save Reading'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
