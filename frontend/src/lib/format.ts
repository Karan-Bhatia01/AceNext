/** Formats an ISO timestamp for UI lists and chart labels. */
export function formatDate(iso: string, { withYear = true }: { withYear?: boolean } = {}): string {
  return new Date(iso).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    ...(withYear ? { year: 'numeric' } : {}),
  })
}
