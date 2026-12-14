import { SessionDto, SessionSummaryDto } from '../@types/shared'
import { GetSessionRequest } from '../@types/user-defined'
import SessionClient from '../data/sessionClient'

export default class SessionService {
  constructor(private readonly sessionClient: SessionClient) {}

  getSession(request: GetSessionRequest): Promise<SessionDto> {
    return this.sessionClient.find(request)
  }

  async getFilteredSessions(username: string, teamCode: string, date: string): Promise<SessionSummaryDto[]> {
    const sessionResults = []

    let page = 0
    let total = Number.MAX_VALUE

    /* eslint-disable no-await-in-loop */
    while (page < total) {
      const result = await this.sessionClient.filterSessions({
        username,
        teamCode,
        date,
        page,
      })
      total = result.page.totalPages
      sessionResults.push(...result.content)
      page += 1
    }
    /* eslint-enable no-await-in-loop */

    return sessionResults
  }
}
