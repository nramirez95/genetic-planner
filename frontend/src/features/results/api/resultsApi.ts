import { apiClient } from '../../../api/client';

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
            );

        return response.data;
    },
};