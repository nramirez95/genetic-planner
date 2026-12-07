import { apiClient } from '../../../api/client';

import {
    REQUEST_TIMEOUTS,
} from '../../../api/requestTimeouts';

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
                undefined,
                {
                    timeout: REQUEST_TIMEOUTS.GENERATION,
                },
            );

        return response.data;
    },

    async generateInitial(
        planningId: string,
    ): Promise<void> {
        await apiClient.post(
            `${BASE_PATH}/${encodeURIComponent(planningId)}/generate-initial`,
            undefined,
            {
                timeout: REQUEST_TIMEOUTS.GENERATION,
            },
        );
    },

    async getStatus(
        planningId: string,
    ): Promise<GenerationStatusResponse> {
        const response =
            await apiClient.get<GenerationStatusResponse>(
                `${BASE_PATH}/${encodeURIComponent(planningId)}/generation-status`,
                {
                    timeout: REQUEST_TIMEOUTS.GENERATION_STATUS,
                },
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