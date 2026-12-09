import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useOfflineReadonly } from '../../shared/hooks/useOfflineReadonly'
import { getPendingPlayerRequestsCount } from './playerRequestsApi'
import { PlayerRequestsCountContext } from './playerRequestsCountContext'

interface ClubCount {
  clubSlug: string
  count: number
}

// Count for the menu badge and schedule banner: loaded on mount and on window focus.
export function PlayerRequestsCountProvider({
  children,
  clubSlug,
}: {
  children: ReactNode
  clubSlug: string | null
}) {
  const [clubCount, setClubCount] = useState<ClubCount | null>(null)
  const { isOffline } = useOfflineReadonly()

  useEffect(() => {
    if (!clubSlug || isOffline) {
      return
    }
    let isActive = true
    function load(slug: string): void {
      getPendingPlayerRequestsCount(slug)
        .then((count) => {
          if (isActive) setClubCount({ clubSlug: slug, count })
        })
        .catch(() => {})
    }
    const handleFocus = () => load(clubSlug)
    load(clubSlug)
    window.addEventListener('focus', handleFocus)
    return () => {
      isActive = false
      window.removeEventListener('focus', handleFocus)
    }
  }, [clubSlug, isOffline])

  const setCount = useCallback(
    (count: number) => {
      if (clubSlug) setClubCount({ clubSlug, count })
    },
    [clubSlug],
  )

  const decrement = useCallback(() => {
    setClubCount((current) =>
      current ? { ...current, count: Math.max(0, current.count - 1) } : current,
    )
  }, [])

  const count = clubSlug && clubCount?.clubSlug === clubSlug ? clubCount.count : 0
  const value = useMemo(() => ({ count, setCount, decrement }), [count, setCount, decrement])

  return (
    <PlayerRequestsCountContext.Provider value={value}>
      {children}
    </PlayerRequestsCountContext.Provider>
  )
}
