import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { ShieldCheck } from 'lucide-react'
import {
  getApiErrorMessage,
  getApiFieldErrors,
  getFirstFieldErrorMessage,
} from '../../../core/api/apiError.helpers'
import { useAuth } from '../../../core/auth/useAuth'
import { listCourts } from '../../courts/courtsApi'
import { AppButton } from '../../../shared/components/AppButton/AppButton'
import { AppCard } from '../../../shared/components/AppCard/AppCard'
import { AppSuccessNotice } from '../../../shared/components/AppSuccessNotice/AppSuccessNotice'
import { useOfflineReadonly } from '../../../shared/hooks/useOfflineReadonly'
import {
  PlayerRequestCard,
  type PlayerRequestConfirmResult,
} from '../components/PlayerRequestCard'
import { PlayerProfileSheet } from '../components/PlayerProfileSheet'
import { RejectPlayerRequestSheet } from '../components/RejectPlayerRequestSheet'
import { playerRequestsCopy as copy } from '../playerRequests.copy'
import {
  formatOwnerPendingRequestsCount,
  formatPendingRequestsCount,
  isDecidedElsewhereError,
} from '../playerRequests.helpers'
import {
  acceptPlayerRequest,
  fetchAllPendingPlayerRequests,
  rejectPlayerRequest,
} from '../playerRequestsApi'
import { usePlayerRequestsCount } from '../playerRequestsCountContext'
import type { PendingPlayerRequest } from '../playerRequests.types'

const CONFIRMED_CARD_VISIBLE_MS = 2500

type LoadState = 'loading' | 'ready' | 'error'

interface PageNotice {
  message: string
  tone: 'success' | 'warning'
}

function parseBookingId(value: string | null): number | null {
  const id = Number(value)
  return Number.isInteger(id) && id > 0 ? id : null
}

export function PlayerRequestsPage() {
  const { role, selectedClubSlug } = useAuth()
  const { isOffline } = useOfflineReadonly(copy.offline)
  const { decrement, setCount } = usePlayerRequestsCount()
  const [searchParams, setSearchParams] = useSearchParams()
  const focusBookingId = parseBookingId(searchParams.get('booking'))
  const [highlightedId] = useState(focusBookingId)
  const canDecide = role === 'OWNER' || role === 'ADMIN'
  const [showCourtName, setShowCourtName] = useState(false)

  const [requests, setRequests] = useState<PendingPlayerRequest[]>([])
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [loadError, setLoadError] = useState<string | null>(null)
  const [confirmedAmounts, setConfirmedAmounts] = useState<Record<number, string>>({})
  const [rejecting, setRejecting] = useState<PendingPlayerRequest | null>(null)
  const [rejectError, setRejectError] = useState<string | null>(null)
  const [isRejecting, setIsRejecting] = useState(false)
  const [profileFor, setProfileFor] = useState<PendingPlayerRequest | null>(null)
  const [notice, setNotice] = useState<PageNotice | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const removalTimersRef = useRef<number[]>([])
  const reload = () => setReloadKey((key) => key + 1)

  // A reload keeps the rendered list (no loading blank, Rule 4).
  useEffect(() => {
    if (!selectedClubSlug) {
      return
    }
    let isActive = true
    fetchAllPendingPlayerRequests(selectedClubSlug)
      .then((all) => {
        if (!isActive) return
        setRequests(all)
        setLoadState('ready')
        setLoadError(null)
        setCount(all.length)
      })
      .catch((error: unknown) => {
        if (!isActive) return
        setLoadError(getApiErrorMessage(error, copy.loadFailed))
        setLoadState((current) => (current === 'ready' ? 'ready' : 'error'))
      })
    return () => {
      isActive = false
    }
  }, [reloadKey, selectedClubSlug, setCount])

  // The session may hold only the selected court, so ask the club how many it has.
  useEffect(() => {
    if (!selectedClubSlug) return
    let isActive = true
    listCourts(selectedClubSlug)
      .then((page) => {
        if (isActive) setShowCourtName(page.count > 1)
      })
      .catch(() => {})
    return () => {
      isActive = false
    }
  }, [selectedClubSlug])

  // Back from the payment app: show what arrived meanwhile.
  useEffect(() => {
    window.addEventListener('focus', reload)
    return () => window.removeEventListener('focus', reload)
  }, [])

  useEffect(() => {
    const timers = removalTimersRef.current
    return () => timers.forEach((timer) => window.clearTimeout(timer))
  }, [])

  // From the schedule: scroll to that card once, then drop ?booking so Back keeps its scroll.
  useEffect(() => {
    if (focusBookingId === null || loadState !== 'ready') {
      return
    }
    document
      .getElementById(`player-request-${focusBookingId}`)
      ?.scrollIntoView?.({ block: 'center', behavior: 'smooth' })
    setSearchParams({}, { replace: true })
  }, [focusBookingId, loadState, setSearchParams])

  function handleDecidedElsewhere(): void {
    setNotice({ message: copy.decidedElsewhere, tone: 'warning' })
    reload()
  }

  async function handleConfirm(
    request: PendingPlayerRequest,
    depositAmount: string,
  ): Promise<PlayerRequestConfirmResult> {
    if (!selectedClubSlug) {
      return { status: 'failed', message: copy.confirmFailed, amountError: null }
    }
    try {
      await acceptPlayerRequest(selectedClubSlug, request.id, depositAmount)
      setConfirmedAmounts((current) => ({ ...current, [request.id]: depositAmount }))
      decrement()
      const timer = window.setTimeout(() => {
        setRequests((current) => current.filter((item) => item.id !== request.id))
        setConfirmedAmounts((current) => {
          const next = { ...current }
          delete next[request.id]
          return next
        })
      }, CONFIRMED_CARD_VISIBLE_MS)
      removalTimersRef.current.push(timer)
      return { status: 'confirmed' }
    } catch (error) {
      if (isDecidedElsewhereError(error)) {
        handleDecidedElsewhere()
        return { status: 'decided-elsewhere' }
      }
      const amountError = getFirstFieldErrorMessage(
        getApiFieldErrors(error),
        'deposit_amount',
      )
      return {
        status: 'failed',
        amountError,
        message: amountError ? null : getApiErrorMessage(error, copy.confirmFailed),
      }
    }
  }

  async function handleReject(reason: string): Promise<void> {
    if (!rejecting || !selectedClubSlug) return
    if (isOffline) {
      setRejectError(copy.offline)
      return
    }
    const request = rejecting
    setIsRejecting(true)
    setRejectError(null)
    try {
      await rejectPlayerRequest(selectedClubSlug, request.id, reason)
      setRequests((current) => current.filter((item) => item.id !== request.id))
      decrement()
      setRejecting(null)
      setNotice({ message: copy.rejected, tone: 'success' })
    } catch (error) {
      if (isDecidedElsewhereError(error)) {
        setRejecting(null)
        handleDecidedElsewhere()
      } else {
        setRejectError(getApiErrorMessage(error, copy.rejectFailed))
      }
    } finally {
      setIsRejecting(false)
    }
  }

  if (!selectedClubSlug) {
    return (
      <AppCard className="text-center">
        <p className="text-sm font-bold text-[var(--sloty-text-muted)]">{copy.noClub}</p>
      </AppCard>
    )
  }

  const pendingCount = requests.filter((item) => !(item.id in confirmedAmounts)).length

  return (
    <div className="space-y-4">
      {notice ? (
        <AppSuccessNotice
          message={notice.message}
          onDismiss={() => setNotice(null)}
          tone={notice.tone}
        />
      ) : null}

      {canDecide ? (
        <p className="flex items-center gap-2 text-sm font-bold text-[var(--sloty-text-muted)]">
          <ShieldCheck aria-hidden="true" className="h-5 w-5 shrink-0" />
          {copy.trust}
        </p>
      ) : null}

      {loadState === 'loading' ? (
        <p className="text-center text-sm font-bold text-[var(--sloty-text-muted)]">
          {copy.loading}
        </p>
      ) : null}

      {loadState === 'error' ? (
        <AppCard className="space-y-3 text-center">
          <p className="text-sm font-bold text-[var(--sloty-danger)]" role="alert">
            {loadError ?? copy.loadFailed}
          </p>
          <AppButton
            onClick={() => {
              setLoadState('loading')
              reload()
            }}
            variant="secondary"
          >
            {copy.retry}
          </AppButton>
        </AppCard>
      ) : null}

      {loadState === 'ready' ? (
        requests.length === 0 ? (
          <AppCard className="text-center">
            <p className="font-black text-[var(--sloty-text-primary)]">{copy.empty}</p>
          </AppCard>
        ) : (
          <>
            {pendingCount > 0 ? (
              <div className="space-y-1">
                <h2 className="text-lg font-black text-[var(--sloty-text-primary)]">
                  {canDecide
                    ? formatPendingRequestsCount(pendingCount)
                    : formatOwnerPendingRequestsCount(pendingCount)}
                </h2>
                {canDecide ? null : (
                  <p className="text-sm font-semibold text-[var(--sloty-text-muted)]">
                    {copy.ownerDecides}
                  </p>
                )}
              </div>
            ) : null}
            <ul className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
              {requests.map((request) => (
                <li key={request.id}>
                  <PlayerRequestCard
                    canDecide={canDecide}
                    confirmedAmount={confirmedAmounts[request.id] ?? null}
                    isHighlighted={request.id === highlightedId}
                    isOffline={isOffline}
                    onConfirm={handleConfirm}
                    onOpenPlayer={setProfileFor}
                    onReject={(item) => {
                      setRejectError(null)
                      setRejecting(item)
                    }}
                    request={request}
                    showCourtName={showCourtName}
                  />
                </li>
              ))}
            </ul>
          </>
        )
      ) : null}

      {rejecting ? (
        <RejectPlayerRequestSheet
          error={rejectError}
          isOffline={isOffline}
          isSubmitting={isRejecting}
          key={rejecting.id}
          onClose={() => setRejecting(null)}
          onSubmit={(reason) => void handleReject(reason)}
          request={rejecting}
        />
      ) : null}

      {profileFor ? (
        <PlayerProfileSheet
          canManage={canDecide}
          clubSlug={selectedClubSlug}
          isOffline={isOffline}
          key={profileFor.player.id}
          onClose={() => setProfileFor(null)}
          playerName={profileFor.player.name}
          playerProfileId={profileFor.player.id}
        />
      ) : null}
    </div>
  )
}
