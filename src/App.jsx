import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider, useAuth } from './contexts/AuthContext'
import Navbar from './components/Navbar'
import AuthPage from './pages/AuthPage'
import Dashboard from './pages/Dashboard'
import FoodLogPage from './pages/FoodLogPage'
import FoodDatabasePage from './pages/FoodDatabasePage'
import WeightPage from './pages/WeightPage'

function ProtectedLayout({ children }) {
  const { user, loading } = useAuth()
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    )
  }
  if (!user) return <Navigate to="/auth" replace />
  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <main className="pb-20 sm:pb-6">{children}</main>
    </div>
  )
}

function AppRoutes() {
  const { user, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-gray-400 text-sm">Loading...</div>
      </div>
    )
  }

  return (
    <Routes>
      <Route
        path="/auth"
        element={user ? <Navigate to="/" replace /> : <AuthPage />}
      />
      <Route
        path="/"
        element={
          <ProtectedLayout>
            <Dashboard />
          </ProtectedLayout>
        }
      />
      <Route
        path="/food"
        element={
          <ProtectedLayout>
            <FoodLogPage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/foods"
        element={
          <ProtectedLayout>
            <FoodDatabasePage />
          </ProtectedLayout>
        }
      />
      <Route
        path="/weight"
        element={
          <ProtectedLayout>
            <WeightPage />
          </ProtectedLayout>
        }
      />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  )
}
