
import { apiClient } from '../../../api/client';

import type { PlanningSummary } from '../types/planning';
import type { AcademicPlanningRequest } from '../types/academicPlanning';
import {REQUEST_TIMEOUTS} from "../../../api/requestTimeouts.ts";

const BASE_PATH = '/api/plannings';

export const planningsApi = {
    async getAll(): Promise<PlanningSummary[]> {
        const response = await apiClient.get<PlanningSummary[]>(
            BASE_PATH
        );

        return response.data;
    },

    async getById(id: string): Promise<PlanningSummary> {
        const response = await apiClient.get<PlanningSummary>(
            `${BASE_PATH}/${encodeURIComponent(id)}`
        );

        return response.data;
    },

    async createAcademic(
        request: AcademicPlanningRequest,
    ): Promise<PlanningSummary> {
        const response = await apiClient.post<PlanningSummary>(
            `${BASE_PATH}/from-template/academic`,
            request,
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );

        return response.data;
    },

    async updateAcademic(
        request: AcademicPlanningRequest,
    ): Promise<PlanningSummary> {
        const response = await apiClient.put<PlanningSummary>(
            `${BASE_PATH}/from-template/academic/${encodeURIComponent(request.id)}`,
            request,
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );

        return response.data;
    },

    async delete(id: string): Promise<void> {
        await apiClient.delete(
            `${BASE_PATH}/${encodeURIComponent(id)}`,
            {
                timeout: REQUEST_TIMEOUTS.PLANNING_WRITE,
            },
        );
    },
};
