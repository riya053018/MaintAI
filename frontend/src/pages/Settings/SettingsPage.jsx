import { Bell, CheckCircle2, Info, Layout, Server, Shield, User } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import BackendStatusCard from '../../components/BackendStatusCard'
import DemoBanner from '../../components/common/DemoBanner'
import PageHeader from '../../components/common/PageHeader'
import { useAppState } from '../../context/AppStateContext'
import { useAuth } from '../../context/AuthContext'
import { useBackendHealth } from '../../hooks/useBackendHealth'

const TABS = [
  { id: 'profile', label: 'Profile Settings', icon: User },
  { id: 'account', label: 'Account Preferences', icon: Shield },
  { id: 'notifications', label: 'Notification Preferences', icon: Bell },
  { id: 'dashboard', label: 'Dashboard Preferences', icon: Layout },
  { id: 'system', label: 'System Information', icon: Server },
  { id: 'about', label: 'About MaintAI', icon: Info },
]

export default function SettingsPage() {
  const { user, isAdmin } = useAuth()
  const { preferences, setPreferences } = useAppState()
  const { health, loading, error, lastChecked, refresh } = useBackendHealth()
  const [activeTab, setActiveTab] = useState('profile')
  const [savedNotice, setSavedNotice] = useState(false)

  const updatePref = (key, value) => {
    setPreferences((prev) => ({ ...prev, [key]: value }))
    setSavedNotice(true)
    setTimeout(() => setSavedNotice(false), 2000)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        subtitle="Manage frontend demonstration preferences and inspect live system connectivity."
        badge="Frontend Preferences"
      />

      <DemoBanner
        title="Local Session Preferences vs Server Settings"
        message="Profile, notification, and dashboard toggles below update frontend React state for demonstration only. Server-persisted user accounts and settings will be added in later backend phases."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
        {/* Tabs Navigation */}
        <nav className="rounded-xl border border-slate-200 bg-white p-2 shadow-xs h-fit space-y-1">
          {TABS.map((tab) => {
            const Icon = tab.icon
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`flex w-full items-center gap-2.5 rounded-lg px-3 py-2.5 text-left text-xs font-medium transition cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-700 hover:bg-slate-100'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {tab.label}
              </button>
            )
          })}
        </nav>

        {/* Tab Content */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs lg:col-span-3 space-y-5">
          {savedNotice && (
            <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-800">
              <CheckCircle2 className="h-4 w-4" />
              Frontend preference updated for this session.
            </div>
          )}

          {activeTab === 'profile' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Authenticated Profile
              </h3>
              <p className="text-xs text-slate-500">
                Loaded from MySQL via <code className="rounded bg-slate-100 px-1 py-0.5 text-blue-700">/api/auth/me</code>.
              </p>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Full Name
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.full_name || ''}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Assigned Role
                  </label>
                  <input
                    type="text"
                    readOnly
                    value={user?.role || ''}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Email Address
                  </label>
                  <input
                    type="email"
                    readOnly
                    value={user?.email || ''}
                    className="mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700"
                  />
                </div>
              </div>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Account &amp; Security Status
              </h3>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 space-y-2">
                <p>
                  <strong>Authentication:</strong> Active (JWT Bearer Token + Argon2)
                </p>
                <p>
                  <strong>Account Status:</strong> {user?.is_active ? 'Active' : 'Inactive'}
                </p>
                <p>
                  <strong>Role Permissions:</strong> {user?.role}
                </p>
              </div>
              {isAdmin && (
                <Link
                  to="/users"
                  className="inline-flex items-center rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Open Admin User Management
                </Link>
              )}
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Notification Preferences (Frontend-Only)
              </h3>
              <div className="space-y-3">
                {[
                  {
                    key: 'criticalPushAlerts',
                    label: 'Critical Equipment Alerts',
                    desc: 'Highlight critical threshold alerts in the notification bell.',
                  },
                  {
                    key: 'emailAlerts',
                    label: 'Email Alert Digests (UI Preference)',
                    desc: 'Toggle email alert preference (server delivery pending backend phase).',
                  },
                  {
                    key: 'weeklyDigest',
                    label: 'Weekly Maintenance Summary',
                    desc: 'Toggle weekly summary preference.',
                  },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-900">{item.label}</p>
                      <p className="text-xs text-slate-500">{item.desc}</p>
                    </div>
                    <input
                      type="checkbox"
                      checked={Boolean(preferences[item.key])}
                      onChange={(e) => updatePref(item.key, e.target.checked)}
                      className="h-4 w-4 accent-blue-600 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'dashboard' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                Dashboard Preferences (Frontend-Only)
              </h3>

              <div>
                <label className="block text-xs font-medium text-slate-700">
                  Theme Preference
                </label>
                <select
                  value={preferences.themePreference}
                  onChange={(e) => updatePref('themePreference', e.target.value)}
                  className="mt-1 w-full max-w-xs rounded-lg border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="Industrial Light (Default)">
                    Industrial Light (Default)
                  </option>
                  <option value="High-Contrast Slate (Preview)">
                    High-Contrast Slate (Preview)
                  </option>
                </select>
              </div>

              <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-900">Compact Machine Tables</p>
                  <p className="text-xs text-slate-500">
                    Reduce row padding in Machine Management tables.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.compactTables}
                  onChange={(e) => updatePref('compactTables', e.target.checked)}
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between rounded-lg border border-slate-200 p-3.5 cursor-pointer hover:bg-slate-50">
                <div>
                  <p className="text-sm font-medium text-slate-900">Show Demonstration Banners</p>
                  <p className="text-xs text-slate-500">
                    Display informational demo-data banners on the Overview Dashboard.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={preferences.showDemoBanner}
                  onChange={(e) => updatePref('showDemoBanner', e.target.checked)}
                  className="h-4 w-4 accent-blue-600 cursor-pointer"
                />
              </label>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-4">
              <h3 className="text-base font-semibold text-slate-900">
                System Information
              </h3>
              <p className="text-xs text-slate-600">
                Live connectivity check against{' '}
                <code className="rounded bg-slate-100 px-1.5 py-0.5 text-blue-700">
                  {import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'}
                </code>
              </p>
              <BackendStatusCard
                health={health}
                loading={loading}
                error={error}
                lastChecked={lastChecked}
                onRefresh={refresh}
              />
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-3">
              <h3 className="text-base font-semibold text-slate-900">About MaintAI</h3>
              <p className="text-sm leading-relaxed text-slate-600">
                <strong>MaintAI</strong> — Intelligent Industrial Predictive Maintenance and Equipment Health Monitoring Platform.
              </p>
              <ul className="space-y-1.5 text-xs text-slate-600">
                <li>• <strong>Phase 1:</strong> Project initialization, FastAPI health API, and React/Vite setup (Complete).</li>
                <li>• <strong>Phase 2:</strong> Complete industrial SaaS frontend UI/UX with all 13 pages and reusable components (Current).</li>
                <li>• <strong>Phase 3+:</strong> MySQL ORM persistence, authentication, AI4I &amp; NASA C-MAPSS ML/DL models, and SHAP explainability (Planned).</li>
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
