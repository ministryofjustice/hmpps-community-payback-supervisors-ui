/* generated using openapi-typescript-codegen -- do not edit */
/* istanbul ignore file */
/* tslint:disable */
/* eslint-disable */
import type { ManagerDto } from './ManagerDto';
import type { OffenderDto } from './OffenderDto';
import type { RequirementManagerDto } from './RequirementManagerDto';
export type OffenderFullDto = (OffenderDto & {
    dateOfBirth?: string | null;
    forename?: string | null;
    middleNames?: any[] | null;
    orderManager?: (ManagerDto | null);
    requirementManagers?: Array<RequirementManagerDto>;
    surname?: string | null;
} & {
    requirementManagers: Array<RequirementManagerDto>;
});

