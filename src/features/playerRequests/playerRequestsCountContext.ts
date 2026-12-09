import { createContext, useContext } from 'react'

export interface PlayerRequestsCountValue {
  count: number
  setCount: (count: number) => void
  decrement: () => void
}

// Outside AppShell (isolated page tests) the count is 0.
export const PlayerRequestsCountContext = createContext<PlayerRequestsCountValue>({
  count: 0,
  setCount: () => {},
  decrement: () => {},
})

export function usePlayerRequestsCount(): PlayerRequestsCountValue {
  return useContext(PlayerRequestsCountContext)
}
