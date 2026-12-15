import * as Sentry from '@sentry/node'
import config from './config'

Sentry.init({
  // strictNullChecks-todo -- From initial strictNullChecks audit
  dsn: config.sentry.dsn,
  integrations: [Sentry.httpIntegration(), Sentry.expressIntegration],
  environment: config.environmentName,
  dataCollection: {
    userInfo: false,
    cookies: false,
    httpHeaders: false,
    httpBodies: [],
    urlQueryParams: false,
    stackFrameVariables: false,
  },
})
