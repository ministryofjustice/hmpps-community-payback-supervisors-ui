import superagent, { type SuperAgentRequest, type Response } from 'superagent'
import { clearPopNames, recordPopNames } from './popNames'

const url = 'http://localhost:9092/__admin'

const stubFor = (mapping: Record<string, unknown>): SuperAgentRequest => {
  recordPopNames(mapping)
  return superagent.post(`${url}/mappings`).send(mapping)
}

const getMatchingRequests = body => superagent.post(`${url}/requests/find`).send(body)

const resetStubs = (): Promise<Array<Response>> => {
  clearPopNames()
  return Promise.all([superagent.delete(`${url}/mappings`), superagent.delete(`${url}/requests`)])
}

export { stubFor, getMatchingRequests, resetStubs }
