/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
export type UpdateAppointmentOutcomeResultDto = {
    deliusId: number;
    errorMessage?: string | null;
    result: 'SUCCESS' | 'NOT_FOUND' | 'VERSION_CONFLICT' | 'SERVER_ERROR' | 'VALIDATION_ERROR';
    warningCodes: Array<string>;
};

