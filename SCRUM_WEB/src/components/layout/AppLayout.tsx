import type { ReactElement, ReactNode } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { authService } from '../../services/auth.service'

const navigationItems = [
  { label: 'Planificación', href: '/home/planning', icon: 'planning' },
  { label: 'Catálogos', href: '/home/catalogs', icon: 'catalogs' },
  { label: 'Usuarios', href: '/home/users', icon: 'users' },
] as const

type NavigationIconName = (typeof navigationItems)[number]['icon']

const navigationIcons: Record<NavigationIconName, string> = {
  planning: 'M4 5h16M4 12h16M4 19h16M8 3v4M16 10v4M10 17v4',
  catalogs: 'M4 4h16v16H4zM8 8h8M8 12h8M8 16h5',
  users: 'M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75',
}

const ADMIN_ROLE_ID = Number(import.meta.env.VITE_ADMIN_ROLE_ID ?? 1)

interface AppLayoutProps {
  children: ReactNode
}

const UserProfileMenu = (): ReactElement => {
  const navigate = useNavigate()
  const sessionUser = authService.getSessionUser()
  const initials = sessionUser.name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')

  const handleLogout = (): void => {
    authService.logout()
    navigate('/login', { replace: true })
  }

  return (
    <details className="relative">
      <summary
        aria-label="Abrir menú de perfil"
        className="flex cursor-pointer list-none items-center gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2"
      >
        <div className="hidden text-right sm:block">
          <p className="text-sm font-semibold text-slate-800">{sessionUser.name}</p>
          <p className="text-xs text-slate-500">
            {sessionUser.roleId === ADMIN_ROLE_ID ? 'Administrador' : 'Usuario'}
          </p>
        </div>
        <span
          aria-hidden="true"
          className="grid h-9 w-9 place-items-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700"
        >
          {initials || 'US'}
        </span>
      </summary>

      <div className="absolute right-0 top-full z-20 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-lg shadow-slate-900/10">
        <div className="border-b border-slate-100 px-3 py-2 sm:hidden">
          <p className="text-sm font-semibold text-slate-800">{sessionUser.name}</p>
          <p className="text-xs text-slate-500">
            {sessionUser.roleId === ADMIN_ROLE_ID ? 'Administrador' : 'Usuario'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-violet-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
        >
          <svg
            aria-hidden="true"
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10 17l5-5-5-5M15 12H3M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
          </svg>
          Cerrar sesión
        </button>
      </div>
    </details>
  )
}

const AppLayout = ({ children }: AppLayoutProps): ReactElement => {
  const isAdmin = authService.getSessionUser().roleId === ADMIN_ROLE_ID
  const visibleNavigationItems = isAdmin
    ? navigationItems
    : navigationItems.filter((item) => item.icon !== 'users')

  return (
    <div className="flex h-screen min-h-[480px] flex-col overflow-hidden bg-slate-50 text-slate-900">
    <header className="z-10 flex h-16 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 sm:px-6">
      <NavLink
        to="/home/planning"
        className="flex items-center gap-3"
        aria-label="Scrum Plan, ir a planificación"
      >
        <img src="/scrum-planning-logo.svg" alt="" className="h-8 w-auto" />
        <span className="hidden text-sm font-semibold text-slate-800 sm:inline">Scrum Plan</span>
      </NavLink>

      <UserProfileMenu />
    </header>

    <div className="flex min-h-0 flex-1">
      <aside className="flex w-16 shrink-0 flex-col border-r border-slate-200 bg-white px-2 py-5 sm:w-60 sm:px-4">
        <p className="mb-3 hidden px-3 text-xs font-semibold uppercase tracking-wider text-slate-400 sm:block">
          Espacio de trabajo
        </p>
        <nav aria-label="Navegación principal" className="space-y-1">
          {visibleNavigationItems.map((item) => (
            <NavLink
              key={item.href}
              to={item.href}
              aria-label={item.label}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-violet-50 text-violet-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <svg
                aria-hidden="true"
                className="h-5 w-5 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth="1.7"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d={navigationIcons[item.icon]} />
              </svg>
              <span className="hidden sm:inline">{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto hidden rounded-2xl bg-violet-50 p-4 sm:block">
          <p className="text-sm font-semibold text-violet-900">Mantén el ritmo</p>
          <p className="mt-1 text-xs leading-5 text-violet-800">
            Un equipo alineado convierte sus objetivos en resultados.
          </p>
        </div>
      </aside>

      <main id="main-content" className="min-w-0 flex-1 overflow-y-auto">
        {children}
      </main>
    </div>
    </div>
  )
}

export default AppLayout
