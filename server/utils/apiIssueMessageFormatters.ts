import DateTimeFormats from './dateTimeUtils'
import { properCase } from './utils'

export type Formatter = (value: unknown) => string

// Values in issue data are serialised java.time types, e.g. 'PT2H30M', '2026-01-01', '10:00:00' and 'MONDAY'.
// Formatting falls back to the raw value so that an unexpected format never stops the message being shown.
const withFallback =
  (format: Formatter): Formatter =>
  value => {
    try {
      return format(value)
    } catch {
      return String(value)
    }
  }

const formatDuration = withFallback(value => {
  if (typeof value === 'number') {
    return DateTimeFormats.totalMinutesToHumanReadableHoursAndMinutes(Math.trunc(value / 60))
  }

  // Java signs each negative part, e.g. 'PT-1H-10M', but a leading sign, e.g. '-PT1H10M', is also valid ISO 8601
  const match = String(value).match(/^(-)?PT(?:(-?\d+)H)?(?:(-?\d+)M)?(?:-?[\d.]+S)?$/)

  if (!match) {
    throw new RangeError(`Invalid duration: ${value}`)
  }

  const [, negative, hours = '0', minutes = '0'] = match
  const totalMinutes = Number(hours) * 60 + Number(minutes)

  return DateTimeFormats.totalMinutesToHumanReadableHoursAndMinutes(negative ? -totalMinutes : totalMinutes)
})

const formatDate = withFallback(value => DateTimeFormats.isoDateToUIDate(String(value), { format: 'medium' }))

const formatTime = withFallback(value => DateTimeFormats.stripTime(String(value)))

const formatDay = withFallback(value => properCase(String(value)))

const formatDays = withFallback(value => (value as Array<unknown>).map(formatDay).join(', '))

// How to display each data value, by key. The API uses each key for the same type of value across issue codes.
export const apiIssueMessageFormatters: Record<string, Formatter> = {
  startTime: formatTime,
  endTime: formatTime,
  date: formatDate,
  sentenceDate: formatDate,
  projectEndDateExclusive: formatDate,
  timeToCredit: formatDuration,
  remainingEteTime: formatDuration,
  penaltyDuration: formatDuration,
  appointmentDuration: formatDuration,
  requestedDayOfWeek: formatDay,
  availableDays: formatDays,
}
