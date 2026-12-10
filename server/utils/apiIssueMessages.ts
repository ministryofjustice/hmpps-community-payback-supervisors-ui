import { ApiResponseIssue } from '../@types/shared'
import { apiIssueMessageTemplates, unknownApiIssueMessageTemplate } from './apiIssueMessageTemplates'
import { apiIssueMessageFormatters } from './apiIssueMessageFormatters'

// Only use own properties, so a placeholder such as {constructor} can't pick up a value or function from Object.prototype
const interpolate = (template: string, data: Record<string, unknown>): string =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => {
    const format = Object.hasOwn(apiIssueMessageFormatters, key) ? apiIssueMessageFormatters[key] : String
    return format(Object.hasOwn(data, key) ? data[key] : undefined)
  })

const apiIssueMessage = ({ code, data = {} }: ApiResponseIssue): string => {
  const template = apiIssueMessageTemplates[code]

  if (template) {
    return interpolate(template, data)
  }

  // Exceptions that are not validation issues may include a message
  if (typeof data.message === 'string' && data.message) {
    return data.message
  }

  return interpolate(unknownApiIssueMessageTemplate, { issueCode: code })
}

export default apiIssueMessage
