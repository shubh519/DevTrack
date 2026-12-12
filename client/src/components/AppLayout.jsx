import { useState } from 'react'
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  Activity, Bell, BriefcaseBusiness, CheckSquare, ChevronDown, LayoutDashboard,
  LogOut, Menu, Search,
} from 'lucide-react'
import { useAuth } from '../auth/useAuth'

const navigation = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: BriefcaseBusiness },
  { to: '/tasks', label: 'Tasks', icon: CheckSquare },
]

function pageTitle(pathname) {
  if (pathname.startsWith('/projects/')) return 'Project details'
  if (pathname.startsWith('/projects')) return 'Projects'
  if (pathname.startsWith('/tasks')) return 'Tasks'
  return 'Overview'
}

export default function AppLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const { user, logout } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  async function handleLogout() {
    await logout()
    navigate('/login')
  }

  return (
    <div className="app-shell">
      {menuOpen && <button className="mobile-backdrop" aria-label="Close menu" onClick={() => setMenuOpen(false)} />}
      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <NavLink className="brand" to="/" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark"><Activity size={20} /></span>
          <span>dev<span className="brand-light">track</span></span>
        </NavLink>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="side-nav" aria-label="Main navigation">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink key={to} to={to} end={end} onClick={() => setMenuOpen(false)}>
              <Icon size={18} strokeWidth={1.8} /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="plan-card">
            <div className="plan-icon"><Activity size={17} /></div>
            <strong>Keep your momentum</strong>
            <p>Small steps add up to big progress.</p>
            <NavLink to="/tasks">View tasks <span>→</span></NavLink>
          </div>
          <div className="sidebar-user">
            <div className="avatar">{user?.name?.slice(0, 1).toUpperCase() || 'U'}</div>
            <div className="sidebar-user-copy"><strong>{user?.name}</strong><span>Personal workspace</span></div>
          </div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-button mobile-menu-button" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumb"><span>Workspace</span><span className="breadcrumb-slash">/</span><strong>{pageTitle(location.pathname)}</strong></div>
          <div className="topbar-actions">
            <label className="quick-search"><Search size={16} /><input placeholder="Search tasks" onKeyDown={(event) => {
              if (event.key === 'Enter' && event.currentTarget.value) navigate(`/tasks?search=${encodeURIComponent(event.currentTarget.value)}`)
            }} /><kbd>↵</kbd></label>
            <button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button>
            <div className="profile-menu-wrap">
              <button className="profile-button" onClick={() => setProfileOpen((open) => !open)}>
                <span className="avatar avatar-small">{user?.name?.slice(0, 1).toUpperCase() || 'U'}</span>
                <ChevronDown size={15} />
              </button>
              {profileOpen && <div className="profile-menu"><div><strong>{user?.name}</strong><span>{user?.email}</span></div><button onClick={handleLogout}><LogOut size={15} /> Sign out</button></div>}
            </div>
          </div>
        </header>
        <div className="mobile-page-title"><span>devtrack</span><button className="icon-button" onClick={() => setMenuOpen(true)} aria-label="Open navigation"><Menu size={20} /></button></div>
        <Outlet />
      </main>
    </div>
  )
}
