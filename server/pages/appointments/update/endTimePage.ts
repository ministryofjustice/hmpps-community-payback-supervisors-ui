import { AppointmentDto } from '../../../@types/shared'
import { AppointmentEndTimeAction, AppointmentOutcomeForm, ValidationErrors } from '../../../@types/user-defined'
import paths from '../../../paths'
import DateTimeFormats from '../../../utils/dateTimeUtils'
import { pathWithQuery } from '../../../utils/utils'
import BaseAppointmentUpdatePage, { AppointmentUpdatePageViewData } from './baseAppointmentUpdatePage'

interface ViewData extends AppointmentUpdatePageViewData {
  time: string
  question: string
  hintHtml: string
  documentTitle: string
}

interface Query {
  time?: string
}

interface Body {
  time: string
}

export default class EndTimePage extends BaseAppointmentUpdatePage<Body> {
  constructor(
    private readonly action: AppointmentEndTimeAction,
    private formId: string,
    private readonly query: Query = {},
  ) {
    super()
  }

  nextPath(projectCode: string, appointmentId: string): string {
    return pathWithQuery(
      paths.appointments.completed.compliance({
        projectCode,
        appointmentId,
      }),
      { form: this.formId },
    )
  }

  protected backPath(appointment: AppointmentDto): string {
    return pathWithQuery(
      paths.appointments.arrived.startTime({
        projectCode: appointment.projectCode,
        appointmentId: appointment.id.toString(),
      }),
      { form: this.formId },
    )
  }

  protected updatePath(appointment: AppointmentDto): string {
    return pathWithQuery(
      paths.appointments[this.action].endTime({
        projectCode: appointment.projectCode,
        appointmentId: appointment.id.toString(),
      }),
      { form: this.formId },
    )
  }

  updatedFormData(formData: AppointmentOutcomeForm): AppointmentOutcomeForm {
    return {
      ...formData,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      endTime: this.query.time,
    }
  }

  viewData(appointment: AppointmentDto, formData: AppointmentOutcomeForm): ViewData {
    const commonViewData = this.commonViewData(appointment)
    const hasFormBody = this.query.time !== undefined

    return {
      ...commonViewData,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      time: hasFormBody ? this.query.time : DateTimeFormats.stripTime(formData.endTime),
      hintHtml:
        'Record the actual end time. It cannot be the same as the arrival time. <br/> Use the format 09:00 or 17:30.',
      question: 'Log end time',
      documentTitle: 'Log end time',
    }
  }

  protected getValidationErrors(startTime: string): ValidationErrors<Body> {
    if (!this.query.time) {
      return { time: { text: 'Enter the time they left' } }
    }

    if (!DateTimeFormats.isValidTime(this.query.time as string)) {
      return { time: { text: 'Enter a valid end time, for example 17:00' } }
    }

    if (!DateTimeFormats.isAfterTime(this.query.time, startTime)) {
      return {
        time: {
          text: `End time must be after ${DateTimeFormats.stripTime(startTime)}`,
        },
      }
    }

    return {}
  }
}
