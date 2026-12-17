import { createMock } from '@golevelup/ts-jest'
import type { NextFunction, Request, Response } from 'express'
import { SanitisedError } from '@ministryofjustice/hmpps-rest-client'
import ReviewController from './reviewController'
import AppointmentService from '../../services/appointmentService'
import ReferenceDataService from '../../services/referenceDataService'
import AppointmentFormService from '../../services/appointmentFormService'
import SupervisorService from '../../services/supervisorService'
import ComplianceReviewPage from '../../pages/appointments/update/complianceReviewPage'
import appointmentFactory from '../../testutils/factories/appointmentFactory'
import appointmentOutcomeFormFactory from '../../testutils/factories/appointmentOutcomeFormFactory'
import supervisorFactory from '../../testutils/factories/supervisorFactory'
import config from '../../config'
import { ErrorResponse } from '../../@types/shared'

jest.mock('../../pages/appointments/update/complianceReviewPage')
jest.mock('../../pages/appointments/update/compliancePage')

describe('ReviewController', () => {
  const projectCode = 'P123'
  const appointmentId = '1001'
  const username = 'some-user'
  const next = createMock<NextFunction>()
  const appointmentService = createMock<AppointmentService>()
  const referenceDataService = createMock<ReferenceDataService>()
  const appointmentFormService = createMock<AppointmentFormService>()
  const supervisorService = createMock<SupervisorService>()
  const controller = new ReviewController(
    appointmentService,
    referenceDataService,
    appointmentFormService,
    supervisorService,
  )
  const payload = { deliusId: 1001 }
  const originalCreditExcessHoursEnabled = config.featureFlags.creditExcessHoursEnabled

  const excessHoursWarning = {
    field: '',
    code: 'CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME',
    data: { timeToCredit: 'PT8H', remainingRequirementTime: 'PT2H' },
  }

  const buildRequest = (body: Record<string, string> = {}) =>
    createMock<Request>({
      params: { projectCode, appointmentId },
      query: { form: 'form-id' },
      body: { alertPractitioner: 'yes', ...body },
      flash: jest.fn(),
    })

  const response = () => createMock<Response>({ locals: { user: { username } } })

  const rejectWithWarning = () =>
    appointmentService.saveAppointment.mockRejectedValue(
      Object.assign(new SanitisedError<ErrorResponse>(), {
        responseStatus: 400,
        data: { errors: [], warnings: [excessHoursWarning] },
      }),
    )

  beforeEach(() => {
    jest.resetAllMocks()

    appointmentService.getAppointment.mockResolvedValue(appointmentFactory.build())
    appointmentFormService.getForm.mockResolvedValue(appointmentOutcomeFormFactory.build())
    supervisorService.getSupervisor.mockResolvedValue(supervisorFactory.build())
    ;(ComplianceReviewPage as unknown as jest.Mock).mockImplementation(() => ({
      validate: jest.fn(),
      hasErrors: false,
      viewData: jest.fn().mockReturnValue({}),
      buildPayload: jest.fn().mockReturnValue(payload),
      nextPath: jest.fn().mockReturnValue('/next'),
    }))
  })

  afterEach(() => {
    config.featureFlags.creditExcessHoursEnabled = originalCreditExcessHoursEnabled
  })

  describe('submit', () => {
    describe('when crediting excess hours is enabled', () => {
      beforeEach(() => {
        config.featureFlags.creditExcessHoursEnabled = true
      })

      it('confirms warnings when the user has confirmed them', async () => {
        await controller.submit('completed')(buildRequest({ confirmWarnings: 'true' }), response(), next)

        expect(appointmentService.saveAppointment).toHaveBeenCalledWith(
          expect.objectContaining({ data: payload, confirmWarnings: true }),
        )
      })

      it('shows the excess hours warning as a warning', async () => {
        rejectWithWarning()
        const request = buildRequest()

        await controller.submit('completed')(request, response(), next)

        expect(request.flash).toHaveBeenCalledWith('warning', [
          'You have entered more hours than this person has left. Check this is correct before continuing.',
        ])
      })
    })

    describe('when crediting excess hours is disabled', () => {
      beforeEach(() => {
        config.featureFlags.creditExcessHoursEnabled = false
      })

      it('does not confirm warnings even when the request says they are confirmed', async () => {
        await controller.submit('completed')(buildRequest({ confirmWarnings: 'true' }), response(), next)

        expect(appointmentService.saveAppointment).toHaveBeenCalledWith(
          expect.objectContaining({ data: payload, confirmWarnings: false }),
        )
      })

      it('shows the excess hours warning as an error', async () => {
        rejectWithWarning()
        const request = buildRequest()

        await controller.submit('completed')(request, response(), next)

        expect(request.flash).toHaveBeenCalledWith('error', ['You have entered more hours than this person has left'])
      })
    })
  })
})
