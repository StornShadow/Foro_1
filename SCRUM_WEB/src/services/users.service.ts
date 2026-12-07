import { API_BASE_URI, authService } from './auth.service'

const USERS_ENDPOINT = `${API_BASE_URI}/users`

export interface UserRecord {
  userId: number
  userFullName: string
  userName: string
  userEmail: string
  userRolId: number
  userCreationDate: string
  userCreatorId: number | null
  userModificationDate: string | null
  userModificatorId: number | null
  userEnable: boolean
}

export interface UserAssignee {
  userId: number
  userFullName: string
  userName: string
}

export interface UsersResponse {
  status_code: number
  message_user: string
  data: UserRecord[]
}

export interface UserCreateInput {
  userFullName: string
  userName: string
  userEmail: string
  userPassword: string
  userRolId: number
}

export interface UserUpdateInput {
  userId: number
  userFullName: string
  userName: string
  userEmail: string
  userRolId: number
  userModificatorId: number
}

export interface OperationResponse {
  status_code: number
  message_user: string
}

export class UsersServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'UsersServiceError'
  }
}

const getErrorMessage = (payload: unknown): string | undefined => {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    'detail' in payload &&
    typeof payload.detail === 'string'
  ) {
    return payload.detail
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
      throw new UsersServiceError(
        'No fue posible conectar con la API. Verifica que el servicio esté activo y permita CORS.',
      )
    }

    throw error
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new UsersServiceError(
        `La API devolvió una respuesta inválida (HTTP ${response.status}).`,
      )
    }

    throw error
  }

  if (!response.ok) {
    throw new UsersServiceError(
      getErrorMessage(payload) ??
        `La solicitud a la API falló (HTTP ${response.status}).`,
    )
  }

  return payload
}

const isUserRecord = (value: unknown): value is UserRecord => {
  if (typeof value !== 'object' || value === null) return false
  const user = value as Record<string, unknown>

  return (
    typeof user.userId === 'number' &&
    typeof user.userFullName === 'string' &&
    typeof user.userName === 'string' &&
    typeof user.userEmail === 'string' &&
    typeof user.userRolId === 'number' &&
    typeof user.userCreationDate === 'string' &&
    (typeof user.userCreatorId === 'number' || user.userCreatorId === null) &&
    (typeof user.userModificationDate === 'string' || user.userModificationDate === null) &&
    (typeof user.userModificatorId === 'number' || user.userModificatorId === null) &&
    typeof user.userEnable === 'boolean'
  )
}

const isUsersResponse = (value: unknown): value is UsersResponse => {
  if (
    typeof value !== 'object' ||
    value === null
  ) {
    return false
  }

  const response = value as Record<string, unknown>
  return (
    typeof response.status_code === 'number' &&
    typeof response.message_user === 'string' &&
    Array.isArray(response.data) &&
    response.data.every(isUserRecord)
  )
}

const parseUsersResponse = (value: unknown): UsersResponse => {
  if (!isUsersResponse(value)) {
    throw new UsersServiceError('La API devolvió una lista de usuarios inválida.')
  }

  return value
}

const isUserAssignee = (value: unknown): value is UserAssignee => {
  if (typeof value !== 'object' || value === null) return false
  const user = value as Record<string, unknown>

  return (
    typeof user.userId === 'number' &&
    typeof user.userFullName === 'string' &&
    typeof user.userName === 'string'
  )
}

const parseUserAssignees = (value: unknown): UserAssignee[] => {
  if (
    typeof value !== 'object' ||
    value === null ||
    !('data' in value) ||
    !Array.isArray(value.data) ||
    !value.data.every(isUserAssignee)
  ) {
    throw new UsersServiceError('La API devolvió una lista de responsables inválida.')
  }

  return value.data
}

const isOperationResponse = (value: unknown): value is OperationResponse => {
  if (
    typeof value !== 'object' ||
    value === null
  ) {
    return false
  }

  const response = value as Record<string, unknown>
  return (
    typeof response.status_code === 'number' &&
    typeof response.message_user === 'string'
  )
}

const parseOperationResponse = (value: unknown): OperationResponse => {
  if (!isOperationResponse(value)) {
    throw new UsersServiceError('La API devolvió una respuesta de operación inválida.')
  }

  return value
}

export const usersService = {
  async list(pageNumber: number, rowsPerPage = 20): Promise<UsersResponse> {
    const query = new URLSearchParams({
      page_number: String(pageNumber),
      rows_per_page: String(rowsPerPage),
    })
    return parseUsersResponse(await request(`${USERS_ENDPOINT}/list?${query}`))
  },

  async listAssignees(pageNumber: number, rowsPerPage = 100): Promise<UserAssignee[]> {
    const query = new URLSearchParams({
      page_number: String(pageNumber),
      rows_per_page: String(rowsPerPage),
    })
    return parseUserAssignees(
      await request(`${USERS_ENDPOINT}/assignees/list?${query}`),
    )
  },

  async listAllAssignees(): Promise<UserAssignee[]> {
    const rowsPerPage = 100
    const users: UserAssignee[] = []
    let page = 1

    while (true) {
      const currentPage = await this.listAssignees(page, rowsPerPage)
      users.push(...currentPage)
      if (currentPage.length < rowsPerPage) return users
      page += 1
    }
  },

  async create(user: UserCreateInput): Promise<OperationResponse> {
    return parseOperationResponse(await request(`${USERS_ENDPOINT}/create`, {
      method: 'POST',
      body: JSON.stringify(user),
    }))
  },

  async update(user: UserUpdateInput): Promise<OperationResponse> {
    return parseOperationResponse(await request(`${USERS_ENDPOINT}/update`, {
      method: 'PUT',
      body: JSON.stringify(user),
    }))
  },
}
