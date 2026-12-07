import { Factory } from 'fishery'
import { faker } from '@faker-js/faker'
import { AppointmentSummaryDto } from '../../@types/shared'
import offenderFullFactory from './offenderFullFactory'
import { contactOutcomeFactory } from './contactOutcomeFactory'
import adjustmentFactory from './adjustmentFactory'

export default Factory.define<AppointmentSummaryDto>(() => ({
  id: faker.number.int(),
  startTime: '09:00',
  endTime: '17:00',
  contactOutcome: contactOutcomeFactory.build(),
  requirementMinutes: faker.number.int(1000),
  completedMinutes: faker.number.int(1000),
  adjustmentMinutes: faker.number.int(1000),
  offender: offenderFullFactory.build(),
  daysOverdue: faker.number.int({ max: 10 }),
  date: faker.date.recent().toISOString(),
  projectName: faker.company.catchPhrase(),
  projectCode: faker.string.alphanumeric(8),
  projectTypeName: faker.commerce.department(),
  projectTypeCode: faker.string.alphanumeric(8),
  adjustments: adjustmentFactory.buildList(3),
  lastUpdatedBy: faker.person.fullName(),
}))
