import { useCallback, useEffect, useState } from 'react'
import type { FormEvent, ReactElement } from 'react'
import { Button } from '../ui/Button'
import { Input } from '../ui/Input'
import {
  DATA_RESOURCES,
  ResourcesServiceError,
  resourcesService,
} from '../../services/resources.service'
import {
  usersService,
  UsersServiceError,
} from '../../services/users.service'
import type {
  ApiRecord,
  DataResource,
  ResourceField,
  ResourceLookup,
} from '../../services/resources.service'

const PAGE_SIZE = 20
const ADMIN_ROLE_ID = Number(import.meta.env.VITE_ADMIN_ROLE_ID ?? 1)

interface ResourceWorkspaceProps {
  area: 'planning' | 'catalogs'
  userId: number | null
  roleId: number | null
}

type FormValues = Record<string, string | boolean>

const getInitialValues = (resource: DataResource): FormValues =>
  Object.fromEntries(
    resource.fields.map((field) => [
      field.key,
      field.defaultValue ?? (field.type === 'boolean' ? false : ''),
    ]),
  )

const toFormValue = (field: ResourceField, value: unknown): string | boolean => {
  if (field.type === 'boolean') return typeof value === 'boolean' ? value : false
  if (value === null || value === undefined) return ''
  if (field.type === 'date') return String(value).slice(0, 10)
  return String(value)
}

const toRequestValue = (field: ResourceField, value: string | boolean): string | number | boolean | null => {
  if (field.type === 'boolean') return value === true
  if (field.type === 'number' || field.type === 'decimal') {
    if (typeof value !== 'string' || value.trim() === '') return null
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : null
  }
  if (typeof value !== 'string' || value.trim() === '') return null
  return value.trim()
}

const formatCell = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—'
  if (typeof value === 'boolean') return value ? 'Sí' : 'No'
  return String(value)
}

const getLookupKey = (lookup: ResourceLookup): string =>
  lookup.type === 'users' ? 'users' : lookup.resourceKey

const getLookupIdField = (lookup: ResourceLookup): string | null => {
  if (lookup.type === 'users') return 'userId'
  return DATA_RESOURCES.find((item) => item.key === lookup.resourceKey)?.idField ?? null
}

const formatLookupLabel = (record: ApiRecord, labelFields: string[]): string => {
  const label = labelFields
    .map((key) => record[key])
    .filter((value): value is string => typeof value === 'string' && value.trim() !== '')
    .join(' — ')
  return label || 'Opción sin nombre'
}

const ResourceWorkspace = ({
  area,
  userId,
  roleId,
}: ResourceWorkspaceProps): ReactElement => {
  const availableResources = DATA_RESOURCES.filter((item) => item.area === area)
  const [resourceKey, setResourceKey] = useState(availableResources[0].key)
  const [page, setPage] = useState(1)
  const [records, setRecords] = useState<ApiRecord[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [isFormVisible, setIsFormVisible] = useState(false)
  const [editingRecord, setEditingRecord] = useState<ApiRecord | null>(null)
  const [formValues, setFormValues] = useState<FormValues>({})
  const [lookupOptions, setLookupOptions] = useState<Record<string, ApiRecord[]>>({})
  const [isLoadingLookups, setIsLoadingLookups] = useState(false)
  const [lookupError, setLookupError] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  const resource =
    availableResources.find((item) => item.key === resourceKey) ?? availableResources[0]
  const canWrite = !resource.adminWrite || roleId === ADMIN_ROLE_ID

  const getFieldLookupOptions = (field: ResourceField): ApiRecord[] => {
    if (!field.lookup) return []
    const lookupKey = getLookupKey(field.lookup)
    const idField = getLookupIdField(field.lookup)
    if (!idField) return []

    const currentValue = editingRecord?.[field.key]
    return (lookupOptions[lookupKey] ?? []).filter((option) => {
      const isActive =
        field.lookup?.type !== 'resource' ||
        !field.lookup.activeField ||
        option[field.lookup.activeField] === true
      return (
        isActive ||
        (currentValue !== null &&
          currentValue !== undefined &&
          String(option[idField]) === String(currentValue))
      )
    })
  }

  const hasUnavailableRequiredLookup =
    !editingRecord &&
    resource.fields.some(
      (field) =>
        field.requiredOnCreate &&
        field.lookup &&
        getFieldLookupOptions(field).length === 0,
    )

  const formatResourceCell = (field: ResourceField, value: unknown): string => {
    if (!field.lookup || value === null || value === undefined || value === '') {
      return formatCell(value)
    }

    const idField = getLookupIdField(field.lookup)
    if (!idField) return formatCell(value)
    const option = (lookupOptions[getLookupKey(field.lookup)] ?? []).find(
      (item) => String(item[idField]) === String(value),
    )
    if (!option) {
      return isLoadingLookups ? 'Cargando...' : `No disponible (${String(value)})`
    }
    return formatLookupLabel(option, field.lookup.labelFields)
  }

  const loadRecords = useCallback(async () => {
    setIsLoading(true)
    setErrorMessage('')

    try {
      const result = await resourcesService.list(resource, page, PAGE_SIZE)
      setRecords(result)
    } catch (error) {
      if (error instanceof ResourcesServiceError) {
        setErrorMessage(error.message)
      } else {
        throw error
      }
    } finally {
      setIsLoading(false)
    }
  }, [page, resource])

  useEffect(() => {
    void loadRecords()
  }, [loadRecords])

  useEffect(() => {
    let isCurrent = true
    const lookups = new Map<string, ResourceLookup>()

    for (const field of [...resource.displayFields, ...resource.fields]) {
      if (field.lookup) lookups.set(getLookupKey(field.lookup), field.lookup)
    }

    setLookupOptions({})
    setLookupError('')
    if (lookups.size === 0) {
      setIsLoadingLookups(false)
      return () => {
        isCurrent = false
      }
    }

    setIsLoadingLookups(true)
    const loadLookups = async (): Promise<void> => {
      const entries = await Promise.all(
        Array.from(lookups.entries()).map(async ([key, lookup]) => {
          if (lookup.type === 'users') {
            const users = await usersService.listAllAssignees()
            return [
              key,
              users.map((user) => ({
                userId: user.userId,
                userFullName: user.userFullName,
                userName: user.userName,
              })),
            ] as const
          }

          const lookupResource = DATA_RESOURCES.find(
            (item) => item.key === lookup.resourceKey,
          )
          if (!lookupResource) {
            throw new ResourcesServiceError(
              `No se configuró el catálogo requerido: ${lookup.resourceKey}.`,
            )
          }
          return [key, await resourcesService.listAll(lookupResource)] as const
        }),
      )

      if (isCurrent) setLookupOptions(Object.fromEntries(entries))
    }

    void loadLookups()
      .catch((error: unknown) => {
        if (!isCurrent) return
        if (error instanceof ResourcesServiceError || error instanceof UsersServiceError) {
          setLookupError(error.message)
          return
        }

        console.error(error)
        setLookupError('Ocurrió un error inesperado al cargar las opciones.')
      })
      .finally(() => {
        if (isCurrent) setIsLoadingLookups(false)
      })

    return () => {
      isCurrent = false
    }
  }, [resource])

  const selectResource = (key: string): void => {
    setResourceKey(key)
    setPage(1)
    setRecords([])
    setIsFormVisible(false)
    setEditingRecord(null)
    setErrorMessage('')
    setSuccessMessage('')
  }

  const beginCreate = (): void => {
    setEditingRecord(null)
    setFormValues(getInitialValues(resource))
    setIsFormVisible(true)
    setErrorMessage('')
    setSuccessMessage('')
  }

  const beginEdit = (record: ApiRecord): void => {
    setEditingRecord(record)
    setFormValues(
      Object.fromEntries(
        resource.fields.map((field) => [
          field.key,
          toFormValue(field, record[field.key]),
        ]),
      ),
    )
    setIsFormVisible(true)
    setErrorMessage('')
    setSuccessMessage('')
  }

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')

    if (isLoadingLookups) {
      setErrorMessage('Espera a que se carguen las opciones del formulario.')
      return
    }

    if (lookupError) {
      setErrorMessage(lookupError)
      return
    }

    if (hasUnavailableRequiredLookup) {
      setErrorMessage(
        'No hay opciones activas para uno de los campos requeridos. Revisa los catálogos relacionados.',
      )
      return
    }

    if (userId === null) {
      setErrorMessage('No fue posible identificar la sesión activa. Vuelve a iniciar sesión.')
      return
    }

    const values = Object.fromEntries(
      resource.fields.map((field) => [
        field.key,
        toRequestValue(field, formValues[field.key] ?? ''),
      ]),
    ) as Record<string, string | boolean | number | null>

    setIsSaving(true)
    try {
      const message = editingRecord
        ? await resourcesService.update(
            resource,
            Number(editingRecord[resource.idField]),
            values,
            userId,
          )
        : await resourcesService.create(resource, values, userId)
      setSuccessMessage(message)
      setIsFormVisible(false)
      setEditingRecord(null)
      await loadRecords()
    } catch (error) {
      if (error instanceof ResourcesServiceError) {
        setErrorMessage(error.message)
      } else {
        throw error
      }
    } finally {
      setIsSaving(false)
    }
  }

  const updateFormValue = (field: ResourceField, value: string | boolean): void => {
    setFormValues((current) => ({ ...current, [field.key]: value }))
  }

  const renderFormField = (field: ResourceField): ReactElement => {
    const required = field.requiredOnCreate === true && !editingRecord

    if (field.lookup) {
      const idField = getLookupIdField(field.lookup)
      const options = getFieldLookupOptions(field)
      const hasNoOptions = options.length === 0

      return (
        <label
          key={field.key}
          htmlFor={`resource-${resource.key}-${field.key}`}
          className="grid gap-1.5 text-sm font-medium text-slate-700"
        >
          <span>{field.label}{required ? ' *' : ''}</span>
          <select
            id={`resource-${resource.key}-${field.key}`}
            value={String(formValues[field.key] ?? '')}
            onChange={(event) => updateFormValue(field, event.target.value)}
            required={required}
            disabled={
              isSaving ||
              isLoadingLookups ||
              Boolean(lookupError) ||
              idField === null ||
              (required && hasNoOptions)
            }
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15 disabled:opacity-70"
          >
            <option value="">
              {required ? 'Selecciona una opción' : 'Sin selección'}
            </option>
            {idField &&
              options.map((option) => (
                <option key={String(option[idField])} value={String(option[idField])}>
                  {formatLookupLabel(option, field.lookup?.labelFields ?? [])}
                </option>
              ))}
          </select>
          {required && hasNoOptions && !isLoadingLookups && !lookupError && (
            <span className="font-normal text-amber-700">
              No hay opciones activas; revisa el catálogo relacionado.
            </span>
          )}
        </label>
      )
    }

    if (field.type === 'boolean') {
      return (
        <label key={field.key} className="flex items-center gap-3 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={formValues[field.key] === true}
            onChange={(event) => updateFormValue(field, event.target.checked)}
            disabled={isSaving}
            className="h-4 w-4 rounded border-slate-300 text-violet-600 focus:ring-violet-500"
          />
          {field.label}
        </label>
      )
    }

    if (field.type === 'textarea') {
      return (
        <label
          key={field.key}
          className="grid gap-1.5 text-sm font-medium text-slate-700 sm:col-span-2"
        >
          {field.label}{required ? ' *' : ''}
          <textarea
            value={String(formValues[field.key] ?? '')}
            onChange={(event) => updateFormValue(field, event.target.value)}
            required={required}
            disabled={isSaving}
            rows={3}
            className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-sm text-slate-900 focus:border-violet-500 focus:outline-none focus:ring-4 focus:ring-violet-500/15 disabled:opacity-70"
          />
        </label>
      )
    }

    return (
      <Input
        key={field.key}
        id={`resource-${resource.key}-${field.key}`}
        label={`${field.label}${required ? ' *' : ''}`}
        type={
          field.type === 'number' || field.type === 'decimal'
            ? 'number'
            : field.type
        }
        min={field.type === 'number' ? '0' : undefined}
        step={field.type === 'decimal' ? '0.1' : field.type === 'number' ? '1' : undefined}
        value={String(formValues[field.key] ?? '')}
        onChange={(event) => updateFormValue(field, event.target.value)}
        required={required}
        disabled={isSaving}
      />
    )
  }

  const renderResourceButtons = (items: DataResource[]): ReactElement[] =>
    items.map((item) => (
      <button
        key={item.key}
        type="button"
        onClick={() => selectResource(item.key)}
        aria-pressed={resource.key === item.key}
        className={`rounded-xl px-3 py-2 text-sm font-medium transition ${
          resource.key === item.key
            ? 'bg-violet-600 text-white'
            : 'border border-slate-200 bg-white text-slate-700 hover:border-violet-200 hover:text-violet-700'
        }`}
      >
        {item.label}
      </button>
    ))

  return (
    <section id={`workspace-${area}`} aria-labelledby="workspace-heading" className="space-y-6">
      <div>
        <h2 id="workspace-heading" className="text-xl font-semibold text-slate-900">
          {area === 'planning' ? 'Planificación' : 'Catálogos'}
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          {area === 'planning'
            ? 'Organiza iniciativas, backlog, tareas y comentarios de tu equipo.'
            : 'Consulta los valores de referencia utilizados en la planificación.'}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
        <nav aria-label={`Secciones de ${area === 'planning' ? 'planificación' : 'catálogos'}`} className="flex flex-wrap gap-2">
          {renderResourceButtons(availableResources)}
        </nav>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">{resource.label}</h3>
            <p className="mt-1 text-sm text-slate-500">{resource.description}</p>
          </div>
          {canWrite && (
            <Button
              type="button"
              onClick={beginCreate}
              className="w-auto px-4 py-2.5 text-sm shadow-none"
            >
              Nuevo registro
            </Button>
          )}
        </div>

        {(errorMessage || successMessage) && (
          <p
            role={errorMessage ? 'alert' : 'status'}
            className={`mx-5 mt-4 rounded-xl border px-4 py-3 text-sm ${
              errorMessage
                ? 'border-red-200 bg-red-50 text-red-700'
                : 'border-emerald-200 bg-emerald-50 text-emerald-700'
            }`}
          >
            {errorMessage || successMessage}
          </p>
        )}

        {isFormVisible && canWrite && (
          <form
            onSubmit={handleSubmit}
            className="m-5 grid gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2"
          >
            <h4 className="text-base font-semibold text-slate-900 sm:col-span-2">
              {editingRecord ? 'Editar registro' : 'Nuevo registro'}
            </h4>
            {lookupError && (
              <p
                role="alert"
                className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 sm:col-span-2"
              >
                {lookupError}
              </p>
            )}
            {resource.fields.map(renderFormField)}
            <div className="flex items-center justify-end gap-3 sm:col-span-2">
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
                  isLoadingLookups ||
                  Boolean(lookupError) ||
                  hasUnavailableRequiredLookup
                }
                className="w-auto px-4 py-2.5 text-sm shadow-none disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSaving ? 'Guardando...' : editingRecord ? 'Guardar cambios' : 'Crear'}
              </Button>
            </div>
          </form>
        )}

        {isLoading ? (
          <p role="status" className="px-5 py-10 text-center text-sm text-slate-500">
            Consultando {resource.label.toLowerCase()}...
          </p>
        ) : records.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-slate-500">
            No hay registros disponibles en esta página.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  {resource.displayFields.map((field) => (
                    <th key={field.key} scope="col" className="px-5 py-3">
                      {field.label}
                    </th>
                  ))}
                  {canWrite && (
                    <th scope="col" className="px-5 py-3">
                      <span className="sr-only">Acciones</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((record, index) => (
                  <tr key={String(record[resource.idField] ?? index)} className="text-slate-700">
                    {resource.displayFields.map((field) => (
                      <td key={field.key} className="px-5 py-3">
                        {formatResourceCell(field, record[field.key])}
                      </td>
                    ))}
                    {canWrite && (
                      <td className="px-5 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => beginEdit(record)}
                          className="font-medium text-violet-700 hover:text-violet-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
                        >
                          Editar
                        </button>
                      </td>
                    )}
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
              disabled={records.length < PAGE_SIZE || isLoading}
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

export default ResourceWorkspace
