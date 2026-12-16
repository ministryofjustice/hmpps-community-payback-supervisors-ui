import apiIssueMessage from './apiIssueMessages'
import { apiIssueMessageTemplates } from './apiIssueMessageTemplates'
import config from '../config'

describe('apiIssueMessage', () => {
  const originalCreditExcessHoursEnabled = config.featureFlags.creditExcessHoursEnabled

  beforeEach(() => {
    config.featureFlags.creditExcessHoursEnabled = true
  })

  afterEach(() => {
    config.featureFlags.creditExcessHoursEnabled = originalCreditExcessHoursEnabled
    jest.restoreAllMocks()
  })

  it('returns the message provided by the API', () => {
    expect(apiIssueMessage({ field: '', code: 'BAD_REQUEST', data: { message: 'Some message' } })).toEqual(
      'Some message',
    )
  })

  const codeCases: Array<[string, Record<string, unknown>, string]> = [
    [
      'CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME',
      {},
      'You have entered more hours than this person has left. Check this is correct before continuing.',
    ],
    [
      'CREDITED_ETE_TIME_EXCEEDS_REMAINING_ETE_TIME',
      { timeToCredit: 'PT3H30M', remainingEteTime: 'PT1H' },
      'Credited time of 3 hours 30 minutes exceeds the remaining allowed ETE time of 1 hour',
    ],
    ['UNKNOWN_PROJECT_CODE', { code: 'PC01' }, "Project not found for ID 'PC01'"],
    [
      'COULD_NOT_FIND_UNPAID_WORK_DETAILS',
      { crn: 'X123', deliusEventNumber: 2 },
      'Cannot find unpaid work details for CRN X123 and event number 2',
    ],
    [
      'APPOINTMENT_DATE_IS_NOT_BEFORE_END_OF_PROJECT',
      { date: '2026-03-01', projectEndDateExclusive: '2026-02-01' },
      'Appointment date of 1 March 2026 must be before project end date 1 February 2026',
    ],
    [
      'APPOINTMENT_DATE_IS_BEFORE_SENTENCE_DATE',
      { date: '2026-01-01', sentenceDate: '2026-02-01' },
      'Appointment date of 1 January 2026 must be on or after sentence date of 1 February 2026',
    ],
    [
      'PROJECT_NOT_AVAILABLE_ON_REQUESTED_DAY_OF_WEEK',
      { requestedDayOfWeek: 'SUNDAY', availableDays: ['MONDAY', 'TUESDAY'] },
      'Project is not available on Sunday. Available days are Monday, Tuesday',
    ],
    ['UNKNOWN_CONTACT_OUTCOME', { code: 'ABC' }, "Contact outcome not found for code 'ABC'"],
    [
      'PAST_APPOINTMENT_REQUIRES_CONTACT_OUTCOME',
      {},
      'As the appointment is now complete a contact outcome is required',
    ],
    [
      'FUTURE_APPOINTMENT_ONLY_ALLOWS_ACCEPTABLE_ABSENCE_OUTCOMES',
      {},
      'As the appointment is in the future only acceptable absence outcomes can be recorded',
    ],
    [
      'ATTENDED_CONTACT_OUTCOME_REQUIRES_ATTENDANCE_DATA',
      {},
      'Attendance data is required for contact outcomes that indicate attendance',
    ],
    [
      'END_TIME_NOT_AFTER_START_TIME',
      { startTime: '10:00:00', endTime: '09:30:00' },
      'End time 09:30 must be after start time 10:00',
    ],
    [
      'PENALTY_DURATION_EXCEEDS_APPOINTMENT_DURATION',
      { penaltyDuration: 'PT2H', appointmentDuration: 'PT1H15M' },
      'Penalty duration of 2 hours is greater than appointment duration of 1 hour 15 minutes',
    ],
    ['NOTES_TOO_LONG', {}, 'Notes must be fewer than 4000 characters'],
    [
      'UNKNOWN_PICKUP_LOCATION',
      { projectTeamCode: 'T1', locationCode: 'L1' },
      "Pick up location not found for team 'T1' and code 'L1'",
    ],
    [
      'APPOINTMENT_IS_SENSITIVE',
      {},
      'This appointment has previously been marked as sensitive so this cannot be changed',
    ],
  ]

  it.each(codeCases)('builds the message for %s', (code, data, expected) => {
    expect(apiIssueMessage({ field: '', code, data })).toEqual(expected)
  })

  it('has a test case for every message template', () => {
    expect(codeCases.map(([code]) => code).sort()).toEqual(Object.keys(apiIssueMessageTemplates).sort())
  })

  it.each(codeCases)('fills every placeholder in the message for %s', (code, data) => {
    expect(apiIssueMessage({ field: '', code, data })).not.toMatch(/undefined|\{\w+\}/)
  })

  it('does not ask the user to check the excess hours when crediting excess hours is disabled', () => {
    config.featureFlags.creditExcessHoursEnabled = false

    expect(apiIssueMessage({ field: '', code: 'CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME', data: {} })).toEqual(
      'You have entered more hours than this person has left',
    )
  })

  it('uses a template for a code even when the API provides a message', () => {
    expect(apiIssueMessage({ field: '', code: 'NOTES_TOO_LONG', data: { message: 'Developer message' } })).toEqual(
      'Notes must be fewer than 4000 characters',
    )
  })

  it('does not use values or formatters inherited from Object.prototype', () => {
    jest.replaceProperty(apiIssueMessageTemplates, 'NOTES_TOO_LONG', 'Notes {constructor} {toString}')

    expect(apiIssueMessage({ field: '', code: 'NOTES_TOO_LONG', data: {} })).toEqual('Notes undefined undefined')
  })

  it('returns a generic message for an unknown code', () => {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    expect(apiIssueMessage({ field: '', code: 'SOMETHING_NEW', data: undefined })).toEqual(
      "An unknown validation error with code 'SOMETHING_NEW' occurred",
    )
  })
})
