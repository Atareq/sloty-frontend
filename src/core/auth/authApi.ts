import { apiRequest } from '../api/apiClient'
import { apiEndpoints } from '../../shared/api/apiEndpoints'
import type {
  CurrentUserProfile,
  LoginRequest,
  RefreshTokenRequest,
  TokenPair,
} from './auth.types'

/**
 * Thin auth API wrapper for the backend-backed JWT login flow.
 *
 * Components call this wrapper instead of constructing auth endpoint URLs
 * directly, keeping API paths centralized in the shared endpoint registry.
 */
export function loginWithPassword(payload: LoginRequest): Promise<TokenPair> {
  return apiRequest<TokenPair>(apiEndpoints.auth.token, {
    method: 'POST',
    body: payload,
  })
}

export interface PlayerRegistrationRequest {
  phone_number: string
  password: string
  full_name: string
}

/**
 * Player self sign-up. Always anonymous (no stale token, no refresh) and
 * returns a JWT pair so the player is logged in immediately.
 */
export function registerPlayer(
  payload: PlayerRegistrationRequest,
): Promise<TokenPair> {
  return apiRequest<TokenPair>(apiEndpoints.auth.playerRegister, {
    method: 'POST',
    body: payload,
    omitAuth: true,
    skipAuthRefresh: true,
  })
}

export function refreshAccessToken(
  payload: RefreshTokenRequest,
): Promise<Pick<TokenPair, 'access'>> {
  return apiRequest<Pick<TokenPair, 'access'>>(apiEndpoints.auth.refresh, {
    method: 'POST',
    body: payload,
  })
}

export function fetchCurrentUserProfile(): Promise<CurrentUserProfile> {
  return apiRequest<CurrentUserProfile>(apiEndpoints.auth.me)
}

export interface ChangePasswordPayload {
  current_password: string
  new_password: string
  new_password_confirmation: string
}

export function changePassword(payload: ChangePasswordPayload): Promise<void> {
  return apiRequest<void>(apiEndpoints.auth.passwordChange, {
    method: 'POST',
    body: payload,
  })
}
