import { useState, useEffect } from 'react'
import api from '../services/api'
import { Plus, Trash2, RefreshCw, HardDrive, Server, AlertCircle, HelpCircle, ChevronDown } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'

function Storage() {
  const [credentials, setCredentials] = useState([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [testing, setTesting] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(null)
  const [showHelp, setShowHelp] = useState(false)
  const [formData, setFormData] = useState({
    type: 'sftp',
    name: '',
    host: '',
    port: 22,
    username: '',
    password: '',
    remotePath: '/backups'
  })

  useEffect(() => {
    loadCredentials()
  }, [])

  const loadCredentials = async () => {
    try {
      const res = await api.getStorageCredentials()
      setCredentials(res || [])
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
      const credentials = {
        host: formData.host,
        port: formData.port,
        username: formData.username,
        password: formData.password,
        remotePath: formData.remotePath
      }

      await api.createStorageCredential({
        type: formData.type,
        name: formData.name,
        credentials
      })

      setShowModal(false)
      setFormData({
        type: 'sftp',
        name: '',
        host: '',
        port: 22,
        username: '',
        password: '',
        remotePath: '/backups'
      })
      loadCredentials()
    } catch (error) {
      alert(error.message)
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this credential?')) return

    setDeleting(id)
    try {
      await api.deleteStorageCredential(id)
      setCredentials(credentials.filter(c => c.id !== id))
    } catch (error) {
      alert(error.message)
    } finally {
      setDeleting(null)
    }
  }

  const handleTest = async (id) => {
    setTesting(id)
    try {
      const result = await api.testStorageCredential(id)
      if (result.success) {
        alert('Connection successful!')
      } else {
        alert(`Connection failed: ${result.error}`)
      }
    } catch (error) {
      alert(error.message)
    } finally {
      setTesting(null)
    }
  }

  const getTypeIcon = (type) => {
    return type === 'gdrive' ? <HardDrive size={20} /> : <Server size={20} />
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Storage</h1>
          <p className="page-subtitle">Manage storage credentials and connections</p>
        </div>
        <button className="btn btn-primary" onClick={() => setShowModal(true)}>
          <Plus size={18} />
          Add Storage
        </button>
      </header>

      <div className="page-content">
        <div className="help-box" style={{ marginBottom: '24px' }}>
          <button className="help-toggle" onClick={() => setShowHelp(!showHelp)}>
            <HelpCircle size={20} />
            <span>How to Use Storage</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>The <strong>Storage</strong> page is where you add and manage the locations where your backups will be stored. This is the first step before creating backup jobs.</p>
              <ul>
                <li><strong>Why needed?</strong> Before you can create backup jobs, you need at least one storage location to save your backups.</li>
                <li><strong>SFTP Server:</strong> Connect to any remote server that supports SFTP (SSH File Transfer Protocol). You'll need the server hostname/IP, port (usually 22), username, and password.</li>
                <li><strong>Google Drive:</strong> Store backups directly to your Google Drive. You'll need to authenticate with your Google account.</li>
                <li><strong>Test Connection:</strong> After adding storage, click the refresh icon to test if the connection works.</li>
                <li><strong>Remote Path:</strong> The folder on your SFTP server where backups will be saved. Default is /backups.</li>
                <li><strong>Delete:</strong> You can remove storage connections that you no longer need.</li>
              </ul>
              <p><strong>Quick Start:</strong> Click "Add Storage", enter your SFTP server details (host, username, password), and click "Add Storage". Then test the connection to make sure it works!</p>
            </div>
          )}
        </div>

        {loading ? (
          <div className="loading-screen">
            <div className="spinner"></div>
          </div>
        ) : credentials.length === 0 ? (
          <div className="card">
            <div className="empty-state">
              <HardDrive />
              <h3>No storage credentials</h3>
              <p>Add storage credentials to use in your backup jobs</p>
              <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                <Plus size={18} />
                Add Storage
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
                      <th>Type</th>
                      <th>Last Validated</th>
                      <th>Created</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {credentials.map((cred) => (
                      <tr key={cred.id}>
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
                              {getTypeIcon(cred.type)}
                            </div>
                            <span style={{ fontWeight: 500 }}>{cred.name}</span>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-neutral">
                            {cred.type.toUpperCase()}
                          </span>
                        </td>
                        <td className="text-muted text-sm">
                          {cred.lastValidated
                            ? formatDistanceToNow(new Date(cred.lastValidated), { addSuffix: true })
                            : 'Never'
                          }
                        </td>
                        <td className="text-muted text-sm">
                          {format(new Date(cred.createdAt), 'MMM d, yyyy')}
                        </td>
                        <td>
                          <div className="table-actions">
                            <button
                              className="btn btn-sm btn-outline btn-icon"
                              onClick={() => handleTest(cred.id)}
                              disabled={testing === cred.id}
                              title="Test connection"
                            >
                              {testing === cred.id ? (
                                <RefreshCw size={16} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                              ) : (
                                <RefreshCw size={16} />
                              )}
                            </button>
                            <button
                              className="btn btn-sm btn-outline btn-icon"
                              onClick={() => handleDelete(cred.id)}
                              disabled={deleting === cred.id}
                              title="Delete"
                              style={{ color: 'var(--danger)' }}
                            >
                              {deleting === cred.id ? (
                                <RefreshCw size={16} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                              ) : (
                                <Trash2 size={16} />
                              )}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3 className="modal-title">Add Storage Credential</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>✕</button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Storage Type *</label>
                  <select
                    className="form-input form-select"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  >
                    <option value="sftp">SFTP Server</option>
                    <option value="gdrive">Google Drive</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Name *</label>
                  <input
                    type="text"
                    className="form-input"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="My Backup Server"
                    required
                  />
                </div>

                {formData.type === 'sftp' ? (
                  <>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Host *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={formData.host}
                          onChange={(e) => setFormData({ ...formData, host: e.target.value })}
                          placeholder="backup.example.com"
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Port</label>
                        <input
                          type="number"
                          className="form-input"
                          value={formData.port}
                          onChange={(e) => setFormData({ ...formData, port: parseInt(e.target.value) })}
                        />
                      </div>
                    </div>
                    <div className="form-row">
                      <div className="form-group">
                        <label className="form-label">Username *</label>
                        <input
                          type="text"
                          className="form-input"
                          value={formData.username}
                          onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                          required
                        />
                      </div>
                      <div className="form-group">
                        <label className="form-label">Password *</label>
                        <input
                          type="password"
                          className="form-input"
                          value={formData.password}
                          onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Default Remote Path</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.remotePath}
                        onChange={(e) => setFormData({ ...formData, remotePath: e.target.value })}
                        placeholder="/backups"
                      />
                    </div>
                  </>
                ) : (
                  <div className="alert alert-info">
                    <AlertCircle size={18} />
                    Google Drive authentication will be handled separately. Save this credential and then test to authenticate.
                  </div>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setShowModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving...' : 'Add Storage'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}

export default Storage
