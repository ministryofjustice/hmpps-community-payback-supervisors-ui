import type { Request, RequestHandler, Response } from 'express'
import AppointmentService from '../../services/appointmentService'
import { AppointmentParams, GetAppointmentRequest } from '../../@types/user-defined'
import AppointmentShowDetailsPage from '../../pages/appointments/appointmentShowDetailsPage'
import ReferenceDataService from '../../services/referenceDataService'
import setCrnAuditSubject from '../../utils/auditUtils'
import UnpaidWorkUtils from '../../utils/unpaidWorkUtils'
import OffenderService from '../../services/offenderService'
import config from '../../config'

export default class ShowDetailsController {
  constructor(
    private readonly appointmentService: AppointmentService,
    private readonly referenceDataService: ReferenceDataService,
    private readonly offenderService: OffenderService,
  ) {}

  show(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const { appointmentId, projectCode } = _req.params as unknown as AppointmentParams

      const request: GetAppointmentRequest = {
        username: res.locals.user.username,
        projectCode,
        appointmentId,
      }

      const appointment = await this.appointmentService.getAppointment(request)

      const offenderParams = {
        username: request.username,
        crn: appointment.offender.crn,
      }
      const offenderSummary = await this.offenderService.getOffenderSummary(offenderParams)
      const unpaidWorkDetails = offenderSummary.unpaidWorkDetails?.find(
        detail => detail.eventNumber === appointment.deliusEventNumber,
      )
      const showHoursDetails = config.featureFlags.displayHoursDetailsEnabled && unpaidWorkDetails
      const unpaidWorkHoursItems = showHoursDetails ? UnpaidWorkUtils.unpaidWorkHoursCardList(unpaidWorkDetails) : null
      const otherRequirementsText = showHoursDetails
        ? UnpaidWorkUtils.otherRequirementsText(offenderSummary.unpaidWorkDetails, appointment.deliusEventNumber)
        : undefined

      setCrnAuditSubject(res, appointment.offender.crn)

      const contactOutcome = appointment.contactOutcomeCode
        ? await this.referenceDataService.getContactOutcome(res.locals.user.username, appointment.contactOutcomeCode)
        : undefined

      const page = new AppointmentShowDetailsPage()

      res.render(
        'appointments/show',
        // strictNullChecks-todo -- From initial strictNullChecks audit
        page.viewData(appointment, contactOutcome, unpaidWorkHoursItems, otherRequirementsText),
      )
    }
  }
}
