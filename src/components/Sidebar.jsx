import { NavLink } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LayoutDashboard, CreditCard, BarChart3, Settings, LogOut, DollarSign, X } from 'lucide-react'

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/transactions', label: 'Transactions', icon: CreditCard },
  { to: '/reports', label: 'Reports', icon: BarChart3 },
  { to: '/settings', label: 'Settings', icon: Settings },
]

const Sidebar = ({ isOpen, onClose, darkMode }) => {
  const { signOut, user } = useAuth()

  return (
    <>
      {isOpen && (
        <div className="fixed inset-0 bg-black/60 z-20 md:hidden" onClick={onClose} />
      )}

      <aside
        className={`fixed top-0 left-0 h-full w-64 z-30 flex flex-col transition-transform duration-300 ease-in-out border-r
          ${isOpen ? 'translate-x-0' : '-translate-x-full'} md:translate-x-0 md:static md:h-screen`}
        style={{ backgroundColor: 'var(--sidebar-bg)', borderColor: 'var(--sidebar-border)' }}
      >
        {/* Logo */}
        <div className="p-5 border-b" style={{ borderColor: 'var(--sidebar-border)' }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-violet-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg shadow-violet-500/30">
                <DollarSign className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-sm font-bold leading-tight" style={{ color: 'var(--text-primary)' }}>Why am I</h1>
                <h1 className="text-sm font-bold leading-tight text-violet-500">Broke?? 💸</h1>
              </div>
            </div>
            <button onClick={onClose} className="md:hidden p-1 transition-colors" style={{ color: 'var(--text-muted)' }}>
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 p-4 space-y-1">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={onClose}
              className={({ isActive }) => `
                flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150
                ${isActive
                  ? 'bg-gradient-to-r from-violet-500/20 to-blue-500/10 text-violet-600 dark:text-violet-300 border border-violet-400/30'
                  : 'hover:bg-violet-50 dark:hover:bg-slate-800'
                }
              `}
              style={({ isActive }) => ({
                color: isActive ? (darkMode ? '#c4b5fd' : '#6d28d9') : 'var(--text-secondary)'
              })}
            >
              <Icon className="w-4 h-4 flex-shrink-0" />
              {label}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div className="p-4 border-t" style={{ borderColor: 'var(--sidebar-border)' }}>
          <div className="flex items-center gap-3 mb-3 px-1">
            <div className="w-8 h-8 bg-gradient-to-br from-violet-600 to-blue-600 rounded-full flex items-center justify-center text-white text-xs font-bold">
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium truncate" style={{ color: 'var(--text-primary)' }}>{user?.email}</p>
              <p className="text-xs" style={{ color: 'var(--text-muted)' }}>Broke since forever</p>
            </div>
          </div>
          <button
            onClick={signOut}
            className="w-full flex items-center gap-2 px-3 py-2 text-sm rounded-xl transition-all duration-150 hover:bg-red-50 dark:hover:bg-red-500/10 hover:text-red-500"
            style={{ color: 'var(--text-muted)' }}
          >
            <LogOut className="w-4 h-4" />
            Sign Out
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
