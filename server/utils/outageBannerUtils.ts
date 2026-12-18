import { isSameDay } from 'date-fns'
import DateTimeFormats from './dateTimeUtils'
import logger from '../../logger'

export type OutageBannerConfig = {
  start: string
  end: string
}

const formatPeriod = (start: Date, end: Date): string => {
  const date = (value: Date) => DateTimeFormats.dateObjtoUIDate(value, { format: 'long' })
  const time = DateTimeFormats.dateObjToUITime

  if (isSameDay(start, end)) {
    return `from ${time(start)} to ${time(end)} on ${date(start)}`
  }

  return `from ${date(start)} at ${time(start)} to ${date(end)} at ${time(end)}`
}

export const outageBannerText = ({ start, end }: OutageBannerConfig): string | undefined => {
  if (!start && !end) {
    return undefined
  }

  try {
    const period = formatPeriod(DateTimeFormats.isoToDateObj(start), DateTimeFormats.isoToDateObj(end))
    return `The record group session attendance service will be unavailable ${period}.`
  } catch {
    logger.warn(`Outage banner not shown: start '${start}' and end '${end}' must both be valid ISO datetimes`)
    return undefined
  }
}
