export interface StarWeek {
  /** Unix seconds for the start of the week. */
  week: number
  total: number
}

export interface Takeoff {
  starsByYear: Readonly<Record<string, number>>
  takeoffYear: number | null
  /** Share of all stars that arrived in the takeoff year (0-1). */
  takeoffShare: number
  confidence: 'high' | 'low'
}

/** A takeoff year is "high" confidence when it holds at least this share of stars. */
const HIGH_CONFIDENCE_SHARE = 0.3

export function starsByYear(weeks: readonly StarWeek[]): Record<string, number> {
  return weeks.reduce<Record<string, number>>((acc, entry) => {
    const year = String(new Date(entry.week * 1000).getUTCFullYear())
    return { ...acc, [year]: (acc[year] ?? 0) + entry.total }
  }, {})
}

/** The calendar year in which a repo gained the most stars. */
export function computeTakeoff(weeks: readonly StarWeek[]): Takeoff {
  const byYear = starsByYear(weeks)
  const total = Object.values(byYear).reduce((sum, count) => sum + count, 0)
  if (total === 0) return { starsByYear: byYear, takeoffYear: null, takeoffShare: 0, confidence: 'low' }

  const [year, count] = Object.entries(byYear).sort((a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0]))[0] ?? ['', 0]
  const share = Math.round((count / total) * 100) / 100
  return {
    starsByYear: byYear,
    takeoffYear: Number(year),
    takeoffShare: share,
    confidence: share >= HIGH_CONFIDENCE_SHARE ? 'high' : 'low',
  }
}
