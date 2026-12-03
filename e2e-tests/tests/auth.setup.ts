import { expect } from '@playwright/test'
import test from '../fixtures/test'

test('signOut', async ({ page }) => {
  await page.goto('/sign-out')
  await expect(page.locator('h1')).toContainText('Sign in')
  await page.getByRole('link', { name: 'Sign in with a' }).click()
  await expect(page.locator('h1')).toContainText('Sign in with a')
})
