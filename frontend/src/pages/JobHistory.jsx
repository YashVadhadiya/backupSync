import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import api from '../services/api'
import { ArrowLeft, Play, CheckCircle, XCircle, Clock, HelpCircle, ChevronDown } from 'lucide-react'
import { format, formatDistanceToNow } from 'date-fns'

function JobHistory() {
  const { id } = useParams()
  const [job, setJob] = useState(null)
  const [runs, setRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [running, setRunning] = useState(false)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    loadData()
  }, [id])

  const loadData = async () => {
    try {
      const [jobRes, historyRes] = await Promise.all([
        api.getBackupJob(id),
        api.getBackupJobHistory(id, { limit: 50 })
      ])
      setJob(jobRes)
      setRuns(historyRes.data || [])
    } catch (error) {
      console.error('Failed to load:', error)
    } finally {
      setLoading(false)
    }
  }

  const handleRun = async () => {
    setRunning(true)
    try {
      await api.runBackupJob(id)
      alert('Backup started!')
      loadData()
    } catch (error) {
      alert(error.message)
    } finally {
      setRunning(false)
    }
  }

  const formatBytes = (bytes) => {
    if (!bytes) return '-'
    const num = typeof bytes === 'string' ? parseInt(bytes) : bytes
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB']
    const i = Math.floor(Math.log(num) / Math.log(k))
    return parseFloat((num / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getStatusIcon = (status) => {
    switch (status) {
      case 'success': return <CheckCircle size={18} className="text-success" style={{ color: 'var(--success)' }} />
      case 'failed': return <XCircle size={18} style={{ color: 'var(--danger)' }} />
      case 'running': return <Clock size={18} style={{ color: 'var(--primary)' }} />
      default: return <Clock size={18} style={{ color: 'var(--gray-400)' }} />
    }
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading history...</p>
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
            <h1 className="page-title">{job?.name}</h1>
            <p className="page-subtitle">Backup History</p>
          </div>
        </div>
        <button className="btn btn-primary" onClick={handleRun} disabled={running}>
          <Play size={18} />
          {running ? 'Starting...' : 'Run Now'}
        </button>
      </header>

      <div className="page-content">
        <div className="help-box" style={{ marginBottom: '24px' }}>
          <button className="help-toggle" onClick={() => setShowHelp(!showHelp)}>
            <HelpCircle size={20} />
            <span>How to Use Job History</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>The <strong>Job History</strong> page shows all the backup runs for a specific job. This helps you track and monitor your backup activities.</p>
              <ul>
                <li><strong>Run Now:</strong> Click the "Run Now" button to start a backup immediately without waiting for the schedule.</li>
                <li><strong>Status:</strong> Each run shows a status - Success (green), Failed (red), Running (blue), or Pending (yellow).</li>
                <li><strong>File Name:</strong> The name of the backup file that was created.</li>
                <li><strong>Size:</strong> How large the backup file is.</li>
                <li><strong>Duration:</strong> How long the backup took to complete.</li>
                <li><strong>Started/Completed:</strong> Timestamps showing when the backup began and finished.</li>
                <li><strong>Errors:</strong> If any backup failed, you'll see error details at the bottom of the page.</li>
              </ul>
              <p><strong>Tip:</strong> Check this page regularly to ensure your backups are running successfully!</p>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3 className="card-title">Run History</h3>
            <span className="badge badge-neutral">{runs.length} runs</span>
          </div>
          <div className="card-body" style={{ padding: 0 }}>
            {runs.length === 0 ? (
              <div className="empty-state">
                <Clock />
                <h3>No backup runs yet</h3>
                <p>This job hasn't been executed yet</p>
              </div>
            ) : (
              <div className="table-container">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Status</th>
                      <th>File Name</th>
                      <th>Size</th>
                      <th>Duration</th>
                      <th>Started</th>
                      <th>Completed</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.map((run) => (
                      <tr key={run.id}>
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            {getStatusIcon(run.status)}
                            <span className={`badge ${run.status === 'success' ? 'badge-success' : run.status === 'failed' ? 'badge-danger' : 'badge-warning'}`}>
                              {run.status}
                            </span>
                          </div>
                        </td>
                        <td className="font-mono text-sm">{run.fileName || '-'}</td>
                        <td>{formatBytes(run.fileSize)}</td>
                        <td>{run.durationSeconds ? `${run.durationSeconds}s` : '-'}</td>
                        <td className="text-muted text-sm">
                          {format(new Date(run.startedAt), 'MMM d, HH:mm')}
                        </td>
                        <td className="text-muted text-sm">
                          {run.completedAt 
                            ? formatDistanceToNow(new Date(run.completedAt), { addSuffix: true })
                            : '-'
                          }
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {runs.some(r => r.errorMessage) && (
          <div className="card" style={{ marginTop: '24px' }}>
            <div className="card-header">
              <h3 className="card-title">Recent Errors</h3>
            </div>
            <div className="card-body">
              {runs.filter(r => r.errorMessage).slice(0, 5).map(run => (
                <div key={run.id} style={{ padding: '12px', background: 'var(--gray-50)', borderRadius: 'var(--radius)', marginBottom: '8px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span className="badge badge-danger">{run.status}</span>
                    <span className="text-muted text-sm">{format(new Date(run.startedAt), 'MMM d, HH:mm')}</span>
                  </div>
                  <p style={{ fontSize: '14px', color: 'var(--gray-700)' }}>{run.errorMessage}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </>
  )
}

export default JobHistory
