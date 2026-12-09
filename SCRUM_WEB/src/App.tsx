import type { ReactElement } from 'react'
import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import HomePage from './pages/HomePage'
import LoginPage from './pages/LoginPage'
import { authService } from './services/auth.service'

interface ProtectedRouteProps {
  children: ReactNode
}

const ProtectedRoute = ({ children }: ProtectedRouteProps): ReactElement => {
  if (!authService.isAuthenticated()) {
    return <Navigate to="/login" replace />
  }

  return <>{children}</>
}

const App = (): ReactElement => (
  <Routes>
    <Route path="/" element={<Navigate to="/login" replace />} />
    <Route
      path="/login"
      element={
        authService.isAuthenticated() ? <Navigate to="/home/planning" replace /> : <LoginPage />
      }
    />
    <Route
      path="/home"
      element={<Navigate to="/home/planning" replace />}
    />
    <Route
      path="/home/planning"
      element={
        <ProtectedRoute>
          <HomePage area="planning" />
        </ProtectedRoute>
      }
    />
    <Route
      path="/home/catalogs"
      element={
        <ProtectedRoute>
          <HomePage area="catalogs" />
        </ProtectedRoute>
      }
    />
    <Route
      path="/home/users"
      element={
        <ProtectedRoute>
          <HomePage area="users" />
        </ProtectedRoute>
      }
    />
    <Route path="*" element={<Navigate to="/login" replace />} />
  </Routes>
)

export default App
