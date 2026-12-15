import jwt from 'jsonwebtoken'
import type { Request, Response } from 'express'

import authorisationMiddleware from './authorisationMiddleware'
import SupervisorService from '../services/supervisorService'
import supervisorFactory from '../testutils/factories/supervisorFactory'

function createToken(authorities: string[]) {
  const payload = {
    user_name: 'USER1',
    scope: ['read', 'write'],
    auth_source: 'nomis',
    authorities,
    jti: 'a610a10-cca6-41db-985f-e87efb303aaf',
    client_id: 'clientid',
  }

  return jwt.sign(payload, 'secret', { expiresIn: '1h' })
}

describe('authorisationMiddleware', () => {
  let req: Request
  const next = jest.fn()

  const supervisor = supervisorFactory.build({ isUnpaidWorkTeamMember: true })
  let mockedGetSupervisor: jest.SpyInstance

  function createResWithToken({ authorities }: { authorities: string[] }): Response {
    return {
      locals: {
        user: {
          token: createToken(authorities),
        },
      },
      redirect: jest.fn(),
    } as unknown as Response
  }

  beforeEach(() => {
    jest.resetAllMocks()

    mockedGetSupervisor = jest.spyOn(SupervisorService.prototype, 'getSupervisor')
    mockedGetSupervisor.mockResolvedValue(supervisor)
  })

  it('should return next when no required roles', async () => {
    const res = createResWithToken({ authorities: [] })

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await authorisationMiddleware()(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res.redirect).not.toHaveBeenCalled()
  })

  it('should redirect when user has no authorised roles', async () => {
    const res = createResWithToken({ authorities: [] })

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await authorisationMiddleware(['SOME_REQUIRED_ROLE'])(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.redirect).toHaveBeenCalledWith('/authError')
  })

  it('should redirect when user has authorised role but is not an unpaid work team member', async () => {
    mockedGetSupervisor.mockResolvedValue({ ...supervisor, isUnpaidWorkTeamMember: false })

    const res = createResWithToken({ authorities: ['ROLE_SOME_REQUIRED_ROLE'] })

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await authorisationMiddleware(['ROLE_SOME_REQUIRED_ROLE'])(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.redirect).toHaveBeenCalledWith('/authError')
  })

  it('should redirect when user has no authorised roles and is not an unpaid work team member', async () => {
    mockedGetSupervisor.mockResolvedValue({ ...supervisor, isUnpaidWorkTeamMember: false })

    const res = createResWithToken({ authorities: [] })

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await authorisationMiddleware(['SOME_REQUIRED_ROLE'])(req, res, next)

    expect(next).not.toHaveBeenCalled()
    expect(res.redirect).toHaveBeenCalledWith('/authError')
  })

  it('should return next when user has authorised role', async () => {
    const res = createResWithToken({ authorities: ['ROLE_SOME_REQUIRED_ROLE'] })

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await authorisationMiddleware(['SOME_REQUIRED_ROLE'])(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res.redirect).not.toHaveBeenCalled()
  })

  it('should return next when user has authorised role and middleware created with ROLE_ prefix', async () => {
    const res = createResWithToken({ authorities: ['ROLE_SOME_REQUIRED_ROLE'] })

    // strictNullChecks-todo -- From initial strictNullChecks audit
    await authorisationMiddleware(['ROLE_SOME_REQUIRED_ROLE'])(req, res, next)

    expect(next).toHaveBeenCalled()
    expect(res.redirect).not.toHaveBeenCalled()
  })
})
