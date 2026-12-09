import { useCallback, useEffect, useState } from 'react'
import type { FormEvent, ReactElement } from 'react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import {
  DATA_RESOURCES,
  ResourcesServiceError,
  resourcesService,
} from '../../services/resources.service'
import type { ApiRecord } from '../../services/resources.service'
import {
  usersService,
  UsersServiceError,
} from '../../services/users.service'
import type { UserCreateInput, UserRecord } from '../../services/users.service'

interface UserFormValues {
  userFullName: string
  userName: string
  userEmail: string
  userPassword: string
  userRolId: string
}

const EMPTY_FORM: UserFormValues = {
  userFullName: '',
  userName: '',
  userEmail: '',
  userPassword: '',
  userRolId: '',
}

const PAGE_SIZE = 20

interface RoleOption {
  rolId: number
  rolName: string
  rolEnable: boolean
}

interface UserManagementProps {
  userId: number | null
}

const ROLES_RESOURCE = DATA_RESOURCES.find((resource) => resource.key === 'roles')

const parseRoles = (records: ApiRecord[]): RoleOption[] =>
  records.map((record) => {
    if (
      typeof record.rolId !== 'number' ||
      typeof record.rolName !== 'string' ||
      typeof record.rolEnable !== 'boolean'
    ) {
      throw new ResourcesServiceError('La API devolvió un catálogo de roles inválido.')
    }

    return {
      rolId: record.rolId,
      rolName: record.rolName,
      rolEnable: record.rolEnable,
    }
  })

const UserManagement = ({ userId }: UserManagementProps): ReactElement => {
  const [users, setUsers] = useState<UserRecord[]>([])
  const [roles, setRoles] = useState<RoleOption[]>([])
  const [page, setPage] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [isLoadingRoles, setIsLoadingRoles] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isFormVisible, setIsFormVisible] = useState(false)
  const [formValues, setFormValues] = useState<UserFormValues>(EMPTY_FORM)
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [rolesError, setRolesError] = useState('')

  const loadUsers = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage('')

    try {
      const response = await usersService.list(page, PAGE_SIZE)
      setUsers(response.data)
    } catch (error) {
      if (error instanceof UsersServiceError) {
        setErrorMessage(error.message)
      } else {
        throw error
      }
    } finally {
      setIsLoading(false)
    }
  }, [page])

  const loadRoles = useCallback(async () => {
    if (!ROLES_RESOURCE) {
      setRolesError('No se encontró el recurso del catálogo de roles.')
      setIsLoadingRoles(false)
      return
    }

    setIsLoadingRoles(true)
    setRolesError('')
    try {
      setRoles(parseRoles(await resourcesService.listAll(ROLES_RESOURCE)))
    } catch (error) {
      if (error instanceof ResourcesServiceError) {
        setRolesError(error.message)
      } else {
        throw error
      }
    } finally {
      setIsLoadingRoles(false)
    }
  }, [])

  useEffect(() => {
    void loadUsers()
  }, [loadUsers])

  useEffect(() => {
    void loadRoles()
  }, [loadRoles])

  const beginCreate = (): void => {
    setIsFormVisible(true)
    setEditingUser(null)
    setFormValues(EMPTY_FORM)
    setErrorMessage('')
    setSuccessMessage('')
  }

  const beginEdit = (user: UserRecord): void => {
    setIsFormVisible(true)
    setEditingUser(user)
    setFormValues({
      userFullName: user.userFullName,
      userName: user.userName,
      userEmail: user.userEmail,
      userPassword: '',
      userRolId: String(user.userRolId),
    })
    setErrorMessage('')
    setSuccessMessage('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (isLoadingRoles) {
      setErrorMessage('Espera a que se carguen los roles disponibles.')
      return
    }
    if (rolesError) {
      setErrorMessage(rolesError)
      return
    }

    const roleId = Number(formValues.userRolId)
    if (!Number.isInteger(roleId) || roleId < 1) {
      setErrorMessage('Selecciona un rol válido.')
      return
    }
    if (
      !roles.some(
        (role) => role.rolId === roleId && (role.rolEnable || roleId === editingUser?.userRolId),
      )
    ) {
      setErrorMessage('Selecciona un rol activo del catálogo.')
      return
    }

    setIsSaving(true)
    try {
      if (editingUser) {
        if (userId === null) {
          setErrorMessage('No fue posible identificar al usuario que realiza el cambio.')
          return
        }

        const response = await usersService.update({
          userId: editingUser.userId,
          userFullName: formValues.userFullName.trim(),
          userName: formValues.userName.trim(),
          userEmail: formValues.userEmail.trim(),
          userRolId: roleId,
          userModificatorId: userId,
        })
        setSuccessMessage(response.message_user)
      } else {
        const newUser: UserCreateInput = {
          userFullName: formValues.userFullName.trim(),
          userName: formValues.userName.trim(),
          userEmail: formValues.userEmail.trim(),
          userPassword: formValues.userPassword,
          userRolId: roleId,
        }
        const response = await usersService.create(newUser)
        setSuccessMessage(response.message_user)
      }

      setEditingUser(null)
      setIsFormVisible(false)
      setFormValues(EMPTY_FORM)
      await loadUsers()
    } catch (error) {
      if (error instanceof UsersServiceError) {
        setErrorMessage(error.message)
      } else {
        throw error
      }
    } finally {
      setIsSaving(false)
    }
  }

  const updateFormValue = (field: keyof UserFormValues, value: string): void => {
    setFormValues((current) => ({ ...current, [field]: value }))
  }

  const selectableRoles = roles.filter(
    (role) => role.rolEnable || role.rolId === editingUser?.userRolId,
  )

  return (
    <section id="users" aria-labelledby="users-heading" className="scroll-mt-6">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="users-heading" className="text-xl font-semibold text-slate-900">
            Usuarios
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Información cargada desde la base de datos a través de la API.
          </p>
        </div>
        <Button
          type="button"
          onClick={beginCreate}
          className="w-auto px-4 py-2.5 text-sm shadow-none"
        >
          Registrar usuario
        </Button>
      </div>

      {(errorMessage || successMessage) && (
        <p
          role={errorMessage ? 'alert' : 'status'}
          className={`mb-4 rounded-xl border px-4 py-3 text-sm ${
            errorMessage
              ? 'border-red-200 bg-red-50 text-red-700'
              : 'border-emerald-200 bg-emerald-50 text-emerald-700'
          }`}
        >
          {errorMessage || successMessage}
        </p>
      )}

      {isFormVisible && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 grid gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:grid-cols-2"
        >
          <h3 className="text-base font-semibold text-slate-900 sm:col-span-2">
            {editingUser ? 'Actualizar usuario' : 'Nuevo usuario'}
          </h3>
          {rolesError && (
            <p
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2"
            >
              {rolesError}
            </p>
          )}
          <Input
            id="userFullName"
            label="Nombre completo"
            value={formValues.userFullName}
            onChange={(event) => updateFormValue('userFullName', event.target.value)}
            required
            disabled={isSaving}
          />
          <Input
            id="userName"
            label="Nombre de usuario"
            value={formValues.userName}
            onChange={(event) => updateFormValue('userName', event.target.value)}
            required
            disabled={isSaving}
          />
          <Input
            id="userEmail"
            label="Correo electrónico"
            type="email"
            value={formValues.userEmail}
            onChange={(event) => updateFormValue('userEmail', event.target.value)}
            required
            disabled={isSaving}
          />
          {!editingUser && (
            <Input
              id="userPassword"
              label="Contraseña"
              type="password"
              autoComplete="new-password"
              value={formValues.userPassword}
              onChange={(event) => updateFormValue('userPassword', event.target.value)}
              required
              minLength={6}
              disabled={isSaving}
            />
          )}
          <label
            htmlFor="userRolId"
            className="grid gap-1.5 text-sm font-medium text-slate-700"
          >
            Rol *
            <select
            id="userRolId"
            value={formValues.userRolId}
            onChange={(event) => updateFormValue('userRolId', event.target.value)}
            required
            disabled={isSaving || isLoadingRoles || Boolean(rolesError)}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15 disabled:opacity-70"
            >
              <option value="">Selecciona un rol</option>
              {selectableRoles.map((role) => (
                <option key={role.rolId} value={String(role.rolId)}>
                  {role.rolName}{role.rolEnable ? '' : ' (inactivo)'}
                </option>
              ))}
            </select>
            {isLoadingRoles && (
              <span className="font-normal text-slate-500">Cargando roles...</span>
            )}
            {!isLoadingRoles && !rolesError && selectableRoles.length === 0 && (
              <span className="font-normal text-amber-700">
                No hay roles activos disponibles.
              </span>
            )}
          </label>
          <div className="flex items-center gap-3 sm:col-span-2 sm:justify-end">
            <Button
              type="button"
              onClick={() => setIsFormVisible(false)}
              className="w-auto bg-slate-100 px-4 py-2.5 text-sm text-slate-700 shadow-none hover:bg-slate-200"
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={
                isSaving ||
                isLoadingRoles ||
                Boolean(rolesError) ||
                selectableRoles.length === 0
              }
              className="w-auto px-4 py-2.5 text-sm shadow-none disabled:cursor-not-allowed disabled:opacity-70"
            >
              {isSaving ? 'Guardando...' : editingUser ? 'Guardar cambios' : 'Crear usuario'}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {isLoading ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500" role="status">
            Cargando usuarios...
          </p>
        ) : users.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            No hay usuarios para mostrar en esta página.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th scope="col" className="px-5 py-3">Nombre</th>
                  <th scope="col" className="px-5 py-3">Usuario</th>
                  <th scope="col" className="px-5 py-3">Correo</th>
                  <th scope="col" className="px-5 py-3">Rol</th>
                  <th scope="col" className="px-5 py-3">Estado</th>
                  <th scope="col" className="px-5 py-3"><span className="sr-only">Acciones</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((user) => (
                  <tr key={user.userId} className="text-slate-700">
                    <td className="px-5 py-3 font-medium text-slate-900">{user.userFullName}</td>
                    <td className="px-5 py-3">{user.userName}</td>
                    <td className="px-5 py-3">{user.userEmail}</td>
                    <td className="px-5 py-3">
                      {roles.find((role) => role.rolId === user.userRolId)?.rolName ??
                        'Rol no disponible'}
                    </td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        user.userEnable
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {user.userEnable ? 'Activo' : 'Inactivo'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => beginEdit(user)}
                        className="font-medium text-violet-700 hover:text-violet-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                      >
                        Editar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-500">Página {page}</p>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1 || isLoading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Anterior
            </button>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={users.length < PAGE_SIZE || isLoading}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Siguiente
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

export default UserManagement
