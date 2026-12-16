import {
  AppointmentNotesAction,
  AppointmentOutcomeForm,
  AppointmentUpdateQuery,
  ValidationErrors,
} from '../../../@types/user-defined'
import { AppointmentDto } from '../../../@types/shared'
import paths from '../../../paths'
import BaseAppointmentUpdatePage, { AppointmentUpdatePageViewData } from './baseAppointmentUpdatePage'
import { pathWithQuery } from '../../../utils/utils'
import { ReviewQuery } from './reviewPage'

export type AttendanceOutcomeBody = {
  attendanceOutcome: string
  notes?: string
}

export type NotesQuery = {
  notes?: string
  isSensitive?: string
} & ReviewQuery &
  AppointmentUpdateQuery

type ViewData = {
  notes?: string
  isSensitive: boolean
  showIsSensitiveQuestion: boolean
} & AppointmentUpdatePageViewData

interface Body {
  notes: string
  isSensitive?: string
}

export default class NotesPage extends BaseAppointmentUpdatePage<Body> {
  private query: NotesQuery

  private appointment: AppointmentDto

  private action: AppointmentNotesAction

  formId: string | undefined

  constructor({
    action,
    query,
    appointment,
  }: {
    action: AppointmentNotesAction
    query: NotesQuery
    appointment: AppointmentDto
  }) {
    super()
    this.action = action
    this.query = query
    this.appointment = appointment

    this.formId = query.form?.toString()
  }

  updateForm(form: AppointmentOutcomeForm): AppointmentOutcomeForm {
    return {
      ...form,
      notes: this.query.notes,
      sensitive: this.appointment.sensitive === true || this.query.isSensitive === 'true',
    }
  }

  protected getValidationErrors(): ValidationErrors<Body> {
    const errors: ValidationErrors<Body> = {}

    if (this.query.notes && this.query.notes.length > 4000) {
      errors.notes = { text: 'Notes must be 4000 characters or less' }
    }

    return errors
  }

  viewData(form: AppointmentOutcomeForm): ViewData {
    return {
      ...this.commonViewData(this.appointment),
      form: this.formId,
      notes: this.query.notes || form.notes,
      // strictNullChecks-todo -- From initial strictNullChecks audit
      isSensitive: this.query.isSensitive === 'true' || form.sensitive,
      showIsSensitiveQuestion: this.appointment.sensitive !== true,
    }
  }

  protected backPath(): string {
    if (this.action === 'absent') {
      return paths.appointments.show({
        projectCode: this.appointment.projectCode,
        appointmentId: this.appointment.id.toString(),
      })
    }
    return this.pathWithFormId(
      paths.appointments.completed.compliance({
        projectCode: this.appointment.projectCode,
        appointmentId: this.appointment.id.toString(),
      }),
    )
  }

  nextPath(projectCode: string, appointmentId: string): string {
    return this.pathWithFormId(paths.appointments.review[this.action]({ projectCode, appointmentId }))
  }

  updatePath(): string {
    return this.pathWithFormId(
      paths.appointments.notes[this.action]({
        projectCode: this.appointment.projectCode,
        appointmentId: this.appointment.id.toString(),
      }),
    )
  }

  protected pathWithFormId(path: string): string {
    // strictNullChecks-todo -- From initial strictNullChecks audit
    return pathWithQuery(path, { form: this.formId })
  }
}
