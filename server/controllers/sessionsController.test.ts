import { DeepMocked, createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'
import SessionsController from './sessionsController'
import SessionService from '../services/sessionService'
import AuditService, { Page } from '../services/auditService'
import sessionFactory from '../testutils/factories/sessionFactory'
import DateTimeFormats from '../utils/dateTimeUtils'
import LocationUtils from '../utils/locationUtils'
import Offender from '../models/offender'
import appointmentSummaryFactory from '../testutils/factories/appointmentSummaryFactory'
import paths from '../paths'
import AppointmentUtils from '../utils/appointmentUtils'
import * as ErrorUtils from '../utils/errorUtils'
import HtmlUtils from '../utils/htmlUtils'
import { contactOutcomeFactory } from '../testutils/factories/contactOutcomeFactory'

jest.mock('../models/offender')

describe('SessionsController', () => {
  const request: DeepMocked<Request> = createMock<Request>({})
  const next: DeepMocked<NextFunction> = createMock<NextFunction>({})

  let sessionsController: SessionsController
  const sessionService = createMock<SessionService>()
  const auditService = createMock<AuditService>()

  beforeEach(() => {
    jest.clearAllMocks()
    jest.resetAllMocks()
    sessionsController = new SessionsController(auditService, sessionService)
  })

  describe('show', () => {
    it('should render the session page', async () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>
      const offender = {
        name: 'Sam Smith',
        crn: 'CRN123',
        isLimited: false,
      }
      offenderMock.mockImplementation(() => offender)

      const appointmentSummary = appointmentSummaryFactory.build()
      const session = sessionFactory.build({ appointmentSummaries: [appointmentSummary] })

      sessionService.getSession.mockResolvedValue(session)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()

      const date = '12 February 2025'
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      const location = '12 Hampton Road'
      jest.spyOn(LocationUtils, 'locationToParagraph').mockReturnValue(location)

      const statusColour = 'teal'
      const getStatusColourSpy = jest.spyOn(AppointmentUtils, 'getStatusColour').mockReturnValue(statusColour)

      const statusTagClass = 'govuk-tag--teal cpb-unset-max-width'
      const getStatusTagClassSpy = jest.spyOn(HtmlUtils, 'getStatusTagClass').mockReturnValue(statusTagClass)

      await requestHandler(request, response, next)

      expect(getStatusColourSpy).toHaveBeenCalledWith(appointmentSummary.contactOutcome)
      expect(getStatusTagClassSpy).toHaveBeenCalledWith(statusColour)
      expect(response.render).toHaveBeenCalledWith('sessions/show', {
        session: {
          ...session,
          formattedDate: date,
          formattedLocation: location,
          recordedCount: 1,
          appointmentSummaries: [
            {
              title: { text: 'Sam Smith', classes: 'govuk-!-font-weight-bold' },
              href: paths.appointments.show({
                projectCode: session.projectCode,
                appointmentId: appointmentSummary.id.toString(),
              }),
              hint: { text: 'CRN123' },
              status: {
                tag: {
                  // strictNullChecks-todo -- From initial strictNullChecks audit
                  text: appointmentSummary.contactOutcome.name,
                  classes: statusTagClass,
                },
              },
            },
          ],
        },
      })
    })

    it('should render error messages if any were present', async () => {
      const appointmentSummary = appointmentSummaryFactory.build()

      const session = sessionFactory.build({ appointmentSummaries: [appointmentSummary] })

      const params = { projectCode: session.projectCode, date: session.date }

      const requestWithParams = createMock<Request>({ id: 'request-id', params })
      const response = createMock<Response>({
        locals: { user: { username: 'test-user' }, errorMessages: ['Some error'] },
      })

      sessionService.getSession.mockResolvedValue(session)

      const errorList = [{ text: 'Some error' }]
      jest.spyOn(ErrorUtils, 'generateErrorTextList').mockReturnValue(errorList)

      const requestHandler = sessionsController.show()

      await requestHandler(requestWithParams, response, next)

      expect(ErrorUtils.generateErrorTextList).toHaveBeenCalledWith(['Some error'])
      expect(response.render).toHaveBeenCalledWith(
        'sessions/show',
        expect.objectContaining({
          errorList,
        }),
      )
    })

    it('should audit each appointment in the session against the offender CRN', async () => {
      const appointmentSummary = appointmentSummaryFactory.build()
      const session = sessionFactory.build({ appointmentSummaries: [appointmentSummary] })
      const params = { projectCode: session.projectCode, date: session.date }
      const requestWithParams = createMock<Request>({ id: 'request-id', params })
      const response = createMock<Response>({ locals: { user: { username: 'test-user' } } })

      sessionService.getSession.mockResolvedValue(session)

      const requestHandler = sessionsController.show()

      await requestHandler(requestWithParams, response, next)

      expect(auditService.sendAuditMessage).toHaveBeenCalledWith({
        action: Page.VIEW_SESSION_APPOINTMENTS,
        username: 'test-user',
        details: params,
        correlationId: 'request-id',
        subjectType: 'CRN',
        subjectId: appointmentSummary.offender.crn,
      })
    })

    it('should render the session page with "Scheduled" as appointment outcome if there is no contact outcome', async () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>
      const offender = {
        name: 'Sam Smith',
        crn: 'CRN123',
        isLimited: false,
      }
      offenderMock.mockImplementation(() => offender)

      const appointmentSummary = appointmentSummaryFactory.build({ contactOutcome: null })
      const session = sessionFactory.build({ appointmentSummaries: [appointmentSummary] })

      sessionService.getSession.mockResolvedValue(session)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()

      const date = '12 February 2025'
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      const location = '12 Hampton Road'
      jest.spyOn(LocationUtils, 'locationToParagraph').mockReturnValue(location)

      const statusTagClass = 'govuk-tag--grey cpb-unset-max-width'
      const getStatusColourSpy = jest.spyOn(AppointmentUtils, 'getStatusColour').mockReturnValue('grey')
      const getStatusTagClassSpy = jest.spyOn(HtmlUtils, 'getStatusTagClass').mockReturnValue(statusTagClass)

      await requestHandler(request, response, next)

      expect(getStatusColourSpy).toHaveBeenCalledWith(null)
      expect(getStatusTagClassSpy).toHaveBeenCalledWith('grey')
      expect(response.render).toHaveBeenCalledWith('sessions/show', {
        session: {
          ...session,
          formattedDate: date,
          formattedLocation: location,
          recordedCount: 0,
          appointmentSummaries: [
            {
              title: { text: 'Sam Smith', classes: 'govuk-!-font-weight-bold' },
              href: paths.appointments.show({
                projectCode: session.projectCode,
                appointmentId: appointmentSummary.id.toString(),
              }),
              hint: { text: 'CRN123' },
              status: {
                tag: {
                  text: 'Scheduled',
                  classes: statusTagClass,
                },
              },
            },
          ],
        },
      })
    })

    it('should not render a link if the offender is an LAO', async () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>
      const offender = {
        name: 'Sam Smith',
        crn: 'CRN123',
        isLimited: true,
      }
      offenderMock.mockImplementation(() => offender)

      const contactOutcome = contactOutcomeFactory.build({ name: 'Attended' })
      const appointmentSummary = appointmentSummaryFactory.build({ contactOutcome })
      const session = sessionFactory.build({ appointmentSummaries: [appointmentSummary] })

      sessionService.getSession.mockResolvedValue(session)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()

      const date = '12 February 2025'
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      const location = '12 Hampton Road'
      jest.spyOn(LocationUtils, 'locationToParagraph').mockReturnValue(location)

      const statusTagClass = 'govuk-tag--teal cpb-unset-max-width'
      jest.spyOn(AppointmentUtils, 'getStatusColour').mockReturnValue('teal')
      jest.spyOn(HtmlUtils, 'getStatusTagClass').mockReturnValue(statusTagClass)

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/show', {
        session: {
          ...session,
          formattedDate: date,
          formattedLocation: location,
          recordedCount: 1,
          appointmentSummaries: [
            {
              title: { text: 'Sam Smith', classes: 'govuk-!-font-weight-bold' },
              href: undefined,
              hint: { text: 'CRN123' },
              status: {
                tag: {
                  text: 'Attended',
                  classes: statusTagClass,
                },
              },
            },
          ],
        },
      })
    })

    it('should render "Restricted access" as the title when the offender has no name', async () => {
      const offenderMock: jest.Mock = Offender as unknown as jest.Mock<Offender>
      const offender = {
        name: undefined as string | undefined,
        crn: 'CRN123',
        isLimited: false,
      }
      offenderMock.mockImplementation(() => offender)

      const appointmentSummary = appointmentSummaryFactory.build()
      const session = sessionFactory.build({ appointmentSummaries: [appointmentSummary] })

      sessionService.getSession.mockResolvedValue(session)
      jest.spyOn(AppointmentUtils, 'getStatusColour').mockReturnValue('teal')
      jest.spyOn(HtmlUtils, 'getStatusTagClass').mockReturnValue('status-class')

      const date = '12 February 2025'
      jest.spyOn(DateTimeFormats, 'isoDateToUIDate').mockReturnValue(date)

      const location = '12 Hampton Road'
      jest.spyOn(LocationUtils, 'locationToParagraph').mockReturnValue(location)

      const requestHandler = sessionsController.show()
      const response = createMock<Response>()

      await requestHandler(request, response, next)

      expect(response.render).toHaveBeenCalledWith('sessions/show', {
        session: {
          ...session,
          formattedDate: date,
          formattedLocation: location,
          recordedCount: 1,
          appointmentSummaries: [
            {
              title: { text: 'Restricted access', classes: 'govuk-!-font-weight-bold' },
              href: paths.appointments.show({
                projectCode: session.projectCode,
                appointmentId: appointmentSummary.id.toString(),
              }),
              hint: { text: 'CRN123' },
              // strictNullChecks-todo -- From initial strictNullChecks audit
              status: { tag: { text: appointmentSummary.contactOutcome.name, classes: 'status-class' } },
            },
          ],
        },
      })
    })

    it('should only audit appointments where the offender has a CRN', async () => {
      const withCrn = appointmentSummaryFactory.build()
      const withoutCrn = appointmentSummaryFactory.build({ offender: { ...withCrn.offender, crn: '' } })
      const session = sessionFactory.build({ appointmentSummaries: [withCrn, withoutCrn] })
      const params = { projectCode: session.projectCode, date: session.date }
      const requestWithParams = createMock<Request>({ id: 'request-id', params })
      const response = createMock<Response>({ locals: { user: { username: 'test-user' } } })

      sessionService.getSession.mockResolvedValue(session)

      const requestHandler = sessionsController.show()

      await requestHandler(requestWithParams, response, next)

      expect(auditService.sendAuditMessage).toHaveBeenCalledTimes(1)
      expect(auditService.sendAuditMessage).toHaveBeenCalledWith({
        action: Page.VIEW_SESSION_APPOINTMENTS,
        username: 'test-user',
        details: params,
        correlationId: 'request-id',
        subjectType: 'CRN',
        subjectId: withCrn.offender.crn,
      })
    })
  })
})
