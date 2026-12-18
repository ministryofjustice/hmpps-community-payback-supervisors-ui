import { outageBannerText } from './outageBannerUtils'

describe('outageBannerText', () => {
  it.each([
    [
      'same day',
      { start: '2027-01-09T18:00', end: '2027-01-09T21:30' },
      'The record group session attendance service will be unavailable from 6pm to 9:30pm on Saturday 9 January 2027.',
    ],
    [
      'several days',
      { start: '2027-01-09T18:00', end: '2027-01-11T08:00' },
      'The record group session attendance service will be unavailable from Saturday 9 January 2027 at 6pm to Monday 11 January 2027 at 8am.',
    ],
  ])('returns the message for an outage over %s', (_, banner, expected) => {
    expect(outageBannerText(banner)).toEqual(expected)
  })

  it.each([
    ['no dates', { start: '', end: '' }],
    ['only a start date', { start: '2027-01-09T18:00', end: '' }],
    ['only an end date', { start: '', end: '2027-01-09T21:00' }],
    ['an invalid date', { start: '9 January', end: '2027-01-09T21:00' }],
  ])('returns undefined for %s', (_, banner) => {
    expect(outageBannerText(banner)).toBeUndefined()
  })
})
