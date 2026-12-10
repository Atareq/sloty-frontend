import { apiRequest } from '../../core/api/apiClient'
import { apiEndpoints } from '../../shared/api/apiEndpoints'
import { fetchAllPages } from '../../shared/api/pagination.helpers'
import type { PaginatedResponse } from '../../shared/api/pagination.types'
import type { BookingListItem } from '../schedule/scheduleApi.types'
import type {
  PendingPlayerRequest,
  PlayerBlockState,
  PlayerProfileClubSummary,
  PlayerProfileRating,
} from './playerRequests.types'

function listPendingPlayerRequests(
  clubSlug: string,
  nextUrl?: string,
): Promise<PaginatedResponse<PendingPlayerRequest>> {
  return apiRequest<PaginatedResponse<PendingPlayerRequest>>(
    nextUrl ?? apiEndpoints.clubs.bookingRequests.list(clubSlug),
  )
}

export function fetchAllPendingPlayerRequests(
  clubSlug: string,
): Promise<PendingPlayerRequest[]> {
  return fetchAllPages((nextUrl) => listPendingPlayerRequests(clubSlug, nextUrl))
}

export async function getPendingPlayerRequestsCount(clubSlug: string): Promise<number> {
  const page = await listPendingPlayerRequests(clubSlug)
  return page.count
}

export function acceptPlayerRequest(
  clubSlug: string,
  bookingId: number,
  depositAmount: string,
): Promise<BookingListItem> {
  return apiRequest<BookingListItem>(
    apiEndpoints.clubs.bookings.acceptPaymentProof(clubSlug, bookingId),
    { method: 'POST', body: { deposit_amount: depositAmount } },
  )
}

export function rejectPlayerRequest(
  clubSlug: string,
  bookingId: number,
  reason: string,
): Promise<BookingListItem> {
  return apiRequest<BookingListItem>(
    apiEndpoints.clubs.bookings.rejectPaymentProof(clubSlug, bookingId),
    { method: 'POST', body: { reason } },
  )
}

export function getPlayerProfileSummary(
  clubSlug: string,
  playerProfileId: number,
): Promise<PlayerProfileClubSummary> {
  return apiRequest<PlayerProfileClubSummary>(
    apiEndpoints.clubs.playerProfiles.summary(clubSlug, playerProfileId),
  )
}

export function ratePlayer(
  clubSlug: string,
  playerProfileId: number,
  stars: number,
): Promise<PlayerProfileRating> {
  return apiRequest<PlayerProfileRating>(
    apiEndpoints.clubs.playerProfiles.rating(clubSlug, playerProfileId),
    { method: 'PUT', body: { stars } },
  )
}

export function blockPlayer(
  clubSlug: string,
  playerProfileId: number,
  reason: string,
): Promise<PlayerBlockState> {
  return apiRequest<PlayerBlockState>(
    apiEndpoints.clubs.playerProfiles.block(clubSlug, playerProfileId),
    { method: 'POST', body: { reason } },
  )
}

// A 204 (no body) resolves undefined.
export function unblockPlayer(
  clubSlug: string,
  playerProfileId: number,
): Promise<PlayerBlockState | undefined> {
  return apiRequest<PlayerBlockState | undefined>(
    apiEndpoints.clubs.playerProfiles.block(clubSlug, playerProfileId),
    { method: 'DELETE' },
  )
}
