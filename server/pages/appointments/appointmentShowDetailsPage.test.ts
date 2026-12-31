import Offender from '../../models/offender'
import paths from '../../paths'
import appointmentFactory from '../../testutils/factories/appointmentFactory'
import pickupDataFactory from '../../testutils/factories/pickupDataFactory'
import AppointmentUtils from '../../utils/appointmentUtils'
import LocationUtils from '../../utils/locationUtils'
import AppointmentShowDetailsPage from './appointmentShowDetailsPage'
import config from '../../config'
import { contactOutcomeFactory } from '../../testutils/factories/contactOutcomeFactory'

jest.mock('../../models/offender')

describe('AppointmentShowDetailsPage', () => {
  beforeEach(() => {
    jest.resetAllMocks()
    jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, displayHoursDetailsEnabled: true })
  })

  describe('viewData', () => {
    describe('where no pickup data exists', () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>

      it('should return an object with correct data', () => {
        const startTime = '09:00:00'
        const endTime = '17:00:00'
        const appointment = appointmentFactory.build({ startTime, endTime, contactOutcomeCode: null })
        const offender = {
          name: 'Sam Smith',
          crn: 'CRN123',
          isLimited: false,
        }
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]

        offenderMock.mockImplementation(() => {
          return offender
        })

        const statusTagHtml = '<strong>Scheduled</strong>'
        jest.spyOn(AppointmentUtils, 'buildStatusTag').mockReturnValue(statusTagHtml)

        const page = new AppointmentShowDetailsPage()
        const otherRequirementsText = 'There is 1 other requirement remaining (20 hours)'
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, unpaidWorkHoursItems, otherRequirementsText)
        const { projectCode, date, id } = appointment
        expect(result).toEqual({
          pickupDetails: [],
          offender,
          startTime: '09:00',
          endTime: '17:00',
          backPath: paths.sessions.show({ projectCode, date }),
          actions: [
            {
              text: 'Arrived',
              href: paths.appointments.attendanceOutcome({ projectCode, appointmentId: id.toString() }),
            },
            {
              text: 'Did not attend',
              href: paths.appointments.notes.absent({ projectCode, appointmentId: id.toString() }),
            },
          ],
          statusTagHtml,
          canBeUpdated: true,
          unpaidWorkHoursItems,
          otherRequirementsText,
          lastUpdatedBy: appointment.lastUpdatedBy,
          canBeChanged: false,
        })
      })
    })

    describe('where pickup data exists', () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>

      it('should return an object with correct data', () => {
        const startTime = '09:00'
        const endTime = '17:00'
        const appointment = appointmentFactory.build({
          startTime,
          endTime,
          contactOutcomeCode: null,
          pickUpData: pickupDataFactory.build(),
          date: '2026-01-01',
        })
        const offender = {
          name: 'Sam Smith',
          crn: 'CRN123',
          isLimited: false,
        }
        const location = '1001, 14B Office Street, City, Shireshire, ZY98XW'
        const pickUpTime = '09:00'
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]

        offenderMock.mockImplementation(() => {
          return offender
        })

        const statusTagHtml = '<strong>Scheduled</strong>'
        jest.spyOn(AppointmentUtils, 'buildStatusTag').mockReturnValue(statusTagHtml)

        jest.spyOn(LocationUtils, 'locationToString').mockReturnValue(location)

        const page = new AppointmentShowDetailsPage()
        const otherRequirementsText = 'There is 1 other requirement remaining (20 hours)'
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, unpaidWorkHoursItems, otherRequirementsText)
        const { projectCode, date, id } = appointment
        expect(result).toEqual({
          pickupDetails: [
            { key: { text: 'Location' }, value: { text: location } },
            { key: { text: 'Time' }, value: { text: pickUpTime } },
          ],
          offender,
          startTime: '09:00',
          endTime: '17:00',
          backPath: paths.sessions.show({ projectCode, date }),
          actions: [
            {
              text: 'Arrived',
              href: paths.appointments.attendanceOutcome({ projectCode, appointmentId: id.toString() }),
            },
            {
              text: 'Did not attend',
              href: paths.appointments.notes.absent({ projectCode, appointmentId: id.toString() }),
            },
          ],
          statusTagHtml,
          canBeUpdated: true,
          unpaidWorkHoursItems,
          otherRequirementsText,
          lastUpdatedBy: appointment.lastUpdatedBy,
          canBeChanged: false,
        })
      })
    })

    describe('actions', () => {
      it('should include arrived links if status is scheduled', () => {
        const appointment = appointmentFactory.build({ contactOutcomeCode: null })
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]
        const page = new AppointmentShowDetailsPage()
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, unpaidWorkHoursItems)
        const { projectCode, id } = appointment

        expect(result.actions).toEqual([
          {
            text: 'Arrived',
            href: paths.appointments.attendanceOutcome({ projectCode, appointmentId: id.toString() }),
          },
          {
            text: 'Did not attend',
            href: paths.appointments.notes.absent({ projectCode, appointmentId: id.toString() }),
          },
        ])
      })

      describe('when the feature flag is true', () => {
        it('should include arrived links if appointment has an outcome', () => {
          jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, updateAppointmentsEnabled: true })

          const contactOutcome = contactOutcomeFactory.build()
          const appointment = appointmentFactory.build({ contactOutcomeCode: contactOutcome.code })
          const unpaidWorkHoursItems = [
            {
              key: 'Hours remaining',
              value: '1 hour 30 minutes',
              containerClassList: 'card-group__item card-group__item-main',
              cardClassList: 'govuk-summary-card card card--highlight-blue',
            },
            {
              key: 'Hours ordered',
              value: '30 hours',
              containerClassList: 'card-group__item card-group__item-sub',
              cardClassList: 'govuk-summary-card card',
            },
            {
              key: 'Hours completed',
              value: '28 hours 30 minutes',
              containerClassList: 'card-group__item card-group__item-sub',
              cardClassList: 'govuk-summary-card card',
            },
          ]
          const page = new AppointmentShowDetailsPage()
          const result = page.viewData(appointment, contactOutcome, unpaidWorkHoursItems)
          const { projectCode, id } = appointment

          expect(result.actions).toEqual([
            {
              text: 'Arrived',
              href: paths.appointments.attendanceOutcome({ projectCode, appointmentId: id.toString() }),
            },
            {
              text: 'Did not attend',
              href: paths.appointments.notes.absent({ projectCode, appointmentId: id.toString() }),
            },
          ])
        })
      })

      describe('when the feature flag is false', () => {
        it('should not include arrived links if appointment has an outcome', () => {
          jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, updateAppointmentsEnabled: false })

          const contactOutcome = contactOutcomeFactory.build()
          const appointment = appointmentFactory.build({ contactOutcomeCode: contactOutcome.code })
          const unpaidWorkHoursItems = [
            {
              key: 'Hours remaining',
              value: '1 hour 30 minutes',
              containerClassList: 'card-group__item card-group__item-main',
              cardClassList: 'govuk-summary-card card card--highlight-blue',
            },
            {
              key: 'Hours ordered',
              value: '30 hours',
              containerClassList: 'card-group__item card-group__item-sub',
              cardClassList: 'govuk-summary-card card',
            },
            {
              key: 'Hours completed',
              value: '28 hours 30 minutes',
              containerClassList: 'card-group__item card-group__item-sub',
              cardClassList: 'govuk-summary-card card',
            },
          ]
          const page = new AppointmentShowDetailsPage()
          const result = page.viewData(appointment, contactOutcome, unpaidWorkHoursItems)

          expect(result.actions).toEqual([])
        })
      })
    })

    describe('canBeUpdated', () => {
      it('returns true if the appointment date is in the past', () => {
        const today = new Date()
        const yesterday = new Date(today)
        yesterday.setDate(yesterday.getDate() - 1)

        const appointment = appointmentFactory.build({ date: yesterday.toISOString() })
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]
        const page = new AppointmentShowDetailsPage()
        const result = page.viewData(appointment, contactOutcomeFactory.build(), unpaidWorkHoursItems)

        expect(result.canBeUpdated).toBe(true)
      })

      it('returns true if the appointment start time is in the past', () => {
        const now = new Date()
        const tenMinutesAgo = new Date(now)
        tenMinutesAgo.setMinutes(tenMinutesAgo.getMinutes() - 10)

        const startTime = `${tenMinutesAgo.getHours().toString().padStart(2, '0')}:${tenMinutesAgo.getMinutes().toString().padStart(2, '0')}`

        const appointment = appointmentFactory.build({ date: new Date().toISOString(), startTime })
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]
        const page = new AppointmentShowDetailsPage()
        const result = page.viewData(appointment, contactOutcomeFactory.build(), unpaidWorkHoursItems)

        expect(result.canBeUpdated).toBe(true)
      })

      it('returns false if the appointment date is not in the past', () => {
        const now = new Date()
        const tomorrow = new Date(now)
        tomorrow.setDate(tomorrow.getDate() + 1)

        const appointment = appointmentFactory.build({ date: tomorrow.toISOString() })
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]
        const page = new AppointmentShowDetailsPage()
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, unpaidWorkHoursItems)

        expect(result.canBeUpdated).toBe(false)
      })

      it('returns false if the appointment start time is not in the past', () => {
        const now = new Date()
        const tenMinutesFromNow = new Date(now)
        tenMinutesFromNow.setMinutes(now.getMinutes() + 10)

        const startTime = `${tenMinutesFromNow.getHours().toString().padStart(2, '0')}:${tenMinutesFromNow.getMinutes().toString().padStart(2, '0')}`

        const appointment = appointmentFactory.build({ date: new Date().toISOString(), startTime })
        const unpaidWorkHoursItems = [
          {
            key: 'Hours remaining',
            value: '1 hour 30 minutes',
            containerClassList: 'card-group__item card-group__item-main',
            cardClassList: 'govuk-summary-card card card--highlight-blue',
          },
          {
            key: 'Hours ordered',
            value: '30 hours',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
          {
            key: 'Hours completed',
            value: '28 hours 30 minutes',
            containerClassList: 'card-group__item card-group__item-sub',
            cardClassList: 'govuk-summary-card card',
          },
        ]
        const page = new AppointmentShowDetailsPage()
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, unpaidWorkHoursItems)

        expect(result.canBeUpdated).toBe(false)
      })
    })

    describe('canBeChanged', () => {
      it('returns false when the appointment is not in the past', () => {
        const now = new Date()
        const tenMinutesFromNow = new Date(now)
        tenMinutesFromNow.setMinutes(now.getMinutes() + 10)

        const startTime = `${tenMinutesFromNow.getHours().toString().padStart(2, '0')}:${tenMinutesFromNow.getMinutes().toString().padStart(2, '0')}`

        const appointment = appointmentFactory.build({ date: new Date().toISOString(), startTime })

        const page = new AppointmentShowDetailsPage()
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, [])
        expect(result.canBeChanged).toBe(false)
      })

      it('returns false when the appointment is in the past but there is no contact outcome code', () => {
        const now = new Date()
        const tenMinutesAgo = new Date(now)
        tenMinutesAgo.setMinutes(now.getMinutes() - 10)

        const startTime = `${tenMinutesAgo.getHours().toString().padStart(2, '0')}:${tenMinutesAgo.getMinutes().toString().padStart(2, '0')}`

        const appointment = appointmentFactory.build({
          date: new Date().toISOString(),
          startTime,
          contactOutcomeCode: null,
        })

        const page = new AppointmentShowDetailsPage()
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, [])
        expect(result.canBeChanged).toBe(false)
      })

      it('returns appropriate data when true', () => {
        const now = new Date()
        const tenMinutesAgo = new Date(now)
        tenMinutesAgo.setMinutes(now.getMinutes() - 10)

        const startTime = `${tenMinutesAgo.getHours().toString().padStart(2, '0')}:${tenMinutesAgo.getMinutes().toString().padStart(2, '0')}`

        const outcome = contactOutcomeFactory.build()

        const appointment = appointmentFactory.build({
          date: new Date().toISOString(),
          startTime,
          contactOutcomeCode: outcome.code,
        })

        const page = new AppointmentShowDetailsPage()
        const result = page.viewData(appointment, outcome, [])
        expect(result.canBeChanged).toBe(true)

        expect(result).toEqual(
          expect.objectContaining({
            notes: appointment.notes,
            outcome: outcome.name,
            compliance: 'Work quality: Good <br> Behaviour: Not applicable',
          }),
        )
      })
    })

    describe('When feature flag is false', () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>
      it('does not include the unpaidWorkHoursItems', () => {
        const startTime = '09:00:00'
        const endTime = '17:00:00'
        const appointment = appointmentFactory.build({ startTime, endTime, contactOutcomeCode: null })
        const offender = {
          name: 'Sam Smith',
          crn: 'CRN123',
          isLimited: false,
        }

        offenderMock.mockImplementation(() => {
          return offender
        })

        const statusTagHtml = '<strong>Scheduled</strong>'
        jest.spyOn(AppointmentUtils, 'buildStatusTag').mockReturnValue(statusTagHtml)
        jest.replaceProperty(config, 'featureFlags', { ...config.featureFlags, displayHoursDetailsEnabled: false })

        const page = new AppointmentShowDetailsPage()
        // strictNullChecks-todo -- From initial strictNullChecks audit
        const result = page.viewData(appointment, null, null)
        const { projectCode, date, id } = appointment
        expect(result).toEqual({
          pickupDetails: [],
          offender,
          startTime: '09:00',
          endTime: '17:00',
          backPath: paths.sessions.show({ projectCode, date }),
          actions: [
            {
              text: 'Arrived',
              href: paths.appointments.attendanceOutcome({ projectCode, appointmentId: id.toString() }),
            },
            {
              text: 'Did not attend',
              href: paths.appointments.notes.absent({ projectCode, appointmentId: id.toString() }),
            },
          ],
          statusTagHtml,
          canBeUpdated: true,
          unpaidWorkHoursItems: null,
          lastUpdatedBy: appointment.lastUpdatedBy,
          canBeChanged: false,
        })
      })
    })
  })
})
