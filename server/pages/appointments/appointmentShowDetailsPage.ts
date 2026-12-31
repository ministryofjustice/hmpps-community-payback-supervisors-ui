import { AppointmentDto, ContactOutcomeDto } from '../../@types/shared'
import { GovUkSummaryListItem, LinkItem, UnpaidWorkItem } from '../../@types/user-defined'
import config from '../../config'
import Offender from '../../models/offender'
import paths from '../../paths'
import AppointmentUtils from '../../utils/appointmentUtils'
import DateTimeFormats from '../../utils/dateTimeUtils'
import GovUKComponentUtils from '../../utils/govUkComponentUtils'
import LocationUtils from '../../utils/locationUtils'
import { properCase } from '../../utils/utils'

interface ViewData {
  offender: Offender
  startTime: string
  endTime: string
  backPath: string
  actions: LinkItem[]
  statusTagHtml: string
  pickupDetails: Array<GovUkSummaryListItem>
  canBeUpdated: boolean
  canBeChanged: boolean
  unpaidWorkHoursItems: UnpaidWorkItem[]
  otherRequirementsText?: string
  lastUpdatedBy?: string
  notes?: string
  compliance?: string
  outcome?: string
}

export default class AppointmentShowDetailsPage {
  viewData(
    appointment: AppointmentDto,
    contactOutcome: ContactOutcomeDto,
    unpaidWorkHoursItems: UnpaidWorkItem[],
    otherRequirementsText?: string,
  ): ViewData {
    // Not_applicable -> Not applicable
    const fmtLabel = (str: string) => properCase(str).replace(/_/, ' ')

    const canBeChanged = this.appointmentIsInThePast(appointment) && !!appointment.contactOutcomeCode

    let data = {
      offender: new Offender(appointment.offender),
      startTime: DateTimeFormats.stripTime(appointment.startTime),
      endTime: DateTimeFormats.stripTime(appointment.endTime),
      backPath: paths.sessions.show({ projectCode: appointment.projectCode, date: appointment.date }),
      actions: this.appointmentActions(appointment),
      statusTagHtml: AppointmentUtils.buildStatusTag(contactOutcome),
      pickupDetails: this.pickupDetails(appointment),
      canBeUpdated: this.appointmentIsInThePast(appointment),
      canBeChanged,
      unpaidWorkHoursItems,
      otherRequirementsText,
      lastUpdatedBy: appointment.lastUpdatedBy,
    } as ViewData

    if (canBeChanged) {
      data = {
        ...data,
        notes: appointment.notes || '',
        compliance: `Work quality: ${fmtLabel(appointment.attendanceData?.workQuality || '')} <br> Behaviour: ${fmtLabel(appointment.attendanceData?.behaviour || '')}`,
        outcome: contactOutcome?.name,
      }
    }

    return data
  }

  private appointmentActions(appointment: AppointmentDto): LinkItem[] {
    const appointmentPathParams = { projectCode: appointment.projectCode, appointmentId: appointment.id.toString() }

    if (!config.featureFlags.updateAppointmentsEnabled && appointment.contactOutcomeCode) {
      return []
    }

    return [
      { text: 'Arrived', href: paths.appointments.attendanceOutcome(appointmentPathParams) },
      { text: 'Did not attend', href: paths.appointments.notes.absent(appointmentPathParams) },
    ]
  }

  private pickupDetails(appointment: AppointmentDto): Array<GovUkSummaryListItem> {
    const items = [
      {
        label: 'Location',
        content: appointment.pickUpData?.pickupLocation
          ? LocationUtils.locationToString(appointment.pickUpData?.pickupLocation, { withLineBreaks: false })
          : undefined,
      },
      {
        label: 'Time',
        content: appointment.pickUpData?.time ? DateTimeFormats.stripTime(appointment.pickUpData?.time) : undefined,
      },
    ]

    return GovUKComponentUtils.buildSummaryListItems(items, true)
  }

  private appointmentIsInThePast(appointment: AppointmentDto): boolean {
    const baseDate = new Date(appointment.date)

    const [hours, minutes] = appointment.startTime.split(':').map(Number)

    const appointmentDateTime = new Date(
      baseDate.getFullYear(),
      baseDate.getMonth(),
      baseDate.getDate(),
      hours,
      minutes,
    )

    return Date.now() > appointmentDateTime.getTime()
  }
}
