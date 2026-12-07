import { API_BASE_URI, authService } from './auth.service'

export type ResourceArea = 'catalogs' | 'planning'
export type ResourceFieldType = 'text' | 'textarea' | 'number' | 'decimal' | 'date' | 'boolean'

export type ResourceLookup =
  | { type: 'users'; labelFields: string[] }
  | {
      type: 'resource'
      resourceKey: string
      labelFields: string[]
      activeField?: string
    }

export interface ResourceField {
  key: string
  label: string
  type: ResourceFieldType
  requiredOnCreate?: boolean
  defaultValue?: string | boolean
  lookup?: ResourceLookup
}

export interface DataResource {
  key: string
  area: ResourceArea
  label: string
  description: string
  idField: string
  creatorField?: string
  modificatorField?: string
  displayFields: ResourceField[]
  fields: ResourceField[]
  adminWrite?: boolean
}

export type ApiRecord = Record<string, unknown>

const field = (
  key: string,
  label: string,
  type: ResourceFieldType = 'text',
  requiredOnCreate = false,
  defaultValue?: string | boolean,
  lookup?: ResourceLookup,
): ResourceField => ({ key, label, type, requiredOnCreate, defaultValue, lookup })

const resourceLookup = (
  resourceKey: string,
  labelFields: string[],
  activeField?: string,
): ResourceLookup => ({ type: 'resource', resourceKey, labelFields, activeField })

const userLookup: ResourceLookup = {
  type: 'users',
  labelFields: ['userFullName', 'userName'],
}

const relationField = (
  key: string,
  label: string,
  lookup: ResourceLookup,
  requiredOnCreate = true,
): ResourceField => field(key, label, 'number', requiredOnCreate, undefined, lookup)

const relationDisplayField = (
  key: string,
  label: string,
  lookup: ResourceLookup,
): ResourceField => field(key, label, 'number', false, undefined, lookup)

export const DATA_RESOURCES: DataResource[] = [
  {
    key: 'initiatives',
    area: 'planning',
    label: 'Iniciativas',
    description: 'Objetivos y resultados de alto nivel.',
    idField: 'initiativeId',
    creatorField: 'initiativeCreatorId',
    modificatorField: 'initiativeModificatorId',
    displayFields: [
      field('initiativeSummary', 'Iniciativa'),
      relationDisplayField('initiativeOwner', 'Responsable', userLookup),
      relationDisplayField(
        'initiativeBusinessValue',
        'Valor',
        resourceLookup('business-values', ['businessValueName'], 'businessValueEnable'),
      ),
      relationDisplayField(
        'initiativeStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
    fields: [
      field('initiativeSummary', 'Resumen', 'text', true),
      field('initiativeDescription', 'Descripción', 'textarea', true),
      relationField('initiativeOwner', 'Responsable', userLookup),
      field('initiativeGoals', 'Objetivos', 'textarea'),
      relationField(
        'initiativeBusinessValue',
        'Valor de negocio',
        resourceLookup('business-values', ['businessValueName'], 'businessValueEnable'),
      ),
      field('initiativeTargetStart', 'Fecha de inicio', 'date'),
      field('initiativeTargetEnd', 'Fecha de término', 'date'),
      relationField(
        'initiativeStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
  },
  {
    key: 'epics',
    area: 'planning',
    label: 'Épicas',
    description: 'Agrupa funcionalidades relacionadas del producto.',
    idField: 'epicId',
    creatorField: 'epicCreatorId',
    modificatorField: 'epicModificatorId',
    displayFields: [
      field('epicName', 'Épica'),
      field('epicSummary', 'Resumen'),
      relationDisplayField('epicOwner', 'Responsable', userLookup),
      relationDisplayField(
        'epicStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
    fields: [
      field('epicName', 'Nombre', 'text', true),
      field('epicSummary', 'Resumen', 'text', true),
      field('epicDescription', 'Descripción', 'textarea', true),
      relationField(
        'epicParentLink',
        'Iniciativa',
        resourceLookup('initiatives', ['initiativeSummary']),
      ),
      relationField('epicOwner', 'Responsable', userLookup),
      field('epicStartDate', 'Fecha de inicio', 'date'),
      field('epicDueDate', 'Fecha de término', 'date'),
      relationField(
        'epicPriority',
        'Prioridad',
        resourceLookup('priorities', ['priorityName'], 'priorityEnable'),
      ),
      relationField(
        'epicStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
  },
  {
    key: 'features',
    area: 'planning',
    label: 'Features',
    description: 'Funcionalidades y criterios de aceptación.',
    idField: 'featureId',
    creatorField: 'featureCreatorId',
    modificatorField: 'featureModificatorId',
    displayFields: [
      field('featureSummary', 'Feature'),
      relationDisplayField('featureOwner', 'Responsable', userLookup),
      relationDisplayField(
        'featurePriority',
        'Prioridad',
        resourceLookup('priorities', ['priorityName'], 'priorityEnable'),
      ),
      relationDisplayField(
        'featureStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
    fields: [
      field('featureSummary', 'Resumen', 'text', true),
      field('featureDescription', 'Descripción', 'textarea', true),
      field('featuresAcceptanceCriteria', 'Criterios de aceptación', 'textarea', true),
      relationField(
        'featureParentLink',
        'Épica',
        resourceLookup('epics', ['epicName', 'epicSummary']),
      ),
      relationField('featureOwner', 'Responsable', userLookup),
      field('featureStartDate', 'Fecha de inicio', 'date'),
      field('featureDueDate', 'Fecha de término', 'date'),
      relationField(
        'featurePriority',
        'Prioridad',
        resourceLookup('priorities', ['priorityName'], 'priorityEnable'),
      ),
      relationField(
        'featureStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
  },
  {
    key: 'product-backlog-items',
    area: 'planning',
    label: 'Product backlog',
    description: 'Historias, criterios de aceptación y estimaciones.',
    idField: 'PBIId',
    creatorField: 'PBICreatorId',
    modificatorField: 'PBIModificatorId',
    displayFields: [
      field('PBISummary', 'Elemento'),
      relationDisplayField('PBIOwner', 'Responsable', userLookup),
      field('PBIStoryPoint', 'Puntos', 'number'),
      relationDisplayField(
        'PBIStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
    fields: [
      field('PBISummary', 'Resumen', 'text', true),
      field('PBIDescription', 'Descripción', 'textarea', true),
      field('PBIsAcceptanceCriteria', 'Criterios de aceptación', 'textarea', true),
      relationField('PBIOwner', 'Responsable', userLookup),
      relationField(
        'PBIParentLink',
        'Feature',
        resourceLookup('features', ['featureSummary']),
      ),
      field('PBIStoryPoint', 'Story points', 'number'),
      field('PBIStartDate', 'Fecha de inicio', 'date'),
      field('PBIDueDate', 'Fecha de término', 'date'),
      relationField(
        'PBIPriority',
        'Prioridad',
        resourceLookup('priorities', ['priorityName'], 'priorityEnable'),
        false,
      ),
      relationField(
        'PBIStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
  },
  {
    key: 'tasks',
    area: 'planning',
    label: 'Tareas',
    description: 'Trabajo asignado y estimaciones.',
    idField: 'taskId',
    creatorField: 'taskCreatorId',
    modificatorField: 'taskModificatorId',
    displayFields: [
      field('taskSummary', 'Tarea'),
      relationDisplayField('taskOwner', 'Responsable', userLookup),
      field('taskRemaningWork', 'Trabajo restante', 'decimal'),
      relationDisplayField(
        'taskStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
    fields: [
      field('taskSummary', 'Resumen', 'text', true),
      field('taskDescription', 'Descripción', 'textarea', true),
      relationField('taskOwner', 'Responsable', userLookup),
      relationField(
        'taskParentLink',
        'Elemento de backlog',
        resourceLookup('product-backlog-items', ['PBISummary']),
      ),
      field('taskOriginalEstimate', 'Estimación original', 'decimal'),
      field('taskCompletedWork', 'Trabajo completado', 'decimal'),
      field('taskRemaningWork', 'Trabajo restante', 'decimal'),
      field('taskStartDate', 'Fecha de inicio', 'date'),
      field('taskCompletedDate', 'Fecha de finalización', 'date'),
      field('taskDueDate', 'Fecha de término', 'date'),
      relationField(
        'taskActivityType',
        'Tipo de actividad',
        resourceLookup('activity-types', ['activityTypeName'], 'activityTypeEnable'),
      ),
      relationField(
        'taskStatus',
        'Estado',
        resourceLookup('statuses', ['statusName'], 'statusEnable'),
      ),
    ],
  },
  {
    key: 'task-comments',
    area: 'planning',
    label: 'Comentarios',
    description: 'Comentarios vinculados a las tareas.',
    idField: 'taskCommentId',
    creatorField: 'taskCommentCreatorId',
    modificatorField: 'taskCommentModificatorId',
    displayFields: [
      relationDisplayField(
        'taskCommentParentLink',
        'Tarea',
        resourceLookup('tasks', ['taskSummary']),
      ),
      field('taskCommentText', 'Comentario'),
      relationDisplayField('taskCommentOwner', 'Autor', userLookup),
      field('taskCommentStatus', 'Activo', 'boolean'),
    ],
    fields: [
      relationField(
        'taskCommentParentLink',
        'Tarea',
        resourceLookup('tasks', ['taskSummary']),
      ),
      relationField('taskCommentOwner', 'Autor', userLookup),
      field('taskCommentText', 'Comentario', 'textarea', true),
      field('taskCommentStatus', 'Comentario activo', 'boolean', false, true),
    ],
  },
  {
    key: 'activity-types',
    area: 'catalogs',
    label: 'Tipos de actividad',
    description: 'Clasificación de trabajo para tareas.',
    idField: 'activityTypeId',
    creatorField: 'activityTypeCreatorId',
    modificatorField: 'activityTypeModificatorId',
    displayFields: [
      field('activityTypeName', 'Tipo de actividad'),
      field('activityTypeEnable', 'Activo', 'boolean'),
    ],
    fields: [
      field('activityTypeName', 'Nombre', 'text', true),
      field('activityTypeEnable', 'Activo', 'boolean', false, true),
    ],
    adminWrite: true,
  },
  {
    key: 'business-values',
    area: 'catalogs',
    label: 'Valores de negocio',
    description: 'Opciones para priorizar iniciativas.',
    idField: 'businessValueId',
    creatorField: 'businessValueCreatorId',
    modificatorField: 'businessValueModificatorId',
    displayFields: [
      field('businessValueName', 'Valor de negocio'),
      field('businessValueEnable', 'Activo', 'boolean'),
    ],
    fields: [
      field('businessValueName', 'Nombre', 'text', true),
      field('businessValueEnable', 'Activo', 'boolean', false, true),
    ],
    adminWrite: true,
  },
  {
    key: 'priorities',
    area: 'catalogs',
    label: 'Prioridades',
    description: 'Niveles de prioridad disponibles.',
    idField: 'priorityId',
    creatorField: 'priorityCreatorId',
    modificatorField: 'priorityModificatorId',
    displayFields: [
      field('priorityName', 'Prioridad'),
      field('priorityEnable', 'Activo', 'boolean'),
    ],
    fields: [
      field('priorityName', 'Nombre', 'text', true),
      field('priorityEnable', 'Activo', 'boolean', false, true),
    ],
    adminWrite: true,
  },
  {
    key: 'statuses',
    area: 'catalogs',
    label: 'Estados',
    description: 'Estados disponibles para elementos de trabajo.',
    idField: 'statusId',
    creatorField: 'statusCreatorId',
    modificatorField: 'statusModificatorId',
    displayFields: [
      field('statusName', 'Estado'),
      field('statusEnable', 'Activo', 'boolean'),
    ],
    fields: [
      field('statusName', 'Nombre', 'text', true),
      field('statusEnable', 'Activo', 'boolean', false, true),
    ],
    adminWrite: true,
  },
  {
    key: 'roles',
    area: 'catalogs',
    label: 'Roles',
    description: 'Roles asignables a las cuentas.',
    idField: 'rolId',
    creatorField: 'rolCreatorId',
    modificatorField: 'rolModificatorId',
    displayFields: [
      field('rolName', 'Rol'),
      field('rolEnable', 'Activo', 'boolean'),
    ],
    fields: [
      field('rolName', 'Nombre', 'text', true),
      field('rolEnable', 'Activo', 'boolean', false, true),
    ],
    adminWrite: true,
  },
]

export class ResourcesServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'ResourcesServiceError'
  }
}

const request = async (url: string, init?: RequestInit): Promise<unknown> => {
  let response: Response

  try {
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
        ...authService.getAuthorizationHeaders(),
        ...init?.headers,
      },
    })
  } catch (error) {
    if (error instanceof TypeError) {
      throw new ResourcesServiceError(
        'No fue posible conectar con la API. Comprueba que el servicio esté activo y permita CORS.',
      )
    }

    throw error
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new ResourcesServiceError(
        `La API devolvió una respuesta inválida (HTTP ${response.status}).`,
      )
    }

    throw error
  }

  if (!response.ok) {
    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'detail' in payload &&
      typeof payload.detail === 'string'
        ? payload.detail
        : `La solicitud a la API falló (HTTP ${response.status}).`
    throw new ResourcesServiceError(message)
  }

  return payload
}

const parseQueryResponse = (value: unknown): ApiRecord[] => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('data' in value) ||
    !Array.isArray(value.data) ||
    !value.data.every(
      (item: unknown) => typeof item === 'object' && item !== null && !Array.isArray(item),
    )
  ) {
    throw new ResourcesServiceError('La API devolvió una lista de datos inválida.')
  }

  return value.data as ApiRecord[]
}

const parseOperationResponse = (value: unknown): string => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('message_user' in value) ||
    typeof value.message_user !== 'string'
  ) {
    throw new ResourcesServiceError('La API devolvió una respuesta de operación inválida.')
  }

  return value.message_user
}

export const resourcesService = {
  async list(resource: DataResource, page: number, rowsPerPage = 20): Promise<ApiRecord[]> {
    const query = new URLSearchParams({
      page_number: String(page),
      rows_per_page: String(rowsPerPage),
    })
    const url = `${API_BASE_URI}/${resource.area}/${resource.key}/list?${query}`
    return parseQueryResponse(await request(url))
  },

  async listAll(resource: DataResource): Promise<ApiRecord[]> {
    const rowsPerPage = 100
    const records: ApiRecord[] = []
    let page = 1

    while (true) {
      const currentPage = await this.list(resource, page, rowsPerPage)
      records.push(...currentPage)
      if (currentPage.length < rowsPerPage) return records
      page += 1
    }
  },

  async create(
    resource: DataResource,
    values: Record<string, string | boolean | number | null>,
    userId: number,
  ): Promise<string> {
    const payload: Record<string, unknown> = { ...values }
    if (resource.creatorField) payload[resource.creatorField] = userId
    const url = `${API_BASE_URI}/${resource.area}/${resource.key}/create`
    return parseOperationResponse(
      await request(url, { method: 'POST', body: JSON.stringify(payload) }),
    )
  },

  async update(
    resource: DataResource,
    id: number,
    values: Record<string, string | boolean | number | null>,
    userId: number,
  ): Promise<string> {
    const payload: Record<string, unknown> = {
      ...values,
      [resource.idField]: id,
    }
    if (resource.modificatorField) payload[resource.modificatorField] = userId
    const url = `${API_BASE_URI}/${resource.area}/${resource.key}/update`
    return parseOperationResponse(
      await request(url, { method: 'PUT', body: JSON.stringify(payload) }),
    )
  },
}
