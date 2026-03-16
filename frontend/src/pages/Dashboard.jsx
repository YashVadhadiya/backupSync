import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import api from '../services/api'
import {
  Database,
  HardDrive,
  CheckCircle,
  XCircle,
  Clock,
  Plus,
  ArrowRight,
  HelpCircle,
  ChevronDown
} from 'lucide-react'
import { formatDistanceToNow } from 'date-fns'

function Dashboard() {
  const { organization } = useAuth()
  const [stats, setStats] = useState(null)
  const [recentJobs, setRecentJobs] = useState([])
  const [recentRuns, setRecentRuns] = useState([])
  const [loading, setLoading] = useState(true)
  const [showHelp, setShowHelp] = useState(false)

  useEffect(() => {
    loadDashboardData()
  }, [])

  const loadDashboardData = async () => {
    try {
      const [jobsRes, usageRes] = await Promise.all([
        api.getBackupJobs({ limit: 5 }),
        organization ? api.getOrganizationUsage(organization.id) : null
      ])

      setRecentJobs(jobsRes.data || [])
      setStats({
        totalJobs: usageRes?.backupJobs || 0,
        activeJobs: jobsRes.data?.filter(j => j.isActive).length || 0,
        storageUsed: usageRes?.totalStorageUsed || '0',
        credentials: usageRes?.storageCredentials || 0
      })

      const allRuns = []
      for (const job of (jobsRes.data || []).slice(0, 3)) {
        const history = await api.getBackupJobHistory(job.id, { limit: 3 })
        if (history.data) {
          history.data.forEach(run => {
            allRuns.push({ ...run, jobName: job.name, jobId: job.id })
          })
        }
      }
      setRecentRuns(allRuns.slice(0, 5))
    } catch (error) {
      console.error('Failed to load dashboard:', error)
    } finally {
      setLoading(false)
    }
  }

  const formatBytes = (bytes) => {
    if (!bytes || bytes === '0') return '0 B'
    const num = typeof bytes === 'string' ? parseInt(bytes) : bytes
    const k = 1024
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB']
    const i = Math.floor(Math.log(num) / Math.log(k))
    return parseFloat((num / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
  }

  const getStatusBadge = (status) => {
    const styles = {
      success: { class: 'badge-success', icon: CheckCircle, label: 'Success' },
      failed: { class: 'badge-danger', icon: XCircle, label: 'Failed' },
      running: { class: 'badge-info', icon: Clock, label: 'Running' },
      pending: { class: 'badge-warning', icon: Clock, label: 'Pending' },
      partial: { class: 'badge-warning', icon: Clock, label: 'Partial' }
    }
    const style = styles[status] || styles.pending
    return (
      <span className={`badge ${style.class}`}>
        <style.icon size={12} style={{ marginRight: 4 }} />
        {style.label}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="loading-screen">
        <div className="spinner"></div>
        <p>Loading dashboard...</p>
      </div>
    )
  }

  return (
    <>
      <header className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">Overview of your backup system</p>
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
            <span>How to Use Dashboard</span>
            <ChevronDown size={20} className={showHelp ? 'rotated' : ''} />
          </button>
          {showHelp && (
            <div className="help-content">
              <p>The <strong>Dashboard</strong> is your central hub for monitoring all backup activities. Here's what you can see and do:</p>
              <ul>
                <li><strong>Total Backup Jobs:</strong> Shows the total number of backup jobs you have created.</li>
                <li><strong>Active Jobs:</strong> Number of jobs that are currently enabled and running on schedule.</li>
                <li><strong>Storage Used:</strong> Total amount of storage space used by your backups.</li>
                <li><strong>Storage Connections:</strong> Number of storage locations you have connected (Google Drive, SFTP, etc.).</li>
                <li><strong>Recent Backup Jobs:</strong> Quick view of your latest backup job configurations.</li>
                <li><strong>Recent Activity:</strong> Shows the status of recent backup runs - whether they succeeded, failed, or are still running.</li>
              </ul>
              <p><strong>Quick Start:</strong> Click "New Backup Job" to create your first backup. You'll need to set up Storage first in the Storage section.</p>
            </div>
          )}
        </div>

        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-icon blue">
              <Database size={24} />
            </div>
            <div className="stat-value">{stats?.totalJobs || 0}</div>
            <div className="stat-label">Total Backup Jobs</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon green">
              <CheckCircle size={24} />
            </div>
            <div className="stat-value">{stats?.activeJobs || 0}</div>
            <div className="stat-label">Active Jobs</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon orange">
              <HardDrive size={24} />
            </div>
            <div className="stat-value">{formatBytes(parseInt(stats?.storageUsed || 0))}</div>
            <div className="stat-label">Storage Used</div>
          </div>

          <div className="stat-card">
            <div className="stat-icon purple">
              <HardDrive size={24} />
            </div>
            <div className="stat-value">{stats?.credentials || 0}</div>
            <div className="stat-label">Storage Connections</div>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Backup Jobs</h3>
              <Link to="/app/jobs" className="btn btn-sm btn-outline">
                View All <ArrowRight size={14} />
              </Link>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {recentJobs.length === 0 ? (
                <div className="empty-state">
                  <Database />
                  <h3>No backup jobs yet</h3>
                  <p>Create your first backup job to get started</p>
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
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentJobs.map((job) => (
                        <tr key={job.id}>
                          <td>
                            <Link to={`/app/jobs/${job.id}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                              {job.name}
                            </Link>
                          </td>
                          <td className="text-muted text-sm">{job.jobType.toUpperCase()}</td>
                          <td>
                            <span className={`badge ${job.isActive ? 'badge-success' : 'badge-neutral'}`}>
                              {job.isActive ? 'Active' : 'Paused'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3 className="card-title">Recent Activity</h3>
            </div>
            <div className="card-body" style={{ padding: 0 }}>
              {recentRuns.length === 0 ? (
                <div className="empty-state">
                  <Clock />
                  <h3>No recent activity</h3>
                  <p>Run a backup job to see activity here</p>
                </div>
              ) : (
                <div className="table-container">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>Job</th>
                        <th>Status</th>
                        <th>Time</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentRuns.map((run) => (
                        <tr key={run.id}>
                          <td>
                            <Link to={`/app/jobs/${run.jobId}`} style={{ color: 'var(--primary)', fontWeight: 500 }}>
                              {run.jobName}
                            </Link>
                          </td>
                          <td>{getStatusBadge(run.status)}</td>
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
        </div>
      </div>
    </>
  )
}

export default Dashboard
