export const API_BASE_URI =
  (import.meta.env.VITE_API_BASE_URI as string | undefined)?.replace(/\/$/, '') ??
  'http://127.0.0.1:8000/websocket'

const AUTHENTICATE_ENDPOINT = `${API_BASE_URI}/users/authenticate`
const ACCESS_TOKEN_KEY = 'scrum_web.access_token'
const TOKEN_TYPE_KEY = 'scrum_web.token_type'
const USER_NAME_KEY = 'scrum_web.user_name'
const ROLE_ID_KEY = 'scrum_web.role_id'

export interface LoginCredentials {
  userName: string
  userPassword: string
}

export interface AuthenticationResponse {
  access_token: string
  token_type: string
  message_user: string
}

export interface SessionUser {
  name: string
  roleId: number | null
  id: number | null
}

export class AuthServiceError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthServiceError'
  }
}

const isAuthenticationResponse = (value: unknown): value is AuthenticationResponse => {
  if (typeof value !== 'object' || value === null) return false

  return (
    'access_token' in value &&
    typeof value.access_token === 'string' &&
    'token_type' in value &&
    typeof value.token_type === 'string' &&
    'message_user' in value &&
    typeof value.message_user === 'string'
  )
}

const getFaultMessage = (value: unknown): string | undefined => {
  if (
    typeof value === 'object' &&
    value !== null &&
    'detail' in value &&
    typeof value.detail === 'string'
  ) {
    return value.detail
  }
}

const decodeTokenPayload = (token: string): Record<string, unknown> | null => {
  const encodedPayload = token.split('.')[1]
  if (!encodedPayload) return null

  try {
    const normalizedPayload = encodedPayload.replace(/-/g, '+').replace(/_/g, '/')
    const paddedPayload = normalizedPayload.padEnd(
      normalizedPayload.length + ((4 - (normalizedPayload.length % 4)) % 4),
      '=',
    )
    const decodedPayload = atob(paddedPayload)
    return JSON.parse(decodedPayload) as Record<string, unknown>
  } catch {
    return null
  }
}

const getStoredRoleId = (): number | null => {
  const value = sessionStorage.getItem(ROLE_ID_KEY)
  if (!value) return null

  const roleId = Number(value)
  return Number.isInteger(roleId) ? roleId : null
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthenticationResponse> {
    let response: Response

    try {
      response = await fetch(AUTHENTICATE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(credentials),
      })
    } catch (error) {
      if (error instanceof TypeError) {
        throw new AuthServiceError(
          'No fue posible conectar con el servicio de autenticación. Verifica que la API esté activa y permita CORS desde esta web.',
        )
      }

      throw error
    }

    let payload: unknown
    try {
      payload = await response.json()
    } catch (error) {
      if (error instanceof SyntaxError) {
        if (!response.ok) {
          throw new AuthServiceError(
            `No fue posible autenticar. El servidor respondió con el estado ${response.status}.`,
          )
        }

        throw new AuthServiceError('El servidor devolvió una respuesta inválida.')
      }

      throw error
    }

    if (!response.ok) {
      throw new AuthServiceError(
        getFaultMessage(payload) ??
          `No fue posible autenticar. El servidor respondió con el estado ${response.status}.`,
      )
    }

    if (!isAuthenticationResponse(payload)) {
      throw new AuthServiceError('El servidor devolvió una respuesta de autenticación inválida.')
    }

    try {
      sessionStorage.setItem(ACCESS_TOKEN_KEY, payload.access_token)
      sessionStorage.setItem(TOKEN_TYPE_KEY, payload.token_type)

      const claims = decodeTokenPayload(payload.access_token)
      if (claims) {
        if (typeof claims.name === 'string') {
          sessionStorage.setItem(USER_NAME_KEY, claims.name)
        }
        if (typeof claims.role_id === 'number') {
          sessionStorage.setItem(ROLE_ID_KEY, String(claims.role_id))
        }
      }
    } catch (error) {
      if (error instanceof DOMException) {
        throw new AuthServiceError('No fue posible guardar la sesión en este navegador.')
      }

      throw error
    }

    return payload
  },

  isAuthenticated(): boolean {
    const token = sessionStorage.getItem(ACCESS_TOKEN_KEY)
    if (!token) return false

    const claims = decodeTokenPayload(token)
    if (!claims || typeof claims.exp !== 'number') return false

    if (claims.exp * 1000 <= Date.now()) {
      this.logout()
      return false
    }

    return true
  },

  getAccessToken(): string | null {
    return this.isAuthenticated() ? sessionStorage.getItem(ACCESS_TOKEN_KEY) : null
  },

  getAuthorizationHeaders(): Record<string, string> {
    const token = this.getAccessToken()
    return token ? { Authorization: `Bearer ${token}` } : {}
  },

  getSessionUser(): SessionUser {
    const token = this.getAccessToken()
    const claims = token ? decodeTokenPayload(token) : null
    const userId = claims?.sub
    const parsedUserId = typeof userId === 'string' ? Number(userId) : userId

    return {
      name: sessionStorage.getItem(USER_NAME_KEY) ?? 'Usuario',
      roleId: getStoredRoleId(),
      id:
        typeof parsedUserId === 'number' && Number.isInteger(parsedUserId)
          ? parsedUserId
          : null,
    }
  },

  logout(): void {
    sessionStorage.removeItem(ACCESS_TOKEN_KEY)
    sessionStorage.removeItem(TOKEN_TYPE_KEY)
    sessionStorage.removeItem(USER_NAME_KEY)
    sessionStorage.removeItem(ROLE_ID_KEY)
  },
}
