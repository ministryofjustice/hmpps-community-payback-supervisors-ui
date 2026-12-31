import { AppointmentDto } from '../../server/@types/shared'
import Offender from '../../server/models/offender'
import SummaryListComponent from './components/summaryListComponent'
import TimeCardComponent from './components/timeCardComponent'
import Page from './page'
import paths from '../../server/paths'

export default class AppointmentPage extends Page {
  private readonly sessionDetails: SummaryListComponent

  private readonly pickUpDetails: SummaryListComponent

  private readonly appointment: AppointmentDto

  private readonly hoursRemaining: TimeCardComponent

  private readonly hoursOrdered: TimeCardComponent

  private readonly hoursCredited: TimeCardComponent

  constructor(appointment: AppointmentDto) {
    const offender = new Offender(appointment.offender)
    super(offender.name)

    this.appointment = appointment
    this.sessionDetails = new SummaryListComponent('Session details')
    this.pickUpDetails = new SummaryListComponent('Pick-up details')
    this.hoursRemaining = new TimeCardComponent('Hours remaining')
    this.hoursOrdered = new TimeCardComponent('Hours ordered')
    this.hoursCredited = new TimeCardComponent('Hours credited')
  }

  static visit(appointment: AppointmentDto): AppointmentPage {
    cy.visit(
      paths.appointments.show({ projectCode: appointment.projectCode, appointmentId: appointment.id.toString() }),
    )

    return new AppointmentPage(appointment)
  }

  arrivedButton() {
    return cy.get('a').contains('Arrived')
  }

  notArrivedButton() {
    return cy.get('a').contains('Did not attend')
  }

  clickLeftSiteEarly() {
    cy.get('a').contains('Left site early').click()
  }

  shouldShowStatus(status: string) {
    cy.get('h1 + p strong').should('contain.text', status)
  }

  shouldShowAppointmentDetails(): void {
    this.sessionDetails.getValueWithLabel('Start time').should('contain.text', this.appointment.startTime)
    this.sessionDetails.getValueWithLabel('End time').should('contain.text', this.appointment.endTime)
  }

  shouldShowNotes(): void {
    this.sessionDetails.getValueWithLabel('Notes').should('contain.text', this.appointment.notes)
  }

  shouldShowCompliance(): void {
    this.sessionDetails.getValueWithLabel('Compliance').should('contain.text', 'Work quality: Good')
    this.sessionDetails.getValueWithLabel('Compliance').should('contain.text', 'Behaviour: Not applicable')
  }

  shouldShowChangeLinkInSessionDetailsSummaryList(): void {
    cy.get('.govuk-summary-card a.govuk-link').should('contain.text', 'Change')
  }

  shouldShowPickUpDetails(): void {
    this.pickUpDetails
      .getValueWithLabel('Location')
      .should('contain.text', this.appointment.pickUpData?.pickupLocation?.buildingName)
    this.pickUpDetails.getValueWithLabel('Time').should('contain.text', this.appointment.pickUpData?.time)
  }

  shouldHaveActions() {
    this.arrivedButton().should('exist')
    this.notArrivedButton().should('exist')
  }

  shouldNotHaveAnyActions() {
    this.arrivedButton().should('not.exist')
    this.notArrivedButton().should('not.exist')
  }

  shouldShowTimeComponents() {
    this.hoursRemaining.exists()
    this.hoursOrdered.exists()
    this.hoursCredited.exists()
  }

  shouldNotShowTimeComponents() {
    this.hoursRemaining.notExist()
    this.hoursOrdered.notExist()
    this.hoursCredited.notExist()
  }

  shouldShowEteHoursRemainingText(text: string) {
    this.hoursRemaining.shouldContainText(text)
  }

  shouldShowOtherRequirementsText(text: string) {
    cy.get('.govuk-inset-text').should('contain.text', text)
  }

  shouldNotShowOtherRequirementsText() {
    cy.get('.govuk-inset-text').should('not.exist')
  }
}
