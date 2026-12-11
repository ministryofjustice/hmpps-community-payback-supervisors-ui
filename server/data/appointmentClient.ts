import { asSystem, AuthenticationClient, RestClient } from '@ministryofjustice/hmpps-rest-client'
import config from '../config'
import logger from '../../logger'
import paths from '../paths/api'
import { AppointmentDto } from '../@types/shared/models/AppointmentDto'
import { GetAppointmentRequest, SaveAppointmentRequest } from '../@types/user-defined'
import idempotencyKey, { confirmWarningsQuery } from '../utils/restClientUtils'

export default class AppointmentClient extends RestClient {
  constructor(authenticationClient: AuthenticationClient) {
    super('AppointmentClient', config.apis.communityPaybackApi, logger, authenticationClient)
  }

  async find({ username, appointmentId, projectCode }: GetAppointmentRequest): Promise<AppointmentDto> {
    const path = paths.appointments.singleAppointment({ appointmentId, projectCode })
    return (await this.get({ path }, asSystem(username))) as AppointmentDto
  }

  async save({ username, projectCode, data, confirmWarnings }: SaveAppointmentRequest): Promise<void> {
    const path = paths.appointments.outcome({ appointmentId: data.deliusId.toString(), projectCode })
    return this.put(
      {
        path,
        data,
        query: confirmWarningsQuery(confirmWarnings),
        retry: true,
        headers: idempotencyKey('put-appointment', data.deliusId.toString()),
      },
      asSystem(username),
    )
  }
}
