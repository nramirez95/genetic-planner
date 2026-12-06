import { apiClient } from '../../../api/client';

import type {
    ScheduleGenerationResponse,
} from '../types/generation';

const BASE_PATH = '/api/plannings';

export const generationApi = {
    async generate(
        planningId: string,
    ): Promise<ScheduleGenerationResponse> {
        const response =
            await apiClient.post<ScheduleGenerationResponse>(
                `${BASE_PATH}/${encodeURIComponent(planningId)}/generate`,
            );

        return response.data;
    },
};