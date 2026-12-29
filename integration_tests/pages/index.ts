import { ProviderSummaryDto, ProviderTeamSummaryDto, SessionSummaryDto } from '../../server/@types/shared'
import Page, { PageElement } from './page'
import SelectInput from './components/selectComponent'

export default class IndexPage extends Page {
  regionSelect = new SelectInput('provider')

  teamSelect = new SelectInput('team')

  constructor(private readonly sessionSummaries: SessionSummaryDto[]) {
    super('Find a group session')
  }

  headerUserName = (): PageElement => cy.get('[data-qa=header-user-name]')

  headerEnvironmentBanner = (): PageElement => cy.get('[data-qa=header-environment-banner]')

  headerPhaseBanner = (): PageElement => cy.get('.govuk-phase-banner')

  clickViewSession = () =>
    this.getSessionItem(0).within(() => {
      cy.get('a').click()
    })

  shouldShowSearchForm() {
    cy.get('h2').contains('Filter sessions')
    cy.get('label').contains('Region')
    cy.get('label').contains('Project team')
    cy.get('label').contains('Date')
  }

  enterDate() {
    cy.get('#date').type('18/9/2025')
  }

  selectRegion(provider: ProviderSummaryDto) {
    this.regionSelect.select(provider.code)
  }

  selectTeam(team: ProviderTeamSummaryDto) {
    this.teamSelect.select(team.code)
  }

  submitForm() {
    cy.get('button').contains('Apply filters').click()
  }

  shouldShowSessionSummaryDetails() {
    this.sessionSummaries.forEach((sessionSummary, i) => {
      this.getSessionItem(i).within(() => {
        cy.get('a').should('contain.text', sessionSummary.projectName)
        cy.get('div').should('contain.text', sessionSummary.numberOfOffendersAllocated)
      })
    })
  }

  shouldContainPersonTextForSession(i: number) {
    this.getSessionItem(i).should('contain.text', 'person')
  }

  shouldContainPeopleTextForSession(i: number) {
    this.getSessionItem(i).should('contain.text', 'people')
  }

  shouldShowProductGuidance(): void {
    cy.get('h2').contains('Get help using this service')
    cy.get('a').contains('managing community payback digital guidance')
  }

  private getSessionItem(i: number) {
    return cy.get('[data-cy=session-details] > li').eq(i)
  }
}
