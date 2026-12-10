import { apiIssueMessageFormatters } from './apiIssueMessageFormatters'

describe('apiIssueMessageFormatters', () => {
  const format = (key: string, value: unknown) => apiIssueMessageFormatters[key](value)

  describe.each(['startTime', 'endTime'])('%s', key => {
    it.each([
      ['10:00:00', '10:00'],
      ['09:30', '09:30'],
    ])('formats %s as %s', (value, expected) => {
      expect(format(key, value)).toEqual(expected)
    })
  })

  describe.each(['date', 'sentenceDate', 'projectEndDateExclusive'])('%s', key => {
    it('formats an ISO date', () => {
      expect(format(key, '2026-03-01')).toEqual('1 March 2026')
    })
  })

  describe.each(['timeToCredit', 'remainingEteTime', 'penaltyDuration', 'appointmentDuration'])('%s', key => {
    it.each([
      ['PT2H30M', '2 hours 30 minutes'],
      ['PT1H', '1 hour'],
      ['PT45M', '45 minutes'],
      ['PT0S', '0 minutes'],
      ['PT-1H-10M', '-1 hour 10 minutes'],
      ['PT-45M', '-45 minutes'],
      ['-PT1H10M', '-1 hour 10 minutes'],
      [5400, '1 hour 30 minutes'],
      [-4200, '-1 hour 10 minutes'],
    ])('formats %s as %s', (value, expected) => {
      expect(format(key, value)).toEqual(expected)
    })
  })

  describe('requestedDayOfWeek', () => {
    it('formats a day of the week', () => {
      expect(format('requestedDayOfWeek', 'SUNDAY')).toEqual('Sunday')
    })
  })

  describe('availableDays', () => {
    it('formats a list of days of the week', () => {
      expect(format('availableDays', ['MONDAY', 'TUESDAY'])).toEqual('Monday, Tuesday')
    })
  })

  it.each([
    ['startTime', 'not a time'],
    ['date', 'not a date'],
    ['timeToCredit', 'not a duration'],
    ['availableDays', 'not a list'],
  ])('falls back to the raw value when %s cannot be formatted', (key, value) => {
    expect(format(key, value)).toEqual(value)
  })
})
