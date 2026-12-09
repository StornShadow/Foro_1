import type { ReactElement } from 'react'
import AppLayout from '../components/layout/AppLayout'
import ResourceWorkspace from '../components/workspace/ResourceWorkspace'
import UserManagement from '../components/users/UserManagement'
import { authService } from '../services/auth.service'
import { Navigate } from 'react-router-dom'

const ADMIN_ROLE_ID = Number(import.meta.env.VITE_ADMIN_ROLE_ID ?? 1)

interface HomePageProps {
  area: 'planning' | 'catalogs' | 'users'
}

const getCurrentDate = (): string =>
  new Intl.DateTimeFormat('es-MX', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(new Date())

const HomePage = ({ area }: HomePageProps): ReactElement => {
  const sessionUser = authService.getSessionUser()
  const isAdmin = sessionUser.roleId === ADMIN_ROLE_ID

  if (area === 'users' && !isAdmin) {
    return <Navigate to="/home/planning" replace />
  }

  return (
    <AppLayout>
      <div className="mx-auto w-full max-w-7xl space-y-8 px-4 py-7 sm:px-6 lg:px-8">
        <section id="overview" aria-labelledby="welcome-heading" className="scroll-mt-6">
          <p className="capitalize text-sm font-medium text-violet-700">{getCurrentDate()}</p>
          <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 id="welcome-heading" className="text-3xl font-semibold tracking-tight text-slate-900">
                Buenos días, {sessionUser.name}
              </h1>
              <p className="mt-2 text-sm text-slate-600">
                {area === 'planning'
                  ? 'Consulta y organiza el trabajo de tu equipo.'
                  : area === 'catalogs'
                    ? 'Consulta los catálogos de tu espacio de trabajo.'
                    : 'Administra las cuentas de tu espacio de trabajo.'}
              </p>
            </div>
            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-700">
              Sesión activa
            </span>
          </div>
        </section>

        {area === 'users' ? (
          <UserManagement userId={sessionUser.id} />
        ) : (
          <ResourceWorkspace
            key={area}
            area={area}
            userId={sessionUser.id}
            roleId={sessionUser.roleId}
          />
        )}
      </div>
    </AppLayout>
  )
}

export default HomePage
