import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api from '../services/api'
import {
  Plus,
  Search,
  Database,
  FileArchive,
  Play,
  MoreVertical,
  Trash2,
  Edit,
  History,
  HelpCircle,
  ChevronDown
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

function BackupJobs() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('all')
  const [showDropdown, setShowDropdown] = useState(null)
  const [deleting, setDeleting] = useState(null)
  const [showHelp, setShowHelp] = useState(false)
  const navigate = useNavigate()

  useEffect(() => {
    loadJobs()
  }, [filter])

  const loadJobs = async () => {
    try {
      const params = {}
      if (filter !== 'all') {
        params.isActive = filter === 'active'
      }
      const res = await api.getBackupJobs(params)
      setJobs(res.data || [])
    } catch (error) {
      console.error('Failed to load jobs:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this backup job?')) return
    
    setDeleting(id)
    try {
      await api.deleteBackupJob(id)
      setJobs(jobs.filter(j => j.id !== id))
    } catch (error) {
      alert(error.message)
    } finally {
      setDeleting(null)
      setShowDropdown(null)
    }
  }

  const handleRun = async (id) => {
    try {
      await api.runBackupJob(id)
      alert('Backup started successfully!')
      navigate(`/app/jobs/${id}/history`)
    } catch (error) {
      alert(error.message)
    }
    setShowDropdown(null)
  }

  const filteredJobs = jobs.filter(job => 
    job.name.toLowerCase().includes(search.toLowerCase())
  )

  const getJobTypeIcon = (type) => {
    return type === 'db' ? <Database size={18} /> : <FileArchive size={18} />
  }

  const getScheduleLabel = (cron) => {
    if (!cron) return 'Manual'
    const parts = cron.split(' ')
    if (parts[0] === '0' && parts[1] === '2' && parts[2] === '*' && parts[3] === '*' && parts[4] === '*') {
      return 'Daily at 2 AM'
    }
    if (parts[0] === '0' && parts[1] === '*/6') {
      return 'Every 6 hours'
    }
    if (parts[0] === '0' && parts[1] === '*/12') {
      return 'Twice daily'
    }
    if (parts[0] === '0' && parts[1] === '0' && parts[4] === '0') {
      return 'Weekly'
    }
    return cron
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Backup Jobs</h1>
          <p className="page-subtitle">Manage your automated backup jobs</p>
        </div>
        <Link to="/app/jobs/new" className="btn btn-primary">
          <Plus size={18} />
          New Backup Job
        </Link>
      </header>

      <div className="page-content">
        <div className="help-box" style={{ marginBottom: '24px' }}>
          <button className="help-toggle" onClick={() => setShowHelp(!showHelp)}>
            <HelpCircle size={20} />
            <span>How to Use Backup Jobs</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>The <strong>Backup Jobs</strong> page is where you create and manage all your backup tasks. Each job defines what to backup, when to backup, and where to store the backups.</p>
              <ul>
                <li><strong>Create Job:</strong> Click "New Backup Job" to create a new backup task.</li>
                <li><strong>Job Types:</strong> Choose "DB" for database backups (MySQL, PostgreSQL) or "File" for file/folder backups.</li>
                <li><strong>Schedule:</strong> Set how often the backup should run - daily, weekly, or custom cron expressions.</li>
                <li><strong>Run Now:</strong> Click the three dots menu next to any job and select "Run Now" to start a backup immediately.</li>
                <li><strong>View History:</strong> Click "History" to see all past runs of a backup job with their status.</li>
                <li><strong>Edit/Delete:</strong> Use the menu to edit job settings or delete jobs you no longer need.</li>
                <li><strong>Status:</strong> "Active" means the job runs on schedule. "Paused" means it's disabled.</li>
              </ul>
              <p><strong>Important:</strong> Before creating a backup job, you must first add a Storage connection in the Storage section!</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <div style={{ position: 'relative' }}>
                <Search size={18} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--gray-400)' }} />
                <input
                  type="text"
                  className="form-input"
                  placeholder="Search jobs..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  style={{ paddingLeft: '40px', width: '280px' }}
                />
              </div>
              <select
                className="form-input form-select"
                value={filter}
                onChange={(e) => setFilter(e.target.value)}
                style={{ width: 'auto' }}
              >
                <option value="all">All Jobs</option>
                <option value="active">Active</option>
                <option value="inactive">Paused</option>
              </select>
            </div>
          </div>

          <div className="card-body" style={{ padding: 0 }}>
            {loading ? (
              <div className="loading-screen">
                <div className="spinner"></div>
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="empty-state">
                <Database />
                <h3>No backup jobs found</h3>
                <p>Create your first backup job to start protecting your data</p>
                <Link to="/app/jobs/new" className="btn btn-primary">
                  <Plus size={18} />
                  Create Job
                </Link>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th>Type</th>
                      <th>Schedule</th>
                      <th>Storage</th>
                      <th>Status</th>
                      <th>Last Run</th>
                      <th></th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredJobs.map((job) => (
                      <tr key={job.id}>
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
                              {getJobTypeIcon(job.jobType)}
                            </div>
                            <div>
                              <Link to={`/app/jobs/${job.id}`} style={{ fontWeight: 500, color: 'var(--gray-900)' }}>
                                {job.name}
                              </Link>
                              {job.description && (
                                <p className="text-muted text-sm" style={{ marginTop: '2px' }}>
                                  {job.description}
                                </p>
                              )}
                            </div>
                          </div>
                        </td>
                        <td>
                          <span className="badge badge-neutral">
                            {job.jobType.toUpperCase()}
                          </span>
                        </td>
                        <td className="text-muted text-sm">
                          {getScheduleLabel(job.scheduleCron)}
                        </td>
                        <td className="text-muted text-sm">
                          {job.storageType.toUpperCase()}
                        </td>
                        <td>
                          <span className={`badge ${job.isActive ? 'badge-success' : 'badge-neutral'}`}>
                            {job.isActive ? 'Active' : 'Paused'}
                          </span>
                        </td>
                        <td className="text-muted text-sm">
                          {job.lastRun 
                            ? formatDistanceToNow(new Date(job.lastRun), { addSuffix: true })
                            : 'Never'
                          }
                        </td>
                        <td>
                          <div style={{ position: 'relative' }}>
                            <button 
                              className="btn btn-sm btn-outline btn-icon"
                              onClick={() => setShowDropdown(showDropdown === job.id ? null : job.id)}
                            >
                              <MoreVertical size={16} />
                            </button>
                            {showDropdown === job.id && (
                              <div style={{
                                position: 'absolute',
                                right: 0,
                                top: '100%',
                                marginTop: '4px',
                                background: 'white',
                                border: '1px solid var(--border)',
                                borderRadius: 'var(--radius)',
                                boxShadow: 'var(--shadow-lg)',
                                minWidth: '160px',
                                zIndex: 100
                              }}>
                                <button
                                  className="dropdown-item"
                                  onClick={() => handleRun(job.id)}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    width: '100%',
                                    padding: '10px 14px',
                                    border: 'none',
                                    background: 'none',
                                    fontSize: '14px',
                                    color: 'var(--gray-700)',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Play size={16} /> Run Now
                                </button>
                                <Link 
                                  to={`/app/jobs/${job.id}/history`}
                                  className="dropdown-item"
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '10px 14px',
                                    fontSize: '14px',
                                    color: 'var(--gray-700)'
                                  }}
                                >
                                  <History size={16} /> History
                                </Link>
                                <Link 
                                  to={`/app/jobs/${job.id}`}
                                  className="dropdown-item"
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    padding: '10px 14px',
                                    fontSize: '14px',
                                    color: 'var(--gray-700)'
                                  }}
                                >
                                  <Edit size={16} /> Edit
                                </Link>
                                <button
                                  className="dropdown-item"
                                  onClick={() => handleDelete(job.id)}
                                  disabled={deleting === job.id}
                                  style={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    gap: '8px',
                                    width: '100%',
                                    padding: '10px 14px',
                                    border: 'none',
                                    background: 'none',
                                    fontSize: '14px',
                                    color: 'var(--danger)',
                                    cursor: 'pointer'
                                  }}
                                >
                                  <Trash2 size={16} /> {deleting === job.id ? 'Deleting...' : 'Delete'}
                                </button>
                              </div>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  )
}

export default BackupJobs
