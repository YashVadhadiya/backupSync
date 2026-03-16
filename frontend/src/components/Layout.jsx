import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  LayoutDashboard,
  Database,
  HardDrive,
  Key,
  Settings,
  LogOut,
  Shield
} from 'lucide-react'

function Layout() {
  const { organization, logout } = useAuth()
  const navigate = useNavigate()

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  const navItems = [
    { to: '/app', icon: LayoutDashboard, label: 'Dashboard', exact: true },
    { to: '/app/jobs', icon: Database, label: 'Backup Jobs' },
    { to: '/app/storage', icon: HardDrive, label: 'Storage' },
    { to: '/app/api-keys', icon: Key, label: 'API Keys' },
    { to: '/app/settings', icon: Settings, label: 'Settings' },
  ]

  return (
    <div className="app-layout">
      <aside className="sidebar">
        <div className="sidebar-header">
          <h1>
            <span className="logo-icon">
              <Shield size={20} />
            </span>
            BackupVault
          </h1>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section">
            <div className="nav-section-title">Main</div>
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.exact}
                className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}
              >
                <item.icon size={20} />
                {item.label}
              </NavLink>
            ))}
          </div>
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">
              {organization?.name?.charAt(0).toUpperCase() || 'U'}
            </div>
            <div className="user-details">
              <div className="user-name">{organization?.name || 'Organization'}</div>
              <div className="user-email">{organization?.email || ''}</div>
            </div>
            <button className="btn btn-icon btn-outline" onClick={handleLogout} title="Logout">
              <LogOut size={18} />
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <Outlet />
      </main>
    </div>
  )
}

export default Layout
