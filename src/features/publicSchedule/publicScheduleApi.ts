import { apiRequest, type ApiRequestOptions } from '../../core/api/apiClient'
import { apiEndpoints } from '../../shared/api/apiEndpoints'
import type {
  CreatePlayerBookingRequestPayload,
  PlayerBookingRequest,
  PublicCourtAvailabilityResponse,
  PublicScheduleParams,
} from './publicSchedule.types'
import type { PaginatedResponse } from '../../shared/api/api.types'

/**
 * Builds the request path for the public court availability endpoint.
 */
export function buildPublicCourtAvailabilityPath(
  clubSlug: string,
  courtId: number | string,
  params?: PublicScheduleParams,
): string {
  const basePath = apiEndpoints.public.courtAvailability(clubSlug, courtId)

  if (!params?.date) {
    return basePath
  }

  const searchParams = new URLSearchParams()
  searchParams.set('date', params.date)

  return `${basePath}?${searchParams.toString()}`
}

/**
 * Fetches sanitized public availability for a court and date.
 *
 * This endpoint is public, guest-accessible, and requires no authentication.
 * It contains no customer names, phones, notes, booking IDs, or money amounts.
 */
export async function getPublicCourtAvailability(
  clubSlug: string,
  courtId: number | string,
  params?: PublicScheduleParams,
  options: Pick<ApiRequestOptions, 'signal'> = {},
): Promise<PublicCourtAvailabilityResponse> {
  return apiRequest<PublicCourtAvailabilityResponse>(
    buildPublicCourtAvailabilityPath(clubSlug, courtId, params),
    {
      method: 'GET',
      signal: options.signal,
      skipAuthRefresh: true,
      omitAuth: true,
    },
  )
}

/**
 * Submits a logged-in player's booking request (multipart with the transfer
 * screenshot). Authenticated as the player — NOT anonymous like availability.
 * Retrying with the same `clientRequestId` returns the same request.
 */
export function createPlayerBookingRequest(
  clubSlug: string,
  courtId: number | string,
  payload: CreatePlayerBookingRequestPayload,
): Promise<PlayerBookingRequest> {
  const formData = new FormData()
  formData.append('client_request_id', payload.clientRequestId)
  formData.append('start_time', payload.startTime)
  formData.append('end_time', payload.endTime)
  formData.append('customer_name', payload.customerName)
  formData.append('notes', payload.notes)
  formData.append('payment_method', String(payload.paymentMethodId))
  formData.append('sender_phone', payload.senderPhone)
  formData.append('receipt_image', payload.receiptImage)

  return apiRequest<PlayerBookingRequest>(
    apiEndpoints.player.createBookingRequest(clubSlug, courtId),
    { method: 'POST', body: formData },
  )
}

/** Lists the logged-in player's own requests (newest first). */
export function listPlayerBookingRequests(
  page = 1,
): Promise<PaginatedResponse<PlayerBookingRequest>> {
  const path =
    page > 1
      ? `${apiEndpoints.player.bookingRequests}?page=${page}`
      : apiEndpoints.player.bookingRequests
  return apiRequest<PaginatedResponse<PlayerBookingRequest>>(path)
}
