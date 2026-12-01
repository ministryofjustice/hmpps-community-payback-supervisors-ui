import type { Request, Response, Express } from 'express'
import type { HTTPError } from 'superagent'
import { DeepMocked, createMock } from '@golevelup/ts-jest'
import request from 'supertest'
import createErrorHandler from './errorHandler'
import { Controllers, controllers } from './controllers'
import { Services, services } from './services'
import { appWithAllRoutes } from './routes/testutils/appSetup'

let app: Express

jest.mock('./controllers', () => ({
  controllers: jest.fn(),
}))

jest.mock('./services', () => ({
  services: jest.fn(),
}))

const mockControllers = createMock<Controllers>() as DeepMocked<Controllers>
;(controllers as jest.Mock).mockReturnValue(mockControllers)

const mockServices = createMock<Services>() as DeepMocked<Services>
;(services as jest.Mock).mockReturnValue(mockServices)

beforeEach(() => {
  jest.resetModules()

  app = appWithAllRoutes({
    controllers: mockControllers,
    services: mockServices,
  })
})

afterEach(() => {
  jest.resetAllMocks()
})

describe('GET 404', () => {
  it('should render content with stack in dev mode', () => {
    return request(app)
      .get('/unknown')
      .expect(404)
      .expect('Content-Type', /html/)
      .expect(res => {
        expect(res.text).toContain('NotFoundError: Not Found')
        expect(res.text).not.toContain('Page not found')
      })
  })

  it('should render content without stack in production mode', () => {
    return request(appWithAllRoutes({ production: true, controllers: mockControllers, services: mockServices }))
      .get('/unknown')
      .expect(404)
      .expect('Content-Type', /html/)
      .expect(res => {
        expect(res.text).toContain('Page not found')
        expect(res.text).not.toContain('NotFoundError: Not Found')
      })
  })
})

const handleError = (production: boolean, error: Partial<HTTPError>) => {
  const req: DeepMocked<Request> = createMock<Request>({
    originalUrl: '/somewhere',
  })

  const res: DeepMocked<Response> = createMock<Response>({
    locals: {
      user: { username: 'test-user' },
    },
    status: jest.fn(),
    render: jest.fn(),
    redirect: jest.fn(),
  })

  createErrorHandler(production)(error as HTTPError, req, res, jest.fn())

  return res
}

describe('GET 500', () => {
  it('should render the 500 template in production mode', () => {
    const res = handleError(true, { status: 500 })

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.render).toHaveBeenCalledWith('pages/500')
  })

  it('should fall back to 500 when no error status is present', () => {
    const res = handleError(false, { message: 'Some unknown error', stack: 'stack' })

    expect(res.status).toHaveBeenCalledWith(500)
    expect(res.render).toHaveBeenCalledWith('pages/error')
  })
})

describe('unmapped error status', () => {
  const error = { status: 503, message: 'Service Unavailable', stack: 'stack' }

  it('should render the service unavailable message without status or stack in production mode', () => {
    const res = handleError(true, error)

    expect(res.status).toHaveBeenCalledWith(503)
    expect(res.render).toHaveBeenCalledWith('pages/error')
    expect(res.locals).toEqual(
      expect.objectContaining({
        message: 'Sorry, the managing community payback service is unavailable. Try again later.',
        status: null,
        stack: null,
      }),
    )
  })

  it('should render the error message, status and stack in dev mode', () => {
    const res = handleError(false, error)

    expect(res.status).toHaveBeenCalledWith(503)
    expect(res.render).toHaveBeenCalledWith('pages/error')
    expect(res.locals).toEqual(expect.objectContaining({ message: 'Service Unavailable', status: 503, stack: 'stack' }))
  })
})

describe('401 and 403', () => {
  it.each([401, 403])('should redirect to sign out when the status is %s', status => {
    const res = handleError(true, { status })

    expect(res.redirect).toHaveBeenCalledWith('/sign-out')
    expect(res.render).not.toHaveBeenCalled()
  })
})
