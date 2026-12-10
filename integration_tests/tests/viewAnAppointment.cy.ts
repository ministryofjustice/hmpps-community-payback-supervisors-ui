//  Feature: View an appointment
//    So that I can log on a person's progress on Community Payback
//    As a supervisor
//    I want to view an appointment
//
//  Scenario: viewing an appointment
//    Given I am on an appointment page
//    Then I should see the appointment, offender, and pick-up details
//
//  Scenario: navigating back to the session page
//    Given I am on an appointment page
//    When I click the back link
//    Then I should be taken to the session page
//
//  Scenario: scheduled appointment
//    Scenario: starting an arrived form
//      Given I am on the appointment page
//      When I click on 'Arrived'
//      Then I should be taken to the first page of the arrival form
//    Scenario: starting an absent form
//      Given I am on the appointment page
//      When I click on 'Did not attend'
//      Then I should be taken to the first page of the absent form
//
//  Scenario: Appointment already with an outcome
//    Given I am on the appointment page
//    And the appointment has an outcome code
//    And I see appointment update actions
//    When I click 'Arrived'
//    Then I should see the outcome already selected
//
//  Scenario: limited access offender
//    Given the offender is limited
//    And I visit an appointment page
//    Then I should see the restricted person page

import Page from '../pages/page'
import SessionPage from '../pages/session'
import sessionFactory from '../../server/testutils/factories/sessionFactory'
import appointmentSummaryFactory from '../../server/testutils/factories/appointmentSummaryFactory'
import AppointmentPage from '../pages/appointment'
import appointmentFactory from '../../server/testutils/factories/appointmentFactory'
import sessionSummaryFactory from '../../server/testutils/factories/sessionSummaryFactory'
import supervisorFactory from '../../server/testutils/factories/supervisorFactory'
import appointmentOutcomeFormFactory from '../../server/testutils/factories/appointmentOutcomeFormFactory'
import AttendanceOutcomePage from '../pages/appointments/update/attendanceOutcomePage'
import { contactOutcomeFactory, contactOutcomesFactory } from '../../server/testutils/factories/contactOutcomeFactory'
import pickupDataFactory from '../../server/testutils/factories/pickupDataFactory'
import NotesPage from '../pages/appointments/update/notesPage'
import caseDetailsFactory from '../../server/testutils/factories/caseDetailsFactory'
import unpaidWorkDetailsFactory from '../../server/testutils/factories/unpaidWorkDetailsFactory'
import providerSummaryFactory from '../../server/testutils/factories/providerSummaryFactory'
import providerTeamSummaryFactory from '../../server/testutils/factories/providerTeamSummaryFactory'
import offenderLimitedFactory from '../../server/testutils/factories/offenderLimitedFactory'
import RestrictedPersonPage from '../pages/restrictedPersonPage'

context('viewAnAppointment', () => {
  beforeEach(() => {
    cy.task('reset')
    cy.task('stubSignIn')
    const providers = providerSummaryFactory.buildList(2)
    const provider = providers[0]
    const teams = providerTeamSummaryFactory.buildList(2)
    cy.task('stubGetProviders', { providers: { providers } })
    cy.task('stubGetTeams', { teams: { providers: teams }, providerCode: provider.code })
    const supervisor = supervisorFactory.build()
    const allocations = [sessionSummaryFactory.build({ date: '2025-09-15' })]
    cy.task('stubFindSupervisor', { supervisor })
    cy.task('stubNextSessions', { sessionSummaries: { allocations }, teamCodes: [supervisor.unpaidWorkTeams[0].code] })

    const contactOutcomes = contactOutcomesFactory.build({
      contactOutcomes: [contactOutcomeFactory.build({ enforceable: true }), contactOutcomeFactory.build()],
    })
    cy.task('stubGetContactOutcomes', { contactOutcomes })
  })

  //  Scenario: viewing an appointment
  it('Viewing an appointment', () => {
    // Given I am logged in
    cy.signIn()

    //  When I visit an appointment page
    const appointment = appointmentFactory.build({ pickUpData: pickupDataFactory.build({ time: '09:00' }) })
    cy.task('stubFindAppointment', { appointment })

    const unpaidWorkDetails = unpaidWorkDetailsFactory.build({ eventNumber: appointment.deliusEventNumber })
    const caseDetailsSummary = caseDetailsFactory.build({
      offender: appointment.offender,
      unpaidWorkDetails: [unpaidWorkDetails],
    })
    cy.task('stubGetOffenderSummary', { caseDetailsSummary })

    const appointmentPage = AppointmentPage.visit(appointment)

    // Then I should see the appointment, offender, time cards and pick-up details
    appointmentPage.shouldShowAppointmentDetails()
    appointmentPage.shouldShowPickUpDetails()
    appointmentPage.shouldShowOffenderDetails(appointment.offender)
    appointmentPage.shouldShowStatus('Scheduled')
    appointmentPage.shouldShowTimeComponents()

    // And I should not see any other requirements
    appointmentPage.shouldNotShowOtherRequirementsText()
  })

  //  Scenario: viewing an appointment for a person with other requirements
  it('Viewing an appointment for a person with other requirements', () => {
    // Given I am logged in
    cy.signIn()

    //  When I visit an appointment page for a person with other requirements
    const appointment = appointmentFactory.build({ pickUpData: pickupDataFactory.build({ time: '09:00' }) })
    cy.task('stubFindAppointment', { appointment })

    const caseDetailsSummary = caseDetailsFactory.build({
      offender: appointment.offender,
      unpaidWorkDetails: [
        unpaidWorkDetailsFactory.build({ eventNumber: appointment.deliusEventNumber, remainingMinutes: 720 }),
        unpaidWorkDetailsFactory.build({ eventNumber: appointment.deliusEventNumber + 1, remainingMinutes: 1200 }),
        unpaidWorkDetailsFactory.build({ eventNumber: appointment.deliusEventNumber + 2, remainingMinutes: 1230 }),
      ],
    })
    cy.task('stubGetOffenderSummary', { caseDetailsSummary })

    const appointmentPage = AppointmentPage.visit(appointment)

    // Then I should see the total hours remaining across the other requirements
    appointmentPage.shouldShowOtherRequirementsText('There are 2 other requirements remaining (40 hours 30 minutes)')
  })

  //  Scenario: navigating back to the session page
  it('Navigates back to the session page', () => {
    const appointmentSummaries = appointmentSummaryFactory.buildList(3)
    const session = sessionFactory.build({ appointmentSummaries })
    const appointment = appointmentFactory.build({ projectCode: session.projectCode, date: session.date })

    const caseDetailsSummary = caseDetailsFactory.build({ offender: appointment.offender })
    cy.task('stubGetOffenderSummary', { caseDetailsSummary })

    // Given I am on an appointment page
    cy.signIn()
    cy.task('stubFindAppointment', { appointment })
    const appointmentPage = AppointmentPage.visit(appointment)

    // When I click the back link
    cy.task('stubFindSession', { session })
    appointmentPage.clickBack()

    // Then I should be taken to the session page
    Page.verifyOnPage(SessionPage, session)
  })

  // Scenario: scheduled appointment
  describe('scheduled appointment', () => {
    // Scenario: starting an arrived form
    it('I can navigate to the arrived form', () => {
      // Given I am on the appointment page
      const appointment = appointmentFactory.build({ contactOutcomeCode: undefined })

      const caseDetailsSummary = caseDetailsFactory.build({ offender: appointment.offender })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      cy.signIn()
      cy.task('stubFindAppointment', { appointment, projectCode: appointment.projectCode })
      cy.task('stubSaveAppointmentForm')
      cy.task('stubGetAppointmentForm', { form: appointmentOutcomeFormFactory.build() })

      const appointmentPage = AppointmentPage.visit(appointment)

      // When I click on 'Arrived'
      appointmentPage.arrivedButton().click()

      // Then I should be taken to the first page of the arrival form
      Page.verifyOnPage(AttendanceOutcomePage, appointment)
    })

    // Scenario: starting an absent form
    it('I can navigate to the absent form', () => {
      // Given I am on the appointment page
      const appointment = appointmentFactory.build({ contactOutcomeCode: undefined })

      const caseDetailsSummary = caseDetailsFactory.build({ offender: appointment.offender })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      cy.signIn()
      cy.task('stubFindAppointment', { appointment, projectCode: appointment.projectCode })
      cy.task('stubSaveAppointmentForm')
      cy.task('stubGetAppointmentForm', { form: appointmentOutcomeFormFactory.build() })

      const appointmentPage = AppointmentPage.visit(appointment)

      // When I click on 'Did not attend'
      appointmentPage.notArrivedButton().click()

      // Then I should be taken to the first page of the absent form
      Page.verifyOnPage(NotesPage, appointment, 'absent')
    })
  })

  // Scenario: Appointment already with an outcome
  describe('A complete appointment', () => {
    it('has available actions', () => {
      // Given I am on the appointment page

      const attendedOutcome = contactOutcomeFactory.build({ code: 'ATTC' })
      const contactOutcomes = contactOutcomesFactory.build({ contactOutcomes: [attendedOutcome] })

      cy.task('stubGetContactOutcomes', { contactOutcomes })

      // And the appointment has an outcome code
      const appointment = appointmentFactory.build({
        contactOutcomeCode: attendedOutcome.code,
      })

      const caseDetailsSummary = caseDetailsFactory.build({ offender: appointment.offender })
      cy.task('stubGetOffenderSummary', { caseDetailsSummary })

      cy.signIn()
      cy.task('stubFindAppointment', { appointment, projectCode: appointment.projectCode })

      cy.task('stubSaveAppointmentForm')
      cy.task('stubGetAppointmentForm', { form: appointmentOutcomeFormFactory.build() })

      const appointmentPage = AppointmentPage.visit(appointment)

      // And I see appointment update actions
      appointmentPage.shouldHaveActions()

      // When I click 'Arrived'
      appointmentPage.arrivedButton().click()

      // Then I should see the outcome already selected
      const outcomePage = Page.verifyOnPage(AttendanceOutcomePage, appointment)
      outcomePage.checkOptionSelected(attendedOutcome.code)
    })
  })

  //  Scenario: viewing an appointment with no unpaidWorkDetails
  it('Viewing an appointment with no unpaid work details', () => {
    // Given I am logged in
    cy.signIn()

    //  When I visit an appointment page
    const appointment = appointmentFactory.build({ pickUpData: pickupDataFactory.build({ time: '09:00' }) })
    cy.task('stubFindAppointment', { appointment })

    const caseDetailsSummary = caseDetailsFactory.build({
      offender: appointment.offender,
      unpaidWorkDetails: undefined,
    })
    cy.task('stubGetOffenderSummary', { caseDetailsSummary })

    const appointmentPage = AppointmentPage.visit(appointment)

    // Then I should see the appointment, offender, and pick-up details
    appointmentPage.shouldShowAppointmentDetails()
    appointmentPage.shouldShowPickUpDetails()
    appointmentPage.shouldShowOffenderDetails(appointment.offender)
    appointmentPage.shouldShowStatus('Scheduled')
    appointmentPage.shouldNotShowTimeComponents()
  })

  // Scenario: limited access offender
  it('shows the restricted person page for an LAO', () => {
    cy.signIn()

    // Given the offender is limited
    const limitedOffender = offenderLimitedFactory.build()

    const appointment = appointmentFactory.build({
      offender: limitedOffender,
    })
    cy.task('stubFindAppointment', { appointment })

    const caseDetailsSummary = caseDetailsFactory.build({
      offender: appointment.offender,
      unpaidWorkDetails: undefined,
    })
    cy.task('stubGetOffenderSummary', { caseDetailsSummary })

    // And I visit an appointment page
    AppointmentPage.visit(appointment)

    // Then I should see the restricted person page
    Page.verifyOnPage(RestrictedPersonPage, limitedOffender.crn)
  })
})
