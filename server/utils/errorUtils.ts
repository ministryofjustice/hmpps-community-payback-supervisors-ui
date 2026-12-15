import { SanitisedError } from '@ministryofjustice/hmpps-rest-client'
import { HTTPError } from 'superagent'
import type { Request, Response } from 'express'
import { ApiResponseIssue, ErrorResponse } from '../@types/shared'
import apiIssueMessage from './apiIssueMessages'

type ValidationError = {
  [key: string]: { text: string }
}

export const generateErrorSummary = <T extends ValidationError>(validationErrors: T) => {
  return Object.keys(validationErrors).map(k => ({
    text: validationErrors[k].text,
    href: `#${k}`,
    attributes: {
      [`data-cy-error-${k}`]: validationErrors[k].text,
    },
  }))
}

/*
  The errors we get sometimes have the status in .status but also can the status on .responseStatus.
  As a result we need to handle both in the same way as an "any" type to prevent type errors where
  there's no overlap.
*/
export const getErrorStatus = (error: HTTPError | SanitisedError): number | undefined => {
  if ('status' in error) {
    return error.status
  }

  if ('responseStatus' in error) {
    return error.responseStatus
  }

  return undefined
}

export const errorHasStatus = (error: HTTPError | SanitisedError, status: number): boolean => {
  return getErrorStatus(error) === status
}

export const generateErrorTextList = (errorMessages?: Array<string> | undefined) =>
  // strictNullChecks-todo -- From initial strictNullChecks audit
  errorMessages?.length > 0 ? errorMessages.map((error: string) => ({ text: error })) : undefined

export const getApiIssueMessages = (issues: Array<ApiResponseIssue> = []): Array<string> => issues.map(apiIssueMessage)

export const hasConfirmedWarnings = (request: Request): boolean => request.body?.confirmWarnings === 'true'

export const catchApiValidationErrorOrPropagate = (
  request: Request,
  response: Response,
  error: unknown,
  redirectPath: string,
  { warningCodesAsErrors = [] }: { warningCodesAsErrors?: Array<string> } = {},
): void => {
  if (error instanceof SanitisedError && error.responseStatus === 400 && error.data) {
    const { errors = [], warnings = [] } = error.data as ErrorResponse
    const isShownAsError = (warning: ApiResponseIssue) => warningCodesAsErrors.includes(warning.code)

    const errorMessages = getApiIssueMessages([...errors, ...warnings.filter(isShownAsError)])
    const warningMessages = getApiIssueMessages(warnings.filter(warning => !isShownAsError(warning)))

    if (errorMessages.length) {
      request.flash('error', errorMessages)
      return response.redirect(redirectPath)
    }

    if (warningMessages.length) {
      request.flash('warning', warningMessages)
      return response.redirect(redirectPath)
    }
  }
  throw error
}
