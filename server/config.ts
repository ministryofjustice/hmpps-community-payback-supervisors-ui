import { AgentConfig } from '@ministryofjustice/hmpps-rest-client'

const production = process.env.NODE_ENV === 'production'

function get<T>(name: string, fallback: T, options = { requireInProduction: false }): T | string {
  if (process.env[name]) {
    return process.env[name]
  }
  if (fallback !== undefined && (!production || !options.requireInProduction)) {
    return fallback
  }
  throw new Error(`Missing env var ${name}`)
}

const requiredInProduction = { requireInProduction: true }

const auditConfig = () => {
  const auditEnabled = get('AUDIT_ENABLED', 'false') === 'true'
  return {
    enabled: auditEnabled,
    queueUrl: get(
      'AUDIT_SQS_QUEUE_URL',
      'http://localhost:4566/000000000000/mainQueue',
      // strictNullChecks-todo -- From initial strictNullChecks audit
      auditEnabled && requiredInProduction,
    ),
    serviceName: get(
      'AUDIT_SERVICE_NAME',
      'hmpps-community-payback-supervisors-ui',
      // strictNullChecks-todo -- From initial strictNullChecks audit
      auditEnabled && requiredInProduction,
    ),
    region: get('AUDIT_SQS_REGION', 'eu-west-2'),
    logErrors: get('AUDIT_LOG_ERRORS', 'false') === 'true',
  }
}

export default {
  buildNumber: get('BUILD_NUMBER', '1_0_0', requiredInProduction),
  productId: get('PRODUCT_ID', 'UNASSIGNED', requiredInProduction),
  gitRef: get('GIT_REF', 'xxxxxxxxxxxxxxxxxxx', requiredInProduction),
  branchName: get('GIT_BRANCH', 'xxxxxxxxxxxxxxxxxxx', requiredInProduction),
  production,
  logLevel: get('LOG_LEVEL', 'debug'),
  https: process.env.NO_HTTPS === 'true' ? false : production,
  staticResourceCacheDuration: '1h',
  sentry: {
    dsn: get('SENTRY_DSN', null, requiredInProduction),
  },
  redis: {
    enabled: get('REDIS_ENABLED', 'false', requiredInProduction) === 'true',
    host: get('REDIS_HOST', 'localhost', requiredInProduction),
    // strictNullChecks-todo -- From initial strictNullChecks audit
    port: parseInt(process.env.REDIS_PORT, 10) || 6379,
    password: process.env.REDIS_AUTH_TOKEN,
    tls_enabled: get('REDIS_TLS_ENABLED', 'false'),
  },
  session: {
    secret: get('SESSION_SECRET', 'app-insecure-default-session', requiredInProduction),
    expiryMinutes: Number(get('WEB_SESSION_TIMEOUT_IN_MINUTES', 120)),
  },
  supportEmailAddress: get('SUPPORT_EMAIL_ADDRESS', '', requiredInProduction),
  productGuidanceUrl: get('PRODUCT_GUIDANCE_URL', '#', requiredInProduction),
  apis: {
    hmppsAuth: {
      url: get('HMPPS_AUTH_URL', 'http://localhost:9090/auth', requiredInProduction),
      healthPath: '/health/ping',
      externalUrl: get('HMPPS_AUTH_EXTERNAL_URL', get('HMPPS_AUTH_URL', 'http://localhost:9090/auth')),
      timeout: {
        response: Number(get('HMPPS_AUTH_TIMEOUT_RESPONSE', 10000)),
        deadline: Number(get('HMPPS_AUTH_TIMEOUT_DEADLINE', 10000)),
      },
      agent: new AgentConfig(Number(get('HMPPS_AUTH_TIMEOUT_RESPONSE', 10000))),
      authClientId: get('AUTH_CODE_CLIENT_ID', 'clientid', requiredInProduction),
      authClientSecret: get('AUTH_CODE_CLIENT_SECRET', 'clientsecret', requiredInProduction),
      systemClientId: get('CLIENT_CREDS_CLIENT_ID', 'clientid', requiredInProduction),
      systemClientSecret: get('CLIENT_CREDS_CLIENT_SECRET', 'clientsecret', requiredInProduction),
    },
    tokenVerification: {
      url: get('TOKEN_VERIFICATION_API_URL', 'http://localhost:8100', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('TOKEN_VERIFICATION_API_TIMEOUT_RESPONSE', 5000)),
        deadline: Number(get('TOKEN_VERIFICATION_API_TIMEOUT_DEADLINE', 5000)),
      },
      agent: new AgentConfig(Number(get('TOKEN_VERIFICATION_API_TIMEOUT_RESPONSE', 5000))),
      enabled: get('TOKEN_VERIFICATION_ENABLED', 'false') === 'true',
    },
    communityPaybackApi: {
      url: get('COMMUNITY_PAYBACK_API_URL', 'http://localhost:8080', requiredInProduction),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('COMMUNITY_PAYBACK_API_TIMEOUT_RESPONSE', 5000)),
        deadline: Number(get('COMMUNITY_PAYBACK_API_TIMEOUT_DEADLINE', 5000)),
      },
      agent: new AgentConfig(Number(get('COMMUNITY_PAYBACK_API_TIMEOUT_RESPONSE', 5000))),
    },
    probationFrontendComponents: {
      url: get(
        'COMPONENT_API_URL',
        'https://probation-frontend-components-dev.hmpps.service.justice.gov.uk',
        requiredInProduction,
      ),
      healthPath: '/health/ping',
      timeout: {
        response: Number(get('COMPONENT_API_TIMEOUT_RESPONSE', 2500)),
        deadline: Number(get('COMPONENT_API_TIMEOUT_DEADLINE', 2500)),
      },
      agent: new AgentConfig(Number(get('COMPONENT_API_TIMEOUT_RESPONSE', 2500))),
      useFallbacksByDefault: get('COMPONENT_API_USE_FALLBACKS', 'false') === 'true',
    },
  },
  sqs: {
    audit: auditConfig(),
  },
  ingressUrl: get('INGRESS_URL', 'http://localhost:3000', requiredInProduction),
  environmentName: get('ENVIRONMENT_NAME', ''),
  outageBanner: {
    start: get('OUTAGE_BANNER_START', ''),
    end: get('OUTAGE_BANNER_END', ''),
  },
  requiredSupervisorRole: 'ROLE_CP_SUPERVISE_SESSION',
  featureFlags: {
    displayHoursDetailsEnabled: get('DISPLAY_HOURS_DETAILS_ENABLED', 'false') === 'true',
    updateAppointmentsEnabled: get('UPDATE_APPOINTMENTS_ENABLED', 'false') === 'true',
    creditExcessHoursEnabled: get('CREDIT_EXCESS_HOURS_ENABLED', 'false') === 'true',
  },
}
