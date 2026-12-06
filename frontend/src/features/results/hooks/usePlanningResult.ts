import { useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';

import { resultsApi } from '../api/resultsApi';

export const resultQueryKeys = {
    all: ['planning-results'] as const,

    detail: (planningId: string) =>
        ['planning-results', planningId] as const,
};

export function usePlanningResult(
    planningId: string,
) {
    return useQuery({
        queryKey: resultQueryKeys.detail(planningId),

        queryFn: () =>
            resultsApi.getByPlanningId(planningId),

        enabled: Boolean(planningId),

        retry: (failureCount, error) => {
            if (
                isAxiosError(error) &&
                error.response?.status === 404
            ) {
                return false;
            }

            return failureCount < 1;
        },
    });
}