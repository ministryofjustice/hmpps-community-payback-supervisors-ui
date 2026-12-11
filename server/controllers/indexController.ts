import type { Request, RequestHandler, Response } from 'express'
import SessionService from '../services/sessionService'
import paths from '../paths'
import SupervisorService from '../services/supervisorService'
import config from '../config'
import ProviderService from '../services/providerService'
import getProvidersAndTeams from './shared/getProvidersAndTeams'
import SessionIndexPage from '../pages/sessions/sessionIndexPage'
import { SessionIndexPageInput } from '../@types/user-defined'
import { generateErrorSummary } from '../utils/errorUtils'
import { pluralise } from '../utils/utils'
import { SessionSummaryDto } from '../@types/shared'
import DateTimeFormats from '../utils/dateTimeUtils'
import MojDateInput from '../forms/mojDateInput'

export default class indexController {
  constructor(
    private readonly sessionService: SessionService,
    private readonly supervisorService: SupervisorService,
    private readonly providerService: ProviderService,
  ) {}

  index(): RequestHandler {
    return async (_req: Request, res: Response) => {
      if (config.featureFlags.sessionsFiltersEnabled) {
        const providerCode = _req.query.provider?.toString() || undefined
        const providersAndTeams = await getProvidersAndTeams({
          providerService: this.providerService,
          providerCode,
          response: res,
        })

        return res.render('pages/index', {
          form: providersAndTeams,
          searchPath: paths.sessions.search({}),
          sessionsFiltersEnabled: config.featureFlags.sessionsFiltersEnabled,
        })
      }

      const { username } = res.locals.user
      const supervisor = await this.supervisorService.getSupervisor(username)

      const sessionResponse = await this.sessionService.getNextSessions(username, supervisor)

      if (!sessionResponse) {
        return res.render('pages/index')
      }

      const sessions = this.buildSessionItems(sessionResponse)

      return res.render('pages/index', {
        sessions,
        sessionsFiltersEnabled: config.featureFlags.sessionsFiltersEnabled,
      })
    }
  }

  search(): RequestHandler {
    return async (req: Request, res: Response) => {
      const { username } = res.locals.user
      const query = { ...req.query } as SessionIndexPageInput
      const { date } = req.query
      const providerCode = req.query.provider?.toString() || undefined
      const teamCode = req.query.team?.toString() || undefined
      const indexPage = new SessionIndexPage(query)

      const { provider, providerItems, teamItems } = await getProvidersAndTeams({
        providerService: this.providerService,
        providerCode,
        response: res,
        teamCode,
      })

      const validationErrors = indexPage.validationErrors()

      if (Object.keys(validationErrors).length !== 0) {
        const errorSummary = generateErrorSummary(validationErrors)

        return res.render('pages/index', {
          form: {
            ...indexPage.items(),
            providerItems,
            provider,
            teamItems,
          },
          errorSummary,
          errors: validationErrors,
          searchPath: paths.sessions.search({}),
          sessionsFiltersEnabled: config.featureFlags.sessionsFiltersEnabled,
        })
      }

      const sessionResponse = await this.sessionService.getFilteredSessions(username, teamCode, date.toString())

      const sessions = this.buildSessionItems(sessionResponse)

      const title =
        sessions.length === 0 ? 'No sessions' : `${sessions.length} ${pluralise('session', sessions.length)}`

      return res.render('pages/index', {
        form: {
          ...indexPage.items(),
          providerItems,
          provider,
          teamItems,
        },
        searchPath: paths.sessions.search({}),
        showNoResultsMessage: sessions.length === 0,
        sessionsFiltersEnabled: config.featureFlags.sessionsFiltersEnabled,
        sessions,
        heading: {
          title,
          description: DateTimeFormats.isoDateToUIDate(MojDateInput.toIsoDate(date.toString())),
        },
      })
    }
  }

  private buildSessionItems(sessionResponse: SessionSummaryDto[]) {
    return sessionResponse.map(session => ({
      title: {
        text: session.projectName,
        classes: 'govuk-!-font-weight-bold',
      },
      href: paths.sessions.show({ ...session }),
      hint: {
        text: `${session.numberOfOffendersAllocated} ${pluralise('person', session.numberOfOffendersAllocated)} scheduled`,
      },
    }))
  }
}
