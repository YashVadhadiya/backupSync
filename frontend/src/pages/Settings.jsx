import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import { Save, Loader, HelpCircle, ChevronDown } from 'lucide-react'

function Settings() {
  const { organization, refreshOrganization } = useAuth()
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [showHelp, setShowHelp] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    email: ''
  })

  useEffect(() => {
    if (organization) {
      setFormData({
        name: organization.name || '',
        email: organization.email || ''
      })
    }
  }, [organization])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)
    setMessage('')

    try {
      await api.updateOrganization(organization.id, {
        name: formData.name
      })
      await refreshOrganization()
      setMessage('Settings saved successfully!')
    } catch (error) {
      setMessage(error.message)
    } finally {
      setSaving(false)
    }
  }

  const getPlanBadge = (plan) => {
    const styles = {
      free: 'badge-neutral',
      starter: 'badge-info',
      pro: 'badge-success',
      enterprise: 'badge-success'
    }
    return (
      <span className={`badge ${styles[plan] || 'badge-neutral'}`}>
        {plan.charAt(0).toUpperCase() + plan.slice(1)}
      </span>
    )
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Settings</h1>
          <p className="page-subtitle">Manage your organization settings</p>
        </div>
      </header>

      <div className="page-content">
        <div className="help-box" style={{ marginBottom: '24px' }}>
          <button className="help-toggle" onClick={() => setShowHelp(!showHelp)}>
            <HelpCircle size={20} />
            <span>How to Use Settings</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>The <strong>Settings</strong> page allows you to manage your organization profile and view important information.</p>
              <ul>
                <li><strong>Organization Name:</strong> Change the name of your organization. This is displayed in the dashboard.</li>
                <li><strong>Email:</strong> Your organization email - this cannot be changed. Contact support if you need to update it.</li>
                <li><strong>Plan:</strong> Shows your current pricing plan (Free, Starter, Pro, or Enterprise).</li>
                <li><strong>Organization ID:</strong> This unique ID is used for API authentication. You can copy it using the copy button.</li>
                <li><strong>Delete Organization:</strong> This will permanently delete your organization and all associated data including backup jobs, history, and storage credentials. This action cannot be undone!</li>
              </ul>
              <p><strong>Tip:</strong> Always keep your Organization ID safe. You'll need it to log in to BackupVault.</p>
            </div>
          )}
        </div>

        <div style={{ maxWidth: '600px' }}>
          {message && (
            <div className={`alert ${message.includes('success') ? 'alert-success' : 'alert-danger'}`} style={{ marginBottom: '24px' }}>
              {message}
            </div>
          )}

          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="card-header">
              <h3 className="card-title">Organization</h3>
            </div>
            <div className="card-body">
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label">Organization Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={formData.email}
                    disabled
                    style={{ background: 'var(--gray-50)' }}
                  />
                  <p className="form-hint">Contact support to change your organization email</p>
                </div>

                <div className="form-group">
                  <label className="form-label">Plan</label>
                  <div>
                    {organization && getPlanBadge(organization.plan)}
                  </div>
                </div>

                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? (
                    <>
                      <Loader size={18} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save size={18} />
                      Save Changes
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="card" style={{ marginBottom: '24px' }}>
            <div className="card-header">
              <h3 className="card-title">Organization ID</h3>
            </div>
            <div className="card-body">
              <p className="text-muted mb-4">Use this ID to authenticate with the API</p>
              <div style={{ 
                display: 'flex', 
                gap: '8px',
                alignItems: 'center'
              }}>
                <input
                  type="text"
                  className="form-input font-mono"
                  value={organization?.id || ''}
                  readOnly
                  style={{ flex: 1 }}
                />
                <button
                  className="btn btn-outline btn-icon"
                  onClick={() => navigator.clipboard.writeText(organization?.id || '')}
                >
                  <Save size={18} style={{ transform: 'rotate(-45deg)' }} />
                </button>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Danger Zone</h3>
            </div>
            <div className="card-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <p style={{ fontWeight: 500 }}>Delete Organization</p>
                  <p className="text-muted text-sm">Permanently delete your organization and all data</p>
                </div>
                <button className="btn btn-danger">
                  Delete Organization
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}

export default Settings
