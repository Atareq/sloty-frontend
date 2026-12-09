import type { MatcherFunction } from '@testing-library/react'

/** Matches a `<p>` by its whole text, children included (e.g. a time range of `<bdi>`s). */
export function byTextContent(text: string): MatcherFunction {
  return (_content, element) => element?.tagName === 'P' && element.textContent === text
}
