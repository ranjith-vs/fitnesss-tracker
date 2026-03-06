import { NavLink } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const links = [
  { to: '/', label: 'Dashboard', icon: '📊' },
  { to: '/food', label: 'Food Log', icon: '🥗' },
  { to: '/weight', label: 'Weight', icon: '⚖️' },
  { to: '/foods', label: 'Food DB', icon: '🗄️' },
]

export default function Navbar() {
  const { user, signOut } = useAuth()

  return (
    <nav className="bg-white border-b border-gray-200 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-6">
          <span className="font-bold text-green-600 text-lg">💪 FitTracker</span>
          <div className="hidden sm:flex items-center gap-1">
            {links.map(l => (
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-md text-sm font-medium transition ${
                    isActive ? 'bg-green-50 text-green-700' : 'text-gray-600 hover:bg-gray-50'
                  }`
                }
              >
                {l.icon} {l.label}
              </NavLink>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-gray-400 hidden sm:block truncate max-w-[160px]">{user?.user_metadata?.username}</span>
          <button
            onClick={signOut}
            className="text-sm text-gray-500 hover:text-red-600 transition border border-gray-200 rounded-md px-3 py-1.5"
          >
            Sign out
          </button>
        </div>
      </div>
      {/* Mobile bottom nav */}
      <div className="sm:hidden flex border-t border-gray-100">
        {links.map(l => (
          <NavLink
            key={l.to}
            to={l.to}
            end={l.to === '/'}
            className={({ isActive }) =>
              `flex-1 py-2 text-center text-xs transition ${
                isActive ? 'text-green-600 font-medium' : 'text-gray-500'
              }`
            }
          >
            <div className="text-lg">{l.icon}</div>
            {l.label}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}
