import { useState, useEffect } from 'react'
import api from '../services/api'
import { Plus, Trash2, Copy, Key, AlertCircle, CheckCircle, HelpCircle, ChevronDown } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'

function ApiKeys() {
  const [keys, setKeys] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [showKey, setShowKey] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [showHelp, setShowHelp] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    expiresAt: ''
  })

  useEffect(() => {
    loadKeys()
  }, [])

  const loadKeys = async () => {
    try {
      const res = await api.getApiKeys()
      setKeys(res || [])
    } catch (error) {
      console.error('Failed to load:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSaving(true)

    try {
      const data = {
        name: formData.name,
        expiresAt: formData.expiresAt || undefined
      }

      const res = await api.createApiKey(data)
      setShowKey(res.key)
      setShowModal(false)
      setFormData({ name: '', expiresAt: '' })
      loadKeys()
    } catch (error) {
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to revoke this API key?')) return

    setDeleting(id)
    try {
      await api.deleteApiKey(id)
      setKeys(keys.filter(k => k.id !== id))
    } catch (error) {
      alert(error.message)
    } finally {
      setDeleting(null)
    }
  }

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text)
    alert('Copied to clipboard!')
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">API Keys</h1>
          <p className="page-subtitle">Manage API access to your backup system</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          Create API Key
        </button>
      </header>

      <div className="page-content">
        <div className="help-box" style={{ marginBottom: '24px' }}>
          <button className="help-toggle" onClick={() => setShowHelp(!showHelp)}>
            <HelpCircle size={20} />
            <span>How to Use API Keys</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>The <strong>API Keys</strong> page allows you to create and manage API keys for programmatic access to BackupVault. This is useful for developers who want to integrate with our API.</p>
              <ul>
                <li><strong>What is an API Key?</strong> It's a unique code that authenticates your requests when using our API programmatically.</li>
                <li><strong>Create Key:</strong> Click "Create API Key", give it a name (optional), and optionally set an expiration date.</li>
                <li><strong>Copy Key:</strong> Once created, copy the key immediately. You won't be able to see it again after closing the modal!</li>
                <li><strong>Using the Key:</strong> Include your API key in API requests as a header: <code>X-API-Key: sk_live_xxxxx</code></li>
                <li><strong>Revoke Key:</strong> If a key is compromised, click the trash icon to revoke it immediately.</li>
                <li><strong>Expiration:</strong> Keys can expire automatically on a set date, or last forever if no date is selected.</li>
              </ul>
              <p><strong>Important:</strong> Keep your API keys secret! Never share them publicly or commit them to code repositories.</p>
            </div>
          )}
        </div>

        {loading ? (
          <div className="loading-screen">
            <div className="spinner"></div>
          </div>
        ) : keys.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <Key />
              <h3>No API keys</h3>
              <p>Create an API key to access the backup API</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <Plus size={18} />
                Create API Key
              </button>
            </div>
          </div>
        ) : (
          <div className="card">
            <div className="card-body" style={{ padding: 0 }}>
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Created</th>
                      <th>Last Used</th>
                      <th>Expires</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {keys.map((key) => (
                      <tr key={key.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <div style={{
                              width: '36px',
                              height: '36px',
                              borderRadius: '8px',
                              background: 'var(--gray-100)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'var(--gray-600)'
                            }}>
                              <Key size={18} />
                            </div>
                            <span style={{ fontWeight: 500 }}>{key.name || 'Unnamed'}</span>
                          </div>
                        </td>
                        <td className="text-muted text-sm">
                          {format(new Date(key.createdAt), 'MMM d, yyyy')}
                        </td>
                        <td className="text-muted text-sm">
                          {key.lastUsed
                            ? formatDistanceToNow(new Date(key.lastUsed), { addSuffix: true })
                            : 'Never'
                          }
                        </td>
                        <td>
                          {key.expiresAt ? (
                            <span className="text-muted text-sm">
                              {format(new Date(key.expiresAt), 'MMM d, yyyy')}
                            </span>
                          ) : (
                            <span className="badge badge-success">Never</span>
                          )}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-outline btn-icon"
                            onClick={() => handleDelete(key.id)}
                            disabled={deleting === key.id}
                            title="Revoke key"
                            style={{ color: 'var(--danger)' }}
                          >
                            {deleting === key.id ? (
                              <span className="spinner" style={{ width: '16px', height: '16px' }} />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        <div className="card" style={{ marginTop: '24px' }}>
          <div className="card-header">
            <h3 className="card-title">API Usage</h3>
          </div>
          <div className="card-body">
            <p className="text-muted mb-4">Include your API key in the request header:</p>
            <div style={{ 
              background: 'var(--gray-900)', 
              color: 'var(--gray-300)', 
              padding: '16px', 
              borderRadius: 'var(--radius)',
              fontFamily: 'monospace',
              fontSize: '14px'
            }}>
              X-API-Key: sk_live_xxxxxxxxxxxxxxxxxxxxx
            </div>
            <p className="text-muted text-sm mt-4">
              Base URL: <code>http://localhost:3000/v1</code>
            </p>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => { setShowModal(false); setShowKey(null) }}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Create API Key</h3>
              <button className="modal-close" onClick={() => { setShowModal(false); setShowKey(null) }}>✕</button>
            </div>
            {showKey ? (
              <>
                <div className="modal-body">
                  <div className="alert alert-success" style={{ marginBottom: '16px' }}>
                    <CheckCircle size={18} />
                    API Key created successfully!
                  </div>
                  <div className="form-group">
                    <label className="form-label">Your API Key</label>
                    <div style={{ 
                      display: 'flex', 
                      gap: '8px',
                      alignItems: 'center'
                    }}>
                      <input
                        type="text"
                        className="form-input font-mono"
                        value={showKey}
                        readOnly
                        style={{ flex: 1 }}
                      />
                      <button
                        className="btn btn-outline btn-icon"
                        onClick={() => copyToClipboard(showKey)}
                      >
                        <Copy size={18} />
                      </button>
                    </div>
                    <p className="form-hint" style={{ color: 'var(--warning)', marginTop: '8px' }}>
                      <AlertCircle size={14} style={{ display: 'inline', marginRight: '4px' }} />
                      Copy this key now. You won't be able to see it again!
                    </p>
                  </div>
                </div>
                <div className="modal-footer">
                  <button className="btn btn-primary" onClick={() => { setShowModal(false); setShowKey(null) }}>
                    Done
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="modal-body">
                  <div className="form-group">
                    <label className="form-label">Name</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Production API Key"
                    />
                    <p className="form-hint">Optional - helps you identify the key</p>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expires</label>
                    <input
                      type="date"
                      className="form-input"
                      value={formData.expiresAt}
                      onChange={(e) => setFormData({ ...formData, expiresAt: e.target.value })}
                    />
                    <p className="form-hint">Optional - leave empty for no expiration</p>
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary" disabled={saving}>
                    {saving ? 'Creating...' : 'Create Key'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}

export default ApiKeys
