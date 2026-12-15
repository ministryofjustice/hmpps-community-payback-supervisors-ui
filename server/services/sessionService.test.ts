import SessionClient from '../data/sessionClient'
import SessionService from './sessionService'
import sessionFactory from '../testutils/factories/sessionFactory'
import sessionSummaryFactory from '../testutils/factories/sessionSummaryFactory'
import pagedMetadataFactory from '../testutils/factories/pagedMetadataFactory'

jest.mock('../data/sessionClient')

describe('ProviderService', () => {
  // strictNullChecks-todo -- From initial strictNullChecks audit
  const sessionClient = new SessionClient(null) as jest.Mocked<SessionClient>
  let sessionService: SessionService

  beforeEach(() => {
    sessionService = new SessionService(sessionClient)
    jest.clearAllMocks()
  })

  it('should call find on the client and return its result', async () => {
    const session = sessionFactory.build()

    sessionClient.find.mockResolvedValue(session)
    const result = await sessionService.getSession({
      username: 'some-username',
      projectCode: '1',
      date: '2025-01-01',
    })

    expect(sessionClient.find).toHaveBeenCalledTimes(1)
    expect(result).toEqual(session)
    expect(result.appointmentSummaries[0]).toEqual(session.appointmentSummaries[0])
  })

  it('should call filterSessions on the client and return its result', async () => {
    const teamCode = 'ABC'
    const allocations = sessionSummaryFactory.buildList(2)
    const date = '1/1/2026'

    sessionClient.filterSessions.mockResolvedValue({
      content: allocations,
      page: pagedMetadataFactory.build({ totalPages: 1 }),
    })
    const result = await sessionService.getFilteredSessions('some-username', teamCode, date)

    expect(sessionClient.filterSessions).toHaveBeenCalledTimes(1)
    expect(result).toEqual(allocations)
  })

  it('should call filterSession multiple times on the client for multiple pages and return its result', async () => {
    const teamCode = 'ABC'
    const firstAllocations = sessionSummaryFactory.buildList(2)
    const secondAllocations = sessionSummaryFactory.buildList(1)
    const date = '1/1/2026'

    sessionClient.filterSessions.mockResolvedValueOnce({
      content: firstAllocations,
      page: pagedMetadataFactory.build({ totalPages: 2 }),
    })
    sessionClient.filterSessions.mockResolvedValueOnce({
      content: secondAllocations,
      page: pagedMetadataFactory.build({ totalPages: 2 }),
    })
    const result = await sessionService.getFilteredSessions('some-username', teamCode, date)

    expect(sessionClient.filterSessions).toHaveBeenCalledTimes(2)
    expect(result).toEqual([...firstAllocations, ...secondAllocations])
  })
})
