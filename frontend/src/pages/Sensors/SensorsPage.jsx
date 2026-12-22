import {
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  Flame,
  Gauge,
  RotateCw,
  Thermometer,
  Upload,
  Wrench,
} from 'lucide-react'
import { useState } from 'react'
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
import DemoBanner from '../../components/common/DemoBanner'
import FilterDropdown from '../../components/common/FilterDropdown'
import PageHeader from '../../components/common/PageHeader'
import SensorCard from '../../components/machines/SensorCard'
import { useAppState } from '../../context/AppStateContext'
import { SENSOR_TIMESERIES_DATA } from '../../utils/demoData'

const SENSOR_OPTIONS = [
  { value: 'processTemp', label: 'Process Temperature (°C)', color: '#2563eb' },
  { value: 'airTemp', label: 'Air Temperature (°C)', color: '#0ea5e9' },
  { value: 'rotationalSpeed', label: 'Rotational Speed (RPM)', color: '#10b981' },
  { value: 'torque', label: 'Torque (Nm)', color: '#f59e0b' },
  { value: 'toolWear', label: 'Tool Wear (min)', color: '#ef4444' },
  { value: 'vibration', label: 'Vibration (Optional Simulated)', color: '#8b5cf6' },
]

export default function SensorsPage() {
  const { machines } = useAppState()
  const [selectedMachineId, setSelectedMachineId] = useState(machines[0]?.id || 'MCH-101')
  const [dateRange, setDateRange] = useState('24h')
  const [selectedSensor, setSelectedSensor] = useState('processTemp')

  const [csvFile, setCsvFile] = useState(null)
  const [csvError, setCsvError] = useState('')
  const [csvPreview, setCsvPreview] = useState('')

  const activeMachine =
    machines.find((m) => m.id === selectedMachineId) || machines[0]
  const activeSensorMeta =
    SENSOR_OPTIONS.find((s) => s.value === selectedSensor) || SENSOR_OPTIONS[0]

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
      const firstLines = text.split(/\r?\n/).slice(0, 3).join('\n')
      setCsvPreview(firstLines)
    }
    reader.readAsText(file.slice(0, 2048))
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Sensor Monitoring"
        subtitle="Inspect industrial sensor channels, historical trends, and CSV telemetry uploads."
        badge="Demo Telemetry"
      />

      <DemoBanner
        title="Demonstration Readings"
        message="Sensor readings and charts below are static demonstration values. Live streaming and database ingestion will be connected in later phases."
      />

      {/* Controls */}
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
        <FilterDropdown
          label="Machine"
          value={selectedMachineId}
          onChange={setSelectedMachineId}
          options={machines.map((m) => ({
            value: m.id,
            label: `${m.id} — ${m.name}`,
          }))}
        />
        <FilterDropdown
          label="Date Range"
          value={dateRange}
          onChange={setDateRange}
          options={[
            { value: '24h', label: 'Last 24 Hours (Demo)' },
            { value: '7d', label: 'Last 7 Days (Demo)' },
            { value: '30d', label: 'Last 30 Days (Demo)' },
          ]}
        />
        <FilterDropdown
          label="Chart Sensor"
          value={selectedSensor}
          onChange={setSelectedSensor}
          options={SENSOR_OPTIONS.map((s) => ({ value: s.value, label: s.label }))}
        />
      </div>

      {/* Sensor Cards */}
      {activeMachine && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <SensorCard
            label="Air Temperature"
            value={activeMachine.sensors.airTemp}
            unit="°C"
            normalRange="20 – 29 °C"
            isAbnormal={activeMachine.sensors.airTemp > 29}
            icon={Thermometer}
          />
          <SensorCard
            label="Process Temperature"
            value={activeMachine.sensors.processTemp}
            unit="°C"
            normalRange="30 – 42 °C"
            isAbnormal={activeMachine.sensors.processTemp > 42}
            icon={Flame}
          />
          <SensorCard
            label="Rotational Speed"
            value={activeMachine.sensors.rotationalSpeed}
            unit="RPM"
            normalRange="1250 – 1700 RPM"
            isAbnormal={activeMachine.sensors.rotationalSpeed < 1250}
            icon={RotateCw}
          />
          <SensorCard
            label="Torque"
            value={activeMachine.sensors.torque}
            unit="Nm"
            normalRange="25 – 55 Nm"
            isAbnormal={activeMachine.sensors.torque > 55}
            icon={Gauge}
          />
          <SensorCard
            label="Tool Wear"
            value={activeMachine.sensors.toolWear}
            unit="minutes"
            normalRange="0 – 180 min"
            isAbnormal={activeMachine.sensors.toolWear > 180}
            icon={Wrench}
          />
          <SensorCard
            label="Vibration"
            value={activeMachine.sensors.vibration}
            unit="mm/s"
            normalRange="0.5 – 4.5 mm/s"
            isAbnormal={activeMachine.sensors.vibration > 4.5}
            icon={Activity}
            simulatedNote="Optional simulated sensor (not in AI4I dataset)"
          />
        </div>
      )}

      {/* Historical Line Chart */}
      <ChartCard
        title={`Historical Trend — ${activeSensorMeta.label}`}
        subtitle={`Selected asset: ${activeMachine?.name} (${activeMachine?.id}) · Window: ${dateRange}`}
        badge="Demo Data"
      >
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={SENSOR_TIMESERIES_DATA}>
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

      {/* CSV Upload Interface */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
            <FileSpreadsheet className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h3 className="text-sm font-semibold text-slate-900">
              Sensor Telemetry CSV Upload (Client-Side Validation)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Select a `.csv` file to validate format and preview headers. Server-side batch ingestion will be added in Phase 2/3 backend integration.
            </p>

            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                <Upload className="h-4 w-4 text-blue-600" />
                Choose CSV File
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {csvFile && (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {csvFile.name} ({(csvFile.size / 1024).toFixed(2)} KB)
                </span>
              )}
            </div>

            {csvError && (
              <p className="mt-2 text-xs font-medium text-rose-600">{csvError}</p>
            )}

            {csvPreview && (
              <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  CSV Header Preview
                </p>
                <pre className="mt-1 overflow-x-auto text-xs text-slate-700">
                  {csvPreview}
                </pre>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
