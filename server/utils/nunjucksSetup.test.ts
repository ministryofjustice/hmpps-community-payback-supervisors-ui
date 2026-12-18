import express from 'express'
import config from '../config'
import nunjucksSetup from './nunjucksSetup'

describe('nunjucksSetup', () => {
  describe('outage banner', () => {
    const originalOutageBanner = config.outageBanner

    afterEach(() => {
      config.outageBanner = originalOutageBanner
    })

    const renderLayout = (): Promise<string> => {
      const app = express()
      nunjucksSetup(app)

      return new Promise((resolve, reject) => {
        app.render('pages/error', { feComponents: {} }, (error, html) => (error ? reject(error) : resolve(html)))
      })
    }

    it('shows the outage banner when one is configured', async () => {
      config.outageBanner = { start: '2027-01-09T18:00', end: '2027-01-09T21:30' }

      const html = await renderLayout()

      expect(html).toContain('data-qa="outage-banner"')
      expect(html).toContain(
        'The record group session attendance service will be unavailable from 6pm to 9:30pm on Saturday 9 January 2027.',
      )
    })

    it('does not show the outage banner when none is configured', async () => {
      config.outageBanner = { start: '', end: '' }

      const html = await renderLayout()

      expect(html).not.toContain('outage-banner')
    })
  })
})
