import type { Request, RequestHandler, Response } from 'express'
import SessionService from '../services/sessionService'
import DateTimeFormats from '../utils/dateTimeUtils'
import LocationUtils from '../utils/locationUtils'
import Offender from '../models/offender'
import paths from '../paths'
import AppointmentUtils from '../utils/appointmentUtils'
import AuditService, { Page } from '../services/auditService'
import { generateErrorTextList } from '../utils/errorUtils'
import HtmlUtils from '../utils/htmlUtils'

export default class SessionsController {
  constructor(
    private readonly auditService: AuditService,
    private readonly sessionService: SessionService,
  ) {}

  show(): RequestHandler {
    return async (_req: Request, res: Response) => {
      const { projectCode, date } = _req.params as { projectCode: string; date: string }

      const request = {
        username: res.locals.user.username,
        projectCode,
        date: date.toString(),
      }

      const errorList = generateErrorTextList(res.locals.errorMessages)

      const session = await this.sessionService.getSession(request)

      await Promise.all(
        session.appointmentSummaries
          .filter(appointment => appointment.offender.crn)
          .map(appointment =>
            this.auditService.sendAuditMessage({
              action: Page.VIEW_SESSION_APPOINTMENTS,
              username: res.locals.user.username,
              details: _req.params,
              correlationId: _req.id,
              subjectType: 'CRN',
              subjectId: appointment.offender.crn,
            }),
          ),
      )

      const appointmentSummaries = session.appointmentSummaries.map(appointment => {
        const offender = new Offender(appointment.offender)
        return {
          title: {
            text: offender.name || 'Restricted access',
            classes: 'govuk-!-font-weight-bold',
          },
          href: !offender.isLimited
            ? paths.appointments.show({
                projectCode: session.projectCode,
                appointmentId: appointment.id.toString(),
              })
            : undefined,
          hint: {
            text: offender.crn,
          },
          status: {
            tag: {
              text: appointment.contactOutcome?.name ?? 'Scheduled',
              // strictNullChecks-todo -- From initial strictNullChecks audit
              classes: HtmlUtils.getStatusTagClass(AppointmentUtils.getStatusColour(appointment.contactOutcome)),
            },
          },
        }
      })

      const recordedCount = session.appointmentSummaries.filter(appointment => appointment.contactOutcome).length

      res.render('sessions/show', {
        session: {
          ...session,
          appointmentSummaries,
          formattedDate: DateTimeFormats.isoDateToUIDate(session.date),
          formattedLocation: LocationUtils.locationToParagraph(session.location),
          recordedCount,
        },
        errorList,
      })
    }
  }
}
