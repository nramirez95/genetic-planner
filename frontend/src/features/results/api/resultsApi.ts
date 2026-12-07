import { apiClient } from '../../../api/client';

import {
    REQUEST_TIMEOUTS,
} from '../../../api/requestTimeouts';

import type {
    OptimizationResultResponse,
} from '../types/optimizationResult';

const BASE_PATH = '/api/plannings';

export const resultsApi = {
    async getByPlanningId(
        planningId: string,
    ): Promise<OptimizationResultResponse> {
        const response =
            await apiClient.get<OptimizationResultResponse>(
                `${BASE_PATH}/${encodeURIComponent(planningId)}/result`,
                {
                    timeout: REQUEST_TIMEOUTS.RESULT,
                },
            );

        return response.data;
    },
};