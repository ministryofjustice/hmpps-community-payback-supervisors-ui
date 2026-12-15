import { OffenderFullDto, SessionDto } from '../../server/@types/shared'
import Page from './page'
import DateTimeFormats from '../../server/utils/dateTimeUtils'
import paths from '../../server/paths'
import { AppointmentStatusType } from '../../server/@types/user-defined'

export default class SessionPage extends Page {
  offenders: OffenderFullDto[]

  constructor(private readonly session: SessionDto) {
    super(session.projectName)
    this.offenders = session.appointmentSummaries.map(appointment => appointment.offender as OffenderFullDto)
  }

  static visit(session: SessionDto): SessionPage {
    cy.visit(paths.sessions.show({ projectCode: session.projectCode, date: session.date }))

    return new SessionPage(session)
  }

  clickOnAnAppointment() {
    this.getAppointmentItem(0).within(() => {
      cy.get('a').click()
    })
  }

  shouldShowSessionDetails() {
    cy.get('.govuk-caption-xl').should(
      'contain.text',
      DateTimeFormats.isoDateToUIDate(this.session.date, { format: 'medium' }),
    )

    const appointmentCount = this.session.appointmentSummaries.length
    const recordedCount = this.session.appointmentSummaries.filter(appointment => appointment.contactOutcome).length
    cy.get('h2').should('contain.text', `${recordedCount} of ${appointmentCount} recorded`)
  }

  shouldShowAppointmentsForEachOffender() {
    this.offenders.forEach(offender => {
      cy.get('li').should('contain.text', `${offender.forename} ${offender.surname}`)
    })
  }

  shouldShowAppointmentsWithScheduledStatus() {
    this.offenders.forEach(offender => {
      cy.contains('li', `${offender.forename} ${offender.surname}`).should('contain.text', 'Scheduled')
    })
  }

  shouldShowAppointmentsWithStatuses(appointmentStatuses: (AppointmentStatusType | string)[]) {
    this.offenders.forEach((offender, i) => {
      cy.contains('li', `${offender.forename} ${offender.surname}`).should('contain.text', appointmentStatuses[i])
    })
  }

  shouldShowAppointmentsWithRestrictedAccess() {
    this.offenders.forEach((_offender, i) => {
      this.getAppointmentItem(i).should('contain', 'Restricted access')
    })
  }

  shouldShowAppointmentsWithNoLink() {
    this.offenders.forEach((_offender, i) => {
      this.getAppointmentItem(i).find('a').should('not.exist')
    })
  }

  override shouldShowErrorSummary(message: string) {
    cy.get('[data-testid="error-summary"]').within(() => {
      cy.get('li').contains(message)
    })
    this.shouldHaveErrorPageTitle()
  }

  private getAppointmentItem(i: number) {
    return cy.get('[data-cy=appointments] > li').eq(i)
  }
}
