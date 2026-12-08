import { useEffect, useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router'

/** Async pages (data loads after mount) get a short window to grow tall enough. */
const RESTORE_TIMEOUT_MS = 1500

/**
 * Canonical route-level scroll behavior (DESIGN.md Rule 4).
 *
 * - Back/forward (POP) inside this layout returns to exactly where the user
 *   was scrolled on that history entry.
 * - New page navigation (PUSH/REPLACE to another pathname) and the first mount
 *   start at the top.
 * - Hash/anchor navigation keeps the intended section.
 * - Query-only updates (live search, filters) do not move the page.
 */
export function RouteScrollReset() {
  const location = useLocation()
  const navigationType = useNavigationType()
  // Saved window scroll per history entry (location.key) for this layout.
  const scrollPositionsRef = useRef(new Map<string, number>())
  const currentKeyRef = useRef(location.key)
  const hasMountedRef = useRef(false)

  useLayoutEffect(() => {
    currentKeyRef.current = location.key
  }, [location.key])

  // Remember the scroll position of the current history entry.
  useEffect(() => {
    let isScheduled = false
    let frame = 0
    function handleScroll() {
      if (isScheduled) {
        return
      }
      isScheduled = true
      frame = window.requestAnimationFrame(() => {
        isScheduled = false
        scrollPositionsRef.current.set(currentKeyRef.current, window.scrollY)
      })
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      window.cancelAnimationFrame(frame)
    }
  }, [])

  useLayoutEffect(() => {
    const isFirstMount = !hasMountedRef.current
    hasMountedRef.current = true

    if (location.hash) {
      const elementId = decodeURIComponent(location.hash.slice(1))
      const target = document.getElementById(elementId)

      if (target) {
        target.scrollIntoView()
        return
      }
    }

    const savedPosition =
      !isFirstMount && navigationType === 'POP'
        ? scrollPositionsRef.current.get(location.key)
        : undefined

    if (savedPosition === undefined) {
      window.scrollTo(0, 0)
      return
    }

    window.scrollTo(0, savedPosition)

    // Content that loads after mount may not be tall enough yet: keep trying
    // briefly, and stop as soon as the user scrolls on their own.
    const deadline = Date.now() + RESTORE_TIMEOUT_MS
    let frame = 0
    let userInterrupted = false
    const stop = () => {
      userInterrupted = true
    }
    window.addEventListener('wheel', stop, { passive: true })
    window.addEventListener('touchstart', stop, { passive: true })

    const retry = () => {
      if (userInterrupted || Date.now() > deadline) {
        return
      }
      if (Math.abs(window.scrollY - savedPosition) > 1) {
        window.scrollTo(0, savedPosition)
        frame = window.requestAnimationFrame(retry)
      }
    }
    frame = window.requestAnimationFrame(retry)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener('wheel', stop)
      window.removeEventListener('touchstart', stop)
    }
    // location.key changes on every navigation, including query-only ones;
    // only pathname/hash changes may move the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.hash, location.pathname])

  return null
}
