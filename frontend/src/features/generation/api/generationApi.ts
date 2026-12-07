import { apiClient } from '../../../api/client';

import type {
    GenerationStatusResponse,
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

    async generateInitial(
        planningId: string,
    ): Promise<void> {
        await apiClient.post(
            `${BASE_PATH}/${encodeURIComponent(planningId)}/generate-initial`,
        );
    },

    async getStatus(
        planningId: string,
    ): Promise<GenerationStatusResponse> {
        const response =
            await apiClient.get<GenerationStatusResponse>(
                `${BASE_PATH}/${encodeURIComponent(planningId)}/generation-status`,
            );

        return response.data;
    },
};