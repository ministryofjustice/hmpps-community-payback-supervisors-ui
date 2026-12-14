/* eslint max-classes-per-file: "off" -- splitting out these classes would cause an import dependency loop */

import { expect, Locator, Page } from '@playwright/test'
import BasePage from './basePage'
import { AppointmentTestData } from '../delius/deliusTestData'

export default class SessionPage extends BasePage {
  readonly expect: SessionPageAssertions

  clearSessionDataLinkLocator: Locator

  constructor(readonly page: Page) {
    super(page)
    this.expect = new SessionPageAssertions(this)
    this.clearSessionDataLinkLocator = page.getByRole('link', { name: 'Clear session data' })
  }

  async clickOnAnAppointmentForPerson(personName: string) {
    await this.page.getByRole('link', { name: personName }).click()
  }

  async appointment(personName: string): Promise<Locator> {
    return this.page.getByRole('listitem').filter({ hasText: personName })
  }
}

class SessionPageAssertions {
  constructor(private readonly page: SessionPage) {}

  async toBeOnThePage() {
    await expect(this.page.headingLocator).toContainText('Session details')
  }

  async toShowSessionDetails(deliusTestData: AppointmentTestData) {
    await expect(this.page.page.getByRole('heading', { name: deliusTestData.project.name })).toBeVisible()
    await expect(
      this.page.page.getByRole('heading', {
        name: this.getCurrentDateInFormatForSession(),
      }),
    ).toBeVisible()
  }

  private getCurrentDateInFormatForSession() {
    const formattedDate = new Date().toLocaleDateString('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
    return formattedDate.replace(/,/g, '')
  }

  async appointmentToHaveStatus(personName: string, status: string) {
    const appointment = await this.page.appointment(personName)
    await expect(appointment).toContainText(status)
  }
}
