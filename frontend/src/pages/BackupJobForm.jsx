import { useState, useEffect } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import api from '../services/api'
import { ArrowLeft, Save, Loader, HelpCircle, ChevronDown } from 'lucide-react'

function BackupJobForm() {
  const { id } = useParams()
  const navigate = useNavigate()
  const isEditing = !!id

  const [loading, setLoading] = useState(isEditing)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [storageCredentials, setStorageCredentials] = useState([])
  const [showHelp, setShowHelp] = useState(false)

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    jobType: 'db',
    sourceType: 'mysql',
    sourceConfig: {
      host: '',
      port: 3300,
      database: '',
      username: '',
      password: '',
      tables: []
    },
    storageType: 'sftp',
    storageConfig: {
      credentialId: '',
      folderId: '',
      remotePath: '/backups'
    },
    scheduleCron: '',
    retentionConfig: {
      enabled: false,
      defaultRetention: '7d'
    },
    notifications: {
      telegram: ''
    },
    isActive: true
  })

  useEffect(() => {
    loadStorageCredentials()
    if (isEditing) {
      loadJob()
    }
  }, [id])

  const loadJob = async () => {
    try {
      const job = await api.getBackupJob(id)
      setFormData({
        ...job,
        sourceConfig: {
          ...job.sourceConfig,
          tables: job.sourceConfig?.tables || []
        }
      })
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  const loadStorageCredentials = async () => {
    try {
      const res = await api.getStorageCredentials()
      setStorageCredentials(res || [])
    } catch (err) {
      console.error('Failed to load storage credentials:', err)
    }
  }

  const handleChange = (field, value) => {
    if (field.includes('.')) {
      const [parent, child] = field.split('.')
      setFormData(prev => ({
        ...prev,
        [parent]: {
          ...prev[parent],
          [child]: value
        }
      }))
    } else {
      setFormData(prev => ({ ...prev, [field]: value }))
    }
  }

  const handleSourceConfigChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      sourceConfig: {
        ...prev.sourceConfig,
        [field]: value
      }
    }))
  }

  const handleStorageConfigChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      storageConfig: {
        ...prev.storageConfig,
        [field]: value
      }
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSaving(true)

    try {
      const data = {
        ...formData,
        sourceConfig: {
          ...formData.sourceConfig,
          tables: formData.sourceConfig.tables 
            ? formData.sourceConfig.tables.split(',').map(t => t.trim()).filter(Boolean)
            : []
        }
      }

      if (isEditing) {
        await api.updateBackupJob(id, data)
      } else {
        await api.createBackupJob(data)
      }

      navigate('/app/jobs')
    } catch (err) {
      setError(err.message)
    } finally {
      setSaving(false)
    }
  }

  const cronOptions = [
    { value: '', label: 'Manual (no schedule)' },
    { value: '0 2 * * *', label: 'Daily at 2:00 AM' },
    { value: '0 */6 * * *', label: 'Every 6 hours' },
    { value: '0 */12 * * *', label: 'Twice daily' },
    { value: '0 0 * * 0', label: 'Weekly (Sunday)' },
    { value: '0 0 1 * *', label: 'Monthly' },
  ]

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading job...</p>
      </div>
    )
  }

  return (
    <>
      <header className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
          <Link to="/app/jobs" className="btn btn-icon btn-outline">
            <ArrowLeft size={20} />
          </Link>
          <div>
            <h1 className="page-title">{isEditing ? 'Edit Backup Job' : 'New Backup Job'}</h1>
            <p className="page-subtitle">{isEditing ? 'Update backup configuration' : 'Configure a new backup job'}</p>
          </div>
        </div>
      </header>

      <div className="page-content">
        <div className="help-box" style={{ marginBottom: '24px' }}>
          <button className="help-toggle" onClick={() => setShowHelp(!showHelp)}>
            <HelpCircle size={20} />
            <span>How to Create a Backup Job</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>This page helps you create or edit a backup job. A backup job defines <strong>what</strong> to backup, <strong>when</strong> to run, and <strong>where</strong> to store.</p>
              <ul>
                <li><strong>Job Name:</strong> A friendly name to identify your backup job.</li>
                <li><strong>Backup Type:</strong> Choose "Database" for MySQL/PostgreSQL backups, or "Files" for folder backups.</li>
                <li><strong>Source:</strong> Enter your database connection details (host, port, database name, username, password) or the folder path you want to backup.</li>
                <li><strong>Storage:</strong> Select where to store the backup. You must first add storage in the Storage section!</li>
                <li><strong>Schedule:</strong> Choose how often to run the backup automatically. Leave empty for manual-only backups.</li>
                <li><strong>Enable Job:</strong> Keep this checked to allow the job to run. Uncheck to pause it.</li>
                <li><strong>Notifications:</strong> Optionally add your Telegram chat ID to receive backup status updates.</li>
                <li><strong>Retention:</strong> Enable this to automatically delete old backups after a certain period.</li>
              </ul>
              <p><strong>Important:</strong> Before creating a job, make sure you have added at least one Storage connection in the Storage section!</p>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div className="alert alert-danger" style={{ marginBottom: '24px' }}>
              {error}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px' }}>
            <div>
              <div className="card" style={{ marginBottom: '24px' }}>
                <div className="card-header">
                  <h3 className="card-title">Basic Information</h3>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">Job Name *</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.name}
                      onChange={(e) => handleChange('name', e.target.value)}
                      placeholder="e.g., Production Database Backup"
                      required
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">Description</label>
                    <textarea
                      className="form-input"
                      value={formData.description}
                      onChange={(e) => handleChange('description', e.target.value)}
                      placeholder="Optional description..."
                      rows={3}
                    />
                  </div>

                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Backup Type *</label>
                      <select
                        className="form-input form-select"
                        value={formData.jobType}
                        onChange={(e) => handleChange('jobType', e.target.value)}
                      >
                        <option value="db">Database</option>
                        <option value="file">Files/Directory</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Source Type *</label>
                      <select
                        className="form-input form-select"
                        value={formData.sourceType}
                        onChange={(e) => handleChange('sourceType', e.target.value)}
                      >
                        {formData.jobType === 'db' ? (
                          <>
                            <option value="mysql">MySQL</option>
                            <option value="postgresql">PostgreSQL</option>
                          </>
                        ) : (
                          <option value="directory">Directory</option>
                        )}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: '24px' }}>
                <div className="card-header">
                  <h3 className="card-title">
                    {formData.jobType === 'db' ? 'Database Configuration' : 'Source Directory'}
                  </h3>
                </div>
                <div className="card-body">
                  {formData.jobType === 'db' ? (
                    <>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Host *</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formData.sourceConfig.host}
                            onChange={(e) => handleSourceConfigChange('host', e.target.value)}
                            placeholder="localhost"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Port</label>
                          <input
                            type="number"
                            className="form-input"
                            value={formData.sourceConfig.port}
                            onChange={(e) => handleSourceConfigChange('port', parseInt(e.target.value))}
                            placeholder={formData.sourceType === 'mysql' ? '3300' : '5432'}
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Database Name *</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formData.sourceConfig.database}
                            onChange={(e) => handleSourceConfigChange('database', e.target.value)}
                            placeholder="my_database"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Tables (comma-separated)</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formData.sourceConfig.tables?.join(', ') || ''}
                            onChange={(e) => handleSourceConfigChange('tables', e.target.value)}
                            placeholder="users, orders, products (leave empty for all tables)"
                          />
                        </div>
                      </div>
                      <div className="form-row">
                        <div className="form-group">
                          <label className="form-label">Username *</label>
                          <input
                            type="text"
                            className="form-input"
                            value={formData.sourceConfig.username}
                            onChange={(e) => handleSourceConfigChange('username', e.target.value)}
                            placeholder="root"
                            required
                          />
                        </div>
                        <div className="form-group">
                          <label className="form-label">Password *</label>
                          <input
                            type="password"
                            className="form-input"
                            value={formData.sourceConfig.password}
                            onChange={(e) => handleSourceConfigChange('password', e.target.value)}
                            placeholder="••••••••"
                            required
                          />
                        </div>
                      </div>
                    </>
                  ) : (
                    <div className="form-group">
                      <label className="form-label">Directory Path *</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.sourceConfig.path || ''}
                        onChange={(e) => handleSourceConfigChange('path', e.target.value)}
                        placeholder="/var/www/html"
                        required
                      />
                      <p className="form-hint">Absolute path to the directory you want to backup</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3 className="card-title">Storage Configuration</h3>
                </div>
                <div className="card-body">
                  <div className="form-row">
                    <div className="form-group">
                      <label className="form-label">Storage Type *</label>
                      <select
                        className="form-input form-select"
                        value={formData.storageType}
                        onChange={(e) => handleChange('storageType', e.target.value)}
                      >
                        <option value="sftp">SFTP Server</option>
                        <option value="gdrive">Google Drive</option>
                      </select>
                    </div>
                    <div className="form-group">
                      <label className="form-label">Credential *</label>
                      <select
                        className="form-input form-select"
                        value={formData.storageConfig.credentialId}
                        onChange={(e) => handleStorageConfigChange('credentialId', e.target.value)}
                        required
                      >
                        <option value="">Select credential...</option>
                        {storageCredentials.map(cred => (
                          <option key={cred.id} value={cred.id}>
                            {cred.name} ({cred.type})
                          </option>
                        ))}
                      </select>
                      <p className="form-hint">
                        <Link to="/app/storage">Add new credential</Link>
                      </p>
                    </div>
                  </div>
                  
                  {formData.storageType === 'sftp' && (
                    <div className="form-group">
                      <label className="form-label">Remote Path</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.storageConfig.remotePath}
                        onChange={(e) => handleStorageConfigChange('remotePath', e.target.value)}
                        placeholder="/backups"
                      />
                    </div>
                  )}

                  {formData.storageType === 'gdrive' && (
                    <div className="form-group">
                      <label className="form-label">Folder ID</label>
                      <input
                        type="text"
                        className="form-input"
                        value={formData.storageConfig.folderId}
                        onChange={(e) => handleStorageConfigChange('folderId', e.target.value)}
                        placeholder="1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
                      />
                      <p className="form-hint">Leave empty to upload to root of Google Drive</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div>
              <div className="card" style={{ marginBottom: '24px' }}>
                <div className="card-header">
                  <h3 className="card-title">Schedule</h3>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">Run Schedule</label>
                    <select
                      className="form-input form-select"
                      value={formData.scheduleCron}
                      onChange={(e) => handleChange('scheduleCron', e.target.value)}
                    >
                      {cronOptions.map(opt => (
                        <option key={opt.value} value={opt.value}>{opt.label}</option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">
                      <input
                        type="checkbox"
                        checked={formData.isActive}
                        onChange={(e) => handleChange('isActive', e.target.checked)}
                        style={{ marginRight: '8px' }}
                      />
                      Enable this job
                    </label>
                  </div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: '24px' }}>
                <div className="card-header">
                  <h3 className="card-title">Notifications</h3>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">Telegram Chat ID</label>
                    <input
                      type="text"
                      className="form-input"
                      value={formData.notifications.telegram || ''}
                      onChange={(e) => handleChange('notifications', { ...formData.notifications, telegram: e.target.value })}
                      placeholder="123456789"
                    />
                    <p className="form-hint">Get your chat ID from @userinfobot</p>
                  </div>
                </div>
              </div>

              <div className="card" style={{ marginBottom: '24px' }}>
                <div className="card-header">
                  <h3 className="card-title">Retention</h3>
                </div>
                <div className="card-body">
                  <div className="form-group">
                    <label className="form-label">
                      <input
                        type="checkbox"
                        checked={formData.retentionConfig.enabled}
                        onChange={(e) => handleChange('retentionConfig', { ...formData.retentionConfig, enabled: e.target.checked })}
                        style={{ marginRight: '8px' }}
                      />
                      Enable automatic cleanup
                    </label>
                  </div>
                  
                  {formData.retentionConfig.enabled && (
                    <div className="form-group">
                      <label className="form-label">Keep backups for</label>
                      <select
                        className="form-input form-select"
                        value={formData.retentionConfig.defaultRetention}
                        onChange={(e) => handleChange('retentionConfig', { ...formData.retentionConfig, defaultRetention: e.target.value })}
                      >
                        <option value="24h">24 hours</option>
                        <option value="48h">48 hours</option>
                        <option value="7d">7 days</option>
                        <option value="14d">14 days</option>
                        <option value="30d">30 days</option>
                        <option value="90d">90 days</option>
                        <option value="1y">1 year</option>
                      </select>
                    </div>
                  )}
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={saving}>
                {saving ? (
                  <>
                    <Loader size={18} className="spinner" style={{ animation: 'spin 1s linear infinite' }} />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    {isEditing ? 'Update Job' : 'Create Job'}
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </>
  )
}

export default BackupJobForm
