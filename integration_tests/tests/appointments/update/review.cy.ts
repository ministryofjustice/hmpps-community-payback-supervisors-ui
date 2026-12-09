//  Feature: Check Answers
//    As a supervisor
//    I want to check the answers that I've added
//    So that I can review and change incorrect data before submitting

import appointmentFactory from '../../../../server/testutils/factories/appointmentFactory'
import appointmentOutcomeFormFactory from '../../../../server/testutils/factories/appointmentOutcomeFormFactory'
import attendanceDataFactory from '../../../../server/testutils/factories/attendanceDataFactory'
import sessionSummaryFactory from '../../../../server/testutils/factories/sessionSummaryFactory'
import supervisorFactory from '../../../../server/testutils/factories/supervisorFactory'
import Page from '../../../pages/page'
import ReviewPage from '../../../pages/appointments/update/reviewPage'
import NotesPage from '../../../pages/appointments/update/notesPage'
import { AppointmentDto } from '../../../../server/@types/shared'
import AttendanceOutcomePage from '../../../pages/appointments/update/attendanceOutcomePage'
import providerSummaryFactory from '../../../../server/testutils/factories/providerSummaryFactory'
import providerTeamSummaryFactory from '../../../../server/testutils/factories/providerTeamSummaryFactory'
import Utils from '../../../utils'
import ConfirmCompletedPage from '../../../pages/appointments/update/confirm/confirmCompletedPage'

//  Scenario: Showing the offender details
//    Given I am on the check answers page for an appointment
//    I can see the offender's CRN on the page

//  Scenario: Validating the review page
//    Given I am on the review (check answers) page for an appointment
//    And I do not select an option for the send alert question
//    Then I see the review page with errors

//  Scenario: Changing the outcome
//    Given I am on the review page
//    And I click to change the attendance outcome
//    Then I see the attendance outcome page
//    With the original selection
//    And I change the selection
//    And I complete the form
//    Then I see the new selection on the review page

//  Scenario: 400 error from the API
//    Given that I'm on the review page
//    And the API returns an error on submit
//    Then I remain on the review page with an error showing

//  Scenario: Multiple errors from the API
//    Given that I'm on the review page
//    And the API returns several errors on submit
//    Then I remain on the review page with every error showing

//  Scenario: Validation errors from the API without a message
//    Given that I'm on the review page
//    And the API returns a validation error code without a message on submit
//    Then I remain on the review page with a message built from the error code

//  Scenario: Warnings from the API
//    Given that I'm on the review page
//    And the API returns warnings on submit
//    Then I remain on the review page with the warnings showing

//  Scenario: Confirming warnings from the API
//    Given that I'm on the review page
//    And the API returns a warning on submit
//    Then I remain on the review page with the warning showing
//    When I confirm and continue
//    Then I see the success page

context('Review', () => {
  const formId = 'some-form'
  let appointment: AppointmentDto

  beforeEach(() => {
    appointment = appointmentFactory.build({})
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
    cy.task('stubGetContactOutcomes')

    cy.task('stubGetAppointmentForm', {
      form: appointmentOutcomeFormFactory.build({
        attendanceData: attendanceDataFactory.build(),
        contactOutcomeCode: 'ATTC',
      }),
      formId,
    })
    cy.task('stubSaveAppointmentForm', { formId })

    Utils.stubOffenderFromAppointment(appointment)

    cy.signIn()

    // Given I am on the notes page for an appointment
    cy.task('stubFindAppointment', { appointment })
    const notesPage = NotesPage.visit(appointment, 'completed', formId)

    // And I submit the notes form
    notesPage.clickContinue()
  })

  //  Scenario: Showing the offender details
  it('shows the offender details on the page', () => {
    // Then I am taken to the review page
    const page = Page.verifyOnPage(ReviewPage, appointment, 'completed')

    // I should see the offender CRN on the page
    page.shouldShowOffenderDetails(appointment.offender)
  })

  //  Scenario: Validating the review page
  it('validates an alert diary selection is made', () => {
    // Given I am on the review (check answers) page for an appointment
    const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')

    // And I do not select an option for the send alert question
    // And I click submit
    reviewPage.clickConfirm()

    // Then I see the review page with errors
    reviewPage.shouldShowAlertPractitionerError()
  })

  //  Scenario: Changing the outcome
  it('Allows a supervisor to change the outcome', () => {
    //    Given I am on the review page
    const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')

    // I see the original outcome selected
    reviewPage.shouldShowCorrectOutcome('Attended - Complied')

    // And I click to change the attendance outcome
    reviewPage.clickChangeOutcome()

    // Then I see the attendance outcome page
    const attendanceOutcomePage = Page.verifyOnPage(AttendanceOutcomePage, appointment, 'completed')
    // With the original selection
    attendanceOutcomePage.checkOptionSelected('ATTC')
    // And I change the selection
    attendanceOutcomePage.completeForm('AFTC')

    cy.task('stubGetAppointmentForm', {
      form: appointmentOutcomeFormFactory.build({
        attendanceData: attendanceDataFactory.build(),
        contactOutcomeCode: 'AFTC',
      }),
      formId,
    })

    attendanceOutcomePage.clickContinue()

    // And I complete the form
    const notesPage = NotesPage.visit(appointment, 'completed', formId)

    // And I submit the notes form
    notesPage.clickContinue()

    Page.verifyOnPage(ReviewPage, appointment, 'completed')

    // Then I see the new selection on the review page
    reviewPage.shouldShowCorrectOutcome('Attended - Failed to Comply')
  })

  // Scenario: 400 error from the API
  describe('completed with error', () => {
    it('Shows the error summary when an API error is thrown', () => {
      // Given that I'm on the review page
      const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')
      reviewPage.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And the API returns an error on submit
      cy.task('stubUpdateAppointmentOutcomeWithError', {
        appointment,
        errors: [{ field: '', code: 'BAD_REQUEST', data: { message: 'Unable to update appointment' } }],
      })
      reviewPage.clickConfirm()

      // Then I remain on the review page with an error showing
      Page.verifyOnPage(ReviewPage).shouldShowAPIError('Unable to update appointment')

      // Alert practitioner choice should be preserved
      reviewPage.alertPractitionerQuestion.shouldHaveSelectedValue('yes')
    })

    it('Shows every error returned by the API', () => {
      // Given that I'm on the review page
      const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')
      reviewPage.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And the API returns several errors on submit
      cy.task('stubUpdateAppointmentOutcomeWithError', {
        appointment,
        errors: [
          { field: '', code: 'FIRST', data: { message: 'First error' } },
          { field: '', code: 'SECOND', data: { message: 'Second error' } },
        ],
      })
      reviewPage.clickConfirm()

      // Then I remain on the review page with every error showing
      const page = Page.verifyOnPage(ReviewPage)
      page.shouldShowAPIError('First error')
      page.shouldShowAPIError('Second error')
    })

    // Scenario: Validation errors from the API without a message
    it('Shows a message built from the error code when the API does not provide one', () => {
      // Given that I'm on the review page
      const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')
      reviewPage.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And the API returns a validation error code without a message on submit
      cy.task('stubUpdateAppointmentOutcomeWithError', {
        appointment,
        errors: [
          {
            field: '$.endTime',
            code: 'END_TIME_NOT_AFTER_START_TIME',
            data: { startTime: '13:00:00', endTime: '12:00:00' },
          },
        ],
      })
      reviewPage.clickConfirm()

      // Then I remain on the review page with a message built from the error code
      Page.verifyOnPage(ReviewPage).shouldShowAPIError('End time 12:00 must be after start time 13:00')
    })
  })

  describe('completed with warnings', () => {
    it('Shows every warning returned by the API', () => {
      // Given that I'm on the review page
      const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')
      reviewPage.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And the API returns warnings on submit
      cy.task('stubUpdateAppointmentOutcomeWithError', {
        appointment,
        warnings: [
          { field: '', code: 'FIRST', data: { message: 'First warning' } },
          { field: '', code: 'SECOND', data: { message: 'Second warning' } },
        ],
      })
      reviewPage.clickConfirm()

      // Then I remain on the review page with the warnings showing
      const page = Page.verifyOnPage(ReviewPage)
      page.shouldShowWarning('First warning')
      page.shouldShowWarning('Second warning')
    })

    // Scenario: Confirming warnings from the API
    it('Submits the attendance when the warnings are confirmed', () => {
      // Given that I'm on the review page
      const reviewPage = Page.verifyOnPage(ReviewPage, appointment, 'completed')
      reviewPage.alertPractitionerQuestion.checkOptionWithValue('yes')

      // And the API returns a warning on submit
      cy.task('stubUpdateAppointmentOutcomeWithError', {
        appointment,
        warnings: [
          {
            field: '$..["startTime", "endTime", "penaltyMinutes"]',
            code: 'CREDITED_TIME_EXCEEDS_REMAINING_REQUIREMENT_TIME',
            data: { timeToCredit: 'PT8H', remainingRequirementTime: 'PT2H' },
          },
        ],
      })
      reviewPage.clickConfirm()

      // Then I remain on the review page with the warning showing
      Page.verifyOnPage(ReviewPage).shouldShowWarning('You have entered more hours than are remaining')

      // When I confirm and continue
      cy.task('stubUpdateAppointmentOutcome', { appointment, confirmWarnings: true })
      reviewPage.clickConfirm('Confirm and continue')

      // Then I see the success page
      Page.verifyOnPage(ConfirmCompletedPage, appointment)
    })
  })
})
