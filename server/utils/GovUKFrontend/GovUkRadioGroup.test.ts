import { YesOrNo } from '../../@types/user-defined'
import GovUkRadioGroup from './GovUkRadioGroup'

describe('GovUkRadioGroup', () => {
  describe('yesNoItems', () => {
    it('should return a list of yes/no options', () => {
      expect(GovUkRadioGroup.yesNoItems({})).toStrictEqual([
        { text: 'Yes', value: 'yes', checked: false },
        { text: 'No', value: 'no', checked: false },
      ])
    })

    it('should return a list of yes/no options if passed false', () => {
      expect(GovUkRadioGroup.yesNoItems({})).toStrictEqual([
        { text: 'Yes', value: 'yes', checked: false },
        { text: 'No', value: 'no', checked: false },
      ])
    })

    describe('handling checked values', () => {
      it('should flag "yes" option as checked if checked value is true', () => {
        expect(GovUkRadioGroup.yesNoItems({ checkedValue: 'yes' })).toStrictEqual([
          { text: 'Yes', value: 'yes', checked: true },
          { text: 'No', value: 'no', checked: false },
        ])
      })

      it('should flag "no" option as checked if checked value is false', () => {
        expect(GovUkRadioGroup.yesNoItems({ checkedValue: 'no' })).toStrictEqual([
          { text: 'Yes', value: 'yes', checked: false },
          { text: 'No', value: 'no', checked: true },
        ])
      })

      it('should not flag an option as checked if checked value is null', () => {
        // strictNullChecks-todo -- From initial strictNullChecks audit
        expect(GovUkRadioGroup.yesNoItems({ checkedValue: null })).toStrictEqual([
          { text: 'Yes', value: 'yes', checked: false },
          { text: 'No', value: 'no', checked: false },
        ])
      })
    })
  })

  describe('determineCheckedValue', () => {
    it.each([
      ['yes', true],
      ['no', false],
      [null, null],
      // strictNullChecks-todo -- From initial strictNullChecks audit
    ] as const)('returns %s given %s', (returnValue: YesOrNo | null, value: boolean) => {
      const result = GovUkRadioGroup.determineCheckedValue(value)

      expect(result).toBe(returnValue)
    })
  })

  describe('valueFromYesOrNoItem', () => {
    it.each([
      ['yes', true],
      ['no', false],
    ] as const)('returns boolean value from selected', (selected: YesOrNo, value: boolean) => {
      const result = GovUkRadioGroup.valueFromYesOrNoItem(selected)
      expect(result).toEqual(value)
    })
  })
  describe('nullableValueFromYesOrNoItem', () => {
    it.each([
      ['yes', true],
      ['no', false],
      [undefined, null],
      [null, null],
      // strictNullChecks-todo -- From initial strictNullChecks audit
    ] as const)('returns boolean or null value from selected', (selected: YesOrNo | null, value: boolean | null) => {
      // strictNullChecks-todo -- From initial strictNullChecks audit
      const result = GovUkRadioGroup.nullableValueFromYesOrNoItem(selected)
      expect(result).toEqual(value)
    })
  })
})
