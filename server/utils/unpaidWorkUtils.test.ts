import unpaidWorkDetailsFactory from '../testutils/factories/unpaidWorkDetailsFactory'
import UnpaidWorkUtils from './unpaidWorkUtils'

describe('UnpaidWorkUtils', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  describe('unpaidWorkHoursDetails', () => {
    it('returns formatted hours details with totalHoursRemaining', () => {
      const unpaidWorkDetail = unpaidWorkDetailsFactory.build({
        requiredMinutes: 180,
        completedMinutes: 100,
        remainingMinutes: 80,
      })

      const result = UnpaidWorkUtils.unpaidWorkHoursDetails(unpaidWorkDetail)

      expect(result).toEqual({
        totalHoursOrdered: '3 hours',
        totalHoursCredited: '1 hour 40 minutes',
        totalHoursRemaining: '1 hour 20 minutes', // 180 - 100 = 80 minutes
      })
    })
  })

  describe('otherRequirementsText', () => {
    const currentEventNumber = 1

    it('returns undefined when there are no requirements', () => {
      expect(UnpaidWorkUtils.otherRequirementsText([], currentEventNumber)).toBeUndefined()
    })

    it('returns undefined when the only requirement is the current one', () => {
      const current = unpaidWorkDetailsFactory.build({ eventNumber: currentEventNumber, remainingMinutes: 720 })

      expect(UnpaidWorkUtils.otherRequirementsText([current], currentEventNumber)).toBeUndefined()
    })

    it('returns singular text with the remaining hours when there is one other requirement', () => {
      const current = unpaidWorkDetailsFactory.build({ eventNumber: currentEventNumber, remainingMinutes: 720 })
      const other = unpaidWorkDetailsFactory.build({ eventNumber: 2, remainingMinutes: 16583 })

      expect(UnpaidWorkUtils.otherRequirementsText([current, other], currentEventNumber)).toEqual(
        'There is 1 other requirement remaining (276 hours 23 minutes)',
      )
    })

    it('returns plural text with the total remaining hours when there are multiple other requirements', () => {
      const current = unpaidWorkDetailsFactory.build({ eventNumber: currentEventNumber, remainingMinutes: 720 })
      const other1 = unpaidWorkDetailsFactory.build({ eventNumber: 2, remainingMinutes: 1200 })
      const other2 = unpaidWorkDetailsFactory.build({ eventNumber: 3, remainingMinutes: 1200 })

      expect(UnpaidWorkUtils.otherRequirementsText([current, other1, other2], currentEventNumber)).toEqual(
        'There are 2 other requirements remaining (40 hours)',
      )
    })

    it('excludes other requirements with no remaining minutes', () => {
      const current = unpaidWorkDetailsFactory.build({ eventNumber: currentEventNumber, remainingMinutes: 720 })
      const other = unpaidWorkDetailsFactory.build({ eventNumber: 2, remainingMinutes: 90 })
      const completed = unpaidWorkDetailsFactory.build({ eventNumber: 3, remainingMinutes: 0 })

      expect(UnpaidWorkUtils.otherRequirementsText([current, other, completed], currentEventNumber)).toEqual(
        'There is 1 other requirement remaining (1 hour 30 minutes)',
      )
    })
  })

  describe('eteHoursRemainingText', () => {
    it('returns the hours remaining when ETE remaining covers all of the hours remaining', () => {
      const details = unpaidWorkDetailsFactory.build({ remainingMinutes: 270, remainingEteMinutes: 300 })

      expect(UnpaidWorkUtils.eteHoursRemainingText(details)).toEqual(
        '4 hours 30 minutes can be used for education, training and employment (ETE)',
      )
    })

    it('returns the ETE hours remaining when it is less than the hours remaining', () => {
      const details = unpaidWorkDetailsFactory.build({ remainingMinutes: 18000, remainingEteMinutes: 5400 })

      expect(UnpaidWorkUtils.eteHoursRemainingText(details)).toEqual(
        'Up to 90 hours can be used for education, training and employment (ETE)',
      )
    })

    it('returns undefined when there are no hours remaining', () => {
      const details = unpaidWorkDetailsFactory.build({ remainingMinutes: 0, remainingEteMinutes: 300 })

      expect(UnpaidWorkUtils.eteHoursRemainingText(details)).toBeUndefined()
    })

    it('returns undefined when there are no ETE hours remaining', () => {
      const details = unpaidWorkDetailsFactory.build({ remainingMinutes: 270, remainingEteMinutes: 0 })

      expect(UnpaidWorkUtils.eteHoursRemainingText(details)).toBeUndefined()
    })
  })

  describe('unpaidWorkHoursCardList', () => {
    it('adds the ETE hours remaining text to the hours remaining card only', () => {
      const details = unpaidWorkDetailsFactory.build({
        requiredMinutes: 300,
        completedMinutes: 30,
        remainingMinutes: 270,
        remainingEteMinutes: 300,
      })

      const [hoursRemaining, hoursOrdered, hoursCredited] = UnpaidWorkUtils.unpaidWorkHoursCardList(details)

      expect(hoursRemaining).toEqual(
        expect.objectContaining({
          key: 'Hours remaining',
          value: '4 hours 30 minutes',
          hint: '4 hours 30 minutes can be used for education, training and employment (ETE)',
        }),
      )
      expect(hoursOrdered.hint).toBeUndefined()
      expect(hoursCredited.hint).toBeUndefined()
    })
  })
})
